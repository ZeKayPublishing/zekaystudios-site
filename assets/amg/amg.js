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
  // the foes: the arena's orc, and the spellbook's two of each school's land
  'orc':{w:38,h:33,b:[8,8,30,24],c:3,a:{idle:6,heavy:6,hurt:4,death:4}},
  'ice-lancer':{w:57,h:38,b:[22,0,57,38],c:4,a:{idle:6,heavy:9,hurt:4,death:4}}, 'ice-templar':{w:39,h:31,b:[7,7,34,25],c:5,a:{idle:6,heavy:11,hurt:4,death:4}},
  'lava-slime':{w:61,h:23,b:[36,6,60,21],c:4,a:{idle:6,heavy:9,hurt:4,death:4}}, 'hellhound':{w:69,h:23,b:[35,0,64,16],c:4,a:{idle:6,heavy:8,hurt:4,death:4}},
  'ghostfire':{w:67,h:36,b:[41,5,54,32],c:3,a:{idle:6,heavy:7,hurt:4,death:6}}, 'reaper':{w:79,h:48,b:[28,7,62,34],c:8,a:{idle:6,heavy:16,hurt:4,death:4}},
  // the bosses, with their heavy blows; s is their size in the game's battles
  'orc-warlord':{w:52,h:46,b:[14,18,42,42],c:5,s:2,a:{idle:6,heavy:9,hurt:4}},
  'venom-wyrm':{w:109,h:77,b:[27,4,97,77],c:5,s:1,a:{idle:6,heavy:15,hurt:5}},
  'frost-guardian':{w:171,h:116,b:[52,16,133,108],c:9,s:1,a:{idle:6,heavy:16,hurt:7}},
  'fallen-knight':{w:68,h:59,b:[25,29,64,57],c:7,s:2,a:{idle:6,heavy:13,hurt:4}},
  'demon-slime':{w:193,h:147,b:[78,40,170,147],c:10,s:.5,a:{idle:6,heavy:21,hurt:5}},
  'hulkz':{w:89,h:89,b:[12,19,80,89],c:12,s:1,a:{idle:12,heavy:24}},
  'light-valkyrie':{w:209,h:76,b:[120,22,176,76],c:18,s:1,a:{idle:12,heavy:31,hurt:7}}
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
var FX = {'freeze':{w:64,h:64,n:40}, 'status-heal':{w:64,h:64,n:6}, 'status-shield':{w:64,h:64,n:3}, 'status-quick':{w:64,h:64,n:11}};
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

/* ================================================================ the game's battle backgrounds (assets/amg/bg)
   Each land is 192 x 108 pixel layers, back to front, drawn at a whole-pixel scale k so the scene fills its box; units
   stand on the ground line, 25 of the 108 pixels up, as in the game. shift(x) slides the layers apart for parallax. */
var BG = {meadow:6, forest:5, desert:5, winter:6, cavern:5, volcanic:5, city:5, space:6};
// the colour at the top of each sky, which continues it above a scene drawn at a fixed scale
var SKY = {meadow:'#2947b4', forest:'#1a2b24', desert:'#1966c5', winter:'#828fa3', cavern:'#9f7263', volcanic:'#641912', city:'#181e36', space:'#12091c'};
var DEPTH = {meadow:[0, .08, .18, .34, .6, 1], forest:[0, .15, .35, .6, 1], desert:[0, .12, .3, .55, 1], winter:[0, .12, .26, .44, .66, 1],
  cavern:[0, .15, .35, .6, 1], volcanic:[0, .15, .35, .6, 1], city:[0, .15, .35, .6, 1], space:[0, .06, .12, .3, .55, 1]};
