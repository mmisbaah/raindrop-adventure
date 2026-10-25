/* ===================== Mission contract and builder ===================== */
var GAME_ID = "raindrop-adventure";
var STORE_KEY = "scienceLagoon.games.raindropAdventure.v1";
var STORE_VERSION = 2;
var CONTENT_VERSION = "0.2.0";
var STEPS = ["brief","prediction","play","evidence","explanation","transfer","summary"];
var STEP_LABEL = {brief:"Brief",prediction:"Predict",play:"Test",evidence:"Evidence",explanation:"Explain",transfer:"New problem",summary:"Discovery"};
var MAX_TRIALS = 6;
var CONTENT = {}, BY_GRADE = {1:[],2:[],3:[],4:[],5:[],6:[]};
var DEFAULT_REASONS = ["I've seen this happen","It makes sense to me","I'm not sure yet"];

function opts(list, p){
  return (list||[]).map(function(x,i){ return {id:p+(i+1), label:x[0], correct:x[1]===true, feedback:x[1]===true?null:x[1], icon:x[2]||null}; });
}
function firstSentence(s){ var i=s.indexOf(". "); return i<0?s:s.slice(0,i+1); }

function M(d){
  var n = BY_GRADE[d.grade].length + 1;
  var m = {
    missionId:d.id, contentVersion:d.v||CONTENT_VERSION, grade:d.grade, number:"Mission "+d.grade+"."+n, title:d.title,
    concept:d.concept, learningGoal:d.goal, engine:d.engine, scene:d.scene, alt:d.alt,
    curriculum:{source:d.grade<=3?"NIE Key Stage 1 Science, adopted edition not yet confirmed":"NIE Science Key Stage 2 syllabus, current revision to be checked", outcome:"Not mapped", status:"Proposed"},
    prerequisites:d.pre||[],
    brief:{guide:d.brief, alt:d.alt},
    prediction:{question:d.predict[0], options:d.predict[1].map(function(l,i){ return {id:"p"+(i+1),label:l}; }),
      reasonPrompt:d.grade<=2?"Why? Pick one, or say it to a grown-up.":"What makes you think that? (optional)",
      reasons:(d.reasons||DEFAULT_REASONS).map(function(l,i){ return {id:"r"+(i+1),label:l}; })},
    play:normalizePlay(d.engine, d.play),
    explanation:{
      claimPrompt:d.explain.claimPrompt||"What did you find out?",
      claims:opts(d.explain.claims,"c"),
      evidencePrompt:d.explain.evidencePrompt||(d.grade<=2?"Which clue shows it?":"Which evidence supports it?"),
      evidence:opts(d.explain.evidence,"e"),
      hints:d.explain.hints||[
        "Go back over what your test showed. What changed, and what stayed the same?",
        "Check each sentence against your results. Does your test show it, or is it a guess?",
        "Worked example: "+firstSentence(d.idea)+" Find the sentence that says the same thing."]
    },
    transfer:{
      scene:d.transfer.scene, alt:d.transfer.alt, text:d.transfer.text, question:d.transfer.q,
      options:opts(d.transfer.options,"t"), whyPrompt:d.transfer.whyPrompt||"Why does that work?", why:opts(d.transfer.why,"w"),
      hints:d.transfer.hints||[
        "Look carefully at the new picture. What is like your mission, and what is different?",
        "The same idea still applies here: "+firstSentence(d.idea),
        "Think back to your test. Which choice would give the same kind of result here?"]
    },
    summary:{idea:d.idea, lessonLink:"https://science.atollingo.com/"},
    safety:d.safety||null
  };
  CONTENT[m.missionId]=m; BY_GRADE[m.grade].push(m.missionId);
  return m;
}

