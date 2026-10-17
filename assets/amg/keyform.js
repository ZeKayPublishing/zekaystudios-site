/* Apprentice Mage Gale: the Steam key request (2026-10-16). One form: on the press page, and in a window over the game
   page, so a creator never has to leave it. The site is only files, so it cannot send mail itself: each request goes
   through FormSubmit (formsubmit.co), a free relay with no account, which emails it to the developer. The first request
   ever sent makes FormSubmit email the developer an Activate link, clicked once; until then a visitor is offered email.
   Loaded after amg.js. */
(function(){
'use strict';
var A = window.AMG;
if (!A) return;
var $ = A.$, $$ = A.$$, BASE = A.BASE;

var TO = 'zain@zekaystudios.com';
var RELAY = 'https://formsubmit.co/ajax/' + TO;
var DRAFT = 'amg-key-draft';
var mount = $('.keyform-mount'), onPress = !!mount;
var KIT = BASE + 'dl/AMG_Press_Kit.zip', CLIPS = onPress ? '#clips' : 'press/#clips';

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
      '<button class="gbtn lg glow-pulse send" type="submit"><img src="' + BASE + 'ui/key.png" alt="">Send my request</button>' +
    '</div>' +
    '<p class="kf-status" role="status" aria-live="polite"></p>' +
  '</form>';
}

function data(form){
  function v(n){ var f = form.elements[n]; return f ? String(f.value || '').trim() : ''; }
  function all(n){ return $$('input[name="' + n + '"]:checked', form).map(function(c){ return c.value; }); }
  var link = v('link');
  if (link && !/^[a-z]+:\/\//i.test(link)) link = 'https://' + link;
  return {name:v('name'), email:v('email'), outlet:v('outlet'), link:link, platform:v('platform'), audience:v('audience'), lang:v('lang'),
    plan:all('plan'), extra:all('extra'), note:v('note'), bot:form.elements.botcheck && form.elements.botcheck.checked};
}
function text(d){
  return ['Steam key request: Apprentice Mage Gale', '',
    'Name: ' + d.name, 'Email: ' + d.email, 'Channel or outlet: ' + d.outlet, 'Link: ' + d.link, 'Platform: ' + d.platform,
    'Audience: ' + (d.audience || 'Not given'), 'Coverage language: ' + (d.lang || 'Not given'),
    'Planning: ' + (d.plan.join(', ') || 'Not sure yet'), 'Also wants: ' + (d.extra.join(', ') || 'None'), '',
    'Message:', d.note || '(none)'].join('\n');
}
function subject(d){ return 'Steam key request: ' + d.outlet + ' (' + d.platform + ')'; }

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
  A.sess(DRAFT, JSON.stringify(o));
}
function restore(form){
  var o; try { o = JSON.parse(A.sess(DRAFT) || 'null'); } catch (e) { o = null; }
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
  btn.innerHTML = '<i class="spr" data-u="gale" data-k="1" data-a="cast"></i>Sending...';
  A.spriteIn(btn);
  status.textContent = 'Sending your request...';
  var ctl = 'AbortController' in window ? new AbortController() : null, timer = setTimeout(function(){ if (ctl) ctl.abort(); }, 15000);
  fetch(RELAY, {
    method:'POST', headers:{'Content-Type':'application/json', 'Accept':'application/json'}, signal:ctl ? ctl.signal : undefined,
    body:JSON.stringify({
      _subject:subject(d), _template:'table', _captcha:'false', _replyto:d.email,
      name:d.name, email:d.email, 'Channel or outlet':d.outlet, 'Link':d.link, 'Platform':d.platform, 'Audience':d.audience || 'Not given',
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
  var party = '<div class="kf-party" aria-hidden="true">' + ['gale', 'priest', 'slime', 'knight'].map(function(u){ return '<i class="spr" data-u="' + u + '" data-k="3"></i>'; }).join('') + '</div>';
  var mailto = 'mailto:' + TO + '?subject=' + encodeURIComponent(subject(d)) + '&body=' + encodeURIComponent(text(d));
  if (how === 'sent'){
    A.sess(DRAFT, '');
    host.innerHTML = '<div class="kf-done">' + party +
      '<p class="eyebrow">Request sent</p><h3>Thank You, ' + esc(d.name.split(' ')[0]) + '!</h3>' +
      '<p>Your request is in the developer\'s inbox. The reply comes to <b>' + esc(d.email) + '</b>.</p>' +
      '<p class="dim">While you wait, everything is ready to use:</p>' +
      '<div class="gbtns"><a class="gbtn sm" href="' + KIT + '" download>The press kit (ZIP)</a><a class="gbtn sm purple" href="' + CLIPS + '">22 gameplay clips</a>' +
      '<a class="gbtn sm purple" href="https://store.steampowered.com/app/5221600/">Play the free demo</a></div></div>';
    cheer(host);
  } else {
    host.innerHTML = '<div class="kf-done mail">' + party +
      (how === 'email' ? '<p class="eyebrow">One step left</p><h3>Send It by Email</h3><p>Your request is written out below. Press the button to open it in your email app, or copy it to <b>' + TO + '</b>.</p>'
        : '<p class="eyebrow">Not sent</p><h3>The Spell Fizzled</h3><p>The request didn\'t go through' + (msg ? ' (' + esc(msg) + ')' : '') + '. Nothing is lost: send it by email instead, or try again.</p>') +
      '<pre>' + esc('To: ' + TO + '\n\n' + text(d)) + '</pre>' +
      '<div class="gbtns"><a class="gbtn sm" href="' + mailto + '">Open it in my email app</a><button class="gbtn sm purple cp" type="button">Copy the request</button>' +
      (how === 'failed' ? '<button class="gbtn sm purple again" type="button">Try again</button>' : '') + '</div></div>';
    $('.cp', host).addEventListener('click', function(){ var b = this; A.copy('To: ' + TO + '\n\n' + text(d)).then(function(){ b.textContent = 'Copied!'; }); });
    var ag = $('.again', host); if (ag) ag.addEventListener('click', function(){ build(host, host.dataset.p || 'k-'); });
    A.spriteIn(host);
  }
  var t = $('h3', host); if (t){ t.setAttribute('tabindex', '-1'); t.focus({preventScroll:true}); }
  host.scrollIntoView({behavior:A.reduce ? 'auto' : 'smooth', block:'nearest'});
}
function cheer(host){
  A.spriteIn(host);
  $$('.kf-party .spr', host).forEach(function(el, i){ setTimeout(function(){ if (el._spr) A.act(el._spr, ['cast', 'heal', 'attack', 'block'][i], {fps:11}); }, 250 + i * 160); });
}

/* the press page: the form in its place */
if (mount){ mount.dataset.p = 'k-'; build(mount, 'k-'); }

/* the game page: the form in a window, opened by every key link */
var dlg = null;
function open(){
  if (!dlg){
    dlg = document.createElement('dialog');
    dlg.className = 'keydlg';
    dlg.setAttribute('aria-labelledby', 'kd-title');
    dlg.innerHTML = '<div class="kd pnl">' +
      '<button class="kd-x" type="button" aria-label="Close">&times;</button>' +
      '<div class="kd-head"><div class="kd-party" aria-hidden="true">' + ['gale', 'priest', 'slime', 'knight'].map(function(u){ return '<i class="spr" data-u="' + u + '" data-k="2"></i>'; }).join('') + '</div>' +
        '<p class="eyebrow ic"><img src="' + BASE + 'ui/key.png" alt="">For creators and press</p><h2 id="kd-title">Request a Steam Key</h2>' +
        '<p>Streamers, YouTubers, writers and press: one short form, straight to the developer.</p></div>' +
      '<div class="kd-body" data-p="d-"></div>' +
      '<p class="kd-more">Need logos, clips or the fact sheet? <a href="press/">Open the press kit</a></p>' +
    '</div>';
    document.body.appendChild(dlg);
    build($('.kd-body', dlg), 'd-');
    A.spriteIn(dlg);
    $('.kd-x', dlg).addEventListener('click', function(){ dlg.close(); });
    dlg.addEventListener('click', function(e){ if (e.target === dlg) dlg.close(); });
    dlg.addEventListener('close', function(){ document.documentElement.classList.remove('dlg-open'); });
  }
  document.documentElement.classList.add('dlg-open');
  if (dlg.showModal) dlg.showModal(); else dlg.setAttribute('open', '');
  var first = $('input:not([type=checkbox])', dlg); if (first && A.fine) first.focus();
}
if (!onPress){
  document.addEventListener('click', function(e){
    var a = e.target.closest && e.target.closest('a[data-key], a[href="press/#key"]');
    if (!a || e.defaultPrevented || e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
    e.preventDefault(); open();
  });
  if (location.hash === '#key') setTimeout(open, 400);
}
window.AMGKey = {open:open};
})();