function Scene(host, land, o){
  o = o || {};
  this.host = host; this.el = document.createElement('div'); this.el.className = 'bgx'; this.el.setAttribute('aria-hidden', 'true');
  this.layers = []; this.x = 0; this.min = o.min || 2; this.fixed = o.k || 0;
  host.insertBefore(this.el, host.firstChild);
  this.set(land);
}
Scene.prototype.set = function(land){
  if (land === this.land) return;
  this.land = land; this.el.style.backgroundColor = SKY[land];
  var old = this.layers, self = this;
  var wrap = document.createElement('div'); wrap.className = 'bgl';
  this.layers = [];
  for (var i = 0; i < BG[land]; i++){
    var l = document.createElement('i');
    l.style.backgroundImage = 'url("' + BASE + 'bg/' + land + '-' + i + '.png")';
    l._d = DEPTH[land][i];
    wrap.appendChild(l); this.layers.push(l);
  }
  this.el.appendChild(wrap);
  if (old.length){
    var ow = old[0].parentNode; wrap.style.opacity = '0';
    setTimeout(function(){ wrap.style.opacity = '1'; }, 20);
    setTimeout(function(){ ow.remove(); }, 700);
  }
  this.fit();
};
Scene.prototype.fit = function(){
  var h = this.host.clientHeight || 300;
  this.k = this.fixed || Math.max(this.min, Math.ceil(h / 108));
  this.el.style.setProperty('--bk', this.k);
  this.shift(this.x);
};
Scene.prototype.ground = function(){ return 25 * this.k; };
Scene.prototype.shift = function(x){
  this.x = x;
  for (var i = 0; i < this.layers.length; i++) this.layers[i].style.backgroundPositionX = 'calc(50% + ' + Math.round(-x * this.layers[i]._d) + 'px)';
};
var scenes = [];
addEventListener('resize', function(){ scenes.forEach(function(s){ s.fit(); }); });

/* ================================================================ the spells' own effects (assets/amg/vfx), and a sprite that flies */
var VFX = {'absolute-zero-burst':[64, 9], 'blizzard-spikes':[64, 11], 'combust-impact':[48, 10], 'deep-freeze-freeze':[64, 40], 'ember-volley-impact':[64, 8],
  'fireball-impact':[32, 8], 'fireball-projectile':[64, 6], 'flame-vortex-vortex':[64, 5], 'frost-shard-shard':[64, 10], 'frostfire-bolt-impact':[64, 7],
  'frostfire-bolt-projectile':[32, 12], 'frozen-orb-orb':[64, 11], 'ice-lance-impact':[48, 8], 'ice-lance-projectile':[64, 8], 'kindle-flare':[64, 10],
  'meteor-impact':[64, 13], 'searing-brand-brand':[64, 12], 'searing-brand-ignite':[64, 10], 'shatter-impact':[40, 5], 'thermal-shock-impact':[64, 12],
  'thermal-shock-projectile':[64, 6]};
