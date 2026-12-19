/* Luck of the Drop: the page's life, loaded after site.js and cast.js.
   1. The machine, to play: the game's own cabinet, pegs, pockets and physics numbers (PlinkoSim). Aim, drop, kick, then
      take the hero or double it. Until somebody touches it, it drops a ball now and then by itself.
   2. The field beside it, where the heroes you take line up, and two of the same kind become one better hero.
   3. The heroes on the brass shelf over the footer, and the sparks over the first screen. */
(function(){
'use strict';
var BASE = (document.currentScript && document.currentScript.src || '').replace(/lotd\.js.*$/, '');
var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches, touch = matchMedia('(pointer:coarse)').matches;
var CAST = window.LOTD_CAST || [], INK = '#140F1C';
var RARE = ['#D1D6E6', '#73BDFF', '#CC8CFF', '#FFCC4D'], RNAME = ['Common', 'Rare', 'Epic', 'Legendary'];
function $(s, r){ return (r || document).querySelector(s); }
function rnd(a, b){ return a + Math.random() * (b - a); }
function pick(l){ return l[Math.floor(Math.random() * l.length)]; }
function img(p){ var i = new Image(); i.src = BASE + p; return i; }
function ready(i){ return i.complete && i.naturalWidth > 0; }
function seen(el, on){   // only what is on screen moves
  if (!('IntersectionObserver' in window)){ on(true); return; }
  new IntersectionObserver(function(es){ on(es[es.length - 1].isIntersecting); }, {rootMargin:'80px'}).observe(el);
}

/* ---------------- the heroes ---------------- */
CAST.forEach(function(c){
  c.img = img('cast/' + c.k + '.png');
  c.sum = function(l){ return l.reduce(function(a, b){ return a + b; }, 0); };
  c.len = {idle:c.sum(c.idle), walk:c.sum(c.walk)};
  c.at = function(clip, ms){
    var l = c[clip], t = ms % c.len[clip], i = 0;
    while (t >= l[i]){ t -= l[i]; i++; }
    return i + (clip === 'walk' ? c.idle.length : 0);
  };
  c.draw = function(g, clip, ms, x, y){ if (ready(c.img)) g.drawImage(c.img, c.at(clip, ms) * c.w, 0, c.w, c.h, Math.round(x) - c.px, Math.round(y) - c.py, c.w, c.h); };
});
/* a hero in a little window: the head and shoulders, cut at its edge */
function portrait(g, c, ms, x, y, w, h){
  g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
  var mid = (c.box[0] + c.box[2]) / 2, cx = c.tall > h ? c.face + 2 : Math.abs(mid) > 6 ? c.face : mid;
  c.draw(g, 'idle', ms, x + w / 2 - cx, c.tall + 1 > h ? y + c.tall + 1 : y + h);
  g.restore();
}
/* words in the game's small letters, outline and all; z = 2 writes them twice as large */
var ABC = window.LOTD_LETTERS || {chars:'', w:[], cell:[7, 11], base:8, cols:1}, SHEET = img('ui/letters.png'), inks = {};
function ink(color){
  if (inks[color] || !ready(SHEET)) return inks[color];
  var c = document.createElement('canvas'), q; c.width = SHEET.width; c.height = SHEET.height; q = c.getContext('2d'); q.drawImage(SHEET, 0, 0);
  q.globalCompositeOperation = 'multiply'; q.fillStyle = color; q.fillRect(0, 0, c.width, c.height); q.globalCompositeOperation = 'destination-in'; q.drawImage(SHEET, 0, 0);
  return (inks[color] = c);
}
function words(g, s, x, y, color, mid, z){
  var t = ink(color), w = 0, i, n, cw = ABC.cell[0], ch = ABC.cell[1]; z = z || 1; if (!t) return;
  for (i = 0; i < s.length; i++) w += (ABC.w[ABC.chars.indexOf(s[i])] || 0) + 1;
  x = Math.round(mid ? x - w * z / 2 : x); y = Math.round(y);
  g.imageSmoothingEnabled = false;
  for (i = 0; i < s.length; i++){ n = ABC.chars.indexOf(s[i]); if (n < 0) continue; g.drawImage(t, n % ABC.cols * cw, Math.floor(n / ABC.cols) * ch, cw, ch, x - z, y - ABC.base * z, cw * z, ch * z); x += (ABC.w[n] + 1) * z; }
}

/* ---------------- the machine ---------------- */
(function(){
  var box = $('#mach'); if (!box || !CAST.length) return;
  var cv = $('canvas', box), g = cv.getContext('2d'), offer = $('.offer', box), face = $('.who canvas', offer), fg = face.getContext('2d'), hint = $('#hint');
  if (hint && touch) hint.textContent = 'Tap to drop a ball. Tap again to kick it.';
  var A = {};
  ['machine_brass', 'peg_brass', 'dropper_brass', 'divider_brass', 'wallbump_brass', 'win_0', 'win_1', 'win_3', 'mouth', 'ball_0', 'ball_1', 'ball_2', 'ball_3', 'star', 'sign_skull', 'sign_crown', 'sign_boots',
    'fxh_firework_yellow', 'fxh_firework_red', 'fxh_firework_blue'].forEach(function(n){ A[n] = img('machine/' + n + '.png'); });
  function pic(n, x, y){ if (ready(A[n])) g.drawImage(A[n], Math.round(x), Math.round(y)); }
  function cell(n, i, w, h, x, y){ if (ready(A[n])) g.drawImage(A[n], i * w, 0, w, h, Math.round(x), Math.round(y), w, h); }

  // the game's own numbers
  var BX = 6, BY = 28, WELL = 217, W = 148, H = 186, COLS = 8, PEGTOP = 26, GAP = 18.2, CUP = 170, BALL = 4, STEP = 1 / 240, GRAV = 490, BOUNCE = .32, WALLB = .5, MINB = 26, JIT = 24, MAXV = 250, KICKUP = 132, KICKTOP = 12;
  var CW = W / COLS, pegs = [], pockets = [], ball = null, aim = W / 2, want = W / 2, kicks = 0, state = 'aim', held = null, sparks = [], fx = [], shake = 0, shout = null, now = 0, auto = !reduce, wait = 1.2, bob = 0;

  (function(){
    for (var r = 0; r < 8; r++){
      var y = PEGTOP + r * GAP, odd = r % 2, k;
      for (k = 1; k < COLS - odd; k++) pegs.push({x:(k + odd * .5) * CW, y:y, r:2, row:r, hit:0});
      if (odd){ pegs.push({x:0, y:y, r:5, wall:-1, hit:0}); pegs.push({x:W, y:y, r:5, wall:1, hit:0}); }
    }
  })();
  function stars(){
    pegs.forEach(function(p){ p.star = p.lit = false; });
    [[1, 3], [4, 6]].forEach(function(z){ var p = pick(pegs.filter(function(q){ return !q.wall && q.row >= z[0] && q.row <= z[1]; })); p.star = p.lit = true; });
  }
  function shuffle(l){ for (var i = l.length - 1; i > 0; i--){ var j = Math.floor(Math.random() * (i + 1)), t = l[i]; l[i] = l[j]; l[j] = t; } return l; }
  function deal(){
    var l = shuffle(CAST.slice()).slice(0, 6).map(function(c){ return {hero:c}; }).concat([{bad:true}, {bad:true}]);
    pockets = shuffle(l); pockets.forEach(function(p, i){ p.turn = -i * .05; p.glow = 0; }); stars();
  }
  function odds(tier){ return tier === 0 ? 4 : 3; }   // crowns among the eight pockets: the game's own odds without a skill
  function stakes(){
    var l = [], i, n = odds(held.tier); for (i = 0; i < 8; i++) l.push(i < n ? {crown:true} : {bad:true});
    pockets = shuffle(l); pockets.forEach(function(p, i){ p.turn = -i * .05; p.glow = 0; }); pegs.forEach(function(p){ p.star = p.lit = false; });
  }
  function clamp(x){ return Math.max(8, Math.min(W - 8, x)); }
  function burst(x, y, c, n, v){ for (var i = 0; i < n; i++){ var a = rnd(0, 6.28), s = rnd(.3, 1) * v; sparks.push({x:x, y:y, vx:Math.cos(a) * s, vy:Math.sin(a) * s - 20, t:rnd(.25, .6), c:c}); } }
  function play(n, x, y){ fx.push({n:n, x:x, y:y, t:0}); }

  function drop(x){
    if (state !== 'aim' && state !== 'stake') return;
    want = aim = clamp(x);
    ball = {x:aim + rnd(-1.2, 1.2), y:4, vx:rnd(-4, 4), vy:30, age:0, tier:state === 'stake' ? held.tier : 0, stake:state === 'stake', loft:0, spin:0, last:null, trail:[]};
    kicks = 2; state = 'fall';
  }
  function kick(x){
    var b = ball; if (!b || kicks < 1 || b.y > CUP + 2 || b.loft > 0) return;
    var up = Math.max(26, Math.min(b.y - KICKTOP, KICKUP)), secs = Math.sqrt(2 * up / GRAV);
    b.vy = -GRAV * secs; b.vx = Math.max(-260, Math.min(260, (clamp(x) - b.x) / secs)); b.loft = b.full = secs; b.last = null; b.age = Math.min(b.age, 1); kicks--;
    want = clamp(x); burst(b.x, b.y, '#FFF6D6', 9, 70); shake = .12;
  }
  function round(b, cx, cy, r, p){
    var dx = b.x - cx, dy = b.y - cy, rr = r + BALL, d2 = dx * dx + dy * dy; if (d2 >= rr * rr) return;
    var d = Math.sqrt(d2) || .001, nx = dx / d, ny = dy / d, vn; b.x = cx + nx * rr; b.y = cy + ny * rr;
    vn = b.vx * nx + b.vy * ny;
    if (p && p.lit){ p.lit = false; p.hit = 1; b.tier = Math.min(3, b.tier + 1); play('fxh_firework_yellow', p.x, p.y); burst(p.x, p.y, RARE[b.tier], 12, 90); if (p.star) b.name = {t:0, s:RNAME[b.tier]}; }
    if (vn < 0){
      var out = Math.max(-vn * BOUNCE, MINB), side = rnd(-JIT, JIT);
      b.vx += (out - vn) * nx - ny * side; b.vy += (out - vn) * ny + nx * side;
      if (p){ p.hit = 1; if (p.wall) b.vx = -p.wall * Math.max(Math.abs(b.vx), rnd(30, 70)); }
    }
  }
  function tick(){
    var b = ball, i, p; if (!b) return;
    b.age += STEP; b.vy += GRAV * STEP;
    var v = Math.sqrt(b.vx * b.vx + b.vy * b.vy); if (v > MAXV && b.loft <= 0){ b.vx *= MAXV / v; b.vy *= MAXV / v; }
    b.x += b.vx * STEP; b.y += b.vy * STEP; b.spin += b.vx * STEP * .12;
    if (b.x < BALL){ b.x = BALL; b.vx = Math.max(Math.abs(b.vx) * WALLB, 18); }
    if (b.x > W - BALL){ b.x = W - BALL; b.vx = -Math.max(Math.abs(b.vx) * WALLB, 18); }
    if (b.loft > 0){ b.loft -= STEP; return; }
    if (b.age < 8){
      if (b.y < CUP + 4) for (i = 0; i < pegs.length; i++) round(b, pegs[i].x, pegs[i].y, pegs[i].r, pegs[i]);
      for (i = 1; i < COLS; i++){
        if (b.y < CUP) round(b, i * CW, CUP, 1.5, null);
        else { var d = b.x - i * CW; if (Math.abs(d) < BALL + 1){ b.x = i * CW + (d < 0 ? -1 : 1) * (BALL + 1); b.vx *= -.3; } }
      }
    }
    if (b.y > H){ land(Math.max(0, Math.min(COLS - 1, Math.floor(b.x / CW)))); }
  }
  function land(i){
    var p = pockets[i], b = ball, x = (i + .5) * CW, y = H + 14; ball = null; p.glow = 1;
    if (b.stake){
      if (p.crown){ held.tier++; play('fxh_firework_yellow', x, y); burst(x, y, RARE[held.tier], 18, 110); shout = {s:RNAME[held.tier] + '!', c:RARE[held.tier], t:0}; state = 'pause'; after(1.1, function(){ deal(); ask(); }); }
      else { play('fxh_firework_red', x, y); burst(x, y, '#FF736B', 14, 80); shake = .25; shout = {s:'Gone!', c:'#FF736B', t:0}; state = 'pause'; after(1.2, function(){ held = null; next(); }); }
      return;
    }
    if (p.bad){ burst(x, y, '#FF736B', 12, 70); shake = .2; state = 'pause'; after(.7, next); return; }
    held = {c:p.hero, tier:b.tier}; burst(x, y, RARE[b.tier], 12, 80); play('fxh_firework_blue', x, y); state = 'pause';
    if (auto) after(.5, function(){ Field.add(held.c, held.tier); held = null; next(); });
    else after(.45, ask);
  }
  var jobs = [];
  function after(s, f){ jobs.push({t:s, f:f}); }
  function next(){ deal(); state = 'aim'; wait = auto ? rnd(1.6, 2.6) : 0; }
  function ask(){
    state = 'offer'; var t = held.tier, can = t < 2;   // doubling ends at Epic
    $('.nm', offer).textContent = held.c.n; $('.ra', offer).textContent = RNAME[t]; $('.ra', offer).style.color = RARE[t];
    $('.nx', offer).textContent = can ? '> ' + RNAME[t + 1] : ''; $('.nx', offer).style.color = can ? RARE[t + 1] : ''; face.style.borderColor = RARE[t];
    var s = ''; for (var i = 0; i < 8; i++) s += '<img src="' + BASE + 'machine/' + (i < odds(t) ? 'sign_crown' : 'sign_skull') + '.png" alt="">';
    $('.signs', offer).innerHTML = can ? s : ''; $('.dbl', offer).hidden = !can; $('.dbl', offer).style.display = can ? '' : 'none';
    offer.hidden = false; offer.style.animation = 'none'; void offer.offsetWidth; offer.style.animation = '';
  }
  function close(){ offer.hidden = true; if (offer.contains(document.activeElement)) box.focus({preventScroll:true}); }
  $('.take', offer).addEventListener('click', function(e){ e.stopPropagation(); if (state !== 'offer') return; close(); Field.add(held.c, held.tier); held = null; next(); });
  $('.dbl', offer).addEventListener('click', function(e){ e.stopPropagation(); if (state !== 'offer') return; close(); stakes(); state = 'stake'; });
  offer.addEventListener('click', function(e){ e.stopPropagation(); });

  function mine(){ if (auto){ auto = false; wait = 0; if (hint) hint.style.opacity = 1; } }
  function spot(e){ var r = cv.getBoundingClientRect(); return clamp((e.clientX - r.left) / r.width * 161 - BX); }
  function act(x){ mine(); if (state === 'fall') kick(x); else drop(x); }
  box.addEventListener('pointermove', function(e){ if (e.pointerType !== 'touch' && state !== 'offer') want = spot(e); });
  box.addEventListener('click', function(e){ if (e.detail === 0 && e.clientX === 0) act(want); else act(spot(e)); });
  box.addEventListener('keydown', function(e){
    if (e.target !== box) return;
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight'){ e.preventDefault(); want = clamp(want + (e.key === 'ArrowLeft' ? -6 : 6)); }
    else if (e.key === ' ' || e.key === 'Enter'){ e.preventDefault(); if (!e.repeat) act(want); }
  });

  function paint(dt){
    var i, p, x, sx = shake > 0 ? Math.round(rnd(-1.4, 1.4)) : 0;
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, 161, 270); pic('machine_brass', 0, 0); g.translate(sx, 0);
    g.save(); g.translate(BX, BY);
    for (i = 0; i < COLS; i++){
      p = pockets[i]; var x0 = Math.round(i * CW), w = Math.round((i + 1) * CW) - x0, k = p.hero ? 0 : p.bad ? 1 : 3;
      if (ready(A.mouth)) g.drawImage(A.mouth, k * 4, 0, 4, 16, x0, H - 16, w, 16);
      if (i) pic('divider_brass', x0 - 2, H - 18);
      var wy = WELL - BY, ww = w - 1, open = Math.max(0, Math.min(1, p.turn / .16)); p.turn += dt;
      if (ready(A['win_' + k])){   // the window, its corners kept
        var a = A['win_' + k]; g.drawImage(a, 0, 0, 4, 26, x0, wy, 4, 26); g.drawImage(a, 4, 0, 4, 26, x0 + 4, wy, ww - 8, 26); g.drawImage(a, 8, 0, 4, 26, x0 + ww - 4, wy, 4, 26);
      }
      if (open >= 1){
        var jump = p.glow > 0 ? -Math.round(Math.sin(Math.min(1, (1 - p.glow) * 1.6) * 3.14) * 3) : 0;
        if (p.hero) portrait(g, p.hero, now * 1000 + i * 170, x0 + 1, wy + 1 + jump, ww - 2, 24);
        else { var s = A[p.bad ? 'sign_skull' : 'sign_crown']; if (ready(s)) g.drawImage(s, Math.round(x0 + ww / 2 - s.width / 2), Math.round(wy + 13 - s.height / 2) + jump); }
      } else { g.fillStyle = INK; g.fillRect(x0 + 1, wy + 1, ww - 2, 24); }
      if (p.glow > 0){ g.globalAlpha = p.glow * .6; g.fillStyle = p.bad ? '#FF736B' : '#FFF6D6'; g.fillRect(x0 + 1, wy + 1, ww - 2, 24); g.globalAlpha = 1; p.glow = Math.max(0, p.glow - dt * 1.8); }
    }
    for (i = 0; i < pegs.length; i++){
      p = pegs[i];
      if (p.wall){ g.save(); if (p.wall > 0){ g.translate(W, 0); g.scale(-1, 1); } pic('wallbump_brass', 0, p.y - 6); g.restore(); }
      else if (p.star) cell('star', p.lit ? Math.floor(now * 8 + p.x) % 4 : 4, 15, 15, p.x - 7, p.y - 7);
      else cell('peg_brass', p.hit > .35 ? 1 : 0, 9, 9, p.x - 4, p.y - 4);
      p.hit = Math.max(0, p.hit - dt * 5);
    }
    var b = ball;
    if (b){
      b.trail.push([b.x, b.y]); if (b.trail.length > 7) b.trail.shift();
      for (i = 0; i < b.trail.length - 1; i++){ g.globalAlpha = i / 14; g.fillStyle = RARE[b.tier]; g.fillRect(Math.round(b.trail[i][0]) - 2, Math.round(b.trail[i][1]) - 2, 4, 4); } g.globalAlpha = 1;
      var lift = b.loft > 0 ? Math.sin((1 - b.loft / b.full) * 3.14) * 5 : 0;
      if (b.y < H + 2) cell('ball_' + b.tier, ((Math.floor(b.spin) % 4) + 4) % 4, 11, 11, b.x - 5, b.y - 5 - lift);
      if (b.name){ b.name.t += dt; if (b.name.t < .9) words(g, b.name.s, Math.max(16, Math.min(W - 16, b.x)), b.y - 12, RARE[b.tier], true); }
    }
    for (i = sparks.length - 1; i >= 0; i--){
      p = sparks[i]; p.t -= dt; if (p.t <= 0){ sparks.splice(i, 1); continue; }
      p.vy += 260 * dt; p.x += p.vx * dt; p.y += p.vy * dt; g.fillStyle = p.c; g.fillRect(Math.round(p.x), Math.round(p.y), p.t > .25 ? 2 : 1, p.t > .25 ? 2 : 1);
    }
    for (i = fx.length - 1; i >= 0; i--){ p = fx[i]; p.t += dt; var f = Math.floor(p.t * 26), n = ready(A[p.n]) ? A[p.n].width / 24 : 1; if (f >= n){ fx.splice(i, 1); continue; } cell(p.n, f, 24, 24, p.x - 12, p.y - 12); }
    g.restore();

    // the claw, with the next ball in it
    x = BX + aim; pic('dropper_brass', x - 10, 10 + (state === 'fall' ? 0 : 0));
    if (state === 'aim' || state === 'stake') cell('ball_' + (state === 'stake' ? held.tier : 0), 0, 11, 11, x - 5, 17 + (Math.sin(bob * 4) > .6 ? 1 : 0));
    // the kicks left
    if (ready(A.sign_boots)){ g.globalAlpha = state === 'fall' && !kicks ? .4 : 1; pic('sign_boots', 121, 250); words(g, 'x' + (state === 'fall' ? kicks : 2), 137, 260, '#F8EDD6'); g.globalAlpha = 1; }
    words(g, state === 'stake' ? 'Aim for a crown' : 'Team ' + Field.count() + '/12', 12, 260, '#F8EDD6');
    if (shout){ shout.t += dt; if (shout.t > 1.1) shout = null; else { var z = Math.min(1, shout.t * 8); words(g, shout.s, 80, 110 - Math.round((1 - z) * 10), shout.c, true, 2); } }
    if (!offer.hidden && held){ fg.clearRect(0, 0, 34, 34); portrait(fg, held.c, now * 1000, 0, 0, 34, 34); }
    shake = Math.max(0, shake - dt);
  }

  var on = false, last = 0, carry = 0;
  function loop(t){
    if (!on) return;
    var dt = Math.min(.05, (t - last) / 1000 || 0); last = t; now += dt; bob += dt;
    aim += (want - aim) * Math.min(1, dt * 16);
    for (var i = jobs.length - 1; i >= 0; i--){ jobs[i].t -= dt; if (jobs[i].t <= 0){ var f = jobs.splice(i, 1)[0].f; f(); } }
    if (auto && state === 'aim'){ wait -= dt; if (wait < .9 && wait + dt >= .9) want = clamp(rnd(14, W - 14)); if (wait <= 0) drop(want); }
    if (ball){ carry += dt; while (carry >= STEP){ carry -= STEP; tick(); } }
    paint(dt); Field.paint(dt); requestAnimationFrame(loop);
  }

  /* ---------------- the field: whoever climbed out ---------------- */
  var Field = (function(){
    var host = $('#field'), c = $('canvas', host), q = c.getContext('2d'), sky = img('machine/meadow.png'), team = [], FW = 0, t = 0;
    function k(){ return parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--k')) || 2; }
    function size(){ var z = k(), w = Math.ceil(host.clientWidth / z); if (w !== FW || c.height !== 180){ FW = c.width = w; c.height = 180; c.style.width = w * z + 'px'; c.style.height = 180 * z + 'px'; } }
    function slot(i){ var lane = [1, 2, 0, 3][i % 4], col = Math.floor(i / 4), gap = Math.min(88, (FW - 40) / 3); return {x:Math.round(FW / 2 + (1 - col) * gap - 4 + (lane % 2 ? 6 : -6)), y:82 + lane * 29}; }
    addEventListener('resize', size); size();
    function tile(x, y, col, a){ q.globalAlpha = a; q.strokeStyle = col; q.lineWidth = 1; q.beginPath(); q.rect(x - 17.5, y - 8.5, 35, 12); q.stroke(); q.globalAlpha = 1; }
    function add(hero, tier, quiet){
      var same = team.filter(function(m){ return m.c === hero && m.tier === tier && tier < 3; })[0];
      if (same){ same.tier++; same.name = 0; same.pop = 1; return; }
      var m = {c:hero, tier:tier, x:-24, name:quiet ? 9 : -1, pop:0, t:rnd(0, 900)};
      if (team.length < 12){ m.i = team.length; team.push(m); } else { var o = team.reduce(function(a, b){ return b.tier < a.tier ? b : a; }); m.i = o.i; team[team.indexOf(o)] = m; }
      m.y = slot(m.i).y; if (reduce){ m.x = slot(m.i).x; }
      if (quiet) m.x = slot(m.i).x;
    }
    function paint(dt){
      t += dt; size(); var i, m, s; q.setTransform(1, 0, 0, 1, 0, 0); q.fillStyle = '#2F6B27'; q.fillRect(0, 0, FW, 180);
      if (ready(sky)) for (i = 0; i < FW; i += 192) q.drawImage(sky, i, 0);
      for (i = 0; i < 12; i++){ s = slot(i); m = team[i]; tile(s.x, s.y, m && m.x >= s.x ? RARE[m.tier] : '#F8EDD6', m && m.x >= s.x ? .9 : .22); }
      team.slice().sort(function(a, b){ return a.y - b.y; }).forEach(function(m){
        s = slot(m.i); m.y = s.y; m.t += dt * 1000; var there = m.x >= s.x;
        if (!there){ m.x = Math.min(s.x, m.x + dt * Math.max(70, FW * .42)); if (m.x >= s.x && m.name < 0) m.name = 0; } else m.x = s.x;
        q.globalAlpha = .35; q.fillStyle = INK; q.fillRect(Math.round(m.x) - 9, m.y - 1, 18, 2); q.globalAlpha = 1;
        m.c.draw(q, there ? 'idle' : 'walk', m.t, m.x, m.y);
        if (m.pop > 0){ q.globalAlpha = m.pop * .7; q.fillStyle = RARE[m.tier]; for (i = 0; i < 8; i++){ var a = i * .785, r = (1 - m.pop) * 26 + 4; q.fillRect(Math.round(m.x + Math.cos(a) * r), Math.round(m.y - 14 + Math.sin(a) * r), 2, 2); } q.globalAlpha = 1; m.pop -= dt * 1.4; }
      });
      team.forEach(function(m){ if (m.name >= 0 && m.name < 1.8){ m.name += dt; words(q, m.c.n, m.x, m.y - m.c.tall - 5 - Math.min(4, m.name * 14), RARE[m.tier], true); } });
    }
    return {add:add, paint:paint, count:function(){ return team.length; }};
  })();
  // somebody already stands there, so that the field is never bare
  Field.add(CAST[0], 1, true); Field.add(CAST[4] || CAST[0], 0, true); Field.add(CAST[2] || CAST[0], 0, true);

  deal();
  seen(box, function(v){ if (v && !on){ on = true; last = performance.now(); requestAnimationFrame(loop); } else if (!v) on = false; });
})();

/* ---------------- the heroes on the shelf ---------------- */
(function(){
  var host = $('#party'); if (!host || !CAST.length) return;
  var c = $('canvas', host), g = c.getContext('2d'), W = 0, on = false, t0 = performance.now();
  function size(){ W = c.width = Math.ceil(host.clientWidth / 2); c.height = 58; c.style.width = W * 2 + 'px'; c.style.height = '116px'; }
  size(); addEventListener('resize', size);
  function paint(t){
    if (!on) return; g.clearRect(0, 0, W, 58);
    var gap = 46, n = Math.min(CAST.length, Math.max(3, Math.floor((W - 20) / gap))), step = W * (W > 420 ? .66 : .94) / n;
    for (var i = 0; i < n; i++) CAST[i].draw(g, 'idle', t - t0 + i * 230, (W > 420 ? W * .035 : 4) + step * (i + .5), 57);
    if (!reduce) requestAnimationFrame(paint);
  }
  seen(host, function(v){ if (v && !on){ on = true; if (reduce) Promise.all(CAST.map(function(k){ return k.img.decode ? k.img.decode().catch(function(){}) : 0; })).then(function(){ paint(performance.now()); }); else requestAnimationFrame(paint); } else if (!v) on = false; });
})();

/* ---------------- sparks from the ball's trail, over the first screen ---------------- */
(function(){
  var c = $('#embers'); if (!c || reduce) return;
  var g = c.getContext('2d'), W, H, on = false, last = 0, l = [], tones = ['#FFF6D6', '#FFD98A', '#FFB648', '#FF8A3C'];
  function size(){ W = c.width = Math.ceil(c.clientWidth / 3); H = c.height = Math.ceil(c.clientHeight / 3); }
  size(); addEventListener('resize', size);
  for (var i = 0; i < 46; i++) l.push({x:Math.random(), y:Math.random(), v:rnd(.02, .07), s:Math.random() < .25 ? 2 : 1, p:rnd(0, 6.28), c:tones[i % 4]});
  function paint(t){
    if (!on) return; var dt = Math.min(.05, (t - last) / 1000); last = t; g.clearRect(0, 0, W, H);
    l.forEach(function(e){ e.y -= e.v * dt; e.x += Math.sin(t / 1400 + e.p) * .00025; if (e.y < -.02){ e.y = 1.02; e.x = Math.random(); }
      g.globalAlpha = (.25 + .75 * Math.abs(Math.sin(t / 620 + e.p))) * Math.min(1, (1 - e.y) * 5 + .2); g.fillStyle = e.c; g.fillRect(Math.round(e.x * W), Math.round(e.y * H), e.s, e.s); });
    g.globalAlpha = 1; requestAnimationFrame(paint);
  }
  seen(c, function(v){ if (v && !on){ on = true; last = performance.now(); requestAnimationFrame(paint); } else if (!v) on = false; });
})();

/* ---------------- the short description, copied ---------------- */
(function(){
  var b = $('#copy'), s = $('#short'); if (!b) return;
  b.addEventListener('click', function(){
    var done = function(){ b.firstChild.textContent = 'Copied'; setTimeout(function(){ b.firstChild.textContent = 'Copy'; }, 1600); };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(s.textContent).then(done); else { var r = document.createRange(); r.selectNodeContents(s); var q = getSelection(); q.removeAllRanges(); q.addRange(r); document.execCommand('copy'); q.removeAllRanges(); done(); }
  });
})();
})();
