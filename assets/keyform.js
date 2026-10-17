/* ZeKay Studios: the Steam key request, on both games' pages (2026-10-16; shared by both games 2026-10-17).
   One form: in its place on a page that holds a .keyform-mount (Apprentice Mage Gale's press page), and in a window over
   any other page, opened by every a[data-key] link. The site is only files, so it cannot send mail itself: each request
   goes through FormSubmit (formsubmit.co), a free relay with no account, which emails it to the developer. The first
   request ever sent makes FormSubmit email the developer an Activate link, clicked once; until then a visitor is offered
   email instead.
   A page names its game on this script's tag:
     data-game        the game's name, in the request and the form's heading
     data-kit         the press kit, offered once a request is sent (a .zip downloads; anything else is a link)
     data-kit-page    where "Open the press kit" goes from the window
     data-more        another page of media, data-more-label its button's words
     data-demo        the free demo on Steam
     data-tab         the section the small key tab at the bottom of the screen scrolls down to
     data-games       instead of data-game, on a page for both games (the studio's home): JSON [{name, kit, demo}];
                      the form then asks which game, and a link's data-key="Game name" chooses it already
   Loaded after site.js; on Apprentice Mage Gale's pages after amg.js too, whose party then cheers in the form. */
(function(){
'use strict';
var C = (document.currentScript && document.currentScript.dataset) || {};
var A = window.AMG || null;   // Apprentice Mage Gale's sprites and look, when its page loaded them
function $(s, r){ return (r || document).querySelector(s); }
function $$(s, r){ return [].slice.call((r || document).querySelectorAll(s)); }
var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
var fine = matchMedia('(pointer:fine)').matches;
function sess(k, v){ try { if (v === undefined) return sessionStorage.getItem(k); sessionStorage.setItem(k, v); } catch (e) { return null; } }
function fallback(text){
  var ta = document.createElement('textarea'); ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
  document.body.appendChild(ta); ta.select(); try { document.execCommand('copy'); } catch (e) {} ta.remove();
}
function copy(text){
  return navigator.clipboard && navigator.clipboard.writeText ? navigator.clipboard.writeText(text).catch(function(){ fallback(text); }) : (fallback(text), Promise.resolve());
}

/* a page for more than one game (the studio's home) lists them in data-games, as JSON [{name, kit, demo}]: the form then
   asks which game, and a key link can name one in its data-key to choose it already */
var GAMES = null;
try { GAMES = !C.game && C.games ? JSON.parse(C.games) : null; } catch (e) { GAMES = null; }
var BOTH = 'Both games';
var GAME = C.game || (GAMES ? GAMES.map(function(g){ return g.name; }).join(' or ') : 'the game');
var TO = 'zain@zekaystudios.com';
var RELAY = 'https://formsubmit.co/ajax/' + TO;
var DRAFT = 'key-draft-' + (GAMES ? 'studio' : GAME.toLowerCase().replace(/[^a-z]+/g, '-'));
var mount = $('.keyform-mount'), onPage = !!mount;

/* each game's own buttons: Apprentice Mage Gale's pixel buttons, or the site's gold ones */
var B = A ? {main:'gbtn', alt:'gbtn purple', row:'gbtns', send:'gbtn lg glow-pulse send', panel:'kd pnl', eyebrow:'eyebrow ic'}
          : {main:'btn', alt:'btn ghost', row:'btns', send:'btn send', panel:'kd kd-site', eyebrow:'eyebrow'};
var KEY_SVG = '<svg class="kicon" viewBox="0 0 24 24" aria-hidden="true"><circle cx="7" cy="12" r="4.3" fill="none" stroke="currentColor" stroke-width="2.4"/>' +
  '<path d="M11.4 12H22M18.5 12v4.2M21.6 12v3.2" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>';
var ICON = A ? '<img src="' + A.BASE + 'ui/key.png" alt="">' : KEY_SVG;
function party(k, cls){
  return A ? '<div class="' + cls + '" aria-hidden="true">' + ['gale', 'priest', 'slime', 'knight'].map(function(u){ return '<i class="spr" data-u="' + u + '" data-k="' + k + '"></i>'; }).join('') + '</div>' : '';
}
function sprites(el){ if (A) A.spriteIn(el); }

var PLATFORMS = ['YouTube', 'Twitch', 'TikTok', 'Kick', 'Instagram', 'Website or magazine', 'Podcast', 'Other'];
var AUDIENCE = ['Under 1,000', '1,000 to 10,000', '10,000 to 100,000', '100,000 to 1 million', 'Over 1 million'];
var PLANS = ['Let\'s Play', 'Stream', 'Review', 'Short videos', 'Article'];
var EXTRAS = ['Raw 1080p gameplay footage', 'An interview with the developer', 'A key for a giveaway'];

function esc(s){ return String(s).replace(/[&<>"']/g, function(c){ return {'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', '\'':'&#39;'}[c]; }); }
function opts(list){ return list.map(function(o){ return '<option>' + esc(o) + '</option>'; }).join(''); }
function checks(name, list){ return list.map(function(o){ return '<label><input type="checkbox" name="' + name + '" value="' + esc(o) + '">' + esc(o) + '</label>'; }).join(''); }
function fld(p, n, label, req, input, hint, full){
  return '<div class="fld' + (full ? ' full' : '') + '"><label for="' + p + n + '">' + label + (req ? ' <i>*</i>' : '') + '</label>' + input +
    (hint ? '<span class="hint">' + hint + '</span>' : '') + '</div>';
}
function formHTML(p){
  return '<form class="kf" novalidate>' +
    '<div class="form-grid">' +
      (GAMES ? fld(p, 'game', 'Which game', true, '<select id="' + p + 'game" name="game" required><option value="">Choose one</option>' +
        opts(GAMES.map(function(g){ return g.name; }).concat(GAMES.length > 1 ? [BOTH] : [])) + '</select>', '', true) : '') +
      fld(p, 'name', 'Your name', true, '<input id="' + p + 'name" name="name" autocomplete="name" required>') +
      fld(p, 'email', 'Email', true, '<input id="' + p + 'email" name="email" type="email" autocomplete="email" required>', 'Where the key should go.') +
      fld(p, 'outlet', 'Channel or outlet', true, '<input id="' + p + 'outlet" name="outlet" required>') +
      fld(p, 'link', 'Link to it', true, '<input id="' + p + 'link" name="link" inputmode="url" placeholder="youtube.com/@yourchannel" required>') +
      fld(p, 'platform', 'Where you publish', true, '<select id="' + p + 'platform" name="platform" required><option value="">Choose one</option>' + opts(PLATFORMS) + '</select>') +
      fld(p, 'audience', 'Audience', false, '<select id="' + p + 'audience" name="audience"><option value="">Prefer not to say</option>' + opts(AUDIENCE) + '</select>') +
      fld(p, 'lang', 'Language of your coverage', false, '<input id="' + p + 'lang" name="lang" placeholder="English">') +
      '<fieldset class="fld"><legend>What are you planning?</legend><div class="checks">' + checks('plan', PLANS) + '</div></fieldset>' +
      '<fieldset class="fld full"><legend>Would you also like</legend><div class="checks">' + checks('extra', EXTRAS) + '</div></fieldset>' +
      fld(p, 'note', 'Anything else', false, '<textarea id="' + p + 'note" name="note" placeholder="A video you\'re proud of, a date you\'d like to cover it by, or anything we should know."></textarea>', '', true) +
      '<label class="trap" aria-hidden="true">Leave this empty <input type="checkbox" name="botcheck" tabindex="-1" autocomplete="off"></label>' +
    '</div>' +
    '<div class="form-foot">' +
      '<p>Your request goes by email to the developer (sent through FormSubmit), and your details are used only to answer you.</p>' +
      '<button class="' + B.send + '" type="submit">' + ICON + 'Send my request</button>' +
    '</div>' +
    '<p class="kf-status" role="status" aria-live="polite"></p>' +
  '</form>';
}

function data(form){
  function v(n){ var f = form.elements[n]; return f ? String(f.value || '').trim() : ''; }
  function all(n){ return $$('input[name="' + n + '"]:checked', form).map(function(c){ return c.value; }); }
  var link = v('link');
  if (link && !/^[a-z]+:\/\//i.test(link)) link = 'https://' + link;
  return {game:v('game') || GAME, name:v('name'), email:v('email'), outlet:v('outlet'), link:link, platform:v('platform'), audience:v('audience'), lang:v('lang'),
    plan:all('plan'), extra:all('extra'), note:v('note'), bot:form.elements.botcheck && form.elements.botcheck.checked};
}
function text(d){
  return ['Steam key request: ' + d.game, '',
    'Name: ' + d.name, 'Email: ' + d.email, 'Channel or outlet: ' + d.outlet, 'Link: ' + d.link, 'Platform: ' + d.platform,
    'Audience: ' + (d.audience || 'Not given'), 'Coverage language: ' + (d.lang || 'Not given'),
    'Planning: ' + (d.plan.join(', ') || 'Not sure yet'), 'Also wants: ' + (d.extra.join(', ') || 'None'), '',
    'Message:', d.note || '(none)'].join('\n');
}
function subject(d){ return 'Steam key request, ' + d.game + ': ' + d.outlet + ' (' + d.platform + ')'; }

function validate(form){
  var first = null;
  $$('[required]', form).forEach(function(f){
    var val = String(f.value || '').trim(), why = '';
    if (!val) why = 'needed';
    else if (f.name === 'email' && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(val)) why = 'check the address';
    var box = f.closest('.fld'), lab = box.querySelector('label,legend');
    box.classList.toggle('bad', !!why); if (lab) lab.setAttribute('data-why', why);
    f.setAttribute('aria-invalid', why ? 'true' : 'false');
    if (why && !first) first = f;
  });
  if (first){ first.focus(); return false; }
  return true;
}

function keep(form){
  var o = {};
  $$('input,select,textarea', form).forEach(function(f){
    if (f.name === 'botcheck' || !f.name) return;
    if (f.type === 'checkbox'){ (o[f.name] = o[f.name] || []); if (f.checked) o[f.name].push(f.value); }
    else o[f.name] = f.value;
  });
  sess(DRAFT, JSON.stringify(o));
}
function restore(form){
  var o; try { o = JSON.parse(sess(DRAFT) || 'null'); } catch (e) { o = null; }
  if (!o) return;
  $$('input,select,textarea', form).forEach(function(f){
    if (!(f.name in o) || f.name === 'botcheck') return;
    if (f.type === 'checkbox') f.checked = o[f.name].indexOf(f.value) >= 0;
    else f.value = o[f.name];
  });
}

function build(host, p){
  host.innerHTML = formHTML(p);
  var form = $('form', host);
  restore(form);
  form.addEventListener('input', function(e){
    keep(form);
    var box = e.target.closest('.fld'); if (box && box.classList.contains('bad')){ box.classList.remove('bad'); e.target.setAttribute('aria-invalid', 'false'); }
  });
  form.addEventListener('change', function(){ keep(form); });
  form.addEventListener('submit', function(e){ e.preventDefault(); send(host, form); });
}

function send(host, form){
  if (form.dataset.busy) return;
  if (!validate(form)) return;
  var d = data(form), status = $('.kf-status', form), btn = $('.send', form);
  if (d.bot) return;
  form.dataset.busy = '1'; btn.disabled = true; host.classList.add('sending');
  btn.innerHTML = A ? '<i class="spr" data-u="gale" data-k="1" data-a="cast"></i>Sending...' : 'Sending...';
  sprites(btn);
  status.textContent = 'Sending your request...';
  var ctl = 'AbortController' in window ? new AbortController() : null, timer = setTimeout(function(){ if (ctl) ctl.abort(); }, 15000);
  fetch(RELAY, {
    method:'POST', headers:{'Content-Type':'application/json', 'Accept':'application/json'}, signal:ctl ? ctl.signal : undefined,
    body:JSON.stringify({
      _subject:subject(d), _template:'table', _captcha:'false', _replyto:d.email,
      Game:d.game, name:d.name, email:d.email, 'Channel or outlet':d.outlet, 'Link':d.link, 'Platform':d.platform, 'Audience':d.audience || 'Not given',
      'Coverage language':d.lang || 'Not given', 'Planning':d.plan.join(', ') || 'Not sure yet', 'Also wants':d.extra.join(', ') || 'None',
      'Message':d.note || '(none)', 'Sent from':location.href.split('#')[0]
    })
  }).then(function(r){ return r.json().catch(function(){ return {}; }).then(function(j){ return {ok:r.ok && (j.success === true || j.success === 'true'), msg:j.message}; }); })
    .then(function(res){
      clearTimeout(timer);
      // before the developer has activated the relay, the request cannot arrive: offer email rather than an error
      if (!res.ok && /activat/i.test(res.msg || '')) done(host, d, 'email');
      else done(host, d, res.ok ? 'sent' : 'failed', res.msg);
    })
    .catch(function(){ clearTimeout(timer); done(host, d, 'failed'); });
}

function done(host, d, how, msg){
  host.classList.remove('sending');
  var mailto = 'mailto:' + TO + '?subject=' + encodeURIComponent(subject(d)) + '&body=' + encodeURIComponent(text(d));
  if (how === 'sent'){
    sess(DRAFT, '');
    var zip = /\.zip(\?|$)/i.test(C.kit || '');
    var links = GAMES
      // the studio's home: each chosen game's press kit and demo
      ? GAMES.filter(function(g){ return d.game === BOTH || g.name === d.game; }).map(function(g){
          return (g.kit ? '<a class="' + B.main + ' sm" href="' + esc(g.kit) + '">' + esc(g.name) + ': press kit</a>' : '') +
            (g.demo ? '<a class="' + B.alt + ' sm" href="' + esc(g.demo) + '">' + esc(g.name) + ': free demo</a>' : '');
        }).join('')
      : (C.kit ? '<a class="' + B.main + ' sm" href="' + esc(C.kit) + '"' + (zip ? ' download' : '') + '>The press kit' + (zip ? ' (ZIP)' : '') + '</a>' : '') +
        (C.more ? '<a class="' + B.alt + ' sm" href="' + esc(C.more) + '">' + esc(C.moreLabel || 'Gameplay clips') + '</a>' : '') +
        (C.demo ? '<a class="' + B.alt + ' sm" href="' + esc(C.demo) + '">Play the free demo</a>' : '');
    host.innerHTML = '<div class="kf-done">' + party(3, 'kf-party') +
      '<p class="eyebrow">Request sent</p><h3>Thank You, ' + esc(d.name.split(' ')[0]) + '!</h3>' +
      '<p>Your request is in the developer\'s inbox. The reply comes to <b>' + esc(d.email) + '</b>.</p>' +
      '<p class="dim">While you wait, everything is ready to use:</p>' +
      '<div class="' + B.row + '">' + links + '</div></div>';
    cheer(host);
  } else {
    host.innerHTML = '<div class="kf-done mail">' + party(3, 'kf-party') +
      (how === 'email' ? '<p class="eyebrow">One step left</p><h3>Send It by Email</h3><p>Your request is written out below. Press the button to open it in your email app, or copy it to <b>' + TO + '</b>.</p>'
        : '<p class="eyebrow">Not sent</p><h3>' + (A ? 'The Spell Fizzled' : 'It Didn\'t Go Through') + '</h3><p>The request didn\'t go through' + (msg ? ' (' + esc(msg) + ')' : '') + '. Nothing is lost: send it by email instead, or try again.</p>') +
      '<pre>' + esc('To: ' + TO + '\n\n' + text(d)) + '</pre>' +
      '<div class="' + B.row + '"><a class="' + B.main + ' sm" href="' + mailto + '">Open it in my email app</a><button class="' + B.alt + ' sm cp" type="button">Copy the request</button>' +
      (how === 'failed' ? '<button class="' + B.alt + ' sm again" type="button">Try again</button>' : '') + '</div></div>';
    $('.cp', host).addEventListener('click', function(){ var b = this; copy('To: ' + TO + '\n\n' + text(d)).then(function(){ b.textContent = 'Copied!'; }); });
    var ag = $('.again', host); if (ag) ag.addEventListener('click', function(){ build(host, host.dataset.p || 'k-'); });
    sprites(host);
  }
  var t = $('h3', host); if (t){ t.setAttribute('tabindex', '-1'); t.focus({preventScroll:true}); }
  host.scrollIntoView({behavior:reduce ? 'auto' : 'smooth', block:'nearest'});
}
function cheer(host){
  if (!A) return;
  A.spriteIn(host);
  $$('.kf-party .spr', host).forEach(function(el, i){ setTimeout(function(){ if (el._spr) A.act(el._spr, ['cast', 'heal', 'attack', 'block'][i], {fps:11}); }, 250 + i * 160); });
}

/* a page with a mount: the form in its place */
if (mount){ mount.dataset.p = 'k-'; build(mount, 'k-'); }

/* any other page: the form in a window, opened by every key link */
var dlg = null;
function open(game){
  if (!dlg){
    dlg = document.createElement('dialog');
    dlg.className = 'keydlg';
    dlg.setAttribute('aria-labelledby', 'kd-title');
    dlg.innerHTML = '<div class="' + B.panel + '">' +
      '<button class="kd-x" type="button" aria-label="Close">&times;</button>' +
      '<div class="kd-head">' + party(2, 'kd-party') +
        '<p class="' + B.eyebrow + '">' + ICON + 'For creators and press</p><h2 id="kd-title">Request a Steam Key</h2>' +
        '<p>Streamers, YouTubers, writers and press: one short form for a key to ' + esc(GAME) + ', straight to the developer.</p></div>' +
      '<div class="kd-body" data-p="d-"></div>' +
      (C.kitPage ? '<p class="kd-more">Need logos, screenshots, clips or the fact sheet? <a href="' + esc(C.kitPage) + '">Open the press kit</a></p>' : '') +
    '</div>';
    document.body.appendChild(dlg);
    build($('.kd-body', dlg), 'd-');
    sprites(dlg);
    $('.kd-x', dlg).addEventListener('click', function(){ dlg.close(); });
    dlg.addEventListener('click', function(e){
      if (e.target === dlg) return dlg.close();
      // a link to a place on this page closes the window on its way there
      var a = e.target.closest && e.target.closest('a[href^="#"]');
      if (a) dlg.close();
    });
    dlg.addEventListener('close', function(){ document.documentElement.classList.remove('dlg-open'); });
  }
  // a link that names its game chooses it already
  var pick = $('select[name="game"]', dlg);
  if (pick && game && [].some.call(pick.options, function(o){ return o.value === game; })){ pick.value = game; keep(pick.form); }
  document.documentElement.classList.add('dlg-open');
  if (dlg.showModal) dlg.showModal(); else dlg.setAttribute('open', '');
  var first = $('input:not([type=checkbox])', dlg); if (first && fine) first.focus();
}
if (!onPage){
  document.addEventListener('click', function(e){
    var a = e.target.closest && e.target.closest('a[data-key], a[href="press/#key"]');
    if (!a || e.defaultPrevented || e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
    e.preventDefault(); open(a.getAttribute('data-key'));
  });
  if (location.hash === '#key') setTimeout(open, 400);
}

/* the small key tab at the bottom of the screen: it takes the reader all the way down to the key request, and steps
   aside while that section is on screen */
(function(){
  var target = C.tab && $(C.tab);
  if (!target) return;
  var tab = document.createElement('a');
  tab.className = 'keytab' + (A ? ' gbtn' : '');   // on Apprentice Mage Gale's pages, the game's own gold button
  tab.href = C.tab;
  tab.innerHTML = ICON + '<span>Request a review key</span>';
  document.body.appendChild(tab);
  var ready = false, near = false;
  function show(){ tab.classList.toggle('up', ready && !near); }
  setTimeout(function(){ ready = true; show(); }, reduce ? 0 : 900);
  if ('IntersectionObserver' in window){
    new IntersectionObserver(function(es){ near = es[0].isIntersecting; show(); }, {threshold:.25}).observe(target);
  }
  tab.addEventListener('click', function(e){
    e.preventDefault();
    var navH = (($('.nav') || {}).offsetHeight || 0) + 12;
    window.scrollTo({top:target.getBoundingClientRect().top + window.pageYOffset - navH, behavior:reduce ? 'auto' : 'smooth'});
    // when it arrives, the way to a key shines once
    var cue = $('a[data-key], a[href="press/#key"], .keyform-mount', target);
    if (cue){
      cue.classList.remove('kt-cue');
      setTimeout(function(){ cue.classList.add('kt-cue'); setTimeout(function(){ cue.classList.remove('kt-cue'); }, 1900); }, reduce ? 0 : 750);
    }
  });
})();

window.ZKKey = {open:open};
})();
