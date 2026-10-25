/* ===================== Records, gates and storage ===================== */
var app = {
  view:"home", missionId:null, records:{}, stale:{}, best:{}, lastMission:null,
  prefs:{reduceMotion:false, narration:true, grade:1},
  storageOk:true, ui:{feedback:null, busy:false, confirmReset:false, settingsOpen:false, activeSlot:"s1", lastTrialAt:null, copied:false},
  lastStepKey:null, hasRendered:false
};
function engineOf(m){ return ENGINES[m.engine]; }
function newRecord(m){
  return {gameId:GAME_ID, missionId:m.missionId, contentVersion:m.contentVersion, grade:m.grade, step:"brief",
    prediction:{choice:null,reason:null}, settings:engineOf(m).defaults(m.play), trials:[],
    answers:{explanation:{a:null,b:null,checks:0,checked:null}, transfer:{a:null,b:null,checks:0,checked:null,hintsAtSolve:null}},
    hints:{play:0,explanation:0,transfer:0}, interacted:false, startedAt:new Date().toISOString(), updatedAt:new Date().toISOString()};
}
function optionIds(list){ return list.map(function(o){return o.id;}); }
function pick(v, allowed){ return allowed.indexOf(v)>=0?v:null; }
function clampInt(v,lo,hi){ v=Math.floor(Number(v)); return isFinite(v)?Math.max(lo,Math.min(hi,v)):lo; }
function isChecked(x){ return !!(x.checked&&x.checked.a===x.a&&x.checked.b===x.b); }

function sanitizeRecord(id, r){
  var m=CONTENT[id]; if(!m||!r||typeof r!=="object") return {drop:true};
  if(r.gameId!==GAME_ID||r.missionId!==id) return {drop:true};
  if(r.contentVersion!==m.contentVersion) return {stale:r};
  var en=engineOf(m), f=newRecord(m);
  f.startedAt=typeof r.startedAt==="string"?r.startedAt:f.startedAt;
  var p=r.prediction||{};
  f.prediction.choice=pick(p.choice,optionIds(m.prediction.options));
  f.prediction.reason=pick(p.reason,optionIds(m.prediction.reasons));
  f.settings=en.sanitize(m.play,r.settings);
  f.trials=(Array.isArray(r.trials)?r.trials:[]).slice(-MAX_TRIALS).map(function(t){ return {at:typeof (t&&t.at)==="string"?t.at:"", settings:en.sanitize(m.play,t&&t.settings)}; });
  var ans=r.answers||{};
  [["explanation",m.explanation.claims,m.explanation.evidence],["transfer",m.transfer.options,m.transfer.why]].forEach(function(k){
    var src=ans[k[0]]||{}, dst=f.answers[k[0]];
    dst.a=pick(src.a,optionIds(k[1])); dst.b=pick(src.b,optionIds(k[2])); dst.checks=clampInt(src.checks,0,999);
    if(src.checked&&src.checked.a===dst.a&&src.checked.b===dst.b) dst.checked={a:dst.a,b:dst.b};
  });
  var tr=ans.transfer||{};
  f.answers.transfer.hintsAtSolve=tr.hintsAtSolve==null?null:clampInt(tr.hintsAtSolve,0,3);
  var h=r.hints||{}; f.hints={play:clampInt(h.play,0,3), explanation:clampInt(h.explanation,0,3), transfer:clampInt(h.transfer,0,3)};
  if(f.answers.transfer.hintsAtSolve!=null&&f.answers.transfer.hintsAtSolve>f.hints.transfer) f.answers.transfer.hintsAtSolve=f.hints.transfer;
  f.interacted=r.interacted===true||f.trials.length>0;
  f.step=STEPS.indexOf(r.step)>=0?r.step:"brief";
  f.step=clampStep(m,f);
  return {record:f};
}

