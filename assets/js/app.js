(function () {
  'use strict';

  const DOMAINS = [
    { id: 'all', label: '全部方向' },
    { id: 'vla', label: 'VLA / 策略' },
    { id: 'world-model', label: '世界模型' },
    { id: 'humanoid', label: '人形与运控' },
    { id: 'dexterous', label: '灵巧手与操作' },
    { id: 'sim2real', label: '仿真与 Sim2Real' },
    { id: 'data-eval', label: '数据与评测' },
    { id: 'hardware', label: '硬件与系统' },
  ];

  const DOMAIN_LABEL = Object.fromEntries(DOMAINS.map((d) => [d.id, d.label]));

  const WORK_TYPE_LABEL = {
    paper: '论文',
    model: '开源模型',
    open_source: '开源项目',
    hardware: '硬件真机',
    tool: '工具',
    platform: '社区平台',
    guide: '调研教程',
    competition: '竞赛方案',
    other: '社区成果',
  };

  const state = {
    works: [],
    updates: [],
    domain: 'all',
    query: '',
    onlyOss: false,
  };

  const $ = (sel) => document.querySelector(sel);

  function escapeHtml(s) {
    return String(s || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function showToast(msg) {
    const el = $('#toast');
    if (!el) return;
    el.textContent = msg;
    el.hidden = false;
    clearTimeout(showToast._t);
    showToast._t = setTimeout(() => {
      el.hidden = true;
    }, 2400);
  }

  async function copyText(text, okMsg) {
    try {
      await navigator.clipboard.writeText(text);
      showToast(okMsg || '已复制到剪贴板');
    } catch (_) {
      showToast('请手动复制：' + text);
    }
  }

  function renderDomainPills() {
    const host = $('#domain-filters');
    if (!host) return;
    host.innerHTML = DOMAINS.map((d) => {
      const cnt = d.id === 'all'
        ? state.works.length
        : state.works.filter((w) => w.domain === d.id).length;
      return `<button class="pill ${state.domain === d.id ? 'is-active' : ''}" type="button" data-domain="${d.id}">${d.label} (${cnt})</button>`;
    }).join('');
  }

  function filteredWorks() {
    const q = state.query.trim().toLowerCase();
    return state.works.filter((w) => {
      if (state.domain !== 'all' && w.domain !== state.domain) return false;
      if (state.onlyOss && !w.open_source) return false;
      if (!q) return true;
      const hay = [
        w.title, w.subtitle, w.authors, w.org, w.venue, w.tldr,
        WORK_TYPE_LABEL[w.work_type] || w.work_type || '',
        w.promo_quote, w.submitted_by, ...(w.tags || []),
      ].join(' ').toLowerCase();
      return hay.includes(q);
    });
  }

  function renderWorks() {
    const grid = $('#works-grid');
    const countEl = $('#works-count');
    const statEl = $('#stat-works');
    if (statEl) statEl.textContent = String(state.works.length);
    const items = filteredWorks();
    if (countEl) {
      countEl.textContent = `当前展示 ${items.length} / ${state.works.length} 项群友工作`;
    }
    if (!grid) return;
    if (!items.length) {
      grid.innerHTML = '<div class="empty-state">没有匹配的群友工作，试试切换方向或清空搜索词。</div>';
      return;
    }

    grid.innerHTML = items.map((w, idx) => {
      const links = (w.links || []).slice(0, 3).map((lk) => (
        `<a class="chip-link" href="${escapeHtml(lk.url)}" target="_blank" rel="noopener" data-stop>${escapeHtml(lk.label)} ↗</a>`
      )).join('');
      const typeLabel = WORK_TYPE_LABEL[w.work_type] || '';
      const typeBadge = typeLabel
        ? `<span class="badge badge--type">${escapeHtml(typeLabel)}</span>`
        : '';
      const wikiBadge = w.wiki_entry_id
        ? `<span class="badge badge--wiki">EAI Wiki 联动</span>`
        : '';
      const ossBadge = w.open_source
        ? `<span class="badge badge--oss">已开源</span>`
        : '';
      const sampleBadge = w.is_seed_example
        ? `<span class="badge badge--sample">展示样例</span>`
        : '';
      const quote = w.promo_quote
        ? `<p class="work-quote">💬 ${escapeHtml(w.submitted_by || '群友')}：${escapeHtml(w.promo_quote)}</p>`
        : '';
      const delay = Math.min(idx, 7) * 55;
      return `
        <article class="work-card reveal" style="--delay:${delay}ms" data-work-id="${escapeHtml(w.id)}">
          <div class="work-badges">
            <span class="badge badge--domain">${escapeHtml(DOMAIN_LABEL[w.domain] || w.domain)}</span>
            ${typeBadge}
            <span class="badge">${escapeHtml(w.venue || String(w.year || ''))}</span>
            ${ossBadge}
            ${wikiBadge}
            ${sampleBadge}
          </div>
          <div>
            <h3 class="work-title">${escapeHtml(w.title)}</h3>
            ${w.subtitle ? `<p class="work-sub">${escapeHtml(w.subtitle)}</p>` : ''}
          </div>
          <p class="work-authors">${escapeHtml(w.authors || '')}${w.org ? ' · ' + escapeHtml(w.org) : ''}</p>
          <p class="work-tldr">${escapeHtml(w.tldr)}</p>
          ${quote}
          <div class="work-footer">
            <div class="work-links">
              ${links}
              <button class="chip-link" type="button" data-share-work="${escapeHtml(w.id)}" data-stop>复制卡片链接</button>
            </div>
            <span class="work-date">${escapeHtml(w.submitted_at || '')}</span>
          </div>
        </article>`;
    }).join('');
    observeReveals(grid);
  }

  function openWorkModal(workId) {
    const w = state.works.find((x) => x.id === workId);
    const modal = $('#work-modal');
    const body = $('#modal-body');
    if (!w || !modal || !body) return;
    const shareUrl = `${location.origin}${location.pathname}#work=${encodeURIComponent(w.id)}`;
    const highlights = (w.highlights || []).map((h) => `<li>${escapeHtml(h)}</li>`).join('');
    const links = (w.links || []).map((lk) => (
      `<a class="btn btn--ghost btn--sm" href="${escapeHtml(lk.url)}" target="_blank" rel="noopener">${escapeHtml(lk.label)} ↗</a>`
    )).join('');
    const wikiBtn = w.wiki_entry_id
      ? `<a class="btn btn--ghost btn--sm" href="https://dreamfallenflowers.github.io/eai-wiki/#/entry/${encodeURIComponent(w.wiki_entry_id)}" target="_blank" rel="noopener">在 EAI Wiki 查看词条 ↗</a>`
      : '';

    const typeLabel = WORK_TYPE_LABEL[w.work_type] || '';
    body.innerHTML = `
      <div class="work-badges" style="margin-bottom:12px;">
        <span class="badge badge--domain">${escapeHtml(DOMAIN_LABEL[w.domain] || w.domain)}</span>
        ${typeLabel ? `<span class="badge badge--type">${escapeHtml(typeLabel)}</span>` : ''}
        <span class="badge">${escapeHtml(w.venue || String(w.year || ''))}</span>
        ${w.open_source ? '<span class="badge badge--oss">已开源</span>' : ''}
        <span class="badge">ID: ${escapeHtml(w.id)}</span>
      </div>
      <h2 id="modal-title" style="margin:0 0 6px;font-size:22px;">${escapeHtml(w.title)}</h2>
      ${w.subtitle ? `<p style="margin:0 0 8px;color:var(--ink-dim);">${escapeHtml(w.subtitle)}</p>` : ''}
      <p style="margin:0 0 14px;font-size:13px;color:var(--ink-muted);">${escapeHtml(w.authors || '')}${w.org ? ' · ' + escapeHtml(w.org) : ''}</p>
      <p style="margin:0 0 14px;font-size:14.5px;">${escapeHtml(w.tldr)}</p>
      ${w.promo_quote ? `<p class="work-quote">💬 群友 ${escapeHtml(w.submitted_by || '群友')} 在群内分享：${escapeHtml(w.promo_quote)}</p>` : ''}
      ${highlights ? `<div class="modal-section-title">核心亮点</div><ul class="modal-list">${highlights}</ul>` : ''}
      <div class="modal-section-title">相关链接与分享</div>
      <div style="display:flex;flex-wrap:wrap;gap:10px;margin-top:8px;">
        ${links}
        ${wikiBtn}
        <button class="btn btn--orange btn--sm" type="button" id="modal-share-btn">复制专属分享链接</button>
      </div>
    `;
    modal.hidden = false;
    $('#modal-share-btn')?.addEventListener('click', () => copyText(shareUrl, '已复制作品专属链接，可直接转发朋友圈/知乎！'));
    if (location.hash !== `#work=${w.id}`) {
      history.replaceState(null, '', `#work=${encodeURIComponent(w.id)}`);
    }
  }

  function closeWorkModal() {
    const modal = $('#work-modal');
    if (modal) modal.hidden = true;
    if (location.hash.startsWith('#work=')) {
      history.replaceState(null, '', '#works');
    }
  }

  function renderUpdates() {
    const host = $('#updates-list');
    const statEl = $('#stat-updates');
    if (statEl) statEl.textContent = `${state.updates.length}+`;
    if (!host) return;
    if (!state.updates.length) {
      host.innerHTML = '<div class="empty-state">社区动态即将同步上线。</div>';
      return;
    }
    const catClassMap = {
      award: 'badge--award',
      work: 'badge--work',
      milestone: 'badge--milestone',
      release: 'badge--release',
      discussion: 'badge--discussion',
      hiring: 'badge--hiring',
      resource: 'badge--resource',
    };
    host.innerHTML = state.updates.slice(0, 20).map((u, idx) => {
      const catCls = catClassMap[u.category] || '';
      const cardCls = u.category === 'award' ? 'timeline-card timeline-card--award reveal' : 'timeline-card reveal';
      const delay = Math.min(idx, 6) * 45;
      const linkHtml = u.link
        ? `<a class="timeline-link" href="${escapeHtml(u.link)}" target="_blank" rel="noopener">查看详情 ↗</a>`
        : '';
      return `
        <article class="${cardCls}" style="--delay:${delay}ms">
          <div class="timeline-date">
            <strong>${escapeHtml(u.date_label || u.date)}</strong>
            <span>${escapeHtml((u.date || '').slice(0, 4))}</span>
          </div>
          <div class="timeline-body">
            <div class="timeline-meta">
              <span class="badge ${catCls}">${escapeHtml(u.category_label || u.category)}</span>
            </div>
            <h3>${escapeHtml(u.title)}</h3>
            <p>${escapeHtml(u.summary)}</p>
            ${linkHtml}
          </div>
        </article>
      `;
    }).join('');
    observeReveals(host);
  }

  let revealObserver = null;
  function observeReveals(root) {
    const scope = root || document;
    const els = scope.querySelectorAll('.reveal:not(.is-visible)');
    if (!els.length) return;
    if (!('IntersectionObserver' in window) || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      els.forEach((el) => el.classList.add('is-visible'));
      return;
    }
    if (!revealObserver) {
      revealObserver = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            revealObserver.unobserve(entry.target);
          }
        });
      }, { threshold: 0.08, rootMargin: '0px 0px -30px 0px' });
    }
    els.forEach((el) => revealObserver.observe(el));
  }

  function initVisualEffects() {
    // 1. Scroll progress bar & elevated sticky header
    const bar = $('#scroll-progress');
    const header = document.querySelector('.site-header');
    const onScroll = () => {
      const top = window.scrollY || document.documentElement.scrollTop;
      const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      if (bar) bar.style.width = `${Math.min(100, (top / max) * 100)}%`;
      if (header) header.classList.toggle('is-scrolled', top > 18);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();

    // 2. Mouse-tracking radial spotlight across cards
    document.addEventListener('pointermove', (e) => {
      const card = e.target.closest('.work-card, .matrix-card, .timeline-card');
      if (!card) return;
      const rect = card.getBoundingClientRect();
      card.style.setProperty('--mx', `${e.clientX - rect.left}px`);
      card.style.setProperty('--my', `${e.clientY - rect.top}px`);
    }, { passive: true });

    // 3. Tag static sections/cards for scroll reveal
    document.querySelectorAll('.section-head, .matrix-card, .join-panel').forEach((el, i) => {
      el.classList.add('reveal');
      el.style.setProperty('--delay', `${(i % 4) * 60}ms`);
    });
    observeReveals(document);

    // 4. Interactive embodied constellation canvas
    const canvas = $('#ambient-canvas');
    if (!canvas || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let w = 0;
    let h = 0;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    const mouse = { x: -9999, y: -9999 };
    const nodes = [];

    function resize() {
      w = window.innerWidth;
      h = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const target = Math.max(24, Math.min(54, Math.floor((w * h) / 28000)));
      while (nodes.length < target) {
        nodes.push({
          x: Math.random() * w,
          y: Math.random() * h,
          vx: (Math.random() - 0.5) * 0.36,
          vy: (Math.random() - 0.5) * 0.36,
          r: 1.3 + Math.random() * 1.6,
          warm: Math.random() < 0.42,
        });
      }
      if (nodes.length > target) nodes.length = target;
    }

    window.addEventListener('resize', resize, { passive: true });
    window.addEventListener('pointermove', (e) => {
      mouse.x = e.clientX;
      mouse.y = e.clientY;
    }, { passive: true });
    window.addEventListener('pointerleave', () => {
      mouse.x = -9999;
      mouse.y = -9999;
    });
    resize();

    let rafId = 0;
    function tick() {
      ctx.clearRect(0, 0, w, h);
      const maxDist = 148;
      for (let i = 0; i < nodes.length; i++) {
        const a = nodes[i];
        a.x += a.vx;
        a.y += a.vy;
        if (a.x < 0 || a.x > w) a.vx *= -1;
        if (a.y < 0 || a.y > h) a.vy *= -1;

        const mdx = mouse.x - a.x;
        const mdy = mouse.y - a.y;
        const md2 = mdx * mdx + mdy * mdy;
        if (md2 < 26000 && md2 > 1) {
          const md = Math.sqrt(md2);
          a.x += (mdx / md) * 0.28;
          a.y += (mdy / md) * 0.28;
        }

        for (let j = i + 1; j < nodes.length; j++) {
          const b = nodes[j];
          const dx = a.x - b.x;
          const dy = a.y - b.y;
          const dist = Math.hypot(dx, dy);
          if (dist < maxDist) {
            const alpha = (1 - dist / maxDist) * 0.2;
            ctx.strokeStyle = a.warm && b.warm
              ? `rgba(255, 75, 31, ${alpha})`
              : `rgba(120, 145, 255, ${alpha})`;
            ctx.lineWidth = 0.9;
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.stroke();
          }
        }

        ctx.fillStyle = a.warm ? 'rgba(255, 110, 72, 0.72)' : 'rgba(130, 155, 255, 0.68)';
        ctx.beginPath();
        ctx.arc(a.x, a.y, a.r, 0, Math.PI * 2);
        ctx.fill();
      }
      rafId = requestAnimationFrame(tick);
    }

    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        cancelAnimationFrame(rafId);
      } else {
        rafId = requestAnimationFrame(tick);
      }
    });
    rafId = requestAnimationFrame(tick);
  }

  function checkDeepLink() {
    if (location.hash.startsWith('#work=')) {
      const id = decodeURIComponent(location.hash.slice(6));
      if (state.works.some((w) => w.id === id)) {
        openWorkModal(id);
      }
    }
  }

  async function init() {
    try {
      const [wRes, uRes] = await Promise.all([
        fetch('data/works.json', { cache: 'no-cache' }),
        fetch('data/updates.json', { cache: 'no-cache' }),
      ]);
      if (wRes.ok) {
        const wData = await wRes.json();
        state.works = Array.isArray(wData.works) ? wData.works : [];
      }
      if (uRes.ok) {
        const uData = await uRes.json();
        state.updates = Array.isArray(uData.updates) ? uData.updates : [];
      }
    } catch (err) {
      console.error('Failed to load community data:', err);
    }

    renderDomainPills();
    renderWorks();
    renderUpdates();
    checkDeepLink();
    initVisualEffects();

    $('#domain-filters')?.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-domain]');
      if (!btn) return;
      state.domain = btn.dataset.domain;
      renderDomainPills();
      renderWorks();
    });

    $('#works-search')?.addEventListener('input', (e) => {
      state.query = e.target.value;
      renderWorks();
    });

    $('#filter-oss')?.addEventListener('change', (e) => {
      state.onlyOss = e.target.checked;
      renderWorks();
    });

    $('#works-grid')?.addEventListener('click', (e) => {
      const shareBtn = e.target.closest('[data-share-work]');
      if (shareBtn) {
        e.stopPropagation();
        const id = shareBtn.dataset.shareWork;
        copyText(`${location.origin}${location.pathname}#work=${encodeURIComponent(id)}`, '已复制作品专属分享链接！');
        return;
      }
      if (e.target.closest('[data-stop]')) return;
      const card = e.target.closest('[data-work-id]');
      if (card) openWorkModal(card.dataset.workId);
    });

    $('#modal-close')?.addEventListener('click', closeWorkModal);
    $('#work-modal')?.addEventListener('click', (e) => {
      if (e.target.id === 'work-modal') closeWorkModal();
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') closeWorkModal();
    });

    $('#btn-how-to-post')?.addEventListener('click', () => {
      document.querySelector('#join')?.scrollIntoView({ behavior: 'smooth' });
    });

    document.querySelectorAll('[data-copy]').forEach((btn) => {
      btn.addEventListener('click', () => copyText(btn.dataset.copy, `已复制 QQ 群号：${btn.dataset.copy}`));
    });

    const toggle = document.querySelector('[data-menu-toggle]');
    const mobileNav = $('#mobile-nav');
    toggle?.addEventListener('click', () => {
      const open = mobileNav.hidden;
      mobileNav.hidden = !open;
      toggle.setAttribute('aria-expanded', String(open));
    });
    mobileNav?.addEventListener('click', (e) => {
      if (e.target.tagName === 'A') mobileNav.hidden = true;
    });
  }

  init();
})();