function normalizePlay(engine, p){
  var c = {instruction:p.instruction, hints:p.hints, prompt:p.prompt||""};
  if(engine==="select"){
    c.mode=p.mode||"multi"; c.items=opts(p.items,"i");
  } else if(engine==="sort"){
    c.bins=p.bins.map(function(b){ return {id:b[0],label:b[1]}; });
    c.items=p.items.map(function(x,i){ return {id:"i"+(i+1), label:x[0], bins:Array.isArray(x[1])?x[1]:[x[1]], feedback:x[2]||null, icon:x[3]||null}; });
  } else if(engine==="sequence"){
    c.cards=p.cards.map(function(x,i){ return {id:"k"+(i+1), label:x[0], icon:x[1]||null}; });
    var ids=c.cards.map(function(k){return k.id;});
    c.orders=(p.orders||[ids.map(function(_,i){return i;})]).map(function(o){ return o.map(function(i){ return ids[i]; }); });
    var disp=ids.slice().reverse(); if(disp.length>=3) disp.push(disp.shift());
    c.display=disp; c.feedback=p.feedback||"Think about what has to happen first.";
  } else if(engine==="diagram"){
    c.cards=p.cards; c.cardFeedback=p.cardFeedback||{};
    c.slots=p.slots.map(function(s,i){ return {id:"s"+(i+1), label:s.label, accept:s.accept, at:s.at, path:s.path, anchor:s.anchor||"start"}; });
    c.questions=(p.questions||[]).map(function(q,i){ return {id:"q"+(i+1), prompt:q.prompt, options:opts(q.options,"o")}; });
  } else if(engine==="experiment"){
    c.mode=p.mode||"outcome"; c.measure=p.measure||"Result"; c.goal=p.goal||"differ"; c.testLabel=p.testLabel||"Run the test";
    c.before=p.before||null;
    c.note=p.note||"This is a model example to compare ideas. It is not a real measurement.";
    c.controls=p.controls.map(function(x){ return x.options?{id:x.id,label:x.label,type:"pick",options:x.options.map(function(o){return {v:o[0],label:o[1]};}),decor:!!x.decor}:{id:x.id,label:x.label,type:"toggle",decor:!!x.decor}; });
    c.score=p.score||null;
    if(c.mode==="risk") c.risks=p.risks.map(function(r){ return {label:r[0], block:r[1], out:r[2], inn:r[3]}; });
    else c.outcomes=p.outcomes.map(function(o){ return {id:o[0], label:o[1], cond:o[2]||""}; });
  }
  return c;
}

/* ===================== Engines (model + checking rules) ===================== */
function uniq(a){ return a.filter(function(x,i){ return a.indexOf(x)===i; }); }
var ENGINES = {};

ENGINES.select = {
  defaults:function(){ return {chosen:[]}; },
  sanitize:function(c,s){ var ids=c.items.map(function(i){return i.id;}); var ch=uniq((s&&Array.isArray(s.chosen)?s.chosen:[]).filter(function(x){return ids.indexOf(x)>=0;})); return {chosen:c.mode==="single"?ch.slice(0,1):ch}; },
  ready:function(c,s){ return s.chosen.length>0; },
  run:function(c,s){
    var notes=[], missed=0;
    c.items.forEach(function(it){ var on=s.chosen.indexOf(it.id)>=0; if(on&&!it.correct) notes.push({id:it.id,text:it.feedback||"Look at that one again."}); if(!on&&it.correct) missed++; });
    return {ok:!notes.length&&!missed, notes:notes, msg:notes.length?(notes.length===1?"One of your picks doesn't match the picture. Tap it again to unpick it, then press Check.":notes.length+" of your picks don't match the picture. Tap them again to unpick them, then press Check."):(missed?"You've found some of them. There "+(missed===1?"is 1 more":"are "+missed+" more")+" to find.":"")};
  },
  complete:function(c,trials){ var e=this; return trials.some(function(t){ return e.run(c,t.settings).ok; }); }
};

ENGINES.sort = {
  defaults:function(){ return {placed:{}}; },
  sanitize:function(c,s){ var out={}, bins=c.bins.map(function(b){return b.id;}), pl=s&&s.placed&&typeof s.placed==="object"?s.placed:{}; c.items.forEach(function(it){ if(bins.indexOf(pl[it.id])>=0) out[it.id]=pl[it.id]; }); return {placed:out}; },
  ready:function(c,s){ return c.items.every(function(it){ return !!s.placed[it.id]; }); },
  run:function(c,s){
    var notes=[];
    c.items.forEach(function(it){ var b=s.placed[it.id]; if(!b) notes.push({id:it.id,text:"Not sorted yet."}); else if(it.bins.indexOf(b)<0) notes.push({id:it.id,text:it.feedback||"Look at where this one belongs again."}); });
    return {ok:!notes.length, notes:notes, msg:notes.length?(notes.length===1?"One card needs another look.":notes.length+" cards need another look."):""};
  },
  complete:function(c,trials){ var e=this; return trials.some(function(t){ return e.run(c,t.settings).ok; }); }
};

ENGINES.sequence = {
  defaults:function(){ return {order:[]}; },
  sanitize:function(c,s){ var ids=c.cards.map(function(k){return k.id;}); return {order:uniq((s&&Array.isArray(s.order)?s.order:[]).filter(function(x){return ids.indexOf(x)>=0;}))}; },
  ready:function(c,s){ return s.order.length===c.cards.length; },
  run:function(c,s){
    var ok=c.orders.some(function(o){ return o.join()===s.order.join(); });
    if(ok) return {ok:true, notes:[], msg:""};
    var best=c.orders[0], p=0; while(p<best.length&&best[p]===s.order[p]) p++;
    return {ok:false, notes:[{id:s.order[p],text:"Step "+(p+1)+" isn't in the right place yet. "+c.feedback}], msg:"Step "+(p+1)+" isn't in the right place yet. "+c.feedback, at:p};
  },
  complete:function(c,trials){ var e=this; return trials.some(function(t){ return e.run(c,t.settings).ok; }); }
};

