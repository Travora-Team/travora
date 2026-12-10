const crypto = require('crypto');
const ApiError = require('../../shared/utils/ApiError');
const { slugify } = require('../../shared/utils/slugify');
const createAdminSeedService = require('../../modules/admin/services/adminSeed.service');

function createHotelProviderService(pool) {
  const adminSeedService = createAdminSeedService(pool);
  let reelsMetaReady = false;

  async function ensureReelsProviderColumns() {
    if (reelsMetaReady) return;
    await pool.query(`
      CREATE TABLE IF NOT EXISTS travora.travel_reels (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        slug TEXT UNIQUE NOT NULL,
        author_name TEXT NOT NULL,
        author_handle TEXT NOT NULL DEFAULT '@travora_hotel',
        author_badge TEXT NOT NULL DEFAULT 'فندق شريك معتمد',
        title_ar TEXT NOT NULL,
        place_name_ar TEXT NOT NULL,
        city_slug TEXT NOT NULL DEFAULT 'cairo',
        city_name_ar TEXT NOT NULL DEFAULT 'القاهرة',
        category_ar TEXT NOT NULL DEFAULT 'فنادق ومنتجعات',
        short_info_ar TEXT NOT NULL,
        caption_ar TEXT NOT NULL DEFAULT '',
        tags_ar TEXT NOT NULL DEFAULT '',
        vibe_keywords TEXT NOT NULL DEFAULT '',
        media_key TEXT NOT NULL DEFAULT 'cairo',
        duration_seconds INT NOT NULL DEFAULT 18,
        rating NUMERIC(3,1) NOT NULL DEFAULT 4.9,
        estimated_budget_egp INT NOT NULL DEFAULT 4500,
        best_time_ar TEXT NOT NULL DEFAULT 'طوال العام',
        views_count INT NOT NULL DEFAULT 0,
        likes_count INT NOT NULL DEFAULT 0,
        saves_count INT NOT NULL DEFAULT 0,
        created_at TIMESTAMPTZ NOT NULL DEFAULT now()
      )
    `);
    await pool.query(`
      ALTER TABLE travora.travel_reels
      ADD COLUMN IF NOT EXISTS provider_id UUID NULL,
      ADD COLUMN IF NOT EXISTS video_url TEXT NULL,
      ADD COLUMN IF NOT EXISTS status TEXT NOT NULL DEFAULT 'published',
      ADD COLUMN IF NOT EXISTS asset_id UUID NULL,
      ADD COLUMN IF NOT EXISTS hls_url TEXT NULL,
      ADD COLUMN IF NOT EXISTS thumbnail_url TEXT NULL,
      ADD COLUMN IF NOT EXISTS processing_status TEXT NOT NULL DEFAULT 'ready',
      ADD COLUMN IF NOT EXISTS qualities_json JSONB NOT NULL DEFAULT '[]'::jsonb
    `);
    reelsMetaReady = true;
  }

  async function resolveProviderAndApplication({ providerId, userId } = {}) {
    let providerRow = null;
    if (providerId) {
      const r = await pool.query(`SELECT * FROM travora.providers WHERE id = $1 LIMIT 1`, [providerId]);
      providerRow = r.rows[0];
    }
    if (!providerRow && userId) {
      const r = await pool.query(
        `SELECT * FROM travora.providers WHERE owner_user_id = $1 ORDER BY created_at DESC LIMIT 1`,
        [userId]
      );
      providerRow = r.rows[0];
    }
    if (!providerRow) {
      const r = await pool.query(
        `SELECT p.* FROM travora.providers p
         LEFT JOIN travora.provider_category_assignments pca ON pca.provider_id = p.id
         WHERE pca.category_code = 'hotel'
         ORDER BY p.status = 'active' DESC, p.created_at DESC LIMIT 1`
      );
      providerRow = r.rows[0];
    }
    if (!providerRow) return { providerRow: null, appRow: null, details: {} };

    const appRes = await pool.query(
      `SELECT * FROM travora.provider_applications WHERE provider_id = $1 ORDER BY submitted_at DESC LIMIT 1`,
      [providerRow.id]
    );
    const appRow = appRes.rows[0] || null;
    return { providerRow, appRow, details: appRow?.details_json || {} };
  }

  async function saveApplicationDetails(providerRow, appRow, updatedDetails) {
    if (appRow) {
      await pool.query(
        `UPDATE travora.provider_applications SET details_json = $2::jsonb WHERE id = $1`,
        [appRow.id, JSON.stringify(updatedDetails)]
      );
      return;
    }
    if (providerRow) {
      await pool.query(
        `INSERT INTO travora.provider_applications (provider_id, status, details_json)
         VALUES ($1, 'approved', $2::jsonb)`,
        [providerRow.id, JSON.stringify(updatedDetails)]
      );
    }
  }

  async function listHotels({ destinationSlug, status = 'active' } = {}) {
    await adminSeedService.ensureSeedData();
    const params = [];
    const conditions = [];

    if (status && status !== 'all') {
      params.push(status);
      conditions.push(`h.status = $${params.length}`);
    }
    if (destinationSlug) {
      params.push(destinationSlug);
      conditions.push(`d.slug = $${params.length}`);
    }

    const whereClause = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const res = await pool.query(
      `SELECT h.*, d.name_ar AS destination_name, d.slug AS destination_slug, p.name_ar AS provider_name
       FROM travora.hotels h
       JOIN travora.destinations d ON d.id = h.destination_id
       LEFT JOIN travora.providers p ON p.id = h.provider_id
       ${whereClause}
       ORDER BY h.created_at DESC`,
      params
    );
    return res.rows;
  }

  async function getHotelDashboard({ providerId, userId } = {}) {
    await adminSeedService.ensureSeedData();
    await ensureReelsProviderColumns();

    const { providerRow, appRow, details } = await resolveProviderAndApplication({ providerId, userId });

    const hotelsRes = providerRow
      ? await pool.query(
          `SELECT h.*, d.name_ar AS destination_name, d.slug AS destination_slug
           FROM travora.hotels h
           JOIN travora.destinations d ON d.id = h.destination_id
           WHERE h.provider_id = $1
           ORDER BY h.created_at DESC`,
          [providerRow.id]
        )
      : { rows: [] };
    const hotels = hotelsRes.rows;

    const hotelIds = hotels.map((h) => h.id);
    let dbRooms = [];
    if (hotelIds.length > 0) {
      const rtRes = await pool.query(
        `SELECT rt.*, h.name_ar AS hotel_name_ar,
                COALESCE((SELECT ri.price_minor FROM travora.room_inventory ri WHERE ri.room_type_id = rt.id ORDER BY ri.inventory_date ASC LIMIT 1), 650000) AS nightly_price_minor,
                COALESCE((SELECT ri.total_units FROM travora.room_inventory ri WHERE ri.room_type_id = rt.id ORDER BY ri.inventory_date ASC LIMIT 1), 6) AS total_units
         FROM travora.room_types rt
         JOIN travora.hotels h ON h.id = rt.hotel_id
         WHERE rt.hotel_id = ANY($1::uuid[])
         ORDER BY rt.created_at DESC`,
        [hotelIds]
      );
      dbRooms = rtRes.rows.map((r) => ({
        id: r.id,
        nameAr: r.name_ar,
        roomCategory: r.area_sqm >= 65 ? 'suite' : r.area_sqm >= 40 ? 'deluxe' : 'standard',
        bedDescriptionAr: r.bed_description_ar,
        areaSqm: r.area_sqm,
        maxOccupancy: r.max_occupancy,
        nightlyPriceEgp: Math.round((Number(r.nightly_price_minor) || 0) / 100),
        totalUnits: Number(r.total_units) || 5,
        mealPlan: 'إفطار بوفيه مفتوح',
        status: r.status === 'active' ? 'active' : 'paused',
      }));
    }

    let dbBookings = [];
    if (hotelIds.length > 0) {
      const bRes = await pool.query(
        `SELECT b.id, b.reference, b.status, b.currency, b.total_minor, b.contact_name, b.contact_phone, b.created_at,
                hbd.check_in, hbd.check_out, hbd.room_count, hbd.adult_count, hbd.room_name_snapshot, hbd.meal_plan_snapshot
         FROM travora.hotel_booking_details hbd
         JOIN travora.bookings b ON b.id = hbd.booking_id
         WHERE hbd.hotel_id = ANY($1::uuid[])
         ORDER BY b.created_at DESC`,
        [hotelIds]
      );
      dbBookings = bRes.rows.map((b) => {
        const nights =
          b.check_in && b.check_out
            ? Math.max(1, Math.round((new Date(b.check_out) - new Date(b.check_in)) / 86400000))
            : 2;
        const nameLower = String(b.room_name_snapshot || '').toLowerCase();
        const roomCategory = nameLower.includes('جناح') || nameLower.includes('suite')
          ? 'suite'
          : nameLower.includes('ديلوكس') || nameLower.includes('deluxe')
            ? 'deluxe'
            : 'standard';
        return {
          id: b.id,
          reference: b.reference,
          guestName: b.contact_name || 'نزيل ترافورا',
          guestPhone: b.contact_phone || '',
          roomName: b.room_name_snapshot || 'غرفة ديلوكس',
          roomCategory,
          checkIn: b.check_in ? String(b.check_in).slice(0, 10) : String(b.created_at || '').slice(0, 10),
          nights,
          guestsCount: b.adult_count || 2,
          amountEgp: Math.round((Number(b.total_minor) || 0) / 100),
          status: b.status || 'confirmed',
        };
      });
    }

    const reelsRes = providerRow
      ? await pool.query(
          `SELECT * FROM travora.travel_reels WHERE provider_id = $1 ORDER BY created_at DESC`,
          [providerRow.id]
        )
      : { rows: [] };
    const reels = reelsRes.rows;

    const manualRooms = Array.isArray(details.rooms) ? details.rooms : [];
    const rooms = [...manualRooms, ...dbRooms];
    const manualBookings = Array.isArray(details.hotelBookings) ? details.hotelBookings : [];
    const bookings = [...manualBookings, ...dbBookings];
    const amenities = Array.isArray(details.amenities) ? details.amenities : [];
    const reviews = Array.isArray(details.reviews) ? details.reviews : [];
    const offers = Array.isArray(details.offers) ? details.offers : [];
    const supportTickets = Array.isArray(details.supportTickets) ? details.supportTickets : [];

    const settings = {
      operationalStatus: details.settings?.operationalStatus || 'open',
      instantBooking: details.settings?.instantBooking ?? true,
      autoConfirm: details.settings?.autoConfirm ?? false,
      checkInTime: details.settings?.checkInTime || '14:00',
      checkOutTime: details.settings?.checkOutTime || '12:00',
      cancellationHours: Number(details.settings?.cancellationHours ?? hotels[0]?.cancellation_hours ?? 24),
      notifyEmail: details.settings?.notifyEmail ?? true,
      notifyNewBooking: details.settings?.notifyNewBooking ?? true,
    };

    const nonCancelled = bookings.filter((b) => b.status !== 'cancelled');
    const totalRevenueEgp = nonCancelled.reduce((s, b) => s + (Number(b.amountEgp) || 0), 0);
    const totalUnits = rooms.reduce((s, r) => s + (Number(r.totalUnits) || 0), 0);
    const uniqueGuests = new Set(nonCancelled.map((b) => b.guestName)).size;
    const avgRating =
      reviews.length > 0
        ? Number((reviews.reduce((s, rv) => s + (Number(rv.rating) || 5), 0) / reviews.length).toFixed(1))
        : 0;

    const roomCategoryCounts = { deluxe: 0, suite: 0, standard: 0 };
    nonCancelled.forEach((b) => {
      const cat = b.roomCategory || 'deluxe';
      if (roomCategoryCounts[cat] !== undefined) roomCategoryCounts[cat] += 1;
      else roomCategoryCounts.deluxe += 1;
    });

    return {
      provider: providerRow,
      application: appRow,
      hotels,
      rooms,
      bookings,
      amenities,
      reels,
      reviews,
      offers,
      supportTickets,
      settings,
      profile: {
        nameAr: providerRow?.name_ar || '',
        nameEn: providerRow?.name_en || '',
        starRating: hotels[0]?.star_rating || Number(details.starRating) || 5,
        addressAr: hotels[0]?.address_ar || details.addressAr || hotels[0]?.destination_name || 'القاهرة',
        phone: details.phone || '',
        checkInTime: settings.checkInTime,
        checkOutTime: settings.checkOutTime,
        descriptionAr: hotels[0]?.description_ar || details.descriptionAr || '',
      },
      stats: {
        hotelsCount: hotels.length,
        roomTypesCount: rooms.length,
        totalUnits,
        bookingsCount: bookings.length,
        activeGuestsCount: uniqueGuests,
        totalRevenueEgp,
        avgRating,
        starRating: hotels[0]?.star_rating || Number(details.starRating) || 5,
        roomCategoryCounts,
        activeOffersCount: offers.filter((o) => o.active).length,
        openSupportCount: supportTickets.filter((t) => t.status === 'open').length,
        reelsCount: reels.length,
      },
    };
  }

  async function createRoomTypeForHotel(payload = {}) {
    await adminSeedService.ensureSeedData();
    const {
      providerId,
      userId,
      nameAr,
      roomCategory = 'deluxe',
      bedDescriptionAr = 'سرير كينج ملكي فاخر',
      areaSqm = 48,
      maxOccupancy = 3,
      nightlyPriceEgp = 5500,
      totalUnits = 6,
      mealPlan = 'إفطار بوفيه مفتوح',
    } = payload;

    if (!nameAr || !String(nameAr).trim()) {
      throw new ApiError(400, 'VALIDATION_ERROR', 'يرجى إدخال اسم الغرفة أو الجناح.');
    }

    const { providerRow, appRow, details } = await resolveProviderAndApplication({ providerId, userId });
    if (!providerRow) throw new ApiError(404, 'PROVIDER_NOT_FOUND', 'حساب الفندق غير موجود.');

    const existing = Array.isArray(details.rooms) ? details.rooms : [];
    const room = {
      id: `rm-${Date.now()}`,
      nameAr: String(nameAr).trim(),
      roomCategory: ['deluxe', 'suite', 'standard'].includes(roomCategory) ? roomCategory : 'deluxe',
      bedDescriptionAr: String(bedDescriptionAr).trim(),
      areaSqm: Math.max(15, Number(areaSqm) || 45),
      maxOccupancy: Math.max(1, Number(maxOccupancy) || 2),
      nightlyPriceEgp: Math.max(200, Number(nightlyPriceEgp) || 4500),
      totalUnits: Math.max(1, Number(totalUnits) || 5),
      mealPlan: String(mealPlan).trim(),
      status: 'active',
      createdAt: new Date().toISOString(),
    };

    await saveApplicationDetails(providerRow, appRow, { ...details, rooms: [room, ...existing] });
    return room;
  }

  async function updateRoom(roomId, payload = {}) {
    const { providerId, userId, ...updates } = payload;
    const { providerRow, appRow, details } = await resolveProviderAndApplication({ providerId, userId });
    if (!providerRow) throw new ApiError(404, 'PROVIDER_NOT_FOUND', 'حساب الفندق غير موجود.');

    const existing = Array.isArray(details.rooms) ? details.rooms : [];
    let updated = null;
    const next = existing.map((r) => {
      if (r.id !== roomId) return r;
      updated = {
        ...r,
        ...(updates.nameAr !== undefined ? { nameAr: String(updates.nameAr).trim() } : {}),
        ...(updates.roomCategory !== undefined ? { roomCategory: updates.roomCategory } : {}),
        ...(updates.bedDescriptionAr !== undefined ? { bedDescriptionAr: String(updates.bedDescriptionAr).trim() } : {}),
        ...(updates.areaSqm !== undefined ? { areaSqm: Math.max(15, Number(updates.areaSqm) || r.areaSqm) } : {}),
        ...(updates.maxOccupancy !== undefined ? { maxOccupancy: Math.max(1, Number(updates.maxOccupancy) || r.maxOccupancy) } : {}),
        ...(updates.nightlyPriceEgp !== undefined ? { nightlyPriceEgp: Math.max(100, Number(updates.nightlyPriceEgp) || r.nightlyPriceEgp) } : {}),
        ...(updates.totalUnits !== undefined ? { totalUnits: Math.max(1, Number(updates.totalUnits) || r.totalUnits) } : {}),
        ...(updates.mealPlan !== undefined ? { mealPlan: String(updates.mealPlan).trim() } : {}),
        ...(updates.status !== undefined ? { status: updates.status === 'paused' ? 'paused' : 'active' } : {}),
      };
      return updated;
    });
    if (!updated) throw new ApiError(404, 'ROOM_NOT_FOUND', 'الغرفة غير موجودة.');
    await saveApplicationDetails(providerRow, appRow, { ...details, rooms: next });
    return updated;
  }

  async function deleteRoom(roomId, { providerId, userId } = {}) {
    const { providerRow, appRow, details } = await resolveProviderAndApplication({ providerId, userId });
    if (!providerRow) throw new ApiError(404, 'PROVIDER_NOT_FOUND', 'حساب الفندق غير موجود.');
    const existing = Array.isArray(details.rooms) ? details.rooms : [];
    await saveApplicationDetails(providerRow, appRow, { ...details, rooms: existing.filter((r) => r.id !== roomId) });
    return { deletedId: roomId };
  }

  async function addBooking(payload = {}) {
    const {
      providerId,
      userId,
      guestName,
      guestPhone = '',
      roomName = 'غرفة ديلوكس مطلة على النيل',
      roomCategory = 'deluxe',
      checkIn = new Date().toISOString().slice(0, 10),
      nights = 2,
      guestsCount = 2,
      amountEgp = 11000,
      status = 'confirmed',
    } = payload;

    if (!guestName || !String(guestName).trim()) {
      throw new ApiError(400, 'VALIDATION_ERROR', 'يرجى إدخال اسم النزيل.');
    }
    const { providerRow, appRow, details } = await resolveProviderAndApplication({ providerId, userId });
    if (!providerRow) throw new ApiError(404, 'PROVIDER_NOT_FOUND', 'حساب الفندق غير موجود.');

    const existing = Array.isArray(details.hotelBookings) ? details.hotelBookings : [];
    const booking = {
      id: `hb-${Date.now()}`,
      reference: `HTL-${Math.floor(1000 + Math.random() * 9000)}`,
      guestName: String(guestName).trim(),
      guestPhone: String(guestPhone || '').trim(),
      roomName: String(roomName).trim(),
      roomCategory: ['deluxe', 'suite', 'standard'].includes(roomCategory) ? roomCategory : 'deluxe',
      checkIn: String(checkIn),
      nights: Math.max(1, Number(nights) || 1),
      guestsCount: Math.max(1, Number(guestsCount) || 2),
      amountEgp: Math.max(0, Number(amountEgp) || 0),
      status: ['pending', 'confirmed', 'completed', 'cancelled'].includes(status) ? status : 'confirmed',
      createdAt: new Date().toISOString(),
    };

    await saveApplicationDetails(providerRow, appRow, { ...details, hotelBookings: [booking, ...existing] });
    return booking;
  }

  async function updateBookingStatus(bookingId, payload = {}) {
    const { providerId, userId, status } = payload;
    if (!['pending', 'confirmed', 'completed', 'cancelled'].includes(status)) {
      throw new ApiError(400, 'INVALID_STATUS', 'حالة الحجز غير صالحة.');
    }
    const { providerRow, appRow, details } = await resolveProviderAndApplication({ providerId, userId });
    if (!providerRow) throw new ApiError(404, 'PROVIDER_NOT_FOUND', 'حساب الفندق غير موجود.');

    const existing = Array.isArray(details.hotelBookings) ? details.hotelBookings : [];
    let updated = null;
    const next = existing.map((b) => {
      if (b.id !== bookingId) return b;
      updated = { ...b, status };
      return updated;
    });
    if (!updated) throw new ApiError(404, 'BOOKING_NOT_FOUND', 'الحجز غير موجود.');
    await saveApplicationDetails(providerRow, appRow, { ...details, hotelBookings: next });
    return updated;
  }

  async function addAmenity(payload = {}) {
    const { providerId, userId, nameAr, categoryAr = 'مرافق فندقية', isFree = true, extraPriceEgp = 0 } = payload;
    if (!nameAr || !String(nameAr).trim()) {
      throw new ApiError(400, 'VALIDATION_ERROR', 'يرجى إدخال اسم الخدمة أو المرفق.');
    }
    const { providerRow, appRow, details } = await resolveProviderAndApplication({ providerId, userId });
    if (!providerRow) throw new ApiError(404, 'PROVIDER_NOT_FOUND', 'حساب الفندق غير موجود.');

    const existing = Array.isArray(details.amenities) ? details.amenities : [];
    const item = {
      id: `amn-${Date.now()}`,
      nameAr: String(nameAr).trim(),
      categoryAr: String(categoryAr).trim(),
      isFree: Boolean(isFree),
      extraPriceEgp: isFree ? 0 : Math.max(0, Number(extraPriceEgp) || 0),
      active: true,
    };
    await saveApplicationDetails(providerRow, appRow, { ...details, amenities: [item, ...existing] });
    return item;
  }

  async function deleteAmenity(amenityId, { providerId, userId } = {}) {
    const { providerRow, appRow, details } = await resolveProviderAndApplication({ providerId, userId });
    if (!providerRow) throw new ApiError(404, 'PROVIDER_NOT_FOUND', 'حساب الفندق غير موجود.');
    const existing = Array.isArray(details.amenities) ? details.amenities : [];
    await saveApplicationDetails(providerRow, appRow, { ...details, amenities: existing.filter((a) => a.id !== amenityId) });
    return { deletedId: amenityId };
  }

  async function createReel(payload = {}) {
    await ensureReelsProviderColumns();
    const {
      providerId,
      userId,
      titleAr,
      placeNameAr,
      citySlug = 'cairo',
      cityNameAr = 'القاهرة',
      categoryAr = 'فنادق ومنتجعات',
      shortInfoAr,
      tagsAr = 'فنادق • إقامة فاخرة • منتجع • مسبح',
      mediaKey = 'cairo',
      videoUrl = '',
      assetId = null,
      durationSeconds = 20,
      estimatedBudgetEgp = 5500,
      bestTimeAr = 'طوال العام',
    } = payload;

    if (!titleAr || !String(titleAr).trim()) {
      throw new ApiError(400, 'VALIDATION_ERROR', 'يرجى إدخال عنوان الريل.');
    }
    const { providerRow } = await resolveProviderAndApplication({ providerId, userId });
    if (!providerRow) throw new ApiError(404, 'PROVIDER_NOT_FOUND', 'حساب الفندق غير موجود.');

    let asset = null;
    if (assetId) {
      const aRes = await pool.query(`SELECT * FROM travora.reel_media_assets WHERE id = $1 LIMIT 1`, [assetId]);
      asset = aRes.rows[0] || null;
    }

    const authorName = providerRow.name_ar || 'فندق شريك ترافورا';
    const handleBase = slugify(providerRow.name_en || providerRow.code || 'hotel').replace(/-/g, '_');
    const slug = `${slugify(titleAr)}-${crypto.randomBytes(3).toString('hex')}`;
    const cleanPlace = String(placeNameAr || authorName).trim();
    const cleanShort = String(shortInfoAr || `إقامة فندقية فاخرة في ${authorName}`).trim();
    const vibeKeywords = `${titleAr} ${cleanPlace} ${cityNameAr} ${categoryAr} ${tagsAr} فندق إقامة منتجع`;

    const res = await pool.query(
      `INSERT INTO travora.travel_reels
         (provider_id, slug, author_name, author_handle, author_badge, title_ar, place_name_ar,
          city_slug, city_name_ar, category_ar, short_info_ar, caption_ar, tags_ar, vibe_keywords,
          media_key, video_url, asset_id, hls_url, thumbnail_url, processing_status, qualities_json,
          duration_seconds, rating, estimated_budget_egp, best_time_ar, status)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20::jsonb,$21,4.9,$22,$23,'published')
       RETURNING *`,
      [
        providerRow.id,
        slug,
        authorName,
        `@${handleBase}`,
        'فندق شريك معتمد',
        String(titleAr).trim(),
        cleanPlace,
        String(citySlug).trim(),
        String(cityNameAr).trim(),
        String(categoryAr).trim(),
        cleanShort,
        String(tagsAr || '').trim(),
        vibeKeywords,
        String(mediaKey || 'cairo').trim(),
        asset?.stream_fallback_url || String(videoUrl || '').trim() || null,
        asset?.id || null,
        asset?.hls_master_url || null,
        asset?.thumbnail_url || null,
        asset?.status || 'ready',
        JSON.stringify(asset?.qualities_json || []),
        asset?.duration_seconds || Math.max(5, Math.min(120, Number(durationSeconds) || 20)),
        Math.max(100, Number(estimatedBudgetEgp) || 5500),
        String(bestTimeAr || 'طوال العام').trim(),
      ]
    );
    if (asset?.id && res.rows[0]?.id) {
      await pool.query(`UPDATE travora.reel_media_assets SET reel_id = $2 WHERE id = $1`, [asset.id, res.rows[0].id]);
    }
    return res.rows[0];
  }

  async function updateReel(reelId, payload = {}) {
    await ensureReelsProviderColumns();
    const res = await pool.query(
      `UPDATE travora.travel_reels
       SET title_ar = COALESCE($2, title_ar),
           short_info_ar = COALESCE($3, short_info_ar),
           tags_ar = COALESCE($4, tags_ar),
           estimated_budget_egp = COALESCE($5, estimated_budget_egp),
           status = COALESCE($6, status)
       WHERE id = $1 RETURNING *`,
      [
        reelId,
        payload.titleAr !== undefined ? String(payload.titleAr).trim() : null,
        payload.shortInfoAr !== undefined ? String(payload.shortInfoAr).trim() : null,
        payload.tagsAr !== undefined ? String(payload.tagsAr).trim() : null,
        payload.estimatedBudgetEgp !== undefined ? Number(payload.estimatedBudgetEgp) : null,
        payload.status && ['published', 'hidden'].includes(payload.status) ? payload.status : null,
      ]
    );
    if (!res.rows[0]) throw new ApiError(404, 'REEL_NOT_FOUND', 'الريل غير موجود.');
    return res.rows[0];
  }

  async function deleteReel(reelId) {
    await ensureReelsProviderColumns();
    const res = await pool.query(`DELETE FROM travora.travel_reels WHERE id = $1 RETURNING id`, [reelId]);
    if (!res.rows[0]) throw new ApiError(404, 'REEL_NOT_FOUND', 'الريل غير موجود.');
    return { deletedId: reelId };
  }

  async function addOffer(payload = {}) {
    const { providerId, userId, titleAr, code, discountType = 'percent', discountValue = 15, validUntil = '' } = payload;
    if (!titleAr || !String(titleAr).trim()) throw new ApiError(400, 'VALIDATION_ERROR', 'يرجى إدخال عنوان العرض.');
    const { providerRow, appRow, details } = await resolveProviderAndApplication({ providerId, userId });
    if (!providerRow) throw new ApiError(404, 'PROVIDER_NOT_FOUND', 'حساب الفندق غير موجود.');

    const existing = Array.isArray(details.offers) ? details.offers : [];
    const offer = {
      id: `ho-${Date.now()}`,
      titleAr: String(titleAr).trim(),
      code: String(code || `STAY${Math.floor(10 + Math.random() * 90)}`).trim().toUpperCase(),
      discountType: discountType === 'fixed' ? 'fixed' : 'percent',
      discountValue: Math.max(1, Number(discountValue) || 15),
      validUntil: String(validUntil || '').trim(),
      active: true,
    };
    await saveApplicationDetails(providerRow, appRow, { ...details, offers: [offer, ...existing] });
    return offer;
  }

  async function updateOffer(offerId, payload = {}) {
    const { providerId, userId, active } = payload;
    const { providerRow, appRow, details } = await resolveProviderAndApplication({ providerId, userId });
    if (!providerRow) throw new ApiError(404, 'PROVIDER_NOT_FOUND', 'حساب الفندق غير موجود.');
    const existing = Array.isArray(details.offers) ? details.offers : [];
    const next = existing.map((o) => (o.id === offerId ? { ...o, active: Boolean(active) } : o));
    await saveApplicationDetails(providerRow, appRow, { ...details, offers: next });
    return next.find((o) => o.id === offerId);
  }

  async function deleteOffer(offerId, { providerId, userId } = {}) {
    const { providerRow, appRow, details } = await resolveProviderAndApplication({ providerId, userId });
    if (!providerRow) throw new ApiError(404, 'PROVIDER_NOT_FOUND', 'حساب الفندق غير موجود.');
    const existing = Array.isArray(details.offers) ? details.offers : [];
    await saveApplicationDetails(providerRow, appRow, { ...details, offers: existing.filter((o) => o.id !== offerId) });
    return { deletedId: offerId };
  }

  async function replyToReview(reviewId, payload = {}) {
    const { providerId, userId, replyText } = payload;
    if (!replyText || !String(replyText).trim()) throw new ApiError(400, 'VALIDATION_ERROR', 'يرجى كتابة الرد.');
    const { providerRow, appRow, details } = await resolveProviderAndApplication({ providerId, userId });
    if (!providerRow) throw new ApiError(404, 'PROVIDER_NOT_FOUND', 'حساب الفندق غير موجود.');
    const existing = Array.isArray(details.reviews) ? details.reviews : [];
    const next = existing.map((rv) => (rv.id === reviewId ? { ...rv, replyText: String(replyText).trim() } : rv));
    await saveApplicationDetails(providerRow, appRow, { ...details, reviews: next });
    return next.find((rv) => rv.id === reviewId);
  }

  async function updateProfile(payload = {}) {
    const { providerId, userId, nameAr, nameEn, starRating, addressAr, phone, descriptionAr } = payload;
    const { providerRow, appRow, details } = await resolveProviderAndApplication({ providerId, userId });
    if (!providerRow) throw new ApiError(404, 'PROVIDER_NOT_FOUND', 'حساب الفندق غير موجود.');

    const nextNameAr = nameAr && String(nameAr).trim() ? String(nameAr).trim() : providerRow.name_ar;
    const nextNameEn = nameEn && String(nameEn).trim() ? String(nameEn).trim() : providerRow.name_en;

    await pool.query(`UPDATE travora.providers SET name_ar = $2, name_en = $3 WHERE id = $1`, [providerRow.id, nextNameAr, nextNameEn]);
    await pool.query(
      `UPDATE travora.hotels
       SET name_ar = $2, name_en = $3,
           star_rating = COALESCE($4, star_rating),
           address_ar = COALESCE($5, address_ar),
           description_ar = COALESCE($6, description_ar)
       WHERE provider_id = $1`,
      [providerRow.id, nextNameAr, nextNameEn, starRating ? Number(starRating) : null, addressAr || null, descriptionAr || null]
    );

    const updatedDetails = {
      ...details,
      ...(starRating !== undefined ? { starRating: Number(starRating) } : {}),
      ...(addressAr !== undefined ? { addressAr: String(addressAr).trim() } : {}),
      ...(phone !== undefined ? { phone: String(phone).trim() } : {}),
      ...(descriptionAr !== undefined ? { descriptionAr: String(descriptionAr).trim() } : {}),
    };
    await saveApplicationDetails(providerRow, appRow, updatedDetails);
    return { nameAr: nextNameAr, nameEn: nextNameEn, ...updatedDetails };
  }

  async function updateSettings(payload = {}) {
    const { providerId, userId, ...incoming } = payload;
    const { providerRow, appRow, details } = await resolveProviderAndApplication({ providerId, userId });
    if (!providerRow) throw new ApiError(404, 'PROVIDER_NOT_FOUND', 'حساب الفندق غير موجود.');
    const nextSettings = { ...(details.settings || {}), ...incoming };
    if (incoming.cancellationHours !== undefined) {
      await pool.query(`UPDATE travora.hotels SET cancellation_hours = $2 WHERE provider_id = $1`, [
        providerRow.id,
        Math.max(0, Number(incoming.cancellationHours) || 24),
      ]);
    }
    await saveApplicationDetails(providerRow, appRow, { ...details, settings: nextSettings });
    return nextSettings;
  }

  async function createSupportTicket(payload = {}) {
    const { providerId, userId, subject, category = 'bookings', priority = 'normal', message } = payload;
    if (!subject || !message) throw new ApiError(400, 'VALIDATION_ERROR', 'يرجى إدخال عنوان التذكرة وتفاصيلها.');
    const { providerRow, appRow, details } = await resolveProviderAndApplication({ providerId, userId });
    if (!providerRow) throw new ApiError(404, 'PROVIDER_NOT_FOUND', 'حساب الفندق غير موجود.');
    const existing = Array.isArray(details.supportTickets) ? details.supportTickets : [];
    const ticket = {
      id: `tkt-${Date.now()}`,
      reference: `SUP-${Math.floor(10000 + Math.random() * 90000)}`,
      subject: String(subject).trim(),
      category: String(category).trim(),
      priority: ['low', 'normal', 'high'].includes(priority) ? priority : 'normal',
      message: String(message).trim(),
      status: 'open',
      createdAt: new Date().toISOString(),
    };
    await saveApplicationDetails(providerRow, appRow, { ...details, supportTickets: [ticket, ...existing] });
    return ticket;
  }

  async function createDraftHotelForProvider(client, { providerId, destination, cleanNameAr, cleanNameEn, details = {} }) {
    if (!destination) return null;
    const itemSlug = `${slugify(cleanNameEn || cleanNameAr)}-${crypto.randomBytes(2).toString('hex')}`;
    const descAr = String(details.descriptionAr || `إقامة فندقية مقدمة من ${cleanNameAr} في ${destination.name_ar}.`).trim();
    const addressAr = String(details.addressAr || destination.name_ar || 'مصر').trim();
    const starRating = Math.min(5, Math.max(1, Number(details.starRating) || 5));

    const res = await client.query(
      `INSERT INTO travora.hotels
         (destination_id, provider_id, slug, name_ar, name_en, description_ar, description_en, address_ar, address_en, star_rating, latitude, longitude, cancellation_hours, status)
       VALUES ($1, $2, $3, $4, $5, $6, $5, $7, $7, $8, $9, $10, 24, 'draft')
       RETURNING *`,
      [
        destination.id,
        providerId,
        itemSlug,
        cleanNameAr,
        cleanNameEn,
        descAr,
        addressAr,
        starRating,
        destination.latitude || 30.0444,
        destination.longitude || 31.2357,
      ]
    );
    return res.rows[0];
  }

  async function updateHotelStatus(hotelId, status) {
    if (!['draft', 'active', 'archived'].includes(status)) {
      throw new ApiError(400, 'INVALID_STATUS', 'حالة الفندق غير صالحة.');
    }
    const res = await pool.query(`UPDATE travora.hotels SET status = $2 WHERE id = $1 RETURNING *`, [hotelId, status]);
    if (!res.rows[0]) throw new ApiError(404, 'HOTEL_NOT_FOUND', 'الفندق غير موجود.');
    return res.rows[0];
  }

  return {
    listHotels,
    getHotelDashboard,
    createRoomTypeForHotel,
    updateRoom,
    deleteRoom,
    addBooking,
    updateBookingStatus,
    addAmenity,
    deleteAmenity,
    createReel,
    updateReel,
    deleteReel,
    addOffer,
    updateOffer,
    deleteOffer,
    replyToReview,
    updateProfile,
    updateSettings,
    createSupportTicket,
    createDraftHotelForProvider,
    updateHotelStatus,
  };
}

module.exports = createHotelProviderService;
