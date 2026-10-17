/* For Our King: this game's page only, loaded after site.js on games/for-our-king/. */

/* ---------------- the Decree Bar ---------------- */
(function(){
"use strict";
var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ================= DECREE BAR ================= */
var SLOTS = 6, BASEVAL = 10;
var DEC = {
  base:    {n:"Warhost",           kind:"base", v:BASEVAL},
  sharp:   {n:"Sharpened Edge",    kind:"flat", v:8},
  brist:   {n:"Bristling Defense", kind:"flat", v:15},
  ledger:  {n:"Ledger Departments",kind:"flat", v:6},
  upkeep:  {n:"Weapon Maintenance",kind:"flat", v:25},
  fletch:  {n:"Fletching Craft",   kind:"flat", v:12},
  iron:    {n:"Iron Doctrine",     kind:"mult", v:2.4},
  twin:    {n:"Twin Barrage",      kind:"mult", v:3.1},
  arcane:  {n:"Arcane Overcharge", kind:"mult", v:2.8},
  royal:   {n:"Royal Endorsement", kind:"amp",  v:1.6},
  overflow:{n:"Overflow Reserves", kind:"amp",  v:2.0}
};
var POOL = ['sharp','brist','ledger','upkeep','fletch','iron','twin','arcane','royal','overflow'];
var slots = [null,null,'base',null,null,null];

var slotHost = document.getElementById('slots'),
    trayHost = document.getElementById('tray'),
    valEl = document.getElementById('val'),
    mulEl = document.getElementById('mult'),
    lineEl = document.getElementById('line'),
    cntEl = document.getElementById('count'),
    forge = document.getElementById('forge');

function opLabel(d){
  if (d.kind === 'base') return String(BASEVAL);
  if (d.kind === 'flat') return '+' + d.v;
  return '\u00D7' + d.v;
}
function cardEl(id){
  var d = DEC[id];
  var el = document.createElement('div');
  el.className = 'card ' + d.kind;
  el.dataset.id = id;
  el.innerHTML = '<div class="nm">' + d.n + '</div><div class="op">' + opLabel(d) + '</div>';
  return el;
}

function compute(){
  var i, j, eff = {};
  for (i=0;i<SLOTS;i++){ var id = slots[i]; if (id && id !== 'base') eff[i] = DEC[id].v; }
  /* amplifiers boost the card immediately either side */
  for (i=0;i<SLOTS;i++){
    var aid = slots[i];
    if (!aid || aid === 'base' || DEC[aid].kind !== 'amp') continue;
    [i-1, i+1].forEach(function(j){
      if (j < 0 || j >= SLOTS) return;
      var tid = slots[j];
      if (!tid || tid === 'base' || DEC[tid].kind === 'amp') return;
      eff[j] = eff[j] * DEC[aid].v;
    });
  }
  var total = BASEVAL, parts = [];
  for (i=0;i<SLOTS;i++){
    var cid = slots[i];
    if (!cid || cid === 'base') continue;
    var d = DEC[cid];
    if (d.kind === 'amp') continue;
    var v = Math.round(eff[i]*100)/100;
    if (d.kind === 'flat'){ total += v; parts.push('+' + v); }
    else { total *= v; parts.push('\u00D7' + v); }
  }
  return {total: total, parts: parts};
}

var shown = BASEVAL, raf = 0, lastTotal = BASEVAL;
function fmt(n){
  return n >= 1000 ? Math.round(n).toLocaleString('en-US')
                   : (Math.round(n*10)/10).toLocaleString('en-US');
}
function tierFor(x){
  if (x >= 200) return 4;
  if (x >= 50)  return 3;
  if (x >= 10)  return 2;
  return 1;
}
function countTo(target){
  var x = target / BASEVAL, t = tierFor(x);
  valEl.classList.remove('t2','t3','t4');
  if (t > 1) valEl.classList.add('t' + t);
  if (reduce){ shown = target; valEl.textContent = fmt(target); return; }
  cancelAnimationFrame(raf);
  var from = shown, t0 = performance.now(), dur = 380 + t * 90;
  (function step(now){
    var p = Math.min((now-t0)/dur,1), k = 1-Math.pow(1-p,4);
    shown = from + (target-from)*k;
    valEl.textContent = fmt(shown);
    if (p<1) raf = requestAnimationFrame(step);
    else { shown = target; valEl.textContent = fmt(target); }
  })(performance.now());
  valEl.classList.add('hit');
  setTimeout(function(){ valEl.classList.remove('hit'); }, 190 + t * 40);
  if (t === 4 && target > lastTotal){
    var panel = document.querySelector('.forge-in');
    panel.classList.remove('quake');
    void panel.offsetWidth;
    panel.classList.add('quake');
  }
  lastTotal = target;
}

function render(){
  var r = compute();
  slotHost.innerHTML = '';
  for (var i=0;i<SLOTS;i++){
    var s = document.createElement('div');
    s.className = 'slot'; s.dataset.slot = i;
    s.innerHTML = '<span class="idx">' + (i+1) + '</span>';
    if (slots[i]){ s.classList.add('filled'); s.appendChild(cardEl(slots[i])); }
    slotHost.appendChild(s);
  }
  trayHost.innerHTML = '';
  POOL.forEach(function(id){
    var c = cardEl(id);
    if (slots.indexOf(id) !== -1) c.classList.add('taken');
    trayHost.appendChild(c);
  });
  var open = slots.filter(function(x){ return x === null; }).length;
  cntEl.textContent = open + (open === 1 ? ' slot open' : ' slots open');

  countTo(r.total);
  var x = Math.round((r.total/BASEVAL)*10)/10;
  var tv = tierFor(x);
  mulEl.innerHTML = r.parts.length
    ? '<b class="' + (tv > 2 ? 't' + tv : '') + '">' + x + '\u00D7</b> base'
    : 'base';
  lineEl.textContent = r.parts.length
    ? BASEVAL + ' ' + r.parts.join(' ') + '  \u2192  ' + fmt(r.total)
    : 'only the Warhost is sworn';
}

var drag = null;
function firstFree(){ for (var i=0;i<SLOTS;i++) if (slots[i] === null) return i; return -1; }
function place(id, target){
  var from = slots.indexOf(id);
  if (target === null){ if (from !== -1 && id !== 'base') slots[from] = null; return; }
  var occupant = slots[target];
  if (occupant === 'base' && from === -1) return;
  if (from !== -1){ slots[from] = occupant; slots[target] = id; }
  else { slots[target] = id; }
}
function onDown(e){
  var card = e.target.closest('.card');
  if (!card || card.classList.contains('taken')) return;
  e.preventDefault();
  var r = card.getBoundingClientRect();
  var ghost = card.cloneNode(true);
  ghost.classList.add('ghost');
  ghost.style.left = r.left + 'px';
  ghost.style.top = r.top + 'px';
  ghost.style.width = r.width + 'px';
  ghost.style.height = r.height + 'px';
  document.body.appendChild(ghost);
  card.style.opacity = '.25';
  drag = {id: card.dataset.id, ghost: ghost, ox: e.clientX-r.left, oy: e.clientY-r.top, src: card, moved: false};
  window.addEventListener('pointermove', onMove);
  window.addEventListener('pointerup', onUp);
}
function onMove(e){
  if (!drag) return;
  drag.moved = true;
  drag.ghost.style.left = (e.clientX-drag.ox) + 'px';
  drag.ghost.style.top  = (e.clientY-drag.oy) + 'px';
  document.querySelectorAll('.slot').forEach(function(s){ s.classList.remove('hot'); });
  var u = document.elementFromPoint(e.clientX, e.clientY);
  var slot = u && u.closest ? u.closest('.slot') : null;
  if (slot) slot.classList.add('hot');
}
function onUp(e){
  if (!drag) return;
  window.removeEventListener('pointermove', onMove);
  window.removeEventListener('pointerup', onUp);
  drag.ghost.remove();
  drag.src.style.opacity = '';
  document.querySelectorAll('.slot').forEach(function(s){ s.classList.remove('hot'); });
  var id = drag.id, moved = drag.moved;
  var u = document.elementFromPoint(e.clientX, e.clientY);
  var slot = u && u.closest ? u.closest('.slot') : null;
  if (!moved){
    /* treat as a tap */
    if (id !== 'base'){
      var at = slots.indexOf(id);
      if (at !== -1) slots[at] = null;
      else { var f = firstFree(); if (f !== -1){ slots[f] = id; burst(e.clientX, e.clientY); } }
    }
  } else if (slot){
    place(id, +slot.dataset.slot);
    burst(e.clientX, e.clientY);
  } else if (id !== 'base' && slots.indexOf(id) !== -1){
    place(id, null);
  }
  drag = null;
  render();
}
document.addEventListener('pointerdown', function(e){
  if (e.target.closest('#slots') || e.target.closest('#tray')) onDown(e);
});

function burst(px, py){
  if (reduce) return;
  var r = forge.getBoundingClientRect();
  for (var i=0;i<12;i++){
    (function(){
      var s = document.createElement('span');
      s.className = 'spark';
      s.style.left = (px-r.left)+'px'; s.style.top = (py-r.top)+'px';
      forge.appendChild(s);
      var a = Math.random()*6.284, dist = 28 + Math.random()*54;
      var an = s.animate([
        {transform:'translate(0,0) scale(1)', opacity:1},
        {transform:'translate('+Math.cos(a)*dist+'px,'+Math.sin(a)*dist+'px) scale(0)', opacity:0}
      ], {duration: 540+Math.random()*300, easing:'cubic-bezier(.2,.8,.3,1)'});
      an.onfinish = function(){ s.remove(); };
    })();
  }
}

document.getElementById('raze').addEventListener('click', function(){
  slots = [null,null,'base',null,null,null];
  render();
});
render();
})();

/* ---------------- stills: one row until "See all"; the lightbox still pages through every shot ---------------- */
(function(){
"use strict";
var g = document.getElementById('shots'), b = document.getElementById('more-shots');
if (!g || !b) return;
var all = 'See all ' + g.children.length;
b.textContent = all;
b.addEventListener('click', function(){
  var open = !g.classList.toggle('folded');
  b.setAttribute('aria-expanded', String(open));
  b.textContent = open ? 'Show fewer' : all;
});
})();
