/* ==========================================================================
   Studio Ana Clara — Supabase Cloud Client (Project: studio-ana-clara)
   Uses only public URL + Publishable Key (safe for browser/static hosting)
   ========================================================================== */
(function () {
  'use strict';

  const SUPABASE_URL = 'https://jvalqhfhhswkvyfxgbtr.supabase.co';
  const SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_8mBLgJnWxO3Th1QL58Pu8A_MM-lT5wC';

  let client = null;
  if (window.supabase && typeof window.supabase.createClient === 'function') {
    client = window.supabase.createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
      auth: { persistSession: false }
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

    async verifyCeoPin(pin) {
      if (!client) return null;
      const { data, error } = await client.rpc('ceo_verify_pin', { p_pin: String(pin) });
      if (error) throw error;
      this.connected = true;
      return Boolean(data);
    },

    async fetchCeoDashboard(pin) {
      if (!client) return null;
      const { data, error } = await client.rpc('ceo_get_dashboard_data', { p_pin: String(pin) });
      if (error) throw error;
      this.connected = true;
      return {
        services: (data?.services || []).map(mapDbService),
        bookings: (data?.bookings || []).map(mapDbBooking),
        coupons: (data?.coupons || []).map(mapDbCoupon)
      };
    },

    async updateBookingStatus(pin, bookingId, status) {
      if (!client) return false;
      const { error } = await client.rpc('ceo_update_booking_status', {
        p_pin: String(pin),
        p_booking_id: bookingId,
        p_status: status
      });
      if (error) throw error;
      return true;
    },

    async deleteBooking(pin, bookingId) {
      if (!client) return false;
      const { error } = await client.rpc('ceo_delete_booking', {
        p_pin: String(pin),
        p_booking_id: bookingId
      });
      if (error) throw error;
      return true;
    },

    async upsertService(pin, svc) {
      if (!client) return false;
      const { error } = await client.rpc('ceo_upsert_service', {
        p_pin: String(pin),
        p_id: svc.id,
        p_name: svc.name,
        p_category: svc.category,
        p_price: Number(svc.price),
        p_duration: Number(svc.duration || 45),
        p_badge: svc.badge || '',
        p_description: svc.description || '',
        p_active: svc.active !== false
      });
      if (error) throw error;
      return true;
    },

    async upsertCoupon(pin, code, percent) {
      if (!client) return false;
      const { error } = await client.rpc('ceo_upsert_coupon', {
        p_pin: String(pin),
        p_code: code,
        p_percent: Number(percent)
      });
      if (error) throw error;
      return true;
    },

    async deleteCoupon(pin, code) {
      if (!client) return false;
      const { error } = await client.rpc('ceo_delete_coupon', {
        p_pin: String(pin),
        p_code: code
      });
      if (error) throw error;
      return true;
    },

    async changePin(currentPin, newPin) {
      if (!client) return false;
      const { error } = await client.rpc('ceo_change_pin', {
        p_current_pin: String(currentPin),
        p_new_pin: String(newPin)
      });
      if (error) throw error;
      return true;
    }
  };

  window.StudioCloud = StudioCloud;
})();
