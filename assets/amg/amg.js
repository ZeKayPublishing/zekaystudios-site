/* Apprentice Mage Gale: the game page and its press page. Loaded after assets/site.js.
   Everything here is progressive: without it the page still reads top to bottom. */
(function(){
'use strict';
var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
var fine = matchMedia('(pointer:fine)').matches;
var BASE = (document.currentScript && document.currentScript.src || '').replace(/amg\.js.*$/, '');
function $(s, r){ return (r || document).querySelector(s); }
function $$(s, r){ return [].slice.call((r || document).querySelectorAll(s)); }
function clamp(v, a, b){ return Math.max(a, Math.min(b, v)); }
function rnd(a, b){ return a + Math.random() * (b - a); }
function store(k, v){ try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { return null; } }
function sess(k, v){ try { if (v === undefined) return sessionStorage.getItem(k); sessionStorage.setItem(k, v); } catch (e) { return null; } }

/* ================================================================ sprites
   Strips in assets/amg/sprites, trimmed so every animation of a unit lines up (w x h a frame). b is the idle body's box
   in the frame (left, top, right, bottom: its feet stand on b[3]), c the frame a heavy attack lands on. Foes are
   mirrored to face left, toward the party. */
var META = {
  'gale':{w:22,h:23,b:[1,2,18,22],a:{idle:6,walk:8,cast:6,hurt:4}}, 'priest':{w:19,h:22,b:[1,0,17,21],a:{idle:6,walk:8,heal:6,hurt:4}},
  'knight':{w:28,h:20,b:[2,1,28,20],a:{idle:6,walk:8,block:4,hurt:4}}, 'slime':{w:49,h:17,b:[1,0,26,17],a:{idle:6,walk:6,attack:6,hurt:4}},
  // two foes of each land, as the game's encounters field them
  'orc':{w:38,h:33,b:[8,8,30,24],c:3,a:{idle:6,heavy:6,hurt:4,death:4}}, 'werewolf':{w:55,h:37,b:[18,12,45,29],c:6,a:{idle:6,heavy:13,hurt:4,death:4}},
  'orc-rider':{w:85,h:41,b:[25,11,57,40],c:5,a:{idle:6,heavy:11,hurt:4,death:4}}, 'werebear':{w:39,h:29,b:[19,3,38,21],c:6,a:{idle:6,heavy:13,hurt:4,death:4}},
  'skeleton':{w:40,h:19,b:[10,0,36,16],c:3,a:{idle:6,heavy:7,hurt:4,death:4}}, 'bone-archer':{w:36,h:22,b:[14,0,35,22],c:5,a:{idle:6,heavy:9,hurt:4,death:4}},
  'ice-lancer':{w:57,h:38,b:[22,0,57,38],c:4,a:{idle:6,heavy:9,hurt:4,death:4}}, 'ice-templar':{w:39,h:31,b:[7,7,34,25],c:5,a:{idle:6,heavy:11,hurt:4,death:4}},
  'hellbat':{w:70,h:31,b:[28,0,54,23],c:3,a:{idle:6,heavy:7,hurt:4,death:4}}, 'gazer':{w:59,h:22,b:[42,5,57,19],c:3,a:{idle:6,heavy:6,hurt:4,death:4}},
  'lava-slime':{w:61,h:23,b:[36,6,60,21],c:4,a:{idle:6,heavy:9,hurt:4,death:4}}, 'hellhound':{w:69,h:23,b:[35,0,64,16],c:4,a:{idle:6,heavy:8,hurt:4,death:4}},
  'dark-knight':{w:53,h:35,b:[31,3,47,34],c:8,a:{idle:6,heavy:16,hurt:4,death:4}}, 'warlock':{w:56,h:63,b:[34,28,55,53],c:6,a:{idle:6,heavy:14,hurt:4,death:11}},
  'ghostfire':{w:67,h:36,b:[41,5,54,32],c:3,a:{idle:6,heavy:7,hurt:4,death:6}}, 'reaper':{w:79,h:48,b:[28,7,62,34],c:8,a:{idle:6,heavy:16,hurt:4,death:4}},
  // the bosses
  'orc-warlord':{w:52,h:46,a:{idle:6,heavy:9}}, 'venom-wyrm':{w:70,h:73,a:{idle:6}},
  'frost-guardian':{w:171,h:116,a:{idle:6,heavy:16}}, 'fallen-knight':{w:68,h:59,a:{idle:6,heavy:13}},
  'demon-slime':{w:92,h:107,a:{idle:6}}, 'hulkz':{w:68,h:70,a:{idle:12}}, 'light-valkyrie':{w:56,h:54,a:{idle:12}}
};
var sprites = [], sio = null;
function Sprite(el){
  this.el = el; this.u = el.dataset.u; this.m = META[this.u];
  this.vis = true; this.t = 0; this.frame = 0;
  el._spr = this;
  this.k = this.readK();
  this.play(el.dataset.a || 'idle');
  sprites.push(this);
  if (sio) sio.observe(el);
}
Sprite.prototype.dispose = function(){
  var i = sprites.indexOf(this); if (i >= 0) sprites.splice(i, 1);
  if (sio) sio.unobserve(this.el);
  this.el._spr = null;
};
Sprite.prototype.readK = function(){
  var k = parseFloat(this.el.dataset.k || getComputedStyle(this.el).getPropertyValue('--k'));
  return k > 0 ? k : 4;
};
Sprite.prototype.play = function(anim, o){
  o = o || {};
  this.anim = anim; this.n = this.m.a[anim] || 1; this.frame = o.from || 0; this.t = 0;
  this.fps = o.fps || 10; this.loop = o.loop !== false; this.done = o.done || null; this.hold = o.hold;
  this.el.style.backgroundImage = 'url("' + BASE + 'sprites/' + this.u + '-' + anim + '.png")';
  this.size(); this.draw();
};
Sprite.prototype.size = function(){
  var m = this.m, k = this.k;
  this.el.style.width = (m.w * k) + 'px'; this.el.style.height = (m.h * k) + 'px';
  this.el.style.backgroundSize = (m.w * this.n * k) + 'px ' + (m.h * k) + 'px';
};
Sprite.prototype.draw = function(){ this.el.style.backgroundPosition = (-this.frame * this.m.w * this.k) + 'px 0'; };
Sprite.prototype.at = function(f){ this.frame = clamp(f, 0, this.n - 1); this.draw(); };
Sprite.prototype.step = function(dt){
  if (this.paused || (this.hold != null && this.frame >= this.hold)) return;
  this.t += dt;
  var span = 1 / this.fps;
  while (this.t >= span){
    this.t -= span;
    if (this.frame + 1 < this.n) this.frame++;
    else if (this.loop) this.frame = 0;
    else { var d = this.done; this.done = null; this.draw(); if (d) d(); return; }
  }
  this.draw();
};
sio = 'IntersectionObserver' in window ? new IntersectionObserver(function(es){
  es.forEach(function(e){ if (e.target._spr) e.target._spr.vis = e.isIntersecting; });
}, {rootMargin:'120px'}) : null;
function spriteIn(root){
  var made = [];
  $$('.spr[data-u]', root).forEach(function(el){ if (!el._spr && META[el.dataset.u]) made.push(new Sprite(el)); });
  if (root && root.classList && root.classList.contains('spr') && !root._spr && META[root.dataset.u]) made.push(new Sprite(root));
  return made;
}
spriteIn(document);
var last = performance.now();
(function tick(now){
  var dt = Math.min(0.1, (now - last) / 1000); last = now;
  if (!reduce) for (var i = 0; i < sprites.length; i++) if (sprites[i].vis) sprites[i].step(dt);
  requestAnimationFrame(tick);
})(last);
addEventListener('resize', function(){
  sprites.forEach(function(s){ var k = s.readK(); if (k !== s.k){ s.k = k; s.size(); s.draw(); } });
});
/* A one-shot animation, then back to idle. */
function act(s, anim, o){
  o = o || {};
  s.play(anim, {loop:false, fps:o.fps || 12, done:function(){ s.play('idle'); if (o.done) o.done(); }});
}

/* an effect strip (assets/amg/fx) played at a point: once and removed, or looped until stop() (o.loop).
   The game's own: Gale's bolts, its hits, and the status effects it shows on a unit. */
var FX = {'fire-hit':{w:32,h:32,n:8}, 'shatter-hit':{w:40,h:40,n:5}, 'freeze':{w:64,h:64,n:40},
  'gale-fire':{w:27,h:22,n:7}, 'gale-frost':{w:61,h:73,n:10}, 'status-burn':{w:64,h:64,n:7}, 'status-chill':{w:64,h:64,n:6},
  'status-heal':{w:64,h:64,n:6}, 'status-shield':{w:64,h:64,n:3}, 'status-quick':{w:64,h:64,n:11}};
function fxAt(layer, name, x, y, k, fps, o){
  o = o || {};
  var f = FX[name], el = document.createElement('i'), frame = 0, W = f.w * k, H = f.h * k;
  el.className = 'fxs' + (o.cls ? ' ' + o.cls : '');
  el.setAttribute('aria-hidden', 'true');
  el.style.cssText = 'left:' + (x - W / 2) + 'px;top:' + (o.bottom ? y - H : y - H / 2) + 'px;width:' + W + 'px;height:' + H + 'px;' +
    'background-image:url("' + BASE + 'fx/' + name + '.png");background-size:' + (W * f.n) + 'px ' + H + 'px';
  layer.appendChild(el);
  var iv = setInterval(function(){
    if (++frame >= f.n){
      if (!o.loop){ clearInterval(iv); el.remove(); if (o.done) o.done(); return; }
      frame = 0;
    }
    el.style.backgroundPosition = (-frame * W) + 'px 0';
  }, 1000 / (fps || 18));
  el.stop = function(){ clearInterval(iv); el.remove(); };
  return el;
}
function pop(layer, x, y, text, color, big, dx){
  var p = document.createElement('span');
  p.className = 'pop' + (big ? ' big' : '');
  p.style.cssText = 'left:' + x + 'px;top:' + y + 'px;--c:' + color + ';--dx:' + (dx == null ? rnd(-18, 18) : dx) + 'px';
  p.innerHTML = text;
  layer.appendChild(p);
  setTimeout(function(){ p.remove(); }, 1150);
}
function centerOf(el, root){
  var a = el.getBoundingClientRect(), b = root.getBoundingClientRect();
  return {x:a.left - b.left + a.width / 2, y:a.top - b.top + a.height / 2, top:a.top - b.top, w:a.width, h:a.height};
}
/* A sprite's body (its idle frames' box, not the whole strip's), relative to root, or to the page without one. */
function bodyOf(el, root){
  var s = el._spr, m = s ? s.m : META[el.dataset.u], k = s ? s.k : 1, r = el.getBoundingClientRect();
  var o = root ? root.getBoundingClientRect() : {left:-scrollX, top:-scrollY};
  var b = (m && m.b) || [0, 0, m ? m.w : r.width / k, m ? m.h : r.height / k];
  var fx = r.width / ((m ? m.w : 1) * k) || 1; // a transform may draw it larger or smaller
  var l = r.left - o.left + b[0] * k * fx, t = r.top - o.top + b[1] * k * fx, w = (b[2] - b[0]) * k * fx, h = (b[3] - b[1]) * k * fx;
  return {x:l + w / 2, y:t + h / 2, left:l, top:t, w:w, h:h, bottom:t + h};
}

/* ================================================================ lazy GIFs: <img data-gif="file.gif"> */
var gio = 'IntersectionObserver' in window ? new IntersectionObserver(function(es){
  es.forEach(function(e){ if (e.isIntersecting){ loadGif(e.target); gio.unobserve(e.target); } });
}, {rootMargin:'500px 0px'}) : null;
function loadGif(img){
  if (!img.dataset.gif || img.getAttribute('src') === img.dataset.gif) return;
  img.addEventListener('load', function(){ img.classList.add('ok'); }, {once:true});
  img.src = img.dataset.gif;
}
$$('img[data-gif]').forEach(function(img){ if (gio) gio.observe(img); else loadGif(img); });

/* ================================================================ the hero: days to launch */
(function(){
  var cd = $('#countdown');
  if (!cd) return;
  var launch = new Date(2026, 11, 4), now = new Date();
  var days = Math.round((launch - new Date(now.getFullYear(), now.getMonth(), now.getDate())) / 864e5); // round: a clock change shifts it an hour
  if (days > 1) cd.innerHTML = '<b>' + days + '</b> days to launch';
  else if (days === 1) cd.innerHTML = '<b>1</b> day to launch';
  else if (days === 0) cd.innerHTML = '<b>Out today</b> on Steam';
  else cd.innerHTML = '<b>Out now</b> on Steam';
})();

/* ================================================================ the party: only Gale deals damage */
(function(){
  var arena = $('.arena-in');
  if (!arena) return;
  var layer = $('.pops', arena), hint = $('.arena-hint', arena);
  if (hint && !fine) hint.textContent = 'Tap a hero to see what they do';
  var F = {}; $$('.fighter', arena).forEach(function(b){ F[b.dataset.who] = b; });
  var foe = $('.foe', arena), hp = $('.foe .hp i', arena), life = 100, flip = 0, busy = {};
  function spr(who){ return $('.spr', F[who])._spr; }
  function nudge(who){ F[who].classList.add('on'); setTimeout(function(){ F[who].classList.remove('on'); }, 900); }
  var foeSpr = $('.spr', foe)._spr, down = false;
  function hurtFoe(dmg, frost, crit){
    if (down) return;
    var c = bodyOf(foeSpr.el, arena);
    fxAt(layer, frost ? 'shatter-hit' : 'fire-hit', c.x, c.y, 3, 20);
    pop(layer, c.x, c.top - 6, (crit ? dmg + '<small>!</small>' : dmg), frost ? 'var(--frost)' : 'var(--fire-2)', crit, rnd(8, 22));
    foe.classList.remove('hit'); void foe.offsetWidth; foe.classList.add('hit');
    life -= dmg;
    if (life <= 0){
      down = true; hp.style.width = '0%';
      pop(layer, c.x, c.top - 40, 'DEFEATED', 'var(--gold)', false, 0);
      foeSpr.play('death', {loop:false, fps:9});
      setTimeout(function(){ foe.classList.add('gone'); }, 700);
      setTimeout(function(){ life = 100; hp.style.width = '100%'; foeSpr.play('idle'); foe.classList.remove('gone'); down = false; }, 1500);
    } else { hp.style.width = life + '%'; act(foeSpr, 'hurt', {fps:12}); }
  }
  var DO = {
    gale:function(){
      var s = spr('gale'), from = bodyOf($('.spr', F.gale), arena), to = bodyOf(foeSpr.el, arena);
      var frost = (flip++ % 3) === 2, crit = Math.random() < .22, dmg = Math.round(rnd(14, 26) * (crit ? 1.9 : 1));
      act(s, 'cast', {fps:12});
      setTimeout(function(){
        var b = document.createElement('i');
        b.className = 'bolt' + (frost ? ' frost' : '');
        b.style.left = (from.x + from.w * .3) + 'px'; b.style.top = (from.y - 8) + 'px';
        layer.appendChild(b);
        var dx = to.x - from.x - from.w * .3, dy = to.y - from.y + 8;
        b.animate([{transform:'translate(0,0) scale(.6)'},{transform:'translate(' + dx * .5 + 'px,' + (dy * .5 - 40) + 'px) scale(1)'},{transform:'translate(' + dx + 'px,' + dy + 'px) scale(.9)'}],
          {duration:420, easing:'ease-in'}).onfinish = function(){ b.remove(); hurtFoe(dmg, frost, crit); };
      }, 230);
    },
    priest:function(){
      act(spr('priest'), 'heal', {fps:10});
      var who = ['gale', 'knight', 'slime', 'priest'][Math.floor(Math.random() * 4)];
      setTimeout(function(){ var c = centerOf($('.spr', F[who]), arena); pop(layer, c.x, c.top - 4, '+' + Math.round(rnd(10, 24)), 'var(--heal)'); }, 380);
    },
    knight:function(){
      act(spr('knight'), 'block', {fps:8});
      setTimeout(function(){ var c = centerOf($('.spr', F.knight), arena); pop(layer, c.x, c.top - 4, '+' + Math.round(rnd(6, 12)) + ' <small>SHIELD</small>', 'var(--shield)'); }, 300);
    },
    slime:function(){
      act(spr('slime'), 'attack', {fps:12});
      setTimeout(function(){ var c = centerOf($('.spr', F.gale), arena); pop(layer, c.x, c.top - 4, 'QUICK!', 'var(--c-slime)', false, 0); }, 360);
    }
  };
  function run(who){ if (busy[who]) return; busy[who] = true; nudge(who); DO[who](); setTimeout(function(){ busy[who] = false; }, 700); }
  var order = ['gale', 'priest', 'gale', 'slime', 'gale', 'knight'], step = 0, auto = 0, seen = false, vis = false;
  Object.keys(F).forEach(function(who){
    F[who].addEventListener('click', function(){
      auto = performance.now() + 7000;
      if (hint){ hint.classList.add('gone'); }
      run(who);
    });
  });
  foe.addEventListener('click', function(){ auto = performance.now() + 7000; if (hint) hint.classList.add('gone'); run('gale'); });
  if ('IntersectionObserver' in window) new IntersectionObserver(function(es){ vis = es[0].isIntersecting; }, {threshold:.3}).observe(arena);
  if (!reduce) setInterval(function(){
    if (!vis || document.hidden || performance.now() < auto) return;
    run(order[step++ % order.length]);
  }, 1250);
})();

/* ================================================================ the spellbook */
var SPELLS = [
  ['fireball','Fireball','fire','Damage','A big hit with splash, and Burn 2 on the target.'],
  ['combust','Combust','fire','Payoff','Detonates all Burn on the most burning enemy. The more stacks, the bigger the blast.'],
  ['kindle','Kindle','fire','Damage','Every burning enemy gains another stack of Burn, and its Burn starts over.'],
  ['ember-volley','Ember Volley','fire','Damage','Spreads the target\'s Burn to every other enemy.'],
  ['searing-brand','Searing Brand','fire','Payoff','Brands an enemy: the next heavy attack it lands sets it ablaze.'],
  ['flame-vortex','Flame Vortex','fire','Payoff','Gathers every enemy\'s Burn onto one target.'],
  ['meteor','Meteor','fire','Grand spell','Crushes the target and sets every enemy burning. Never free, never instant.'],
  ['deep-freeze','Deep Freeze','frost','Control','Freezes one enemy for 3 seconds and stops a heavy attack mid wind-up.'],
  ['shatter','Shatter','frost','Payoff','Breaks Chill and Freeze for damage, and gives Gale Mana back.'],
  ['frost-shard','Frost Shard','frost','Damage','A quick, cheap hit that Chills the target.'],
  ['blizzard','Blizzard','frost','Control','Chills every enemy, again and again, but never freezes them.'],
  ['ice-lance','Ice Lance','frost','Payoff','Three times the damage on a frozen enemy, then the Freeze ends.'],
  ['frozen-orb','Frozen Orb','frost','Control','An orb hovers over an enemy, chilling it and its neighbours for 6 seconds.'],
  ['absolute-zero','Absolute Zero','frost','Grand spell','Once a battle: freezes every enemy but a boss, cancelling their wind-ups.'],
  ['thermal-shock','Thermal Shock','both','Payoff','Ends a frozen enemy\'s Freeze and sets off its Burn for a huge hit.'],
  ['frostfire-bolt','Frostfire Bolt','both','Damage','Burn and Chill in one bolt, always the element Gale is not attuned to.']
];
(function(){
  var book = $('.grimoire');
  if (!book) return;
  var grid = $('.spell-grid', book), head = $('.spell-head', book), say = $('.spell-say', book), clip = $('.book-r .scr img', book), bar = $('.cycle i', book);
  var GIF = BASE + 'gifs/';
  var CLIP = {fire:'01_fire_spells.gif', frost:'02_frost_spells.gif', both:'14_spell_montage.gif',
    'meteor':'14_spell_montage.gif', 'absolute-zero':'14_spell_montage.gif', 'ember-volley':'14_spell_montage.gif'};
  var SCH = {fire:['fire','Fire'], frost:['frost','Frost'], both:['both','Fire + Frost']};
  grid.innerHTML = SPELLS.map(function(s, i){
    return '<button type="button" role="tab" aria-selected="false" data-i="' + i + '" data-s="' + s[2] + '" title="' + s[1] + '">' +
      '<img src="' + BASE + 'spells/' + s[0] + '.png" alt="' + s[1] + '" width="32" height="32"></button>';
  }).join('');
  var btns = $$('button', grid), at = -1, filt = 'all', paused = 0, t0 = 0;
  function pick(i, user){
    var s = SPELLS[i]; at = i;
    btns.forEach(function(b, j){ b.setAttribute('aria-selected', j === i ? 'true' : 'false'); });
    var sc = SCH[s[2]];
    head.innerHTML = '<div class="big well"><img src="' + BASE + 'spells/' + s[0] + '.png" alt=""></div><div><h3>' + s[1] + '</h3>' +
      '<div class="chips"><span class="sch ' + sc[0] + '">' + sc[1] + '</span><span class="sch type">' + s[3] + '</span></div></div>';
    say.textContent = s[4]; say.classList.remove('swap'); void say.offsetWidth; say.classList.add('swap');
    var want = GIF + (CLIP[s[0]] || CLIP[s[2]]);
    if (clip && clip.dataset.gif !== want){ clip.classList.remove('ok'); clip.dataset.gif = want; if (clip.getAttribute('src')) loadGif(clip); }
    if (user) paused = performance.now() + 14000;
    t0 = performance.now();
  }
  btns.forEach(function(b, i){
    b.addEventListener('click', function(){ pick(i, true); });
    b.addEventListener('keydown', function(e){
      var d = {ArrowRight:1, ArrowLeft:-1, ArrowDown:4, ArrowUp:-4}[e.key];
      if (!d) return; e.preventDefault();
      var j = clamp(i + d, 0, btns.length - 1); btns[j].focus(); pick(j, true);
    });
  });
  $$('.schools button', book).forEach(function(b){
    b.addEventListener('click', function(){
      filt = b.dataset.f;
      $$('.schools button', book).forEach(function(x){ x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
      btns.forEach(function(x){ x.classList.toggle('dim', filt !== 'all' && x.dataset.s !== filt); });
      var first = SPELLS.findIndex(function(s){ return filt === 'all' || s[2] === filt; });
      pick(first, true);
    });
  });
  pick(0, false);
  var vis = false;
  if ('IntersectionObserver' in window) new IntersectionObserver(function(es){ vis = es[0].isIntersecting; }, {threshold:.25}).observe(book);
  var DUR = 3600;
  (function loop(now){
    if (!reduce && vis && now > paused){
      var p = (now - t0) / DUR;
      if (bar) bar.style.width = clamp(p * 100, 0, 100) + '%';
      if (p >= 1){
        var j = at;
        do { j = (j + 1) % SPELLS.length; } while (filt !== 'all' && SPELLS[j][2] !== filt);
        pick(j, false);
      }
    } else if (bar && now <= paused) bar.style.width = '0%';
    requestAnimationFrame(loop);
  })(performance.now());
})();

/* ================================================================ stop the blow: a boss winds up, Deep Freeze stops it */
(function(){
  var duel = $('.duel');
  if (!duel) return;
  var field = $('.field', duel), bossAt = $('.boss-at', duel), bossEl = $('.boss-at .spr', duel), galeEl = $('.gale-at .spr', duel);
  var call = $('.callout', duel), callW = $('.callout .w', duel), callWho = $('.callout .who', duel), fill = $('.callout .bar i', duel);
  var verdict = $('.verdict', duel), flash = $('.flash', duel), msg = $('.controls .msg', duel), btn = $('.freeze-btn', duel), cd = $('.freeze-btn .cd', duel);
  var pips = $$('.hud .hpx i', duel), scoreEl = $('.hud .sc b', duel), bestEl = $('.hud .best', duel), cta = $('.duel-cta');
  var BOSSES = [
    {u:'orc-warlord', name:'The Orc Warlord', call:'CLEAVING!', contact:5, sky:'linear-gradient(180deg,#1c3324,#2f4a2a 60%,#3b5a2e)', ground:'#2b2016'},
    {u:'frost-guardian', name:'The Frost Guardian', call:'SLAMMING!', contact:9, sky:'linear-gradient(180deg,#5a8ac8,#9fd4f0 70%,#cfeaf8)', ground:'#e2f4ff'},
    {u:'fallen-knight', name:'The Fallen Knight', call:'CHANNELING!', contact:7, sky:'linear-gradient(180deg,#120c26,#21173f 60%,#2c1f4e)', ground:'#160f28'}
  ];
  var bi = 0, boss, gale = galeEl._spr, bs = bossEl._spr;
  var state = 'idle', tState = 0, windT = 1.7, demo = true, score = 0, best = +(store('amg-duel-best') || 0), life = pips.length, cool = 0, wait = 1.2;
  var running = !reduce; // with reduced motion, nothing moves until the visitor presses Deep Freeze
  if (bestEl) bestEl.textContent = best;
  function setBoss(i){
    boss = BOSSES[i]; bossEl.dataset.u = boss.u;
    bs.u = boss.u; bs.m = META[boss.u];
    var H = field.clientHeight || 340;
    bs.k = clamp(Math.round(H * .56 / bs.m.h), 1, 6); bossEl.dataset.k = bs.k;
    bs.play('idle', {fps:8});
    field.style.setProperty('--sky', boss.sky); field.style.setProperty('--ground', boss.ground);
    callWho.textContent = boss.name + ' winds up';
  }
  function say(t){ if (msg) msg.innerHTML = t; }
  function shout(t, cls){ verdict.className = 'verdict'; verdict.textContent = t; void verdict.offsetWidth; verdict.className = 'verdict on ' + cls; }
  function flashIt(c){ flash.className = 'flash'; void flash.offsetWidth; flash.className = 'flash ' + c; }
  function startWind(){ state = 'wind'; tState = 0; call.classList.add('on'); callW.textContent = boss.call; bs.play('heavy', {fps:1, loop:false}); bs.at(0); }
  function freeze(src){
    var user = src === 'user';
    if (user) running = true;
    // The first press takes over from Gale's demonstration, whatever it was doing.
    if (user && demo){ demo = false; cool = 0; reset(true); say('Your turn. Freeze each blow while it <b class="hot">winds up</b>.'); return; }
    if (user && cool > 0) return;
    if (state === 'over'){ reset(true); say('Back on your feet. Freeze each blow while it <b class="hot">winds up</b>.'); return; }
    if (user) cool = 1.1;
    act(gale, 'cast', {fps:14});
    if (state !== 'wind'){
      shout('TOO EARLY', 'meh');
      if (!demo) say('Nothing to stop yet. Wait for the <b class="hot">wind-up</b>.');
      return;
    }
    state = 'frozen'; tState = 0;
    call.classList.remove('on');
    bossAt.classList.add('frozen');
    var c = centerOf(bossEl, field);
    fxAt(field, 'freeze', c.x, c.y, Math.max(2, Math.round(c.h / 64 * .9)), 26);
    flashIt('ice'); shout('STOPPED!', 'good');
    if (!demo){
      score++; scoreEl.textContent = score;
      if (score > best){ best = score; store('amg-duel-best', best); if (bestEl) bestEl.textContent = best; }
      windT = Math.max(.72, windT - .09);
      say(score === 1 ? 'Stopped. In the game a boss is <b class="hot">Resolute</b>: it will not be frozen twice running.' :
          score === 3 ? 'Three blows stopped. You would make a fine apprentice.' :
          'Stopped. Next: ' + BOSSES[(bi + 1) % BOSSES.length].name + '.');
      if (score >= 3 && cta) cta.classList.add('on');
    }
  }
  function strike(){
    state = 'strike'; tState = 0; call.classList.remove('on');
    bs.play('heavy', {fps:16, loop:false, from:boss.contact, done:function(){ bs.play('idle', {fps:8}); }});
    field.classList.remove('shake'); void field.offsetWidth; field.classList.add('shake');
    flashIt('red'); shout('CRUSHED!', 'bad');
    var c = centerOf(galeEl, field);
    pop(field, c.x, c.top - 4, '-' + Math.round(rnd(44, 58)), 'var(--warn)', true, -14);
    if (demo) return;
    life--;
    pips.forEach(function(p, i){ p.classList.toggle('lost', i >= life); });
    if (life <= 0){
      state = 'over';
      setTimeout(function(){ shout('THE PARTY FALLS', 'bad'); }, 650);
      say('The party falls. <b class="hot">Stopped ' + score + '</b>. Press Deep Freeze to try again.');
    } else say('Too late. Press Deep Freeze <b class="hot">while the bar fills</b>.');
  }
  function reset(full){
    score = 0; scoreEl.textContent = 0; life = pips.length; windT = 1.7; state = 'idle'; tState = 0; wait = .8;
    pips.forEach(function(p){ p.classList.remove('lost'); });
    bossAt.classList.remove('frozen'); call.classList.remove('on');
    bi = 0; setBoss(0);
  }
  setBoss(0);
  say((reduce ? 'Press <b class="hot">Deep Freeze</b> to begin' : 'Watch Gale stop the blow, then press <b class="hot">Deep Freeze</b> to take over') +
    (fine ? ' (or press <b class="hot">F</b>).' : '.'));
  btn.addEventListener('click', function(){ freeze('user'); });
  addEventListener('keydown', function(e){
    if (e.ctrlKey || e.metaKey || e.altKey || e.repeat) return; // Ctrl+F stays the browser's find
    if ((e.key === 'f' || e.key === 'F') && vis && !/INPUT|TEXTAREA|SELECT/.test((document.activeElement || {}).tagName || '')){ e.preventDefault(); freeze('user'); }
  });
  field.addEventListener('pointerdown', function(e){ if (e.pointerType !== 'mouse') freeze('user'); });
  var vis = false;
  if ('IntersectionObserver' in window) new IntersectionObserver(function(es){ vis = es[0].isIntersecting; }, {threshold:.35}).observe(field);
  var lastT = performance.now();
  (function loop(now){
    var dt = Math.min(.1, (now - lastT) / 1000); lastT = now;
    if (vis && !document.hidden && running){
      tState += dt; cool = Math.max(0, cool - dt);
      if (cd) cd.style.setProperty('--cd', (cool / 1.1 * 100) + '%');
      if (state === 'idle' && tState > wait){ startWind(); }
      else if (state === 'wind'){
        var p = tState / windT;
        fill.style.width = clamp(p * 100, 0, 100) + '%';
        bs.at(Math.floor(clamp(p, 0, .999) * boss.contact));
        if (demo && p > .55) freeze('demo');
        else if (p >= 1) strike();
      } else if (state === 'frozen' && tState > 1.35){
        bossAt.classList.remove('frozen');
        bi = (bi + 1) % BOSSES.length; setBoss(bi);
        state = 'idle'; tState = 0; wait = rnd(.8, 1.6);
      } else if (state === 'strike' && tState > 1.2){
        state = 'idle'; tState = 0; wait = rnd(.9, 1.5);
      }
    }
    requestAnimationFrame(loop);
  })(lastT);
})();

/* ================================================================ the road through the eight lands */
(function(){
  var j = $('.journey');
  if (!j) return;
  var pin = $('.journey-pin', j), track = $('.road-track', j), walker = $('.walker-gale .spr', j);
  var wide = matchMedia('(min-width:901px)');
  var on = false, stopT = 0;
  function layout(){
    on = wide.matches && !reduce;
    j.classList.toggle('pinned', on);
    track.style.transform = '';
    if (!on){ j.style.removeProperty('--len'); return; }
    var travel = track.scrollWidth - innerWidth + 60;
    j.style.setProperty('--len', (travel + innerHeight * 1.15) + 'px');
    move();
  }
  function move(){
    if (!on) return;
    var r = j.getBoundingClientRect(), len = j.offsetHeight - innerHeight;
    var p = clamp(-r.top / Math.max(1, len), 0, 1);
    var travel = track.scrollWidth - innerWidth + 60;
    track.style.transform = 'translate3d(' + (-p * travel) + 'px,0,0)';
    if (walker && walker._spr){
      var s = walker._spr;
      if (p > 0 && p < 1){ if (s.anim !== 'walk') s.play('walk', {fps:12}); clearTimeout(stopT); stopT = setTimeout(function(){ s.play('idle'); }, 180); }
    }
  }
  addEventListener('scroll', function(){ requestAnimationFrame(move); }, {passive:true});
  addEventListener('resize', layout);
  if (wide.addEventListener) wide.addEventListener('change', layout);
  addEventListener('load', layout);
  layout();
})();

/* ================================================================ the clip projector */
var CLIPS = [
  ['07_eight_lands','A fight in each of the eight lands','battle'], ['13_damage_numbers','Hits landing in four lands','battle'],
  ['14_spell_montage','Six spells: Burn, Absolute Zero, Combust, Ember Volley, Deep Freeze, Shatter','spell'],
  ['15_stop_the_blow','Four bosses\' greatest blows, each frozen','boss'], ['17_bosses','Six bosses\' biggest moves','boss'],
  ['16_boss_falls','Five bosses fall','boss'], ['18_the_party','Slime, Knight, Priest and Gale at work','battle'],
  ['01_fire_spells','Fireball, then Combust','spell'], ['02_frost_spells','Deep Freeze, then Shatter','spell'],
  ['03_freeze_the_blow','The Orc Warlord\'s Cleave, frozen','boss'], ['04_shatter_the_guardian','The Frost Guardian, frozen and shattered','boss'],
  ['10_light_valkyrie_falls','The Light Valkyrie falls','boss'], ['06_the_party','The Knight shields, the Slime buffs, the Priest heals','battle'],
  ['20_skill_tree_montage','The Skill Tree','screen'], ['05_skill_tree_subclass','Subclasses revealed','screen'],
  ['19_loadout_montage','The Loadout','screen'], ['11_loadout','A spell dragged into the Loadout','screen'],
  ['21_ledger_montage','The Ledger, each page in its land\'s look','screen'], ['22_map_montage','A glide to every land\'s boss','map'],
  ['09_campaign_map','The campaign map','map'], ['08_a_land_appears','A land rising onto the map','map'], ['12_title_launch','The title screen','screen']
];
(function(){
  var reel = $('.reel');
  if (!reel) return;
  var img = $('.reel-screen img', reel), title = $('.reel-nav .t', reel), dl = $('.reel-nav a.dlc', reel), list = $('.reel-list ol', reel);
  var G = {map:'Map', battle:'Battle', spell:'Spells', boss:'Bosses', screen:'Screens'};
  list.innerHTML = CLIPS.map(function(c, i){
    return '<li data-g="' + c[2] + '"><button type="button" data-i="' + i + '"><i>' + String(i + 1).padStart(2, '0') + '</i>' + c[1] + '</button></li>';
  }).join('');
  var items = $$('li', list), at = 0, ready = false;
  function show(i){
    at = (i + CLIPS.length) % CLIPS.length;
    var c = CLIPS[at], src = BASE + 'gifs/' + c[0] + '.gif';
    items.forEach(function(li, j){ $('button', li).setAttribute('aria-current', j === at ? 'true' : 'false'); });
    title.innerHTML = '<small>' + String(at + 1).padStart(2, '0') + ' / ' + CLIPS.length + ' &middot; ' + G[c[2]] + '</small>' + c[1];
    dl.href = src; dl.setAttribute('download', c[0] + '.gif');
    img.alt = c[1];
    if (!ready) { img.dataset.gif = src; return; }
    img.classList.add('fade'); img.classList.remove('ok');
    var pre = new Image();
    pre.onload = function(){ img.src = src; img.classList.remove('fade'); img.classList.add('ok'); };
    pre.src = src;
  }
  function visible(){ return items.filter(function(li){ return !li.hidden; }).map(function(li){ return +$('button', li).dataset.i; }); }
  function next(d){ var v = visible(), k = v.indexOf(at); show(v[(k + d + v.length) % v.length]); }
  items.forEach(function(li){ $('button', li).addEventListener('click', function(){ show(+this.dataset.i); }); });
  $('.reel-nav .prev', reel).addEventListener('click', function(){ next(-1); });
  $('.reel-nav .next', reel).addEventListener('click', function(){ next(1); });
  $$('.reel-filter button', reel).forEach(function(b){
    b.addEventListener('click', function(){
      var g = b.dataset.g;
      $$('.reel-filter button', reel).forEach(function(x){ x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
      items.forEach(function(li){ li.hidden = g !== 'all' && li.dataset.g !== g; });
      if (items[at].hidden) show(visible()[0]);
    });
  });
  show(0);
  var io = 'IntersectionObserver' in window ? new IntersectionObserver(function(es){
    if (es[0].isIntersecting){ ready = true; loadGif(img); io.disconnect(); }
  }, {rootMargin:'400px 0px'}) : null;
  if (io) io.observe(reel); else { ready = true; loadGif(img); }
})();

/* ================================================================ the skill tree's sky: a constellation lit as you scroll */
(function(){
  var sec = $('.sky-sec'), cv = sec && $('canvas', sec);
  if (!cv || reduce) return;
  var g = cv.getContext('2d'), N = [], E = [], w, h, dpr = Math.min(devicePixelRatio || 1, 2);
  function build(){
    w = sec.clientWidth; h = sec.clientHeight;
    cv.width = w * dpr; cv.height = h * dpr; g.setTransform(dpr, 0, 0, dpr, 0, 0);
    N = []; E = [];
    var cx = w * (innerWidth > 900 ? .74 : .5), cy = h * .5, R = Math.min(w, h) * .36;
    for (var ring = 0; ring < 3; ring++){
      var n = 9 + ring * 6, r = R * (.35 + ring * .32);
      for (var i = 0; i < n; i++){
        var a = i / n * Math.PI * 2 + ring * .4;
        N.push({x:cx + Math.cos(a) * r * 1.25, y:cy + Math.sin(a) * r * .8, r:ring === 0 ? 3 : 2.2, o:rnd(0, 6.28), ring:ring, i:i, n:n});
      }
    }
    N.forEach(function(p, k){
      N.forEach(function(q, m){
        if (m <= k) return;
        var d = Math.hypot(p.x - q.x, p.y - q.y);
        if (d < R * .42 && (p.ring === q.ring ? Math.abs(p.i - q.i) === 1 || Math.abs(p.i - q.i) === p.n - 1 : Math.abs(p.ring - q.ring) === 1)) E.push([k, m, (p.ring + q.ring) / 4 + Math.random() * .15]);
      });
    });
  }
  var p = 0, vis = false;
  if ('IntersectionObserver' in window) new IntersectionObserver(function(es){ vis = es[0].isIntersecting; }).observe(sec);
  addEventListener('scroll', function(){
    var r = sec.getBoundingClientRect();
    p = clamp((innerHeight - r.top) / (innerHeight + r.height) * 1.6 - .2, 0, 1);
  }, {passive:true});
  addEventListener('resize', build); addEventListener('load', build); build();
  (function draw(t){
    if (vis){
      g.clearRect(0, 0, w, h);
      E.forEach(function(e){
        var a = N[e[0]], b = N[e[1]], lit = p > e[2];
        g.strokeStyle = lit ? 'rgba(255,228,69,.55)' : 'rgba(182,140,255,.16)';
        g.lineWidth = lit ? 2 : 1;
        g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); g.stroke();
      });
      N.forEach(function(n){
        var lit = p > n.ring / 4 + .05, tw = .6 + .4 * Math.sin(t / 700 + n.o);
        g.fillStyle = lit ? 'rgba(255,236,150,' + tw + ')' : 'rgba(182,140,255,' + (.35 * tw) + ')';
        var s = (lit ? n.r * 1.5 : n.r);
        g.beginPath(); g.moveTo(n.x, n.y - s * 2); g.lineTo(n.x + s * .6, n.y - s * .6); g.lineTo(n.x + s * 2, n.y); g.lineTo(n.x + s * .6, n.y + s * .6);
        g.lineTo(n.x, n.y + s * 2); g.lineTo(n.x - s * .6, n.y + s * .6); g.lineTo(n.x - s * 2, n.y); g.lineTo(n.x - s * .6, n.y - s * .6); g.fill();
      });
    }
    requestAnimationFrame(draw);
  })(0);
})();

/* ================================================================ press page: copy buttons, clip previews */
$$('[data-copy]').forEach(function(b){
  b.addEventListener('click', function(){
    var src = $(b.dataset.copy), text = src ? (src.value != null && src.tagName === 'TEXTAREA' ? src.value : src.innerText.trim()) : '';
    var label = b.innerHTML;
    function ok(){ b.textContent = 'Copied!'; setTimeout(function(){ b.innerHTML = label; }, 1600); }
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(ok, function(){ fallback(text); ok(); });
    else { fallback(text); ok(); }
  });
});
function fallback(text){
  var ta = document.createElement('textarea'); ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
  document.body.appendChild(ta); ta.select(); try { document.execCommand('copy'); } catch (e) {} ta.remove();
}
$$('.clip .pv').forEach(function(pv){
  var still = new Image(); still.className = 'still'; still.alt = ''; still.loading = 'lazy';
  still.src = pv.dataset.gif.replace('/gifs/', '/gifs/posters/').replace(/\.gif$/, '.png');
  pv.insertBefore(still, pv.firstChild);
  pv.tabIndex = 0; pv.setAttribute('role', 'button'); pv.setAttribute('aria-label', 'Play the clip: ' + (pv.dataset.alt || ''));
  function play(){
    if (pv.classList.contains('on')) return;
    pv.classList.add('on'); pv.removeAttribute('role'); pv.removeAttribute('aria-label'); pv.removeAttribute('tabindex');
    var img = new Image(); img.alt = pv.dataset.alt || '';
    img.onload = function(){ pv.innerHTML = ''; pv.appendChild(img); };
    img.src = pv.dataset.gif;
  }
  pv.addEventListener('click', play);
  pv.addEventListener('keydown', function(e){ if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); play(); } });
});
/* ================================================================ shared with living.js and keyform.js */
window.AMG = {META:META, FX:FX, Sprite:Sprite, spriteIn:spriteIn, act:act, fxAt:fxAt, pop:pop, centerOf:centerOf, bodyOf:bodyOf,
  BASE:BASE, reduce:reduce, fine:fine, store:store, sess:sess, clamp:clamp, rnd:rnd, $:$, $$:$$, copy:function(text){
    return navigator.clipboard && navigator.clipboard.writeText ? navigator.clipboard.writeText(text).catch(function(){ fallback(text); }) : (fallback(text), Promise.resolve());
  }};

})();
