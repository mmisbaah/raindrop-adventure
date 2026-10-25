/* ===================== Page art =====================
   Each mission step gets its own picture, composed from that mission's scene, items and results:
   brief = the scene; predict = a close-up with Drip wondering; test = a working board that follows the
   child's choices; evidence = before/after or a chart of the tests; explain = a notebook spread;
   new problem = its own scene; discovery = a postcard. */
var BG_PIECES={sky:1,ground:1,sea:1,label:1,note:1,divider:1,arrow:1,lens:1,bars:1};
function innerScene(entries, vars){ var h=''; (entries||[]).forEach(function(e){ h+=drawEntry(e,vars||{}); }); return h; }
function nest(entries, vars, x, y, w, h, vb){ return '<svg x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" viewBox="'+(vb||"0 0 400 240")+'" preserveAspectRatio="xMidYMid slice">'+innerScene(entries,vars)+'</svg>'; }
function nestRaw(body, x, y, w, h, vb, par){ return '<svg x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" viewBox="'+(vb||"0 0 400 240")+'" preserveAspectRatio="'+(par||"xMidYMid slice")+'">'+body+'</svg>'; }
function artSVG(title, build){ var id="t"+(++uid); var h='<svg viewBox="0 0 400 240" role="img" aria-labelledby="'+id+'"><title id="'+id+'">'+esc(title)+'</title>'+marker(); return h+build()+'</svg>'; }
function clip(s,n){ s=String(s); return s.length>n?s.slice(0,n-1)+"…":s; }
function focusOf(entries){
  var xs=0, ys=0, n=0;
  (entries||[]).forEach(function(e){ if(BG_PIECES[e[0]]||typeof e[1]!=="number"||typeof e[2]!=="number") return; var s=typeof e[3]==="number"?e[3]:1; xs+=e[1]; ys+=e[2]-(CENTERED[e[0]]?0:30*s); n++; });
  if(!n) return [200,120];
  return [Math.max(110,Math.min(290,xs/n)), Math.max(66,Math.min(174,ys/n))];
}
function cropBox(m){ var f=focusOf(m.scene); return (f[0]-110).toFixed(0)+' '+(f[1]-66).toFixed(0)+' 220 132'; }
function baseVars(m){ return experimentVars(m, engineOf(m).defaults(m.play), null); }
function drawIcon(spec, cx, cy, size){
  if(!spec) return '';
  var n=spec[0], s=typeof spec[1]==="number"?spec[1]:0.7, o=spec.slice(typeof spec[1]==="number"?2:1);
  var y=CENTERED[n]?50:(n==="rain"?24:90);
  return '<g transform="translate('+(cx-size/2).toFixed(1)+' '+(cy-size/2).toFixed(1)+') scale('+(size/100).toFixed(3)+')">'+g(50,y,s,(KIT[n]||function(){return "";})(o))+'</g>';
}
function token(cx, cy, r, text){ return '<path d="M'+cx+' '+(cy-r)+' C'+cx+' '+(cy-r)+' '+(cx-r*.8)+' '+(cy-r*.1)+' '+(cx-r*.8)+' '+(cy+r*.3)+' a'+(r*.8)+' '+(r*.8)+' 0 0 0 '+(r*1.6)+' 0 C'+(cx+r*.8)+' '+(cy-r*.1)+' '+cx+' '+(cy-r)+' '+cx+' '+(cy-r)+'Z" fill="var(--water)"/><text x="'+cx+'" y="'+(cy+r*.55)+'" text-anchor="middle" class="lbl">'+esc(text)+'</text>'; }
function card(x, y, w, h, icon, label, state, num){
  var stroke=state==="on"?"var(--primary-edge)":state==="ok"?"var(--good)":state==="no"?"var(--coral)":"var(--line)";
  var o='<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="10" fill="var(--surface)" stroke="'+stroke+'" stroke-width="'+(state?4:2)+'"/>';
  var isz=Math.min(w*0.62,h*0.62);
  if(!icon){
    // No picture for this card: show its words, wrapped, instead of a number that matches nothing on screen
    var per=Math.max(5,Math.floor((w-8)/(w<60?4.6:5.4))), words=String(label||"").split(" "), lines=[], cur="";
    words.forEach(function(wd){ if((cur+" "+wd).trim().length>per&&cur){ lines.push(cur); cur=wd; } else cur=(cur+" "+wd).trim(); });
    if(cur) lines.push(cur);
    var maxL=Math.max(1,Math.floor((h-8)/(w<60?10:12))); if(lines.length>maxL){ lines=lines.slice(0,maxL); lines[maxL-1]=clip(lines[maxL-1]+"…",per); }
    var fs=w<60?8.5:10, lh=w<60?10:12, top=y+h/2-(lines.length-1)*lh/2+fs/3;
    lines.forEach(function(L,i){ o+='<text x="'+(x+w/2)+'" y="'+(top+i*lh).toFixed(1)+'" text-anchor="middle" style="font-size:'+fs+'px">'+esc(L)+'</text>'; });
  } else o+=drawIcon(icon, x+w/2, y+h*0.42, isz);
  if(label&&icon&&w>=60) o+='<text x="'+(x+w/2)+'" y="'+(y+h-7)+'" text-anchor="middle" style="font-size:9px">'+esc(clip(label, Math.max(8,Math.floor(w/5.2))))+'</text>';
  if(state==="on") o+='<rect x="'+(x+w-44)+'" y="'+(y+4)+'" width="40" height="15" rx="7.5" fill="var(--primary)"/><text x="'+(x+w-24)+'" y="'+(y+15)+'" text-anchor="middle" style="font-size:9px;font-weight:800;fill:var(--primary-ink);stroke:none">picked</text>';
  if(state==="ok") o+='<circle cx="'+(x+w-10)+'" cy="'+(y+10)+'" r="10" fill="var(--good)"/><path d="M'+(x+w-15)+' '+(y+10)+' l3.5 3.5 l7 -7" stroke="var(--surface)" stroke-width="2.6" fill="none" stroke-linecap="round"/>';
  if(state==="no") o+='<circle cx="'+(x+w-10)+'" cy="'+(y+10)+'" r="10" fill="var(--coral)"/><path d="M'+(x+w-14)+' '+(y+6)+' l8 8 M'+(x+w-6)+' '+(y+6)+' l-8 8" stroke="var(--surface)" stroke-width="2.6" stroke-linecap="round"/>';
  return o;
}
function thought(cx, cy, rx, ry, count){
  var o='<circle cx="'+(cx-rx*0.9)+'" cy="'+(cy+ry+34)+'" r="5" fill="var(--surface)" stroke="var(--line)" stroke-width="2"/><circle cx="'+(cx-rx*0.7)+'" cy="'+(cy+ry+14)+'" r="9" fill="var(--surface)" stroke="var(--line)" stroke-width="2"/>';
  o+='<ellipse cx="'+cx+'" cy="'+cy+'" rx="'+rx+'" ry="'+ry+'" fill="var(--surface)" stroke="var(--line)" stroke-width="3"/>';
  o+='<text x="'+cx+'" y="'+(cy+(count?6:18))+'" text-anchor="middle" class="bigq">?</text>';
  if(count){ var L="ABCDE"; for(var i=0;i<count;i++){ var x=cx-(count-1)*15+i*30; o+='<circle cx="'+x+'" cy="'+(cy+ry*0.62)+'" r="10" fill="var(--info-bg)" stroke="var(--primary-edge)" stroke-width="2"/><text x="'+x+'" y="'+(cy+ry*0.62+4)+'" text-anchor="middle" class="lbl">'+L[i]+'</text>'; } }
  return o;
}

