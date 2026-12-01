/* Reveal pattern adapted from InstaLanding.ai (MIT).
   No scroll interception, rendering library, or continuous JavaScript animation loop. */
(() => {
  'use strict';
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const root = document.documentElement;
  const toggle = document.querySelector('#motion-toggle');
  let paused = reduced.matches;
  const updateMotion = () => {
    root.classList.toggle('motion-paused', paused);
    toggle.setAttribute('aria-pressed', String(paused));
    toggle.disabled = reduced.matches;
    toggle.textContent = reduced.matches ? 'Reduced motion on' : paused ? 'Motion paused' : 'Pause motion';
    if (paused) document.querySelectorAll('.waiting').forEach(el => el.classList.remove('waiting'));
  };
  toggle.addEventListener('click', () => { paused = !paused; updateMotion(); });
  reduced.addEventListener('change', () => { paused = reduced.matches; updateMotion(); });
  updateMotion();


  /* Intro: a short boot log on each load, then the screen wipes away. Click or any key skips it. */
  const loader = document.querySelector('.loader');
  if (root.classList.contains('intro') && loader) {
    if (matchMedia('(hover: none)').matches) loader.querySelector('.loader-skip').textContent = 'tap to skip';
    const log = loader.querySelector('.loader-log');
    const fill = loader.querySelector('.loader-bar span');
    const pct = loader.querySelector('.loader-pct');
    const lines = [
      ['$ ./boot --portfolio aavash', 'cmd'],
      ['  compiling   rotgen ............. ok', ''],
      ['  linking     clearforge labs .... ok', ''],
      ['  loading     verizon payments ... ok', ''],
      ['  pricing     cs + econ ’28 ...... ok', ''],
      ['  ready.', 'ok']
    ];
    let finished = false;
    const finish = () => {
      if (finished) return; finished = true;
      fill.style.width = '100%'; pct.textContent = '100%';
      root.classList.add('intro-out');
      root.classList.remove('intro-active');
      setTimeout(() => root.classList.remove('intro', 'intro-out'), 900);
    };
    const start = performance.now(), total = 1900;
    const progress = now => {
      if (finished) return;
      const t = Math.min(1, (now - start) / total), e = 1 - Math.pow(1 - t, 3);
      fill.style.width = (e * 100).toFixed(1) + '%';
      pct.textContent = Math.round(e * 100) + '%';
      if (t < 1) requestAnimationFrame(progress); else setTimeout(finish, 280);
    };
    requestAnimationFrame(progress);
    (async () => {
      for (const [text, kind] of lines) {
        if (finished) return;
        const row = document.createElement('span');
        row.className = 'll ' + kind; log.append(row);
        if (kind === 'cmd') {
          for (const ch of text) { if (finished) return; row.textContent += ch; await new Promise(r => setTimeout(r, 22)); }
        } else {
          row.textContent = text;
          await new Promise(r => setTimeout(r, 230));
        }
      }
    })();
    loader.addEventListener('click', finish);
    addEventListener('keydown', finish, { once: true });
    setTimeout(finish, 4000);
  }

  if ('IntersectionObserver' in window) {
    if (!reduced.matches) {
      const targets = document.querySelectorAll('.reveal, .wipe');
      const reveal = new IntersectionObserver(entries => {
        for (const entry of entries) if (entry.isIntersecting) {
          entry.target.classList.remove('waiting');
          reveal.unobserve(entry.target);
        }
      }, { threshold: 0.08, rootMargin: '0px 0px 24px 0px' });
      targets.forEach(el => { el.classList.add('waiting'); reveal.observe(el); });
      root.classList.add('motion-ready');
    }
  }

  const preview = document.querySelector('#rotgen-preview');
  const tabs = [...preview.querySelectorAll('[data-preview-tab]')];
  const selectPreview = tab => {
    for (const button of tabs) {
      const selected = button === tab;
      button.setAttribute('aria-selected', String(selected));
      button.tabIndex = selected ? 0 : -1;
      const panel = preview.querySelector('#preview-' + button.dataset.previewTab);
      panel.hidden = !selected;
      if (selected) {
        const img = panel.querySelector('img');
        if (!img.getAttribute('src')) img.src = img.dataset.src;
      }
    }
  };
  document.querySelectorAll('[data-open-preview]').forEach(button => {
    button.addEventListener('click', () => {
      selectPreview(tabs[0]);
      preview.showModal();
      document.body.classList.add('preview-is-open');
    });
  });
  tabs.forEach((tab, index) => {
    tab.addEventListener('click', () => selectPreview(tab));
    tab.addEventListener('keydown', event => {
      let next;
      if (event.key === 'ArrowRight') next = (index + 1) % tabs.length;
      if (event.key === 'ArrowLeft') next = (index - 1 + tabs.length) % tabs.length;
      if (event.key === 'Home') next = 0;
      if (event.key === 'End') next = tabs.length - 1;
      if (next !== undefined) { event.preventDefault(); selectPreview(tabs[next]); tabs[next].focus(); }
    });
  });
  preview.querySelector('.preview-close').addEventListener('click', () => preview.close());
  preview.addEventListener('click', event => { if (event.target === preview) preview.close(); });
  preview.addEventListener('close', () => document.body.classList.remove('preview-is-open'));

  const motionOff = () => paused || reduced.matches;

  /* Live site preview: opens the real site in an iframe, zooming out of the card that was clicked. */
  const live = document.querySelector('#live-preview');
  const frame = live.querySelector('iframe');
  const liveTitle = live.querySelector('#live-title');
  const liveUrl = live.querySelector('.live-url');
  const liveExt = live.querySelector('.live-external');
  let lastTrigger = null;
  const openLive = trigger => {
    const url = trigger.dataset.liveUrl;
    lastTrigger = trigger;
    liveTitle.textContent = trigger.dataset.liveTitle;
    liveUrl.textContent = new URL(url).host.replace(/^www\./, '');
    liveExt.href = url;
    live.classList.remove('loaded');
    frame.title = trigger.dataset.liveTitle + ' live website';
    frame.src = url;
    live.showModal();
    document.body.classList.add('preview-is-open');
    if (motionOff()) return;
    const from = (trigger.querySelector('img') || trigger).getBoundingClientRect();
    const to = live.getBoundingClientRect();
    const dx = from.left + from.width / 2 - (to.left + to.width / 2);
    const dy = from.top + from.height / 2 - (to.top + to.height / 2);
    live.animate([
      { transform: `translate(${dx}px, ${dy}px) scale(${from.width / to.width}, ${from.height / to.height})`, opacity: .4, borderRadius: '14px' },
      { transform: 'none', opacity: 1, borderRadius: '5px' }
    ], { duration: 560, easing: 'cubic-bezier(.2,.8,.2,1)' });
  };
  const closeLive = () => {
    if (motionOff()) return live.close();
    live.animate([{ transform: 'none', opacity: 1 }, { transform: 'scale(.96) translateY(12px)', opacity: 0 }],
      { duration: 220, easing: 'ease-in' }).finished.then(() => live.close());
  };
  document.querySelectorAll('[data-live-url]').forEach(el => el.addEventListener('click', () => openLive(el)));
  frame.addEventListener('load', () => { if (frame.getAttribute('src')) live.classList.add('loaded'); });
  live.querySelector('.preview-close').addEventListener('click', closeLive);
  live.addEventListener('click', event => { if (event.target === live) closeLive(); });
  live.addEventListener('close', () => {
    frame.removeAttribute('src');
    document.body.classList.remove('preview-is-open');
    if (lastTrigger) lastTrigger.focus({ preventScroll: true });
  });

  if (reduced.matches) return;

  /* Hero name: letters rise in one at a time. Screen readers get the plain name. */
  const heading = document.querySelector('#hero-heading');
  heading.setAttribute('aria-label', heading.textContent.trim());
  let i = 0;
  [...heading.childNodes].forEach(node => {
    if (node.nodeType === 3) {
      const frag = document.createDocumentFragment();
      for (const ch of node.textContent) {
        const span = document.createElement('span');
        span.className = 'ch'; span.textContent = ch; span.style.setProperty('--i', i++);
        span.setAttribute('aria-hidden', 'true');
        frag.append(span);
      }
      node.replaceWith(frag);
    } else if (node.nodeType === 1 && node.tagName !== 'BR') {
      node.classList.add('ch'); node.style.setProperty('--i', i++); node.setAttribute('aria-hidden', 'true');
    }
  });
  heading.classList.add('split');

  /* Highlight numbers count up the first time they appear. */
  const counters = document.querySelectorAll('[data-count]');
  const countIO = new IntersectionObserver(entries => {
    for (const entry of entries) if (entry.isIntersecting) {
      const el = entry.target; countIO.unobserve(el);
      if (motionOff()) continue;
      const end = +el.dataset.count, pre = el.dataset.prefix || '', suf = el.dataset.suffix || '';
      const start = performance.now(), dur = 1300;
      const tick = now => {
        const t = Math.min(1, (now - start) / dur), e = 1 - Math.pow(1 - t, 4);
        el.textContent = pre + Math.round(end * e) + suf;
        if (t < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    }
  }, { threshold: .6 });
  counters.forEach(el => countIO.observe(el));

  /* Section headings decode from scrambled characters when they scroll in. */
  const glyphs = '01<>/{}[]=+*#$_';
  const decode = el => {
    const final = el.textContent; const len = final.length; let frame = 0;
    el.setAttribute('aria-label', final);
    const run = () => {
      let out = '';
      for (let k = 0; k < len; k++) {
        const settle = k * 1.6 + 8;
        out += frame >= settle || final[k] === ' ' ? final[k] : glyphs[(Math.random() * glyphs.length) | 0];
      }
      el.textContent = out;
      if (frame++ < len * 1.6 + 8) requestAnimationFrame(run); else el.textContent = final;
    };
    run();
  };
  const decIO = new IntersectionObserver(entries => {
    for (const entry of entries) if (entry.isIntersecting) { decIO.unobserve(entry.target); if (!motionOff()) decode(entry.target); }
  }, { threshold: .6 });
  document.querySelectorAll('h2.decode').forEach(el => decIO.observe(el));

  /* Hero glow follows the pointer a little. */
  const hero = document.querySelector('.hero');
  const bg = document.querySelector('.hero-bg');
  let raf = 0;
  hero.addEventListener('pointermove', event => {
    if (motionOff() || event.pointerType !== 'mouse' || raf) return;
    raf = requestAnimationFrame(() => {
      raf = 0;
      bg.style.setProperty('--mx', (event.clientX / innerWidth - .5).toFixed(3));
      bg.style.setProperty('--my', (event.clientY / innerHeight - .5).toFixed(3));
    });
  });

  /* Client cards tilt toward the pointer. */
  document.querySelectorAll('.client-shot').forEach(card => {
    card.addEventListener('pointermove', event => {
      if (motionOff() || event.pointerType !== 'mouse') return;
      const r = card.getBoundingClientRect();
      card.style.setProperty('--ry', ((event.clientX - r.left) / r.width - .5) * 8 + 'deg');
      card.style.setProperty('--rx', ((event.clientY - r.top) / r.height - .5) * -8 + 'deg');
    });
    card.addEventListener('pointerleave', () => { card.style.setProperty('--rx', '0deg'); card.style.setProperty('--ry', '0deg'); });
  });
})();
