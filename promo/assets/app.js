/* PaperKit website interactions. Content is visible without JS;
   the body.js class gates the reveal animation so nothing hides if scripts fail. */
(function () {
  'use strict';
  document.body.classList.add('js');

  /* Nav: frosted after scrolling past the top */
  var nav = document.querySelector('.nav');
  function onScroll() {
    if (nav) nav.classList.toggle('nav--solid', window.scrollY > 40);
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* Mobile menu */
  var burger = document.querySelector('.nav__burger');
  var links = document.querySelector('.nav__links');
  if (burger && links) {
    burger.addEventListener('click', function () {
      var open = links.classList.toggle('open');
      burger.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
    links.addEventListener('click', function (e) {
      if (e.target.tagName === 'A') links.classList.remove('open');
    });
  }

  /* One reveal system */
  var revealEls = document.querySelectorAll('[data-reveal]');
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if ('IntersectionObserver' in window && revealEls.length && !reduced) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
    revealEls.forEach(function (el) { io.observe(el); });
  } else {
    revealEls.forEach(function (el) { el.classList.add('in'); });
  }

  /* Hero: poster paints instantly; the video downloads in the background, then swaps in */
  var hero = document.getElementById('hero');
  if (hero && !reduced) {
    var v = hero.querySelector('.hero__video');
    if (v) {
      var start = function () {
        var trySrc = function (src, alt) {
          if (!src) { if (alt) trySrc(alt, null); return; }
          v.src = src;
          v.addEventListener('error', function () { v.removeAttribute('src'); if (alt) trySrc(alt, null); }, { once: true });
          v.addEventListener('canplay', function () {
            var p = v.play();
            if (p && p.then) p.then(function () { hero.classList.add('hero--video'); }).catch(function () {});
            else hero.classList.add('hero--video');
          }, { once: true });
          v.load();
        };
        trySrc(v.dataset.src, v.dataset.srcAlt);
      };
      if ('requestIdleCallback' in window) requestIdleCallback(start, { timeout: 2500 });
      else window.addEventListener('load', function () { setTimeout(start, 600); });
    }
  }

  /* Download toast */
  var toast = document.getElementById('toast');
  if (toast) {
    document.querySelectorAll('[data-dl]').forEach(function (a) {
      a.addEventListener('click', function () {
        toast.classList.add('show');
        setTimeout(function () { toast.classList.remove('show'); }, 3200);
      });
    });
  }

  /* Tools catalog: live search + kind filter */
  var grid = document.querySelector('[data-catalog]');
  if (grid) {
    var input = document.querySelector('[data-toolsearch]');
    var chips = document.querySelectorAll('[data-kind]');
    var countEl = document.querySelector('[data-toolcount]');
    var kind = 'all';
    var apply = function () {
      var q = (input && input.value || '').trim().toLowerCase();
      var shown = 0;
      grid.querySelectorAll('.toolcard').forEach(function (card) {
        var hay = (card.getAttribute('data-name') || '') + ' ' + (card.getAttribute('data-cat') || '');
        var okKind = kind === 'all' || card.getAttribute('data-kind') === kind;
        var okQ = !q || hay.indexOf(q) !== -1;
        var show = okKind && okQ;
        card.style.display = show ? '' : 'none';
        if (show) shown++;
      });
      if (countEl) countEl.textContent = shown + ' tool' + (shown === 1 ? '' : 's') + (q ? ' matching “' + q + '”' : '');
    };
    if (input) input.addEventListener('input', apply);
    chips.forEach(function (chip) {
      chip.addEventListener('click', function () {
        chips.forEach(function (c) { c.classList.remove('on'); });
        chip.classList.add('on');
        kind = chip.getAttribute('data-kind');
        apply();
      });
    });
    apply();
  }

  /* Footer year */
  var yr = document.querySelector('[data-year]');
  if (yr) yr.textContent = String(new Date().getFullYear());
})();