/* --- Predict: close-up of the mission's own scene, Drip wondering --- */
function predictionBody(m, small){
  var h=nest(m.scene, baseVars(m), 0,0,400,240, cropBox(m));
  h+='<rect width="400" height="240" fill="var(--surface)" opacity=".22"/>';
  h+=thought(small?150:140, small?80:78, small?62:70, small?44:50, small?0:m.prediction.options.length);
  h+=g(58,234,0.85,KIT.drip());
  return h;
}
function predictionArt(m){ return artSVG("Close-up of the scene. Drip wonders: "+m.prediction.question, function(){ return predictionBody(m); }); }

/* --- Test: a working board for each kind of activity --- */
function selectBody(m, s, res){
  var c=m.play, n=c.items.length, cols=n<=3?n:3, rows=Math.ceil(n/cols), gap=12;
  var cw=Math.min(112,(352-(cols-1)*gap)/cols), ch=rows===1?118:86, x0=(400-(cols*cw+(cols-1)*gap))/2, y0=rows===1?60:22;
  var o='<rect width="400" height="240" fill="var(--sky)"/><rect x="10" y="12" width="380" height="216" rx="18" fill="var(--sand)"/><text x="22" y="'+(rows===1?42:14)+'" class="lbl">'+(rows===1?esc(clip(m.title+": clue board",40)):'')+'</text>';
  c.items.forEach(function(it,i){
    var r=Math.floor(i/cols), k=i%cols, on=s.chosen.indexOf(it.id)>=0, st=on?"on":"";
    if(on&&res) st=res.notes.some(function(n){return n.id===it.id;})?"no":"ok";
    o+='<g class="tap" data-act="pick" data-id="'+it.id+'">'+card(x0+k*(cw+gap), y0+r*(ch+gap), cw, ch, it.icon, it.label, st, i+1)+'</g>';
  });
  o+='<g transform="translate(352 196)"><circle r="18" fill="var(--glass)" fill-opacity=".5" stroke="var(--lid)" stroke-width="5"/><path d="M13 13 L30 30" stroke="var(--lid)" stroke-width="8" stroke-linecap="round"/></g>';
  return o;
}
function sortBody(m, s){
  var c=m.play, k=c.bins.length, gap=14, bw=(372-(k-1)*gap)/k;
  var o='<rect width="400" height="240" fill="var(--sky)"/><rect y="128" width="400" height="112" fill="var(--grass)"/>';
  var left=c.items.filter(function(it){ return !s.placed[it.id]; });
  var cw=Math.min(58,(380-(left.length-1)*8)/Math.max(1,left.length));
  var x0=(400-(left.length*cw+(left.length-1)*8))/2;
  left.forEach(function(it,i){ o+=card(x0+i*(cw+8), 16, cw, cw, it.icon, it.label, "", c.items.indexOf(it)+1); });
  if(!left.length) o+='<text x="200" y="48" text-anchor="middle" class="lbl">All sorted</text>';
  c.bins.forEach(function(b,i){
    var x=14+i*(bw+gap), y=136;
    o+='<path d="M'+x+' '+y+' H'+(x+bw)+' L'+(x+bw-10)+' 226 H'+(x+10)+' Z" fill="var(--sand)" stroke="var(--trunk)" stroke-width="3"/>';
    for(var j=1;j<4;j++) o+='<line x1="'+(x+4+j*2)+'" x2="'+(x+bw-4-j*2)+'" y1="'+(y+j*22)+'" y2="'+(y+j*22)+'" stroke="var(--trunk)" stroke-opacity=".4" stroke-width="2"/>';
    o+='<text x="'+(x+bw/2)+'" y="'+(y-6)+'" text-anchor="middle" class="lbl">'+esc(clip(b.label, Math.floor(bw/6.5)))+'</text>';
    var inside=c.items.filter(function(it){ return s.placed[it.id]===b.id; });
    inside.forEach(function(it,j){ var cs=34, per=Math.max(1,Math.floor((bw-20)/(cs+4))); o+=card(x+10+(j%per)*(cs+4), y+12+Math.floor(j/per)*(cs+4), cs, cs, it.icon, it.label, "", c.items.indexOf(it)+1); });
  });
  return o;
}
function sequenceBody(m, s){
  var c=m.play, n=c.cards.length, by={};
  c.cards.forEach(function(k){ by[k.id]=k; });
  var o='<rect width="400" height="240" fill="var(--water)"/><rect width="400" height="74" fill="var(--sand)"/><path d="M0 74 q20 -6 40 0 t40 0 t40 0 t40 0 t40 0 t40 0 t40 0 t40 0 t40 0 t40 0" fill="var(--sand)"/>';
  var pts=[]; for(var i=0;i<n;i++){ var t=n===1?0.5:i/(n-1); pts.push([40+t*320, 160+Math.sin(t*Math.PI*1.6)*36]); }
  o+='<path d="M'+pts.map(function(p){return p[0].toFixed(0)+' '+p[1].toFixed(0);}).join(' L')+'" stroke="var(--surface)" stroke-width="3" stroke-dasharray="4 7" fill="none"/>';
  pts.forEach(function(p,i){
    var id=s.order[i];
    o+='<ellipse cx="'+p[0].toFixed(0)+'" cy="'+(p[1]+10).toFixed(0)+'" rx="30" ry="12" fill="var(--metal)"/>';
    if(id){ var k=by[id]; o+=card(p[0]-22, p[1]-38, 44, 44, k.icon, k.label, "", c.cards.indexOf(k)+1); }
    o+='<circle cx="'+p[0].toFixed(0)+'" cy="'+(p[1]+10).toFixed(0)+'" r="9" fill="var(--primary)"/><text x="'+p[0].toFixed(0)+'" y="'+(p[1]+14).toFixed(0)+'" text-anchor="middle" class="lbl" style="fill:var(--primary-ink);stroke:none">'+(i+1)+'</text>';
  });
  var left=c.display.filter(function(id){ return s.order.indexOf(id)<0; });
  left.forEach(function(id,i){ var k=by[id]; o+=card(16+i*56, 12, 46, 46, k.icon, k.label, "", c.cards.indexOf(k)+1); });
  if(!left.length) o+='<text x="20" y="42" class="lbl">Every step is on a stone</text>';
  return o;
}
function experimentBody(m, s, res){
  var c=m.play, rows=c.controls.filter(function(x){ return !x.decor; });
  var o=innerScene(m.scene, experimentVars(m,s,res));
  var h=22+rows.length*15;
  o+='<g transform="translate(262 10)"><rect width="130" height="'+h+'" rx="8" fill="var(--surface)" stroke="var(--line)" stroke-width="2"/><rect x="45" y="-4" width="40" height="10" rx="3" fill="var(--metal)"/>';
  o+='<text x="10" y="18" class="lbl" style="font-size:10px">Test set-up</text>';
  rows.forEach(function(x,i){ var v=x.type==="toggle"?(s[x.id]?"on":"off"):((x.options.filter(function(q){return q.v===s[x.id];})[0]||{}).label||""); o+='<text x="10" y="'+(33+i*15)+'" style="font-size:9px">'+esc(clip(x.label.replace(/\?$/,"")+": "+v, 26))+'</text>'; });
  return o+'</g>';
}
function diagramBody(m, s, result, active){
  var c=m.play, o=innerScene(m.scene,{});
  c.slots.forEach(function(sl){
    var st=result?(result.notes.some(function(n){return n.id===sl.id;})?"no":"ok"):"";
    var col=st==="ok"?"var(--good)":st==="no"?"var(--try)":(active===sl.id?"var(--coral)":"var(--sea)");
    o+='<path d="'+sl.path+'" fill="none" stroke="'+col+'" stroke-width="'+(active===sl.id?5:3.5)+'" stroke-linecap="round" marker-end="url(#ah'+uid+')"/>';
    o+='<text class="lbl" x="'+sl.at[0]+'" y="'+sl.at[1]+'" text-anchor="'+sl.anchor+'">'+esc(s.slots[sl.id]?c.cards[s.slots[sl.id]]:"?")+'</text>';
  });
  return o;
}
function diagramSVG(m, s, result, active){
  var c=m.play, title="Diagram. "+c.slots.map(function(sl){ return sl.label+": "+(s.slots[sl.id]?c.cards[s.slots[sl.id]]:"empty"); }).join(". ")+".";
  return artSVG(title, function(){ return diagramBody(m,s,result,active); });
}
function playBody(m, s, res){
  if(m.engine==="select") return selectBody(m,s,res);
  if(m.engine==="sort") return sortBody(m,s);
  if(m.engine==="sequence") return sequenceBody(m,s);
  if(m.engine==="experiment") return experimentBody(m,s,res);
  return diagramBody(m,s,res,null);
}
function playArt(m, s, res){
  var c=m.play, t=m.alt;
  if(m.engine==="select") t="Clue board with "+c.items.length+" cards. Picked: "+s.chosen.length+".";
  else if(m.engine==="sort") t="Sorting baskets: "+c.bins.map(function(b){return b.label;}).join(", ")+". Sorted: "+Object.keys(s.placed).length+" of "+c.items.length+".";
  else if(m.engine==="sequence") t="Stepping stones across the lagoon, one for each step. Placed: "+s.order.length+" of "+c.cards.length+".";
  else if(m.engine==="experiment") t=m.alt+" Test set-up: "+settingsText(c,s)+".";
  return artSVG(t, function(){ return playBody(m,s,res); });
}