function vfxAt(layer, name, x, y, k, fps, o){
  o = o || {};
  var v = VFX[name], s = v[0], n = v[1], el = document.createElement('i'), frame = 0, W = s * k, loops = o.loops || 1;
  el.className = 'fxs'; el.setAttribute('aria-hidden', 'true');
  el.style.cssText = 'left:' + (x - W / 2) + 'px;top:' + (o.bottom ? y - W : y - W / 2) + 'px;width:' + W + 'px;height:' + W + 'px;' +
    'background-image:url("' + BASE + 'vfx/' + name + '.png");background-size:' + (W * n) + 'px ' + W + 'px';
  layer.appendChild(el);
  var iv = setInterval(function(){
    if (++frame >= n){ if (--loops <= 0){ clearInterval(iv); el.remove(); if (o.done) o.done(); return; } frame = 0; }
    el.style.backgroundPosition = (-frame * W) + 'px 0';
  }, 1000 / (fps || 16));
  return el;
}
/* a looping effect strip carried from a to b; done() runs on a timer, so it lands whether or not frames are drawn */
function fly(layer, src, s, n, k, a, b, ms, done){
  var el = document.createElement('i'), W = s * k, frame = 0;
  el.className = 'fxs'; el.setAttribute('aria-hidden', 'true');
  el.style.cssText = 'left:' + (a.x - W / 2) + 'px;top:' + (a.y - W / 2) + 'px;width:' + W + 'px;height:' + W + 'px;' +
    'background-image:url("' + src + '");background-size:' + (W * n) + 'px ' + W + 'px;transition:transform ' + ms + 'ms cubic-bezier(.45,0,.8,.5)';
  layer.appendChild(el);
  var iv = setInterval(function(){ frame = (frame + 1) % n; el.style.backgroundPosition = (-frame * W) + 'px 0'; }, 70);
  void el.offsetWidth;
  el.style.transform = 'translate(' + (b.x - a.x) + 'px,' + (b.y - a.y) + 'px)';
  setTimeout(function(){ clearInterval(iv); el.remove(); if (done) done(); }, ms);
}
/* stand a sprite on a ground line: its feet at y px from the bottom of its box, the middle of its body at x */
function stand(el, k, gy){
  var m = META[el.dataset.u], b = m.b || [0, 0, m.w, m.h];
  el.style.marginLeft = (-(b[0] + b[2]) / 2 * k) + 'px';
  el.style.marginBottom = (-(m.h - b[3]) * k) + 'px';
  if (gy != null) el.parentNode.style.bottom = gy + 'px';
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
    vfxAt(layer, frost ? 'ice-lance-impact' : 'fireball-impact', c.x, c.y, frost ? 3 : 4, 18);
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
      // Gale's own Fireball, and every third cast an Ice Lance, as the game draws them
      setTimeout(function(){
        var src = frost ? 'ice-lance-projectile' : 'fireball-projectile', v = VFX[src];
        fly(layer, BASE + 'vfx/' + src + '.png', v[0], v[1], 2, {x:from.x + from.w * .5, y:from.top + from.h * .4}, {x:to.x, y:to.y}, 420,
          function(){ hurtFoe(dmg, frost, crit); });
      }, 230);
    },
    priest:function(){
      act(spr('priest'), 'heal', {fps:10});
      var who = ['gale', 'knight', 'slime', 'priest'][Math.floor(Math.random() * 4)];
      setTimeout(function(){
        var c = bodyOf($('.spr', F[who]), arena);
        fxAt(layer, 'status-heal', c.x, c.bottom + 6, 2, 12, {bottom:true});
        pop(layer, c.x, c.top - 4, '+' + Math.round(rnd(10, 24)), 'var(--heal)');
      }, 380);
    },
    knight:function(){
      act(spr('knight'), 'block', {fps:8});
      setTimeout(function(){
        var c = bodyOf($('.spr', F.knight), arena);
        fxAt(layer, 'status-shield', c.x, c.bottom + 6, 2, 10, {bottom:true});
        pop(layer, c.x, c.top - 4, '+' + Math.round(rnd(6, 12)) + ' <small>SHIELD</small>', 'var(--shield)');
      }, 300);
    },
    slime:function(){
      act(spr('slime'), 'attack', {fps:12});
      setTimeout(function(){
        var c = bodyOf($('.spr', F.gale), arena);
        fxAt(layer, 'status-quick', c.x, c.bottom + 6, 2, 16, {bottom:true});
        pop(layer, c.x, c.top - 4, 'QUICK!', 'var(--c-slime)', false, 0);
      }, 360);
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
  var grid = $('.spell-grid', book), head = $('.spell-head', book), say = $('.spell-say', book), bar = $('.cycle i', book);
  var SCH = {fire:['fire','Fire'], frost:['frost','Frost'], both:['both','Fire + Frost']};
  /* The stage: Gale casts the chosen spell with its own effects from the game, at two foes of a land in its school's
     colours: Fire in the Ashen Peaks, Frost in the Frozen Pass, Fire and Frost in the Starfall. */
  var stage = $('.book-r .stage', book), stg = null;
  var LAND = {fire:['volcanic', 'lava-slime', 'hellhound'], frost:['winter', 'ice-lancer', 'ice-templar'], both:['space', 'ghostfire', 'reaper']};
  // proj: what flies; hit: the effect on the target; both: on both foes; big: a larger hit and a shaken stage
  var CAST = {
    'fireball':{proj:'fireball-projectile', hit:'fireball-impact', hk:3, dmg:[22, 28], st:'burn'},
    'combust':{hit:'combust-impact', hk:4, dmg:[60, 80], big:1},
    'kindle':{hit:'kindle-flare', hk:2, both:1, dmg:[8, 12], st:'burn'},
    'ember-volley':{hit:'ember-volley-impact', hk:2, both:1, dmg:[14, 20], st:'burn'},
    'searing-brand':{hit:'searing-brand-brand', then:'searing-brand-ignite', hk:2, dmg:[16, 22], st:'brand'},
    'flame-vortex':{hit:'flame-vortex-vortex', hk:3, loops:3, dmg:[30, 40], st:'burn'},
    'meteor':{hit:'meteor-impact', hk:4, dmg:[120, 150], big:1, both:1},
    'deep-freeze':{hit:'deep-freeze-freeze', hk:2, fps:32, dmg:[6, 8], freeze:1},
    'shatter':{hit:'shatter-impact', hk:4, dmg:[70, 90], big:1},
    'frost-shard':{proj:'frost-shard-shard', hit:'shatter-impact', hk:2, dmg:[10, 14], st:'chill'},
    'blizzard':{hit:'blizzard-spikes', hk:2, loops:2, both:1, dmg:[6, 9], st:'chill'},
    'ice-lance':{proj:'ice-lance-projectile', hit:'ice-lance-impact', hk:3, dmg:[30, 36]},
    'frozen-orb':{hit:'frozen-orb-orb', hk:2, loops:2, above:1, dmg:[8, 12], st:'chill'},
    'absolute-zero':{hit:'absolute-zero-burst', hk:3, both:1, dmg:[10, 14], freeze:1, big:1},
    'thermal-shock':{proj:'thermal-shock-projectile', hit:'thermal-shock-impact', hk:3, dmg:[90, 110], big:1},
    'frostfire-bolt':{proj:'frostfire-bolt-projectile', hit:'frostfire-bolt-impact', hk:3, dmg:[24, 30], st:'burn'}
  };
  function Stage(el){
    this.el = el; this.sc = new Scene(el, 'volcanic', {min:2}); scenes.push(this.sc);
    this.units = document.createElement('div'); this.units.className = 'stage-units'; el.appendChild(this.units);
    this.fx = document.createElement('div'); this.fx.className = 'stage-fx'; el.appendChild(this.fx);
    this.school = null; this.n = 0;
  }
  Stage.prototype.k = function(){ return this.el.clientHeight > 230 ? 3 : 2; };
  Stage.prototype.unit = function(u, x){
    var w = document.createElement('div'); w.className = 'su'; w.style.left = x + '%';
    w.innerHTML = '<i class="spr" data-u="' + u + '" data-k="' + this.k() + '"></i>';
    this.units.appendChild(w);
    var s = spriteIn(w)[0]; stand(s.el, s.k, this.sc.ground());
    return s;
  };
  Stage.prototype.setSchool = function(sch){
    if (sch === this.school) return;
    this.school = sch;
    var L = LAND[sch];
    this.sc.set(L[0]);
    [this.gale].concat(this.foes || []).forEach(function(s){ if (s){ s.dispose(); s.el.parentNode.remove(); } });
    this.gale = this.unit('gale', 18);
    this.foes = [this.unit(L[1], 64), this.unit(L[2], 84)];
  };
  Stage.prototype.cast = function(id, sch){
    this.setSchool(sch);
    var self = this, c = CAST[id], n = ++this.n, g = this.gale;
    act(g, 'cast', {fps:14});
    var targets = c.both ? this.foes : [this.foes[0]];
    function body(s){ return bodyOf(s.el, self.el); }
    function hit(){
      if (n !== self.n) return;
      targets.forEach(function(t, i){
        setTimeout(function(){
          if (n !== self.n) return;
          var b = body(t), x = b.x, y = c.above ? b.top : b.y;
          vfxAt(self.fx, c.hit, x, y, c.hk, c.fps || 16, {loops:c.loops});
          if (c.then) setTimeout(function(){ vfxAt(self.fx, c.then, x, b.y, c.hk, 16); }, 380);
          var d = Math.round(rnd(c.dmg[0], c.dmg[1]));
          pop(self.fx, x, b.top - 4, String(d), /frost|shard|lance|freeze|blizzard|orb|zero|shatter/.test(id) ? 'var(--frost)' : 'var(--fire-2)', !!c.big, rnd(-12, 12));
          if (c.freeze){
            t.paused = true; t.el.classList.add('frozen');
            pop(self.fx, x, b.top - 30, 'FROZEN', 'var(--frost)', false, 0);
            setTimeout(function(){ t.paused = false; t.el.classList.remove('frozen'); }, 1700);
          } else if (!t.paused) act(t, 'hurt', {fps:12});
          if (c.st) pop(self.fx, x + 26, b.top - 26, '<img src="' + BASE + 'icons/' + (c.st === 'brand' ? 'heavy' : c.st) + '.png" alt="">' +
            (c.st === 'burn' ? 'BURN' : c.st === 'chill' ? 'CHILL' : 'BRAND'), c.st === 'chill' ? 'var(--frost)' : 'var(--fire)', false, 8);
        }, i * 140);
      });
      if (c.big){ self.el.classList.remove('shake'); void self.el.offsetWidth; self.el.classList.add('shake'); }
    }
    setTimeout(function(){
      if (n !== self.n) return;
      if (c.proj){
        var a = body(g), b = body(targets[0]), v = VFX[c.proj];
        fly(self.fx, BASE + 'vfx/' + c.proj + '.png', v[0], v[1], v[0] > 40 ? 1 : 2, {x:a.x + a.w * .6, y:a.top + a.h * .45}, {x:b.x, y:b.y}, 460, hit);
      } else hit();
    }, 260);
  };
  if (stage && !reduce) stg = new Stage(stage);
  addEventListener('resize', function(){ if (stg && stg.school){ var s = stg.school; stg.school = null; stg.setSchool(s); } });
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
    if (stg && (user || vis)) stg.cast(s[0], s[2]);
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
  if (stg) stg.setSchool(SPELLS[at][2]);
  if ('IntersectionObserver' in window) new IntersectionObserver(function(es){
    var was = vis; vis = es[0].isIntersecting;
    if (vis && !was && stg){ stg.cast(SPELLS[at][0], SPELLS[at][2]); t0 = performance.now(); }
  }, {threshold:.25}).observe(book);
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
  // each boss in its own land, on the game's battle background for it
  var BOSSES = [
    {u:'orc-warlord', name:'The Orc Warlord', call:'CLEAVING!', contact:5, land:'forest'},
    {u:'frost-guardian', name:'The Frost Guardian', call:'SLAMMING!', contact:9, land:'winter'},
    {u:'fallen-knight', name:'The Fallen Knight', call:'CHANNELING!', contact:7, land:'cavern'}
  ];
  var bi = 0, boss, gale = galeEl._spr, bs = bossEl._spr, scene = new Scene(field, 'forest');
  scenes.push(scene);
  var state = 'idle', tState = 0, windT = 1.7, demo = true, score = 0, best = +(store('amg-duel-best') || 0), life = pips.length, cool = 0, wait = 1.2;
  var running = !reduce; // with reduced motion, nothing moves until the visitor presses Deep Freeze
  if (bestEl) bestEl.textContent = best;
  function onGround(){
    var gy = scene.ground(), gm = META.gale;
    $('.gale-at', duel).style.bottom = (gy - (gm.h - gm.b[3]) * gale.k) + 'px';
    bossAt.style.bottom = (gy - (bs.m.h - bs.m.b[3]) * bs.k) + 'px';
  }
  function setBoss(i){
    boss = BOSSES[i]; bossEl.dataset.u = boss.u;
    bs.u = boss.u; bs.m = META[boss.u];
    var H = field.clientHeight || 340;
    bs.k = clamp(Math.round((H - scene.ground()) * .66 / (bs.m.b[3] - bs.m.b[1])), 1, 6); bossEl.dataset.k = bs.k;
    bs.play('idle', {fps:8});
    scene.set(boss.land); onGround();
    callWho.textContent = boss.name + ' winds up';
  }
  addEventListener('resize', function(){ scene.fit(); setTimeout(onGround, 0); });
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
        bs.at(Math.floor(clamp(p, 0, .999) * (boss.contact - 1)));   // the wind-up only, never the swing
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
  var pin = $('.journey-pin', j), track = $('.road-track', j), party = $$('.road-party .spr', j);
  var pfx = document.createElement('div'); pfx.className = 'pins-fx'; pfx.setAttribute('aria-hidden', 'true'); pin.appendChild(pfx);
  var wide = matchMedia('(min-width:901px)');
  var on = false, stopT = 0, walking = false;
  /* Each land: the game's battle background for it, its boss on the ground line, a small Gale for when there is no road
     (narrow screens), and the blow the boss winds up. As the party walks the road below, each boss it reaches winds up
     its greatest blow and Gale stops it with Deep Freeze, then Shatters the ice; in the Meadow she burns an orc. */
  var lands = $$('.land', j).map(function(card){
    var inn = $('.land-in', card), sc = new Scene(inn, card.dataset.bg, {k:3});
    scenes.push(sc);
    var fx = document.createElement('div'); fx.className = 'land-fx'; card.appendChild(fx);
    var g = document.createElement('div'); g.className = 'boss mini-gale'; g.innerHTML = '<i class="spr" data-u="gale" data-k="3"></i>';
    card.appendChild(g); spriteIn(g);
    var el = $('.boss:not(.mini-gale) .spr', card);
    return {card:card, sc:sc, fx:fx, el:el, s:el._spr, gale:$('.spr', g)._spr, call:card.dataset.call, busy:false, last:-1e9};
  });
  function ground(){
    lands.forEach(function(L){
      // the boss as large as its card allows under the title, never larger than the page asks for
      var m = META[L.s.u], want = +(L.el.dataset.k0 || (L.el.dataset.k0 = L.el.dataset.k)), body = m.b[3] - m.b[1];
      var k = clamp(Math.floor((L.card.clientHeight - L.sc.ground() - 120) / body), 1, want);
      if (k !== L.s.k){ L.el.dataset.k = k; L.s.k = k; L.s.size(); L.s.draw(); }
      stand(L.el, L.s.k, L.sc.ground()); stand(L.gale.el, L.gale.k, L.sc.ground());
    });
  }
  function layout(){
    on = wide.matches && !reduce;
    j.classList.toggle('pinned', on);
    track.style.transform = '';
    scenes.forEach(function(s){ s.fit(); });
    ground();
    if (!on){ j.style.removeProperty('--len'); parallax(); return; }
    var travel = track.scrollWidth - innerWidth + 60;
    j.style.setProperty('--len', (travel + innerHeight * 1.15) + 'px');
    move();
  }
  function parallax(){
    lands.forEach(function(L){
      var r = L.card.getBoundingClientRect();
      L.sc.shift((r.left + r.width / 2 - innerWidth / 2) * .35);
    });
  }
  function move(){
    if (!on){ parallax(); return; }
    var r = j.getBoundingClientRect(), len = j.offsetHeight - innerHeight;
    var p = clamp(-r.top / Math.max(1, len), 0, 1);
    var travel = track.scrollWidth - innerWidth + 60;
    track.style.transform = 'translate3d(' + (-p * travel) + 'px,0,0)';
    parallax();
    if (p > 0 && p < 1){
      if (!walking){ walking = true; party.forEach(function(e){ if (e._spr) e._spr.play('walk', {fps:12}); }); }
      clearTimeout(stopT);
      stopT = setTimeout(function(){ walking = false; party.forEach(function(e){ if (e._spr && e._spr.anim === 'walk') e._spr.play('idle'); }); }, 180);
    }
    // the land the party has reached
    var g = party[0] && party[0].getBoundingClientRect(), gx = g ? g.left + g.width * 2.4 : innerWidth * .3;
    lands.forEach(function(L){
      var c = L.card.getBoundingClientRect();
      if (c.left < gx && c.right > gx) fight(L, true);
    });
  }
  /* the fight in one land */
  function fight(L, road){
    var now = performance.now();
    if (L.busy || now - L.last < 5000) return;
    L.busy = true; L.last = now;
    var caster = road ? party[0]._spr : L.gale, s = L.s, k = s.k, m = META[s.u];
    function from(){ return road ? bodyOf(caster.el, pin) : bodyOf(caster.el, L.card); }
    function at(){ return bodyOf(L.el, road ? pin : L.card); }
    var layer = road ? pfx : L.fx;
    function bolt(src, sz, n, done){
      var a = from(), b = at();
      act(caster, 'cast', {fps:14});
      setTimeout(function(){ fly(layer, src, sz, n, 2, {x:a.x + a.w * .5, y:a.top + a.h * .35}, {x:b.x, y:b.y}, 420, done); }, 200);
    }
    function here(){ return bodyOf(L.el, L.card); }
    if (!L.call){
      // the Meadow: Fireball sets the orc burning, Combust detonates it
      bolt(BASE + 'vfx/fireball-projectile.png', 64, 6, function(){
        var b = here(); vfxAt(L.fx, 'fireball-impact', b.x, b.y, 3, 18);
        pop(L.fx, b.x, b.top - 6, '27', 'var(--fire-2)', false, 10); act(s, 'hurt', {fps:12});
        tag(L, '<img src="' + BASE + 'icons/burn.png" alt="">BURN 2', 'var(--fire)');
        setTimeout(function(){
          act(caster, 'cast', {fps:14});
          var b2 = here(); vfxAt(L.fx, 'combust-impact', b2.x, b2.y, 4, 16);
          pop(L.fx, b2.x, b2.top - 10, 'COMBUST!', 'var(--fire-2)', true, 0);
          s.play('death', {loop:false, fps:9});
          setTimeout(function(){ L.el.classList.add('gone'); }, 900);
          setTimeout(function(){ s.play('idle'); L.el.classList.remove('gone'); L.busy = false; }, 2300);
        }, 1100);
      });
      return;
    }
    // a boss: the wind-up, Deep Freeze, and Shatter
    var c = document.createElement('div'); c.className = 'lcall'; c.innerHTML = '<b>' + L.call + '</b><span><i></i></span>';
    var b0 = here(); c.style.left = b0.x + 'px'; c.style.top = Math.max(150, b0.top - 46) + 'px';
    L.card.appendChild(c);
    s.play('heavy', {fps:1, loop:false}); s.at(0); s.hold = 0;
    var t0 = performance.now(), W = 1500;
    var iv = setInterval(function(){
      var p = clamp((performance.now() - t0) / W, 0, 1);
      $('i', c).style.width = (p * 100) + '%';
      s.at(Math.floor(Math.min(p, .999) * (m.c - 1)));   // the wind-up only: the frame before the blow is its swing
    }, 50);
    setTimeout(function(){
      bolt(BASE + 'vfx/ice-lance-projectile.png', 64, 8, function(){
        clearInterval(iv); c.remove();
        var b = here();
        vfxAt(L.fx, 'deep-freeze-freeze', b.x, b.y, Math.max(2, Math.round(b.h / 64 * 1.1)), 26);
        L.el.classList.add('frozen'); s.paused = true;
        pop(L.fx, b.x, b.top - 8, 'STOPPED!', 'var(--frost)', true, 0);
        setTimeout(function(){
          act(caster, 'cast', {fps:14});
          var b2 = here();
          vfxAt(L.fx, 'shatter-impact', b2.x, b2.y, Math.max(3, Math.round(b2.h / 40)), 14);
          pop(L.fx, b2.x, b2.top - 10, 'SHATTER!', 'var(--frost)', true, 0);
          L.el.classList.remove('frozen'); s.paused = false; s.hold = null;
          if (m.a.hurt) act(s, 'hurt', {fps:11}); else s.play('idle');
          L.card.classList.remove('shake'); void L.card.offsetWidth; L.card.classList.add('shake');
          setTimeout(function(){ L.busy = false; }, 900);
        }, 1500);
      });
    }, W * .5);
  }
  function tag(L, html, color){
    var b = bodyOf(L.el, L.card);
    pop(L.fx, b.x + 30, b.top - 30, html, color, false, 0);
  }
  // narrow screens: no road, so each land fights in place when it is in view
  if ('IntersectionObserver' in window){
    var io = new IntersectionObserver(function(es){
      es.forEach(function(e){ if (!on && !reduce && e.intersectionRatio >= .7) fight(lands.filter(function(L){ return L.card === e.target; })[0], false); });
    }, {threshold:[.7]});
    lands.forEach(function(L){ io.observe(L.card); });
  }
  addEventListener('scroll', function(){ requestAnimationFrame(move); }, {passive:true});
  track.addEventListener('scroll', function(){ requestAnimationFrame(parallax); }, {passive:true});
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
/* ================================================================ shared with keyform.js */
window.AMG = {META:META, FX:FX, Sprite:Sprite, spriteIn:spriteIn, act:act, fxAt:fxAt, pop:pop, centerOf:centerOf, bodyOf:bodyOf,
  BASE:BASE, reduce:reduce, fine:fine, store:store, sess:sess, clamp:clamp, rnd:rnd, $:$, $$:$$, copy:function(text){
    return navigator.clipboard && navigator.clipboard.writeText ? navigator.clipboard.writeText(text).catch(function(){ fallback(text); }) : (fallback(text), Promise.resolve());
  }};

})();
