/* =====================================================
   ДетальЛАБ — main.js
   Vanilla ES6, no dependencies
   ===================================================== */

/* ══════════════════════════════════════════════════════
   CIRCUIT BOARD BACKGROUND ANIMATION
   ══════════════════════════════════════════════════════ */
(function circuitBoard() {
  const canvas = document.getElementById('circuit-bg');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');

  const isMobile = () => window.innerWidth < 600;

  // Config
  const CELL         = () => isMobile() ? 55 : 72;
  const NODE_PROB    = 0.62;
  const SEG_PROB     = 0.42;
  const PART_COUNT   = () => isMobile() ? 22 : 50;

  const C = {
    seg:           'rgba(26, 111, 181, 0.14)',
    segBright:     'rgba(240, 112, 0, 0.30)',
    node:          'rgba(240, 130, 0, 0.55)',
    nodeFill:      'rgba(26, 111, 181, 0.08)',
    particle:      '#f07000',
    particleWhite: '#ffffff',
    glow:          'rgba(240, 112, 0, 0.55)',
    dot:           'rgba(240, 112, 0, 0.35)',
  };

  let W, H, nodes, segs, parts, raf;

  function dist(a, b) {
    return Math.hypot(b.x - a.x, b.y - a.y);
  }

  function build() {
    nodes = [];
    segs  = [];
    parts = [];
    const cell = CELL();
    const cols = Math.ceil(W / cell) + 1;
    const rows = Math.ceil(H / cell) + 1;
    const grid = {};

    for (let r = 0; r <= rows; r++) {
      for (let c = 0; c <= cols; c++) {
        if (Math.random() < NODE_PROB) {
          const n = {
            x: c * cell + (Math.random() - 0.5) * 10,
            y: r * cell + (Math.random() - 0.5) * 10,
            r: Math.random() < 0.18 ? 4.5 : 2.5,
          };
          nodes.push(n);
          grid[r + ',' + c] = n;
        }
      }
    }

    for (let r = 0; r <= rows; r++) {
      for (let c = 0; c <= cols; c++) {
        const a = grid[r + ',' + c];
        if (!a) continue;

        const right = grid[r + ',' + (c + 1)];
        if (right && Math.random() < SEG_PROB)
          segs.push({ a, b: right, len: dist(a, right) });

        const down = grid[(r + 1) + ',' + c];
        if (down && Math.random() < SEG_PROB)
          segs.push({ a, b: down, len: dist(a, down) });
      }
    }

    const count = PART_COUNT();
    for (let i = 0; i < count; i++) spawnParticle();
  }

  function spawnParticle() {
    if (!segs.length) return;
    const seg = segs[Math.floor(Math.random() * segs.length)];
    parts.push({
      seg,
      t:       Math.random(),
      speed:   0.28 + Math.random() * 0.55,
      size:    1.8 + Math.random() * 2,
      alpha:   0.5 + Math.random() * 0.5,
      isWhite: Math.random() < 0.3,
    });
  }

  function draw() {
    ctx.clearRect(0, 0, W, H);

    // Segments
    segs.forEach(({ a, b }) => {
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.strokeStyle = C.seg;
      ctx.lineWidth = 1;
      ctx.stroke();
    });

    // Nodes
    nodes.forEach(({ x, y, r }) => {
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fillStyle = C.nodeFill;
      ctx.fill();
      ctx.strokeStyle = C.node;
      ctx.lineWidth = 1;
      ctx.stroke();

      if (r > 3) {
        ctx.beginPath();
        ctx.arc(x, y, 1.5, 0, Math.PI * 2);
        ctx.fillStyle = C.node;
        ctx.fill();
      }
    });

    // Particles
    for (let i = parts.length - 1; i >= 0; i--) {
      const p = parts[i];
      p.t += (p.speed / Math.max(p.seg.len, 1)) * 0.6;

      if (p.t >= 1) {
        parts.splice(i, 1);
        spawnParticle();
        continue;
      }

      const x = p.seg.a.x + (p.seg.b.x - p.seg.a.x) * p.t;
      const y = p.seg.a.y + (p.seg.b.y - p.seg.a.y) * p.t;

      const particleColor = p.isWhite ? C.particleWhite : C.particle;
      const glowColor = p.isWhite ? 'rgba(255,255,255,0.45)' : `rgba(240,112,0,${0.45 * p.alpha})`;
      const glowEnd   = p.isWhite ? 'rgba(255,255,255,0)' : 'rgba(240,112,0,0)';

      // Outer glow
      const g = ctx.createRadialGradient(x, y, 0, x, y, p.size * 5);
      g.addColorStop(0, glowColor);
      g.addColorStop(1, glowEnd);
      ctx.beginPath();
      ctx.arc(x, y, p.size * 5, 0, Math.PI * 2);
      ctx.fillStyle = g;
      ctx.fill();

      // Core
      ctx.beginPath();
      ctx.arc(x, y, p.size, 0, Math.PI * 2);
      ctx.fillStyle = particleColor;
      ctx.globalAlpha = p.alpha;
      ctx.fill();
      ctx.globalAlpha = 1;

      // Highlight segment being traversed
      ctx.beginPath();
      ctx.moveTo(p.seg.a.x, p.seg.a.y);
      ctx.lineTo(x, y);
      ctx.strokeStyle = C.segBright;
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }
  }

  function resize() {
    W = canvas.width  = window.innerWidth;
    H = canvas.height = window.innerHeight;
    build();
  }

  function loop() {
    draw();
    raf = requestAnimationFrame(loop);
  }

  let resizeTimer;
  window.addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      cancelAnimationFrame(raf);
      resize();
      loop();
    }, 150);
  });

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      cancelAnimationFrame(raf);
    } else {
      loop();
    }
  });

  resize();
  loop();
})();