/* --- Evidence: before/after for checked answers, a chart for experiments --- */
function outcomeRank(c, id){ if(c.mode==="risk") return Number(String(id).slice(1)); var i=c.outcomes.map(function(o){return o.id;}).indexOf(id); return c.outcomes.length-i; }
function evidenceArt(m, rec){
  if(m.engine==="experiment"){
    var c=m.play, en=ENGINES.experiment, pair=en.fairPair(c,rec.trials)||en.differPair(c,rec.trials)||[];
    var max=c.mode==="risk"?c.risks.length:c.outcomes.length;
    return artSVG("Chart of your "+rec.trials.length+" tests. Taller bars mean "+(c.mode==="risk"?"more things got in":"a bigger result")+".", function(){
      var n=rec.trials.length, bw=Math.min(46,250/Math.max(1,n)), gap=12, x0=56;
      var o='<rect width="400" height="240" fill="var(--surface-2)"/><rect x="36" y="22" width="300" height="186" rx="12" fill="var(--surface)" stroke="var(--line)" stroke-width="2"/>';
      o+='<text x="48" y="42" class="lbl">'+esc(clip(c.measure,38))+'</text><line x1="50" y1="184" x2="324" y2="184" stroke="var(--ink)" stroke-width="2"/>';
      rec.trials.forEach(function(t,i){
        var r=en.run(c,t.settings), hgt=12+96*(outcomeRank(c,r.outcome)/Math.max(1,max)), x=x0+i*(bw+gap), on=pair.indexOf(i)>=0;
        o+='<rect x="'+x+'" y="'+(184-hgt).toFixed(0)+'" width="'+bw+'" height="'+hgt.toFixed(0)+'" rx="6" fill="'+(on?'var(--primary)':'var(--metal)')+'" stroke="'+(on?'var(--primary-edge)':'none')+'" stroke-width="2"/>';
        o+='<text x="'+(x+bw/2)+'" y="200" text-anchor="middle" style="font-size:9px">Test '+(i+1)+'</text>';
        if(on) o+='<text x="'+(x+bw/2)+'" y="'+(178-hgt).toFixed(0)+'" text-anchor="middle" style="font-size:8.5px">'+esc(clip(r.label,14))+'</text>';
      });
      o+=g(366,226,0.6,KIT.drip())+'<text x="366" y="120" text-anchor="middle" class="lbl" style="font-size:10px">compare</text>';
      return o;
    });
  }
  var i=firstPass(m,rec), s=i>=0?rec.trials[i].settings:rec.settings, res=i>=0?engineOf(m).run(m.play,s):null;
  return artSVG("Before and after. Left: your prediction. Right: your checked answer.", function(){
    var o='<rect width="400" height="240" fill="var(--surface-2)"/>';
    o+='<text x="14" y="42" class="lbl">Before: my prediction</text><text x="210" y="42" class="lbl">After: my checked answer</text>';
    o+=nestRaw(predictionBody(m,true), 8, 52, 186, 112, null, 'xMidYMid meet');
    o+=nestRaw(playBody(m,s,res), 206, 52, 186, 112, null, 'xMidYMid meet');
    o+='<rect x="8" y="52" width="186" height="112" rx="6" fill="none" stroke="var(--line)" stroke-width="2"/><rect x="206" y="52" width="186" height="112" rx="6" fill="none" stroke="var(--good)" stroke-width="3"/>';
    o+='<circle cx="380" cy="62" r="13" fill="var(--good)"/><path d="M373 62 l5 5 l9 -10" stroke="var(--surface)" stroke-width="3.5" fill="none" stroke-linecap="round"/>';
    o+='<path d="M170 196 C190 182 214 182 232 196" stroke="var(--coral)" stroke-width="3" fill="none" marker-end="url(#ah'+uid+')"/>'+g(120,226,0.55,KIT.drip())+'<text x="250" y="204" class="lbl">'+(i>=0?'Checked on try '+(i+1):'Not checked yet')+'</text>';
    return o;
  });
}

