(function () {
  document.body.classList.add('js-enhanced');

  /* ---------- Mobile nav ---------- */
  var open = false;
  var menu = document.getElementById('mobile-menu');
  var toggle = document.getElementById('menu-toggle');
  var iconOpen = document.getElementById('menu-icon-open');
  var iconClose = document.getElementById('menu-icon-close');

  function setOpen(next) {
    open = next;
    if (!menu || !toggle) return;
    menu.classList.toggle('is-open', open);
    document.body.classList.toggle('mobile-menu-open', open);
    if (iconOpen) iconOpen.classList.toggle('hidden', open);
    if (iconClose) iconClose.classList.toggle('hidden', !open);
    toggle.setAttribute('aria-expanded', String(open));
  }

  if (toggle && menu) {
    toggle.addEventListener('click', function () {
      setOpen(!open);
    });
    menu.querySelectorAll('[data-nav-close]').forEach(function (el) {
      el.addEventListener('click', function () {
        setOpen(false);
      });
    });
  }

  /* ---------- Scroll reveal (same motion language as homepage) ---------- */
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  if (!('IntersectionObserver' in window)) return;

  var revealObserver = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      entry.target.classList.toggle('is-visible', entry.isIntersecting);
    });
  }, {
    threshold: 0.2,
    rootMargin: '0px 0px -8% 0px'
  });

  function isInViewport(el) {
    var rect = el.getBoundingClientRect();
    var vh = window.innerHeight || document.documentElement.clientHeight;
    return rect.top < vh * 0.92 && rect.bottom > vh * 0.12;
  }

  function pickRevealMotionClass(el, idx) {
    if (el.matches('nav .max-w-7xl > div')) return 'reveal-from-top';
    if (el.matches('.videos-page-hero .videos-shell > *:first-child, main > section .max-w-3xl > *:first-child')) {
      return 'reveal-from-top';
    }
    if (el.matches('.videos-page-hero h1, main > section .max-w-3xl > h1')) return 'reveal-from-left';
    if (el.matches('.videos-page-lead, main > section .max-w-3xl > p:last-child')) return 'reveal-from-right';
    if (el.matches('.page-content > h2')) return 'reveal-from-left';
    if (el.matches('.page-content > h3')) return 'reveal-pop';
    if (el.matches('.page-content > p')) return idx % 2 === 0 ? 'reveal-from-bottom' : 'reveal-from-right';
    if (el.matches('.page-content > ul, .page-content > ol')) return 'reveal-from-bottom';
    if (el.matches('.page-media, .page-content > figure')) return 'reveal-pop';
    if (el.matches('.video-gallery-intro')) return 'reveal-from-bottom';
    if (el.matches('.video-card')) {
      return ['reveal-from-left', 'reveal-from-bottom', 'reveal-from-right'][idx % 3];
    }
    if (el.matches('.page-cta')) return 'reveal-pop';
    if (el.matches('.page-cta a')) return 'reveal-from-bottom';
    if (el.matches('footer > div')) return 'reveal-from-bottom';
    return idx % 2 === 0 ? 'reveal-from-bottom' : 'reveal-pop';
  }

  var selector = [
    'nav .max-w-7xl > div',
    'main > section .max-w-3xl > *',
    '.videos-page-hero .videos-shell > *',
    '.page-content > h2',
    '.page-content > h3',
    '.page-content > p',
    '.page-content > ul',
    '.page-content > ol',
    '.page-content > figure',
    '.page-media',
    '.video-gallery-intro',
    '.video-card',
    '.page-cta',
    '.page-cta a',
    'footer > div'
  ].join(', ');

  document.querySelectorAll(selector).forEach(function (el, idx) {
    if (el.classList.contains('reveal-on-scroll')) return;
    el.classList.add('reveal-on-scroll');
    el.classList.add(pickRevealMotionClass(el, idx));
    el.style.transitionDelay = Math.min(idx * 45, 240) + 'ms';
    if (isInViewport(el)) el.classList.add('is-visible');
    revealObserver.observe(el);
  });
})();
