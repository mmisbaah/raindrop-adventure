// Plays every mission end to end through the real interface in headless Chromium,
// then checks that each of the 7 pages in every mission has its own image.
// Usage: ./build.sh && node tests/playthrough.cjs   (needs the "playwright" package and Chromium)
const fs=require('fs'), path=require('path'), os=require('os');
const dist=fs.readFileSync(path.join(__dirname,'..','dist','index.html'),'utf8');
const i=dist.lastIndexOf('})();');
const hooked=dist.slice(0,i)+'window.__RA={CONTENT:CONTENT,ENGINES:ENGINES,BY_GRADE:BY_GRADE};\n'+dist.slice(i);
const tmp=path.join(os.tmpdir(),'raindrop-test.html'); fs.writeFileSync(tmp,hooked);
const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:400,height:800}});
const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.route(/fonts/,r=>r.abort());
await p.goto('file://'+tmp);
const ids=await p.evaluate(()=>Object.keys(__RA.CONTENT));
const c=async s=>{await p.click(s,{timeout:3000});};
await c('[data-act=missions]');const fails=[];const arts={};const grab=async(id,step)=>{const h=await p.evaluate(()=>{const s=document.querySelector('#app .scene svg');return s?s.outerHTML.replace(/<title[^>]*>.*?<\/title>/,'').replace(/(id|aria-labelledby)="t\d+"/g,'').replace(/ah\d+/g,'ah'):'NONE';});arts[id+':'+step]=h;};const shotIds=[];const shot=async(id,step)=>{if(shotIds.includes(id)){const el=await p.$('#app .scene');if(el) await el.screenshot({path:`pg-${id}-${step}.png`});}};const both=async(id,st)=>{await grab(id,st);await shot(id,st);};let maxW=0;
for(const id of ids){
 try{
  const m=await p.evaluate(id=>{const m=__RA.CONTENT[id];return JSON.parse(JSON.stringify(m));},id);
  await c('[data-act=home]').catch(()=>{});
  await p.evaluate(g=>{},0);
  await c(`[data-act=grade][data-id="${m.grade}"]`);
  await c(`[data-act=open][data-id="${id}"]`);
  await both(id,'brief');await c('[data-act=next]');
  await c('[data-group=prediction][data-id=p1]');await both(id,'predict');await c('[data-act=next]');
  const pl=m.play;
  if(m.engine==='select'){for(const it of pl.items) if(it.correct) await c(`[data-act=pick][data-id=${it.id}]`);await c('[data-act=test]');}
  else if(m.engine==='sort'){for(const it of pl.items) await c(`[data-act=bin][data-item=${it.id}][data-id="${it.bins[0]}"]`);await c('[data-act=test]');}
  else if(m.engine==='sequence'){for(const k of pl.orders[0]) await c(`[data-act=seq-add][data-id=${k}]`);await c('[data-act=test]');}
  else if(m.engine==='diagram'){for(const sl of pl.slots){await c(`[data-act=slot][data-id=${sl.id}]`);await c(`.tray [data-act=card][data-id="${sl.accept[0]}"]`);}
    for(const q of pl.questions){const o=q.options.find(o=>o.correct);await c(`[data-act=q][data-q=${q.id}][data-id=${o.id}]`);} await c('[data-act=test]');}
  else {
    const plan=await p.evaluate(id=>{const m=__RA.CONTENT[id],c=m.play,E=__RA.ENGINES.experiment;
      let combos=[{}];c.controls.filter(x=>!x.decor).forEach(x=>{const vals=x.type==='toggle'?[false,true]:x.options.map(o=>o.v);const n=[];combos.forEach(cb=>vals.forEach(v=>n.push(Object.assign({},cb,{[x.id]:v}))));combos=n;});
      const full=cb=>Object.assign(E.defaults(c),cb);
      for(let i=0;i<combos.length;i++){ if(E.complete(c,[{settings:full(combos[i])}])) return [combos[i]]; }
      for(let i=0;i<combos.length;i++)for(let j=0;j<combos.length;j++){ if(i!==j&&E.complete(c,[{settings:full(combos[i])},{settings:full(combos[j])}])) return [combos[i],combos[j]]; }
      for(let i=0;i<combos.length;i++)for(let j=0;j<combos.length;j++)for(let k=0;k<combos.length;k++){ if(E.complete(c,[{settings:full(combos[i])},{settings:full(combos[j])},{settings:full(combos[k])}])) return [combos[i],combos[j],combos[k]]; }
      return null;},id);
    if(!plan) throw new Error('no plan satisfies goal');
    for(const cb of plan){
      for(const [k,v] of Object.entries(cb)){
        const ctl=pl.controls.find(x=>x.id===k);
        if(ctl.type==='toggle'){const cur=await p.getAttribute(`[data-act=set][data-key=${k}]`,'aria-pressed');if((cur==='true')!==v) await c(`[data-act=set][data-key=${k}]`);}
        else await c(`[data-act=opt][data-key=${k}][data-id="${v}"]`);
      }
      await c('[data-act=test]');
    }
  }
  await both(id,'play');
  const w=await p.evaluate(()=>document.documentElement.scrollWidth);maxW=Math.max(maxW,w);
  await c('[data-act=next]'); await both(id,'evidence');
  await c('[data-act=next]');
  const ec=m.explanation.claims.find(o=>o.correct).id, ee=m.explanation.evidence.find(o=>o.correct).id;
  await both(id,'explain');await c(`[data-group=exA][data-id=${ec}]`);await c(`[data-group=exB][data-id=${ee}]`);await c('[data-act=check]');await c('[data-act=next]');
  const ta=m.transfer.options.find(o=>o.correct).id, tw=m.transfer.why.find(o=>o.correct).id;
  await both(id,'transfer');await c(`[data-group=trA][data-id=${ta}]`);await c(`[data-group=trB][data-id=${tw}]`);await c('[data-act=check]');await c('[data-act=next]');
  await both(id,'summary');const h=await p.textContent('#step-h'); if(!h.startsWith('Discovery')) throw new Error('not at summary: '+h);
 }catch(e){fails.push(id+': '+e.message.split('\n')[0]);}
}
console.log('missions',ids.length,'fails',fails.length);fails.forEach(f=>console.log(' ',f));
console.log('max scrollWidth',maxW);const vals=Object.entries(arts);const none=vals.filter(([k,v])=>v==='NONE').map(x=>x[0]);const seen={};const dup=[];vals.forEach(([k,v])=>{if(v==='NONE')return;if(seen[v])dup.push(k+' = '+seen[v]);else seen[v]=k;});console.log('pages',vals.length,'without image',none.length,none.slice(0,8),'duplicates',dup.length,dup.slice(0,8));console.log('errors',errs.slice(0,5));
process.exitCode=(fails.length||errs.length||dup.length||none.length)?1:0;
await b.close();})();