/* --- Explain: notebook spread of claim and evidence --- */
function explanationArt(m){
  return artSVG("An open notebook. Left page: the mission scene for your claim. Right page: a close-up for your evidence.", function(){
    var o='<rect width="400" height="240" fill="var(--sand)"/>';
    o+='<rect x="24" y="22" width="352" height="200" rx="10" fill="var(--trunk)" opacity=".25"/>';
    o+='<rect x="30" y="18" width="168" height="200" rx="8" fill="var(--surface)"/><rect x="202" y="18" width="168" height="200" rx="8" fill="var(--surface)"/>';
    for(var y=150;y<=204;y+=14){ o+='<line x1="44" x2="186" y1="'+y+'" y2="'+y+'" stroke="var(--line)" stroke-width="1.5"/><line x1="216" x2="358" y1="'+y+'" y2="'+y+'" stroke="var(--line)" stroke-width="1.5"/>'; }
    for(var r=30;r<=206;r+=22) o+='<circle cx="200" cy="'+r+'" r="4" fill="none" stroke="var(--metal)" stroke-width="2.5"/>';
    o+='<text x="44" y="38" class="lbl">My claim</text><text x="216" y="38" class="lbl">My evidence</text>';
    o+=nest(m.scene, baseVars(m), 44, 46, 142, 92);
    o+='<rect x="44" y="46" width="142" height="92" fill="none" stroke="var(--line)" stroke-width="2"/>';
    o+=nest(m.scene, baseVars(m), 216, 46, 142, 92, cropBox(m));
    o+='<rect x="216" y="46" width="142" height="92" fill="none" stroke="var(--line)" stroke-width="2"/>';
    o+='<g transform="translate(330 112)"><circle r="20" fill="var(--glass)" fill-opacity=".35" stroke="var(--lid)" stroke-width="5"/><path d="M14 14 L28 28" stroke="var(--lid)" stroke-width="7" stroke-linecap="round"/></g>';
    o+='<path d="M150 182 C176 166 222 166 250 182" stroke="var(--coral)" stroke-width="3" fill="none" marker-end="url(#ah'+uid+')"/><text x="200" y="164" text-anchor="middle" class="lbl">because</text>';
    o+='<g transform="translate(360 214) rotate(-35)"><rect x="-40" y="-5" width="70" height="10" rx="2" fill="var(--sun)"/><path d="M30 -5 L42 0 L30 5 Z" fill="var(--wall)"/><rect x="-46" y="-5" width="8" height="10" fill="var(--coral)"/></g>';
    return o;
  });
}

