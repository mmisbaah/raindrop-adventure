/* ===================== Shared UI pieces ===================== */
function choiceGroup(group, legend, options, selected, layout){
  var h='<fieldset><legend>'+esc(legend)+'</legend><div class="choice-list'+(layout?' '+layout:'')+'" role="group">';
  options.forEach(function(o){ h+='<button type="button" class="choice" data-act="choose" data-group="'+group+'" data-id="'+o.id+'" aria-pressed="'+(selected===o.id)+'"><span class="mark" aria-hidden="true"></span>'+iconSVG(o.icon)+'<span>'+esc(o.label)+'</span></button>'; });
  return h+'</div></fieldset>';
}
function feedbackBox(fb){
  if(!fb) return "";
  var good=fb.kind==="good";
  return '<div class="feedback '+(good?'good':'try')+'" role="status"><span class="ico" aria-hidden="true"><span>'+(good?'✓':'!')+'</span></span><div><b>'+(good?'Yes!':'Look again.')+'</b> '+esc(String(fb.text).replace(/^Look again\.\s*/,''))+'</div></div>';
}
function hintBox(rec, key, hints){
  var lvl=rec.hints[key], h='<div class="hints"><div class="row end"><span><b>Hints</b> <span class="muted">('+lvl+' of 3 used)</span></span>';
  if(lvl<3) h+='<button type="button" class="btn small" data-act="hint" data-key="'+key+'">'+(lvl===0?'Get a hint':'Next hint')+'</button>';
  h+='</div>';
  if(lvl>0){ h+='<ol>'; for(var i=0;i<lvl;i++) h+='<li>'+esc(hints[i])+'</li>'; h+='</ol>'; }
  return h+'</div>';
}
function navRow(m, rec, nextLabel, o){
  o=o||{}; var i=STEPS.indexOf(rec.step), can=gate(m,rec,rec.step);
  var h='<div class="row end">'+(i>0?'<button type="button" class="btn" data-act="back">Back</button>':'<span></span>');
  if(!o.noNext) h+='<button type="button" class="btn primary" data-act="next"'+(can?'':' disabled aria-disabled="true"')+'>'+esc(nextLabel||"Next")+'</button>';
  h+='</div>';
  if(!can&&o.blockedText) h+='<p class="muted" style="text-align:right">'+esc(o.blockedText)+'</p>';
  return h;
}
function predictionLabel(m,rec){ var c=m.prediction.options.filter(function(o){return o.id===rec.prediction.choice;})[0]; return c?c.label:"No prediction"; }
function safetyBox(m){ return m.safety?'<div class="safety"><b>Safety</b><span>'+esc(m.safety)+'</span></div>':''; }
function indicators(p,best){ return '<ul class="indicators" aria-label="Progress"><li class="'+(p.explored?'on':'')+'">Explored</li><li class="'+(p.practised?'on':'')+'">Practised</li><li class="'+((p.demonstrated||(best&&best.demonstrated))?'on':'')+'">Demonstrated</li></ul>'; }
function latestTrial(rec){ return rec.trials.length?rec.trials[rec.trials.length-1]:null; }
function showingResult(rec){ var t=latestTrial(rec); return !!(t&&app.ui.lastTrialAt===t.at&&JSON.stringify(t.settings)===JSON.stringify(rec.settings)); }

