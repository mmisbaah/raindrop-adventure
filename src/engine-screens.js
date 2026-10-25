/* ===================== Engine screens ===================== */
function experimentVars(m, settings, result){
  if(m.engine!=="experiment") return {};
  var v=ENGINES.experiment.vars(m.play, settings);
  v._o = result ? result.outcome : (m.play.before || (m.play.outcomes ? m.play.outcomes[m.play.outcomes.length-1].id : ""));
  return v;
}
function checkButton(m, rec, label){
  var ready=engineOf(m).ready(m.play, rec.settings);
  return '<div class="row"><button type="button" class="btn primary" data-act="test"'+((app.ui.busy||!ready)?' disabled':'')+'>'+esc(label||"Check")+'</button><span class="muted">'+rec.trials.length+' '+(m.engine==="experiment"?'test':'check')+(rec.trials.length===1?'':'s')+' so far</span></div>';
}
function resultBox(m, rec){
  if(!showingResult(rec)) return "";
  var r=engineOf(m).run(m.play, latestTrial(rec).settings);
  if(r.ok) return feedbackBox({kind:"good",text:"That's right. Every part checks out."});
  var txt=r.msg||(r.notes[0]&&r.notes[0].text)||"Some parts need another look.";
  return feedbackBox({kind:"try",text:txt});
}
function firstPass(m, rec){ var en=engineOf(m); for(var i=0;i<rec.trials.length;i++) if(en.run(m.play,rec.trials[i].settings).ok) return i; return -1; }
function noteFor(m, rec, id){
  if(!showingResult(rec)) return null;
  var r=engineOf(m).run(m.play, latestTrial(rec).settings);
  return r.notes.filter(function(n){return n.id===id;})[0]||null;
}
function stateFor(m, rec, id){ if(!showingResult(rec)) return ""; return noteFor(m,rec,id)?"no":"ok"; }

var PLAY = {}, EVIDENCE = {};