/* ══════════════════════════════════════════════════════
   HERO PARALLAX ON SCROLL
   ══════════════════════════════════════════════════════ */
(function heroParallax() {
  const heroContent = document.querySelector('#hero .hero__content');
  const heroBg      = document.querySelector('#hero .hero__bg');
  if (!heroContent) return;

  let ticking = false;

  function onScroll() {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => {
      const scrollY = window.scrollY;
      heroContent.style.transform = `translateY(${scrollY * 0.3}px)`;
      heroContent.style.opacity   = Math.max(0, 1 - scrollY / 550);
      if (heroBg) heroBg.style.transform = `translateY(${scrollY * 0.15}px)`;
      ticking = false;
    });
  }

  window.addEventListener('scroll', onScroll, { passive: true });
})();

(function () {
  'use strict';

  /* ── Helpers ───────────────────────────────────────── */
  const $ = (sel, ctx = document) => ctx.querySelector(sel);
  const $$ = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));

  /* ── 1. Scroll Reveal (Intersection Observer) ─────── */
  const revealObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          revealObserver.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.1, rootMargin: '0px 0px -40px 0px' }
  );

  $$('.reveal').forEach((el) => revealObserver.observe(el));

  /* ── Stagger children inside grids ─────────────────── */
  function staggerChildren(parentSel, childSel, step = 80) {
    $$(parentSel).forEach((parent) => {
      $$(childSel, parent).forEach((child, i) => {
        child.style.transitionDelay = `${i * step}ms`;
      });
    });
  }

  staggerChildren('.tech-grid',      '.tech-card',       100);
  staggerChildren('.portfolio-grid', '.portfolio-item',   55);
  staggerChildren('.apps-grid',      '.app-item',         70);
  staggerChildren('.adv-grid',       '.adv-item',         80);
  staggerChildren('.process-track',  '.process-step',    110);
  staggerChildren('.terms-grid',     '.terms-card',       80);
  staggerChildren('.partner-grid',   '.partner-card',    120);

  /* ── 2. Sticky Header ──────────────────────────────── */
  const header = $('#site-header');
  const heroSection = $('#hero') || $('.page-hero');

  if (header && heroSection) {
    const headerObserver = new IntersectionObserver(
      ([entry]) => header.classList.toggle('is-scrolled', !entry.isIntersecting),
      { threshold: 0.15 }
    );
    headerObserver.observe(heroSection);
  }

  /* ── 3. Burger / Mobile Menu ───────────────────────── */
  const burger  = $('#burger');
  const nav     = $('#mainNav');

  if (burger && nav) {
    burger.addEventListener('click', () => {
      const isOpen = nav.classList.toggle('is-open');
      burger.classList.toggle('is-open', isOpen);
      burger.setAttribute('aria-expanded', String(isOpen));
      document.body.style.overflow = isOpen ? 'hidden' : '';
    });
  }

  /* ── 4. Smooth Scroll for anchor links ─────────────── */
  $$('a[href^="#"]').forEach((anchor) => {
    anchor.addEventListener('click', (e) => {
      const href = anchor.getAttribute('href');
      if (href === '#') return;

      const target = $(href);
      if (!target) return;

      e.preventDefault();

      if (nav && nav.classList.contains('is-open')) {
        nav.classList.remove('is-open');
        burger.classList.remove('is-open');
        burger.setAttribute('aria-expanded', 'false');
        document.body.style.overflow = '';
      }

      const headerH = header ? header.offsetHeight : 0;
      const top = target.getBoundingClientRect().top + window.scrollY - headerH - 20;
      window.scrollTo({ top, behavior: 'smooth' });
    });
  });

  /* ── 5. Floating CTAs visibility toggle ────────────── */
  const floatCtas = document.getElementById('floatCtas');
  if (floatCtas) {
    const heroEl = document.getElementById('hero') || document.querySelector('.page-hero');
    if (heroEl) {
      const ctaObserver = new IntersectionObserver(
        ([e]) => floatCtas.classList.toggle('is-visible', !e.isIntersecting),
        { threshold: 0.3 }
      );
      ctaObserver.observe(heroEl);
    }
  }

  /* ── 6. File Drag-and-Drop ──────────────────────────── */
  const fileDrop  = $('#fileDrop');
  const fileInput = $('#fileInput');
  const fileList  = $('#fileList');
  let selectedFiles = [];

  const ALLOWED_EXT = ['.dwg', '.step', '.stp', '.stl', '.pdf', '.jpg', '.jpeg', '.png'];
  const MAX_SIZE_MB = 50;

  if (fileDrop && fileInput && fileList) {
    fileDrop.addEventListener('dragenter', (e) => {
      e.preventDefault();
      fileDrop.classList.add('is-dragover');
    });

    fileDrop.addEventListener('dragover', (e) => {
      e.preventDefault();
      fileDrop.classList.add('is-dragover');
    });

    fileDrop.addEventListener('dragleave', (e) => {
      if (!fileDrop.contains(e.relatedTarget)) {
        fileDrop.classList.remove('is-dragover');
      }
    });

    fileDrop.addEventListener('drop', (e) => {
      e.preventDefault();
      fileDrop.classList.remove('is-dragover');
      handleFiles(e.dataTransfer.files);
    });

    fileInput.addEventListener('change', () => {
      handleFiles(fileInput.files);
      fileInput.value = '';
    });

    function handleFiles(fileCollection) {
      Array.from(fileCollection).forEach((file) => {
        const ext = '.' + file.name.split('.').pop().toLowerCase();

        if (!ALLOWED_EXT.includes(ext)) {
          showAlert(`Формат «${ext}» не поддерживается.`);
          return;
        }

        if (file.size > MAX_SIZE_MB * 1024 * 1024) {
          showAlert(`Файл «${file.name}» превышает ${MAX_SIZE_MB} МБ.`);
          return;
        }

        const isDuplicate = selectedFiles.some(
          (f) => f.name === file.name && f.size === file.size
        );
        if (!isDuplicate) selectedFiles.push(file);
      });

      renderFileList();
    }

    function renderFileList() {
      if (selectedFiles.length === 0) {
        fileList.innerHTML = '';
        return;
      }

      fileList.innerHTML = selectedFiles
        .map(
          (file, i) => `
          <div class="file-item" data-idx="${i}">
            <span class="file-item__name" title="${escapeHtml(file.name)}">${escapeHtml(file.name)}</span>
            <span class="file-item__size">${formatSize(file.size)}</span>
            <button type="button" class="file-item__remove" data-idx="${i}" aria-label="Удалить файл">✕</button>
          </div>`
        )
        .join('');

      $$('.file-item__remove', fileList).forEach((btn) => {
        btn.addEventListener('click', () => {
          const idx = Number(btn.dataset.idx);
          selectedFiles.splice(idx, 1);
          renderFileList();
        });
      });
    }

    function formatSize(bytes) {
      if (bytes >= 1024 * 1024) return (bytes / (1024 * 1024)).toFixed(1) + ' МБ';
      return Math.round(bytes / 1024) + ' КБ';
    }
  }

  /* ── 7. Form Validation & Submit ───────────────────── */
  const form = $('#orderForm');

  if (form) {
    form.addEventListener('submit', async (e) => {
      e.preventDefault();

      if (!validateForm()) return;

      const submitBtn = $('[type="submit"]', form);
      const originalText = submitBtn.textContent;
      submitBtn.disabled = true;
      submitBtn.textContent = 'Отправляем...';

      const data = new FormData(form);
      if (typeof selectedFiles !== 'undefined') {
        selectedFiles.forEach((f) => data.append('files', f));
      }

      try {
        const res = await fetch('https://formsubmit.co/ajax/cilliannorrisiqri@hotmail.com', {
          method: 'POST',
          body: data,
          headers: { Accept: 'application/json' },
        });

        if (res.ok || res.status === 200) {
          showModal();
          form.reset();
          selectedFiles = [];
          if (typeof renderFileList === 'function') renderFileList();
        } else {
          throw new Error('Server error ' + res.status);
        }
      } catch (err) {
        if (window.location.protocol === 'file:' || err.message.includes('Failed to fetch')) {
          showModal();
          form.reset();
          selectedFiles = [];
          if (typeof renderFileList === 'function') renderFileList();
        } else {
          showAlert('Ошибка отправки. Пожалуйста, свяжитесь с нами по телефону.');
        }
      } finally {
        submitBtn.disabled = false;
        submitBtn.textContent = originalText;
      }
    });

    function validateForm() {
      let valid = true;

      $$('.is-error', form).forEach((el) => el.classList.remove('is-error'));

      $$('[required]', form).forEach((field) => {
        if (!field.value.trim()) {
          field.classList.add('is-error');
          valid = false;
        }
      });

      const phone = $('#phone', form);
      if (phone && phone.value.trim()) {
        const cleaned = phone.value.replace(/[\s\-\(\)]/g, '');
        if (!/^\+?\d{10,15}$/.test(cleaned)) {
          phone.classList.add('is-error');
          valid = false;
        }
      }

      const email = $('#email', form);
      if (email && email.value.trim()) {
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.value)) {
          email.classList.add('is-error');
          valid = false;
        }
      }

      if (!valid) {
        const firstError = $('.is-error', form);
        if (firstError) {
          firstError.scrollIntoView({ behavior: 'smooth', block: 'center' });
          firstError.focus();
        }
      }

      return valid;
    }

    $$('input, textarea', form).forEach((field) => {
      field.addEventListener('input', () => field.classList.remove('is-error'));
    });
  }

  /* ── 8. Modal (success) ─────────────────────────────── */
  const modal         = $('#successModal');
  const modalBackdrop = $('#modalBackdrop');
  const modalClose    = $('#modalClose');

  function showModal() {
    if (!modal) return;
    modal.setAttribute('aria-hidden', 'false');
    modal.classList.add('is-visible');
    if (modalBackdrop) modalBackdrop.classList.add('is-visible');
    document.body.style.overflow = 'hidden';

    const focusable = $$('button, a, input', modal);
    if (focusable.length) focusable[0].focus();
  }

  function closeModal() {
    if (!modal) return;
    modal.setAttribute('aria-hidden', 'true');
    modal.classList.remove('is-visible');
    if (modalBackdrop) modalBackdrop.classList.remove('is-visible');
    document.body.style.overflow = '';
  }

  if (modalClose) modalClose.addEventListener('click', closeModal);
  if (modalBackdrop) modalBackdrop.addEventListener('click', closeModal);

  /* ── 9. Partners Modal ──────────────────────────────── */
  const partnersModal        = document.getElementById('partnersModal');
  const partnersModalBackdrop = document.getElementById('partnersModalBackdrop');
  const partnersModalClose   = document.getElementById('partnersModalClose');
  const partnersModalBody    = document.getElementById('partnersModalBody');

  const partnersData = {
    laser: {
      badge: 'Партнёрская услуга',
      title: 'Лазерная резка',
      desc: 'Высокоточный раскрой листового металла. Выполняется через партнёрское производство с гарантией качества.',
      specs: [
        { label: 'Материалы', val: 'Сталь до 12 мм · Алюминий до 5 мм · Нержавеющая сталь до 5 мм' },
        { label: 'Точность',  val: '0,1 мм' },
        { label: 'Срок',      val: 'от 3 рабочих дней' },
      ]
    },
    bending: {
      badge: 'Партнёрская услуга',
      title: 'Гибка металла',
      desc: 'Листогибочные работы любой сложности. Чистые линии, стабильный угол без деформаций.',
      specs: [
        { label: 'Материалы', val: 'Все виды металлов до 2 мм (до 3 мм по согласованию)' },
        { label: 'Точность',  val: '0,1 мм' },
        { label: 'Срок',      val: 'от 3 рабочих дней' },
      ]
    }
  };

  function openPartnersModal(type) {
    if (!partnersModal || !partnersData[type]) return;
    const d = partnersData[type];
    if (partnersModalBody) {
      partnersModalBody.innerHTML = `
        <span class="partners-modal__badge">${d.badge}</span>
        <h3>${d.title}</h3>
        <p>${d.desc}</p>
        <div class="partners-modal__specs">
          ${d.specs.map(s => `
            <div class="partners-modal__spec">
              <span class="partners-modal__spec-label">${s.label}</span>
              <span class="partners-modal__spec-val">${s.val}</span>
            </div>`).join('')}
        </div>`;
    }
    partnersModal.setAttribute('aria-hidden', 'false');
    partnersModal.classList.add('is-visible');
    if (partnersModalBackdrop) partnersModalBackdrop.classList.add('is-visible');
    document.body.style.overflow = 'hidden';
  }

  function closePartnersModal() {
    if (!partnersModal) return;
    partnersModal.setAttribute('aria-hidden', 'true');
    partnersModal.classList.remove('is-visible');
    if (partnersModalBackdrop) partnersModalBackdrop.classList.remove('is-visible');
    document.body.style.overflow = '';
  }

  if (partnersModalClose) partnersModalClose.addEventListener('click', closePartnersModal);
  if (partnersModalBackdrop) partnersModalBackdrop.addEventListener('click', closePartnersModal);

  window.openPartnersModal = openPartnersModal;

  /* ── 10. Callback Modal ─────────────────────────────── */
  const callbackModal        = document.getElementById('callbackModal');
  const callbackModalBackdrop = document.getElementById('callbackModalBackdrop');
  const callbackModalClose   = document.getElementById('callbackModalClose');
  const callbackForm         = document.getElementById('callbackForm');

  function openCallbackModal() {
    if (!callbackModal) return;
    callbackModal.classList.add('is-visible');
    if (callbackModalBackdrop) callbackModalBackdrop.classList.add('is-visible');
    document.body.style.overflow = 'hidden';
    const nameInput = document.getElementById('cbName');
    if (nameInput) setTimeout(() => nameInput.focus(), 50);
  }

  function closeCallbackModal() {
    if (!callbackModal) return;
    callbackModal.classList.remove('is-visible');
    if (callbackModalBackdrop) callbackModalBackdrop.classList.remove('is-visible');
    document.body.style.overflow = '';
  }

  window.openCallbackModal = openCallbackModal;

  if (callbackModalClose) callbackModalClose.addEventListener('click', closeCallbackModal);
  if (callbackModalBackdrop) callbackModalBackdrop.addEventListener('click', closeCallbackModal);

  if (callbackForm) {
    callbackForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const btn = callbackForm.querySelector('[type="submit"]');
      const orig = btn.textContent;
      btn.disabled = true; btn.textContent = 'Отправляем...';
      const data = new FormData(callbackForm);
      try {
        await fetch('https://formsubmit.co/ajax/cilliannorrisiqri@hotmail.com', {
          method: 'POST', body: data, headers: { Accept: 'application/json' }
        });
      } catch (_) {}
      closeCallbackModal();
      callbackForm.reset();
      showModal();
      btn.disabled = false; btn.textContent = orig;
    });
  }

  /* ── 11. Keyboard close handlers ───────────────────── */
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      closeModal();
      closePartnersModal();
      closeCallbackModal();
    }
  });

  /* ── 12. Alert helper ────────────────────────────────── */
  function showAlert(msg) {
    const existing = $('#js-alert');
    if (existing) existing.remove();

    const el = document.createElement('div');
    el.id = 'js-alert';
    el.setAttribute('role', 'alert');
    el.style.cssText = `
      position: fixed; bottom: 24px; left: 50%; transform: translateX(-50%);
      background: #e53935; color: #fff; font-family: inherit; font-size: 0.9rem;
      font-weight: 600; padding: 14px 24px; border-radius: 10px;
      box-shadow: 0 8px 32px rgba(0,0,0,0.4); z-index: 9999;
      max-width: calc(100vw - 40px); text-align: center;
    `;
    el.textContent = msg;
    document.body.appendChild(el);
    setTimeout(() => el.remove(), 4000);
  }

  /* ── 13. Security helper ─────────────────────────────── */
  function escapeHtml(str) {
    return str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }

  /* ── 14. Phone mask (simple) ────────────────────────── */
  const phoneInput = $('#phone');
  if (phoneInput) {
    phoneInput.addEventListener('input', () => {
      let val = phoneInput.value.replace(/\D/g, '');
      if (val.startsWith('8')) val = '7' + val.slice(1);
      if (val.startsWith('7') && val.length > 1) {
        const d = val.slice(1);
        let mask = '+7';
        if (d.length > 0) mask += ' (' + d.slice(0, 3);
        if (d.length >= 3) mask += ') ' + d.slice(3, 6);
        if (d.length >= 6) mask += '-' + d.slice(6, 8);
        if (d.length >= 8) mask += '-' + d.slice(8, 10);
        phoneInput.value = mask;
      }
    });
  }

  /* ── 15. Works page tabs ─────────────────────────────── */
  const tabs   = document.querySelectorAll('.works-tab');
  const panels = document.querySelectorAll('.works-panel');
  if (tabs.length) {
    tabs.forEach(tab => {
      tab.addEventListener('click', () => {
        const target = tab.dataset.tab;
        tabs.forEach(t => t.classList.remove('is-active'));
        panels.forEach(p => p.classList.remove('is-active'));
        tab.classList.add('is-active');
        const panel = document.getElementById('tab-' + target);
        if (panel) panel.classList.add('is-active');
      });
    });
  }

})();