/* ===================== Overview ===================== */
function renderOverview(){
  var gr=app.prefs.grade, ids=BY_GRADE[gr];
  var h='<section class="stack" aria-labelledby="ov-h"><div class="row"><button type="button" class="linkbtn" data-act="gohome">← Home</button></div><div class="stack" style="gap:8px"><p class="eyebrow">Water journeys</p><h2 id="ov-h" tabindex="-1">Grade '+gr+' missions</h2><p class="muted">Ten missions for each grade. Each takes about 5 to 10 minutes, and there\'s no timer.</p></div>';
  h+='<fieldset><legend style="font-size:1rem">Choose your grade</legend><div class="grades" role="group">';
  for(var g2=1;g2<=6;g2++) h+='<button type="button" class="chip" data-act="grade" data-id="'+g2+'" aria-pressed="'+(g2===gr)+'">Grade '+g2+'</button>';
  h+='</div></fieldset>';
  if(!app.storageOk) h+='<p class="notice">This browser isn\'t letting the game save. You can still play, but progress will be lost when you close the page.</p>';
  var found=ids.filter(discovered).length;
  h+='<div class="panel stack" style="gap:10px"><div class="row end"><b>Water journey map</b><span class="muted">'+found+' of '+ids.length+' discoveries</span></div><ol class="journey" aria-label="Discoveries">'+ids.map(function(id,i){ return '<li class="'+(discovered(id)?'on':'')+'" title="'+esc(CONTENT[id].title)+'">'+(i+1)+'</li>'; }).join("")+'</ol></div>';
  var lm=app.lastMission&&CONTENT[app.lastMission], lr=lm&&app.records[app.lastMission];
  if(lm&&lr&&lr.step!=="summary") h+='<div class="panel row end"><div><p class="eyebrow">Continue</p><h3>'+esc(lm.title)+'</h3><p class="muted">Grade '+lm.grade+' · '+STEP_LABEL[lr.step]+' step</p></div><button type="button" class="btn primary" data-act="open" data-id="'+lm.missionId+'">Continue</button></div>';
  h+='<div class="missions">';
  ids.forEach(function(id){
    var m=CONTENT[id], rec=app.records[id], p=progressOf(m,rec);
    h+='<article class="panel mcard"><div class="scene">'+sceneSVG(m.scene,m.alt,experimentVars(m,engineOf(m).defaults(m.play),null))+'</div><p class="eyebrow">'+esc(m.number)+'</p><h3>'+esc(m.title)+'</h3><p>'+esc(m.learningGoal)+'</p>'+indicators(p,app.best[id]);
    if(app.stale[id]) h+='<p class="notice">This mission changed since you last played. Your old answers stay in the export. <button type="button" class="linkbtn" data-act="fresh" data-id="'+id+'">Start a fresh attempt</button></p>';
    h+='<div class="row"><button type="button" class="btn primary" data-act="open" data-id="'+id+'">'+(rec&&rec.step!=="brief"?(rec.step==="summary"?'Review':'Continue'):'Start')+'</button></div></article>';
  });
  h+='</div>'+renderSettings();
  return h+'</section>';
}
function renderSettings(){
  var h='<details class="panel"'+(app.ui.settingsOpen?' open':'')+' data-settings><summary><b>Settings and progress</b></summary><div class="settings" style="margin-top:12px">';
  h+='<button type="button" class="toggle" data-act="pref" data-key="reduceMotion" aria-pressed="'+app.prefs.reduceMotion+'"><span>Reduce motion</span><span class="sw" aria-hidden="true"></span></button>';
  h+='<button type="button" class="toggle" data-act="pref" data-key="narration" aria-pressed="'+app.prefs.narration+'"><span>Read-aloud button</span><span class="sw" aria-hidden="true"></span></button>';
  h+='<p class="muted">Read-aloud uses your device\'s voice. The game never uses the microphone or camera, and it doesn\'t store names.</p>';
  h+='<label for="export"><b>Progress export</b> <span class="muted">(copy this into the Science Lagoon progress file)</span></label><textarea id="export" readonly>'+esc(JSON.stringify(snapshot(),null,2))+'</textarea>';
  h+='<div class="row"><button type="button" class="btn small" data-act="copy">'+(app.ui.copied?'Copied':'Copy progress')+'</button></div>';
  return h+'</div></details>';
}