PLAY.select=function(m,rec){
  var c=m.play, s=rec.settings, res=showingResult(rec)?engineOf(m).run(c,latestTrial(rec).settings):null;
  var h=lookThenBoard(m,s,res);
  if(res&&!res.ok) h+='<p class="caption"><b>After your check:</b> a green tick means that pick matches the picture. A cross means it doesn\'t, so tap it again to unpick it.</p>';
  h+='<fieldset><legend>'+(c.mode==="single"?"Choose one":"Tap all that apply")+' <span class="muted" style="font-size:.9rem">(tap again to unpick)</span></legend><div class="choice-list" role="group">';
  c.items.forEach(function(it){
    var n=noteFor(m,rec,it.id);
    h+='<button type="button" class="choice" data-act="pick" data-id="'+it.id+'" aria-pressed="'+(s.chosen.indexOf(it.id)>=0)+'"><span class="mark" aria-hidden="true"></span>'+iconSVG(it.icon)+'<span>'+esc(it.label)+'</span></button>';
    if(n) h+=feedbackBox({kind:"try",text:n.text});
  });
  h+='</div></fieldset>';
  return h+checkButton(m,rec,"Check")+resultBox(m,rec);
};
PLAY.sort=function(m,rec){
  var c=m.play, s=rec.settings;
  var h=lookThenBoard(m,s,null)+'<div class="stack" style="gap:10px" role="group" aria-label="Cards to sort">';
  c.items.forEach(function(it){
    var st=stateFor(m,rec,it.id), n=noteFor(m,rec,it.id);
    h+='<div class="sortrow '+st+'"><div class="what">'+iconSVG(it.icon)+'<b>'+esc(it.label)+'</b></div><div class="chips" role="group" aria-label="Where does '+esc(it.label)+' go?">';
    c.bins.forEach(function(b){ h+='<button type="button" class="chip" data-act="bin" data-item="'+it.id+'" data-id="'+b.id+'" aria-pressed="'+(s.placed[it.id]===b.id)+'">'+esc(b.label)+'</button>'; });
    h+='</div>'+(n?'<p class="muted">'+esc(n.text)+'</p>':'')+'</div>';
  });
  h+='</div>';
  return h+checkButton(m,rec,"Check my sort")+resultBox(m,rec);
};
PLAY.sequence=function(m,rec){
  var c=m.play, s=rec.settings, byId={};
  c.cards.forEach(function(k){ byId[k.id]=k; });
  var h=lookThenBoard(m,s,null);
  h+='<fieldset><legend>Your order</legend><ol class="seq">';
  for(var i=0;i<c.cards.length;i++){
    var id=s.order[i];
    h+= id ? '<li><button type="button" data-act="seq-remove" data-id="'+id+'" aria-label="Step '+(i+1)+': '+esc(byId[id].label)+'. Tap to take it back.">'+iconSVG(byId[id].icon)+'<span>'+esc(byId[id].label)+'</span></button></li>' : '<li class="empty"><span>Empty</span></li>';
  }
  h+='</ol></fieldset>';
  var left=c.display.filter(function(id){ return s.order.indexOf(id)<0; });
  h+='<fieldset><legend>Cards</legend>'+(left.length?'<div class="chips" role="group">'+left.map(function(id){ return '<button type="button" class="chip" data-act="seq-add" data-id="'+id+'">'+iconSVG(byId[id].icon)+esc(byId[id].label)+'</button>'; }).join("")+'</div>':'<p class="muted">All cards placed.</p>')+'</fieldset>';
  if(s.order.length) h+='<div class="row"><button type="button" class="linkbtn" data-act="seq-clear">Clear my order</button></div>';
  return h+checkButton(m,rec,"Check my order")+resultBox(m,rec);
};
function diagramSVG(m, s, result, active){
  var c=m.play, extra='';
  c.slots.forEach(function(sl){
    var st=result?(result.notes.some(function(n){return n.id===sl.id;})?"no":"ok"):"";
    var col=st==="ok"?"var(--good)":st==="no"?"var(--try)":(active===sl.id?"var(--coral)":"var(--sea)");
    extra+='<path d="'+sl.path+'" fill="none" stroke="'+col+'" stroke-width="'+(active===sl.id?5:3.5)+'" stroke-linecap="round" marker-end="url(#ah'+uid+')"/>';
    extra+='<text class="lbl" x="'+sl.at[0]+'" y="'+sl.at[1]+'" text-anchor="'+sl.anchor+'">'+esc(s.slots[sl.id]?c.cards[s.slots[sl.id]]:"?")+'</text>';
  });
  var title="Diagram. "+c.slots.map(function(sl){ return sl.label+": "+(s.slots[sl.id]?c.cards[s.slots[sl.id]]:"empty"); }).join(". ")+".";
  return sceneSVG(m.scene,title,{},extra);
}
PLAY.diagram=function(m,rec){
  var c=m.play, s=rec.settings, active=app.ui.activeSlot;
  if(!c.slots.some(function(x){return x.id===active;})) active=app.ui.activeSlot=c.slots[0].id;
  var res=showingResult(rec)?engineOf(m).run(c,latestTrial(rec).settings):null;
  var h='<div class="scene">'+diagramSVG(m,s,res,active)+'</div>';
  h+='<p class="caption">Model key: dotted lines stand for water vapour, which is really invisible. Dots inside a cloud are tiny liquid droplets.</p>';
  h+='<fieldset><legend>Arrows</legend><div class="slots" role="group">';
  c.slots.forEach(function(sl){
    var k=s.slots[sl.id], n=noteFor(m,rec,sl.id), cls=k?"set":""; if(res) cls=n?"no":"ok";
    h+='<button type="button" class="slot" data-act="slot" data-id="'+sl.id+'" aria-pressed="'+(active===sl.id)+'"><span>'+esc(sl.label)+'</span><span class="val '+cls+'">'+(k?esc(c.cards[k]):"Empty")+'</span></button>';
    if(n) h+=feedbackBox({kind:"try",text:n.text});
  });
  h+='</div></fieldset>';
  c.questions.forEach(function(q){
    h+='<fieldset><legend>'+esc(q.prompt)+'</legend><div class="chips" role="group">';
    q.options.forEach(function(o){ h+='<button type="button" class="chip" data-act="q" data-q="'+q.id+'" data-id="'+o.id+'" aria-pressed="'+(s.answers[q.id]===o.id)+'">'+esc(o.label)+'</button>'; });
    h+='</div></fieldset>';
    var n=noteFor(m,rec,q.id); if(n) h+=feedbackBox({kind:"try",text:n.text});
  });
  if(res&&res.ok) h+=feedbackBox({kind:"good",text:"Every arrow matches what happens to the water."});
  h+='<div class="row"><button type="button" class="btn primary" data-act="test"'+((app.ui.busy||!engineOf(m).ready(c,s))?' disabled':'')+'>Check my diagram</button><span class="muted">'+(engineOf(m).ready(c,s)?'Ready to check':'Fill every arrow and answer the question')+'</span></div>';
  var sl=c.slots.filter(function(x){return x.id===active;})[0];
  h+='<div class="tray" role="group" aria-label="Process cards"><p style="margin-bottom:8px"><b>Place a card on:</b> '+esc(sl.label)+'</p><div class="chips">';
  Object.keys(c.cards).forEach(function(k){ h+='<button type="button" class="chip" data-act="card" data-id="'+k+'" aria-pressed="'+(s.slots[active]===k)+'">'+esc(c.cards[k])+'</button>'; });
  return h+'</div></div>';
};
function settingsText(c, s){
  return c.controls.map(function(x){
    if(x.type==="toggle") return (s[x.id]?"":"No ")+x.label.charAt(0).toLowerCase()+x.label.slice(1);
    var o=x.options.filter(function(o){return o.v===s[x.id];})[0]; return x.label.replace(/\?$/,"")+": "+(o?o.label:"");
  }).join(" · ");
}
PLAY.experiment=function(m,rec){
  var c=m.play, s=rec.settings, en=ENGINES.experiment;
  var res=showingResult(rec)?en.run(c,latestTrial(rec).settings):null;
  var h='<div class="scene">'+playArt(m,s,res)+'</div>';
  h+='<p class="muted"><span class="tag">Goal</span> '+esc(en.goalText(c))+'</p>';
  h+='<div class="controls" role="group" aria-label="Test settings">';
  c.controls.forEach(function(x){
    if(x.type==="toggle") h+='<button type="button" class="toggle" data-act="set" data-key="'+x.id+'" aria-pressed="'+s[x.id]+'"><span>'+esc(x.label)+'</span><span class="st">'+(s[x.id]?'On':'Off')+'</span><span class="sw" aria-hidden="true"></span></button>';
    else { h+='<fieldset class="ctrl-pick"><legend style="font-size:1rem;margin:0">'+esc(x.label)+'</legend><div class="chips" role="group">'; x.options.forEach(function(o){ h+='<button type="button" class="chip" data-act="opt" data-key="'+x.id+'" data-id="'+esc(o.v)+'" aria-pressed="'+(s[x.id]===o.v)+'">'+esc(o.label)+'</button>'; }); h+='</div></fieldset>'; }
  });
  h+='</div>'+checkButton(m,rec,c.testLabel);
  var last=latestTrial(rec);
  if(last){
    var r=en.run(c,last.settings);
    h+='<div class="panel stack" style="gap:10px"><div class="row end"><h3>Test '+rec.trials.length+' result</h3><span class="tag">Model example</span></div>';
    h+='<p class="muted">'+esc(c.measure)+'</p><p class="big" style="font-size:1.6rem">'+esc(r.label)+'</p>';
    if(r.risks) h+='<ul class="results">'+r.risks.map(function(x){ return '<li class="'+(x.gotIn?'in':'out')+'"><span class="s" aria-hidden="true"></span><span><b>'+(x.gotIn?'Got in: ':'Kept out: ')+'</b>'+esc(x.label)+'. <span class="muted">'+esc(x.why)+'</span></span></li>'; }).join("")+'</ul>';
    h+='<p class="muted">'+esc(settingsText(c,last.settings))+'</p><p class="caption">'+esc(c.note)+'</p></div>';
    if(!showingResult(rec)) h+='<p class="muted">You changed the settings. Run the test to see the new result.</p>';
  }
  return h;
};

