/* ZeKay Studios: the studio's home page only, loaded after site.js. The two worlds' life: each leans toward the
   pointer, wakes into its gameplay when looked at, and carries its own particles (For Our King: motes of light and
   slow clouds; Apprentice Mage Gale: twinkling pixel stars); and the days left until each game comes out. */
(function(){
'use strict';
var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
var pointer = matchMedia('(hover:hover) and (pointer:fine)').matches;
var worlds = [].slice.call(document.querySelectorAll('.world'));
function rnd(a, b){ return a + Math.random() * (b - a); }

/* days left, counted up once */
[].forEach.call(document.querySelectorAll('[data-days]'), function(el){
  var left = Math.ceil((new Date(el.getAttribute('data-days') + 'T00:00:00') - new Date()) / 864e5);
  if (left <= 0){ el.textContent = 'Out now'; return; }
  var b = el.querySelector('b');
  if (reduce){ b.textContent = left; return; }
  var t0 = performance.now() + 900;
  (function run(now){
    var p = Math.max(0, Math.min((now - t0) / 1300, 1)), k = 1 - Math.pow(1 - p, 3);
    b.textContent = Math.round(left * k);
    if (p < 1) requestAnimationFrame(run);
  })(performance.now());
});

/* each world's own particles */
worlds.forEach(function(w){
  var fx = w.querySelector('.w-fx');
  if (!fx || reduce) return;
  var amg = w.classList.contains('amg'), i, s;
  if (amg){
    var tones = ['#FFE445', '#FFFFFF', '#DEC4FF', '#B68CFF'];
    for (i = 0; i < 26; i++){
      s = document.createElement('i'); s.className = 'spk';
      s.style.cssText = '--x:' + rnd(2, 98) + '%;--y:' + rnd(3, 62) + '%;--s:' + Math.round(rnd(2, 5)) * 3 + 'px;--c:' + tones[i % 4] +
        ';--d:' + rnd(2.4, 5.2).toFixed(2) + 's;--t:' + rnd(0, 5).toFixed(2) + 's';
      fx.appendChild(s);
    }
  } else {
    for (i = 0; i < 22; i++){
      s = document.createElement('i'); s.className = 'mote';
      s.style.cssText = '--x:' + rnd(0, 100) + '%;--s:' + rnd(3, 8).toFixed(1) + 'px;--dx:' + rnd(-60, 60).toFixed(0) + 'px;--d:' +
        rnd(9, 18).toFixed(1) + 's;--t:' + (-rnd(0, 18)).toFixed(1) + 's';
      fx.appendChild(s);
    }
    for (i = 0; i < 3; i++){
      s = document.createElement('i'); s.className = 'cloud';
      s.style.cssText = '--y:' + rnd(4, 26) + '%;--w:' + rnd(180, 320).toFixed(0) + 'px;--d:' + rnd(70, 110).toFixed(0) + 's;--t:' + (-rnd(0, 90)).toFixed(0) + 's';
      fx.appendChild(s);
    }
  }
});

/* leaning toward the pointer, and the gameplay waking when a world is looked at (with a mouse only: phones keep the art) */
if (pointer && !reduce){
  worlds.forEach(function(w){
    var play = w.querySelector('.w-play'), over = false, timer = 0;
    function wake(){ if (over && play.complete && play.naturalWidth) w.classList.add('live'); }
    w.addEventListener('pointermove', function(e){
      var r = w.getBoundingClientRect();
      w.style.setProperty('--mx', (((e.clientX - r.left) / r.width) - .5) * 2);
      w.style.setProperty('--my', (((e.clientY - r.top) / r.height) - .5) * 2);
    });
    w.addEventListener('pointerenter', function(){
      over = true;
      if (play && !play.getAttribute('src')){ play.addEventListener('load', wake); play.src = play.getAttribute('data-src'); }
      clearTimeout(timer); timer = setTimeout(wake, 450);
    });
    w.addEventListener('pointerleave', function(){
      over = false; clearTimeout(timer); w.classList.remove('live');
      w.style.setProperty('--mx', 0); w.style.setProperty('--my', 0);
    });
  });
}

/* the worlds sink a little slower than the page as it scrolls */
var box = document.querySelector('.worlds'), tick = false;
if (box && !reduce){
  addEventListener('scroll', function(){
    if (tick) return; tick = true;
    requestAnimationFrame(function(){ box.style.setProperty('--sy', Math.min(scrollY, innerHeight) * .22 + 'px'); tick = false; });
  }, {passive:true});
}
})();
