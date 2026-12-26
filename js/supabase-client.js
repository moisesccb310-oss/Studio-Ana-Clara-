/* ==========================================================================
   Studio Ana Clara — Supabase Cloud Client (Project: studio-ana-clara)
   Uses only public URL + Publishable Key + Supabase Auth (zero secrets in code)
   ========================================================================== */
(function () {
  'use strict';

  const SUPABASE_URL = 'https://jvalqhfhhswkvyfxgbtr.supabase.co';
  const SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_8mBLgJnWxO3Th1QL58Pu8A_MM-lT5wC';

  let client = null;
  if (window.supabase && typeof window.supabase.createClient === 'function') {
    client = window.supabase.createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
      auth: {
        persistSession: true,
        autoRefreshToken: true
      }
    });
  }

  function mapDbService(row) {
    return {
      id: row.id,
      name: row.name,
      category: row.category,
      price: Number(row.price),
      duration: Number(row.duration || 45),
      badge: row.badge || '',
      isSave: Boolean(row.is_save),
      description: row.description || '',
      active: row.active !== false
    };
  }

  function mapDbBooking(row) {
    return {
      id: row.id,
      createdAt: row.created_at,
      clientName: row.client_name,
      clientPhone: row.client_phone || '',
      neighborhood: row.neighborhood,
      date: row.booking_date,
      time: row.booking_time,
      notes: row.notes || '',
      services: Array.isArray(row.services) ? row.services : [],
      duration: Number(row.duration || 0),
      subtotal: Number(row.subtotal || 0),
      discount: Number(row.discount || 0),
      coupon: row.coupon || null,
      total: Number(row.total || 0),
      status: row.status || 'pendente'
    };
  }

  function mapDbCoupon(row) {
    return {
      code: row.code,
      percent: Number(row.percent),
      active: row.active !== false
    };
  }

  const StudioCloud = {
    enabled: Boolean(client),
    url: SUPABASE_URL,
    connected: false,

    /* Public Storefront Methods */
    async fetchPublicCatalog() {
      if (!client) return null;
      const [svcRes, cpnRes] = await Promise.all([
        client.from('services').select('*').eq('active', true).order('sort_order', { ascending: true }),
        client.from('coupons').select('*').eq('active', true)
      ]);
      if (svcRes.error) throw svcRes.error;
      this.connected = true;
      return {
        services: (svcRes.data || []).map(mapDbService),
        coupons: (cpnRes.data || []).map(mapDbCoupon)
      };
    },

    async createBooking(booking) {
      if (!client) return false;
      const { error } = await client.from('bookings').insert({
        id: booking.id,
        client_name: booking.clientName,
        client_phone: booking.clientPhone || '',
        neighborhood: booking.neighborhood,
        booking_date: booking.date,
        booking_time: booking.time,
        notes: booking.notes || '',
        services: booking.services || [],
        duration: Number(booking.duration || 0),
        subtotal: Number(booking.subtotal || 0),
        discount: Number(booking.discount || 0),
        coupon: booking.coupon || null,
        total: Number(booking.total || 0),
        status: 'pendente'
      });
      if (error) throw error;
      this.connected = true;
      return true;
    },

    /* Supabase Auth Methods (CEO Panel) */
    async getSession() {
      if (!client) return null;
      const { data, error } = await client.auth.getSession();
      if (error) return null;
      return data?.session || null;
    },

    async signIn(email, password) {
      if (!client) throw new Error('Cliente Supabase indisponível.');
      const { data, error } = await client.auth.signInWithPassword({
        email: String(email).trim(),
        password: String(password)
      });
      if (error) throw error;
      this.connected = true;
      return data.session;
    },

    async signOut() {
      if (!client) return;
      await client.auth.signOut();
    },

    async updatePassword(newPassword) {
      if (!client) throw new Error('Cliente Supabase indisponível.');
      const { error } = await client.auth.updateUser({ password: String(newPassword) });
      if (error) throw error;
      return true;
    },

    /* Authenticated CEO CRUD Methods (protected by RLS private.is_ceo_admin()) */
    async fetchCeoDashboard() {
      if (!client) return null;
      const [svcRes, bkgRes, cpnRes] = await Promise.all([
        client.from('services').select('*').order('sort_order', { ascending: true }),
        client.from('bookings').select('*').order('created_at', { ascending: false }),
        client.from('coupons').select('*').order('created_at', { ascending: false })
      ]);
      if (svcRes.error) throw svcRes.error;
      if (bkgRes.error) throw bkgRes.error;
      if (cpnRes.error) throw cpnRes.error;
      this.connected = true;
      return {
        services: (svcRes.data || []).map(mapDbService),
        bookings: (bkgRes.data || []).map(mapDbBooking),
        coupons: (cpnRes.data || []).map(mapDbCoupon)
      };
    },

    async updateBookingStatus(bookingId, status) {
      if (!client) return false;
      const { error } = await client
        .from('bookings')
        .update({ status })
        .eq('id', bookingId);
      if (error) throw error;
      return true;
    },

    async deleteBooking(bookingId) {
      if (!client) return false;
      const { error } = await client
        .from('bookings')
        .delete()
        .eq('id', bookingId);
      if (error) throw error;
      return true;
    },

    async upsertService(svc) {
      if (!client) return false;
      const { error } = await client.from('services').upsert({
        id: svc.id,
        name: svc.name,
        category: svc.category,
        price: Number(svc.price),
        duration: Number(svc.duration || 45),
        badge: svc.badge || '',
        is_save: Boolean(svc.isSave),
        description: svc.description || '',
        active: svc.active !== false
      });
      if (error) throw error;
      return true;
    },

    async upsertCoupon(code, percent) {
      if (!client) return false;
      const { error } = await client.from('coupons').upsert({
        code: String(code).trim().toUpperCase(),
        percent: Number(percent),
        active: true
      });
      if (error) throw error;
      return true;
    },

    async deleteCoupon(code) {
      if (!client) return false;
      const { error } = await client
        .from('coupons')
        .delete()
        .eq('code', String(code).trim().toUpperCase());
      if (error) throw error;
      return true;
    }
  };

  window.StudioCloud = StudioCloud;
})();