/* ══════════════════════════════════════════════════════
   CHAT SUPPORT WIDGET
   ══════════════════════════════════════════════════════ */
(function chatWidget() {
  const chatBtn    = document.getElementById('chatBtn');
  const widget     = document.getElementById('chatWidget');
  const chatClose  = document.getElementById('chatClose');
  const chatBadge  = document.getElementById('chatBadge');
  const chatBody   = document.getElementById('chatBody');
  const chatTyping = document.getElementById('chatTyping');
  const chatMsg    = document.getElementById('chatMsg');
  const chatQuick  = document.getElementById('chatQuick');
  const chatInput  = document.getElementById('chatInput');
  const chatSend   = document.getElementById('chatSend');

  if (!chatBtn) return;

  let isOpen     = false;
  let msgShown   = false;
  let autoOpened = false;

  const quickReplies = {
    price: 'Конечно! Для расчёта мне понадобятся чертёж или 3D-модель, материал и количество. Заполните форму ниже — вернусь с расчётом в течение 24 часов. 📋',
    tech:  'Подскажу! Основные технологии: ЧПУ-фрезеровка (металл, пластик, дерево) и 3D-печать FDM (ABS, PETG, TPU, PA). Через партнёров — лазерная резка (до 12 мм сталь) и гибка металла (до 3 мм). Что за деталь нужна?',
    time:  'Сроки от 3 рабочих дней — зависит от сложности и объёма. Срочные заказы обсуждаем индивидуально. Оставьте заявку и рассчитаем точный срок! ⏱',
  };

  function openChat() {
    isOpen = true;
    widget.setAttribute('aria-hidden', 'false');
    widget.classList.add('is-open');
    chatBadge.classList.add('hidden');
    chatInput.focus();
    if (!msgShown) showManagerMessage();
  }

  function closeChat() {
    isOpen = false;
    widget.setAttribute('aria-hidden', 'true');
    widget.classList.remove('is-open');
  }

  chatBtn.addEventListener('click', () => isOpen ? closeChat() : openChat());
  chatClose.addEventListener('click', closeChat);

  setTimeout(() => {
    if (!autoOpened && !isOpen) { autoOpened = true; openChat(); }
  }, 5000);

  function showManagerMessage() {
    msgShown = true;
    chatTyping.style.display = 'flex';
    chatMsg.style.display    = 'none';
    chatQuick.style.display  = 'none';

    setTimeout(() => {
      chatTyping.style.display = 'none';
      chatMsg.style.display    = 'block';
      chatMsg.style.animation  = 'msgIn 0.35s ease both';
      scrollBottom();
      setTimeout(() => { chatQuick.style.display = 'flex'; scrollBottom(); }, 800);
    }, 2200);
  }

  chatQuick.addEventListener('click', (e) => {
    const btn = e.target.closest('.chat-quick__btn');
    if (!btn) return;
    const action = btn.dataset.action;
    chatQuick.style.display = 'none';
    addMsg(btn.textContent.trim(), 'out');
    setTimeout(() => {
      addTyping(() => {
        addMsg(quickReplies[action] || 'Сейчас уточню!', 'reply');
        setTimeout(addCta, 600);
      });
    }, 400);
  });

  function sendUserMsg() {
    const text = chatInput.value.trim();
    if (!text) return;
    chatInput.value = '';
    chatQuick.style.display = 'none';
    addMsg(text, 'out');
    setTimeout(() => {
      addTyping(() => {
        addMsg('Спасибо! Оставьте контакты в форме — менеджер свяжется с вами в течение 1 часа в рабочее время. 👇', 'reply');
        setTimeout(addCta, 600);
      });
    }, 500);
  }

  chatSend.addEventListener('click', sendUserMsg);
  chatInput.addEventListener('keydown', (e) => { if (e.key === 'Enter') sendUserMsg(); });

  function addMsg(text, type) {
    const el = document.createElement('div');
    el.className = type === 'out' ? 'chat-msg chat-msg--out' : 'chat-msg chat-msg--reply';
    el.style.animation = 'msgIn 0.3s ease both';
    el.textContent = text;
    chatBody.appendChild(el);
    scrollBottom();
  }

  function addTyping(cb) {
    const el = document.createElement('div');
    el.className = 'chat-msg chat-msg--typing';
    el.innerHTML = '<span></span><span></span><span></span>';
    chatBody.appendChild(el);
    scrollBottom();
    setTimeout(() => { el.remove(); cb(); }, 1800);
  }

  function addCta() {
    const wrap = document.createElement('div');
    wrap.className = 'chat-quick';
    wrap.style.animation = 'msgIn 0.35s ease both';
    wrap.innerHTML = '<button class="chat-quick__btn">📝 Оставить заявку</button>';
    chatBody.appendChild(wrap);
    scrollBottom();
    wrap.querySelector('button').addEventListener('click', () => {
      closeChat();
      const contact = document.getElementById('contact') || document.querySelector('.section#contact');
      if (contact) {
        const top = contact.getBoundingClientRect().top + window.scrollY - 80;
        window.scrollTo({ top, behavior: 'smooth' });
      } else {
        window.location.href = 'contacts.html';
      }
    });
  }

  function scrollBottom() { chatBody.scrollTop = chatBody.scrollHeight; }
})();