// Completion is recomputed from answers and trials every time, never read from saved flags.
function evaluateGroup(options, id){
  var o=options.filter(function(x){return x.id===id;})[0];
  if(!o) return {status:"missing"};
  return o.correct?{status:"ok"}:{status:"wrong",text:o.feedback};
}
function evaluatePair(A,a,B,b){
  var ra=evaluateGroup(A,a), rb=evaluateGroup(B,b);
  if(ra.status==="missing"||rb.status==="missing") return {status:"missing",text:"Pick one answer in each part first."};
  if(ra.status==="wrong") return ra; if(rb.status==="wrong") return rb;
  return {status:"ok"};
}
function explanationOk(m,rec){ var e=rec.answers.explanation; return evaluatePair(m.explanation.claims,e.a,m.explanation.evidence,e.b).status==="ok"; }
function transferOk(m,rec){ var t=rec.answers.transfer; return evaluatePair(m.transfer.options,t.a,m.transfer.why,t.b).status==="ok"; }
function gate(m, rec, step){
  switch(step){
    case "prediction": return !!rec.prediction.choice;
    case "play": return engineOf(m).complete(m.play, rec.trials);
    case "explanation": return explanationOk(m,rec)&&isChecked(rec.answers.explanation);
    case "transfer": return transferOk(m,rec)&&isChecked(rec.answers.transfer);
    default: return true;
  }
}
function clampStep(m, rec){ var t=STEPS.indexOf(rec.step); for(var i=0;i<t;i++){ if(!gate(m,rec,STEPS[i])) return STEPS[i]; } return rec.step; }
function progressOf(m, rec){
  if(!rec) return {explored:false,practised:false,demonstrated:false,assisted:false};
  var practised=gate(m,rec,"play")&&gate(m,rec,"explanation");
  var solved=practised&&gate(m,rec,"transfer")&&rec.answers.transfer.hintsAtSolve!=null;
  return {explored:rec.interacted||rec.trials.length>0, practised:practised, demonstrated:solved&&rec.answers.transfer.hintsAtSolve===0, assisted:solved&&rec.answers.transfer.hintsAtSolve>0};
}
function updateBest(m,rec){
  var p=progressOf(m,rec), b=app.best[m.missionId]||{demonstrated:false,assisted:false,discovered:false,contentVersion:m.contentVersion,at:""};
  if(p.demonstrated&&!b.demonstrated){ b.demonstrated=true; b.at=new Date().toISOString(); }
  if(p.assisted) b.assisted=true;
  if(p.demonstrated||p.assisted) b.discovered=true;
  app.best[m.missionId]=b;
}
function discovered(id){ var b=app.best[id]; var m=CONTENT[id]; var p=progressOf(m,app.records[id]); return !!(b&&b.discovered)||p.demonstrated||p.assisted; }

function storageAvailable(){ try{ var k="__sl_probe"; localStorage.setItem(k,"1"); localStorage.removeItem(k); return true; }catch(e){ return false; } }
function load(){
  app.storageOk=storageAvailable(); if(!app.storageOk) return;
  var data=null; try{ data=JSON.parse(localStorage.getItem(STORE_KEY)||"null"); }catch(e){ data=null; }
  if(!data||typeof data!=="object"||data.gameId!==GAME_ID) return;
  if(data.prefs){ app.prefs.reduceMotion=data.prefs.reduceMotion===true; app.prefs.narration=data.prefs.narration!==false; var gr=clampInt(data.prefs.grade,1,6); app.prefs.grade=gr; }
  if(data.best&&typeof data.best==="object") Object.keys(data.best).forEach(function(id){ var b=data.best[id]; if(CONTENT[id]&&b&&b.contentVersion===CONTENT[id].contentVersion) app.best[id]={demonstrated:b.demonstrated===true,assisted:b.assisted===true,discovered:b.discovered===true,contentVersion:b.contentVersion,at:String(b.at||"")}; });
  var recs=data.records&&typeof data.records==="object"?data.records:{};
  Object.keys(recs).forEach(function(id){ var res=sanitizeRecord(id,recs[id]); if(res.record) app.records[id]=res.record; else if(res.stale) app.stale[id]=res.stale; });
  if(data.stale&&typeof data.stale==="object") Object.keys(data.stale).forEach(function(id){ if(CONTENT[id]&&!app.stale[id]) app.stale[id]=data.stale[id]; });
  if(typeof data.lastMission==="string"&&CONTENT[data.lastMission]) app.lastMission=data.lastMission;
}
function snapshot(){ return {gameId:GAME_ID, storeVersion:STORE_VERSION, savedAt:new Date().toISOString(), lastMission:app.lastMission, prefs:app.prefs, records:app.records, best:app.best, stale:app.stale}; }
function save(){ if(!app.storageOk) return; try{ localStorage.setItem(STORE_KEY, JSON.stringify(snapshot())); }catch(e){ app.storageOk=false; } }
function touch(rec){ rec.updatedAt=new Date().toISOString(); }