/* --- Discovery: a postcard from this mission --- */
function summaryArt(m, solo){
  return artSVG("A discovery postcard for "+m.number+", "+m.title+", with a stamp.", function(){
    var o='<rect width="400" height="240" fill="var(--water)"/><path d="M0 170 Q100 150 200 168 T400 160 V240 H0 Z" fill="var(--sand)"/>';
    o+='<g transform="rotate(-4 200 120)"><rect x="36" y="28" width="328" height="184" rx="10" fill="var(--surface)" stroke="var(--line)" stroke-width="2"/>';
    o+=nest(m.scene, baseVars(m), 50, 42, 190, 120);
    o+='<line x1="252" y1="48" x2="252" y2="198" stroke="var(--line)" stroke-width="2"/>';
    o+='<g transform="translate(316 74)"><rect x="-30" y="-30" width="60" height="64" rx="4" fill="var(--info-bg)" stroke="var(--coral)" stroke-width="3" stroke-dasharray="5 3"/><path d="M0 -20 C0 -20 -16 0 -16 10 a16 16 0 0 0 32 0 C16 0 0 -20 0 -20Z" fill="var(--water)"/><path d="M-7 10 l5 5 l10 -11" stroke="var(--surface)" stroke-width="3" fill="none" stroke-linecap="round"/></g>';
    o+='<text x="262" y="134" class="lbl">Discovery!</text><text x="262" y="150" style="font-size:10px">'+esc(m.number)+'</text>';
    o+='<text x="262" y="166" style="font-size:10px">'+esc(clip(m.title,18))+'</text><text x="262" y="182" style="font-size:10px">Grade '+m.grade+'</text>';
    o+='<text x="56" y="186" class="lbl">'+esc(clip(m.concept,34))+'</text></g>';
    return o;
  });
}