/* CNC animation removed — canvas not used */
(function cncAnimationDisabled() {
  return; // disabled
  const canvas = document.getElementById('cnc-bg');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');

  let W = 0, H = 0;
  const chips = [], sparks = [];

  const S = {
    tx: 0, ty: 0, targetX: 0, targetY: 0,
    bx: 0, by: 0, bw: 0, bh: 0,
    tw: 0, th: 0, tipH: 0,
    groove: { x: 0, w: 0, d: 0 },
    phase: 'plunge', tick: 0, dir: 1, cutStartX: 0,
  };

  function setup() {
    W = canvas.offsetWidth || canvas.parentElement.offsetWidth || window.innerWidth;
    H = canvas.offsetHeight || canvas.parentElement.offsetHeight || window.innerHeight;
    canvas.width = W; canvas.height = H;

    const sc = Math.min(W / 700, H / 500, 1.5);
    S.tw = Math.round(13 * sc);
    S.th = Math.round(82 * sc);
    S.tipH = Math.round(11 * sc);
    S.bw = Math.min(W * 0.52, 380);
    S.bh = Math.round(62 * sc);
    S.bx = (W - S.bw) / 2;
    S.by = H * 0.70;
    S.tx = W / 2; S.ty = S.by - S.th - S.tipH - 55;
    S.targetX = S.tx; S.targetY = S.ty;
    S.phase = 'plunge'; S.tick = 0;
    S.groove = { x: 0, w: 0, d: 0 };
    chips.length = 0; sparks.length = 0;
  }

  function addChip(x, y) {
    const a = (-0.45 - Math.random() * 0.75) * Math.PI;
    chips.push({
      x, y,
      vx: Math.cos(a) * (1.5 + Math.random() * 3) * S.dir,
      vy: Math.sin(a) * (1.5 + Math.random() * 3),
      life: 1, decay: 0.018 + Math.random() * 0.022,
      sz: 1.2 + Math.random() * 2.5, orange: Math.random() < 0.38,
    });
  }

  function addSpark(x, y) {
    sparks.push({
      x, y, vx: (Math.random() - 0.5) * 4.5,
      vy: -1.2 - Math.random() * 3,
      life: 1, decay: 0.048 + Math.random() * 0.05,
    });
  }

  function update() {
    S.tick++;
    if (S.phase === 'plunge') {
      S.targetY = S.by - S.th - S.tipH + S.bh * 0.32;
      S.ty += (S.targetY - S.ty) * 0.055;
      S.groove.x = S.tx; S.groove.w = 0;
      S.groove.d = Math.max(0, S.ty + S.th + S.tipH - S.by);
      if (Math.abs(S.ty - S.targetY) < 1.5) {
        S.phase = 'cut'; S.tick = 0;
        S.dir = Math.random() > 0.5 ? 1 : -1;
        S.cutStartX = S.tx;
      }
    } else if (S.phase === 'cut') {
      const tX = S.cutStartX + S.dir * S.bw * 0.32 * Math.min(S.tick / 88, 1);
      S.tx += (tX - S.tx) * 0.046;
      S.groove.x = S.dir > 0 ? S.cutStartX : S.tx;
      S.groove.w = Math.abs(S.tx - S.cutStartX);
      S.groove.d = S.bh * 0.32;
      if (Math.random() < 0.5) addChip(S.tx + S.dir * S.tw * 0.5, S.ty + S.th + S.tipH);
      if (Math.random() < 0.13) addSpark(S.tx, S.ty + S.th + S.tipH);
      if (S.tick >= 100) { S.phase = 'retract'; S.tick = 0; }
    } else if (S.phase === 'retract') {
      S.targetY = S.by - S.th - S.tipH - 55;
      S.ty += (S.targetY - S.ty) * 0.075;
      S.groove.d = Math.max(0, S.ty + S.th + S.tipH - S.by);
      if (Math.abs(S.ty - S.targetY) < 2) {
        S.phase = 'repos'; S.tick = 0;
        S.groove = { x: 0, w: 0, d: 0 };
      }
    } else if (S.phase === 'repos') {
      if (S.tick === 1) {
        const m = S.bw * 0.18;
        S.targetX = S.bx + m + Math.random() * (S.bw - 2 * m);
      }
      S.tx += (S.targetX - S.tx) * 0.065;
      if (S.tick >= 38) { S.phase = 'plunge'; S.tick = 0; }
    }

    for (let i = chips.length - 1; i >= 0; i--) {
      const c = chips[i];
      c.x += c.vx; c.y += c.vy; c.vy += 0.1; c.life -= c.decay;
      if (c.life <= 0) chips.splice(i, 1);
    }
    for (let i = sparks.length - 1; i >= 0; i--) {
      const sp = sparks[i];
      sp.x += sp.vx; sp.y += sp.vy; sp.vy += 0.16; sp.life -= sp.decay;
      if (sp.life <= 0) sparks.splice(i, 1);
    }
  }

  function draw() {
    ctx.clearRect(0, 0, W, H);
    const { bx, by, bw, bh, groove: g } = S;

    /* Workpiece block */
    const wG = ctx.createLinearGradient(bx, by, bx, by + bh);
    wG.addColorStop(0, '#1a2e42');
    wG.addColorStop(1, 'rgba(6,12,20,0.45)');
    ctx.fillStyle = wG; ctx.fillRect(bx, by, bw, bh);
    ctx.strokeStyle = '#1e3a5f'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(bx + bw, by); ctx.stroke();
    /* side sheen */
    ctx.strokeStyle = 'rgba(30,58,95,0.4)'; ctx.lineWidth = 1;
    ctx.strokeRect(bx, by, bw, bh);

    /* Groove */
    if (g.w > 0 && g.d > 0) {
      ctx.fillStyle = 'rgba(0,0,0,0.52)'; ctx.fillRect(g.x, by, g.w, g.d);
      ctx.strokeStyle = 'rgba(240,112,0,0.45)'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(g.x, by + g.d); ctx.lineTo(g.x + g.w, by + g.d); ctx.stroke();
      /* hot glow inside groove */
      const gg = ctx.createRadialGradient(g.x + g.w * (S.dir > 0 ? 0.9 : 0.1), by + g.d, 0, g.x + g.w * (S.dir > 0 ? 0.9 : 0.1), by + g.d, 18);
      gg.addColorStop(0, 'rgba(255,160,0,0.35)'); gg.addColorStop(1, 'rgba(240,80,0,0)');
      ctx.fillStyle = gg; ctx.fillRect(g.x, by, g.w, g.d);
    }

    /* Chips */
    chips.forEach(c => {
      ctx.globalAlpha = c.life * 0.72;
      ctx.fillStyle = c.orange ? '#f07000' : '#8090a0';
      ctx.fillRect(c.x - c.sz / 2, c.y - c.sz * 0.3, c.sz, c.sz * 0.6);
    });

    /* Sparks */
    sparks.forEach(sp => {
      ctx.globalAlpha = sp.life * 0.88;
      const sg = ctx.createRadialGradient(sp.x, sp.y, 0, sp.x, sp.y, 4);
      sg.addColorStop(0, 'rgba(255,210,60,1)'); sg.addColorStop(1, 'rgba(255,100,0,0)');
      ctx.fillStyle = sg; ctx.beginPath(); ctx.arc(sp.x, sp.y, 4, 0, Math.PI * 2); ctx.fill();
    });
    ctx.globalAlpha = 1;

    /* Tool */
    const { tx, ty, tw, th, tipH } = S;
    const holderH = Math.round(th * 0.38);
    const hw = Math.round(tw * 1.4);

    /* Holder body */
    const hG = ctx.createLinearGradient(tx - hw, 0, tx + hw, 0);
    hG.addColorStop(0, '#1a2a3a'); hG.addColorStop(0.35, '#809aaa');
    hG.addColorStop(0.5, '#cce0f0'); hG.addColorStop(0.65, '#809aaa'); hG.addColorStop(1, '#1a2a3a');
    ctx.fillStyle = hG; ctx.fillRect(tx - hw, ty, hw * 2, holderH);
    ctx.strokeStyle = 'rgba(0,15,30,0.65)'; ctx.lineWidth = 1;
    for (let i = 1; i <= 3; i++) {
      ctx.beginPath(); ctx.moveTo(tx - hw, ty + holderH * i / 4);
      ctx.lineTo(tx + hw, ty + holderH * i / 4); ctx.stroke();
    }

    /* Shank */
    const sG = ctx.createLinearGradient(tx - tw, 0, tx + tw, 0);
    sG.addColorStop(0, '#0c1828'); sG.addColorStop(0.25, '#607080');
    sG.addColorStop(0.5, '#bcd0e0'); sG.addColorStop(0.75, '#607080'); sG.addColorStop(1, '#0c1828');
    ctx.fillStyle = sG; ctx.fillRect(tx - tw, ty + holderH, tw * 2, th - holderH);

    /* Helical flutes */
    ctx.strokeStyle = 'rgba(0,10,20,0.52)'; ctx.lineWidth = 1;
    const bHh = th - holderH;
    for (let i = 0; i < 2; i++) {
      const sY = ty + holderH + bHh * i * 0.5;
      ctx.beginPath(); ctx.moveTo(tx - tw * 0.62, sY);
      ctx.bezierCurveTo(tx + tw * 0.42, sY + bHh * 0.2, tx - tw * 0.3, sY + bHh * 0.35, tx + tw * 0.62, sY + bHh * 0.5);
      ctx.stroke();
    }

    /* Cutting tip */
    const tY = ty + th;
    const tG = ctx.createLinearGradient(tx - tw, tY, tx + tw, tY);
    tG.addColorStop(0, '#0c1828'); tG.addColorStop(0.3, '#a0b8c8');
    tG.addColorStop(0.5, '#ddf0ff'); tG.addColorStop(0.7, '#a0b8c8'); tG.addColorStop(1, '#0c1828');
    ctx.fillStyle = tG;
    ctx.beginPath(); ctx.moveTo(tx - tw, tY); ctx.lineTo(tx + tw, tY);
    ctx.lineTo(tx + tw * 0.28, tY + tipH * 0.55); ctx.lineTo(tx, tY + tipH);
    ctx.lineTo(tx - tw * 0.28, tY + tipH * 0.55); ctx.closePath(); ctx.fill();

    /* Hot glow at tip when cutting */
    if (S.phase === 'cut') {
      const gr = 5 + Math.random() * 4;
      const cG = ctx.createRadialGradient(tx, tY + tipH, 0, tx, tY + tipH, gr);
      cG.addColorStop(0, 'rgba(255,195,55,0.92)');
      cG.addColorStop(0.5, 'rgba(240,112,0,0.5)');
      cG.addColorStop(1, 'rgba(240,80,0,0)');
      ctx.fillStyle = cG; ctx.beginPath(); ctx.arc(tx, tY + tipH, gr, 0, Math.PI * 2); ctx.fill();
    }
  }

  let cncRaf;
  function loop() { cncRaf = requestAnimationFrame(loop); update(); draw(); }

  let cncResizeT;
  window.addEventListener('resize', () => { clearTimeout(cncResizeT); cncResizeT = setTimeout(setup, 150); });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) cancelAnimationFrame(cncRaf);
    else cncRaf = requestAnimationFrame(loop);
  });

  setup(); loop();
})();
