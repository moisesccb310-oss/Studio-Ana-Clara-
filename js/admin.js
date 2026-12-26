/* ==========================================================================
   Studio Ana Clara — Painel CEO (Executive Dashboard, CRM, Catalog & Backup)
   ========================================================================== */
(function () {
  'use strict';

  const Store = window.StudioStore;
  const adminState = {
    unlocked: false,
    pin: '',
    cloudOnline: false,
    activeTab: 'dashboard',
    bookingFilter: 'todos'
  };

  const els = {};

  function cacheElements() {
    els.modal = document.getElementById('adminModal');
    els.openBtns = [
      document.getElementById('openAdminBtn'),
      document.getElementById('openAdminMobileBtn'),
      document.getElementById('openAdminFooterBtn')
    ].filter(Boolean);
    els.closeBtn = document.getElementById('closeAdminBtn');
    els.lockScreen = document.getElementById('adminLockScreen');
    els.workspace = document.getElementById('adminWorkspace');
    els.pinForm = document.getElementById('adminPinForm');
    els.pinInput = document.getElementById('adminPinInput');
    els.pinError = document.getElementById('pinError');

    els.tabs = document.querySelectorAll('.admin-tab');
    els.panels = document.querySelectorAll('.admin-panel');

    els.kpiGrid = document.getElementById('adminKpiGrid');
    els.serviceChart = document.getElementById('adminServiceChart');
    els.statusFilters = document.getElementById('bookingStatusFilters');
    els.bookingsList = document.getElementById('adminBookingsList');
    els.exportCsvBtn = document.getElementById('exportCsvBtn');

    els.addServiceForm = document.getElementById('addServiceForm');
    els.newSvcName = document.getElementById('newSvcName');
    els.newSvcCategory = document.getElementById('newSvcCategory');
    els.newSvcPrice = document.getElementById('newSvcPrice');
    els.newSvcDuration = document.getElementById('newSvcDuration');
    els.catalogList = document.getElementById('adminCatalogList');

    els.addCouponForm = document.getElementById('addCouponForm');
    els.newCouponCode = document.getElementById('newCouponCode');
    els.newCouponPercent = document.getElementById('newCouponPercent');
    els.couponsList = document.getElementById('adminCouponsList');

    els.changePinForm = document.getElementById('changePinForm');
    els.newPinInput = document.getElementById('newPinInput');
    els.exportJsonBtn = document.getElementById('exportJsonBtn');
    els.resetDataBtn = document.getElementById('resetDataBtn');
    els.cloudStatusBadge = document.getElementById('cloudStatusBadge');
  }

  function setCloudBadge(online) {
    adminState.cloudOnline = online;
    if (!els.cloudStatusBadge) return;
    els.cloudStatusBadge.textContent = online
      ? '☁️ Supabase Conectado'
      : '💾 Modo Local (offline)';
  }

  async function syncAdminFromCloud() {
    if (!window.StudioCloud || !window.StudioCloud.enabled || !adminState.pin) {
      setCloudBadge(false);
      return;
    }
    try {
      const data = await window.StudioCloud.fetchCeoDashboard(adminState.pin);
      if (data) {
        if (data.services && data.services.length) Store.saveServices(data.services);
        if (data.bookings) Store.saveBookings(data.bookings);
        if (data.coupons) Store.saveCoupons(data.coupons);
        setCloudBadge(true);
        renderAllAdmin();
      }
    } catch {
      setCloudBadge(false);
    }
  }

  function openAdmin() {
    els.modal.hidden = false;
    document.body.style.overflow = 'hidden';
    if (adminState.unlocked) {
      els.lockScreen.hidden = true;
      els.workspace.hidden = false;
      renderAllAdmin();
      syncAdminFromCloud();
    } else {
      els.lockScreen.hidden = false;
      els.workspace.hidden = true;
      els.pinInput.value = '';
      els.pinError.hidden = true;
      setTimeout(() => els.pinInput.focus(), 50);
    }
  }

  function closeAdmin() {
    els.modal.hidden = true;
    document.body.style.overflow = '';
  }

  function switchTab(tabName) {
    adminState.activeTab = tabName;
    els.tabs.forEach((t) => {
      const active = t.dataset.adminTab === tabName;
      t.classList.toggle('is-active', active);
      t.setAttribute('aria-selected', String(active));
    });
    els.panels.forEach((p) => {
      p.hidden = p.id !== `tab-${tabName}`;
    });
    renderAllAdmin();
  }

  function renderDashboard() {
    const bookings = Store.getBookings();
    const validBookings = bookings.filter((b) => b.status !== 'cancelado');
    const concludedRevenue = bookings
      .filter((b) => b.status === 'concluido')
      .reduce((acc, b) => acc + Number(b.total || 0), 0);
    const pipelineRevenue = bookings
      .filter((b) => b.status === 'pendente' || b.status === 'confirmado')
      .reduce((acc, b) => acc + Number(b.total || 0), 0);
    const avgTicket = validBookings.length
      ? validBookings.reduce((acc, b) => acc + Number(b.total || 0), 0) / validBookings.length
      : 0;

    els.kpiGrid.innerHTML = `
      <div class="kpi-card">
        <span>Receita Concluída</span>
        <strong>${Store.formatCurrency(concludedRevenue)}</strong>
      </div>
      <div class="kpi-card">
        <span>Receita Prevista (Agenda)</span>
        <strong>${Store.formatCurrency(pipelineRevenue)}</strong>
      </div>
      <div class="kpi-card">
        <span>Total de Pedidos</span>
        <strong>${bookings.length}</strong>
      </div>
      <div class="kpi-card">
        <span>Ticket Médio</span>
        <strong>${Store.formatCurrency(avgTicket)}</strong>
      </div>
    `;

    // Top services bar chart
    const counts = {};
    validBookings.forEach((b) => {
      (b.services || []).forEach((s) => {
        counts[s.name] = (counts[s.name] || 0) + 1;
      });
    });

    const entries = Object.entries(counts).sort((a, b) => b[1] - a[1]).slice(0, 6);
    if (!entries.length) {
      els.serviceChart.innerHTML = '<p style="color:var(--ink-subtle);margin:0;">Os pedidos feitos pelo site aparecerão aqui automaticamente com o ranking de serviços mais procurados.</p>';
      return;
    }

    const max = entries[0][1];
    els.serviceChart.innerHTML = entries.map(([name, count]) => `
      <div class="bar-row">
        <div class="bar-row-head">
          <span>${Store.escapeHtml(name)}</span>
          <strong>${count} ${count === 1 ? 'pedido' : 'pedidos'}</strong>
        </div>
        <div class="bar-track">
          <div class="bar-fill" style="width:${Math.round((count / max) * 100)}%"></div>
        </div>
      </div>
    `).join('');
  }

  function renderBookings() {
    const all = Store.getBookings();
    const list = adminState.bookingFilter === 'todos'
      ? all
      : all.filter((b) => b.status === adminState.bookingFilter);

    if (!list.length) {
      els.bookingsList.innerHTML = '<div class="admin-card"><p style="margin:0;color:var(--ink-subtle);">Nenhum agendamento encontrado neste filtro.</p></div>';
      return;
    }

    els.bookingsList.innerHTML = list.map((b) => {
      const dateStr = b.date ? b.date.split('-').reverse().join('/') : '-';
      const svcSummary = (b.services || []).map((s) => s.name).join(', ');
      const confirmMsg = `Oi ${b.clientName}! 💕 Aqui é a Ana Clara do Studio Ana Clara. Seu agendamento para ${dateStr} às ${b.time} (${svcSummary}) está CONFIRMADO! Até breve! ✨`;
      const waLink = b.clientPhone ? Store.buildWhatsAppUrl(confirmMsg, b.clientPhone) : '';

      return `
        <article class="booking-item">
          <div class="booking-item-main">
            <h5>${Store.escapeHtml(b.clientName)} <span class="status-pill status-${Store.escapeHtml(b.status)}">${Store.escapeHtml(b.status)}</span></h5>
            <p class="booking-item-meta">📅 ${Store.escapeHtml(dateStr)} às ${Store.escapeHtml(b.time)} • 📍 ${Store.escapeHtml(b.neighborhood)}</p>
            <p class="booking-item-meta">💅 ${Store.escapeHtml(svcSummary)} — <strong>${Store.formatCurrency(b.total)}</strong></p>
            ${b.notes ? `<p class="booking-item-meta">📝 ${Store.escapeHtml(b.notes)}</p>` : ''}
          </div>
          <div class="booking-item-actions">
            <select class="booking-status-select" data-booking-id="${Store.escapeHtml(b.id)}" aria-label="Alterar status">
              <option value="pendente" ${b.status === 'pendente' ? 'selected' : ''}>Pendente</option>
              <option value="confirmado" ${b.status === 'confirmado' ? 'selected' : ''}>Confirmado</option>
              <option value="concluido" ${b.status === 'concluido' ? 'selected' : ''}>Concluído</option>
              <option value="cancelado" ${b.status === 'cancelado' ? 'selected' : ''}>Cancelado</option>
            </select>
            <button type="button" class="btn btn-outline btn-sm download-booking-pdf-btn" data-pdf-booking="${Store.escapeHtml(b.id)}">📄 PDF</button>
            ${waLink ? `<a class="btn btn-outline btn-sm" href="${waLink}" target="_blank" rel="noopener">Confirmar WhatsApp</a>` : ''}
            <button type="button" class="btn btn-danger-outline btn-sm delete-booking-btn" data-delete-booking="${Store.escapeHtml(b.id)}">Excluir</button>
          </div>
        </article>
      `;
    }).join('');
  }

  function renderCatalog() {
    const services = Store.getServices();
    els.catalogList.innerHTML = services.map((s) => `
      <div class="catalog-admin-row" data-svc-id="${Store.escapeHtml(s.id)}">
        <div>
          <strong>${Store.escapeHtml(s.name)}</strong>
          <div style="font-size:0.8rem;color:var(--ink-subtle);">${Store.escapeHtml(s.category)} • ${s.active !== false ? 'Ativo no site' : 'Oculto'}</div>
        </div>
        <div class="catalog-admin-inputs">
          <label style="font-size:0.8rem;">R$
            <input type="number" class="edit-svc-price" value="${Number(s.price)}" min="1" step="1">
          </label>
          <label style="font-size:0.8rem;">min
            <input type="number" class="edit-svc-duration" value="${Number(s.duration || 40)}" min="5" step="5">
          </label>
          <button type="button" class="btn btn-outline btn-sm toggle-svc-active">${s.active !== false ? 'Ocultar' : 'Ativar'}</button>
          <button type="button" class="btn btn-primary btn-sm save-svc-row">Salvar</button>
        </div>
      </div>
    `).join('');
  }

  function renderCoupons() {
    const coupons = Store.getCoupons();
    if (!coupons.length) {
      els.couponsList.innerHTML = '<p style="color:var(--ink-subtle);margin:10px 0 0;">Nenhum cupom ativo.</p>';
      return;
    }
    els.couponsList.innerHTML = coupons.map((c) => `
      <div class="coupon-admin-row" style="margin-top:10px;">
        <div>
          <strong>${Store.escapeHtml(c.code)}</strong> — ${Number(c.percent)}% de desconto
        </div>
        <button type="button" class="btn btn-danger-outline btn-sm delete-coupon-btn" data-code="${Store.escapeHtml(c.code)}">Remover</button>
      </div>
    `).join('');
  }

  function renderAllAdmin() {
    if (!adminState.unlocked) return;
    renderDashboard();
    renderBookings();
    renderCatalog();
    renderCoupons();
  }

  function downloadFile(filename, content, mime) {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  function bindEvents() {
    els.openBtns.forEach((b) => b.addEventListener('click', openAdmin));
    els.closeBtn.addEventListener('click', closeAdmin);
    els.modal.addEventListener('click', (e) => {
      if (e.target === els.modal) closeAdmin();
    });

    els.pinForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const entered = els.pinInput.value.trim();
      let valid = false;
      let cloudChecked = false;

      if (window.StudioCloud && window.StudioCloud.enabled) {
        try {
          valid = await window.StudioCloud.verifyCeoPin(entered);
          cloudChecked = true;
        } catch {
          cloudChecked = false;
        }
      }

      if (!cloudChecked) {
        valid = entered === Store.getPin();
      }

      if (valid) {
        adminState.unlocked = true;
        adminState.pin = entered;
        els.lockScreen.hidden = true;
        els.workspace.hidden = false;
        els.pinError.hidden = true;
        setCloudBadge(cloudChecked);
        renderAllAdmin();
        if (cloudChecked) syncAdminFromCloud();
      } else {
        els.pinError.hidden = false;
        els.pinInput.select();
      }
    });

    els.tabs.forEach((tab) => {
      tab.addEventListener('click', () => switchTab(tab.dataset.adminTab));
    });

    els.statusFilters.addEventListener('click', (e) => {
      const btn = e.target.closest('.filter-pill');
      if (!btn) return;
      adminState.bookingFilter = btn.dataset.status;
      els.statusFilters.querySelectorAll('.filter-pill').forEach((b) => b.classList.toggle('is-active', b === btn));
      renderBookings();
    });

    els.bookingsList.addEventListener('change', async (e) => {
      const sel = e.target.closest('.booking-status-select');
      if (!sel) return;
      const list = Store.getBookings();
      const target = list.find((b) => b.id === sel.dataset.bookingId);
      if (target) {
        target.status = sel.value;
        Store.saveBookings(list);
        renderAllAdmin();
        if (adminState.cloudOnline && window.StudioCloud) {
          window.StudioCloud.updateBookingStatus(adminState.pin, target.id, target.status).catch(() => {});
        }
        window.showStudioToast && window.showStudioToast('Status atualizado!');
      }
    });

    els.bookingsList.addEventListener('click', async (e) => {
      const pdfBtn = e.target.closest('.download-booking-pdf-btn');
      if (pdfBtn) {
        const target = Store.getBookings().find((b) => b.id === pdfBtn.dataset.pdfBooking);
        if (target && window.StudioPDF) {
          try {
            await window.StudioPDF.generateBookingReceiptPDF(target);
            window.showStudioToast && window.showStudioToast('Comprovante PDF baixado!');
          } catch {
            window.showStudioToast && window.showStudioToast('Erro ao gerar PDF.');
          }
        }
        return;
      }
      const del = e.target.closest('.delete-booking-btn');
      if (!del) return;
      const delId = del.dataset.deleteBooking;
      const list = Store.getBookings().filter((b) => b.id !== delId);
      Store.saveBookings(list);
      renderAllAdmin();
      if (adminState.cloudOnline && window.StudioCloud) {
        window.StudioCloud.deleteBooking(adminState.pin, delId).catch(() => {});
      }
      window.showStudioToast && window.showStudioToast('Agendamento removido.');
    });

    els.exportCsvBtn.addEventListener('click', () => {
      const rows = [['ID', 'Data', 'Horario', 'Cliente', 'Telefone', 'Bairro', 'Servicos', 'Total', 'Status']];
      Store.getBookings().forEach((b) => {
        rows.push([
          b.id,
          b.date,
          b.time,
          b.clientName,
          b.clientPhone || '',
          b.neighborhood,
          (b.services || []).map((s) => s.name).join(' + '),
          b.total,
          b.status
        ]);
      });
      const csv = rows.map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n');
      downloadFile('agenda-studio-ana-clara.csv', '\uFEFF' + csv, 'text/csv;charset=utf-8;');
    });

    els.addServiceForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const name = els.newSvcName.value.trim();
      const price = Number(els.newSvcPrice.value);
      const duration = Number(els.newSvcDuration.value);
      if (!name || price <= 0) return;

      const list = Store.getServices();
      const newSvc = {
        id: `svc-${Date.now().toString(36)}`,
        name,
        category: els.newSvcCategory.value,
        price,
        duration: duration || 45,
        badge: 'Novidade',
        description: 'Atendimento personalizado a domicílio com acabamento Studio Ana Clara.',
        active: true
      };
      list.push(newSvc);
      Store.saveServices(list);
      if (adminState.cloudOnline && window.StudioCloud) {
        window.StudioCloud.upsertService(adminState.pin, newSvc).catch(() => {});
      }
      els.addServiceForm.reset();
      els.newSvcDuration.value = '45';
      renderCatalog();
      window.showStudioToast && window.showStudioToast('Novo serviço publicado no site!');
    });

    els.catalogList.addEventListener('click', (e) => {
      const row = e.target.closest('.catalog-admin-row');
      if (!row) return;
      const id = row.dataset.svcId;
      const list = Store.getServices();
      const target = list.find((s) => s.id === id);
      if (!target) return;

      if (e.target.closest('.save-svc-row')) {
        const price = Number(row.querySelector('.edit-svc-price').value);
        const duration = Number(row.querySelector('.edit-svc-duration').value);
        if (price > 0) target.price = price;
        if (duration > 0) target.duration = duration;
        Store.saveServices(list);
        if (adminState.cloudOnline && window.StudioCloud) {
          window.StudioCloud.upsertService(adminState.pin, target).catch(() => {});
        }
        window.showStudioToast && window.showStudioToast(`"${target.name}" atualizado na vitrine!`);
      } else if (e.target.closest('.toggle-svc-active')) {
        target.active = target.active === false;
        Store.saveServices(list);
        if (adminState.cloudOnline && window.StudioCloud) {
          window.StudioCloud.upsertService(adminState.pin, target).catch(() => {});
        }
        renderCatalog();
        window.showStudioToast && window.showStudioToast(target.active ? 'Serviço ativado.' : 'Serviço ocultado do site.');
      }
    });

    els.addCouponForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const code = els.newCouponCode.value.trim().toUpperCase();
      const percent = Number(els.newCouponPercent.value);
      if (!code || percent <= 0 || percent > 50) return;
      const list = Store.getCoupons().filter((c) => c.code.toUpperCase() !== code);
      list.push({ code, percent, active: true });
      Store.saveCoupons(list);
      if (adminState.cloudOnline && window.StudioCloud) {
        window.StudioCloud.upsertCoupon(adminState.pin, code, percent).catch(() => {});
      }
      els.addCouponForm.reset();
      renderCoupons();
      window.showStudioToast && window.showStudioToast(`Cupom ${code} criado!`);
    });

    els.couponsList.addEventListener('click', (e) => {
      const btn = e.target.closest('.delete-coupon-btn');
      if (!btn) return;
      const code = btn.dataset.code;
      const list = Store.getCoupons().filter((c) => c.code !== code);
      Store.saveCoupons(list);
      if (adminState.cloudOnline && window.StudioCloud) {
        window.StudioCloud.deleteCoupon(adminState.pin, code).catch(() => {});
      }
      renderCoupons();
    });

    els.changePinForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const pin = els.newPinInput.value.trim();
      if (pin.length < 4) return;
      if (adminState.cloudOnline && window.StudioCloud) {
        try {
          await window.StudioCloud.changePin(adminState.pin, pin);
          adminState.pin = pin;
        } catch {
          window.showStudioToast && window.showStudioToast('Erro ao atualizar PIN na nuvem.');
          return;
        }
      }
      Store.setPin(pin);
      els.changePinForm.reset();
      window.showStudioToast && window.showStudioToast('PIN executivo atualizado!');
    });

    els.exportJsonBtn.addEventListener('click', () => {
      const payload = {
        exportedAt: new Date().toISOString(),
        services: Store.getServices(),
        bookings: Store.getBookings(),
        coupons: Store.getCoupons()
      };
      downloadFile('backup-studio-ana-clara.json', JSON.stringify(payload, null, 2), 'application/json');
    });

    els.resetDataBtn.addEventListener('click', () => {
      if (window.confirm('Deseja restaurar catálogo, cupons e dados para o padrão inicial?')) {
        Store.resetAll();
        renderAllAdmin();
        window.showStudioToast && window.showStudioToast('Dados restaurados para o padrão.');
      }
    });

    window.addEventListener('sac:bookings-updated', () => {
      if (adminState.unlocked) renderAllAdmin();
    });
  }

  document.addEventListener('DOMContentLoaded', () => {
    cacheElements();
    bindEvents();
  });
})();
