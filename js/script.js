(() => {
  'use strict';

  // Tiny helpers
  const $  = (s, ctx = document) => ctx.querySelector(s);
  const $$ = (s, ctx = document) => Array.from(ctx.querySelectorAll(s));

  // Progressive enhancement
  document.body.classList.remove('no-js');
  const introSplash = $('#introSplash');
  const introVideo = $('#introVideo');
  const skipIntroBtn = $('#skipIntro');
  const introOverlay = $('.intro-overlay');

  if (introSplash) {
    document.body.classList.add('intro-active');
    let finished = false;
    let autoCloseTimer = 0;
    let fadeTimer = 0;
    let revealTimer = 0;

    const finalize = () => {
      if (!introSplash.isConnected) return;
      if (fadeTimer) {
        window.clearTimeout(fadeTimer);
        fadeTimer = 0;
      }
      if (revealTimer) {
        window.clearTimeout(revealTimer);
        revealTimer = 0;
      }
      document.body.classList.remove('intro-active');
      introSplash.remove();
    };

    const teardown = () => {
      if (finished) return;
      finished = true;
      if (autoCloseTimer) window.clearTimeout(autoCloseTimer);
      introVideo?.pause();
      introSplash.setAttribute('aria-hidden', 'true');
      introSplash.removeAttribute('aria-modal');
      introSplash.classList.add('hidden');
      introOverlay?.classList.remove('is-visible');

      if (!revealTimer) {
        revealTimer = window.setTimeout(() => {
          document.body.classList.remove('intro-active');
          revealTimer = 0;
        }, 150);
      }

      const onFadeOut = (event) => {
        if (event.target === introSplash && event.propertyName === 'opacity') {
          introSplash.removeEventListener('transitionend', onFadeOut);
          finalize();
        }
      };
      introSplash.addEventListener('transitionend', onFadeOut);
      fadeTimer = window.setTimeout(() => {
        introSplash.removeEventListener('transitionend', onFadeOut);
        finalize();
      }, 1200);
    };

    skipIntroBtn?.addEventListener('click', teardown);
    introVideo?.addEventListener('ended', teardown, { once: true });
    introVideo?.addEventListener('error', teardown, { once: true });

    const ensurePlayback = () => {
      if (!introVideo) return;
      const attempt = introVideo.play();
      if (attempt && attempt.catch) attempt.catch(() => teardown());
    };

    autoCloseTimer = window.setTimeout(teardown, 15000);
    if (introVideo?.readyState >= 2) ensurePlayback();
    else introVideo?.addEventListener('canplay', ensurePlayback, { once: true });

    window.requestAnimationFrame(() => {
      introOverlay?.classList.add('is-visible');
      window.requestAnimationFrame(() => skipIntroBtn?.focus());
    });
  }

  const yearEl = $('#year'); if (yearEl) yearEl.textContent = new Date().getFullYear();

  const motionOk = window.matchMedia('(prefers-reduced-motion: no-preference)').matches;

  // Local ISO date -> Date (avoid off-by-one)
  const parseISODateLocal = (iso) => {
    const [y, m, d] = iso.split('-').map(Number);
    return new Date(y, m - 1, d);
  };
  const startOfToday = () => { const n = new Date(); return new Date(n.getFullYear(), n.getMonth(), n.getDate()); };
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c]));

  // Scroll reveal (.rv elements fade/rise into view)
  const io = ('IntersectionObserver' in window)
    ? new IntersectionObserver((entries) => {
        entries.forEach((en) => { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); } });
      }, { rootMargin: '0px 0px -8% 0px', threshold: 0.05 })
    : null;
  const reveal = (el) => { if (io) io.observe(el); else el.classList.add('in'); };
  $$('.rv').forEach(reveal);

  // Mobile drawer with slide/fade
  const mobileToggle = $('#mobileToggle');
  const mobileMenu   = $('#mobileMenu');
  const mobileClose  = $('#mobileClose');
  const mobileSheet  = mobileMenu?.querySelector('.mobile-sheet');

  const openMenu = () => {
    if (!mobileMenu) return;
    mobileMenu.hidden = false;
    void mobileMenu.offsetWidth;                 // reflow to enable transition
    mobileMenu.classList.add('open');
    document.body.style.overflow = 'hidden';
    mobileToggle?.setAttribute('aria-expanded','true');
    const first = mobileMenu.querySelector('a, button, input, textarea, select, [tabindex]:not([tabindex="-1"])');
    first?.focus();
  };
  const closeMenu = () => {
    if (!mobileMenu) return;
    mobileMenu.classList.remove('open');
    const finish = () => {
      mobileMenu.hidden = true;
      document.body.style.overflow = '';
      mobileToggle?.setAttribute('aria-expanded','false');
      mobileToggle?.focus();
      mobileSheet?.removeEventListener('transitionend', onEnd);
    };
    const onEnd = (e) => { if (e.target === mobileSheet && e.propertyName === 'transform') finish(); };
    if (motionOk && mobileSheet) mobileSheet.addEventListener('transitionend', onEnd);
    else finish();
  };
  mobileToggle?.addEventListener('click', () => { const isOpen = mobileMenu && !mobileMenu.hidden; isOpen ? closeMenu() : openMenu(); });
  mobileClose?.addEventListener('click', closeMenu);
  mobileMenu?.addEventListener('click', (e) => {
    if (e.target === mobileMenu) return closeMenu();      // click backdrop
    const link = e.target.closest('a'); if (link) closeMenu(); // any link
  });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && mobileMenu && !mobileMenu.hidden) closeMenu(); });

  // Replay intro film: the intro plays on every load, so a fresh load from the top replays it
  $$('.js-replay').forEach((btn) => btn.addEventListener('click', () => {
    try { history.scrollRestoration = 'manual'; } catch (_) {}
    window.scrollTo(0, 0);
    window.location.reload();
  }));

  // ---------------------------------------------------------
  // Data
  // ---------------------------------------------------------
  const shows = [
    { date: '2027-01-29', city: '243 West 54th Street, New York, NY 10019', venue: 'The Grisly Pear Midtown — Omar Gooding & Friends, 9:30 PM', tickets: 'https://vizionpresents.com' },
    { date: '2026-12-06', city: '1118 1st Ave, New York, NY', venue: 'Rodneys', tickets: '#' },
    { date: '2026-11-28', city: '2031 Sansom St, Philadelphia, PA', venue: 'Helium Comedy Club', tickets: '#' },
  ];
  const flyers = [
    'assets/imgs/omar-gooding-friends-jan29.jpg',
    'assets/imgs/book-dread-booking-poster.png',
    'assets/imgs/flyer1.jpg',
    'assets/imgs/flyer2.png',
    'assets/imgs/flyer3.jpeg',
    'assets/imgs/flyer4.png',
    'assets/imgs/flyer5.jpeg',
    'assets/imgs/flyer6.jpg',
    'assets/imgs/flyer7.jpg',
    'assets/imgs/flyer8.jpg',
    'assets/imgs/flyer9.jpeg',
    'assets/imgs/flyer10.png',
    'assets/imgs/flyer11.jpg',
    'assets/imgs/flyer12.jpg',
    'assets/imgs/flyer13.jpg'
  ];
  // slot: 'feature' (big, left), 'side' (stacked, right), 'grid' (row below)
  const videos = [
    { slot: 'feature', src: 'https://www.youtube.com/embed/aJUL6_3hvsQ', kind: 'Standup', title: 'Live at Comedy in Harlem' },
    { slot: 'side',    src: 'https://www.youtube.com/embed/AZwp3xQbf1k?start=30&end=169', kind: 'Standup', title: 'Special Ed' },
    { slot: 'side',    src: 'https://www.youtube.com/embed/-Lqw879_CS8?start=286&end=340', kind: 'Standup', title: 'First show at Dangerfield’s' },
    { slot: 'grid',    src: 'https://www.youtube.com/embed/x0WODJDG2Ig', kind: 'Standup', title: 'Live in Delaware — Headliner Set Excerpt' },
    { slot: 'grid',    src: 'https://www.youtube.com/embed/RmVjZG79cSM', kind: 'Standup', title: 'Live in Delaware — Special Ed Sound Effects' },
    { slot: 'grid',    src: 'https://www.youtube.com/embed/2eN8CoFczn8', kind: 'Standup', title: 'Robot Wife Offering Grits — Live at Jokes & Jranks' },
    { slot: 'grid',    src: 'https://www.youtube.com/embed/UmlkRXrd74Q', kind: 'Standup', title: 'Reprogramming Robots in the Neighborhood — Live at Jokes & Jranks' },
    { slot: 'grid',    src: 'https://www.youtube.com/embed/T03FJHbVnvY', kind: 'Clip', title: 'Acting Reel' },
    { slot: 'grid',    src: 'https://www.youtube.com/embed/_SI-rF0-pjU?start=277', kind: 'Acting', title: 'Rhonda MD S1 Ep1 — Private Parts' },
    { slot: 'grid',    src: 'https://www.youtube.com/embed/z0C7y0Ff7F4', kind: 'Commercial work', title: 'Wrigley’s Winterfresh' },
    { slot: 'grid',    src: 'https://www.youtube.com/embed/r0yEOXY7X-o', kind: 'Clip', title: 'Breath Control: The History of the Human Beatbox (Trailer)' },
    { slot: 'grid',    src: 'https://www.youtube.com/embed/9P7U0OvB3o8', kind: 'Clip', title: 'MB2000 — D.O.A., AFRA & Emanon (from Scratch, 2001)' },
    { slot: 'grid',    src: 'https://www.youtube.com/embed/XtUGPPI-PxY', kind: 'Clip', title: 'Bongo Barbershop — Charlie Ahearn, with Grandmaster Caz & D.O.A. (2005)' },
    { slot: 'grid',    src: 'https://www.youtube.com/embed/XUDWusihfRg', kind: 'Clip', title: 'Jerry Lewis MDA Telethon — D.O.A. & Emanon with Dulé Hill (2000)' },
    { slot: 'grid',    src: 'https://clocktower.org/show/doa', kind: 'Radio', title: 'Clocktower Radio — Charlie Ahearn Presents D.O.A.' },
    { slot: 'grid', src: 'https://www.iheart.com/artist/click-tha-supah-latin-31167927/', kind: 'Album Track', title: '“My Man D.O.A.” — Click Tha Supah Latin ft. D.O.A. (2001)' },
    { slot: 'grid', src: 'https://www.daveyd.com/fnvnov182G.html', kind: 'Press', title: 'Zulu Nation 27th Anniversary — DOA (MB2000) Showcase, reviewed by Christie Z-Pabon (2000)' },
  ];

  const MONTHS = ['JAN','FEB','MAR','APR','MAY','JUN','JUL','AUG','SEP','OCT','NOV','DEC'];
  const upcoming = () => shows.filter(s => parseISODateLocal(s.date) >= startOfToday());

  // ---------------------------------------------------------
  // Shows
  // ---------------------------------------------------------
  function renderShows(list){
    const wrap = $('#showsWrap'); if (!wrap) return;
    if (!list.length) {
      wrap.innerHTML = '<p class="empty">No dates on the books right now. Follow @da_kontrol_room_ for surprise sets.</p>';
      return;
    }
    wrap.innerHTML = list.slice().sort((a,b)=>parseISODateLocal(a.date)-parseISODateLocal(b.date)).map(s => {
      const d = parseISODateLocal(s.date);
      const href = s.tickets && s.tickets !== '#' ? s.tickets : '';
      const tag = href ? 'a' : 'div';
      const attrs = href ? ` href="${esc(href)}" target="_blank" rel="noopener"` : '';
      return `<${tag} class="show rv"${attrs}>
        <span class="show-date">${MONTHS[d.getMonth()]} ${d.getDate()}</span>
        <span class="show-meta"><strong>${esc(s.venue)}</strong><span>${esc(s.city)} • ${d.getFullYear()}</span></span>
        <span class="show-cta">${href ? 'Get tickets →' : 'Tickets soon'}</span>
      </${tag}>`;
    }).join('');
    $$('#showsWrap .rv').forEach(reveal);
  }
  function filterSoon(days = 60){
    const lim = new Date(startOfToday().getTime() + days * 24 * 3600 * 1000);
    return shows.filter(s => { const d = parseISODateLocal(s.date); return d >= startOfToday() && d <= lim; });
  }

  const filterAllBtn  = $('#filterAll');
  const filterSoonBtn = $('#filterSoon');
  const setPressed = (el, pressed) => el?.setAttribute('aria-pressed', String(pressed));
  filterAllBtn?.addEventListener('click', () => { renderShows(shows); setPressed(filterAllBtn,true); setPressed(filterSoonBtn,false); });
  filterSoonBtn?.addEventListener('click', () => { renderShows(filterSoon()); setPressed(filterAllBtn,false); setPressed(filterSoonBtn,true); });

  // Hero badge: how many shows are still ahead
  const badge = $('#showBadge');
  if (badge) {
    const n = upcoming().length;
    if (n > 0) {
      $('#badgeNum').textContent = n;
      $('#badgeWord').textContent = n === 1 ? 'show' : 'shows';
      badge.hidden = false;
    }
  }

  // ---------------------------------------------------------
  // Ticker (speeds up while you scroll)
  // ---------------------------------------------------------
  (function marquee(){
    const el = $('#marquee'); if (!el) return;
    const items = [
      ...upcoming().sort((a,b)=>parseISODateLocal(a.date)-parseISODateLocal(b.date)).map(s => {
        const d = parseISODateLocal(s.date); return `${MONTHS[d.getMonth()]} ${d.getDate()} — ${s.venue}`;
      }),
      'SAG-AFTRA', 'As seen in “Breath Control”', '“Chop It Up” showcase', 'Wrigley’s Winterfresh'
    ];
    const line = [...items, ...items].map(t => `★ ${t}`).join(' ') + ' ★';
    el.innerHTML = `<span>${esc(line)}</span><span>${esc(line)}</span>`;
    if (!motionOk || !el.animate) return;

    const anim = el.animate(
      [{ transform: 'translateX(0)' }, { transform: 'translateX(-50%)' }],
      { duration: 42000, iterations: Infinity, easing: 'linear' }
    );
    let lastY = window.scrollY, lastT = performance.now(), boost = 0, raf = 0;
    const loop = () => {
      boost *= 0.93;
      if (boost < 0.02) { boost = 0; anim.playbackRate = 1; raf = 0; return; }
      anim.playbackRate = 1 + boost;
      raf = requestAnimationFrame(loop);
    };
    window.addEventListener('scroll', () => {
      const now = performance.now(), dt = Math.max(now - lastT, 16);
      const v = Math.abs(window.scrollY - lastY) / dt;      // px per ms
      lastY = window.scrollY; lastT = now;
      boost = Math.max(boost, Math.min(v * 3, 8));
      if (!raf) raf = requestAnimationFrame(loop);
    }, { passive: true });
  })();

  // ---------------------------------------------------------
  // Flyer wall
  // ---------------------------------------------------------
  (function wall(){
    const w = $('#flyerWall'); if (!w) return;
    const tilts = [-5, 3, -2, 6, -4, 2, -6, 4];
    w.innerHTML = flyers.map((u, i) => `
      <div class="fl-out">
        <a class="fl" href="${esc(u)}" target="_blank" rel="noopener" style="--r:${tilts[i % tilts.length]}deg" aria-label="Open flyer ${i + 1} of ${flyers.length}">
          <img src="${esc(u)}" alt="Event flyer ${i + 1} of ${flyers.length}" loading="lazy" decoding="async">
        </a>
      </div>`).join('');

    // Scroll parallax: each flyer drifts at its own speed (desktop + motion allowed)
    if (motionOk && window.gsap && window.ScrollTrigger && window.matchMedia('(min-width: 701px)').matches) {
      window.gsap.registerPlugin(window.ScrollTrigger);
      const drift = [-40, 30, -20, 50, -30, 20, -50, 40];
      $$('.fl-out', w).forEach((el, i) => {
        const s = drift[i % drift.length];
        window.gsap.fromTo(el, { y: -s }, { y: s, ease: 'none',
          scrollTrigger: { trigger: el, start: 'top bottom', end: 'bottom top', scrub: true } });
      });
      window.addEventListener('load', () => window.ScrollTrigger.refresh());
    }
  })();

  // ---------------------------------------------------------
  // Clips: thumbnails first, the YouTube player loads on click
  // ---------------------------------------------------------
  function ytId(src){ try { return new URL(src).pathname.split('/').pop(); } catch (_) { return ''; } }
  function clipHTML(v){
    let host = ''; try { host = new URL(v.src).hostname; } catch (_) {}
    if (!/(^|\.)youtube\.com$/.test(host) && host !== 'youtu.be') {
      return `<a class="clip clip-link" href="${esc(v.src)}" target="_blank" rel="noopener" aria-label="Listen: ${esc(v.title)}"><span class="clip-play"><span class="clip-kind">${esc(v.kind)}</span><span class="clip-title">${esc(v.title)}</span></span></a>`;
    }
    const id = ytId(v.src);
    return `<div class="clip" data-src="${esc(v.src)}">
      <img class="clip-img" src="https://i.ytimg.com/vi/${esc(id)}/maxresdefault.jpg" data-fallback="https://i.ytimg.com/vi/${esc(id)}/mqdefault.jpg" alt="" loading="lazy" decoding="async">
      <button type="button" class="clip-play" aria-label="Play: ${esc(v.title)}">
        <span class="clip-kind">${esc(v.kind)}</span>
        <span class="clip-title">${esc(v.title)}</span>
      </button>
    </div>`;
  }
  function renderVideos(){
    const grid = $('#videoGrid'); if (!grid) return;
    const feature = videos.filter(v => v.slot === 'feature');
    const side = videos.filter(v => v.slot === 'side');
    const rest = videos.filter(v => v.slot === 'grid');
    grid.innerHTML =
      feature.map(v => `<div class="tape-feature rv">${clipHTML(v)}</div>`).join('') +
      `<div class="tape-side rv">${side.map(clipHTML).join('')}</div>` +
      rest.map(v => `<div class="tape-grid rv">${clipHTML(v)}</div>`).join('');

    $$('.clip-img', grid).forEach(img => {
      // maxres thumbnails don't exist for every video; YouTube answers with a 120px placeholder
      const swap = () => { if (img.dataset.fallback && img.src !== img.dataset.fallback) img.src = img.dataset.fallback; };
      img.addEventListener('error', swap);
      img.addEventListener('load', () => { if (img.naturalWidth && img.naturalWidth <= 120) swap(); });
    });
    grid.addEventListener('click', (e) => {
      const btn = e.target.closest('.clip-play'); if (!btn || btn.tagName !== 'BUTTON') return;
      const clip = btn.closest('.clip');
      const url = new URL(clip.dataset.src);
      url.searchParams.set('autoplay', '1'); url.searchParams.set('rel', '0');
      const frame = document.createElement('iframe');
      frame.src = url.toString();
      frame.title = btn.getAttribute('aria-label').replace(/^Play: /, '');
      frame.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share; fullscreen';
      frame.allowFullscreen = true;
      clip.innerHTML = '';
      clip.appendChild(frame);
      frame.focus();
    });
    $$('.rv', grid).forEach(reveal);
  }

  // Initial render
  renderShows(shows);
  renderVideos();
})();
