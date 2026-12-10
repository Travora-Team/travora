const crypto = require('crypto');
const ApiError = require('../../shared/utils/ApiError');
const createAdminSeedService = require('../admin/services/adminSeed.service');

function createTravelerService(pool) {
  const adminSeedService = createAdminSeedService(pool);
  let travelerSchemaReady = false;

  async function ensureTravelerSchema() {
    if (travelerSchemaReady) return;
    await adminSeedService.ensureSeedData();

    await pool.query(`
      CREATE TABLE IF NOT EXISTS travora.saved_trip_plans (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        visitor_key TEXT NOT NULL,
        user_id UUID NULL,
        title_ar TEXT NOT NULL,
        city_name_ar TEXT NOT NULL DEFAULT 'القاهرة',
        days INT NOT NULL DEFAULT 3,
        total_estimated_egp INT NOT NULL DEFAULT 0,
        source_type TEXT NOT NULL DEFAULT 'reel_tfidf',
        plan_json JSONB NOT NULL DEFAULT '{}'::jsonb,
        status TEXT NOT NULL DEFAULT 'planned',
        created_at TIMESTAMPTZ NOT NULL DEFAULT now()
      )
    `);

    await pool.query(`
      CREATE INDEX IF NOT EXISTS idx_saved_trip_plans_visitor
      ON travora.saved_trip_plans (visitor_key, created_at DESC)
    `);

    await pool.query(`
      CREATE TABLE IF NOT EXISTS travora.traveler_service_bookings (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        reference TEXT UNIQUE NOT NULL,
        visitor_key TEXT NOT NULL,
        user_id UUID NULL,
        provider_id UUID NULL,
        service_type TEXT NOT NULL DEFAULT 'restaurant',
        service_name_ar TEXT NOT NULL,
        guest_name TEXT NOT NULL,
        guest_phone TEXT NOT NULL DEFAULT '',
        booking_date TEXT NOT NULL DEFAULT '',
        booking_time TEXT NOT NULL DEFAULT '',
        guests_count INT NOT NULL DEFAULT 2,
        amount_egp INT NOT NULL DEFAULT 0,
        payment_method TEXT NOT NULL DEFAULT 'pay_on_arrival',
        payment_status TEXT NOT NULL DEFAULT 'paid',
        status TEXT NOT NULL DEFAULT 'confirmed',
        notes TEXT NOT NULL DEFAULT '',
        has_reviewed BOOLEAN NOT NULL DEFAULT false,
        created_at TIMESTAMPTZ NOT NULL DEFAULT now()
      )
    `);

    await pool.query(`
      CREATE TABLE IF NOT EXISTS travora.traveler_support_tickets (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        ticket_number TEXT UNIQUE NOT NULL,
        visitor_key TEXT NOT NULL,
        user_id UUID NULL,
        traveler_name TEXT NOT NULL DEFAULT 'مسافر Travora',
        traveler_email TEXT NOT NULL DEFAULT '',
        subject TEXT NOT NULL,
        message TEXT NOT NULL,
        status TEXT NOT NULL DEFAULT 'open',
        admin_reply TEXT NOT NULL DEFAULT '',
        created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
      )
    `);

    await pool.query(`
      CREATE TABLE IF NOT EXISTS travora.traveler_favorites (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        visitor_key TEXT NOT NULL,
        user_id UUID NULL,
        item_type TEXT NOT NULL DEFAULT 'hotel',
        item_id TEXT NOT NULL,
        title_ar TEXT NOT NULL,
        city_ar TEXT NOT NULL DEFAULT 'مصر',
        subtitle_ar TEXT NOT NULL DEFAULT '',
        price_egp INT NOT NULL DEFAULT 0,
        route_path TEXT NOT NULL DEFAULT '/hotels',
        created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
        UNIQUE (visitor_key, item_type, item_id)
      )
    `);

    // Ensure every active hotel has at least 1 active room_type + 14 days of room_inventory
    const hotelsWithoutRooms = await pool.query(`
      SELECT h.id, h.name_ar
      FROM travora.hotels h
      WHERE h.status = 'active'
        AND NOT EXISTS (
          SELECT 1 FROM travora.room_types rt WHERE rt.hotel_id = h.id AND rt.status = 'active'
        )
    `);

    for (const h of hotelsWithoutRooms.rows) {
      const rtRes = await pool.query(
        `INSERT INTO travora.room_types
           (hotel_id, code, name_ar, name_en, description_ar, description_en, max_adults, max_children, max_occupancy, area_sqm, bed_description_ar, bed_description_en, status)
         VALUES ($1, 'deluxe-royal-room', 'غرفة ديلوكس ملكية فاخرة', 'Deluxe Royal Room',
                 'غرفة فاخرة مجهزة بالكامل مع شرفة بانورامية وإفطار مجاني.', 'Luxury deluxe room with panoramic balcony and breakfast.',
                 2, 2, 3, 52.0, 'سرير كينج ملكي فاخر', 'Royal King Bed', 'active')
         ON CONFLICT (hotel_id, code) DO UPDATE SET status = 'active'
         RETURNING id`,
        [h.id]
      );
      const rtId = rtRes.rows[0]?.id;
      if (rtId) {
        for (let d = 0; d < 14; d++) {
          await pool.query(
            `INSERT INTO travora.room_inventory (room_type_id, inventory_date, total_units, price_minor, currency, is_closed)
             VALUES ($1, current_date + $2::int, 10, 720000, 'EGP', false)
             ON CONFLICT (room_type_id, inventory_date) DO NOTHING`,
            [rtId, d]
          );
        }
      }
    }

    travelerSchemaReady = true;
  }

  function resolveVisitorKey(visitorId, userId) {
    if (userId) return `user:${userId}`;
    if (visitorId && String(visitorId).trim()) {
      return `guest:${String(visitorId).trim().slice(0, 64)}`;
    }
    return 'guest:anonymous';
  }

  async function resolveBookingUserId(client, userId) {
    if (userId) return userId;
    const anyUser = await client.query(`SELECT id FROM travora.users ORDER BY created_at ASC LIMIT 1`);
    return anyUser.rows[0]?.id;
  }

  async function listHotelsCatalog({ city = '', minStars = 0, search = '' } = {}) {
    await ensureTravelerSchema();
    const params = [];
    const conditions = [`h.status = 'active'`];

    if (city && city !== 'all') {
      params.push(city);
      conditions.push(`d.slug = $${params.length}`);
    }
    if (Number(minStars) > 0) {
      params.push(Number(minStars));
      conditions.push(`h.star_rating >= $${params.length}`);
    }
    if (search && search.trim()) {
      params.push(`%${search.trim()}%`);
      conditions.push(
        `(h.name_ar ILIKE $${params.length} OR h.description_ar ILIKE $${params.length} OR d.name_ar ILIKE $${params.length})`
      );
    }

    const hotelsRes = await pool.query(
      `SELECT h.id, h.slug, h.name_ar, h.name_en, h.description_ar, h.address_ar,
              h.star_rating, h.cancellation_hours, h.status,
              d.slug AS destination_slug, d.name_ar AS destination_name, d.image_url AS destination_image,
              p.name_ar AS provider_name
       FROM travora.hotels h
       JOIN travora.destinations d ON d.id = h.destination_id
       LEFT JOIN travora.providers p ON p.id = h.provider_id
       WHERE ${conditions.join(' AND ')}
       ORDER BY h.star_rating DESC, h.created_at DESC`,
      params
    );

    const hotels = hotelsRes.rows;
    const hotelIds = hotels.map((h) => h.id);
    let roomsByHotel = new Map();

    if (hotelIds.length > 0) {
      const roomsRes = await pool.query(
        `SELECT rt.id, rt.hotel_id, rt.name_ar, rt.description_ar, rt.max_adults, rt.max_occupancy,
                rt.area_sqm, rt.bed_description_ar,
                COALESCE((SELECT ri.price_minor FROM travora.room_inventory ri WHERE ri.room_type_id = rt.id ORDER BY ri.inventory_date ASC LIMIT 1), 750000) AS nightly_price_minor,
                COALESCE((SELECT ri.total_units FROM travora.room_inventory ri WHERE ri.room_type_id = rt.id ORDER BY ri.inventory_date ASC LIMIT 1), 8) AS available_units
         FROM travora.room_types rt
         WHERE rt.hotel_id = ANY($1::uuid[]) AND rt.status = 'active'
         ORDER BY nightly_price_minor ASC`,
        [hotelIds]
      );
      for (const rt of roomsRes.rows) {
        const list = roomsByHotel.get(rt.hotel_id) || [];
        list.push({
          ...rt,
          nightly_price_egp: Math.round((Number(rt.nightly_price_minor) || 750000) / 100),
        });
        roomsByHotel.set(rt.hotel_id, list);
      }
    }

    let enrichedHotels = hotels.map((h) => {
      const rooms = roomsByHotel.get(h.id) || [];
      const startingPriceEgp = rooms.length > 0 ? rooms[0].nightly_price_egp : 7200;
      return {
        ...h,
        rooms,
        startingPriceEgp,
      };
    });

    if (enrichedHotels.length === 0) {
      const provHotelsRes = await pool.query(
        `SELECT p.id, p.code AS slug, p.name_ar, p.name_en, p.status,
                pa.details_json
         FROM travora.providers p
         JOIN travora.provider_category_assignments pca ON pca.provider_id = p.id
         LEFT JOIN LATERAL (
           SELECT details_json FROM travora.provider_applications
           WHERE provider_id = p.id ORDER BY submitted_at DESC LIMIT 1
         ) pa ON true
         WHERE pca.category_code = 'hotel' AND p.status = 'active'
         ORDER BY p.created_at DESC`
      );
      enrichedHotels = provHotelsRes.rows
        .map((row) => {
          const d = row.details_json || {};
          const rooms = Array.isArray(d.rooms) && d.rooms.length > 0
            ? d.rooms.map((rm) => ({
                id: rm.id,
                name_ar: rm.nameAr,
                bed_description_ar: rm.bedDescriptionAr,
                area_sqm: rm.areaSqm,
                max_occupancy: rm.maxOccupancy,
                nightly_price_egp: Number(rm.nightlyPriceEgp) || 5500,
                available_units: Number(rm.totalUnits) || 5,
              }))
            : [{ id: 'default-room', name_ar: 'غرفة ديلوكس ملكية', bed_description_ar: 'سرير كينج فاخر', area_sqm: 48, max_occupancy: 3, nightly_price_egp: 5500, available_units: 6 }];
          const stars = Number(d.starRating) || 5;
          return {
            id: row.id,
            provider_id: row.id,
            slug: row.slug,
            name_ar: row.name_ar,
            name_en: row.name_en,
            description_ar: d.descriptionAr || `إقامة فندقية فاخرة مقدمة من ${row.name_ar}.`,
            address_ar: d.addressAr || 'القاهرة',
            destination_slug: 'cairo',
            destination_name: d.cityAr || d.addressAr || 'القاهرة',
            star_rating: stars,
            cancellation_hours: 24,
            status: row.status,
            rooms,
            startingPriceEgp: rooms[0].nightly_price_egp,
          };
        })
        .filter((h) => Number(minStars) <= 0 || h.star_rating >= Number(minStars))
        .filter((h) => !search?.trim() || `${h.name_ar} ${h.destination_name}`.toLowerCase().includes(search.trim().toLowerCase()));
    }

    const citiesRes = await pool.query(
      `SELECT slug, name_ar FROM travora.destinations WHERE status = 'active' ORDER BY display_order ASC`
    );

    return {
      hotels: enrichedHotels,
      cities: citiesRes.rows,
    };
  }

  async function bookHotel(payload = {}, user = null) {
    await ensureTravelerSchema();
    const {
      hotelId,
      roomTypeId,
      nights = 2,
      adults = 2,
      contactName,
      contactEmail,
      contactPhone,
      mealPlan = 'إفطار ملكي فاخر مجاني',
    } = payload;

    if (!hotelId) {
      throw new ApiError(400, 'VALIDATION_ERROR', 'يرجى اختيار الفندق المطلوب حجزه.');
    }

    const numNights = Math.min(10, Math.max(1, Number(nights) || 2));
    const numAdults = Math.min(8, Math.max(1, Number(adults) || 2));

    const client = await pool.connect();
    try {
      await client.query('BEGIN');

      const hotelRes = await client.query(
        `SELECT id, provider_id, name_ar FROM travora.hotels WHERE id = $1 LIMIT 1`,
        [hotelId]
      );
      const hotel = hotelRes.rows[0];
      if (!hotel) {
        throw new ApiError(404, 'HOTEL_NOT_FOUND', 'الفندق غير موجود.');
      }

      let roomType;
      if (roomTypeId) {
        const rtRes = await client.query(
          `SELECT id, name_ar FROM travora.room_types WHERE id = $1 AND hotel_id = $2 LIMIT 1`,
          [roomTypeId, hotelId]
        );
        roomType = rtRes.rows[0];
      }
      if (!roomType) {
        const rtRes = await client.query(
          `SELECT id, name_ar FROM travora.room_types WHERE hotel_id = $1 ORDER BY created_at ASC LIMIT 1`,
          [hotelId]
        );
        roomType = rtRes.rows[0];
      }
      if (!roomType) {
        throw new ApiError(404, 'ROOM_NOT_FOUND', 'لا توجد غرف متاحة حالياً في هذا الفندق.');
      }

      // Ensure room inventory rows exist for the requested nights (starting tomorrow)
      const basePriceRes = await client.query(
        `SELECT price_minor FROM travora.room_inventory WHERE room_type_id = $1 ORDER BY inventory_date ASC LIMIT 1`,
        [roomType.id]
      );
      const unitPriceMinor = Number(basePriceRes.rows[0]?.price_minor) || 750000;

      for (let d = 1; d <= numNights; d++) {
        await client.query(
          `INSERT INTO travora.room_inventory (room_type_id, inventory_date, total_units, price_minor, currency, is_closed)
           VALUES ($1, current_date + $2::int, 15, $3, 'EGP', false)
           ON CONFLICT (room_type_id, inventory_date) DO UPDATE
           SET total_units = GREATEST(travora.room_inventory.total_units, 15), is_closed = false`,
          [roomType.id, d, unitPriceMinor]
        );
      }

      const bookingUserId = await resolveBookingUserId(client, user?.id);
      const subtotalMinor = unitPriceMinor * numNights;
      const taxMinor = Math.round(subtotalMinor * 0.14);
      const feeMinor = 50000; // 500 EGP platform service fee
      const totalMinor = subtotalMinor + taxMinor + feeMinor;

      const reference = `TRV-${new Date().getFullYear()}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`;
      const guestName = String(contactName || user?.fullName || user?.name || 'مسافر ترافورا').trim();
      const guestEmail = String(contactEmail || user?.email || 'traveler@travora.eg').trim();
      const guestPhone = String(contactPhone || user?.phone || '+201099887711').trim();

      const bRes = await client.query(
        `INSERT INTO travora.bookings
           (reference, user_id, kind, status, payment_terms, currency, subtotal_minor, tax_minor, fee_minor, discount_minor,
            service_title_snapshot, contact_name, contact_email, contact_phone, hold_expires_at)
         VALUES ($1, $2, 'HOTEL', 'pending_payment', 'prepaid', 'EGP', $3, $4, $5, 0, $6, $7, $8, $9, now() + interval '2 days')
         RETURNING *`,
        [
          reference,
          bookingUserId,
          subtotalMinor,
          taxMinor,
          feeMinor,
          `${hotel.name_ar} — ${roomType.name_ar} (${numNights} ليالٍ)`,
          guestName,
          guestEmail,
          guestPhone,
        ]
      );
      const booking = bRes.rows[0];

      await client.query(
        `INSERT INTO travora.hotel_booking_details
           (booking_id, hotel_id, room_type_id, check_in, check_out, room_count, adult_count, child_count, room_name_snapshot, meal_plan_snapshot)
         VALUES ($1, $2, $3, current_date + 1, current_date + $4::int, 1, $5, 0, $6, $7)`,
        [booking.id, hotel.id, roomType.id, numNights + 1, numAdults, roomType.name_ar, mealPlan]
      );

      for (let d = 1; d <= numNights; d++) {
        await client.query(
          `INSERT INTO travora.room_night_allocations (booking_id, room_type_id, inventory_date, currency, units, unit_price_minor, state)
           VALUES ($1, $2, current_date + $3::int, 'EGP', 1, $4, 'held')`,
          [booking.id, roomType.id, d, unitPriceMinor]
        );
      }

      const idemKey = `idem-${reference}-${Date.now()}`;
      await client.query(
        `INSERT INTO travora.payment_attempts (booking_id, currency, method, provider, idempotency_key, provider_payment_id, status, amount_minor)
         VALUES ($1, 'EGP', 'card', 'paymob', $2, $3, 'succeeded', $4)`,
        [booking.id, idemKey, `pay_${reference}`, totalMinor]
      );

      const confirmedRes = await client.query(
        `UPDATE travora.bookings SET status = 'confirmed' WHERE id = $1 RETURNING *`,
        [booking.id]
      );

      await client.query('COMMIT');
      return {
        booking: {
          ...confirmedRes.rows[0],
          total_egp: Math.round(totalMinor / 100),
          hotel_name_ar: hotel.name_ar,
          room_name_ar: roomType.name_ar,
          nights: numNights,
        },
      };
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  }

  async function listDestinationsCatalog({ category = 'all', search = '' } = {}) {
    await ensureTravelerSchema();
    const params = [];
    const conditions = [`d.status = 'active'`];

    if (category && category !== 'all') {
      params.push(category);
      conditions.push(`d.category_label_ar = $${params.length}`);
    }
    if (search && search.trim()) {
      params.push(`%${search.trim()}%`);
      conditions.push(
        `(d.name_ar ILIKE $${params.length} OR d.description_ar ILIKE $${params.length} OR d.tags_ar ILIKE $${params.length})`
      );
    }

    const res = await pool.query(
      `SELECT d.id, d.slug, d.name_ar, d.name_en, d.description_ar, d.tags_ar, d.image_url,
              d.country_label_ar, d.category_label_ar, d.visitors_text, d.rating, d.is_featured,
              (SELECT count(*)::int FROM travora.hotels h WHERE h.destination_id = d.id AND h.status = 'active') AS hotels_count,
              (SELECT count(*)::int FROM travora.restaurants r WHERE r.destination_id = d.id AND r.status = 'active') AS restaurants_count,
              (SELECT count(*)::int FROM travora.guide_profiles g WHERE g.destination_id = d.id AND g.status = 'active') AS guides_count,
              (SELECT count(*)::int FROM travora.transport_services t WHERE t.destination_id = d.id AND t.status = 'active') AS transport_count,
              (SELECT count(*)::int FROM travora.activities a WHERE a.destination_id = d.id AND a.status = 'active') AS activities_count
       FROM travora.destinations d
       WHERE ${conditions.join(' AND ')}
       ORDER BY d.display_order ASC, d.rating DESC`,
      params
    );

    return {
      destinations: res.rows.map((d) => ({
        ...d,
        rating: Number(d.rating || 4.8),
      })),
    };
  }

  async function getDestinationDetails(slug) {
    await ensureTravelerSchema();
    const destRes = await pool.query(
      `SELECT * FROM travora.destinations WHERE slug = $1 AND status = 'active' LIMIT 1`,
      [slug]
    );
    const destination = destRes.rows[0];
    if (!destination) {
      throw new ApiError(404, 'DESTINATION_NOT_FOUND', 'الوجهة السياحية غير موجودة.');
    }

    const [hotelsRes, restaurantsRes, guidesRes, transportRes, activitiesRes] = await Promise.all([
      pool.query(
        `SELECT h.id, h.name_ar, h.description_ar, h.address_ar, h.star_rating,
                COALESCE((SELECT ri.price_minor FROM travora.room_types rt JOIN travora.room_inventory ri ON ri.room_type_id = rt.id WHERE rt.hotel_id = h.id LIMIT 1), 720000) AS price_minor
         FROM travora.hotels h WHERE h.destination_id = $1 AND h.status = 'active'`,
        [destination.id]
      ),
      pool.query(
        `SELECT id, name_ar, description_ar, cuisine_ar, address_ar
         FROM travora.restaurants WHERE destination_id = $1 AND status = 'active'`,
        [destination.id]
      ),
      pool.query(
        `SELECT id, name_ar, bio_ar, license_reference
         FROM travora.guide_profiles WHERE destination_id = $1 AND status = 'active'`,
        [destination.id]
      ),
      pool.query(
        `SELECT id, name_ar, description_ar, service_type, seats, price_minor
         FROM travora.transport_services WHERE destination_id = $1 AND status = 'active'`,
        [destination.id]
      ),
      pool.query(
        `SELECT id, name_ar, description_ar, category, duration_minutes, meeting_point_ar
         FROM travora.activities WHERE destination_id = $1 AND status = 'active'`,
        [destination.id]
      ),
    ]);

    return {
      destination: {
        ...destination,
        rating: Number(destination.rating || 4.8),
      },
      hotels: hotelsRes.rows.map((h) => ({
        ...h,
        nightlyPriceEgp: Math.round((Number(h.price_minor) || 720000) / 100),
      })),
      restaurants: restaurantsRes.rows,
      guides: guidesRes.rows,
      transportServices: transportRes.rows.map((t) => ({
        ...t,
        priceEgp: Math.round((Number(t.price_minor) || 250000) / 100),
      })),
      activities: activitiesRes.rows,
    };
  }

  async function getMyTrips({ visitorId, userId } = {}) {
    await ensureTravelerSchema();
    const visitorKey = resolveVisitorKey(visitorId, userId);

    // Fetch real bookings for authenticated user, or demo traveler if guest
    let bookingsQuery;
    let bookingsParams;
    if (userId) {
      bookingsQuery = `
        SELECT b.id, b.reference, b.kind, b.status, b.currency, b.total_minor,
               b.service_title_snapshot, b.contact_name, b.contact_email, b.created_at,
               hbd.check_in, hbd.check_out, hbd.room_name_snapshot, hbd.meal_plan_snapshot
        FROM travora.bookings b
        LEFT JOIN travora.hotel_booking_details hbd ON hbd.booking_id = b.id
        WHERE b.user_id = $1
        ORDER BY b.created_at DESC
        LIMIT 25`;
      bookingsParams = [userId];
    } else {
      bookingsQuery = `
        SELECT b.id, b.reference, b.kind, b.status, b.currency, b.total_minor,
               b.service_title_snapshot, b.contact_name, b.contact_email, b.created_at,
               hbd.check_in, hbd.check_out, hbd.room_name_snapshot, hbd.meal_plan_snapshot
        FROM travora.bookings b
        LEFT JOIN travora.hotel_booking_details hbd ON hbd.booking_id = b.id
        ORDER BY b.created_at DESC
        LIMIT 15`;
      bookingsParams = [];
    }

    const [bookingsRes, serviceBookingsRes, plansRes, savedReelsRes, favoritesRes, supportTicketsRes] = await Promise.all([
      pool.query(bookingsQuery, bookingsParams),
      pool.query(
        `SELECT * FROM travora.traveler_service_bookings
         WHERE visitor_key = $1 OR ($2::uuid IS NOT NULL AND user_id = $2::uuid)
         ORDER BY created_at DESC
         LIMIT 40`,
        [visitorKey, userId || null]
      ).catch(() => ({ rows: [] })),
      pool.query(
        `SELECT * FROM travora.saved_trip_plans
         WHERE visitor_key = $1 OR ($2::uuid IS NOT NULL AND user_id = $2::uuid)
         ORDER BY created_at DESC
         LIMIT 20`,
        [visitorKey, userId || null]
      ),
      pool.query(
        `SELECT DISTINCT ON (r.id) r.id, r.title_ar, r.place_name_ar, r.city_name_ar,
                r.category_ar, r.short_info_ar, r.media_key, r.thumbnail_url, r.rating, r.estimated_budget_egp,
                ri.created_at AS saved_at
         FROM travora.reel_interactions ri
         JOIN travora.travel_reels r ON r.id = ri.reel_id
         WHERE (ri.visitor_key = $1 OR ($2::uuid IS NOT NULL AND ri.user_id = $2::uuid))
           AND ri.action = 'save'
         ORDER BY r.id, ri.created_at DESC`,
        [visitorKey, userId || null]
      ).catch(() => ({ rows: [] })),
      pool.query(
        `SELECT * FROM travora.traveler_favorites
         WHERE visitor_key = $1 OR ($2::uuid IS NOT NULL AND user_id = $2::uuid)
         ORDER BY created_at DESC
         LIMIT 50`,
        [visitorKey, userId || null]
      ).catch(() => ({ rows: [] })),
      pool.query(
        `SELECT * FROM travora.traveler_support_tickets
         WHERE visitor_key = $1 OR ($2::uuid IS NOT NULL AND user_id = $2::uuid)
         ORDER BY created_at DESC
         LIMIT 30`,
        [visitorKey, userId || null]
      ).catch(() => ({ rows: [] })),
    ]);

    const legacyBookings = bookingsRes.rows.map((b) => ({
      id: b.id,
      reference: b.reference,
      serviceType: b.kind || 'hotel',
      providerId: null,
      title: b.service_title_snapshot || 'حجز فندقي',
      roomName: b.room_name_snapshot || '',
      guestName: b.contact_name || '',
      checkIn: b.check_in ? String(b.check_in).slice(0, 10) : String(b.created_at || '').slice(0, 10),
      bookingTime: '',
      guestsCount: 2,
      totalEgp: Math.round((Number(b.total_minor) || 0) / 100),
      paymentMethod: 'card',
      paymentStatus: 'paid',
      status: b.status,
      hasReviewed: false,
      createdAt: b.created_at,
    }));

    const unifiedServiceBookings = serviceBookingsRes.rows.map((sb) => ({
      id: sb.id,
      reference: sb.reference,
      serviceType: sb.service_type,
      providerId: sb.provider_id,
      title: sb.service_name_ar,
      roomName: sb.notes || '',
      guestName: sb.guest_name,
      guestPhone: sb.guest_phone,
      checkIn: sb.booking_date || String(sb.created_at || '').slice(0, 10),
      bookingTime: sb.booking_time || '',
      guestsCount: sb.guests_count || 2,
      totalEgp: Number(sb.amount_egp) || 0,
      paymentMethod: sb.payment_method || 'pay_on_arrival',
      paymentStatus: sb.payment_status || 'paid',
      status: sb.status,
      hasReviewed: Boolean(sb.has_reviewed),
      createdAt: sb.created_at,
    }));

    const bookings = [...unifiedServiceBookings, ...legacyBookings].sort(
      (a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0)
    );

    const activeBookingsCount = bookings.filter((b) => b.status !== 'cancelled').length;
    const totalBookingsEgp = bookings
      .filter((b) => b.status !== 'cancelled')
      .reduce((sum, b) => sum + (Number(b.totalEgp) || 0), 0);

    return {
      bookings,
      savedPlans: plansRes.rows,
      savedReels: savedReelsRes.rows,
      favorites: favoritesRes.rows,
      supportTickets: supportTicketsRes.rows,
      stats: {
        bookingsCount: bookings.length,
        activeBookingsCount,
        savedPlansCount: plansRes.rows.length,
        savedReelsCount: savedReelsRes.rows.length,
        favoritesCount: favoritesRes.rows.length + savedReelsRes.rows.length,
        supportTicketsCount: supportTicketsRes.rows.length,
        totalBookingsEgp,
        totalSpentEgp: totalBookingsEgp,
      },
    };
  }

  async function saveTripPlan(payload = {}, user = null) {
    await ensureTravelerSchema();
    const {
      visitorId,
      titleAr,
      cityNameAr = 'القاهرة',
      days = 3,
      totalEstimatedEgp = 0,
      sourceType = 'reel_tfidf',
      planJson = {},
    } = payload;

    if (!titleAr || !String(titleAr).trim()) {
      throw new ApiError(400, 'VALIDATION_ERROR', 'يرجى إدخال عنوان خطة الرحلة.');
    }

    const visitorKey = resolveVisitorKey(visitorId, user?.id);
    const res = await pool.query(
      `INSERT INTO travora.saved_trip_plans
         (visitor_key, user_id, title_ar, city_name_ar, days, total_estimated_egp, source_type, plan_json)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8::jsonb)
       RETURNING *`,
      [
        visitorKey,
        user?.id || null,
        String(titleAr).trim(),
        String(cityNameAr).trim(),
        Math.min(14, Math.max(1, Number(days) || 3)),
        Math.max(0, Number(totalEstimatedEgp) || 0),
        String(sourceType).trim(),
        JSON.stringify(planJson),
      ]
    );

    return res.rows[0];
  }

  async function deleteTripPlan(planId) {
    await ensureTravelerSchema();
    const res = await pool.query(
      `DELETE FROM travora.saved_trip_plans WHERE id = $1 RETURNING id`,
      [planId]
    );
    if (!res.rows[0]) {
      throw new ApiError(404, 'PLAN_NOT_FOUND', 'خطة الرحلة غير موجودة.');
    }
    return { deleted: true, id: planId };
  }

  async function bookService(payload = {}, user = null) {
    await ensureTravelerSchema();
    const {
      visitorId,
      providerId,
      serviceType = 'restaurant',
      serviceNameAr,
      guestName,
      guestPhone = '',
      bookingDate = new Date().toISOString().slice(0, 10),
      bookingTime = '',
      guestsCount = 2,
      amountEgp = 0,
      paymentMethod = 'pay_on_arrival',
      notes = '',
      roomCategory = 'deluxe',
      vehicleCategory = 'van',
      nights = 2,
    } = payload;

    if (!serviceNameAr || !guestName || !String(guestName).trim()) {
      throw new ApiError(400, 'VALIDATION_ERROR', 'يرجى إدخال الاسم الكامل وبيانات الحجز.');
    }

    const prefix =
      serviceType === 'hotel'
        ? 'HTL'
        : serviceType === 'guide'
          ? 'GDE'
          : serviceType === 'transport'
            ? 'TRN'
            : 'RES';
    const reference = `${prefix}-${Math.floor(10000 + Math.random() * 90000)}`;
    const visitorKey = resolveVisitorKey(visitorId, user?.id);
    const safePayMethod = ['card', 'fawry', 'wallet', 'pay_on_arrival'].includes(paymentMethod)
      ? paymentMethod
      : 'pay_on_arrival';
    const paymentStatus = safePayMethod === 'pay_on_arrival' ? 'pending_arrival' : 'paid';
    const bookingStatus = safePayMethod === 'pay_on_arrival' ? 'confirmed' : 'confirmed';

    const insertRes = await pool.query(
      `INSERT INTO travora.traveler_service_bookings
         (reference, visitor_key, user_id, provider_id, service_type, service_name_ar,
          guest_name, guest_phone, booking_date, booking_time, guests_count, amount_egp,
          payment_method, payment_status, status, notes)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16)
       RETURNING *`,
      [
        reference,
        visitorKey,
        user?.id || null,
        providerId || null,
        serviceType,
        String(serviceNameAr).trim(),
        String(guestName).trim(),
        String(guestPhone || '').trim(),
        String(bookingDate),
        String(bookingTime || '').trim(),
        Math.max(1, Number(guestsCount) || 2),
        Math.max(0, Number(amountEgp) || 0),
        safePayMethod,
        paymentStatus,
        bookingStatus,
        String(notes || '').trim(),
      ]
    );
    const created = insertRes.rows[0];

    // Mirror booking into the partner's live dashboard JSON so partner sees it immediately!
    if (providerId) {
      const appRes = await pool.query(
        `SELECT id, details_json FROM travora.provider_applications WHERE provider_id = $1 ORDER BY submitted_at DESC LIMIT 1`,
        [providerId]
      );
      const appRow = appRes.rows[0];
      if (appRow) {
        const d = appRow.details_json || {};
        if (serviceType === 'restaurant') {
          const list = Array.isArray(d.reservations) ? d.reservations : [];
          d.reservations = [
            {
              id: created.id,
              reference,
              guestName: created.guest_name,
              guestPhone: created.guest_phone,
              guestsCount: created.guests_count,
              reservationDate: created.booking_date,
              reservationTime: created.booking_time || '20:30 مساءً',
              zone: 'الصالة الرئيسية',
              packageTitle: created.service_name_ar,
              amountEgp: created.amount_egp,
              status: bookingStatus,
              createdAt: created.created_at,
            },
            ...list,
          ];
        } else if (serviceType === 'guide') {
          const list = Array.isArray(d.guideBookings) ? d.guideBookings : [];
          d.guideBookings = [
            {
              id: created.id,
              reference,
              travelerName: created.guest_name,
              travelerPhone: created.guest_phone,
              tourTitle: created.service_name_ar,
              tourDate: created.booking_date,
              tourTime: created.booking_time || '09:00 صباحاً',
              guestsCount: created.guests_count,
              amountEgp: created.amount_egp,
              status: bookingStatus,
              createdAt: created.created_at,
            },
            ...list,
          ];
        } else if (serviceType === 'transport') {
          const list = Array.isArray(d.transportBookings) ? d.transportBookings : [];
          d.transportBookings = [
            {
              id: created.id,
              reference,
              customerName: created.guest_name,
              customerPhone: created.guest_phone,
              vehicleName: created.service_name_ar,
              vehicleCategory,
              routeLabel: created.notes || 'توصيل خاص',
              tripDate: created.booking_date,
              passengers: created.guests_count,
              amountEgp: created.amount_egp,
              status: bookingStatus,
              createdAt: created.created_at,
            },
            ...list,
          ];
        } else if (serviceType === 'hotel') {
          const list = Array.isArray(d.hotelBookings) ? d.hotelBookings : [];
          d.hotelBookings = [
            {
              id: created.id,
              reference,
              guestName: created.guest_name,
              guestPhone: created.guest_phone,
              roomName: created.notes || 'غرفة ديلوكس ملكية',
              roomCategory,
              checkIn: created.booking_date,
              nights: Math.max(1, Number(nights) || 2),
              guestsCount: created.guests_count,
              amountEgp: created.amount_egp,
              status: bookingStatus,
              createdAt: created.created_at,
            },
            ...list,
          ];
        }
        await pool.query(
          `UPDATE travora.provider_applications SET details_json = $2::jsonb WHERE id = $1`,
          [appRow.id, JSON.stringify(d)]
        );
      }
    }

    return {
      booking: {
        id: created.id,
        reference: created.reference,
        serviceType: created.service_type,
        title: created.service_name_ar,
        guestName: created.guest_name,
        checkIn: created.booking_date,
        bookingTime: created.booking_time,
        guestsCount: created.guests_count,
        totalEgp: created.amount_egp,
        paymentMethod: created.payment_method,
        paymentStatus: created.payment_status,
        status: created.status,
      },
    };
  }

  async function submitReview(payload = {}, user = null) {
    await ensureTravelerSchema();
    const { bookingId, providerId, rating = 5, comment, guestName } = payload;
    if (!comment || !String(comment).trim()) {
      throw new ApiError(400, 'VALIDATION_ERROR', 'يرجى كتابة تعليق التقييم.');
    }

    let targetProviderId = providerId;
    if (!targetProviderId && bookingId) {
      const bRes = await pool.query(
        `SELECT provider_id FROM travora.traveler_service_bookings WHERE id = $1 LIMIT 1`,
        [bookingId]
      );
      targetProviderId = bRes.rows[0]?.provider_id;
    }
    if (!targetProviderId) {
      throw new ApiError(404, 'PROVIDER_NOT_FOUND', 'تعذر تحديد مقدم الخدمة لإضافة التقييم.');
    }

    const appRes = await pool.query(
      `SELECT id, details_json FROM travora.provider_applications WHERE provider_id = $1 ORDER BY submitted_at DESC LIMIT 1`,
      [targetProviderId]
    );
    const appRow = appRes.rows[0];
    if (!appRow) throw new ApiError(404, 'PROVIDER_NOT_FOUND', 'ملف الشريك غير موجود.');

    const d = appRow.details_json || {};
    const existing = Array.isArray(d.reviews) ? d.reviews : [];
    const review = {
      id: `rev-${Date.now()}`,
      guestName: String(guestName || user?.fullName || user?.name || 'مسافر ترافورا').trim(),
      rating: Math.min(5, Math.max(1, Number(rating) || 5)),
      comment: String(comment).trim(),
      createdAt: new Date().toISOString(),
    };
    d.reviews = [review, ...existing];

    await pool.query(
      `UPDATE travora.provider_applications SET details_json = $2::jsonb WHERE id = $1`,
      [appRow.id, JSON.stringify(d)]
    );

    if (bookingId) {
      await pool.query(
        `UPDATE travora.traveler_service_bookings SET has_reviewed = true WHERE id = $1`,
        [bookingId]
      ).catch(() => {});
    }

    return review;
  }

  async function updateTravelerProfile(payload = {}, user = null) {
    if (!user?.id) {
      throw new ApiError(401, 'AUTH_REQUIRED', 'يرجى تسجيل الدخول لتعديل بيانات حسابك.');
    }
    await pool.query(`ALTER TABLE travora.users ADD COLUMN IF NOT EXISTS avatar_url TEXT`).catch(() => {});

    const { fullName, phone, avatarUrl } = payload;
    if (!fullName || !String(fullName).trim()) {
      throw new ApiError(400, 'VALIDATION_ERROR', 'يرجى إدخال الاسم الكامل.');
    }

    let cleanPhone = null;
    if (phone !== undefined && String(phone).trim() !== '') {
      cleanPhone = String(phone).replace(/[\s()-]/g, '');
      if (!/^\+[1-9][0-9]{7,14}$/.test(cleanPhone)) {
        throw new ApiError(400, 'INVALID_PHONE', 'يرجى إدخال رقم هاتف صحيح بالصيغة الدولية مثل +2010...');
      }
    }

    let updateAvatar = false;
    let cleanAvatar = null;
    if (avatarUrl !== undefined) {
      updateAvatar = true;
      if (avatarUrl === null || avatarUrl === '') {
        cleanAvatar = null;
      } else if (typeof avatarUrl === 'string' && avatarUrl.startsWith('data:image/') && avatarUrl.length <= 450000) {
        cleanAvatar = avatarUrl;
      } else {
        throw new ApiError(400, 'INVALID_AVATAR', 'صورة الحساب غير صالحة أو حجمها كبير جداً.');
      }
    }

    const res = await pool.query(
      `UPDATE travora.users
       SET display_name = $2,
           phone_e164 = CASE WHEN $3::boolean THEN $4 ELSE phone_e164 END,
           avatar_url = CASE WHEN $5::boolean THEN $6 ELSE avatar_url END,
           updated_at = now()
       WHERE id = $1
       RETURNING id, email, display_name, phone_e164, avatar_url, role`,
      [user.id, String(fullName).trim(), phone !== undefined, cleanPhone, updateAvatar, cleanAvatar]
    );
    const row = res.rows[0];
    return {
      id: row.id,
      email: row.email,
      name: row.display_name,
      fullName: row.display_name,
      phone: row.phone_e164,
      phoneNumber: row.phone_e164,
      avatarUrl: row.avatar_url || null,
      role: row.role,
    };
  }

  async function cancelBooking(bookingId) {
    await ensureTravelerSchema();
    const sbRes = await pool.query(
      `UPDATE travora.traveler_service_bookings
       SET status = 'cancelled'
       WHERE id = $1 AND status <> 'cancelled'
       RETURNING id, reference, status`,
      [bookingId]
    ).catch(() => ({ rows: [] }));
    if (sbRes.rows[0]) return sbRes.rows[0];

    const res = await pool.query(
      `UPDATE travora.bookings
       SET status = 'cancelled', updated_at = now()
       WHERE id = $1 AND status IN ('pending_payment', 'confirmed')
       RETURNING id, reference, status`,
      [bookingId]
    );
    if (!res.rows[0]) {
      throw new ApiError(400, 'CANNOT_CANCEL', 'لا يمكن إلغاء هذا الحجز أو أنه ملغى بالفعل.');
    }
    return res.rows[0];
  }

  async function listSupportTickets({ visitorId, userId } = {}) {
    await ensureTravelerSchema();
    const visitorKey = resolveVisitorKey(visitorId, userId);
    const res = await pool.query(
      `SELECT * FROM travora.traveler_support_tickets
       WHERE visitor_key = $1 OR ($2::uuid IS NOT NULL AND user_id = $2::uuid)
       ORDER BY created_at DESC LIMIT 30`,
      [visitorKey, userId || null]
    );
    return res.rows;
  }

  async function createSupportTicket(payload = {}, user = null) {
    await ensureTravelerSchema();
    const subject = String(payload.subject || '').trim();
    const message = String(payload.message || '').trim();
    if (!subject || !message) {
      throw new ApiError(400, 'VALIDATION_ERROR', 'يرجى إدخال موضوع التذكرة وتفاصيل الاستفسار.');
    }
    const visitorKey = resolveVisitorKey(payload.visitorId, user?.id);
    const ticketNumber = `SUP-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
    const res = await pool.query(
      `INSERT INTO travora.traveler_support_tickets
        (ticket_number, visitor_key, user_id, traveler_name, traveler_email, subject, message)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING *`,
      [
        ticketNumber,
        visitorKey,
        user?.id || null,
        user?.fullName || user?.name || 'مسافر Travora',
        user?.email || '',
        subject,
        message,
      ]
    );
    return res.rows[0];
  }

  async function listFavorites({ visitorId, userId } = {}) {
    await ensureTravelerSchema();
    const visitorKey = resolveVisitorKey(visitorId, userId);
    const res = await pool.query(
      `SELECT * FROM travora.traveler_favorites
       WHERE visitor_key = $1 OR ($2::uuid IS NOT NULL AND user_id = $2::uuid)
       ORDER BY created_at DESC LIMIT 60`,
      [visitorKey, userId || null]
    );
    return res.rows;
  }

  async function toggleFavorite(payload = {}, user = null) {
    await ensureTravelerSchema();
    const itemType = String(payload.itemType || 'hotel').trim();
    const itemId = String(payload.itemId || '').trim();
    const titleAr = String(payload.titleAr || '').trim();
    if (!itemId || !titleAr) {
      throw new ApiError(400, 'VALIDATION_ERROR', 'بيانات العنصر المفضل غير مكتملة.');
    }
    const visitorKey = resolveVisitorKey(payload.visitorId, user?.id);
    const existing = await pool.query(
      `SELECT id FROM travora.traveler_favorites
       WHERE (visitor_key = $1 OR ($2::uuid IS NOT NULL AND user_id = $2::uuid))
         AND item_type = $3 AND item_id = $4
       LIMIT 1`,
      [visitorKey, user?.id || null, itemType, itemId]
    );
    if (existing.rows[0]) {
      await pool.query(`DELETE FROM travora.traveler_favorites WHERE id = $1`, [existing.rows[0].id]);
      return { saved: false, id: existing.rows[0].id };
    }
    const inserted = await pool.query(
      `INSERT INTO travora.traveler_favorites
        (visitor_key, user_id, item_type, item_id, title_ar, city_ar, subtitle_ar, price_egp, route_path)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
       RETURNING *`,
      [
        visitorKey,
        user?.id || null,
        itemType,
        itemId,
        titleAr,
        String(payload.cityAr || 'مصر').trim(),
        String(payload.subtitleAr || '').trim(),
        Math.max(0, Number(payload.priceEgp) || 0),
        String(payload.routePath || '/hotels').trim(),
      ]
    );
    return { saved: true, favorite: inserted.rows[0] };
  }

  async function removeFavorite(favId) {
    await ensureTravelerSchema();
    await pool.query(`DELETE FROM travora.traveler_favorites WHERE id = $1`, [favId]);
    return { removed: true };
  }

  return {
    listHotelsCatalog,
    bookHotel,
    bookService,
    submitReview,
    updateTravelerProfile,
    listDestinationsCatalog,
    getDestinationDetails,
    getMyTrips,
    saveTripPlan,
    deleteTripPlan,
    cancelBooking,
    listSupportTickets,
    createSupportTicket,
    listFavorites,
    toggleFavorite,
    removeFavorite,
  };
}

module.exports = createTravelerService;
