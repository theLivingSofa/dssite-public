/* Scroll effects are CSS scroll-driven animations (css/main.css). This file only
   prepares markup for them and provides a fallback where they are unsupported. */
(function () {
  var nav = document.querySelector('.mast__nav');
  if (nav) {
    var wide = window.matchMedia('(min-width: 900px)');
    var sync = function () { nav.open = wide.matches; };
    sync();
    wide.addEventListener('change', sync);
    nav.addEventListener('click', function (event) {
      var link = event.target.closest('nav a');
      if (!link || wide.matches) return;
      // Close first, because the open menu moves the page and would spoil the jump.
      var href = link.getAttribute('href');
      var target = document.querySelector(href);
      nav.open = false;
      if (!target) return;
      event.preventDefault();
      if (location.hash === href) target.scrollIntoView();
      else location.hash = href;
    });
  }

  // Books: on touch screens a tap opens or closes a description. With a mouse, hover does it in CSS.
  var books = document.querySelector('.books');
  if (books) {
    var mouse = window.matchMedia('(hover: hover) and (pointer: fine)');
    books.addEventListener('click', function (event) {
      var button = event.target.closest('.book__title button');
      if (!button || mouse.matches) return;
      var open = button.closest('.book').classList.toggle('is-open');
      button.setAttribute('aria-expanded', String(open));
    });
    // Keyboard users: focusing a title opens it, so say so to screen readers too.
    books.addEventListener('focusin', function (event) { if (mouse.matches && event.target.matches('.book__title button')) event.target.setAttribute('aria-expanded', 'true'); });
    books.addEventListener('focusout', function (event) { if (event.target.matches('.book__title button')) event.target.setAttribute('aria-expanded', 'false'); });
    // Covers sit in closed panels, which the browser would not load until opened. Load them as the list nears.
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (entries, observer) {
        if (!entries[0].isIntersecting) return;
        books.querySelectorAll('img').forEach(function (img) { img.loading = 'eager'; });
        observer.disconnect();
      }, { rootMargin: '700px 0px' }).observe(books);
    }
  }

  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  var hasTimelines = window.CSS && CSS.supports && CSS.supports('animation-timeline: view()');

  if (hasTimelines) {
    // Wrap each word of lead paragraphs so CSS can light them one by one as they scroll past.
    document.querySelectorAll('.fill').forEach(function (el) {
      var words = el.textContent.trim().split(/\s+/);
      el.textContent = '';
      words.forEach(function (w, i) {
        var s = document.createElement('span');
        s.className = 'w';
        s.style.setProperty('--i', i);
        s.textContent = w;
        el.appendChild(s);
        if (i < words.length - 1) el.appendChild(document.createTextNode(' '));
      });
    });
    return;
  }

  // Fallback: simple one-shot reveal.
  var targets = document.querySelectorAll('.reveal');
  if (!('IntersectionObserver' in window)) {
    targets.forEach(function (t) { t.classList.add('is-in'); });
    return;
  }
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); }
    });
  }, { rootMargin: '0px 0px -8% 0px', threshold: 0.05 });
  targets.forEach(function (t) { io.observe(t); });
})();
