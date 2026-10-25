/* ===================== Home page (one screen, no scrolling) ===================== */
KIT.drip=function(){ return '<g class="bob"><path d="M0 -60 C0 -60 -30 -24 -30 -6 a30 30 0 0 0 60 0 C30 -24 0 -60 0 -60Z" fill="var(--water)" stroke="var(--halo)" stroke-width="3"/><circle cx="-10" cy="-6" r="4" fill="var(--ink)"/><circle cx="10" cy="-6" r="4" fill="var(--ink)"/><path d="M-10 6 q10 8 20 0" stroke="var(--ink)" stroke-width="3" fill="none" stroke-linecap="round"/><ellipse cx="-14" cy="-26" rx="4" ry="7" fill="var(--halo)" opacity=".6"/></g>'; };
KIT.bush=function(){ return '<g fill="var(--leaf)"><circle cx="-18" cy="-10" r="14"/><circle cx="0" cy="-18" r="18"/><circle cx="20" cy="-10" r="13"/></g><g fill="var(--grass)"><circle cx="-6" cy="-24" r="8"/><circle cx="12" cy="-22" r="6"/></g><circle cx="-10" cy="-16" r="3" fill="var(--coral)"/><circle cx="14" cy="-14" r="3" fill="var(--coral)"/>'; };
var HOME_SCENE=[["sky"],["sun",64,60,1],["vapour",120,124,1],["cloud",250,66,1.05,"drops"],["rain",256,96,0.75],["sea",182],["island",300,192,1.2],["bush",360,168,1],["bush",232,176,0.7],["palm",388,172,0.95],["palm",336,168,0.75],["tree",392,176,0.55],["house",292,172,0.45],["boat",76,190,0.9],["fish",130,220,0.7],["reef",40,234,0.8],["reef",180,236,0.6],["drip",196,138,0.9]];

function nextMissionFor(grade){
  var ids=BY_GRADE[grade];
  for(var i=0;i<ids.length;i++){ if(!discovered(ids[i])) return ids[i]; }
  return ids[0];
}
function renderHome(){
  var gr=app.prefs.grade, all=Object.keys(CONTENT), found=all.filter(discovered).length;
  var lm=app.lastMission&&CONTENT[app.lastMission], lr=lm&&app.records[app.lastMission];
  var cont=lm&&lr&&lr.step!=="summary"&&lr.step!=="brief"&&lm.grade===gr?lm:null;
  var nxt=CONTENT[nextMissionFor(gr)];
  var hero='<svg viewBox="0 0 400 240" preserveAspectRatio="xMidYMid slice" role="img" aria-labelledby="hero-t"><title id="hero-t">Drip the raindrop beside an island, with the sun, the sea, a cloud and falling rain.</title>'+marker();
  HOME_SCENE.forEach(function(e){ hero+=drawEntry(e,{}); });
  hero+='</svg>';
  var h='<section class="home" aria-labelledby="home-h">';
  h+='<div class="home-top"><div class="brand"><svg width="26" height="30" viewBox="0 0 34 40" aria-hidden="true"><path d="M17 2 C17 2 3 18 3 26 a14 14 0 0 0 28 0 C31 18 17 2 17 2Z" fill="var(--water)"/></svg><small>Atollingo · Science Lagoon</small></div><span class="proto">'+found+' of '+all.length+' discoveries</span></div>';
  h+='<div class="home-title"><h1 id="home-h" tabindex="-1">Raindrop <em>Adventure</em></h1><p class="tagline">Follow the water around our island: from the sea to the sky, into the rain tank and down under the ground.</p></div>';
  h+='<div class="hero">'+hero+'</div>';
  h+='<fieldset class="home-grades"><legend>Choose your grade</legend><div class="grade-row" role="group">';
  for(var g2=1;g2<=6;g2++){
    var done=BY_GRADE[g2].filter(discovered).length;
    h+='<button type="button" class="gbtn" data-act="grade" data-id="'+g2+'" aria-pressed="'+(g2===gr)+'" aria-label="Grade '+g2+', '+done+' of 10 discovered"><b>'+g2+'</b><span>'+done+'/10</span></button>';
  }
  h+='</div></fieldset>';
  h+='<div class="home-actions">';
  if(cont) h+='<button type="button" class="btn primary" data-act="open" data-id="'+cont.missionId+'">Continue: '+esc(cont.title)+'</button>';
  else h+='<button type="button" class="btn primary" data-act="open" data-id="'+nxt.missionId+'">Play '+esc(nxt.number)+': '+esc(nxt.title)+'</button>';
  h+='<button type="button" class="btn" data-act="missions">All Grade '+gr+' missions</button></div>';
  h+='<p class="home-foot">Progress stays in this browser. Curriculum links are proposed and awaiting educator review.</p>';
  return h+'</section>';
}
