/* ==========================================================================
   Studio Ana Clara — Data Layer & LocalStorage Persistence
   ========================================================================== */
(function () {
  'use strict';

  const STORAGE_KEYS = {
    SERVICES: 'sac_services_v1',
    BOOKINGS: 'sac_bookings_v1',
    COUPONS: 'sac_coupons_v1',
    PIN: 'sac_admin_pin_v1',
    THEME: 'sac_theme_v1'
  };

  const WHATSAPP_NUMBER = '5511975031898';

  const DEFAULT_SERVICES = [
    {
      id: 'mao-completa',
      name: 'Mão completa',
      category: 'unhas',
      price: 25,
      duration: 45,
      badge: 'Clássico',
      description: 'Cutilagem cuidadosa, lixamento técnico, hidratação e esmaltação com acabamento impecável.',
      active: true
    },
    {
      id: 'pe-completo',
      name: 'Pé completo',
      category: 'unhas',
      price: 25,
      duration: 45,
      badge: 'Bem-estar',
      description: 'Cutilagem completa, cuidados com os pés e esmaltação duradoura no conforto da sua casa.',
      active: true
    },
    {
      id: 'pe-e-mao',
      name: 'Pé + mão',
      category: 'combos',
      price: 45,
      duration: 85,
      badge: 'Mais pedido • Economize R$ 5',
      isSave: true,
      description: 'Combo completo de manicure e pedicure (cutícula + esmaltação) com valor especial.',
      active: true
    },
    {
      id: 'so-esmaltacao-maos',
      name: 'Só esmaltação (mãos)',
      category: 'unhas',
      price: 15,
      duration: 25,
      badge: 'Express',
      description: 'Troca rápida de esmalte nas mãos com brilho intenso e limpeza perfeita das bordas.',
      active: true
    },
    {
      id: 'so-esmaltacao-pes',
      name: 'Só esmaltação (pés)',
      category: 'unhas',
      price: 15,
      duration: 25,
      badge: 'Express',
      description: 'Renovação da esmaltação nos pés para manter o visual sempre impecável.',
      active: true
    },
    {
      id: 'cilios-tufinho',
      name: 'Cílios tufinho',
      category: 'cilios',
      price: 30,
      duration: 40,
      badge: 'Destaque',
      description: 'Aplicação delicada de cílios tufinho para realçar o olhar com volume natural e leveza.',
      active: true
    },
    {
      id: 'combo-beleza-completa',
      name: 'Combo VIP: Pé + Mão + Cílios',
      category: 'combos',
      price: 70,
      duration: 120,
      badge: 'VIP • Economize R$ 10',
      isSave: true,
      description: 'Experiência completa de beleza a domicílio: manicure, pedicure e cílios tufinho em um só atendimento.',
      active: true
    }
  ];

  const DEFAULT_COUPONS = [
    { code: 'BEMVINDA10', percent: 10, active: true }
  ];

  const GALLERY_ITEMS = [
    {
      src: './assets/images/unha-1.jpg',
      title: 'Unhas das mãos em azul claro',
      category: 'unhas',
      categoryLabel: 'Unhas • Mãos',
      serviceId: 'mao-completa',
      wide: false
    },
    {
      src: './assets/images/cilios-3.jpg',
      title: 'Olhar realçado com cílios tufinho',
      category: 'cilios',
      categoryLabel: 'Cílios Tufinho',
      serviceId: 'cilios-tufinho',
      wide: true
    },
    {
      src: './assets/images/unha-2.jpg',
      title: 'Unhas dos pés em rosa claro',
      category: 'unhas',
      categoryLabel: 'Unhas • Pés',
      serviceId: 'pe-completo',
      wide: false
    },
    {
      src: './assets/images/cilios-1.jpg',
      title: 'Cílios tufinho — detalhe de perto',
      category: 'cilios',
      categoryLabel: 'Cílios Tufinho',
      serviceId: 'cilios-tufinho',
      wide: false
    },
    {
      src: './assets/images/unha-3.jpg',
      title: 'Pés com esmalte nude rosado',
      category: 'unhas',
      categoryLabel: 'Unhas • Pés',
      serviceId: 'pe-completo',
      wide: false
    },
    {
      src: './assets/images/cilios-2.jpg',
      title: 'Cílios aplicados com volume delicado',
      category: 'cilios',
      categoryLabel: 'Cílios Tufinho',
      serviceId: 'cilios-tufinho',
      wide: false
    },
    {
      src: './assets/images/unha-4.jpg',
      title: 'Unhas dos pés em azul vibrante',
      category: 'unhas',
      categoryLabel: 'Unhas • Pés',
      serviceId: 'pe-completo',
      wide: false
    }
  ];

  const TESTIMONIALS = [
    {
      quote: 'A Ana Clara é super caprichosa! Fez meu pé e mão aqui em casa, tudo impecável e durou a semana inteira sem descascar.',
      author: 'Camila R.',
      service: 'Combo Pé + Mão'
    },
    {
      quote: 'Amei os cílios tufinho! Ficou leve, natural e deu outra vida para o meu olhar. O atendimento a domicílio salva minha rotina.',
      author: 'Juliana M.',
      service: 'Cílios Tufinho'
    },
    {
      quote: 'Pontualidade, higiene nota dez e um carinho enorme no atendimento. Já virei cliente fixa do Studio Ana Clara.',
      author: 'Fernanda S.',
      service: 'Combo VIP Completo'
    }
  ];

  const FAQ_ITEMS = [
    {
      q: 'Como funciona o atendimento a domicílio?',
      a: 'Você escolhe seus serviços, data, horário e bairro aqui pelo site. A Ana Clara confirma o horário pelo WhatsApp e vai até a sua residência levando todos os materiais higienizados.'
    },
    {
      q: 'Quais são as formas de pagamento?',
      a: 'O pagamento é feito somente ao final do atendimento, com total segurança, via Pix, dinheiro ou cartão.'
    },
    {
      q: 'Quanto tempo duram os cílios tufinho?',
      a: 'Com os cuidados básicos (evitar esfregar os olhos e produtos oleosos na região), os cílios tufinho mantêm o visual bonito por vários dias, ideais para eventos, viagens ou rotina prática.'
    },
    {
      q: 'Posso combinar mais de um serviço no mesmo agendamento?',
      a: 'Sim! Você pode selecionar quantos serviços desejar — inclusive aproveitar os combos Pé + Mão ou Combo VIP com desconto automático.'
    },
    {
      q: 'E se eu precisar remarcar meu horário?',
      a: 'Sem problemas! Basta avisar pelo WhatsApp (11) 97503-1898 com antecedência para ajustarmos para o melhor dia e horário para você.'
    }
  ];

  function readJson(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      if (!raw) return structuredClone ? structuredClone(fallback) : JSON.parse(JSON.stringify(fallback));
      return JSON.parse(raw);
    } catch {
      return JSON.parse(JSON.stringify(fallback));
    }
  }

  function writeJson(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      // Ignore storage quota errors gracefully
    }
  }

  function formatCurrency(value) {
    return Number(value || 0).toLocaleString('pt-BR', {
      style: 'currency',
      currency: 'BRL'
    });
  }

  function formatDuration(minutes) {
    const m = Number(minutes || 0);
    if (m <= 0) return '0 min';
    if (m < 60) return `${m} min`;
    const h = Math.floor(m / 60);
    const rem = m % 60;
    return rem ? `${h}h ${rem}min` : `${h}h`;
  }

  function escapeHtml(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function buildWhatsAppUrl(message, customNumber) {
    const cleanPhone = String(customNumber || WHATSAPP_NUMBER).replace(/\D/g, '');
    const number = cleanPhone.length === 10 || cleanPhone.length === 11 ? `55${cleanPhone}` : cleanPhone;
    return `https://wa.me/${number}?text=${encodeURIComponent(message)}`;
  }

  window.StudioStore = {
    WHATSAPP_NUMBER,
    GALLERY_ITEMS,
    TESTIMONIALS,
    FAQ_ITEMS,

    getServices() {
      return readJson(STORAGE_KEYS.SERVICES, DEFAULT_SERVICES);
    },
    saveServices(list) {
      writeJson(STORAGE_KEYS.SERVICES, list);
      window.dispatchEvent(new CustomEvent('sac:catalog-updated'));
    },

    getBookings() {
      return readJson(STORAGE_KEYS.BOOKINGS, []);
    },
    saveBookings(list) {
      writeJson(STORAGE_KEYS.BOOKINGS, list);
      window.dispatchEvent(new CustomEvent('sac:bookings-updated'));
    },
    addBooking(booking) {
      const list = this.getBookings();
      list.unshift(booking);
      this.saveBookings(list);
      return booking;
    },

    getCoupons() {
      return readJson(STORAGE_KEYS.COUPONS, DEFAULT_COUPONS);
    },
    saveCoupons(list) {
      writeJson(STORAGE_KEYS.COUPONS, list);
    },

    getPin() {
      return localStorage.getItem(STORAGE_KEYS.PIN) || '2026';
    },
    setPin(pin) {
      localStorage.setItem(STORAGE_KEYS.PIN, String(pin));
    },

    getTheme() {
      return localStorage.getItem(STORAGE_KEYS.THEME);
    },
    setTheme(theme) {
      localStorage.setItem(STORAGE_KEYS.THEME, theme);
    },

    resetAll() {
      Object.values(STORAGE_KEYS).forEach((k) => {
        if (k !== STORAGE_KEYS.THEME) localStorage.removeItem(k);
      });
      window.dispatchEvent(new CustomEvent('sac:catalog-updated'));
      window.dispatchEvent(new CustomEvent('sac:bookings-updated'));
    },

    formatCurrency,
    formatDuration,
    escapeHtml,
    buildWhatsAppUrl
  };
})();
