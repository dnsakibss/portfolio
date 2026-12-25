/* =========================================================
   Portfolio interactions (no libraries, no build step)
   Shared by index.html and project.html. The chatbot is in chat.js.
   ========================================================= */
(function () {
  'use strict';

  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => Array.from(el.querySelectorAll(s));
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  const esc = s => String(s).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));

  const yr = $('#year'); if (yr) yr.textContent = new Date().getFullYear();

  /* ---------- Theme: dark is the default, the choice is remembered ---------- */
  const root = document.documentElement;
  const themeBtn = $('.theme-btn');
  const isLight = () => root.dataset.theme === 'light';
  const syncTheme = () => {
    themeBtn.setAttribute('aria-label', isLight() ? 'Switch to the dark theme' : 'Switch to the light theme');
    $('meta[name=theme-color]').content = isLight() ? '#edf0f4' : '#0b1838';
  };
  const setTheme = light => { if (light) root.dataset.theme = 'light'; else delete root.dataset.theme; syncTheme(); };
  syncTheme();
  themeBtn.addEventListener('click', () => {
    const light = !isLight();
    try { localStorage.setItem('theme', light ? 'light' : 'dark'); } catch (e) {}
    if (!document.startViewTransition || reduceMotion) return setTheme(light);
    const r = themeBtn.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
    const size = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    root.classList.add('theming');
    const change = document.startViewTransition(() => setTheme(light));
    change.ready.then(() => root.animate(
      { clipPath: ['circle(0 at ' + x + 'px ' + y + 'px)', 'circle(' + size + 'px at ' + x + 'px ' + y + 'px)'] },
      { duration: 650, easing: 'cubic-bezier(.4,0,.2,1)', pseudoElement: '::view-transition-new(root)' })).catch(() => {});
    change.finished.finally(() => root.classList.remove('theming'));
  });
  // Another tab changed the theme
  window.addEventListener('storage', e => { if (e.key === 'theme') setTheme(e.newValue === 'light'); });

  /* ---------- Mobile menu ---------- */
  const menuBtn = $('.menu-btn');
  const navLinks = $('.nav-links');
  const setMenu = open => {
    navLinks.classList.toggle('open', open);
    menuBtn.setAttribute('aria-expanded', String(open));
    menuBtn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  };
  menuBtn.addEventListener('click', e => { e.stopPropagation(); setMenu(!navLinks.classList.contains('open')); });
  $$('a', navLinks).forEach(a => a.addEventListener('click', () => setMenu(false)));
  document.addEventListener('click', e => { if (!navLinks.contains(e.target)) setMenu(false); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') setMenu(false); });

  /* ---------- Scroll: solid nav, floating chat button, portrait drift ---------- */
  const hero = $('.hero');
  const ecg = $('.ecg');
  let lastY = window.scrollY, calm;
  const pulse = rate => ecg?.getAnimations().forEach(a => { if (a.animationName === 'beat') a.playbackRate = rate; });
  let ticking = false;
  const onScroll = () => {
    const y = window.scrollY;
    $('.nav-wrap').classList.toggle('scrolled', y > 20);
    document.body.classList.toggle('past-hero', !hero || y > innerHeight * .6);
    if (hero && !reduceMotion && y < innerHeight) hero.style.setProperty('--y', y);
    const max = root.scrollHeight - innerHeight;
    root.style.setProperty('--p', max > 0 ? (y / max).toFixed(4) : 0);
    // The heartbeat speeds up while the page is moving
    if (hero && y < innerHeight && y !== lastY) { pulse(2.4); clearTimeout(calm); calm = setTimeout(() => pulse(1), 500); }
    lastY = y;
    ticking = false;
  };
  window.addEventListener('scroll', () => { if (!ticking) { requestAnimationFrame(onScroll); ticking = true; } }, { passive: true });
  onScroll();
  if (hero && finePointer && !reduceMotion) hero.addEventListener('pointermove', e => {
    hero.style.setProperty('--px', (e.clientX / innerWidth - .5).toFixed(3));
  });

  /* ---------- Projects ---------- */
  const projectsRoot = $('#projects-root');
  if (projectsRoot) {
    const link = p => 'project.html?id=' + encodeURIComponent(p.id);
    const src = p => 'assets/projects/' + esc(p.id) + '/' + esc(p.cover);
    const draw = group => {
      const shown = PROJECTS.filter(p => !group || p.group === group);
      const first = shown.find(p => p.cover);
      const rest = shown.filter(p => p !== first);
      projectsRoot.classList.toggle('one', !rest.length);
      projectsRoot.innerHTML =
        '<a class="feature tilt" href="' + link(first) + '">' +
          '<img src="' + src(first) + '" alt="">' +
          '<div><h3>' + esc(first.title) + '</h3><p>' + esc(first.summary) + '</p></div>' +
          (first.metric ? '<em>' + esc(first.metric[0]) + '<small>' + esc(first.metric[1]) + '</small></em>' : '') +
        '</a>' +
        (rest.length ? '<ul class="project-list">' + rest.map(p =>
          '<li><a href="' + link(p) + '"><div><h3>' + esc(p.title) + '</h3><p>' + esc(p.tags.join(', ')) + '</p></div>' +
          (p.cover ? '<img src="' + src(p) + '" alt="" loading="lazy">' : '<span class="go" aria-hidden="true">→</span>') + '</a></li>').join('') + '</ul>' : '');
    };
    draw('');

    const filters = $('#filters');
    ['', ...new Set(PROJECTS.map(p => p.group))].forEach(group => {
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = group || 'All';
      b.setAttribute('aria-pressed', String(!group));
      b.addEventListener('click', () => {
        $$('button', filters).forEach(x => x.setAttribute('aria-pressed', String(x === b)));
        draw(group);
        if (!reduceMotion) $$('.feature, .project-list li', projectsRoot).forEach((el, i) =>
          el.animate([{ opacity: 0, translate: '0 24px' }, { opacity: 1, translate: '0 0' }], { duration: 450, delay: i * 60, easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'backwards' }));
      });
      filters.append(b);
    });

    // The picture you click grows into the project page
    projectsRoot.addEventListener('click', e => {
      const img = e.target.closest('a')?.querySelector('img');
      if (img && !e.ctrlKey && !e.metaKey) img.style.viewTransitionName = 'project';
    });
    window.addEventListener('pageshow', () => $$('img', projectsRoot).forEach(i => { i.style.viewTransitionName = ''; }));
  }

  /* ---------- Skills: each one asks the assistant ---------- */
  const skillsRoot = $('#skills-root');
  if (skillsRoot) {
    skillsRoot.innerHTML = Object.entries(PROFILE.skills).map(([group, items]) =>
      '<div class="skill-row"><h3>' + esc(group) + '</h3><div>' + items.map(s =>
        '<button type="button" data-ask="Where has Sakib used ' + esc(s) + '?">' + esc(s) + '</button>').join('') + '</div></div>').join('');
  }

  /* ---------- Certificates ---------- */
  const certsRoot = $('#certs-root');
  if (certsRoot) {
    certsRoot.innerHTML = PROFILE.certificates.map(c => {
      const base = 'assets/certificates/' + c.id;
      return '<a class="cert tilt" href="' + base + '.webp" target="_blank" rel="noopener" data-lightbox="certs">' +
        '<img src="' + base + '-thumb.webp" alt="" loading="lazy" width="640" height="470">' +
        '<strong>' + esc(c.title) + '</strong><span>' + esc(c.event) + '</span></a>';
    }).join('');
  }

  /* ---------- Cards lean toward the pointer ---------- */
  if (finePointer && !reduceMotion) {
    document.addEventListener('pointermove', e => {
      const card = e.target.closest?.('.tilt');
      if (!card) return;
      const r = card.getBoundingClientRect();
      card.style.setProperty('--ry', ((e.clientX - r.left) / r.width - .5) * 7 + 'deg');
      card.style.setProperty('--rx', ((e.clientY - r.top) / r.height - .5) * -7 + 'deg');
    }, { passive: true });
    document.addEventListener('pointerout', e => {
      const card = e.target.closest?.('.tilt');
      if (card && !card.contains(e.relatedTarget)) { card.style.removeProperty('--rx'); card.style.removeProperty('--ry'); }
    });
  }

  /* ---------- Current section in the nav ---------- */
  if ('IntersectionObserver' in window) {
    const spy = new IntersectionObserver(entries => entries.forEach(en => {
      if (!en.isIntersecting) return;
      $$('a', navLinks).forEach(a => a.getAttribute('href') === '#' + en.target.id ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'));
    }), { rootMargin: '-45% 0px -50% 0px' });
    $$('main section[id]').forEach(x => spy.observe(x));
  }

  /* ---------- Scroll reveal ---------- */
  if ('IntersectionObserver' in window && !reduceMotion) {
    const io = new IntersectionObserver(entries => entries.forEach(en => {
      if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); }
    }), { rootMargin: '99999px 0px -8% 0px' });
    $$('.title, .feature, .project-list li, .paper, .edu li, .skill-row, .cert, .contact-links a').forEach(el => { el.classList.add('reveal'); io.observe(el); });
  }

  /* ---------- Toast ---------- */
  const toastEl = $('.toast');
  let toastTimer;
  const toast = msg => {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('show'), 2200);
  };

  /* ---------- Copy a paper's citation ---------- */
  $$('[data-cite]').forEach(btn => btn.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(PROFILE.papers[btn.dataset.cite].cite);
      toast('Citation copied');
    } catch (e) { toast('Copying is blocked in this browser'); }
  }));

  /* ---------- Copy email ---------- */
  $$('.copy-email').forEach(btn => btn.addEventListener('click', async () => {
    const email = btn.dataset.email;
    try {
      await navigator.clipboard.writeText(email);
      toast('Email copied to clipboard');
      const hint = $('.copy-hint', btn);
      if (hint) { hint.textContent = 'Copied!'; setTimeout(() => (hint.textContent = 'Click to copy'), 2000); }
    } catch (e) {
      location.href = 'mailto:' + email;
    }
  }));

  /* ---------- Lightbox with gallery navigation ---------- */
  // items: [{src, alt}], index: which one to show first
  window.openLightbox = function (items, index) {
    if (typeof items === 'string') { items = [{ src: items, alt: typeof index === 'string' ? index : '' }]; index = 0; }
    let i = index || 0;
    const opener = document.activeElement;
    const box = document.createElement('div');
    box.className = 'lightbox';
    box.setAttribute('role', 'dialog');
    box.setAttribute('aria-modal', 'true');
    box.setAttribute('aria-label', 'Image viewer');
    const many = items.length > 1;
    box.innerHTML =
      '<figure><img alt=""><figcaption></figcaption></figure>' +
      '<button class="lb-btn lb-close" type="button" aria-label="Close">✕</button>' +
      (many ? '<button class="lb-btn lb-prev" type="button" aria-label="Previous">←</button>' +
              '<button class="lb-btn lb-next" type="button" aria-label="Next">→</button>' +
              '<span class="lb-count"></span>' : '');
    const img = $('img', box), cap = $('figcaption', box), count = $('.lb-count', box);
    const show = n => {
      i = (n + items.length) % items.length;
      img.style.animation = 'none'; void img.offsetWidth; img.style.animation = '';
      img.src = items[i].src; img.alt = items[i].alt || '';
      cap.textContent = items[i].alt || '';
      if (count) count.textContent = (i + 1) + ' / ' + items.length;
    };
    const close = () => {
      box.remove();
      document.body.classList.remove('no-scroll');
      document.removeEventListener('keydown', onKey);
      opener?.focus?.();
    };
    const onKey = e => {
      if (e.key === 'Escape') close();
      else if (many && e.key === 'ArrowRight') show(i + 1);
      else if (many && e.key === 'ArrowLeft') show(i - 1);
    };
    box.addEventListener('click', e => { if (e.target === box || e.target.tagName === 'FIGURE') close(); });
    $('.lb-close', box).addEventListener('click', close);
    $('.lb-prev', box)?.addEventListener('click', () => show(i - 1));
    $('.lb-next', box)?.addEventListener('click', () => show(i + 1));
    // swipe on touch screens
    let sx = null;
    box.addEventListener('touchstart', e => { sx = e.touches[0].clientX; }, { passive: true });
    box.addEventListener('touchend', e => {
      if (sx === null || !many) return;
      const dx = e.changedTouches[0].clientX - sx;
      if (Math.abs(dx) > 50) show(i + (dx < 0 ? 1 : -1));
      sx = null;
    });
    document.addEventListener('keydown', onKey);
    document.body.classList.add('no-scroll');
    document.body.appendChild(box);
    show(i);
    $('.lb-close', box).focus();
  };

  // Links marked data-lightbox="groupName" open as a browsable gallery
  $$('[data-lightbox]').forEach(a => {
    a.addEventListener('click', e => {
      const img = $('img', a);
      if (!img || !img.isConnected) return; // image missing: fall back to opening the link
      e.preventDefault();
      const group = $$('[data-lightbox="' + a.dataset.lightbox + '"]').filter(x => $('img', x));
      const items = group.map(x => ({ src: x.href, alt: $('strong', x)?.textContent || '' }));
      window.openLightbox(items, group.indexOf(a));
    });
  });
})();