ENGINES.diagram = {
  defaults:function(c){ var s={slots:{},answers:{}}; c.slots.forEach(function(x){ s.slots[x.id]=null; }); return s; },
  sanitize:function(c,s){
    var d=this.defaults(c), sl=s&&s.slots||{}, an=s&&s.answers||{};
    c.slots.forEach(function(x){ if(c.cards.hasOwnProperty(sl[x.id])) d.slots[x.id]=sl[x.id]; });
    c.questions.forEach(function(q){ if(q.options.some(function(o){return o.id===an[q.id];})) d.answers[q.id]=an[q.id]; });
    return d;
  },
  ready:function(c,s){ return c.slots.every(function(x){return !!s.slots[x.id];}) && c.questions.every(function(q){return !!s.answers[q.id];}); },
  run:function(c,s){
    var notes=[];
    c.slots.forEach(function(x){ var k=s.slots[x.id]; if(!k) notes.push({id:x.id,text:"No card here yet."}); else if(x.accept.indexOf(k)<0) notes.push({id:x.id,text:c.cardFeedback[k]||"Look at the two ends of this arrow. What is the water like at the start, and at the end?"}); });
    c.questions.forEach(function(q){ var o=q.options.filter(function(o){return o.id===s.answers[q.id];})[0]; if(!o) notes.push({id:q.id,text:"Answer this question too."}); else if(!o.correct) notes.push({id:q.id,text:o.feedback}); });
    return {ok:!notes.length, notes:notes, msg:""};
  },
  complete:function(c,trials){ var e=this; return trials.some(function(t){ return e.run(c,t.settings).ok; }); }
};

ENGINES.experiment = {
  defaults:function(c){ var s={}; c.controls.forEach(function(x){ s[x.id]=x.type==="toggle"?false:x.options[0].v; }); return s; },
  sanitize:function(c,s){ var d=this.defaults(c); if(!s||typeof s!=="object") return d; c.controls.forEach(function(x){ if(x.type==="toggle") d[x.id]=s[x.id]===true; else if(x.options.some(function(o){return o.v===s[x.id];})) d[x.id]=s[x.id]; }); return d; },
  ready:function(){ return true; },
  vars:function(c,s){ var v={}, score=0; Object.keys(s).forEach(function(k){ v[k]=s[k]; }); if(c.score) Object.keys(c.score).forEach(function(k){ var w=c.score[k][String(s[k])]; if(w) score+=w; }); v.score=score; return v; },
  run:function(c,s){
    var v=this.vars(c,s);
    if(c.mode==="risk"){
      var n=0, risks=c.risks.map(function(r){ var blocked=r.block.some(function(b){ return evalCond(b,v); }); if(!blocked) n++; return {label:r.label, gotIn:!blocked, why:blocked?r.out:r.inn}; });
      return {ok:true, outcome:"n"+n, label:n+" of "+risks.length+" got in", count:n, total:risks.length, risks:risks, vars:v};
    }
    var o=c.outcomes.filter(function(x){ return evalCond(x.cond,v); })[0]||c.outcomes[c.outcomes.length-1];
    v._o=o.id;
    return {ok:true, outcome:o.id, label:o.label, vars:v};
  },
  diff:function(c,a,b){ return c.controls.filter(function(x){ return !x.decor && a[x.id]!==b[x.id]; }).map(function(x){return x.id;}); },
  fairPair:function(c,trials,want){
    for(var i=0;i<trials.length;i++) for(var j=i+1;j<trials.length;j++){
      var d=this.diff(c,trials[i].settings,trials[j].settings);
      if(d.length===1&&(!want||d[0]===want)&&this.run(c,trials[i].settings).outcome!==this.run(c,trials[j].settings).outcome) return [i,j,d[0]];
    }
    return null;
  },
  differPair:function(c,trials){
    for(var i=0;i<trials.length;i++) for(var j=i+1;j<trials.length;j++) if(this.run(c,trials[i].settings).outcome!==this.run(c,trials[j].settings).outcome) return [i,j];
    return null;
  },
  complete:function(c,trials){
    var e=this;
    return c.goal.split("+").every(function(goal){
      var p=goal.split(":");
      if(p[0]==="differ") return !!e.differPair(c,trials);
      if(p[0]==="fair") return !!e.fairPair(c,trials,p[1]);
      if(p[0]==="reach") return trials.some(function(t){ return e.run(c,t.settings).outcome===p[1]; });
      return false;
    });
  },
  goalText:function(c){
    return c.goal.split("+").map(function(goal){
      var p=goal.split(":");
      if(p[0]==="differ") return "Run at least two tests that give different results.";
      if(p[0]==="fair") return p[1]?"Run two tests where only "+c.controls.filter(function(x){return x.id===p[1];})[0].label.toLowerCase()+" changes.":"Run two tests that change only one thing.";
      if(p[0]==="reach") return "Find settings that give: "+c.outcomes.filter(function(o){return o.id===p[1];})[0].label+".";
      return "";
    }).join(" ");
  }
};