EVIDENCE.experiment=function(m,rec){
  var c=m.play, en=ENGINES.experiment;
  var pair=en.fairPair(c,rec.trials)||en.differPair(c,rec.trials)||[];
  var h='<div class="panel trace"><table><caption class="sr">Your tests</caption><thead><tr><th scope="col">Test</th><th scope="col">Settings</th><th scope="col">'+esc(c.measure)+'</th></tr></thead><tbody>';
  rec.trials.forEach(function(t,i){
    var on=pair.indexOf(i)>=0;
    h+='<tr'+(on?' style="background:var(--info-bg)"':'')+'><td>'+(i+1)+(on?' <span class="tag">compare</span>':'')+'</td><td>'+esc(settingsText(c,t.settings))+'</td><td><b>'+esc(en.run(c,t.settings).label)+'</b></td></tr>';
  });
  h+='</tbody></table></div>';
  if(pair.length===3) h+='<p>Tests '+(pair[0]+1)+' and '+(pair[1]+1)+' changed only one thing: <b>'+esc(c.controls.filter(function(x){return x.id===pair[2];})[0].label.toLowerCase())+'</b>. That makes them a fair comparison.</p>';
  return h+'<p class="caption"><span class="tag">Model example</span> '+esc(c.note)+' Each test kept the settings it was run with.</p>';
};
function answerList(m, s){
  var c=m.play;
  if(m.engine==="select") return '<ul class="results">'+c.items.filter(function(it){return s.chosen.indexOf(it.id)>=0;}).map(function(it){ return '<li class="out"><span class="s" aria-hidden="true"></span><span>'+esc(it.label)+'</span></li>'; }).join("")+'</ul>';
  if(m.engine==="sort") return '<div class="trace"><table><thead><tr><th scope="col">Card</th><th scope="col">Group</th></tr></thead><tbody>'+c.items.map(function(it){ var b=c.bins.filter(function(b){return b.id===s.placed[it.id];})[0]; return '<tr><td>'+esc(it.label)+'</td><td><b>'+esc(b?b.label:"")+'</b></td></tr>'; }).join("")+'</tbody></table></div>';
  if(m.engine==="sequence"){ var by={}; c.cards.forEach(function(k){by[k.id]=k;}); return '<ol>'+s.order.map(function(id){ return '<li>'+esc(by[id].label)+'</li>'; }).join("")+'</ol>'; }
  if(m.engine==="diagram") return '<div class="trace"><table><thead><tr><th scope="col">Arrow</th><th scope="col">Process</th></tr></thead><tbody>'+c.slots.map(function(sl){ return '<tr><td>'+esc(sl.label)+'</td><td><b>'+esc(c.cards[s.slots[sl.id]]||"")+'</b></td></tr>'; }).join("")+c.questions.map(function(q){ var o=q.options.filter(function(o){return o.id===s.answers[q.id];})[0]; return '<tr><td>'+esc(q.prompt)+'</td><td><b>'+esc(o?o.label:"")+'</b></td></tr>'; }).join("")+'</tbody></table></div>';
  return "";
}
["select","sort","sequence","diagram"].forEach(function(k){
  EVIDENCE[k]=function(m,rec){
    var i=firstPass(m,rec); if(i<0) return '<p>No correct check recorded yet.</p>';
    var s=rec.trials[i].settings;
    return '<div class="panel"><p class="eyebrow">After: your checked answer</p>'+answerList(m,s)+'<p class="muted">Correct on check '+(i+1)+' of '+rec.trials.length+'.</p></div>';
  };
});
function evidenceLine(m,rec){
  if(m.engine==="experiment"){
    var en=ENGINES.experiment, p=en.fairPair(m.play,rec.trials)||en.differPair(m.play,rec.trials);
    if(!p) return "You ran "+rec.trials.length+" tests.";
    return "Test "+(p[0]+1)+": "+en.run(m.play,rec.trials[p[0]].settings).label+". Test "+(p[1]+1)+": "+en.run(m.play,rec.trials[p[1]].settings).label+".";
  }
  var i=firstPass(m,rec); return i<0?"No correct check yet.":"You got it right on check "+(i+1)+" of "+rec.trials.length+".";
}
