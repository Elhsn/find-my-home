(function () {
  'use strict';
  /* Put the real WhatsApp number here (digits only, with country code) once it exists.
     While it is empty, WhatsApp buttons open WhatsApp with the message ready and let the person pick the chat. */
  var WHATSAPP_NUMBER = '';

  var html = document.documentElement;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var store = {
    get: function (k) { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } },
    set: function (k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  };
  function lang() { return html.lang === 'en' ? 'en' : 'ar'; }
  function pick(ar, en) { return lang() === 'en' ? en : ar; }

  /* ---------- language ---------- */
  function applyLang(l) {
    html.lang = l;
    html.dir = l === 'ar' ? 'rtl' : 'ltr';
    $$('[data-ar]').forEach(function (el) { el.textContent = el.getAttribute('data-' + l); });
    $$('[data-ph-ar]').forEach(function (el) { el.setAttribute('placeholder', el.getAttribute('data-ph-' + l)); });
    $$('[data-label-ar]').forEach(function (el) { el.setAttribute('aria-label', el.getAttribute('data-label-' + l)); });
    var t = document.body.getAttribute('data-title-' + l);
    if (t) document.title = t;
    waLinks();
    document.dispatchEvent(new CustomEvent('langchange'));
  }
  function initLang() {
    var q = /[?&]lang=(ar|en)/.exec(location.search);
    var l = q ? q[1] : (store.get('fmh-lang') || 'ar');
    if (q) store.set('fmh-lang', l);
    applyLang(l);
    $$('.langbtn').forEach(function (b) {
      b.addEventListener('click', function () {
        var n = lang() === 'ar' ? 'en' : 'ar';
        store.set('fmh-lang', n);
        applyLang(n);
      });
    });
  }

  /* ---------- whatsapp ---------- */
  function waUrl(text) {
    return 'https://wa.me/' + WHATSAPP_NUMBER + '?text=' + encodeURIComponent(text);
  }
  function waLinks() {
    $$('a[data-wa]').forEach(function (a) {
      var txt = a.getAttribute('data-wa-text-' + lang()) ||
        pick('السلام عليكم، أريد البدء في طلب بحث عن سكن.', 'Hello, I would like to start a home search request.');
      a.href = waUrl(txt);
      a.target = '_blank';
      a.rel = 'noopener';
    });
  }

  /* ---------- nav ---------- */
  function initNav() {
    var b = $('.menubtn'), n = $('.nav');
    if (!b || !n) return;
    b.addEventListener('click', function () {
      var o = n.classList.toggle('open');
      b.setAttribute('aria-expanded', o ? 'true' : 'false');
    });
  }

  /* ---------- helpers ---------- */
  function toLatinDigits(s) {
    return String(s || '').replace(/[\u0660-\u0669]/g, function (d) { return d.charCodeAt(0) - 1632; })
      .replace(/[\u06F0-\u06F9]/g, function (d) { return d.charCodeAt(0) - 1776; });
  }
  function validPhone(v) { return /^\d{10}$/.test(toLatinDigits(v).replace(/[\s\-]/g, '')); }
  function setErr(input, on) {
    input.classList.toggle('err', !!on);
    if (input.type !== 'checkbox') input.setAttribute('aria-invalid', on ? 'true' : 'false');
    var e = input.parentNode.querySelector('.errtxt');
    if (e) e.classList.toggle('show', !!on);
  }
  function selText(sel) {
    var o = sel.options[sel.selectedIndex];
    if (!o || !o.value) return null;
    return { ar: o.getAttribute('data-ar'), en: o.getAttribute('data-en') };
  }
  function val(d, ar, en) {
    return d ? '<span>' + d[lang()] + '</span>' : '<span class="phv">' + pick(ar, en) + '</span>';
  }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function txt(s, ar, en) {
    return s ? '<span class="num-safe" dir="auto">' + esc(s) + '</span>' : '<span class="phv">' + pick(ar, en) + '</span>';
  }

  /* ---------- brief (request form) ---------- */
  var KEYS = ['area', 'moveIn', 'budgetFrom', 'budgetTo', 'notes', 'name', 'phone'];
  var SELS = ['bedrooms', 'furnished', 'distance', 'parking', 'floor', 'view', 'channel', 'besttime'];

  function readBrief() {
    var b = store.get('fmh-brief') || {};
    b.features = b.features || [];
    return b;
  }
  function budgetText(b) {
    var f = b.budgetFrom, t = b.budgetTo;
    if (f && t) return f + ' - ' + t;
    if (t) return pick('حتى ', 'Up to ') + t;
    if (f) return pick('من ', 'From ') + f;
    return '';
  }
  function featureLabels(b) {
    var out = [];
    $$('.chip[data-feature]').forEach(function (c) {
      if (b.features.indexOf(c.getAttribute('data-feature')) > -1) out.push(c.querySelector('.' + lang()).textContent.trim());
    });
    return out.join(pick('، ', ', '));
  }

  function initTease() {
    var f = $('#tease'); if (!f) return;
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      var b = readBrief();
      b.area = f.area.value.trim();
      b.budgetTo = f.budget.value.trim();
      var o = selText(f.bedrooms); b.bedrooms = o;
      store.set('fmh-brief', b);
      location.href = 'request.html';
    });
  }

  function initRequest() {
    var form = $('#brief'); if (!form) return;
    var steps = $$('.step', form), bar = $$('.pstep');
    var b = readBrief();
    KEYS.forEach(function (k) { if (form.elements[k] && b[k]) form.elements[k].value = b[k]; });
    SELS.forEach(function (k) {
      var s = form.elements[k]; if (s && b[k] && b[k].v !== undefined) s.value = b[k].v;
      else if (s && b[k]) { for (var i = 0; i < s.options.length; i++) if (s.options[i].getAttribute('data-en') === b[k].en) s.selectedIndex = i; }
    });
    $$('.chip[data-feature]').forEach(function (c) {
      c.setAttribute('aria-pressed', b.features.indexOf(c.getAttribute('data-feature')) > -1 ? 'true' : 'false');
      c.addEventListener('click', function () {
        c.setAttribute('aria-pressed', c.getAttribute('aria-pressed') === 'true' ? 'false' : 'true');
        sum();
      });
    });
    $$('.chip[data-pet]').forEach(function (c) {
      c.setAttribute('aria-pressed', (b.pets || 'any') === c.getAttribute('data-pet') ? 'true' : 'false');
      c.addEventListener('click', function () {
        $$('.chip[data-pet]').forEach(function (x) { x.setAttribute('aria-pressed', x === c ? 'true' : 'false'); });
      });
    });

    function collect() {
      var o = readBrief();
      KEYS.forEach(function (k) { if (form.elements[k]) o[k] = form.elements[k].value.trim(); });
      SELS.forEach(function (k) { if (form.elements[k]) o[k] = selText(form.elements[k]); });
      o.features = $$('.chip[data-feature]').filter(function (c) { return c.getAttribute('aria-pressed') === 'true'; })
        .map(function (c) { return c.getAttribute('data-feature'); });
      var p = $('.chip[data-pet][aria-pressed=true]'); o.pets = p ? p.getAttribute('data-pet') : 'any';
      return o;
    }
    function sum() {
      var o = collect();
      $$('[data-sum]').forEach(function (el) {
        var k = el.getAttribute('data-sum'), h = '';
        if (k === 'area') h = txt(o.area, '[المنطقة]', '[area]');
        else if (k === 'budget') h = o.budgetFrom || o.budgetTo ? '<span class="num" dir="ltr">' + esc(budgetText(o)) + '</span>' : '<span class="phv num">[0,000 - 0,000]</span>';
        else if (k === 'beds') h = val(o.bedrooms, '[عدد]', '[n]');
        else if (k === 'movein') h = o.moveIn ? '<span class="num">' + esc(o.moveIn) + '</span>' : '<span class="phv num">[00/00/0000]</span>';
        else if (k === 'bedsmove') h = (o.bedrooms ? '<span>' + o.bedrooms[lang()] + '</span>' : '<span class="phv">' + pick('[عدد]', '[n]') + '</span>') + ' · ' + (o.moveIn ? '<span class="num">' + esc(o.moveIn) + '</span>' : '<span class="phv num">[00/00/0000]</span>');
        else if (k === 'features') { var f = featureLabels(o); h = f ? '<span>' + esc(f) + '</span>' : '<span class="phv">' + pick('[المواصفات]', '[features]') + '</span>'; }
        el.innerHTML = h;
      });
    }
    function show(n, scroll) {
      steps.forEach(function (s) { s.hidden = Number(s.getAttribute('data-step')) !== n; });
      bar.forEach(function (p, i) {
        p.classList.toggle('on', i + 1 === n); p.classList.toggle('done', i + 1 < n);
        if (i + 1 === n) p.setAttribute('aria-current', 'step'); else p.removeAttribute('aria-current');
      });
      var ss=$('#side-sum'); if(ss) ss.hidden = n===1;
      sum();
      history.replaceState(null, '', '#step-' + n);
      if (scroll) { window.scrollTo({ top: 0 }); }
    }
    form.addEventListener('input', sum);
    form.addEventListener('change', sum);
    document.addEventListener('langchange', sum);

    $$('[data-go]').forEach(function (a) {
      a.addEventListener('click', function (e) {
        e.preventDefault();
        var to = Number(a.getAttribute('data-go'));
        if (to === 2 && !checkStep1()) return;
        show(to, true);
      });
    });
    function checkStep1() {
      var a = form.elements.area, bad = !a.value.trim();
      setErr(a, bad); if (bad) a.focus();
      return !bad;
    }
    function checkStep3() {
      var ok = true, f = form.elements;
      var first = null;
      [['name', !f.name.value.trim()], ['phone', !validPhone(f.phone.value)]].forEach(function (c) {
        setErr(f[c[0]], c[1]); if (c[1]) { ok = false; first = first || f[c[0]]; }
      });
      var c = f.consent; var bad = !c.checked; setErr(c, bad);
      var ce = $('#consent-err'); if (ce) ce.classList.toggle('show', bad);
      if (bad) { ok = false; first = first || c; }
      if (first) first.focus();
      return ok;
    }
    ['area', 'name', 'phone'].forEach(function (k) {
      form.elements[k].addEventListener('input', function () { setErr(form.elements[k], false); });
    });
    $('#save-later').addEventListener('click', function () {
      store.set('fmh-brief', collect());
      $('#saved').classList.add('show');
    });
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (!checkStep3()) return;
      var o = collect();
      o.submittedAt = new Date().toISOString();
      store.set('fmh-brief', o);
      location.href = 'received.html';
    });
    var h = /#step-([123])/.exec(location.hash);
    show(h ? Number(h[1]) : 1, false);
  }

  /* ---------- received ---------- */
  function briefMessage(b) {
    var l = lang(), L = [];
    var T = function (ar, en) { return l === 'en' ? en : ar; };
    L.push(T('السلام عليكم، هذا ملخص طلب البحث عن سكن:', 'Hello, this is my home search brief:'));
    if (b.area) L.push(T('المنطقة: ', 'Area: ') + b.area);
    var bt = budgetText(b); if (bt) L.push(T('ميزانية الإيجار السنوي: ', 'Annual rent budget: ') + bt);
    if (b.bedrooms) L.push(T('غرف النوم: ', 'Bedrooms: ') + b.bedrooms[l]);
    if (b.moveIn) L.push(T('تاريخ الانتقال: ', 'Move-in: ') + b.moveIn);
    if (b.furnished) L.push(T('مفروش: ', 'Furnished: ') + b.furnished[l]);
    var f = featureLabels(b); if (f) L.push(T('المواصفات: ', 'Features: ') + f);
    if (b.notes) L.push(T('ملاحظات: ', 'Notes: ') + b.notes);
    if (b.name) L.push(T('الاسم: ', 'Name: ') + b.name);
    if (b.channel) L.push(T('قناة التواصل المفضلة: ', 'Preferred channel: ') + b.channel[l]);
    if (b.besttime) L.push(T('أفضل وقت: ', 'Best time: ') + b.besttime[l]);
    return L.join('\n');
  }
  function initReceived() {
    var box = $('#brief-sum'); if (!box) return;
    var a = $('#wa-brief');
    function render() {
      var b = readBrief();
      $$('[data-sum]', box).forEach(function (el) {
        var k = el.getAttribute('data-sum'), h = '';
        if (k === 'area') h = txt(b.area, '[المنطقة]', '[area]');
        else if (k === 'budget') h = (b.budgetFrom || b.budgetTo) ? '<span class="num">' + esc(budgetText(b)) + '</span>' : '<span class="phv num">[0,000 - 0,000]</span>';
        else if (k === 'beds') h = val(b.bedrooms, '[عدد]', '[n]');
        else if (k === 'movein') h = b.moveIn ? '<span class="num">' + esc(b.moveIn) + '</span>' : '<span class="phv num">[00/00/0000]</span>';
        el.innerHTML = h;
      });
      if (a) { a.setAttribute('data-wa-text-ar', briefMessage(b)); a.setAttribute('data-wa-text-en', briefMessage(b)); waLinks(); }
    }
    render();
    document.addEventListener('langchange', render);
    $$('a[data-wa-brief]').forEach(function (x) { x.id = x.id || 'wa-brief'; });
  }

  /* ---------- viewing ---------- */
  function initViewing() {
    var form = $('#viewing'); if (!form) return;
    var v = store.get('fmh-viewing') || {};
    function single(group, key) {
      var items = $$(group);
      items.forEach(function (x) {
        x.addEventListener('click', function () {
          items.forEach(function (y) { y.setAttribute('aria-pressed', y === x ? 'true' : 'false'); });
          v[key] = { ar: x.getAttribute('data-ar-v'), en: x.getAttribute('data-en-v'), k: x.getAttribute('data-k') };
          var e = x.closest('.fld').querySelector('.errtxt'); if (e) e.classList.remove('show');
        });
      });
    }
    single('.vt', 'type'); single('.slot[data-day]', 'day'); single('.slot[data-time]', 'time');
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var miss = false;
      [['type', '.vt'], ['day', '.slot[data-day]'], ['time', '.slot[data-time]']].forEach(function (c) {
        var any = $$(c[1]).some(function (x) { return x.getAttribute('aria-pressed') === 'true'; });
        var holder = $(c[1]).closest('.fld'); var er = holder.querySelector('.errtxt');
        if (er) er.classList.toggle('show', !any);
        if (!any) miss = true;
      });
      if (miss) return;
      v.notes = form.elements.notes.value.trim();
      store.set('fmh-viewing', v);
      location.href = 'viewing-confirmed.html';
    });
  }
  function initConfirmed() {
    var box = $('#vc'); if (!box) return;
    var v = store.get('fmh-viewing') || {};
    function render() {
      var map = { day: v.day, time: v.time, type: v.type };
      $$('[data-v]', box).forEach(function (el) {
        var k = el.getAttribute('data-v'), d = map[k];
        if (k === 'time') el.innerHTML = d ? '<span class="num">' + esc(d[lang()]) + '</span>' : '<span class="phv num">[00:00]</span>';
        else el.innerHTML = d ? '<span>' + esc(d[lang()]) + '</span>' : '<span class="phv">' + pick(k === 'day' ? '[اليوم]' : '[النوع]', k === 'day' ? '[day]' : '[type]') + '</span>';
      });
    }
    render(); document.addEventListener('langchange', render);
    var c = $('#cal'); if (c) c.addEventListener('click', function () { $('#cal-note').classList.add('show'); });
  }

  /* ---------- contact ---------- */
  function initContact() {
    var f = $('#msg'); if (!f) return;
    ['name', 'phone', 'message'].forEach(function (k) { f.elements[k].addEventListener('input', function () { setErr(f.elements[k], false); }); });
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      var el = f.elements, bad = [['name', !el.name.value.trim()], ['phone', !validPhone(el.phone.value)], ['message', !el.message.value.trim()]], first = null;
      bad.forEach(function (c) { setErr(el[c[0]], c[1]); if (c[1] && !first) first = el[c[0]]; });
      if (first) { first.focus(); return; }
      var a = $('#wa-msg');
      var t = pick('السلام عليكم، أنا ', 'Hello, I am ') + el.name.value.trim() + '.\n' + el.message.value.trim();
      a.setAttribute('data-wa-text-ar', t); a.setAttribute('data-wa-text-en', t); waLinks();
      f.hidden = true; $('#msg-done').hidden = false;
    });
  }
  function initFaq() {
    $$('details.q').forEach(function (d) {
      d.addEventListener('toggle', function () { });
    });
    if (location.hash === '#faq') { var f = $('details.q'); if (f) f.open = true; }
  }

  /* ---------- states ---------- */
  function initStates() {
    var n = $('#notify'); if (!n) return;
    n.addEventListener('click', function () { $('#notify-done').classList.add('show'); n.disabled = true; });
  }
  function initGallery() {
    var th = $$('.thumbs button'), main = $('#main-ph'); if (!th.length) return;
    var w = $('#watch'); if (w) w.addEventListener('click', function () { th[th.length - 1].click(); });
    th.forEach(function (b) {
      b.addEventListener('click', function () {
        th.forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
        main.querySelector('.lbl.ar').textContent = b.getAttribute('data-ar-l');
        main.querySelector('.lbl.en').textContent = b.getAttribute('data-en-l');
      });
    });
  }

  initLang(); initNav(); initTease(); initRequest(); initReceived(); initViewing(); initConfirmed(); initContact(); initFaq(); initStates(); initGallery();
})();
