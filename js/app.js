/* ==========================================================================
   Studio Ana Clara — Public Storefront, Smart Cart, Lightbox & WhatsApp Checkout
   ========================================================================== */
(function () {
  'use strict';

  const Store = window.StudioStore;
  const state = {
    serviceFilter: 'todos',
    galleryFilter: 'todos',
    selectedIds: new Set(['pe-e-mao']),
    appliedCoupon: null,
    lightboxIndex: 0
  };

  const els = {};

  function cacheElements() {
    els.themeToggle = document.getElementById('themeToggle');
    els.mobileMenuBtn = document.getElementById('mobileMenuBtn');
    els.mobileNav = document.getElementById('mobileNav');
    els.headerBagCount = document.getElementById('headerBagCount');
    els.serviceFilters = document.getElementById('serviceFilters');
    els.servicesGrid = document.getElementById('servicesGrid');
    els.smartTipContainer = document.getElementById('smartTipContainer');
    els.galleryFilters = document.getElementById('galleryFilters');
    els.galleryGrid = document.getElementById('galleryGrid');
    els.testimonialsGrid = document.getElementById('testimonialsGrid');
    els.faqList = document.getElementById('faqList');

    els.cartItemsList = document.getElementById('cartItemsList');
    els.clearCartBtn = document.getElementById('clearCartBtn');
    els.couponInput = document.getElementById('couponInput');
    els.applyCouponBtn = document.getElementById('applyCouponBtn');
    els.couponFeedback = document.getElementById('couponFeedback');
    els.summaryDuration = document.getElementById('summaryDuration');
    els.discountRow = document.getElementById('discountRow');
    els.discountCodeLabel = document.getElementById('discountCodeLabel');
    els.summaryDiscount = document.getElementById('summaryDiscount');
    els.summaryTotal = document.getElementById('summaryTotal');
    els.upsellBox = document.getElementById('upsellBox');

    els.bookingForm = document.getElementById('bookingForm');
    els.clientName = document.getElementById('clientName');
    els.clientPhone = document.getElementById('clientPhone');
    els.bookingDate = document.getElementById('bookingDate');
    els.bookingTime = document.getElementById('bookingTime');
    els.clientNeighborhood = document.getElementById('clientNeighborhood');
    els.clientNotes = document.getElementById('clientNotes');
    els.quickDateChips = document.getElementById('quickDateChips');
    els.quickTimeChips = document.getElementById('quickTimeChips');
    els.formAlert = document.getElementById('formAlert');

    els.floatingBarLabel = document.getElementById('floatingBarLabel');
    els.floatingBarPrice = document.getElementById('floatingBarPrice');
    els.floatingBarBtn = document.getElementById('floatingBarBtn');

    els.lightboxModal = document.getElementById('lightboxModal');
    els.lightboxImg = document.getElementById('lightboxImg');
    els.lightboxCategory = document.getElementById('lightboxCategory');
    els.lightboxTitle = document.getElementById('lightboxTitle');
    els.lightboxClose = document.getElementById('lightboxClose');
    els.lightboxPrev = document.getElementById('lightboxPrev');
    els.lightboxNext = document.getElementById('lightboxNext');
    els.lightboxBookBtn = document.getElementById('lightboxBookBtn');

    els.toast = document.getElementById('toast');
    els.currentYear = document.getElementById('currentYear');
  }

  /* Toast Helper */
  let toastTimer = null;
  function showToast(msg) {
    if (!els.toast) return;
    els.toast.textContent = msg;
    els.toast.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      els.toast.hidden = true;
    }, 3000);
  }
  window.showStudioToast = showToast;

  /* Theme */
  function initTheme() {
    const saved = Store.getTheme();
    const prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
    const theme = saved || (prefersDark ? 'dark' : 'light');
    applyTheme(theme);

    els.themeToggle.addEventListener('click', () => {
      const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
      applyTheme(next);
      Store.setTheme(next);
    });
  }

  function applyTheme(theme) {
    document.documentElement.dataset.theme = theme;
    const icon = els.themeToggle.querySelector('.theme-icon');
    if (icon) icon.textContent = theme === 'dark' ? '☀️' : '🌙';
  }

  /* Mobile Nav */
  function initMobileNav() {
    els.mobileMenuBtn.addEventListener('click', () => {
      const open = els.mobileNav.hidden;
      els.mobileNav.hidden = !open;
      els.mobileMenuBtn.setAttribute('aria-expanded', String(open));
    });

    els.mobileNav.addEventListener('click', (e) => {
      if (e.target.closest('a, button')) {
        els.mobileNav.hidden = true;
        els.mobileMenuBtn.setAttribute('aria-expanded', 'false');
      }
    });
  }

  /* Helpers for active services & totals */
  function getActiveServices() {
    return Store.getServices().filter((s) => s.active !== false);
  }

  function getSelectedServices() {
    const active = getActiveServices();
    return active.filter((s) => state.selectedIds.has(s.id));
  }

  function calculateTotals() {
    const items = getSelectedServices();
    const subtotal = items.reduce((acc, s) => acc + Number(s.price), 0);
    const duration = items.reduce((acc, s) => acc + Number(s.duration || 0), 0);
    let discount = 0;
    if (state.appliedCoupon && subtotal > 0) {
      discount = Math.round((subtotal * state.appliedCoupon.percent) / 100);
    }
    const total = Math.max(0, subtotal - discount);
    return { items, subtotal, discount, total, duration };
  }

  /* Render Services */
  function renderServices() {
    const services = getActiveServices();
    const filtered = state.serviceFilter === 'todos'
      ? services
      : services.filter((s) => s.category === state.serviceFilter);

    els.servicesGrid.innerHTML = filtered.map((svc) => {
      const selected = state.selectedIds.has(svc.id);
      const badgeClass = svc.isSave ? 'badge-soft badge-save' : 'badge-soft';
      return `
        <article class="service-card ${selected ? 'is-selected' : ''}" data-service-id="${Store.escapeHtml(svc.id)}">
          <div>
            <div class="service-card-top">
              <span class="${badgeClass}">${Store.escapeHtml(svc.badge || svc.category)}</span>
              <span class="service-duration">⏱ ${Store.formatDuration(svc.duration)}</span>
            </div>
            <h3 class="service-name">${Store.escapeHtml(svc.name)}</h3>
            <p class="service-desc">${Store.escapeHtml(svc.description || '')}</p>
          </div>
          <div>
            <div class="service-meta">
              <span class="service-price">${Store.formatCurrency(svc.price)}</span>
              <button type="button" class="btn ${selected ? 'btn-primary' : 'btn-outline'} btn-sm toggle-service-btn" data-id="${Store.escapeHtml(svc.id)}">
                ${selected ? '✓ No pacote' : '+ Adicionar'}
              </button>
            </div>
          </div>
        </article>
      `;
    }).join('');

    renderSmartTip();
  }

  /* Smart Combo Upgrade Tip */
  function renderSmartTip() {
    const hasMao = state.selectedIds.has('mao-completa');
    const hasPe = state.selectedIds.has('pe-completo');
    const hasComboPeMao = getActiveServices().some((s) => s.id === 'pe-e-mao');

    if (hasMao && hasPe && hasComboPeMao) {
      els.smartTipContainer.innerHTML = `
        <div class="smart-tip">
          <div>
            <strong>💡 Economia inteligente detectada!</strong>
            <p>Você selecionou Mão completa + Pé completo (R$ 50). Troque pelo combo <strong>Pé + mão</strong> por R$ 45 e economize R$ 5!</p>
          </div>
          <button type="button" class="btn btn-primary btn-sm" id="upgradeComboBtn">Trocar e Economizar R$ 5</button>
        </div>
      `;
      const btn = document.getElementById('upgradeComboBtn');
      if (btn) {
        btn.addEventListener('click', () => {
          state.selectedIds.delete('mao-completa');
          state.selectedIds.delete('pe-completo');
          state.selectedIds.add('pe-e-mao');
          refreshCartAndServices();
          showToast('Combo Pé + mão aplicado! Você economizou R$ 5.');
        });
      }
    } else {
      els.smartTipContainer.innerHTML = '';
    }
  }

  /* Render Cart Summary & Upsell */
  function renderCart() {
    const { items, discount, total, duration } = calculateTotals();

    // Header badge & mobile floating bar
    els.headerBagCount.textContent = String(items.length);
    els.headerBagCount.hidden = items.length === 0;
    els.clearCartBtn.hidden = items.length === 0;

    if (items.length === 0) {
      els.cartItemsList.innerHTML = `
        <div class="cart-empty">
          Nenhum serviço selecionado ainda.<br>
          <a href="#servicos">Escolher serviços no menu ↑</a>
        </div>
      `;
      els.floatingBarLabel.textContent = 'Atendimento a domicílio';
      els.floatingBarPrice.textContent = 'Monte seu pacote';
      els.floatingBarBtn.textContent = 'Ver serviços';
      els.floatingBarBtn.href = '#servicos';
    } else {
      els.cartItemsList.innerHTML = items.map((s) => `
        <div class="cart-row">
          <div class="cart-row-info">
            <strong>${Store.escapeHtml(s.name)}</strong>
            <small>${Store.formatDuration(s.duration)}</small>
          </div>
          <div class="cart-row-right">
            <span class="cart-row-price">${Store.formatCurrency(s.price)}</span>
            <button type="button" class="remove-item-btn" data-remove-id="${Store.escapeHtml(s.id)}" aria-label="Remover ${Store.escapeHtml(s.name)}">✕</button>
          </div>
        </div>
      `).join('');

      const countLabel = items.length === 1 ? '1 serviço selecionado' : `${items.length} serviços selecionados`;
      els.floatingBarLabel.textContent = countLabel;
      els.floatingBarPrice.textContent = Store.formatCurrency(total);
      els.floatingBarBtn.textContent = 'Finalizar';
      els.floatingBarBtn.href = '#agendar';
    }

    els.summaryDuration.textContent = Store.formatDuration(duration);
    els.summaryTotal.textContent = Store.formatCurrency(total);

    if (state.appliedCoupon && discount > 0) {
      els.discountRow.hidden = false;
      els.discountCodeLabel.textContent = `${state.appliedCoupon.code} (${state.appliedCoupon.percent}%)`;
      els.summaryDiscount.textContent = `- ${Store.formatCurrency(discount)}`;
    } else {
      els.discountRow.hidden = true;
    }

    // Contextual Upsell: Suggest Cilios Tufinho if only nails selected
    const ciliosSvc = getActiveServices().find((s) => s.id === 'cilios-tufinho');
    const hasCilios = state.selectedIds.has('cilios-tufinho') || state.selectedIds.has('combo-beleza-completa');
    if (items.length > 0 && !hasCilios && ciliosSvc) {
      els.upsellBox.hidden = false;
      els.upsellBox.innerHTML = `
        <div>
          <strong>Completar com Cílios tufinho?</strong>
          <small>Aproveite a visita a domicílio por + ${Store.formatCurrency(ciliosSvc.price)}</small>
        </div>
        <button type="button" class="btn btn-outline btn-sm" id="addUpsellCilios">+ Adicionar</button>
      `;
      document.getElementById('addUpsellCilios').addEventListener('click', () => {
        state.selectedIds.add('cilios-tufinho');
        refreshCartAndServices();
        showToast('Cílios tufinho adicionado ao seu pacote!');
      });
    } else {
      els.upsellBox.hidden = true;
    }
  }

  function refreshCartAndServices() {
    renderServices();
    renderCart();
  }

  /* Render Gallery & Lightbox */
  function getFilteredGallery() {
    return state.galleryFilter === 'todos'
      ? Store.GALLERY_ITEMS
      : Store.GALLERY_ITEMS.filter((item) => item.category === state.galleryFilter);
  }

  function renderGallery() {
    const items = getFilteredGallery();
    els.galleryGrid.innerHTML = items.map((item, idx) => `
      <button type="button" class="gallery-item ${item.wide && state.galleryFilter === 'todos' ? 'wide' : ''}" data-gallery-idx="${idx}" aria-label="Ampliar foto: ${Store.escapeHtml(item.title)}">
        <img src="${Store.escapeHtml(item.src)}" alt="${Store.escapeHtml(item.title)}" loading="lazy">
        <span class="gallery-overlay">
          <span>${Store.escapeHtml(item.categoryLabel)}</span>
          <strong>${Store.escapeHtml(item.title)}</strong>
        </span>
      </button>
    `).join('');
  }

  function openLightbox(idx) {
    const items = getFilteredGallery();
    if (!items.length) return;
    state.lightboxIndex = (idx + items.length) % items.length;
    const current = items[state.lightboxIndex];
    els.lightboxImg.src = current.src;
    els.lightboxImg.alt = current.title;
    els.lightboxCategory.textContent = current.categoryLabel;
    els.lightboxTitle.textContent = current.title;
    els.lightboxBookBtn.dataset.serviceId = current.serviceId;
    els.lightboxModal.hidden = false;
    document.body.style.overflow = 'hidden';
  }

  function closeLightbox() {
    els.lightboxModal.hidden = true;
    document.body.style.overflow = '';
  }

  /* Render Testimonials & FAQ */
  function renderTestimonials() {
    els.testimonialsGrid.innerHTML = Store.TESTIMONIALS.map((t) => `
      <article class="testimonial-card">
        <div>
          <div class="testimonial-stars" aria-label="5 de 5 estrelas">★★★★★</div>
          <p class="testimonial-quote">“${Store.escapeHtml(t.quote)}”</p>
        </div>
        <div class="testimonial-author">
          <strong>${Store.escapeHtml(t.author)}</strong>
          <span>${Store.escapeHtml(t.service)}</span>
        </div>
      </article>
    `).join('');
  }

  function renderFaq() {
    els.faqList.innerHTML = Store.FAQ_ITEMS.map((item, i) => `
      <details class="faq-item" ${i === 0 ? 'open' : ''}>
        <summary>${Store.escapeHtml(item.q)}</summary>
        <div class="faq-answer">${Store.escapeHtml(item.a)}</div>
      </details>
    `).join('');
  }

  /* Date Helpers */
  function toLocalIsoDate(dateObj) {
    const d = new Date(dateObj.getTime());
    d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
    return d.toISOString().slice(0, 10);
  }

  function initBookingControls() {
    const todayIso = toLocalIsoDate(new Date());
    els.bookingDate.min = todayIso;
    els.bookingDate.value = todayIso;

    els.quickDateChips.addEventListener('click', (e) => {
      const chip = e.target.closest('.chip');
      if (!chip) return;
      const target = new Date();
      if (chip.dataset.dateWeekend) {
        const day = target.getDay();
        const diff = (6 - day + 7) % 7 || 7;
        target.setDate(target.getDate() + diff);
      } else {
        target.setDate(target.getDate() + Number(chip.dataset.dateOffset || 0));
      }
      els.bookingDate.value = toLocalIsoDate(target);
      els.quickDateChips.querySelectorAll('.chip').forEach((c) => c.classList.toggle('is-active', c === chip));
    });

    els.quickTimeChips.addEventListener('click', (e) => {
      const chip = e.target.closest('.chip');
      if (!chip) return;
      els.bookingTime.value = chip.dataset.time;
      els.quickTimeChips.querySelectorAll('.chip').forEach((c) => c.classList.toggle('is-active', c === chip));
    });

    els.applyCouponBtn.addEventListener('click', () => {
      const code = els.couponInput.value.trim().toUpperCase();
      if (!code) {
        state.appliedCoupon = null;
        els.couponFeedback.textContent = '';
        els.couponFeedback.className = 'field-hint';
        renderCart();
        return;
      }
      const match = Store.getCoupons().find((c) => c.active !== false && c.code.toUpperCase() === code);
      if (match) {
        state.appliedCoupon = match;
        els.couponFeedback.textContent = `Cupom ${match.code} aplicado (${match.percent}% OFF)!`;
        els.couponFeedback.className = 'field-hint ok';
      } else {
        state.appliedCoupon = null;
        els.couponFeedback.textContent = 'Cupom inválido ou expirado.';
        els.couponFeedback.className = 'field-hint err';
      }
      renderCart();
    });

    els.clearCartBtn.addEventListener('click', () => {
      state.selectedIds.clear();
      refreshCartAndServices();
    });

    els.cartItemsList.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-remove-id]');
      if (!btn) return;
      state.selectedIds.delete(btn.dataset.removeId);
      refreshCartAndServices();
    });

    els.bookingForm.addEventListener('submit', handleBookingSubmit);
  }

  function handleBookingSubmit(e) {
    e.preventDefault();
    const { items, subtotal, discount, total, duration } = calculateTotals();
    const name = els.clientName.value.trim();
    const phone = els.clientPhone.value.trim();
    const dateVal = els.bookingDate.value;
    const timeVal = els.bookingTime.value;
    const neighborhood = els.clientNeighborhood.value.trim();
    const notes = els.clientNotes.value.trim();

    if (items.length === 0) {
      showFormError('Selecione pelo menos um serviço no menu acima antes de enviar.');
      return;
    }
    if (!name || !dateVal || !timeVal || !neighborhood) {
      showFormError('Preencha seu nome, dia (a partir de hoje), horário e bairro.');
      if (!name) els.clientName.focus();
      else if (!dateVal) els.bookingDate.focus();
      else if (!timeVal) els.bookingTime.focus();
      else els.clientNeighborhood.focus();
      return;
    }
    if (!els.bookingDate.validity.valid) {
      showFormError('Escolha uma data válida a partir de hoje.');
      els.bookingDate.focus();
      return;
    }

    els.formAlert.hidden = true;
    const formattedDate = dateVal.split('-').reverse().join('/');
    const servicesLines = items.map((s) => `• ${s.name} (${Store.formatCurrency(s.price)})`).join('\n');

    const lines = [
      '✨ *Novo Agendamento — Studio Ana Clara*',
      '',
      `👤 *Cliente:* ${name}`,
      phone ? `📱 *WhatsApp:* ${phone}` : null,
      `📍 *Bairro:* ${neighborhood}`,
      `📅 *Data:* ${formattedDate} às *${timeVal}*`,
      '',
      '💅 *Serviços escolhidos:*',
      servicesLines,
      '',
      `⏱ *Duração estimada:* ${Store.formatDuration(duration)}`,
      discount > 0 ? `🎟 *Cupom ${state.appliedCoupon.code}:* - ${Store.formatCurrency(discount)}` : null,
      `💰 *Total estimado:* ${Store.formatCurrency(total)}`,
      notes ? `\n📝 *Observações:* ${notes}` : null,
      '',
      'Aguardo confirmação do horário! 💕'
    ].filter(Boolean);

    // Register booking in CEO Dashboard
    Store.addBooking({
      id: `SAC-${Date.now().toString(36).toUpperCase()}`,
      createdAt: new Date().toISOString(),
      clientName: name,
      clientPhone: phone,
      neighborhood,
      date: dateVal,
      time: timeVal,
      notes,
      services: items.map((s) => ({ id: s.id, name: s.name, price: Number(s.price) })),
      subtotal,
      discount,
      coupon: state.appliedCoupon ? state.appliedCoupon.code : null,
      total,
      status: 'pendente'
    });

    showToast('Pedido registrado! Abrindo WhatsApp...');
    const waUrl = Store.buildWhatsAppUrl(lines.join('\n'));
    window.open(waUrl, '_blank', 'noopener');
  }

  function showFormError(msg) {
    els.formAlert.textContent = msg;
    els.formAlert.hidden = false;
  }

  /* Bind Global Events */
  function bindEvents() {
    els.serviceFilters.addEventListener('click', (e) => {
      const btn = e.target.closest('.filter-pill');
      if (!btn) return;
      state.serviceFilter = btn.dataset.filter;
      els.serviceFilters.querySelectorAll('.filter-pill').forEach((b) => {
        const active = b === btn;
        b.classList.toggle('is-active', active);
        b.setAttribute('aria-selected', String(active));
      });
      renderServices();
    });

    els.servicesGrid.addEventListener('click', (e) => {
      const btn = e.target.closest('.toggle-service-btn');
      if (!btn) return;
      const id = btn.dataset.id;
      if (state.selectedIds.has(id)) {
        state.selectedIds.delete(id);
      } else {
        state.selectedIds.add(id);
      }
      refreshCartAndServices();
    });

    els.galleryFilters.addEventListener('click', (e) => {
      const btn = e.target.closest('.filter-pill');
      if (!btn) return;
      state.galleryFilter = btn.dataset.gallery;
      els.galleryFilters.querySelectorAll('.filter-pill').forEach((b) => {
        const active = b === btn;
        b.classList.toggle('is-active', active);
        b.setAttribute('aria-selected', String(active));
      });
      renderGallery();
    });

    els.galleryGrid.addEventListener('click', (e) => {
      const item = e.target.closest('.gallery-item');
      if (!item) return;
      openLightbox(Number(item.dataset.galleryIdx));
    });

    els.lightboxClose.addEventListener('click', closeLightbox);
    els.lightboxPrev.addEventListener('click', () => openLightbox(state.lightboxIndex - 1));
    els.lightboxNext.addEventListener('click', () => openLightbox(state.lightboxIndex + 1));
    els.lightboxModal.addEventListener('click', (e) => {
      if (e.target === els.lightboxModal) closeLightbox();
    });
    els.lightboxBookBtn.addEventListener('click', () => {
      const svcId = els.lightboxBookBtn.dataset.serviceId;
      if (svcId) state.selectedIds.add(svcId);
      closeLightbox();
      refreshCartAndServices();
      document.getElementById('agendar').scrollIntoView({ behavior: 'smooth' });
      showToast('Serviço adicionado ao seu pacote!');
    });

    document.addEventListener('keydown', (e) => {
      if (!els.lightboxModal.hidden) {
        if (e.key === 'Escape') closeLightbox();
        if (e.key === 'ArrowLeft') openLightbox(state.lightboxIndex - 1);
        if (e.key === 'ArrowRight') openLightbox(state.lightboxIndex + 1);
      }
    });

    // React to CEO panel live edits
    window.addEventListener('sac:catalog-updated', () => {
      refreshCartAndServices();
    });
  }

  function init() {
    cacheElements();
    if (els.currentYear) els.currentYear.textContent = String(new Date().getFullYear());
    initTheme();
    initMobileNav();
    initBookingControls();
    bindEvents();
    renderServices();
    renderCart();
    renderGallery();
    renderTestimonials();
    renderFaq();
  }

  document.addEventListener('DOMContentLoaded', init);
})();
