(function () {
  'use strict';
  var d = document;
  d.documentElement.classList.add('js');
  var $ = function (s, r) { return (r || d).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || d).querySelectorAll(s)); };
  var el = function (tag, cls, text) {
    var n = d.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  };

  /* Fig. 1: the request trace */
  var spans = {};
  try { spans = JSON.parse($('#spans').textContent); } catch (e) { spans = {}; }
  var panel = $('#trace-d');
  var buttons = $$('.sp');
  buttons.forEach(function (b, i) { b.style.setProperty('--i', i); });

  function openProject(name) {
    var row = d.getElementById('p-' + name);
    if (!row) return;
    setLang(null);
    row.open = true;
    row.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
  }

  function show(id) {
    var s = spans[id];
    if (!s || !panel) return;
    buttons.forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.span === id)); });
    panel.textContent = '';
    panel.appendChild(el('p', 'td-k', s.layer));
    panel.appendChild(el('h3', 'td-t', s.op));
    var list = el('div', 'td-l');
    s.items.forEach(function (it) {
      var item = el('div', 'td-i');
      var meta = el('p', 'td-m');
      meta.appendChild(el('span', 'tg ' + (it.k === 'work' ? 'tg-w' : 'tg-r'), it.k));
      if (it.k === 'work') {
        meta.appendChild(el('b', null, it.who));
        meta.appendChild(el('span', null, it.role + ', ' + it.when));
      } else {
        meta.appendChild(el('b', null, it.name));
        meta.appendChild(el('span', null, it.cat));
      }
      item.appendChild(meta);
      item.appendChild(el('p', 'td-x', it.text));
      if (it.k === 'repo') {
        var acts = el('p', 'td-a');
        var a = el('a', null, 'Open in the index');
        a.href = '#p-' + it.name;
        a.addEventListener('click', function (ev) { ev.preventDefault(); openProject(it.name); });
        var g = el('a', null, 'Source');
        g.href = it.src; g.rel = 'noopener';
        acts.appendChild(a); acts.appendChild(g);
        item.appendChild(acts);
      }
      list.appendChild(item);
    });
    panel.appendChild(list);
  }
  buttons.forEach(function (b) {
    b.addEventListener('click', function () { show(b.dataset.span); });
  });
  show('api');

  /* Fig. 2: language filter for the index */
  var segs = $$('.seg');
  var rows = $$('.pj');
  var reset = $('#reset');
  var segWrap = $('.segs');
  function setLang(lang) {
    segs.forEach(function (s) { s.setAttribute('aria-pressed', String(s.dataset.lang === lang)); });
    if (segWrap) segWrap.classList.toggle('on', !!lang);
    rows.forEach(function (r) { r.hidden = !!lang && r.dataset.lang !== lang; });
    if (reset) reset.hidden = !lang;
  }
  segs.forEach(function (s) {
    s.addEventListener('click', function () { setLang(s.getAttribute('aria-pressed') === 'true' ? null : s.dataset.lang); });
  });
  if (reset) reset.addEventListener('click', function () { setLang(null); });

  /* Diagrams load when a row is first opened, inline so they take the page's type */
  function loadDiagram(row) {
    var fig = $('.pj-fig', row);
    if (!fig || fig.dataset.done) return;
    fig.dataset.done = '1';
    fetch(fig.dataset.diagram).then(function (r) { return r.ok ? r.text() : Promise.reject(); }).then(function (txt) {
      var doc = new DOMParser().parseFromString(txt, 'image/svg+xml');
      var svg = doc.documentElement;
      if (!svg || svg.nodeName.toLowerCase() !== 'svg') return Promise.reject();
      $$('script,foreignObject', svg).forEach(function (n) { n.remove(); });
      svg.setAttribute('role', 'img');
      fig.insertBefore(d.importNode(svg, true), fig.firstChild);
    }).catch(function () {
      var img = new Image();
      img.src = fig.dataset.diagram; img.alt = 'Architecture diagram'; img.width = 640; img.height = 360;
      fig.insertBefore(img, fig.firstChild);
    });
  }
  rows.forEach(function (r) {
    r.addEventListener('toggle', function () { if (r.open) loadDiagram(r); });
    if (r.open) loadDiagram(r);
  });
  if (location.hash.indexOf('#p-') === 0) {
    var target = d.getElementById(location.hash.slice(1));
    if (target) target.open = true;
  }

  /* Copy email */
  $$('.copy').forEach(function (b) {
    b.addEventListener('click', function () {
      var done = function () { var t = b.textContent; b.textContent = 'Copied'; setTimeout(function () { b.textContent = t; }, 1400); };
      if (navigator.clipboard) navigator.clipboard.writeText(b.dataset.copy).then(done, function () {});
    });
  });

  /* Current section in the nav */
  var links = $$('.top nav a');
  if ('IntersectionObserver' in window && links.length) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        links.forEach(function (a) {
          if (a.getAttribute('href') === '#' + en.target.id) a.setAttribute('aria-current', 'true');
          else a.removeAttribute('aria-current');
        });
      });
    }, { rootMargin: '-30% 0px -60% 0px' });
    $$('main section[id]').forEach(function (s) { io.observe(s); });
  }
})();