/* --- The picture to study, shown above answer boards --- */
KIT.rainbow=function(){ var c=["var(--coral)","var(--sun)","var(--grass)","var(--water)"], h=""; c.forEach(function(col,i){ var r=40-i*7; h+='<path d="M'+(-r)+' 0 A'+r+' '+r+' 0 0 1 '+r+' 0" stroke="'+col+'" stroke-width="6" fill="none"/>'; }); return h; };
function lookArt(m){
  var f=focusOf(m.scene);
  return artSVG("The picture to look at. "+m.alt, function(){
    var o=innerScene(m.scene, baseVars(m));
    o+='<circle cx="'+f[0].toFixed(0)+'" cy="'+f[1].toFixed(0)+'" r="58" fill="none" stroke="var(--sun)" stroke-width="6" stroke-dasharray="2 10" stroke-linecap="round"/>';
    o+='<g transform="translate(372 30)"><circle r="16" fill="var(--glass)" fill-opacity=".45" stroke="var(--lid)" stroke-width="5"/><path d="M11 11 L22 22" stroke="var(--lid)" stroke-width="7" stroke-linecap="round"/></g>';
    o+='<rect x="8" y="8" width="118" height="22" rx="11" fill="var(--surface)" stroke="var(--line)" stroke-width="2"/><text x="67" y="23" text-anchor="middle" class="lbl" style="stroke:none">Look closely</text>';
    return o;
  });
}
function lookThenBoard(m, s, res){
  return '<p class="eyebrow">The picture</p><div class="scene">'+lookArt(m)+'</div><p class="eyebrow">Your answer board</p><div class="scene">'+playArt(m,s,res)+'</div>';
}