/* ===================== Mission shell and generic steps ===================== */
function renderMission(m, rec){
  var i=STEPS.indexOf(rec.step);
  var h='<div class="row end" style="margin-bottom:10px"><button type="button" class="linkbtn" data-act="home">← Grade '+m.grade+' missions</button>'+(app.prefs.narration?'<button type="button" class="btn small" data-act="speak">Read aloud</button>':'')+'</div>';
  h+='<section class="stack" aria-labelledby="step-h"><div class="stack" style="gap:10px"><p class="eyebrow">'+esc(m.number)+' · '+esc(m.title)+'</p>';
  h+='<ol class="stepper" aria-label="Mission steps">'+STEPS.map(function(s,j){ return '<li class="'+(j<i?'done':(j===i?'now':''))+'"'+(j===i?' aria-current="step"':'')+'>'+STEP_LABEL[s]+'</li>'; }).join("")+'</ol></div>';
  if(!app.storageOk) h+='<p class="notice">Saving is off in this browser. You can keep playing; progress will be lost when the page closes.</p>';
  h+=VIEWS[rec.step](m,rec);
  if(rec.step!=="summary"){
    h+='<div class="row" style="justify-content:flex-end">';
    if(app.ui.confirmReset) h+='<div class="panel stack" style="width:100%" role="alertdialog" aria-labelledby="rs-h"><h3 id="rs-h">Start this mission again?</h3><p>Your answers and tests for this attempt will be cleared. Your best result stays.</p><div class="row"><button type="button" class="btn primary" data-act="reset-yes">Yes, start fresh</button><button type="button" class="btn" data-act="reset-no">Keep my work</button></div></div>';
    else h+='<button type="button" class="linkbtn" data-act="reset-ask">Start this mission again</button>';
    h+='</div>';
  }
  return h+'</section>';
}
var VIEWS = {};
VIEWS.brief=function(m,rec){
  var h='<h2 id="step-h" tabindex="-1">'+esc(m.title)+'</h2><div class="scene">'+sceneSVG(m.scene,m.alt,experimentVars(m,rec.settings,null))+'</div>';
  h+='<div class="guide">'+guideSVG()+'<div class="bubble"><p>'+esc(m.brief.guide)+'</p></div></div>';
  h+='<p class="caption">Drip is a story guide. Real water doesn\'t think, choose or disappear. The pictures are simplified models.</p>';
  h+='<p><span class="tag">Goal</span> '+esc(m.learningGoal)+'</p>'+safetyBox(m);
  return h+navRow(m,rec,"Start");
};
VIEWS.prediction=function(m,rec){
  var h='<h2 id="step-h" tabindex="-1">Make a prediction</h2><div class="scene">'+predictionArt(m)+'</div><p class="muted">There\'s no wrong guess here. You\'ll test it next.</p>';
  h+=choiceGroup("prediction",m.prediction.question,m.prediction.options,rec.prediction.choice);
  h+='<fieldset><legend>'+esc(m.prediction.reasonPrompt)+'</legend><div class="chips" role="group">';
  m.prediction.reasons.forEach(function(r){ h+='<button type="button" class="chip" data-act="choose" data-group="reason" data-id="'+r.id+'" aria-pressed="'+(rec.prediction.reason===r.id)+'">'+esc(r.label)+'</button>'; });
  h+='</div></fieldset><p class="caption">Saying your reason out loud counts too. Nothing is recorded.</p>';
  return h+navRow(m,rec,"Lock in my prediction",{blockedText:"Pick a prediction to go on."});
};
VIEWS.play=function(m,rec){
  var h='<h2 id="step-h" tabindex="-1">Test it</h2><p>'+esc(m.play.instruction)+'</p>';
  h+=PLAY[m.engine](m,rec);
  h+=hintBox(rec,"play",m.play.hints);
  return h+navRow(m,rec,"See the evidence",{blockedText:m.engine==="experiment"?ENGINES.experiment.goalText(m.play):"Get it right in a check to go on. Wrong tries are fine."});
};
VIEWS.evidence=function(m,rec){
  var h='<h2 id="step-h" tabindex="-1">Look at the evidence</h2><div class="scene">'+evidenceArt(m,rec)+'</div>';
  h+='<div class="panel"><p class="eyebrow">Before: your prediction</p><p>'+esc(predictionLabel(m,rec))+'</p></div>';
  h+=EVIDENCE[m.engine](m,rec)+safetyBox(m);
  return h+navRow(m,rec,"Explain it");
};
VIEWS.explanation=function(m,rec){
  var e=rec.answers.explanation, done=gate(m,rec,"explanation");
  var h='<h2 id="step-h" tabindex="-1">Explain what you found</h2><div class="scene">'+explanationArt(m)+'</div><p class="muted">Your prediction: <b>'+esc(predictionLabel(m,rec))+'</b></p>';
  h+=choiceGroup("exA",m.explanation.claimPrompt,m.explanation.claims,e.a)+choiceGroup("exB",m.explanation.evidencePrompt,m.explanation.evidence,e.b);
  h+=feedbackBox(app.ui.feedback&&app.ui.feedback.step==="explanation"?app.ui.feedback:null);
  if(!done) h+='<div class="row"><button type="button" class="btn primary" data-act="check" data-key="explanation">Check my answer</button></div>';
  return h+hintBox(rec,"explanation",m.explanation.hints)+navRow(m,rec,"Try a new problem",{noNext:!done});
};
VIEWS.transfer=function(m,rec){
  var t=rec.answers.transfer, done=gate(m,rec,"transfer");
  var h='<h2 id="step-h" tabindex="-1">A new problem</h2><p class="muted">Different place, same science. Try it on your own first; hints are there if you need them.</p>';
  h+='<div class="scene">'+sceneSVG(m.transfer.scene,m.transfer.alt,{})+'</div><p>'+esc(m.transfer.text)+'</p>';
  h+=choiceGroup("trA",m.transfer.question,m.transfer.options,t.a)+choiceGroup("trB",m.transfer.whyPrompt,m.transfer.why,t.b);
  h+=feedbackBox(app.ui.feedback&&app.ui.feedback.step==="transfer"?app.ui.feedback:null);
  if(!done) h+='<div class="row"><button type="button" class="btn primary" data-act="check" data-key="transfer">Check my answer</button></div>';
  return h+hintBox(rec,"transfer",m.transfer.hints)+safetyBox(m)+navRow(m,rec,"See my discovery",{noNext:!done});
};
VIEWS.summary=function(m,rec){
  var p=progressOf(m,rec), best=app.best[m.missionId]||{};
  var h='<h2 id="step-h" tabindex="-1">Discovery: '+esc(m.title)+'</h2>';
  h+='<div class="scene">'+summaryArt(m)+'</div><div class="panel stack" style="gap:8px"><p class="eyebrow">What you found out</p><p>'+esc(m.summary.idea)+'</p></div>';
  h+='<div class="compare"><div class="panel"><p class="eyebrow">Your evidence</p><p>'+esc(evidenceLine(m,rec))+'</p><p class="muted">You predicted: '+esc(predictionLabel(m,rec))+'</p></div>';
  h+='<div class="panel"><p class="eyebrow">Support you used</p><p>Hints: '+rec.hints.play+' while testing, '+rec.hints.explanation+' explaining, '+rec.hints.transfer+' on the new problem.</p><p class="muted">Changing your mind after seeing evidence is what scientists do.</p></div></div>';
  h+='<div class="panel stack" style="gap:10px"><p class="eyebrow">Learning record</p>'+indicators(p,best);
  if(p.demonstrated) h+='<p>You solved the new problem on your own. That counts as Demonstrated.</p>';
  else if(p.assisted) h+='<p>You solved the new problem with hints. Play again and try it without hints to reach Demonstrated.</p>';
  h+='<p class="caption">These are app learning indicators, not school grades.</p></div>';
  var ids=BY_GRADE[m.grade], nx=ids[ids.indexOf(m.missionId)+1];
  h+='<div class="row">'+(nx?'<button type="button" class="btn primary" data-act="open" data-id="'+nx+'">Next mission</button>':'')+'<button type="button" class="btn" data-act="replay">Play again</button><a class="btn" href="'+esc(m.summary.lessonLink)+'" target="_blank" rel="noopener">Related lesson</a><button type="button" class="btn" data-act="home">All missions</button></div>';
  return h;
};
function stampSVG(){ return '<svg viewBox="0 0 120 120" role="img" aria-label="Discovery stamp"><circle cx="60" cy="60" r="54" fill="none" stroke="var(--coral)" stroke-width="4" stroke-dasharray="6 4"/><circle cx="60" cy="60" r="44" fill="var(--info-bg)"/><path d="M60 26 C60 26 40 50 40 64 a20 20 0 0 0 40 0 C80 50 60 26 60 26Z" fill="var(--water)"/><path d="M50 64 l7 7 l13 -15" stroke="var(--surface)" stroke-width="5" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>'; }
function guideSVG(){ return '<svg width="54" height="64" viewBox="0 0 54 64" aria-hidden="true"><path d="M27 3 C27 3 5 28 5 41 a22 22 0 0 0 44 0 C49 28 27 3 27 3Z" fill="var(--water)"/><circle cx="19" cy="40" r="3" fill="var(--ink)"/><circle cx="35" cy="40" r="3" fill="var(--ink)"/><path d="M19 49 q8 6 16 0" stroke="var(--ink)" stroke-width="2.5" fill="none" stroke-linecap="round"/></svg>'; }
