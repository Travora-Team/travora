const crypto = require('crypto');
const ApiError = require('../../shared/utils/ApiError');
const { slugify } = require('../../shared/utils/slugify');
const createAdminSeedService = require('../../modules/admin/services/adminSeed.service');

function createTransportProviderService(pool) {
  const adminSeedService = createAdminSeedService(pool);
  let reelsMetaReady = false;

  async function ensureReelsProviderColumns() {
    if (reelsMetaReady) return;
    await pool.query(`
      CREATE TABLE IF NOT EXISTS travora.travel_reels (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        slug TEXT UNIQUE NOT NULL,
        author_name TEXT NOT NULL,
        author_handle TEXT NOT NULL DEFAULT '@travora_transport',
        author_badge TEXT NOT NULL DEFAULT 'شريك نقل سياحي معتمد',
        title_ar TEXT NOT NULL,
        place_name_ar TEXT NOT NULL,
        city_slug TEXT NOT NULL DEFAULT 'cairo',
        city_name_ar TEXT NOT NULL DEFAULT 'القاهرة',
        category_ar TEXT NOT NULL DEFAULT 'نقل وسيارات',
        short_info_ar TEXT NOT NULL,
        caption_ar TEXT NOT NULL DEFAULT '',
        tags_ar TEXT NOT NULL DEFAULT '',
        vibe_keywords TEXT NOT NULL DEFAULT '',
        media_key TEXT NOT NULL DEFAULT 'cairo',
        duration_seconds INT NOT NULL DEFAULT 18,
        rating NUMERIC(3,1) NOT NULL DEFAULT 4.9,
        estimated_budget_egp INT NOT NULL DEFAULT 1500,
        best_time_ar TEXT NOT NULL DEFAULT 'طوال اليوم',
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
         WHERE pca.category_code = 'transport'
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

  async function listTransportServices({ destinationSlug, serviceType, status = 'active' } = {}) {
    await adminSeedService.ensureSeedData();
    const params = [];
    const conditions = [];

    if (status && status !== 'all') {
      params.push(status);
      conditions.push(`t.status = $${params.length}`);
    }
    if (serviceType && serviceType !== 'all') {
      params.push(serviceType);
      conditions.push(`t.service_type = $${params.length}`);
    }
    if (destinationSlug) {
      params.push(destinationSlug);
      conditions.push(`d.slug = $${params.length}`);
    }

    const whereClause = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const res = await pool.query(
      `SELECT t.*, d.name_ar AS destination_name, d.slug AS destination_slug, p.name_ar AS provider_name
       FROM travora.transport_services t
       JOIN travora.destinations d ON d.id = t.destination_id
       LEFT JOIN travora.providers p ON p.id = t.provider_id
       ${whereClause}
       ORDER BY t.created_at DESC`,
      params
    );
    if (res.rows.length > 0 || destinationSlug) return res.rows;

    // Fallback: list all active transport partners directly from travora.providers
    const provRes = await pool.query(
      `SELECT p.id, p.id AS provider_id, p.name_ar, p.name_en, p.status, p.created_at,
              pa.details_json
       FROM travora.providers p
       JOIN travora.provider_category_assignments pca ON pca.provider_id = p.id
       LEFT JOIN LATERAL (
         SELECT details_json FROM travora.provider_applications
         WHERE provider_id = p.id ORDER BY submitted_at DESC LIMIT 1
       ) pa ON true
       WHERE pca.category_code = 'transport' AND p.status = 'active'
       ORDER BY p.created_at DESC`
    );
    return provRes.rows.map((row) => {
      const d = row.details_json || {};
      const firstFleet = Array.isArray(d.fleet) ? d.fleet[0] : null;
      return {
        id: row.id,
        provider_id: row.provider_id,
        name_ar: row.name_ar,
        name_en: row.name_en,
        description_ar: d.descriptionAr || `خدمات نقل سياحي وليموزين VIP مقدمة من ${row.name_ar}.`,
        seats: Number(firstFleet?.seats || d.seats) || 7,
        price_minor: Math.round((Number(firstFleet?.priceEgp || d.startingPriceEgp || d.dailyRateEgp) || 1800) * 100),
        destination_name: firstFleet?.cityAr || d.cityAr || 'القاهرة',
        status: row.status,
      };
    });
  }

  async function getTransportDashboard({ providerId, userId, subtype } = {}) {
    await adminSeedService.ensureSeedData();
    await ensureReelsProviderColumns();

    const { providerRow, appRow, details } = await resolveProviderAndApplication({ providerId, userId });

    const servicesRes = providerRow
      ? await pool.query(
          `SELECT t.*, d.name_ar AS destination_name, d.slug AS destination_slug
           FROM travora.transport_services t
           JOIN travora.destinations d ON d.id = t.destination_id
           WHERE t.provider_id = $1
           ORDER BY t.created_at DESC`,
          [providerRow.id]
        )
      : { rows: [] };
    const services = servicesRes.rows;

    const reelsRes = providerRow
      ? await pool.query(
          `SELECT * FROM travora.travel_reels WHERE provider_id = $1 ORDER BY created_at DESC`,
          [providerRow.id]
        )
      : { rows: [] };
    const reels = reelsRes.rows;

    const serviceIds = services.map((s) => s.id);
    let dbBookings = [];
    if (serviceIds.length > 0) {
      const bRes = await pool.query(
        `SELECT b.id, b.reference, b.status, b.currency, b.total_minor, b.contact_name, b.contact_phone, b.created_at,
                tbd.passenger_count, tbd.luggage_count, tbd.pickup_label, tbd.dropoff_label, tbd.pickup_at_snapshot,
                t.name_ar AS service_name_ar, t.service_type
         FROM travora.transport_booking_details tbd
         JOIN travora.bookings b ON b.id = tbd.booking_id
         JOIN travora.transport_services t ON t.id = tbd.transport_service_id
         WHERE tbd.transport_service_id = ANY($1::uuid[])
         ORDER BY b.created_at DESC`,
        [serviceIds]
      );
      dbBookings = bRes.rows.map((b) => ({
        id: b.id,
        reference: b.reference,
        customerName: b.contact_name || 'عميل ترافورا',
        customerPhone: b.contact_phone || '',
        vehicleName: b.service_name_ar,
        vehicleCategory: b.service_type === 'shuttle' ? 'bus' : b.passenger_count > 4 ? 'van' : 'sedan',
        routeLabel: `${b.pickup_label || ''} → ${b.dropoff_label || ''}`,
        tripDate: b.pickup_at_snapshot ? String(b.pickup_at_snapshot).slice(0, 10) : String(b.created_at || '').slice(0, 10),
        passengers: b.passenger_count || 2,
        amountEgp: Math.round((Number(b.total_minor) || 0) / 100),
        status: b.status || 'confirmed',
      }));
    }

    const manualFleet = Array.isArray(details.fleet) ? details.fleet : [];
    const fleet = [
      ...manualFleet,
      ...services.map((s) => ({
        id: s.id,
        nameAr: s.name_ar,
        vehicleCategory: s.seats >= 15 ? 'bus' : s.seats >= 6 ? 'van' : 'sedan',
        seats: s.seats,
        luggageCapacity: s.luggage_capacity,
        priceEgp: Math.round((Number(s.price_minor) || 0) / 100),
        cityAr: s.destination_name || 'القاهرة',
        plateNumber: '',
        driverName: '',
        status: s.status === 'active' ? 'available' : 'maintenance',
      })),
    ];

    const manualBookings = Array.isArray(details.transportBookings) ? details.transportBookings : [];
    const bookings = [...manualBookings, ...dbBookings];
    const routes = Array.isArray(details.routes) ? details.routes : [];
    const payouts = Array.isArray(details.payouts) ? details.payouts : [];
    const supportTickets = Array.isArray(details.supportTickets) ? details.supportTickets : [];

    const settings = {
      operationalStatus: details.settings?.operationalStatus || 'open',
      instantBooking: details.settings?.instantBooking ?? true,
      autoAssignDriver: details.settings?.autoAssignDriver ?? false,
      cancellationHours: Number(details.settings?.cancellationHours ?? 12),
      airportWaitingMinutes: Number(details.settings?.airportWaitingMinutes ?? 60),
      notifyEmail: details.settings?.notifyEmail ?? true,
      notifyNewBooking: details.settings?.notifyNewBooking ?? true,
      bankAccountLabel: details.settings?.bankAccountLabel || '',
    };

    const transportSubtype =
      subtype ||
      appRow?.transport_subtype ||
      (providerRow?.organization_kind === 'individual' ? 'car_owner' : 'transport_company');

    const nonCancelled = bookings.filter((b) => b.status !== 'cancelled');
    const totalRevenueEgp = nonCancelled.reduce((sum, b) => sum + (Number(b.amountEgp) || 0), 0);
    const activeBookingsCount = bookings.filter((b) => b.status === 'confirmed' || b.status === 'pending').length;
    const completedTripsCount = bookings.filter((b) => b.status === 'completed').length;
    const availableVehiclesCount = fleet.filter((v) => v.status !== 'maintenance').length;

    const categoryCounts = { sedan: 0, van: 0, bus: 0 };
    nonCancelled.forEach((b) => {
      const cat = b.vehicleCategory || 'sedan';
      if (categoryCounts[cat] !== undefined) categoryCounts[cat] += 1;
      else categoryCounts.sedan += 1;
    });

    const paidOutEgp = payouts.filter((p) => p.status === 'paid').reduce((s, p) => s + (Number(p.amountEgp) || 0), 0);
    const pendingPayoutEgp = payouts.filter((p) => p.status === 'pending').reduce((s, p) => s + (Number(p.amountEgp) || 0), 0);

    return {
      provider: providerRow,
      application: appRow,
      transportSubtype,
      services,
      fleet,
      bookings,
      routes,
      reels,
      payouts,
      supportTickets,
      settings,
      stats: {
        servicesCount: fleet.length,
        fleetSize: fleet.length,
        availableVehiclesCount,
        bookingsCount: bookings.length,
        activeBookingsCount,
        completedTripsCount,
        openSupportCount: supportTickets.filter((t) => t.status === 'open').length,
        totalRevenueEgp,
        paidOutEgp,
        pendingPayoutEgp,
        availableBalanceEgp: Math.max(0, totalRevenueEgp - paidOutEgp - pendingPayoutEgp),
        categoryCounts,
        reelsCount: reels.length,
      },
    };
  }

  async function addVehicleService(payload = {}) {
    await adminSeedService.ensureSeedData();
    const {
      providerId,
      userId,
      nameAr,
      vehicleCategory = 'van',
      seats = 7,
      luggageCapacity = 6,
      priceEgp = 2200,
      cityAr = 'القاهرة',
      plateNumber = '',
      driverName = '',
    } = payload;

    if (!nameAr || !String(nameAr).trim()) {
      throw new ApiError(400, 'VALIDATION_ERROR', 'يرجى إدخال اسم أو موديل المركبة.');
    }

    const { providerRow, appRow, details } = await resolveProviderAndApplication({ providerId, userId });
    if (!providerRow) throw new ApiError(404, 'PROVIDER_NOT_FOUND', 'حساب شركة النقل غير موجود.');

    const existing = Array.isArray(details.fleet) ? details.fleet : [];
    const newVehicle = {
      id: `veh-${Date.now()}`,
      nameAr: String(nameAr).trim(),
      vehicleCategory: ['sedan', 'van', 'bus'].includes(vehicleCategory) ? vehicleCategory : 'van',
      seats: Math.max(1, Number(seats) || 4),
      luggageCapacity: Math.max(0, Number(luggageCapacity) || 3),
      priceEgp: Math.max(100, Number(priceEgp) || 1500),
      cityAr: String(cityAr || 'القاهرة').trim(),
      plateNumber: String(plateNumber || '').trim(),
      driverName: String(driverName || '').trim(),
      status: 'available',
      createdAt: new Date().toISOString(),
    };

    await saveApplicationDetails(providerRow, appRow, { ...details, fleet: [newVehicle, ...existing] });
    return newVehicle;
  }

  async function updateVehicle(vehicleId, payload = {}) {
    const { providerId, userId, ...updates } = payload;
    const { providerRow, appRow, details } = await resolveProviderAndApplication({ providerId, userId });
    if (!providerRow) throw new ApiError(404, 'PROVIDER_NOT_FOUND', 'حساب شركة النقل غير موجود.');

    const existing = Array.isArray(details.fleet) ? details.fleet : [];
    let updated = null;
    const next = existing.map((v) => {
      if (v.id !== vehicleId) return v;
      updated = {
        ...v,
        ...(updates.nameAr !== undefined ? { nameAr: String(updates.nameAr).trim() } : {}),
        ...(updates.vehicleCategory !== undefined ? { vehicleCategory: updates.vehicleCategory } : {}),
        ...(updates.seats !== undefined ? { seats: Math.max(1, Number(updates.seats) || v.seats) } : {}),
        ...(updates.luggageCapacity !== undefined ? { luggageCapacity: Math.max(0, Number(updates.luggageCapacity) || v.luggageCapacity) } : {}),
        ...(updates.priceEgp !== undefined ? { priceEgp: Math.max(100, Number(updates.priceEgp) || v.priceEgp) } : {}),
        ...(updates.cityAr !== undefined ? { cityAr: String(updates.cityAr).trim() } : {}),
        ...(updates.plateNumber !== undefined ? { plateNumber: String(updates.plateNumber).trim() } : {}),
        ...(updates.driverName !== undefined ? { driverName: String(updates.driverName).trim() } : {}),
        ...(updates.status !== undefined ? { status: updates.status === 'maintenance' ? 'maintenance' : 'available' } : {}),
      };
      return updated;
    });
    if (!updated) throw new ApiError(404, 'VEHICLE_NOT_FOUND', 'المركبة غير موجودة.');
    await saveApplicationDetails(providerRow, appRow, { ...details, fleet: next });
    return updated;
  }

  async function deleteVehicle(vehicleId, { providerId, userId } = {}) {
    const { providerRow, appRow, details } = await resolveProviderAndApplication({ providerId, userId });
    if (!providerRow) throw new ApiError(404, 'PROVIDER_NOT_FOUND', 'حساب شركة النقل غير موجود.');

    const existing = Array.isArray(details.fleet) ? details.fleet : [];
    await saveApplicationDetails(providerRow, appRow, { ...details, fleet: existing.filter((v) => v.id !== vehicleId) });
    return { deletedId: vehicleId };
  }

  async function addBooking(payload = {}) {
    const {
      providerId,
      userId,
      customerName,
      customerPhone = '',
      vehicleName = 'مرسيدس فيتو VIP',
      vehicleCategory = 'van',
      routeLabel = 'مطار القاهرة ← وسط البلد',
      tripDate = new Date().toISOString().slice(0, 10),
      passengers = 4,
      amountEgp = 1800,
      status = 'confirmed',
    } = payload;

    if (!customerName || !String(customerName).trim()) {
      throw new ApiError(400, 'VALIDATION_ERROR', 'يرجى إدخال اسم العميل.');
    }

    const { providerRow, appRow, details } = await resolveProviderAndApplication({ providerId, userId });
    if (!providerRow) throw new ApiError(404, 'PROVIDER_NOT_FOUND', 'حساب شركة النقل غير موجود.');

    const existing = Array.isArray(details.transportBookings) ? details.transportBookings : [];
    const newBooking = {
      id: `tb-${Date.now()}`,
      reference: `TRN-${Math.floor(1000 + Math.random() * 9000)}`,
      customerName: String(customerName).trim(),
      customerPhone: String(customerPhone || '').trim(),
      vehicleName: String(vehicleName).trim(),
      vehicleCategory: ['sedan', 'van', 'bus'].includes(vehicleCategory) ? vehicleCategory : 'van',
      routeLabel: String(routeLabel).trim(),
      tripDate: String(tripDate),
      passengers: Math.max(1, Number(passengers) || 2),
      amountEgp: Math.max(0, Number(amountEgp) || 0),
      status: ['pending', 'confirmed', 'completed', 'cancelled'].includes(status) ? status : 'confirmed',
      createdAt: new Date().toISOString(),
    };

    await saveApplicationDetails(providerRow, appRow, { ...details, transportBookings: [newBooking, ...existing] });
    return newBooking;
  }

  async function updateBookingStatus(bookingId, payload = {}) {
    const { providerId, userId, status } = payload;
    if (!['pending', 'confirmed', 'completed', 'cancelled'].includes(status)) {
      throw new ApiError(400, 'INVALID_STATUS', 'حالة الحجز غير صالحة.');
    }
    const { providerRow, appRow, details } = await resolveProviderAndApplication({ providerId, userId });
    if (!providerRow) throw new ApiError(404, 'PROVIDER_NOT_FOUND', 'حساب شركة النقل غير موجود.');

    const existing = Array.isArray(details.transportBookings) ? details.transportBookings : [];
    let updated = null;
    const next = existing.map((b) => {
      if (b.id !== bookingId) return b;
      updated = { ...b, status };
      return updated;
    });
    if (!updated) throw new ApiError(404, 'BOOKING_NOT_FOUND', 'الحجز غير موجود.');
    await saveApplicationDetails(providerRow, appRow, { ...details, transportBookings: next });
    return updated;
  }

  async function addRoute(payload = {}) {
    const { providerId, userId, fromCity, toCity, durationHours = 2, priceEgp = 1800, vehicleClass = 'فان سياحي' } = payload;
    if (!fromCity || !toCity) {
      throw new ApiError(400, 'VALIDATION_ERROR', 'يرجى إدخال نقطة الانطلاق والوجهة.');
    }
    const { providerRow, appRow, details } = await resolveProviderAndApplication({ providerId, userId });
    if (!providerRow) throw new ApiError(404, 'PROVIDER_NOT_FOUND', 'حساب شركة النقل غير موجود.');

    const existing = Array.isArray(details.routes) ? details.routes : [];
    const route = {
      id: `rt-${Date.now()}`,
      fromCity: String(fromCity).trim(),
      toCity: String(toCity).trim(),
      durationHours: Math.max(0.5, Number(durationHours) || 2),
      priceEgp: Math.max(100, Number(priceEgp) || 1500),
      vehicleClass: String(vehicleClass).trim(),
      active: true,
    };
    await saveApplicationDetails(providerRow, appRow, { ...details, routes: [route, ...existing] });
    return route;
  }

  async function deleteRoute(routeId, { providerId, userId } = {}) {
    const { providerRow, appRow, details } = await resolveProviderAndApplication({ providerId, userId });
    if (!providerRow) throw new ApiError(404, 'PROVIDER_NOT_FOUND', 'حساب شركة النقل غير موجود.');
    const existing = Array.isArray(details.routes) ? details.routes : [];
    await saveApplicationDetails(providerRow, appRow, { ...details, routes: existing.filter((r) => r.id !== routeId) });
    return { deletedId: routeId };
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
      categoryAr = 'نقل وسيارات',
      shortInfoAr,
      tagsAr = 'نقل سياحي • ليموزين • مطار • سيارات VIP',
      mediaKey = 'cairo',
      videoUrl = '',
      assetId = null,
      durationSeconds = 20,
      estimatedBudgetEgp = 1800,
      bestTimeAr = 'متاح 24/7',
    } = payload;

    if (!titleAr || !String(titleAr).trim()) {
      throw new ApiError(400, 'VALIDATION_ERROR', 'يرجى إدخال عنوان الريل.');
    }
    const { providerRow } = await resolveProviderAndApplication({ providerId, userId });
    if (!providerRow) throw new ApiError(404, 'PROVIDER_NOT_FOUND', 'حساب النقل غير موجود.');

    let asset = null;
    if (assetId) {
      const aRes = await pool.query(`SELECT * FROM travora.reel_media_assets WHERE id = $1 LIMIT 1`, [assetId]);
      asset = aRes.rows[0] || null;
    }

    const authorName = providerRow.name_ar || 'شريك نقل ترافورا';
    const handleBase = slugify(providerRow.name_en || providerRow.code || 'transport').replace(/-/g, '_');
    const slug = `${slugify(titleAr)}-${crypto.randomBytes(3).toString('hex')}`;
    const cleanPlace = String(placeNameAr || authorName).trim();
    const cleanShort = String(shortInfoAr || `خدمة نقل سياحي فاخرة من ${authorName}`).trim();
    const vibeKeywords = `${titleAr} ${cleanPlace} ${cityNameAr} ${categoryAr} ${tagsAr} نقل سيارات ليموزين`;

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
        'شريك نقل سياحي معتمد',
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
        Math.max(100, Number(estimatedBudgetEgp) || 1800),
        String(bestTimeAr || 'متاح 24/7').trim(),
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

  async function requestPayout(payload = {}) {
    const { providerId, userId, amountEgp, method = 'تحويل بنكي', accountLabel = '' } = payload;
    if (!Number(amountEgp) || Number(amountEgp) < 100) {
      throw new ApiError(400, 'VALIDATION_ERROR', 'الحد الأدنى لطلب السحب هو 100 ج.م.');
    }
    const { providerRow, appRow, details } = await resolveProviderAndApplication({ providerId, userId });
    if (!providerRow) throw new ApiError(404, 'PROVIDER_NOT_FOUND', 'حساب شركة النقل غير موجود.');

    const existing = Array.isArray(details.payouts) ? details.payouts : [];
    const payout = {
      id: `pay-${Date.now()}`,
      reference: `PAY-${Math.floor(10000 + Math.random() * 90000)}`,
      amountEgp: Math.round(Number(amountEgp)),
      method: String(method).trim(),
      accountLabel: String(accountLabel || 'الحساب البنكي المسجل').trim(),
      status: 'pending',
      createdAt: new Date().toISOString().slice(0, 10),
    };
    await saveApplicationDetails(providerRow, appRow, { ...details, payouts: [payout, ...existing] });
    return payout;
  }

  async function updateSettings(payload = {}) {
    const { providerId, userId, ...incoming } = payload;
    const { providerRow, appRow, details } = await resolveProviderAndApplication({ providerId, userId });
    if (!providerRow) throw new ApiError(404, 'PROVIDER_NOT_FOUND', 'حساب النقل غير موجود.');
    const nextSettings = { ...(details.settings || {}), ...incoming };
    await saveApplicationDetails(providerRow, appRow, { ...details, settings: nextSettings });
    return nextSettings;
  }

  async function createSupportTicket(payload = {}) {
    const { providerId, userId, subject, category = 'bookings', priority = 'normal', message } = payload;
    if (!subject || !message) {
      throw new ApiError(400, 'VALIDATION_ERROR', 'يرجى إدخال عنوان التذكرة وتفاصيلها.');
    }
    const { providerRow, appRow, details } = await resolveProviderAndApplication({ providerId, userId });
    if (!providerRow) throw new ApiError(404, 'PROVIDER_NOT_FOUND', 'حساب النقل غير موجود.');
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

  async function createDraftTransportForProvider(
    client,
    { providerId, destination, cleanNameAr, cleanNameEn, transportSubtype, details = {} }
  ) {
    if (!destination) return null;
    const itemSlug = `${slugify(cleanNameEn || cleanNameAr)}-${crypto.randomBytes(2).toString('hex')}`;
    const descAr = String(details.descriptionAr || `خدمة نقل وسيارات مقدمة من ${cleanNameAr} في ${destination.name_ar}.`).trim();
    const seats = Math.max(1, Number(details.seats) || (transportSubtype === 'transport_company' ? 7 : 4));
    const luggage = Math.max(0, Number(details.luggageCapacity) || 4);
    const priceEgp = Math.max(100, Number(details.startingPriceEgp || details.dailyRateEgp) || 1500);
    const serviceType =
      details.airportTransfer === true || transportSubtype === 'transport_company'
        ? 'airport_transfer'
        : 'private_car';

    const res = await client.query(
      `INSERT INTO travora.transport_services
         (destination_id, provider_id, origin_destination_id, slug, name_ar, name_en, description_ar, description_en, service_type, pricing_model, seats, luggage_capacity, duration_minutes, price_minor, currency, cancellation_hours, status)
       VALUES ($1, $2, $1, $3, $4, $5, $6, $5, $7, 'per_vehicle', $8, $9, 120, $10, 'EGP', 12, 'draft')
       RETURNING *`,
      [
        destination.id,
        providerId,
        itemSlug,
        cleanNameAr,
        cleanNameEn,
        descAr,
        serviceType,
        seats,
        luggage,
        Math.round(priceEgp * 100),
      ]
    );
    return res.rows[0];
  }

  async function updateTransportStatus(transportId, status) {
    if (!['draft', 'active', 'archived'].includes(status)) {
      throw new ApiError(400, 'INVALID_STATUS', 'حالة خدمة النقل غير صالحة.');
    }
    const res = await pool.query(
      `UPDATE travora.transport_services SET status = $2 WHERE id = $1 RETURNING *`,
      [transportId, status]
    );
    if (!res.rows[0]) {
      throw new ApiError(404, 'TRANSPORT_NOT_FOUND', 'خدمة النقل غير موجودة.');
    }
    return res.rows[0];
  }

  return {
    listTransportServices,
    getTransportDashboard,
    addVehicleService,
    updateVehicle,
    deleteVehicle,
    addBooking,
    updateBookingStatus,
    addRoute,
    deleteRoute,
    createReel,
    updateReel,
    deleteReel,
    requestPayout,
    updateSettings,
    createSupportTicket,
    createDraftTransportForProvider,
    updateTransportStatus,
  };
}

module.exports = createTransportProviderService;
