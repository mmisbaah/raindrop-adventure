/* ===================== Scene kit =====================
   Reusable illustration pieces. Each mission composes its own scene from these.
   Entry: [name, x, y, scale, ...opts]. Opts may be "cond?opt" (included when cond holds)
   or contain "{key}" (filled from the current settings). A trailing {if:"cond"} hides the entry. */
var uid = 0;
function esc(s){ return String(s).replace(/[&<>"']/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c];}); }

function evalCond(expr, vars){
  if(!expr) return true;
  return String(expr).split("&").every(function(part){
    var m=/^(!)?([\w]+)(?:(>=|<=|!=|=|>|<)(.+))?$/.exec(part.trim());
    if(!m) return false;
    var v=vars[m[2]], r;
    if(!m[3]) r=!!v && v!=="false";
    else {
      var b=m[4], nv=Number(v), nb=Number(b);
      switch(m[3]){
        case "=": r=String(v)===b; break; case "!=": r=String(v)!==b; break;
        case ">=": r=nv>=nb; break; case "<=": r=nv<=nb; break; case ">": r=nv>nb; break; case "<": r=nv<nb; break;
      }
    }
    return m[1]?!r:r;
  });
}
function resolveOpts(opts, vars){
  var out=[];
  opts.forEach(function(o){
    if(typeof o!=="string") return;
    var s=o.replace(/\{(\w+)\}/g,function(_,k){ return vars[k]==null?"":String(vars[k]); });
    var q=s.indexOf("?");
    if(q>0){ if(evalCond(s.slice(0,q),vars)) out.push(s.slice(q+1)); }
    else out.push(s);
  });
  return out;
}
function has(o,k){ return o.indexOf(k)>=0; }
function g(x,y,s,body){ return '<g transform="translate('+x+' '+y+') scale('+(s||1)+')">'+body+'</g>'; }

var DROPS=function(pts,r,fill){ return pts.map(function(p){ return '<circle cx="'+p[0]+'" cy="'+p[1]+'" r="'+(r||2.4)+'" fill="'+(fill||"var(--water-deep)")+'"/>'; }).join(""); };
var VAP='<g stroke="var(--vapour)" stroke-width="2" fill="none" stroke-dasharray="2 4" stroke-linecap="round"><path d="M-30 6 q6 -8 12 0 t12 0"/><path d="M0 -8 q6 -8 12 0 t12 0"/><path d="M-22 -22 q6 -8 12 0 t12 0"/></g>';

// Placeable pieces drawn around a local origin. Standing objects sit on y=0.
var KIT = {
  sun:function(o){ var r=""; for(var i=0;i<8;i++){ var a=i*Math.PI/4; r+='<line x1="'+(Math.cos(a)*27).toFixed(1)+'" y1="'+(Math.sin(a)*27).toFixed(1)+'" x2="'+(Math.cos(a)*35).toFixed(1)+'" y2="'+(Math.sin(a)*35).toFixed(1)+'" stroke="var(--sun)" stroke-width="3" stroke-linecap="round"/>'; } return r+'<circle r="22" fill="var(--sun)"/>'; },
  cloud:function(o){ var f=has(o,"grey")?"var(--sky-grey)":"var(--cloud)"; var h='<g fill="'+f+'" stroke="var(--cloud-edge)" stroke-width="2"><circle cx="-26" cy="4" r="20"/><circle cx="0" cy="-8" r="25"/><circle cx="26" cy="4" r="18"/><rect x="-40" y="4" width="76" height="18" rx="9"/></g>'; if(has(o,"drops")) h+=DROPS([[-22,6],[-8,-2],[6,10],[18,0],[0,-16],[24,10],[-14,16]]); return h; },
  rain:function(o){ var h='<g stroke="var(--water)" stroke-width="2.5" stroke-linecap="round">'; [[-36,0],[-20,14],[-4,2],[12,16],[28,4],[-28,30],[-10,36],[6,30],[22,38],[36,24]].forEach(function(p){ h+='<line x1="'+p[0]+'" y1="'+p[1]+'" x2="'+(p[0]-4)+'" y2="'+(p[1]+12)+'"/>'; }); return h+'</g>'; },
  vapour:function(){ return VAP; },
  island:function(){ return '<path d="M-115 0 Q-60 -30 0 -32 Q60 -30 115 0 Z" fill="var(--sand)"/>'; },
  house:function(o){ return '<rect x="-55" y="-78" width="110" height="78" fill="var(--wall)"/><polygon points="-66,-76 0,-124 66,-76" fill="var(--roof)"/><rect x="-14" y="-40" width="26" height="40" rx="3" fill="var(--lid)"/><rect x="22" y="-60" width="22" height="20" fill="var(--sky)" stroke="var(--lid)" stroke-width="3"/>'+(has(o,"gutter")?'<rect x="54" y="-80" width="40" height="7" rx="2" fill="var(--lid)"/>':''); },
  school:function(){ return '<rect x="-75" y="-70" width="150" height="70" fill="var(--wall)"/><rect x="-82" y="-80" width="164" height="12" fill="var(--roof)"/><rect x="-60" y="-52" width="22" height="18" fill="var(--sky)" stroke="var(--lid)" stroke-width="3"/><rect x="38" y="-52" width="22" height="18" fill="var(--sky)" stroke="var(--lid)" stroke-width="3"/><rect x="-12" y="-38" width="24" height="38" fill="var(--lid)"/><text x="0" y="-58" text-anchor="middle" class="lbl">School</text>'; },
  tree:function(o){ return '<rect x="-6" y="-88" width="12" height="88" fill="var(--trunk)"/><circle cx="0" cy="-98" r="34" fill="var(--leaf)"/><circle cx="-26" cy="-80" r="20" fill="var(--leaf)"/><circle cx="26" cy="-82" r="22" fill="var(--leaf)"/>'+(has(o,"mango")?'<ellipse cx="-10" cy="-70" rx="6" ry="9" fill="var(--sun)"/><ellipse cx="16" cy="-74" rx="6" ry="9" fill="var(--sun)"/>':''); },
  palm:function(){ return '<path d="M0 0 C4 -40 8 -70 14 -96" stroke="var(--trunk)" stroke-width="9" fill="none" stroke-linecap="round"/><g fill="var(--leaf)"><path d="M14 -96 q-40 -10 -54 12 q24 -18 54 -12z"/><path d="M14 -96 q40 -12 56 10 q-26 -16 -56 -10z"/><path d="M14 -96 q-12 -30 -40 -32 q30 8 40 32z"/><path d="M14 -96 q14 -30 40 -30 q-28 10 -40 30z"/></g><circle cx="12" cy="-90" r="5" fill="var(--soil)"/><circle cx="20" cy="-88" r="5" fill="var(--soil)"/>'; },
  tank:function(o){ var paint={blue:"var(--paint-blue)",green:"var(--paint-green)",orange:"var(--paint-orange)"}; var c="var(--paint-blue)"; ["blue","green","orange"].forEach(function(k){ if(has(o,k)) c=paint[k]; });
    var h='<rect x="-46" y="-50" width="92" height="50" rx="6" fill="'+c+'"/><rect x="-40" y="-32" width="80" height="26" rx="3" fill="var(--water)"/>';
    h+= has(o,"lid") ? '<rect x="-52" y="-58" width="104" height="10" rx="4" fill="var(--lid)"/>' : '<ellipse cx="0" cy="-50" rx="44" ry="5" fill="var(--water-deep)"/>';
    if(has(o,"pipe")) h+='<path d="M-8 -116 V-82 H-4 V-52" fill="none" stroke="var(--lid)" stroke-width="7"/>';
    if(has(o,"mesh")) h+='<g stroke="var(--ink)" stroke-width="1"><rect x="-12" y="-64" width="16" height="10" fill="var(--surface)"/><path d="M-8 -64v10M-4 -64v10M0 -64v10M-12 -59h16"/></g>';
    if(has(o,"flush")) h+='<rect x="-30" y="-104" width="10" height="34" rx="3" fill="var(--metal)"/><text x="-34" y="-90" text-anchor="end" style="font-size:9px">first flush</text>';
    return h; },
  bucket:function(o){ return '<path d="M-40 -50 L40 -50 L30 0 L-30 0 Z" fill="var(--paint-orange)"/>'+(has(o,"lid")?'<rect x="-46" y="-58" width="92" height="9" rx="4" fill="var(--lid)"/>':'<ellipse cx="0" cy="-50" rx="40" ry="5" fill="var(--water-deep)"/>'); },
  puddle:function(o){ var rx=has(o,"large")?48:has(o,"small")?20:has(o,"tiny")?9:32; return has(o,"gone")?'<ellipse rx="30" ry="5" fill="none" stroke="var(--mud)" stroke-dasharray="3 4"/>':'<ellipse rx="'+rx+'" ry="'+(rx/6+2).toFixed(1)+'" fill="var(--water)"/>'; },
  flag:function(o){ var cloth = has(o,"still") ? '<path d="M2 -88 L14 -88 L14 -50 L2 -54 Z" fill="var(--coral)"/>' : '<path d="M2 -88 q16 -8 30 0 t30 0 v26 q-14 -8 -30 0 t-30 0 Z" fill="var(--coral)"/>';
    return '<rect x="-2" y="-92" width="4" height="92" fill="var(--metal)"/>'+cloth+(has(o,"still")?'':'<g stroke="var(--muted)" stroke-width="2" stroke-linecap="round"><path d="M-40 -80 h22"/><path d="M-46 -66 h28"/></g>'); },
  leaves:function(o){ var b=has(o,"blow"); return '<g fill="var(--leaf)"><ellipse cx="-14" cy="-6" rx="7" ry="3.5" transform="rotate('+(b?20:60)+' -14 -6)"/><ellipse cx="8" cy="4" rx="7" ry="3.5" transform="rotate('+(b?-10:70)+' 8 4)"/><ellipse cx="22" cy="-10" rx="7" ry="3.5" transform="rotate('+(b?15:50)+' 22 -10)"/></g>'+(b?'<g stroke="var(--muted)" stroke-width="2" stroke-linecap="round"><path d="M-44 -4 h18"/><path d="M-40 8 h22"/></g>':''); },
  tap:function(o){ return '<path d="M-36 -64 H0 V-54" stroke="var(--metal)" stroke-width="8" fill="none" stroke-linejoin="round"/><rect x="-10" y="-74" width="14" height="8" rx="2" fill="var(--metal)"/>'+(has(o,"running")?'<rect x="-3" y="-52" width="6" height="40" fill="var(--water)"/>':'')+(has(o,"drip")?'<circle cx="0" cy="-44" r="3" fill="var(--water)"/>':''); },
  sink:function(){ return '<path d="M-44 -22 H44 L34 0 H-34 Z" fill="var(--metal)"/><ellipse cx="0" cy="-22" rx="44" ry="4" fill="var(--glass)"/>'; },
  brush:function(){ return '<rect x="-24" y="-3" width="40" height="6" rx="3" fill="var(--coral)"/><rect x="14" y="-9" width="12" height="7" fill="var(--wall)"/>'; },
  cup:function(o){ var h='<path d="M-18 -50 L18 -50 L14 0 L-14 0 Z" fill="var(--glass)" stroke="var(--metal)" stroke-width="2"/>';
    if(has(o,"water")||has(o,"melt")||has(o,"salty")) h+='<path d="M-16.4 -30 L16.4 -30 L14 0 L-14 0 Z" fill="var(--water)"/>';
    if(has(o,"half")) h+='<path d="M-15.6 -18 L15.6 -18 L14 0 L-14 0 Z" fill="var(--water)"/>';
    if(has(o,"ice")) h+='<rect x="-12" y="-26" width="14" height="14" rx="2" fill="var(--glass)" stroke="var(--water-deep)"/><rect x="0" y="-16" width="13" height="13" rx="2" fill="var(--glass)" stroke="var(--water-deep)"/>';
    if(has(o,"melt")) h+='<rect x="-6" y="-38" width="12" height="10" rx="2" fill="var(--glass)" stroke="var(--water-deep)"/>';
    if(has(o,"frozen")) h+='<path d="M-16.4 -30 L16.4 -30 L14 0 L-14 0 Z" fill="var(--glass)" stroke="var(--water-deep)" stroke-width="2"/><path d="M-8 -22 l6 6 M4 -12 l6 -6" stroke="var(--water-deep)"/>';
    if(has(o,"salt")) h+=DROPS([[-8,-4],[-2,-6],[4,-4],[9,-5],[-4,-3]],2,"var(--wall)");
    if(has(o,"sandy")) h+='<path d="M-14.6 -8 L14.6 -8 L14 0 L-14 0 Z" fill="var(--mud)"/>';
    if(has(o,"lid")) h+='<rect x="-22" y="-56" width="44" height="6" rx="3" fill="var(--lid)"/>'+(has(o,"drops")?DROPS([[-10,-47],[0,-46],[10,-47]],2,"var(--water)"):'');
    else if(has(o,"drops")) h+=DROPS([[-20,-40],[-19,-24],[20,-34],[19,-14],[-17,-8]],2.4,"var(--water)");
    return h; },
  ice:function(o){ return '<rect x="-14" y="-14" width="28" height="28" rx="4" fill="var(--glass)" stroke="var(--water-deep)" stroke-width="2"/><path d="M-8 -8 h8" stroke="var(--surface)" stroke-width="3" stroke-linecap="round"/>'; },
  thermo:function(o){ var lv=has(o,"hot")?70:has(o,"warm")?50:has(o,"cool")?28:has(o,"cold")?12:40; return '<rect x="-6" y="-90" width="12" height="82" rx="6" fill="var(--surface)" stroke="var(--metal)" stroke-width="2"/><circle cy="-4" r="10" fill="var(--coral)"/><rect x="-3" y="'+(-8-lv)+'" width="6" height="'+lv+'" fill="var(--coral)"/>'; },
  kettle:function(o){ var h='<path d="M-30 0 L-26 -46 Q0 -60 26 -46 L30 0 Z" fill="var(--metal)"/><path d="M26 -36 L50 -56" stroke="var(--metal)" stroke-width="8" stroke-linecap="round"/><path d="M-20 -50 Q0 -78 20 -50" stroke="var(--lid)" stroke-width="5" fill="none"/>';
    if(has(o,"steam")) h+='<g fill="var(--cloud)" stroke="var(--cloud-edge)" stroke-width="1.5"><circle cx="78" cy="-88" r="12"/><circle cx="94" cy="-98" r="14"/><circle cx="108" cy="-86" r="10"/></g>'+DROPS([[80,-88],[92,-96],[100,-88],[108,-84]],1.6)+'<line x1="54" y1="-60" x2="68" y2="-76" stroke="var(--line)" stroke-dasharray="2 3"/>';
    return h; },
  can:function(o){ return '<rect x="-24" y="-80" width="48" height="80" rx="7" fill="var(--paint-blue)"/><rect x="-24" y="-80" width="48" height="9" rx="4" fill="var(--metal)"/>'+(has(o,"drops")?DROPS([[-14,-56],[-4,-36],[14,-62],[8,-20],[-16,-14],[16,-40],[0,-50]],3,"var(--water)"):''); },
  mirror:function(o){ return '<rect x="-34" y="-90" width="68" height="80" rx="6" fill="var(--glass)" stroke="var(--metal)" stroke-width="4"/>'+(has(o,"fog")?'<rect x="-30" y="-86" width="60" height="72" rx="4" fill="var(--cloud)" opacity=".6"/>'+DROPS([[-20,-70],[-6,-60],[10,-74],[18,-50],[-14,-36],[4,-30],[20,-24]],2):''); },
  line:function(o){ var h='<rect x="-64" y="-78" width="5" height="78" fill="var(--trunk)"/><rect x="59" y="-78" width="5" height="78" fill="var(--trunk)"/><path d="M-62 -74 Q0 -66 62 -74" stroke="var(--ink)" stroke-width="1.5" fill="none"/>';
    h+= has(o,"folded") ? '<rect x="-12" y="-72" width="24" height="16" fill="var(--cloth)"/>' : '<path d="M-26 -70 L26 -70 L30 -56 L18 -56 L18 -30 L-18 -30 L-18 -56 L-30 -56 Z" fill="var(--cloth)"/>';
    if(has(o,"wet")) h+=DROPS([[-10,-24],[6,-20],[14,-26]],2.4,"var(--water)");
    if(has(o,"wind")) h+='<g stroke="var(--muted)" stroke-width="2" stroke-linecap="round"><path d="M-96 -60 h24"/><path d="M-100 -46 h30"/></g>';
    return h; },
  dish:function(o){ var h='<path d="M-40 -12 Q0 6 40 -12 Z" fill="var(--glass)" stroke="var(--metal)" stroke-width="2"/>'; if(has(o,"water")) h+='<path d="M-34 -10 Q0 3 34 -10 Z" fill="var(--water)"/>'; if(has(o,"half")) h+='<path d="M-24 -8 Q0 1 24 -8 Z" fill="var(--water)"/>'; if(has(o,"salt")) h+=DROPS([[-16,-8],[-6,-6],[4,-7],[14,-8],[0,-9]],2.2,"var(--wall)"); return h; },
  well:function(o){ var d=has(o,"deep")?96:44; return '<rect x="-14" y="-18" width="28" height="18" fill="var(--wall)" stroke="var(--metal)"/><rect x="-6" y="0" width="12" height="'+d+'" fill="var(--sky)" stroke="var(--metal)" stroke-width="2"/>'; },
  lens:function(o){ var t=has(o,"thin")?10:has(o,"mid")?20:30; return '<rect x="-170" y="0" width="340" height="110" fill="var(--sand)"/><rect x="-170" y="'+(46+t)+'" width="340" height="'+(64-t)+'" fill="var(--salt)"/><path d="M-130 8 Q0 '+(30+2*t)+' 130 8 Z" fill="var(--water)" opacity=".85"/>'; },
  plant:function(o){ var w=has(o,"wilted"); return '<path d="M-16 0 L-20 -24 L20 -24 L16 0 Z" fill="var(--roof)"/><path d="M0 -24 V-56" stroke="var(--leaf)" stroke-width="3"/>'+(w?'<path d="M0 -54 q-14 4 -18 18 M0 -50 q14 4 16 18" stroke="var(--leaf)" stroke-width="5" fill="none" stroke-linecap="round"/>':'<ellipse cx="-12" cy="-52" rx="12" ry="6" fill="var(--leaf)" transform="rotate(-25 -12 -52)"/><ellipse cx="12" cy="-58" rx="12" ry="6" fill="var(--leaf)" transform="rotate(25 12 -58)"/>'); },
  fish:function(){ return '<ellipse rx="18" ry="9" fill="var(--paint-orange)"/><path d="M16 0 L30 -9 L30 9 Z" fill="var(--paint-orange)"/><circle cx="-9" cy="-2" r="2" fill="var(--ink)"/>'; },
  child:function(o){ var h='<circle cy="-62" r="12" fill="var(--skin)"/><path d="M-14 -48 H14 L18 -18 H-18 Z" fill="var(--paint-green)"/><rect x="-11" y="-18" width="8" height="18" fill="var(--lid)"/><rect x="3" y="-18" width="8" height="18" fill="var(--lid)"/>';
    if(has(o,"umbrella")) h+='<path d="M-40 -82 Q0 -120 40 -82 Z" fill="var(--coral)"/><path d="M18 -82 V-40" stroke="var(--ink)" stroke-width="2"/>';
    if(has(o,"hat")) h+='<ellipse cy="-72" rx="20" ry="4" fill="var(--sun)"/><rect x="-10" y="-82" width="20" height="10" rx="4" fill="var(--sun)"/>';
    return h; },
  cat:function(){ return '<ellipse cy="-14" rx="24" ry="14" fill="var(--muted)"/><circle cx="20" cy="-30" r="10" fill="var(--muted)"/><path d="M14 -38 l2 -8 4 6 M24 -38 l2 -8 3 7" fill="var(--muted)" stroke="var(--muted)"/><path d="M-24 -16 q-12 -10 -6 -24" stroke="var(--muted)" stroke-width="4" fill="none"/>'; },
  rock:function(){ return '<path d="M-26 0 L-20 -18 L-4 -26 L14 -20 L24 0 Z" fill="var(--metal)"/>'; },
  chair:function(){ return '<rect x="-16" y="-24" width="32" height="5" fill="var(--trunk)"/><rect x="10" y="-52" width="5" height="52" fill="var(--trunk)"/><rect x="-16" y="-24" width="4" height="24" fill="var(--trunk)"/>'; },
  bike:function(){ return '<circle cx="-22" cy="-14" r="14" fill="none" stroke="var(--ink)" stroke-width="3"/><circle cx="22" cy="-14" r="14" fill="none" stroke="var(--ink)" stroke-width="3"/><path d="M-22 -14 L-4 -36 L16 -36 L22 -14 M-4 -36 L2 -14 L-22 -14" stroke="var(--coral)" stroke-width="3" fill="none"/>'; },
  shoes:function(){ return '<path d="M-28 0 V-10 Q-20 -18 -6 -10 L-2 0 Z M4 0 V-10 Q12 -18 26 -10 L30 0 Z" fill="var(--coral)"/>'; },
  umbrella:function(){ return '<path d="M-26 0 Q0 -36 26 0 Z" fill="var(--coral)"/><path d="M0 0 V22 q0 6 -6 6" stroke="var(--ink)" stroke-width="3" fill="none"/>'; },
  hat:function(){ return '<ellipse cy="6" rx="30" ry="7" fill="var(--sun)"/><path d="M-16 6 Q-16 -18 0 -18 Q16 -18 16 6 Z" fill="var(--sun)"/><rect x="-16" y="-2" width="32" height="5" fill="var(--coral)"/>'; },
  coat:function(){ return '<path d="M-14 -26 L14 -26 L28 -12 L22 -4 L16 -10 L16 26 L-16 26 L-16 -10 L-22 -4 L-28 -12 Z" fill="var(--paint-blue)"/><path d="M-8 -26 Q0 -34 8 -26" stroke="var(--paint-blue)" stroke-width="5" fill="none"/>'; },
  glasses:function(){ return '<circle cx="-14" r="11" fill="var(--ink)"/><circle cx="14" r="11" fill="var(--ink)"/><path d="M-3 -2 h6 M-25 -2 l-8 -6 M25 -2 l8 -6" stroke="var(--ink)" stroke-width="3"/>'; },
  boots:function(){ return '<path d="M-28 20 V-18 H-12 V8 H-2 V20 Z M4 20 V-18 H20 V8 H30 V20 Z" fill="var(--paint-green)"/>'; },
  ball:function(){ return '<circle r="20" fill="var(--paint-orange)"/><path d="M-20 0 H20 M0 -20 V20" stroke="var(--surface)" stroke-width="3"/>'; },
  window:function(o){ return '<rect x="-34" y="-30" width="68" height="60" fill="'+(has(o,"grey")?'var(--sky-grey)':'var(--sky)')+'" stroke="var(--wall)" stroke-width="6"/><path d="M0 -30 V30 M-34 0 H34" stroke="var(--wall)" stroke-width="4"/>'+(has(o,"drops")?DROPS([[-22,-18],[-12,10],[14,-14],[20,16],[-20,22],[8,6]],3,"var(--water)"):''); },
  gauge:function(o){ var lv=0; o.forEach(function(x){ if(/^\d+(\.\d+)?$/.test(x)) lv=Number(x); }); var lab=o.filter(function(x){return /mm$/.test(x);})[0]; return '<rect x="-12" y="-80" width="24" height="80" fill="var(--glass)" stroke="var(--metal)" stroke-width="2"/><rect x="-10" y="'+(-2-76*lv).toFixed(1)+'" width="20" height="'+(76*lv).toFixed(1)+'" fill="var(--water)"/><path d="M-22 -86 L22 -86 L12 -78 L-12 -78 Z" fill="var(--metal)"/>'+[20,40,60].map(function(t){return '<line x1="8" x2="12" y1="'+(-t)+'" y2="'+(-t)+'" stroke="var(--ink)"/>';}).join("")+(lab?'<text y="16" text-anchor="middle" class="lbl">'+esc(lab)+'</text>':''); },
  bag:function(){ return '<rect x="-36" y="-40" width="72" height="80" rx="6" fill="var(--glass)" stroke="var(--metal)" stroke-width="2"/><rect x="-36" y="-40" width="72" height="8" fill="var(--metal)"/><path d="M-34 18 H34 V34 Q34 38 30 38 H-30 Q-34 38 -34 34 Z" fill="var(--water)"/>'+DROPS([[-24,-24],[-10,-20],[6,-26],[22,-22],[-28,-6],[28,0]],2.4,"var(--water)")+VAP.replace('<g ','<g transform="translate(0 4) scale(.7)" '); },
  filter:function(o){ var h='<path d="M-40 -100 L40 -100 L10 -40 L-10 -40 Z" fill="var(--glass)" stroke="var(--metal)" stroke-width="2"/>'; var y=-52;
    if(has(o,"charcoal")){ h+='<path d="M'+(-16)+' '+y+' L16 '+y+' L10 -40 L-10 -40 Z" fill="var(--char)"/>'; y-=14; }
    if(has(o,"sand")){ h+='<rect x="-24" y="'+(y-2)+'" width="48" height="14" fill="var(--sand)"/>'; y-=14; }
    if(has(o,"gravel")) h+=DROPS([[-22,y+4],[-10,y+6],[2,y+4],[14,y+6],[24,y+4]],5,"var(--metal)");
    return h+'<rect x="-3" y="-40" width="6" height="12" fill="var(--glass)"/><path d="M-18 -26 L18 -26 L14 0 L-14 0 Z" fill="var(--glass)" stroke="var(--metal)"/>'; },
  jar:function(o){ return '<rect x="-22" y="-60" width="44" height="60" rx="6" fill="var(--glass)" stroke="var(--metal)" stroke-width="2"/><rect x="-20" y="-40" width="40" height="38" fill="var(--water)" opacity=".7"/><rect x="-20" y="-14" width="40" height="12" fill="var(--mud)"/>'+DROPS([[-12,-30],[6,-24],[12,-34]],2,"var(--wall)"); },
  paving:function(){ var h=''; for(var i=0;i<6;i++) h+='<rect x="'+(-60+i*20)+'" y="-8" width="19" height="8" fill="var(--paving)"/>'; return h; },
  mangrove:function(){ return '<rect x="-60" y="-8" width="120" height="14" fill="var(--water)"/><path d="M0 -40 V-90 M0 -40 q-20 10 -26 40 M0 -40 q20 10 26 40 M0 -50 q-10 16 -12 50 M0 -50 q10 16 12 50" stroke="var(--trunk)" stroke-width="4" fill="none"/><circle cx="0" cy="-100" r="28" fill="var(--leaf)"/><circle cx="-24" cy="-86" r="16" fill="var(--leaf)"/><circle cx="24" cy="-88" r="18" fill="var(--leaf)"/>'; },
  bottle:function(){ return '<rect x="-14" y="-60" width="28" height="60" rx="6" fill="var(--glass)" stroke="var(--metal)" stroke-width="2"/><rect x="-6" y="-72" width="12" height="12" fill="var(--lid)"/><rect x="-12" y="-44" width="24" height="42" fill="var(--water)" opacity=".7"/>'; },
  septic:function(o){ return '<rect x="-34" y="-18" width="68" height="36" rx="4" fill="var(--metal)"/><text y="4" text-anchor="middle" style="font-size:9px">waste tank</text>'+(has(o,"leak")?DROPS([[40,10],[52,18],[62,12],[72,22],[46,26],[84,18]],3,"var(--mud)"):''); },
  pump:function(o){ return '<rect x="-8" y="-60" width="16" height="60" fill="var(--metal)"/><path d="M8 -50 L30 -50 L30 -42" stroke="var(--metal)" stroke-width="6" fill="none"/><path d="M-8 -56 L-34 -76" stroke="var(--lid)" stroke-width="5" stroke-linecap="round"/>'+(has(o,"heavy")?'<rect x="27" y="-40" width="6" height="40" fill="var(--water)"/>':'<circle cx="30" cy="-34" r="3" fill="var(--water)"/>'); },
  bars:function(o){ var vals=(o[0]||"").split(",").map(Number), labs=(o[1]||"").split(","), max=Number(o[2]||Math.max.apply(null,vals)), w=Math.min(34,260/vals.length), h='<line x1="0" y1="0" x2="'+(vals.length*w+8)+'" y2="0" stroke="var(--ink)"/><line x1="0" y1="0" x2="0" y2="-130" stroke="var(--ink)"/>';
    vals.forEach(function(v,i){ var bh=120*v/max; h+='<rect x="'+(6+i*w)+'" y="'+(-bh).toFixed(1)+'" width="'+(w-8)+'" height="'+bh.toFixed(1)+'" fill="var(--water)"/><text x="'+(6+i*w+(w-8)/2)+'" y="14" text-anchor="middle" style="font-size:10px">'+esc(labs[i]||"")+'</text><text x="'+(6+i*w+(w-8)/2)+'" y="'+(-bh-4).toFixed(1)+'" text-anchor="middle" style="font-size:9px">'+v+'</text>'; });
    return h; },
  still:function(){ return '<path d="M-60 0 L60 0 L50 -14 L-50 -14 Z" fill="var(--metal)"/><path d="M-50 -14 L50 -14 L44 -20 L-44 -20 Z" fill="var(--water)"/><path d="M-56 -14 L0 -60 L56 -14" fill="var(--glass)" fill-opacity=".5" stroke="var(--metal)" stroke-width="2"/>'+DROPS([[-30,-36],[-14,-48],[14,-48],[30,-36]],2.4,"var(--water)")+'<rect x="-8" y="-30" width="16" height="16" fill="var(--glass)" stroke="var(--metal)"/><text y="14" text-anchor="middle" style="font-size:9px">salty water in, cup collects drops</text>'; },
  drain:function(){ return '<rect x="-24" y="-4" width="48" height="10" fill="var(--char)"/><path d="M-18 -4 v10 M-8 -4 v10 M2 -4 v10 M12 -4 v10" stroke="var(--metal)" stroke-width="2"/>'; },
  boat:function(){ return '<path d="M-36 -10 L36 -10 L26 4 L-26 4 Z" fill="var(--wall)"/><path d="M0 -12 V-60 L30 -16 Z" fill="var(--surface)" stroke="var(--metal)"/>'; },
  reef:function(){ return '<path d="M-40 0 q6 -20 12 -6 q4 -24 12 -4 q8 -18 14 -2 q6 -22 14 0 q6 -14 14 0 Z" fill="var(--coral)" opacity=".8"/>'; },
  car:function(o){ return '<path d="M-50 -10 V-26 L-30 -26 L-16 -46 L24 -46 L36 -26 L50 -26 V-10 Z" fill="var(--paint-blue)"/><path d="M-12 -42 L20 -42 L30 -28 L-24 -28 Z" fill="var(--glass)"/>'+(has(o,"drops")?DROPS([[-8,-36],[4,-38],[14,-34],[22,-32],[-16,-30]],2,"var(--water)"):'')+'<circle cx="-28" cy="-8" r="9" fill="var(--ink)"/><circle cx="28" cy="-8" r="9" fill="var(--ink)"/>'; },
  grass:function(o){ var h='<g stroke="var(--leaf)" stroke-width="3" stroke-linecap="round">'; for(var i=-5;i<=5;i++) h+='<path d="M'+(i*10)+' 0 q'+(i%2?3:-3)+' -12 '+(i%2?6:-4)+' -22"/>'; h+='</g>'; if(has(o,"dew")) h+=DROPS([[-38,-20],[-14,-22],[12,-20],[36,-22],[-26,-12],[24,-12]],2.6,"var(--water)"); return h; },
  pot:function(o){ return '<path d="M-36 -40 H36 L32 0 H-32 Z" fill="var(--metal)"/><rect x="-44" y="-36" width="8" height="5" fill="var(--metal)"/><rect x="36" y="-36" width="8" height="5" fill="var(--metal)"/>'+(has(o,"lid")?'<rect x="-38" y="-46" width="76" height="7" rx="3" fill="var(--lid)"/>'+(has(o,"drops")?DROPS([[-20,-36],[0,-36],[20,-36]],2.2,"var(--water)"):''):'')+(has(o,"mist")?'<g fill="var(--cloud)" stroke="var(--cloud-edge)"><circle cx="-8" cy="-72" r="11"/><circle cx="8" cy="-80" r="13"/></g>':''); },
  shelter:function(){ return '<rect x="-50" y="-70" width="100" height="8" fill="var(--roof)"/><rect x="-46" y="-62" width="5" height="62" fill="var(--metal)"/><rect x="41" y="-62" width="5" height="62" fill="var(--metal)"/>'; },
  shadow:function(){ return '<ellipse rx="40" ry="6" fill="var(--ink)" opacity=".25"/>'; },
  table:function(){ return '<rect x="-80" y="-6" width="160" height="6" fill="var(--trunk)"/><rect x="-74" y="0" width="5" height="40" fill="var(--trunk)"/><rect x="69" y="0" width="5" height="40" fill="var(--trunk)"/>'; },
  fridge:function(o){ return '<rect x="-30" y="-110" width="60" height="110" rx="5" fill="var(--wall)" stroke="var(--metal)" stroke-width="2"/><line x1="-30" y1="-74" x2="30" y2="-74" stroke="var(--metal)" stroke-width="2"/><rect x="18" y="-66" width="4" height="20" fill="var(--metal)"/><text y="-84" text-anchor="middle" style="font-size:9px">freezer</text><text y="-40" text-anchor="middle" style="font-size:9px">fridge</text>'; },
  people:function(){ return KIT.child([])+g(30,0,0.8,KIT.child([]))+g(-30,0,0.85,KIT.child([])); },
  dayicon:function(o){ var k=o[0]; var body=k==="rain"?g(0,-12,.5,KIT.cloud(["grey"]))+g(0,2,.4,KIT.rain([])):k==="cloud"?g(0,0,.55,KIT.cloud([])):g(0,0,.6,KIT.sun([])); return '<rect x="-26" y="-30" width="52" height="60" rx="8" fill="var(--surface)" stroke="var(--line)"/>'+body+(o[1]?'<text y="44" text-anchor="middle" class="lbl">'+esc(o[1])+'</text>':''); }
};
var CENTERED = {sun:1,cloud:1,vapour:1,ice:1,puddle:1,leaves:1,fish:1,umbrella:1,hat:1,coat:1,glasses:1,boots:1,window:1,bag:1,brush:1,septic:1,ball:1,dayicon:1};

function drawEntry(e, vars){
  var last=e[e.length-1];
  if(last&&typeof last==="object"&&!Array.isArray(last)){ if(last.if&&!evalCond(last.if,vars)) return ""; e=e.slice(0,-1); }
  e=e.map(function(x,i){ if(typeof x!=="string"||x.indexOf("{")<0||x.indexOf("?")>=0) return x; var r=x.replace(/\{(\w+)\}/g,function(_,k){ return vars[k]==null?"":String(vars[k]); }); return (i>=1&&i<=3&&/^-?\d+(\.\d+)?$/.test(r))?Number(r):r; });
  var n=e[0];
  switch(n){
    case "sky": return '<rect width="400" height="240" fill="'+(e[1]==="grey"?'var(--sky-grey)':'var(--sky)')+'"/>';
    case "ground": var f={sand:"var(--sand)",soil:"var(--soil)",grass:"var(--grass)",paving:"var(--paving)",floor:"var(--wall)"}[e[2]||"sand"]; return '<rect x="0" y="'+e[1]+'" width="400" height="'+(240-e[1])+'" fill="'+f+'"/>';
    case "sea": return '<rect x="0" y="'+e[1]+'" width="'+(e[2]||400)+'" height="'+(240-e[1])+'" fill="var(--water)"/><path d="M0 '+(e[1]+6)+' q10 -5 20 0 t20 0 t20 0 t20 0" stroke="var(--glass)" stroke-width="2" fill="none" opacity=".7"/>';
    case "label": return '<text class="lbl" x="'+e[1]+'" y="'+e[2]+'" text-anchor="'+(e[4]||"start")+'">'+esc(resolveOpts([e[3]],vars)[0]||"")+'</text>';
    case "note": return '<text x="'+e[1]+'" y="'+e[2]+'" text-anchor="'+(e[4]||"start")+'">'+esc(e[3])+'</text>';
    case "arrow": return '<path d="M'+e[1]+' '+e[2]+' L'+e[3]+' '+e[4]+'" stroke="var(--sea)" stroke-width="3" fill="none" marker-end="url(#ah'+uid+')"'+(e[5]?' stroke-dasharray="5 5"':'')+'/>';
    case "divider": return '<line x1="'+e[1]+'" y1="0" x2="'+e[1]+'" y2="240" stroke="var(--surface)" stroke-width="4"/>';
  }
  var fn=KIT[n]; if(!fn) return "";
  var sc=e[3]; if(typeof sc==="string") sc=Number(resolveOpts([sc],vars)[0])||1;
  return g(e[1],e[2],sc||1,fn(resolveOpts(e.slice(4),vars)));
}
function marker(){ return '<defs><marker id="ah'+uid+'" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0 0 L10 5 L0 10 z" fill="var(--sea)"/></marker></defs>'; }
function sceneSVG(entries, title, vars, extra){
  vars=vars||{}; var id="t"+(++uid);
  var h='<svg viewBox="0 0 400 240" role="img" aria-labelledby="'+id+'"><title id="'+id+'">'+esc(title||"")+'</title>'+marker();
  (entries||[["sky"]]).forEach(function(e){ h+=drawEntry(e,vars); });
  return h+(extra||"")+'</svg>';
}
function iconSVG(spec){
  if(!spec) return "";
  var n=spec[0], s=typeof spec[1]==="number"?spec[1]:0.7, opts=spec.slice(typeof spec[1]==="number"?2:1);
  var y=CENTERED[n]?50:(n==="rain"?24:90);
  return '<svg class="ic" viewBox="0 0 100 100" aria-hidden="true">'+g(50,y,s,(KIT[n]||function(){return "";})(opts))+'</svg>';
}
