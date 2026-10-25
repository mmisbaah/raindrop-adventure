/* ===================== Controller ===================== */
var appEl=document.getElementById("app"), liveEl=document.getElementById("live");
function current(){ return app.missionId?{m:CONTENT[app.missionId],rec:app.records[app.missionId]}:null; }
function announce(t){ liveEl.textContent=""; setTimeout(function(){ liveEl.textContent=t; },30); }
function render(){
  document.getElementById("root").classList.toggle("rm", app.prefs.reduceMotion);
  var c=current(), key;
  document.documentElement.classList.toggle("home-mode", app.view==="home");
  if(app.view==="mission"&&c){ appEl.innerHTML=renderMission(c.m,c.rec); key=c.m.missionId+":"+c.rec.step; }
  else if(app.view==="home"){ appEl.innerHTML=renderHome(); key="home"; }
  else { appEl.innerHTML=renderOverview(); key="overview:"+app.prefs.grade; }
  if(key!==app.lastStepKey){
    app.lastStepKey=key; window.scrollTo(0,0);
    var hEl=document.getElementById(app.view==="mission"?"step-h":(app.view==="home"?"home-h":"ov-h"));
    if(hEl&&app.hasRendered) hEl.focus({preventScroll:true});
  }
  app.hasRendered=true;
}
function rerenderKeepFocus(sel){ render(); if(sel){ var el=appEl.querySelector(sel); if(el) el.focus({preventScroll:true}); } }
function cssq(v){ return String(v).replace(/"/g,'\\"'); }

function openMission(id){
  var m=CONTENT[id]; if(!m) return;
  if(!app.records[id]){ app.records[id]=newRecord(m); delete app.stale[id]; }
  app.missionId=id; app.lastMission=id; app.view="mission"; app.prefs.grade=m.grade;
  app.ui.feedback=null; app.ui.confirmReset=false; app.ui.activeSlot="s1"; app.ui.lastTrialAt=null;
  save(); render();
}
function go(delta){
  var c=current(); if(!c) return;
  if(delta>0&&!gate(c.m,c.rec,c.rec.step)) return;
  var j=Math.max(0,Math.min(STEPS.length-1,STEPS.indexOf(c.rec.step)+delta));
  c.rec.step=STEPS[j]; app.ui.feedback=null; app.ui.confirmReset=false;
  if(c.rec.step==="summary") updateBest(c.m,c.rec);
  touch(c.rec); save(); render();
}
function labels(list){ return list.map(function(o){return o.label;}).join(". "); }
function stepText(m,rec){
  var p=m.play, extra="";
  if(m.engine==="select"||m.engine==="sort") extra=labels(p.items);
  if(m.engine==="sequence") extra=labels(p.cards);
  if(m.engine==="sort") extra+=". Groups: "+labels(p.bins);
  var map={brief:m.brief.guide, prediction:m.prediction.question+" "+labels(m.prediction.options), play:p.instruction+" "+extra,
    evidence:"Compare what you predicted with what the test showed.",
    explanation:m.explanation.claimPrompt+" "+labels(m.explanation.claims)+". "+m.explanation.evidencePrompt+" "+labels(m.explanation.evidence),
    transfer:m.transfer.text+" "+m.transfer.question+" "+labels(m.transfer.options), summary:m.summary.idea};
  return map[rec.step]||"";
}
function speak(text){
  try{
    if(!("speechSynthesis" in window)){ announce("Read-aloud isn't available in this browser."); return; }
    window.speechSynthesis.cancel(); var u=new SpeechSynthesisUtterance(text); u.rate=.95; u.lang="en"; window.speechSynthesis.speak(u);
  }catch(e){ announce("Read-aloud isn't available here."); }
}
function runTest(){
  var c=current(); if(!c||app.ui.busy||c.rec.step!=="play") return;
  var en=engineOf(c.m); if(!en.ready(c.m.play,c.rec.settings)) return;
  app.ui.busy=true;
  var trial={at:new Date().toISOString()+"#"+Math.random().toString(36).slice(2,7), settings:JSON.parse(JSON.stringify(c.rec.settings))};
  c.rec.trials.push(trial); if(c.rec.trials.length>MAX_TRIALS) c.rec.trials.shift();
  c.rec.interacted=true; app.ui.lastTrialAt=trial.at; touch(c.rec); save();
  var r=en.run(c.m.play,trial.settings);
  announce(c.m.engine==="experiment"?("Result: "+r.label):(r.ok?"That's right.":"Some parts need another look."));
  app.ui.busy=false;
  rerenderKeepFocus('[data-act="test"]');
}
function onChoose(group,id){
  var c=current(); if(!c) return; var rec=c.rec, m=c.m;
  if(group==="prediction"){ if(rec.step!=="prediction") return; rec.prediction.choice=pick(id,optionIds(m.prediction.options)); }
  else if(group==="reason"){ rec.prediction.reason=rec.prediction.reason===id?null:pick(id,optionIds(m.prediction.reasons)); }
  else if(group==="exA"||group==="exB"){ if(gate(m,rec,"explanation")) return; rec.answers.explanation[group==="exA"?"a":"b"]=id; app.ui.feedback=null; }
  else if(group==="trA"||group==="trB"){ if(gate(m,rec,"transfer")) return; rec.answers.transfer[group==="trA"?"a":"b"]=id; app.ui.feedback=null; }
  touch(rec); save(); rerenderKeepFocus('[data-group="'+group+'"][data-id="'+cssq(id)+'"]');
}
function onCheck(key){
  var c=current(); if(!c) return; var m=c.m, rec=c.rec, r, x;
  if(key==="explanation"){ x=rec.answers.explanation; r=evaluatePair(m.explanation.claims,x.a,m.explanation.evidence,x.b); }
  else { x=rec.answers.transfer; r=evaluatePair(m.transfer.options,x.a,m.transfer.why,x.b); }
  if(r.status!=="missing"){ x.checks++; x.checked={a:x.a,b:x.b}; }
  if(key==="transfer"&&r.status==="ok"&&x.hintsAtSolve==null) x.hintsAtSolve=rec.hints.transfer;
  app.ui.feedback={step:key, kind:r.status==="ok"?"good":"try", text:r.status==="ok"?(key==="transfer"?"The same idea works in a new place. That's real understanding.":"Your claim matches your evidence."):r.text};
  if(key==="transfer"&&r.status==="ok") updateBest(m,rec);
  announce(app.ui.feedback.text); touch(rec); save();
  rerenderKeepFocus(r.status==="ok"?'[data-act="next"]':'.feedback');
}
function playEdit(fn, focusSel){
  var c=current(); if(!c||c.rec.step!=="play") return;
  fn(c.rec.settings, c.m.play, c);
  c.rec.settings=engineOf(c.m).sanitize(c.m.play,c.rec.settings);
  c.rec.interacted=true; touch(c.rec); save(); rerenderKeepFocus(focusSel);
}

appEl.addEventListener("click", function(ev){
  var b=ev.target.closest("[data-act]"); if(!b||b.disabled) return;
  var act=b.getAttribute("data-act"), id=b.getAttribute("data-id"), key=b.getAttribute("data-key"), c=current();
  switch(act){
    case "grade": app.prefs.grade=clampInt(id,1,6); save(); rerenderKeepFocus('[data-act="grade"][data-id="'+app.prefs.grade+'"]'); break;
    case "gohome": app.view="home"; app.missionId=null; save(); render(); break;
    case "missions": app.view="overview"; app.missionId=null; save(); render(); break;
    case "open": openMission(id); break;
    case "fresh": app.records[id]=newRecord(CONTENT[id]); delete app.stale[id]; save(); openMission(id); break;
    case "home": app.view="overview"; app.missionId=null; save(); render(); break;
    case "next": go(1); break;
    case "back": go(-1); break;
    case "speak": if(c) speak(stepText(c.m,c.rec)); break;
    case "choose": onChoose(b.getAttribute("data-group"),id); break;
    case "check": onCheck(key); break;
    case "hint":
      if(c&&c.rec.hints[key]<3){ c.rec.hints[key]++; touch(c.rec); save(); var hs={play:c.m.play.hints,explanation:c.m.explanation.hints,transfer:c.m.transfer.hints}[key]; announce(hs[c.rec.hints[key]-1]); rerenderKeepFocus('[data-act="hint"]'); }
      break;
    case "test": runTest(); break;
    case "pick": playEdit(function(s,p){ var i=s.chosen.indexOf(id); if(i>=0) s.chosen.splice(i,1); else { if(p.mode==="single") s.chosen=[]; s.chosen.push(id); } }, '[data-act="pick"][data-id="'+cssq(id)+'"]'); break;
    case "bin": var item=b.getAttribute("data-item"); playEdit(function(s){ s.placed[item]=id; }, '[data-act="bin"][data-item="'+item+'"][data-id="'+cssq(id)+'"]'); break;
    case "seq-add": playEdit(function(s){ if(s.order.indexOf(id)<0) s.order.push(id); }, '.seq li:not(.empty) button:last-of-type'); break;
    case "seq-remove": playEdit(function(s){ s.order=s.order.filter(function(x){return x!==id;}); }, '[data-act="seq-add"]'); break;
    case "seq-clear": playEdit(function(s){ s.order=[]; }, '[data-act="seq-add"]'); break;
    case "slot": app.ui.activeSlot=id; if(c){ c.rec.interacted=true; save(); } rerenderKeepFocus('.tray .chip'); break;
    case "card":
      playEdit(function(s,p){ s.slots[app.ui.activeSlot]=id; var nx=p.slots.filter(function(x){ return !s.slots[x.id]; })[0]; if(nx) app.ui.activeSlot=nx.id; }, '.tray .chip');
      break;
    case "q": var q=b.getAttribute("data-q"); playEdit(function(s){ s.answers[q]=id; }, '[data-act="q"][data-q="'+q+'"][data-id="'+cssq(id)+'"]'); break;
    case "set": playEdit(function(s){ s[key]=!s[key]; }, '[data-act="set"][data-key="'+key+'"]'); break;
    case "opt": playEdit(function(s){ s[key]=id; }, '[data-act="opt"][data-key="'+key+'"][data-id="'+cssq(id)+'"]'); break;
    case "reset-ask": app.ui.confirmReset=true; rerenderKeepFocus('[data-act="reset-no"]'); break;
    case "reset-no": app.ui.confirmReset=false; rerenderKeepFocus('[data-act="reset-ask"]'); break;
    case "reset-yes": case "replay":
      if(c){ app.records[c.m.missionId]=newRecord(c.m); app.ui.confirmReset=false; app.ui.feedback=null; app.ui.activeSlot="s1"; app.ui.lastTrialAt=null; save(); app.lastStepKey=null; render(); }
      break;
    case "pref": app.prefs[key]=!app.prefs[key]; app.ui.settingsOpen=true; save(); rerenderKeepFocus('[data-act="pref"][data-key="'+key+'"]'); break;
    case "copy":
      var ta=document.getElementById("export"), txt=ta.value, fail=function(){ ta.select(); announce("Copy didn't work here. The text is selected; press Ctrl+C or Cmd+C."); };
      try{ navigator.clipboard.writeText(txt).then(function(){ app.ui.copied=true; app.ui.settingsOpen=true; rerenderKeepFocus('[data-act="copy"]'); setTimeout(function(){ app.ui.copied=false; },2000); }, fail); }catch(e){ fail(); }
      break;
  }
});
appEl.addEventListener("toggle", function(ev){ if(ev.target.hasAttribute&&ev.target.hasAttribute("data-settings")) app.ui.settingsOpen=ev.target.open; }, true);

load();
render();
