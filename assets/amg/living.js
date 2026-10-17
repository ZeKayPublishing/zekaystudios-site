/* Apprentice Mage Gale: the living page (2026-10-16). The party travels the page with the visitor. Between the sections
   they reach each land in turn and fight two of its foes the way the game fights: Gale is the only one who deals damage,
   the foes wind up their heavy blows, and Deep Freeze stops them. The battle band at the bottom of the screen carries
   Gale's level, XP and Mana and four of the game's spells, which the visitor can cast on the foes and on the page itself.
   The levels teach Gale those spells; the end of the road is the press kit and a Steam key.
   Loaded after amg.js. Everything here is extra: without it the page reads the same. */
(function(){
'use strict';
var A = window.AMG;
if (!A) return;
var $ = A.$, $$ = A.$$, clamp = A.clamp, rnd = A.rnd, BASE = A.BASE, reduce = A.reduce, META = A.META;
var ICON = BASE + 'icons/', SPELL = BASE + 'spells/';
var onPress = !!$('.keyform-mount');
var touch = !A.fine;

/* ================================================================ the run: XP and level, kept from page to page */
var RUN_KEY = 'amg-run-1';
var run = (function(){
  try { var r = JSON.parse(localStorage.getItem(RUN_KEY)); if (r && typeof r.xp === 'number') return r; } catch (e) {}
  return {xp:0, won:{}, done:false, taught:false};
})();
function save(){ try { localStorage.setItem(RUN_KEY, JSON.stringify(run)); } catch (e) {} }
var LV = [0, 150, 550, 1100, 1900];              // the XP each level starts at; Level 5 is the end of the road
function levelOf(xp){ var l = 1; for (var i = 1; i < LV.length; i++) if (xp >= LV[i]) l = i + 1; return l; }
// The game's Mana costs; the cooldowns are shorter here, for a page.
var SP = [
  {id:'fireball', name:'Fireball', lv:1, mana:25, cd:.7, say:'Sets it burning: Burn 2.'},
  {id:'deep-freeze', name:'Deep Freeze', lv:2, mana:30, cd:2.2, say:'Freezes it for 3 seconds, and stops a wind-up.'},
  {id:'combust', name:'Combust', lv:3, mana:15, cd:1.2, say:'Detonates all of its Burn at once.'},
  {id:'shatter', name:'Shatter', lv:4, mana:25, cd:1.8, say:'Breaks a Freeze for big damage, and gives Mana back.'}
];
var LEARN = {2:'deep-freeze', 3:'combust', 4:'shatter'};
var MANA_MAX = 100, mana = MANA_MAX, REGEN = 13, cd = {};
function nice(n){ return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ','); }
/* An animation that only draws: what it leads to (done, and removing the element) runs on a timer, so the game goes on
   the same whether or not the browser is drawing frames. */
function anim(el, frames, o, done, keep){
  if (el.animate && !reduce) el.animate(frames, o);
  setTimeout(function(){ if (!keep) el.remove(); if (done) done(); }, o.duration);
}

/* ================================================================ the battle band */
var band = document.createElement('div');
band.className = 'band';
band.setAttribute('role', 'region');
band.setAttribute('aria-label', 'Gale\'s level and spells');
var keyHref = onPress ? '#key' : 'press/#key';
band.innerHTML =
  '<p class="band-tip" role="status" aria-live="polite"></p>' +
  '<div class="band-in">' +
    '<button class="band-gale" type="button" aria-expanded="false" aria-label="Gale\'s journey so far"><i class="spr" data-u="gale" data-k="2"></i><b class="lv">1</b></button>' +
    '<div class="band-bars">' +
      '<div class="bar xp"><span class="lab">LV <b class="lvn">1</b></span><span class="track"><i class="trail"></i><i class="fill"></i></span><span class="val xpv"></span></div>' +
      '<div class="bar mp"><span class="lab"><img src="' + ICON + 'mana.png" alt="">MP</span><span class="track"><i class="fill"></i></span><span class="val mpv"></span></div>' +
    '</div>' +
    '<div class="slots" role="toolbar" aria-label="Cast Gale\'s spells">' + SP.map(function(s, i){
      return '<button class="slot" type="button" data-s="' + s.id + '"><img src="' + SPELL + s.id + '.png" alt=""><kbd>' + (i + 1) + '</kbd>' +
        '<span class="cost">' + s.mana + '</span><span class="cdv"></span><span class="lock"><img src="' + ICON + 'held.png" alt=""></span></button>';
    }).join('') + '</div>' +
    '<a class="gbtn sm band-key" href="' + keyHref + '" data-key><img src="' + BASE + 'ui/key.png" alt=""><span class="long">Get a Steam key</span><span class="short">Get a key</span></a>' +
    '<button class="band-min" type="button" aria-label="Make the band smaller"><i></i></button>' +
  '</div>' +
  '<div class="journal gcard" hidden></div>';
document.body.appendChild(band);
document.body.classList.add('has-band');
var galeB = $('.band-gale .spr', band);
A.spriteIn(band);
var tipEl = $('.band-tip', band), tipT = 0;
function tip(html, secs){
  tipEl.innerHTML = html; tipEl.classList.add('on');
  clearTimeout(tipT); tipT = setTimeout(function(){ tipEl.classList.remove('on'); }, (secs || 6) * 1000);
}
var mini = A.sess('amg-band-min') === '1';
band.classList.toggle('mini', mini);
$('.band-min', band).addEventListener('click', function(){
  mini = !mini; band.classList.toggle('mini', mini); A.sess('amg-band-min', mini ? '1' : '0');
  this.setAttribute('aria-label', mini ? 'Show the whole band' : 'Make the band smaller');
});
function showBand(){
  var on = onPress || scrollY > innerHeight * .55;
  band.classList.toggle('on', on);
  if (on && !onPress && !A.sess('amg-greet')){
    A.sess('amg-greet', '1');
    setTimeout(function(){
      tip(run.xp > 0 ? 'Welcome back. Gale is <b>Level ' + levelOf(run.xp) + '</b>, and the party is still on the road.'
        : 'The party travels with you. They fight in every land between the sections, and each win gives Gale <b class="gold">XP</b> and new spells.', 7);
    }, 700);
  }
}
addEventListener('scroll', showBand, {passive:true}); showBand();

// XP shown counts up to the real XP. The band is drawn every frame, so each part is written only when it changes.
var shownXp = run.xp, lastLv = levelOf(run.xp);
var B = {lv:$('.lv', band), lvn:$('.lvn', band), xf:$('.bar.xp .fill', band), xt:$('.bar.xp .trail', band), xv:$('.xpv', band),
  mf:$('.bar.mp .fill', band), mv:$('.mpv', band), slots:$$('.slot', band)}, drawn = {};
function put(key, v, fn){ if (drawn[key] !== v){ drawn[key] = v; fn(v); } }
function renderBand(){
  var lv = levelOf(shownXp), lo = LV[lv - 1], hi = LV[lv], sx = Math.floor(shownXp);
  put('lv', lv, function(v){ B.lv.textContent = v; B.lvn.textContent = v; });
  put('xf', hi ? clamp((sx - lo) / (hi - lo), 0, 1) : 1, function(v){ B.xf.style.width = (v * 100) + '%'; });
  put('xt', hi ? clamp((Math.min(run.xp, hi) - lo) / (hi - lo), 0, 1) : 1, function(v){ B.xt.style.width = (v * 100) + '%'; });
  put('xv', hi ? nice(sx) + ' / ' + nice(hi) + ' XP' : nice(sx) + ' XP', function(v){ B.xv.textContent = v; });
  put('mf', Math.round(mana), function(v){ B.mf.style.width = v + '%'; B.mv.textContent = v; });
  var lvNow = levelOf(run.xp);
  B.slots.forEach(function(b, i){
    var s = SP[i], locked = lvNow < s.lv, c = cd[s.id] || 0;
    put('s' + i, [locked, !locked && mana < s.mana, armed === s].join(), function(){
      b.classList.toggle('locked', locked);
      b.classList.toggle('short', !locked && mana < s.mana);
      b.classList.toggle('armed', armed === s);
      b.setAttribute('aria-label', s.name + (locked ? ', learned at level ' + s.lv : ', ' + s.mana + ' Mana: ' + s.say) + ' Key ' + (i + 1) + '.');
      b.setAttribute('aria-pressed', armed === s ? 'true' : 'false');
    });
    put('c' + i, Math.ceil(c / s.cd * 40), function(v){ b.style.setProperty('--cd', (v * 2.5) + '%'); });
  });
}
function spellOf(id){ for (var i = 0; i < SP.length; i++) if (SP[i].id === id) return SP[i]; return null; }

/* the journal: Gale's journey so far */
var journal = $('.journal', band), galeBtn = $('.band-gale', band);
var LAND_ORDER = ['meadow', 'thornwood', 'bone-dunes', 'frozen-pass', 'the-deep', 'ashen-peaks', 'hollow-city', 'starfall'];
function renderJournal(){
  var lv = levelOf(run.xp), cleared = LAND_ORDER.filter(function(l){ return run.won[l]; }).length;
  journal.innerHTML = '<h3>Gale <small>Level ' + lv + (lv >= 5 ? ', the end of the road' : '') + '</small></h3>' +
    '<p>' + nice(run.xp) + ' XP. ' + (LV[lv] ? nice(LV[lv] - run.xp) + ' more to Level ' + (lv + 1) + '.' : 'Every spell learned.') + '</p>' +
    '<div class="lands">' + LAND_ORDER.map(function(l){ var d = LANDS[l]; return '<span class="' + (run.won[l] ? 'won' : '') + '" title="' + d.name + '" style="--sky:' + d.chip + '"></span>'; }).join('') + '</div>' +
    '<p class="dim">' + cleared + ' of 8 lands cleared. Each land between the sections gives XP once.</p>' +
    '<div class="spl">' + SP.map(function(s){ return '<span class="' + (lv >= s.lv ? 'on' : '') + '"><img src="' + SPELL + s.id + '.png" alt="">' + s.name + (lv >= s.lv ? '' : '<small>Level ' + s.lv + '</small>') + '</span>'; }).join('') + '</div>' +
    '<button class="gbtn sm purple again" type="button">Start the journey over</button>';
  $('.again', journal).addEventListener('click', function(){
    run = {xp:0, won:{}, done:false, taught:false}; save(); shownXp = 0; lastLv = 1; disarm(); renderBand(); renderJournal();
    encs.forEach(function(e){ e.reset(); });
    tip('A new journey. The party sets out from the Meadow again.');
  });
}
galeBtn.addEventListener('click', function(){
  var open = journal.hidden;
  if (open) renderJournal();
  journal.hidden = !open; galeBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
});
document.addEventListener('click', function(e){ if (!journal.hidden && !e.target.closest('.journal, .band-gale')){ journal.hidden = true; galeBtn.setAttribute('aria-expanded', 'false'); } });

/* ================================================================ XP and levels */
function barPoint(){
  var r = (mini ? galeBtn : $('.bar.xp .track', band)).getBoundingClientRect();
  if (!band.classList.contains('on') || !r.width) return {x:innerWidth / 2, y:innerHeight - 30};
  return {x:r.left + r.width * (mini ? .5 : .85), y:r.top + r.height / 2};
}
function gain(xp, x, y){                         // x, y: where on the screen the XP rises from
  if (xp <= 0) return;
  if (x == null){ add(xp); return; }
  var to = barPoint(), f = document.createElement('span');
  f.className = 'xpfly'; f.innerHTML = '+' + nice(xp) + '<small>XP</small>';
  f.style.left = x + 'px'; f.style.top = y + 'px';
  document.body.appendChild(f);
  if (reduce || !f.animate){ f.remove(); add(xp); return; }
  var mx = (x + to.x) / 2 + rnd(-60, 60), my = Math.min(y, to.y) - 120;
  anim(f, [
    {transform:'translate(-50%,-50%) scale(.6)', opacity:0},
    {transform:'translate(-50%,-50%) translateY(-26px) scale(1.15)', opacity:1, offset:.18},
    {transform:'translate(-50%,-50%) translate(' + (mx - x) + 'px,' + (my - y) + 'px) scale(1)', opacity:1, offset:.55},
    {transform:'translate(-50%,-50%) translate(' + (to.x - x) + 'px,' + (to.y - y) + 'px) scale(.5)', opacity:.9}
  ], {duration:1150, easing:'cubic-bezier(.45,0,.35,1)', fill:'forwards'}, function(){
    add(xp);
    band.classList.remove('gain'); void band.offsetWidth; band.classList.add('gain');
  });
}
function add(xp){
  run.xp += xp; save();
  var lv = levelOf(run.xp);
  if (lv > lastLv){ for (var l = lastLv + 1; l <= lv; l++) levelUp(l); lastLv = lv; }
}
function levelUp(lv){
  band.classList.remove('lvup'); void band.offsetWidth; band.classList.add('lvup');
  var s = spellOf(LEARN[lv]);
  var r = galeBtn.getBoundingClientRect();
  burst(r.left + r.width / 2, r.top);
  if (s){
    var key = SP.indexOf(s) + 1;
    tip('<b class="gold">Level ' + lv + '!</b> Gale learned <img src="' + SPELL + s.id + '.png" alt=""><b>' + s.name + '</b>. ' +
      (touch ? 'Tap it below, then tap a foe or anything on the page.' : 'Press <kbd>' + key + '</kbd>, then click a foe or anything on the page.'), 9);
    var slot = $('.slot[data-s="' + s.id + '"]', band);
    if (slot){ slot.classList.remove('learn'); void slot.offsetWidth; slot.classList.add('learn'); }
  }
  if (lv >= 5 && !run.done){ run.done = true; save(); setTimeout(reward, 900); }
}
function burst(x, y){
  if (reduce) return;
  for (var i = 0; i < 14; i++){
    var g = document.createElement('i'); g.className = 'spark';
    g.style.left = x + 'px'; g.style.top = y + 'px';
    document.body.appendChild(g);
    var a = Math.random() * Math.PI * 2, d = rnd(40, 120);
    anim(g, [{transform:'translate(-50%,-50%) scale(1)', opacity:1}, {transform:'translate(' + (Math.cos(a) * d - 4) + 'px,' + (Math.sin(a) * d - 60) + 'px) scale(.3)', opacity:0}],
      {duration:rnd(600, 1000), easing:'cubic-bezier(.2,.7,.3,1)', fill:'forwards'});
  }
}

/* the end of the road */
function reward(){
  var r = document.createElement('div');
  r.className = 'reward pnl';
  r.setAttribute('role', 'dialog'); r.setAttribute('aria-label', 'The end of the road');
  r.innerHTML = '<button class="x" type="button" aria-label="Close">&times;</button>' +
    '<div class="party">' + ['gale', 'priest', 'slime', 'knight'].map(function(u){ return '<i class="spr" data-u="' + u + '" data-k="3"></i>'; }).join('') + '</div>' +
    '<p class="eyebrow">Level 5: the end of the road</p><h3>Apprentice No More</h3>' +
    '<p>Every spell learned and every land crossed. The real journey is longer, and the reward for getting here is real too:</p>' +
    '<div class="loot"><img src="' + BASE + 'ui/key.png" alt=""><span><b>A free Steam key</b>for streamers, YouTubers, writers and press</span></div>' +
    '<div class="gbtns"><a class="gbtn glow-pulse" href="' + keyHref + '" data-key>Claim your Steam key</a><a class="gbtn purple" href="https://store.steampowered.com/app/5153730/">Wishlist on Steam</a></div>';
  document.body.appendChild(r);
  A.spriteIn(r);
  var party = $$('.party .spr', r).map(function(e){ return e._spr; });
  party.forEach(function(s, i){ setTimeout(function(){ A.act(s, ['cast', 'heal', 'attack', 'block'][i]); }, 300 + i * 180); });
  setTimeout(function(){ r.classList.add('on'); }, 30);
  var b = r.getBoundingClientRect(); burst(b.left + b.width / 2, b.top + 40);
  function close(){ r.classList.remove('on'); setTimeout(function(){ r.remove(); }, 400); }
  $('.x', r).addEventListener('click', close);
  $$('a', r).forEach(function(a){ a.addEventListener('click', function(){ setTimeout(close, 50); }); });
}

/* ================================================================ casting: on the encounters' foes and on the page */
var armed = null;
var fx = document.createElement('div');                          // page effects, in page coordinates
fx.className = 'fxpage'; fx.setAttribute('aria-hidden', 'true');
document.body.appendChild(fx);
var aim = document.createElement('div');                         // the reticle around what will be hit
aim.className = 'aimbox'; aim.innerHTML = '<i></i><i></i><i></i><i></i>';
fx.appendChild(aim);
function arm(s){
  if (armed === s){ disarm(); return; }
  if (levelOf(run.xp) < s.lv){
    tip('<img src="' + SPELL + s.id + '.png" alt=""><b>' + s.name + '</b> is learned at Level ' + s.lv + '. Every land the party clears below gives XP.');
    nudge($('.slot[data-s="' + s.id + '"]', band)); return;
  }
  armed = s;
  document.documentElement.classList.add('aiming');
  tip('<img src="' + SPELL + s.id + '.png" alt=""><b>' + s.name + '</b>: ' + s.say + ' ' +
    (touch ? 'Tap a foe, or anything on the page.' : 'Click a foe, or anything on the page. <kbd>Esc</kbd> or right-click to stop.'), 8);
  renderBand();
}
function disarm(){
  armed = null; document.documentElement.classList.remove('aiming'); aim.classList.remove('on'); renderBand();
}
function nudge(el){ if (!el || reduce) return; el.animate([{transform:'translateX(0)'}, {transform:'translateX(-4px)'}, {transform:'translateX(4px)'}, {transform:'translateX(0)'}], {duration:240}); }
$$('.slot', band).forEach(function(b){ b.addEventListener('click', function(e){ e.stopPropagation(); arm(spellOf(b.dataset.s)); }); });
addEventListener('keydown', function(e){
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  var t = document.activeElement, typing = t && /INPUT|TEXTAREA|SELECT/.test(t.tagName);
  if (e.key === 'Escape' && armed){ disarm(); return; }
  if (typing || $('dialog[open]')) return;
  var i = '1234'.indexOf(e.key);
  if (i >= 0 && !e.repeat){ arm(SP[i]); }
});
document.addEventListener('contextmenu', function(e){ if (armed){ e.preventDefault(); disarm(); } });

var SKIP = '.band, .journal, .reward, dialog, .nav, input, select, textarea, label, .keyform-mount';
var TARGETS = '.enc-foe, h1, h2, h3, .logo, .pnl, .gcard, .scr, .stat, .land, .combo, .perk, .dl, .clip, .shot, .door, .gallery a, .fighter, .reel-list li, .spell-grid button, .gbtn, p, li, figure';
function targetOf(node){
  if (!node || !node.closest || node.closest(SKIP)) return null;
  var el = node.closest(TARGETS);
  if (!el || el === document.body || el.closest(SKIP)) return null;
  return el;
}
document.addEventListener('click', function(e){
  if (!armed || e.button !== 0) return;
  if (e.target.closest(SKIP)) return;
  e.preventDefault(); e.stopPropagation();
  cast(armed, e.clientX, e.clientY, targetOf(e.target));
}, true);
var aimT = null;
document.addEventListener('mousemove', function(e){
  if (!armed){ return; }
  var t = targetOf(e.target);
  if (t !== aimT){ aimT = t; placeAim(); }
}, {passive:true});
function placeAim(){
  if (!armed || !aimT){ aim.classList.remove('on'); return; }
  var r = aimT.classList.contains('enc-foe') ? A.bodyOf($('.spr', aimT)) : pageRect(aimT);
  var pad = 6;
  aim.style.left = (r.left - pad) + 'px'; aim.style.top = (r.top - pad) + 'px';
  aim.style.width = (r.w + pad * 2) + 'px'; aim.style.height = (r.h + pad * 2) + 'px';
  aim.classList.add('on');
}
function pageRect(el){ var r = el.getBoundingClientRect(); return {left:r.left + scrollX, top:r.top + scrollY, w:r.width, h:r.height, x:r.left + scrollX + r.width / 2, y:r.top + scrollY + r.height / 2}; }

function cast(s, cx, cy, el){
  if ((cd[s.id] || 0) > 0){ nudge($('.slot[data-s="' + s.id + '"]', band)); return; }
  if (mana < s.mana){ tip('Not enough Mana for <b>' + s.name + '</b>. It comes back on its own, quickly.', 3); nudge($('.bar.mp', band)); return; }
  mana -= s.mana; cd[s.id] = s.cd;
  if (galeB._spr) A.act(galeB._spr, 'cast', {fps:14});
  var foe = el && el.classList.contains('enc-foe') ? el._foe : null;
  if (foe){ foe.enc.playerCast(s, foe); renderBand(); return; }
  var px = cx + scrollX, py = cy + scrollY;
  var g = galeB.getBoundingClientRect(), from = {x:g.left + g.width * .7 + scrollX, y:g.top + g.height * .3 + scrollY};
  if (s.id === 'fireball') bolt(fx, from, {x:px, y:py}, 'fire', function(){ hitPage(s, el, px, py); });
  else if (s.id === 'deep-freeze') bolt(fx, from, {x:px, y:py}, 'frost', function(){ hitPage(s, el, px, py); });
  else hitPage(s, el, px, py);
  renderBand();
}

/* a bolt of Gale's own fire or frost flies from a to b, in layer's coordinates */
function bolt(layer, a, b, kind, done){
  if (reduce){ done(); return; }
  var f = A.FX[kind === 'fire' ? 'gale-fire' : 'gale-frost'], k = kind === 'fire' ? 2 : 1;
  var el = document.createElement('i');
  el.className = 'fxs boltfx ' + kind;
  var W = f.w * k, H = f.h * k, frame = 0;
  el.style.cssText = 'left:' + (a.x - W / 2) + 'px;top:' + (a.y - H / 2) + 'px;width:' + W + 'px;height:' + H + 'px;background-image:url("' +
    BASE + 'fx/gale-' + kind + '.png");background-size:' + (W * f.n) + 'px ' + H + 'px';
  layer.appendChild(el);
  var n = kind === 'fire' ? 4 : 3;                                // the travelling frames; the rest are the burst
  var iv = setInterval(function(){ frame = (frame + 1) % n; el.style.backgroundPosition = (-frame * W) + 'px 0'; }, 70);
  var dx = b.x - a.x, dy = b.y - a.y, ang = Math.atan2(dy, dx) * 180 / Math.PI;
  var dur = clamp(Math.hypot(dx, dy) * .55, 260, 620);
  anim(el, [
    {transform:'translate(0,0) rotate(' + ang + 'deg) scale(.7)'},
    {transform:'translate(' + dx * .5 + 'px,' + (dy * .5 - Math.min(90, Math.abs(dx) * .12)) + 'px) rotate(' + ang + 'deg) scale(1)'},
    {transform:'translate(' + dx + 'px,' + dy + 'px) rotate(' + ang + 'deg) scale(1)'}
  ], {duration:dur, easing:'cubic-bezier(.5,0,.75,.4)', fill:'forwards'}, function(){ clearInterval(iv); done(); });
}

function pop(layer, x, y, html, color, big, cls){
  var p = document.createElement('span');
  p.className = 'pop' + (big ? ' big' : '') + (cls ? ' ' + cls : '');
  p.style.cssText = 'left:' + x + 'px;top:' + y + 'px;--c:' + color + ';--dx:' + rnd(-16, 16) + 'px';
  p.innerHTML = html;
  layer.appendChild(p);
  setTimeout(function(){ p.remove(); }, 1150);
}

/* the page's own statuses: Burn and Freeze on whatever Gale hits */
var hot = new Map();
function st(el){
  var s = hot.get(el);
  if (!s){ s = {el:el, burn:0, burnT:0, tick:0, frozen:0, ov:null, badge:null, chill:null}; hot.set(el, s); }
  return s;
}
function shake(el, n){
  if (reduce || !el.animate) return;
  n = n || 5;
  el.animate([{transform:'translate(0,0)'}, {transform:'translate(-' + n + 'px,' + (n / 2) + 'px)'}, {transform:'translate(' + n + 'px,-' + (n / 2) + 'px)'},
    {transform:'translate(-' + (n / 2) + 'px,0)'}, {transform:'translate(0,0)'}], {duration:300, composite:'add'});
}
function hitPage(s, el, x, y){
  var r = el ? pageRect(el) : {x:x, y:y, top:y, w:0, h:0, left:x};
  var S = el ? st(el) : null;
  if (s.id === 'fireball'){
    A.fxAt(fx, 'fire-hit', x, y, 3, 22);
    pop(fx, x, y - 10, String(Math.round(rnd(18, 26))), 'var(--fire-2)');
    if (S){ S.burn = Math.min(10, S.burn + 2); S.burnT = 6; S.tick = 1; shake(el, 3); deco(S); pop(fx, r.left + 18, r.top - 6, '<img src="' + ICON + 'burn.png" alt="">BURN ' + S.burn, 'var(--fire)', false, 'tag'); }
    gain(5);
  } else if (s.id === 'deep-freeze'){
    A.fxAt(fx, 'gale-frost', x, y, 2, 20);
    if (S){ S.frozen = 3; deco(S); shake(el, 2); pop(fx, r.x, r.top - 4, '<img src="' + ICON + 'freeze.png" alt="">FROZEN', 'var(--frost)', false, 'tag'); }
    else pop(fx, x, y - 10, 'FROZEN', 'var(--frost)');
    gain(5);
  } else if (s.id === 'combust'){
    if (S && S.burn > 0){
      var n = S.burn, dmg = n * 18;
      var k = clamp(Math.round(Math.sqrt(r.w * r.h) / 70), 3, 7);
      A.fxAt(fx, 'fire-hit', r.x, r.y, k, 16);
      A.fxAt(fx, 'status-burn', r.x, r.y + 10, Math.max(2, k - 2), 14);
      setTimeout(function(){ A.fxAt(fx, 'fire-hit', r.x + rnd(-r.w / 4, r.w / 4), r.y + rnd(-10, 10), k - 1, 18); }, 120);
      pop(fx, r.x, r.top - 10, 'COMBUST! ' + dmg, 'var(--fire-2)', true);
      shake(el, 7); S.burn = 0; S.burnT = 0; deco(S);
      gain(8 * n, r.x - scrollX, r.top - scrollY);
    } else {
      A.fxAt(fx, 'fire-hit', x, y, 2, 22);
      pop(fx, x, y - 10, 'No Burn', '#c9bde0');
      tip('<b>Combust</b> detonates Burn. Set it burning with <b>Fireball</b> first.', 5);
    }
  } else if (s.id === 'shatter'){
    if (S && S.frozen > 0){
      var k2 = clamp(Math.round(Math.sqrt(r.w * r.h) / 60), 3, 7);
      A.fxAt(fx, 'shatter-hit', r.x, r.y, k2, 14);
      shards(r);
      pop(fx, r.x, r.top - 10, 'SHATTER! ' + Math.round(rnd(88, 104)), 'var(--frost)', true);
      shake(el, 7); S.frozen = 0; deco(S);
      mana = Math.min(MANA_MAX, mana + 15); pop(fx, r.x + 40, r.top + 20, '+15 <img src="' + ICON + 'mana.png" alt="">', 'var(--violet)', false, 'tag');
      gain(40, r.x - scrollX, r.top - scrollY);
    } else {
      A.fxAt(fx, 'shatter-hit', x, y, 2, 18);
      pop(fx, x, y - 10, '12', 'var(--frost)');
      tip('<b>Shatter</b> breaks a Freeze. <b>Deep Freeze</b> it first, then Shatter it for the big hit.', 5);
    }
  }
}
function shards(r){
  if (reduce) return;
  for (var i = 0; i < 12; i++){
    var c = document.createElement('i'); c.className = 'shard';
    c.style.left = (r.x + rnd(-r.w / 3, r.w / 3)) + 'px'; c.style.top = (r.y + rnd(-r.h / 4, r.h / 4)) + 'px';
    fx.appendChild(c);
    var a = rnd(-Math.PI, 0), d = rnd(40, 140);
    anim(c, [{transform:'translate(-50%,-50%) rotate(0)', opacity:1}, {transform:'translate(' + Math.cos(a) * d + 'px,' + (Math.sin(a) * d + 90) + 'px) rotate(' + rnd(-300, 300) + 'deg)', opacity:0}],
      {duration:rnd(600, 900), easing:'cubic-bezier(.3,.6,.6,1)', fill:'forwards'});
  }
}
/* the overlay and badge that show a page element's Burn and Freeze */
function deco(S){
  var on = S.burn > 0 || S.frozen > 0;
  if (!on){
    if (S.ov){ var o = S.ov; o.classList.add('out'); setTimeout(function(){ o.remove(); }, 500); S.ov = null; }
    if (S.chill){ S.chill.stop(); S.chill = null; }
    S.el.classList.remove('amg-frozen');
    hot.delete(S.el); return;
  }
  if (!S.ov){ S.ov = document.createElement('div'); S.ov.className = 'stov'; S.ov.innerHTML = '<span class="badge"></span>'; fx.appendChild(S.ov); }
  S.ov.classList.toggle('burn', S.burn > 0);
  S.ov.classList.toggle('ice', S.frozen > 0);
  S.el.classList.toggle('amg-frozen', S.frozen > 0);
  $('.badge', S.ov).innerHTML = (S.burn > 0 ? '<span><img src="' + ICON + 'burn.png" alt="">' + S.burn + '</span>' : '') +
    (S.frozen > 0 ? '<span><img src="' + ICON + 'freeze.png" alt=""></span>' : '');
  if (S.frozen > 0 && !S.chill && !reduce){ var r = pageRect(S.el); S.chill = A.fxAt(fx, 'status-chill', r.x, r.y, 2, 9, {loop:true, cls:'chill'}); }
  if (S.frozen <= 0 && S.chill){ S.chill.stop(); S.chill = null; }
  place(S);
}
function place(S){
  var r = pageRect(S.el);
  S.ov.style.left = r.left + 'px'; S.ov.style.top = r.top + 'px'; S.ov.style.width = r.w + 'px'; S.ov.style.height = r.h + 'px';
  if (S.chill){ S.chill.style.left = (r.x - 64) + 'px'; S.chill.style.top = (r.y - 64) + 'px'; }
}
function embers(S){
  if (reduce) return;
  var r = pageRect(S.el);
  for (var i = 0; i < Math.min(4, 1 + S.burn / 3); i++){
    var e = document.createElement('i'); e.className = 'ember';
    e.style.left = (r.left + rnd(8, r.w - 8)) + 'px'; e.style.top = (r.top + r.h - rnd(4, 18)) + 'px';
    fx.appendChild(e);
    anim(e, [{transform:'translate(0,0) scale(1)', opacity:1}, {transform:'translate(' + rnd(-14, 14) + 'px,-' + rnd(40, 90) + 'px) scale(.4)', opacity:0}],
      {duration:rnd(800, 1300), easing:'ease-out', fill:'forwards'});
  }
}
function pageTick(dt){
  hot.forEach(function(S){
    if (S.burn > 0){
      S.burnT -= dt; S.tick -= dt;
      if (S.tick <= 0){ S.tick = 1; var r = pageRect(S.el); pop(fx, r.left + rnd(20, Math.max(24, r.w - 20)), r.top + 6, String(S.burn * 2), 'var(--fire)', false, 'small'); embers(S); }
      if (S.burnT <= 0){ S.burn = 0; deco(S); return; }
    }
    if (S.frozen > 0){ S.frozen -= dt; if (S.frozen <= 0){ S.frozen = 0; deco(S); return; } }
    if (S.ov) place(S);
  });
}

/* ================================================================ the lands between the sections */
// Each land's two foes as the game fields them, with their names, heavy blows and XP (FirstSlice.cs).
var LANDS = {
  'meadow':{name:'The Meadow', fight:'The Meadow Road', sky:'linear-gradient(180deg,#77bfe8 0%,#bfe6c9 70%,#a8d58e 100%)', ground:'#4e7724', chip:'#6cb7e8',
    tip:'Fireball sets orcs burning. Combust detonates all of that Burn.', foes:[['orc', 'Orc', 75, null], ['werewolf', 'Werewolf', 105, 'POUNCING!']]},
  'thornwood':{name:'The Thornwood', fight:'The Warband', sky:'linear-gradient(180deg,#14281c,#2c4a2a 70%,#3b5a2e)', ground:'#2b2016', chip:'#2c4a2a',
    tip:'Orc Riders trample everyone and Werebears maul the weakest. Freeze whoever is about to strike.', foes:[['orc-rider', 'Orc Rider', 130, 'TRAMPLING!'], ['werebear', 'Werebear', 150, 'MAULING!']]},
  'bone-dunes':{name:'The Bone Dunes', fight:'Sand and Bone', sky:'linear-gradient(180deg,#f3c98d,#e0a868 70%,#c98c52)', ground:'#9a6436', chip:'#e0a868',
    tip:'Skeletons rise again unless fire or frost fells them. Bone Archers aim at the weakest.', foes:[['skeleton', 'Skeleton', 80, null], ['bone-archer', 'Bone Archer', 70, 'AIMING!']]},
  'frozen-pass':{name:'The Frozen Pass', fight:'The Frostbound', sky:'linear-gradient(180deg,#5a8ac8,#a8dcf2 70%,#d6f0fb)', ground:'#6f97b8', chip:'#a8dcf2',
    tip:'Lancers and Templars leave Frostbite on the party. Bring the Lancer down first.', foes:[['ice-lancer', 'Ice Lancer', 130, 'IMPALING!'], ['ice-templar', 'Ice Templar', 170, 'BASHING!']]},
  'the-deep':{name:'The Deep', fight:'Dark Wings', sky:'linear-gradient(180deg,#0b0819,#1d1638 70%,#2a1f4a)', ground:'#140e26', chip:'#231a44',
    tip:'Hellbats fly at the back line, and Gazers stare down the weakest.', foes:[['hellbat', 'Hellbat', 85, null], ['gazer', 'Gazer', 90, 'STARING!']]},
  'ashen-peaks':{name:'The Ashen Peaks', fight:'The Lava Fields', sky:'linear-gradient(180deg,#2a0c0a,#7a2412 70%,#a8401a)', ground:'#240c08', chip:'#8c2a14',
    tip:'Lava Slimes set everyone burning, and Hellhounds scorch the back line.', foes:[['lava-slime', 'Lava Slime', 185, 'ERUPTING!'], ['hellhound', 'Hellhound', 135, 'SCORCHING!']]},
  'hollow-city':{name:'The Hollow City', fight:'The Dark Gate', sky:'linear-gradient(180deg,#0c1626,#1f2c42 70%,#2c3c58)', ground:'#121824', chip:'#243248',
    tip:'Dark Knights strike the weakest, and Warlocks drain to heal.', foes:[['dark-knight', 'Dark Knight', 205, 'STRIKING!'], ['warlock', 'Warlock', 115, 'DRAINING!']]},
  'starfall':{name:'The Starfall', fight:'The Drift', sky:'linear-gradient(180deg,#140832,#3c1f72 70%,#5a2e92)', ground:'#1c1036', chip:'#5a2e92',
    tip:'Ghostfires burn the weakest with beams, and the Reaper\'s scythe sweeps through everyone. Freeze it first.', foes:[['ghostfire', 'Ghostfire', 105, 'BURNING!'], ['reaper', 'Reaper', 365, 'REAPING!']]}
};
var PARTY = [['gale', 'Gale'], ['priest', 'Priest'], ['slime', 'Slime'], ['knight', 'Knight']];
var encs = [];

function Enc(host){
  var land = host.dataset.land, L = LANDS[land];
  if (!L) return;
  this.host = host; this.land = land; this.L = L; this.idx = LAND_ORDER.indexOf(land);
  host.classList.add('enc');
  host.innerHTML =
    '<div class="wrap"><div class="enc-box">' +
      '<div class="enc-stage" style="--sky:' + L.sky + ';--ground:' + L.ground + '">' +
        '<div class="enc-units"></div><div class="enc-fx" aria-hidden="true"></div>' +
        '<div class="enc-win" aria-hidden="true">VICTORY</div>' +
      '</div>' +
      '<div class="enc-cap">' +
        '<span class="enc-n">' + String(this.idx + 1).padStart(2, '0') + '</span>' +
        '<div class="enc-t"><b>' + L.name + '</b><span>' + L.fight + ': ' + L.foes.map(function(f){ return f[1]; }).join(' and ') + '</span></div>' +
        '<p class="enc-tip"><img src="' + ICON + 'calm.png" alt="">' + L.tip + '</p>' +
        '<div class="enc-out"><span class="enc-xp"></span><button class="gbtn sm purple enc-again" type="button" hidden>Fight again</button></div>' +
      '</div>' +
    '</div></div>';
  this.stage = $('.enc-stage', host); this.units = $('.enc-units', host); this.layer = $('.enc-fx', host);
  this.win = $('.enc-win', host); this.again = $('.enc-again', host); this.xpEl = $('.enc-xp', host);
  var self = this;
  this.again.addEventListener('click', function(){
    if (reduce){ self.reset(); self.foes.forEach(function(F){ self.die(F); }); self.victory(); return; }
    self.reset(); self.start();
  });
  this.build();
  this.units.addEventListener('click', function(e){
    if (armed || !e.target.closest('.enc-foe')) return;
    tip('Pick one of Gale\'s spells in the band below, then ' + (touch ? 'tap' : 'click') + ' the foe. Only Gale deals damage.', 5);
    nudge($('.slots', band));
  });
  this.vis = false; this.state = 'wait';
  // With reduced motion nothing fights by itself: the button settles it at once.
  if (reduce){ this.again.hidden = false; this.again.textContent = run.won[land] ? 'Fight again' : 'Fight'; this.paintWon(); return; }
  if ('IntersectionObserver' in window){
    new IntersectionObserver(function(es){
      es.forEach(function(e){
        self.vis = e.isIntersecting;
        if (e.isIntersecting && e.intersectionRatio >= .5 && self.state === 'wait') self.start();
      });
    }, {threshold:[0, .5, .8]}).observe(this.stage);
  } else { this.vis = true; this.start(); }
  this.paintWon();
}
Enc.prototype.k = function(){ return innerWidth <= 640 ? 2 : 3; };
Enc.prototype.build = function(){
  var self = this, k = this.k();
  this.units.innerHTML = '';
  var X = innerWidth <= 640 ? [9, 21, 34, 48, 70, 89] : [10, 19, 29, 40, 67, 84];
  this.party = PARTY.map(function(p, i){ return self.unit(p[0], p[1], X[i], k, false); });
  this.foes = this.L.foes.map(function(f, i){ var u = self.unit(f[0], f[1], X[4 + i], k, true); u.xp = f[2]; u.call = f[3]; return u; });
  this.gale = this.party[0];
};
Enc.prototype.unit = function(u, name, xPct, k, foe){
  var m = META[u], el = document.createElement('div');
  el.className = 'enc-u' + (foe ? ' enc-foe' : ' enc-ally');
  var bx = (m.b[0] + m.b[2]) / 2, feet = m.h - m.b[3], bodyH = m.b[3] - m.b[1];
  el.style.cssText = 'left:' + xPct + '%;--bh:' + (bodyH * k) + 'px';
  el.innerHTML = '<i class="spr" data-u="' + u + '" data-k="' + k + '" style="margin-left:' + (-bx * k) + 'px;margin-bottom:' + (-feet * k) + 'px"></i>' +
    (foe ? '<div class="plate" style="bottom:' + (bodyH * k + 8) + 'px"><span class="nm">' + name + '</span><span class="hpb"><i class="tr"></i><i class="fl"></i></span><span class="sts"></span></div>' +
      '<div class="call" style="bottom:' + (bodyH * k + 44) + 'px"><b></b><span class="wb"><i></i></span></div>' : '');
  if (foe){ el.setAttribute('role', 'img'); el.setAttribute('aria-label', name); }
  this.units.appendChild(el);
  var s = A.spriteIn(el)[0];
  var U = {el:el, s:s, u:u, name:name, foe:foe, hp:100, burn:0, tick:1, frozen:0, wind:0, windT:0, next:rnd(.8, 1.6), dead:false, enc:this, chill:null};
  el._foe = U;
  return U;
};
Enc.prototype.reset = function(){
  this.state = 'wait'; this.t = 0;
  this.win.classList.remove('on'); this.again.hidden = !reduce;
  this.foes.concat(this.party).forEach(function(U){ if (U.chill){ U.chill.stop(); U.chill = null; } U.s.dispose(); });
  this.layer.innerHTML = '';
  this.build();
  this.paintWon();
};
Enc.prototype.paintWon = function(){
  var won = !!run.won[this.land];
  this.host.classList.toggle('won', won);
  this.xpEl.innerHTML = won ? '<img src="' + ICON + 'buff.png" alt="">Cleared' : '<img src="' + ICON + 'buff.png" alt="">' + nice(this.L.foes[0][2] + this.L.foes[1][2]) + ' XP to win';
};
Enc.prototype.start = function(){
  var self = this;
  this.state = 'walk'; this.t = 0; this.galeT = .5; this.allyT = 1.2;
  if (reduce){ this.state = 'fight'; this.party.forEach(function(U){ U.el.style.transform = ''; }); return; }
  this.party.forEach(function(U, i){
    U.s.play('walk', {fps:11});
    anim(U.el, [{transform:'translateX(-' + (22 + (3 - i) * 4) + 'vw)'}, {transform:'translateX(0)'}], {duration:1100 + i * 60, easing:'cubic-bezier(.25,.6,.35,1)'},
      function(){ U.s.play('idle'); }, true);
  });
};
Enc.prototype.alive = function(){ return this.foes.filter(function(f){ return !f.dead; }); };
Enc.prototype.tick = function(dt){
  if (this.state === 'wait' || this.state === 'done' || !this.vis) return;
  this.t += dt;
  if (this.state === 'walk'){ if (this.t > 1.1){ this.state = 'fight'; } else return; }
  var self = this;
  // the foes: Burn, Freeze, and the heavy blow's wind-up
  this.foes.forEach(function(F){
    if (F.dead) return;
    if (F.burn > 0){ F.tick -= dt; if (F.tick <= 0){ F.tick = 1; self.damage(F, F.burn * 2, 'burn'); } }
    if (F.frozen > 0){ F.frozen -= dt; if (F.frozen <= 0) self.thaw(F); return; }
    if (F.wind > 0){
      F.windT += dt;
      var p = F.windT / F.wind;
      $('.call .wb i', F.el).style.width = clamp(p * 100, 0, 100) + '%';
      F.s.at(Math.floor(clamp(p, 0, .999) * META[F.u].c));
      if (p >= 1) self.strike(F);
      return;
    }
    F.next -= dt;
    if (F.next <= 0){
      if (F.call) self.windUp(F);
      else { self.basic(F); F.next = rnd(1.6, 2.4); }
    }
  });
  // Gale, the only one who deals damage
  this.galeT -= dt;
  if (this.galeT <= 0 && this.alive().length){ this.galeT = .72; this.auto(); }
  // the companions do their part
  this.allyT -= dt;
  if (this.allyT <= 0){ this.allyT = rnd(1.5, 2.3); this.support(); }
  if (!this.alive().length && this.state === 'fight') this.victory();
};
Enc.prototype.auto = function(){
  var al = this.alive(), wind = al.filter(function(f){ return f.wind > 0 && !f.frozen; })[0];
  var frozen = al.filter(function(f){ return f.frozen > 0; })[0];
  var burning = al.filter(function(f){ return f.burn >= 4 && !f.frozen; }).sort(function(a, b){ return b.burn - a.burn; })[0];
  if (wind && wind.windT / wind.wind > .35) this.cast('deep-freeze', wind);
  else if (frozen && frozen.frozen < 2.2) this.cast('shatter', frozen);
  else if (burning) this.cast('combust', burning);
  else {
    var t = al.filter(function(f){ return !f.frozen; }).sort(function(a, b){ return a.hp - b.hp; })[0] || al[0];
    this.cast('fireball', t);
  }
};
Enc.prototype.playerCast = function(s, F){
  if (this.state !== 'fight' || F.dead){ this.cast(s.id, F, true); return; }
  this.galeT = Math.max(this.galeT, .7);                           // the visitor's cast is Gale's turn
  this.cast(s.id, F, true);
};
Enc.prototype.cast = function(id, F, byVisitor){
  var self = this, g = this.gale;
  A.act(g.s, 'cast', {fps:14});
  if (F.dead) return;
  var a = A.bodyOf(g.s.el, this.stage), b = A.bodyOf(F.s.el, this.stage);
  var from = {x:a.x + a.w * .45, y:a.top + a.h * .35};
  if (id === 'fireball') bolt(this.layer, from, {x:b.x, y:b.y}, 'fire', function(){
    if (F.dead) return;
    A.fxAt(self.layer, 'fire-hit', b.x, b.y, self.k(), 22);
    self.damage(F, Math.round(rnd(24, 30)), 'fire');
    F.burn = Math.min(10, F.burn + 2); F.tick = 1; self.sts(F);
  });
  else if (id === 'deep-freeze') bolt(this.layer, from, {x:b.x, y:b.y}, 'frost', function(){
    if (F.dead) return;
    A.fxAt(self.layer, 'gale-frost', b.x, b.y, self.k() > 2 ? 2 : 1, 22);
    var stopped = F.wind > 0;
    F.wind = 0; F.windT = 0; F.next = rnd(2.6, 3.4);
    $('.call', F.el).classList.remove('on');
    F.frozen = 3; F.s.paused = true; F.el.classList.add('frozen');
    if (!F.chill && !reduce) F.chill = A.fxAt(self.layer, 'status-chill', b.x, b.bottom + 6, self.k() > 2 ? 2 : 1, 9, {loop:true, bottom:true});
    pop(self.layer, b.x, b.top - 34, stopped ? 'STOPPED!' : 'FROZEN', 'var(--frost)', stopped);
    self.damage(F, 6, 'frost'); self.sts(F);
    if (stopped && byVisitor) tip('<b class="gold">Stopped!</b> In the game, Deep Freeze cancels a wind-up the same way. Now <b>Shatter</b> it.', 5);
  });
  else if (id === 'combust'){
    if (F.burn > 0){
      var n = F.burn;
      A.fxAt(this.layer, 'fire-hit', b.x, b.y, this.k() + 1, 16);
      A.fxAt(this.layer, 'status-burn', b.x, b.bottom, this.k() > 2 ? 2 : 1, 16, {bottom:true});
      pop(this.layer, b.x, b.top - 34, 'COMBUST!', 'var(--fire-2)', true);
      F.burn = 0; this.sts(F);
      this.damage(F, n * 16, 'fire', true);
    } else { pop(this.layer, b.x, b.top - 30, 'No Burn', '#c9bde0'); if (byVisitor) tip('<b>Combust</b> detonates Burn. <b>Fireball</b> it first.', 4); }
  } else if (id === 'shatter'){
    if (F.frozen > 0){
      A.fxAt(this.layer, 'shatter-hit', b.x, b.y, this.k() + 1, 14);
      pop(this.layer, b.x, b.top - 34, 'SHATTER!', 'var(--frost)', true);
      this.thaw(F);
      this.damage(F, Math.round(rnd(62, 72)), 'frost', true);
      mana = Math.min(MANA_MAX, mana + (byVisitor ? 15 : 0));
    } else {
      A.fxAt(this.layer, 'shatter-hit', b.x, b.y, 2, 18);
      this.damage(F, 10, 'frost');
      if (byVisitor) tip('<b>Shatter</b> breaks a Freeze. <b>Deep Freeze</b> it first.', 4);
    }
  }
};
Enc.prototype.damage = function(F, n, kind, big){
  if (F.dead) return;
  var b = A.bodyOf(F.s.el, this.stage);
  F.hp = Math.max(0, F.hp - n);
  $('.hpb .fl', F.el).style.width = F.hp + '%';
  var tr = $('.hpb .tr', F.el); setTimeout(function(){ tr.style.width = F.hp + '%'; }, 380);
  var col = kind === 'frost' ? 'var(--frost)' : kind === 'burn' ? 'var(--fire)' : 'var(--fire-2)';
  pop(this.layer, b.x + rnd(-8, 8), b.top - (big ? 6 : 2), String(n), col, big, kind === 'burn' ? 'small' : '');
  if (F.hp <= 0){ this.die(F); return; }
  if (!F.frozen && F.wind === 0 && kind !== 'burn') A.act(F.s, 'hurt', {fps:12});
  F.el.classList.remove('hit'); void F.el.offsetWidth; F.el.classList.add('hit');
};
Enc.prototype.sts = function(F){
  $('.sts', F.el).innerHTML = (F.burn ? '<span><img src="' + ICON + 'burn.png" alt="">' + F.burn + '</span>' : '') + (F.frozen > 0 ? '<span><img src="' + ICON + 'freeze.png" alt=""></span>' : '');
};
Enc.prototype.thaw = function(F){
  F.frozen = 0; F.s.paused = false; F.el.classList.remove('frozen');
  if (F.chill){ F.chill.stop(); F.chill = null; }
  if (!F.dead) F.s.play('idle');
  this.sts(F);
};
Enc.prototype.windUp = function(F){
  F.wind = 1.7; F.windT = 0;
  F.s.play('heavy', {fps:1, loop:false}); F.s.paused = false; F.s.at(0); F.s.hold = 0;
  var c = $('.call', F.el); $('b', c).textContent = F.call; $('.wb i', c).style.width = '0%'; c.classList.add('on');
};
Enc.prototype.strike = function(F){
  var self = this;
  F.wind = 0; F.windT = 0; F.next = rnd(3, 4.2); F.s.hold = null;
  $('.call', F.el).classList.remove('on');
  F.s.play('heavy', {fps:16, loop:false, from:META[F.u].c, done:function(){ if (!F.dead && !F.frozen) F.s.play('idle'); }});
  this.stage.classList.remove('shake'); void this.stage.offsetWidth; this.stage.classList.add('shake');
  // the Knight steps in front of it, as Intercept does, or it lands on the back line
  var knight = this.party[3], who = Math.random() < .5 ? knight : this.party[Math.random() < .5 ? 0 : 1];
  var b = A.bodyOf(who.s.el, this.stage);
  if (who === knight){ A.act(knight.s, 'block', {fps:10}); A.fxAt(this.layer, 'status-shield', b.x, b.bottom, this.k() > 2 ? 2 : 1, 12, {bottom:true}); pop(this.layer, b.x, b.top - 8, 'BLOCKED', 'var(--shield)'); }
  else { A.act(who.s, 'hurt', {fps:12}); pop(this.layer, b.x, b.top - 8, '-' + Math.round(rnd(24, 34)), 'var(--warn)', true); setTimeout(function(){ self.heal(who); }, 700); }
};
Enc.prototype.basic = function(F){
  if (F.frozen) return;
  F.s.play('heavy', {fps:14, loop:false, done:function(){ if (!F.dead && !F.frozen) F.s.play('idle'); }});
  var self = this, knight = this.party[3];
  setTimeout(function(){
    if (F.dead) return;
    var b = A.bodyOf(knight.s.el, self.stage);
    A.act(knight.s, 'hurt', {fps:12});
    pop(self.layer, b.x, b.top - 6, '-' + Math.round(rnd(8, 12)), 'var(--warn)');
  }, 420);
};
Enc.prototype.heal = function(who){
  var p = this.party[1], b = A.bodyOf(who.s.el, this.stage);
  A.act(p.s, 'heal', {fps:10});
  A.fxAt(this.layer, 'status-heal', b.x, b.bottom, this.k() > 2 ? 2 : 1, 12, {bottom:true});
  pop(this.layer, b.x, b.top - 8, '+' + Math.round(rnd(18, 26)), 'var(--heal)');
};
Enc.prototype.support = function(){
  var r = Math.random(), g = this.gale, gb = A.bodyOf(g.s.el, this.stage);
  if (r < .45){
    A.act(this.party[2].s, 'attack', {fps:12});
    A.fxAt(this.layer, 'status-quick', gb.x, gb.bottom, this.k() > 2 ? 2 : 1, 16, {bottom:true});
    pop(this.layer, gb.x, gb.top - 8, 'QUICK!', 'var(--c-slime)');
    this.galeT = Math.max(.2, this.galeT - .4);
  } else if (r < .75){
    var kb = A.bodyOf(this.party[3].s.el, this.stage);
    A.act(this.party[3].s, 'block', {fps:9});
    A.fxAt(this.layer, 'status-shield', kb.x, kb.bottom, this.k() > 2 ? 2 : 1, 10, {bottom:true});
    pop(this.layer, kb.x, kb.top - 8, '+' + Math.round(rnd(8, 14)) + ' <small>SHIELD</small>', 'var(--shield)');
  } else this.heal(this.party[Math.floor(rnd(0, 4))]);
};
Enc.prototype.die = function(F){
  var self = this;
  F.dead = true; F.burn = 0; F.wind = 0;
  if (F.chill){ F.chill.stop(); F.chill = null; }
  F.s.paused = false; F.s.hold = null; F.el.classList.remove('frozen');
  $('.call', F.el).classList.remove('on');
  F.s.play('death', {loop:false, fps:9});
  F.el.classList.add('dead');
  this.sts(F);
};
Enc.prototype.victory = function(){
  var self = this;
  this.state = 'done';
  this.win.classList.add('on');
  this.party.forEach(function(U, i){ setTimeout(function(){ A.act(U.s, ['cast', 'heal', 'attack', 'block'][i], {fps:11}); }, i * 140); });
  var first = !run.won[this.land];
  if (first){
    run.won[this.land] = true; save();
    this.foes.forEach(function(F, i){
      setTimeout(function(){
        var r = A.bodyOf(F.s.el);
        gain(F.xp, r.x - scrollX, r.top - scrollY);
      }, 500 + i * 260);
    });
    if (!run.taught){
      run.taught = true; save();
      setTimeout(function(){ tip('The party won <b>' + nice(self.L.foes[0][2] + self.L.foes[1][2]) + ' XP</b>. ' + (touch ? 'Tap' : 'Click') + ' <img src="' + SPELL + 'fireball.png" alt=""><b>Fireball</b> below to cast it yourself, on the next foes or on the page.', 9); }, 1900);
    }
  }
  setTimeout(function(){ self.again.hidden = false; self.again.textContent = 'Fight again'; self.paintWon(); }, reduce ? 0 : 1400);
};

$$('[data-land]').forEach(function(h){ var e = new Enc(h); if (e.L) encs.push(e); });
var resizeT = 0, lastK = innerWidth <= 640;
addEventListener('resize', function(){
  clearTimeout(resizeT);
  resizeT = setTimeout(function(){
    var k = innerWidth <= 640;
    if (k === lastK) return; lastK = k;
    encs.forEach(function(e){ var was = e.state; e.reset(); if (was !== 'wait') e.start(); });
  }, 250);
});

/* ================================================================ one clock for all of it */
var last = performance.now();
(function loop(now){
  var dt = Math.min(.1, (now - last) / 1000); last = now;
  if (!document.hidden){
    mana = Math.min(MANA_MAX, mana + REGEN * dt);
    for (var id in cd) if (cd[id] > 0) cd[id] = Math.max(0, cd[id] - dt);
    if (shownXp < run.xp) shownXp = Math.min(run.xp, shownXp + Math.max(4, (run.xp - shownXp) * 6 * dt));
    else if (shownXp > run.xp) shownXp = run.xp;
    for (var i = 0; i < encs.length; i++) encs[i].tick(dt);
    pageTick(dt);
    if (armed && aimT) placeAim();
    renderBand();
  }
  requestAnimationFrame(loop);
})(last);

renderBand();
window.AMGLive = {gain:gain, tip:tip, levelOf:function(){ return levelOf(run.xp); }, encs:encs, arm:function(i){ arm(SP[i]); }, disarm:disarm};
})();
