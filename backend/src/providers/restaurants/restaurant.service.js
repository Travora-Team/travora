const crypto = require('crypto');
const ApiError = require('../../shared/utils/ApiError');
const { slugify } = require('../../shared/utils/slugify');
const createAdminSeedService = require('../../modules/admin/services/adminSeed.service');

function createRestaurantProviderService(pool) {
  const adminSeedService = createAdminSeedService(pool);
  let reelsMetaReady = false;

  async function ensureReelsProviderColumns() {
    if (reelsMetaReady) return;
    await pool.query(`
      CREATE TABLE IF NOT EXISTS travora.travel_reels (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        slug TEXT UNIQUE NOT NULL,
        author_name TEXT NOT NULL,
        author_handle TEXT NOT NULL DEFAULT '@travora_partner',
        author_badge TEXT NOT NULL DEFAULT 'شريك مطعم معتمد',
        title_ar TEXT NOT NULL,
        place_name_ar TEXT NOT NULL,
        city_slug TEXT NOT NULL DEFAULT 'cairo',
        city_name_ar TEXT NOT NULL DEFAULT 'القاهرة',
        category_ar TEXT NOT NULL DEFAULT 'فخامة وضيافة',
        short_info_ar TEXT NOT NULL,
        caption_ar TEXT NOT NULL DEFAULT '',
        tags_ar TEXT NOT NULL DEFAULT '',
        vibe_keywords TEXT NOT NULL DEFAULT '',
        media_key TEXT NOT NULL DEFAULT 'nile-dinner',
        duration_seconds INT NOT NULL DEFAULT 18,
        rating NUMERIC(3,1) NOT NULL DEFAULT 4.8,
        estimated_budget_egp INT NOT NULL DEFAULT 1200,
        best_time_ar TEXT NOT NULL DEFAULT '08:00 مساءً',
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
         WHERE pca.category_code = 'restaurant'
         ORDER BY p.status = 'active' DESC, p.created_at DESC LIMIT 1`
      );
      providerRow = r.rows[0];
    }

    if (!providerRow) {
      return { providerRow: null, appRow: null, details: {} };
    }

    const appRes = await pool.query(
      `SELECT * FROM travora.provider_applications WHERE provider_id = $1 ORDER BY submitted_at DESC LIMIT 1`,
      [providerRow.id]
    );
    const appRow = appRes.rows[0] || null;
    const details = appRow?.details_json || {};
    return { providerRow, appRow, details };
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

  async function listRestaurants({ destinationSlug, status = 'active' } = {}) {
    await adminSeedService.ensureSeedData();
    const params = [];
    const conditions = [];

    if (status && status !== 'all') {
      params.push(status);
      conditions.push(`r.status = $${params.length}`);
    }
    if (destinationSlug) {
      params.push(destinationSlug);
      conditions.push(`d.slug = $${params.length}`);
    }

    const whereClause = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const res = await pool.query(
      `SELECT r.*, d.name_ar AS destination_name, d.slug AS destination_slug, p.name_ar AS provider_name
       FROM travora.restaurants r
       JOIN travora.destinations d ON d.id = r.destination_id
       LEFT JOIN travora.providers p ON p.id = r.provider_id
       ${whereClause}
       ORDER BY r.created_at DESC`,
      params
    );
    if (res.rows.length > 0 || destinationSlug) return res.rows;

    // Fallback: list all active restaurant partners directly from travora.providers
    const provRes = await pool.query(
      `SELECT p.id, p.id AS provider_id, p.name_ar, p.name_en, p.status, p.created_at,
              pa.details_json
       FROM travora.providers p
       JOIN travora.provider_category_assignments pca ON pca.provider_id = p.id
       LEFT JOIN LATERAL (
         SELECT details_json FROM travora.provider_applications
         WHERE provider_id = p.id ORDER BY submitted_at DESC LIMIT 1
       ) pa ON true
       WHERE pca.category_code = 'restaurant' AND p.status = 'active'
       ORDER BY p.created_at DESC`
    );
    return provRes.rows.map((row) => {
      const d = row.details_json || {};
      return {
        id: row.id,
        provider_id: row.provider_id,
        name_ar: row.name_ar,
        name_en: row.name_en,
        description_ar: d.descriptionAr || `تجربة طعام وضيافة فاخرة مقدمة من ${row.name_ar}.`,
        cuisine_ar: d.cuisineAr || 'مأكولات مصرية وعالمية فاخرة',
        address_ar: d.addressAr || 'القاهرة',
        destination_name: d.cityAr || d.addressAr || 'القاهرة',
        status: row.status,
      };
    });
  }

  async function getRestaurantDashboard({ providerId, userId } = {}) {
    await adminSeedService.ensureSeedData();
    await ensureReelsProviderColumns();

    const { providerRow, appRow, details } = await resolveProviderAndApplication({ providerId, userId });

    const restRes = providerRow
      ? await pool.query(
          `SELECT r.*, d.name_ar AS destination_name, d.slug AS destination_slug
           FROM travora.restaurants r
           JOIN travora.destinations d ON d.id = r.destination_id
           WHERE r.provider_id = $1
           ORDER BY r.created_at DESC`,
          [providerRow.id]
        )
      : { rows: [] };
    const restaurants = restRes.rows;

    const reelsRes = providerRow
      ? await pool.query(
          `SELECT * FROM travora.travel_reels WHERE provider_id = $1 ORDER BY created_at DESC`,
          [providerRow.id]
        )
      : { rows: [] };
    const reels = reelsRes.rows;

    const menuItems = Array.isArray(details.menuItems) ? details.menuItems : [];
    const reservations = Array.isArray(details.reservations) ? details.reservations : [];
    const offers = Array.isArray(details.offers) ? details.offers : [];
    const reviews = Array.isArray(details.reviews) ? details.reviews : [];
    const supportTickets = Array.isArray(details.supportTickets) ? details.supportTickets : [];

    const settings = {
      operationalStatus: details.settings?.operationalStatus || 'open',
      instantBooking: details.settings?.instantBooking ?? true,
      autoConfirm: details.settings?.autoConfirm ?? false,
      depositPercent: Number(details.settings?.depositPercent ?? 0),
      cancellationHours: Number(details.settings?.cancellationHours ?? restaurants[0]?.cancellation_hours ?? 12),
      tableTurnMinutes: Number(details.settings?.tableTurnMinutes ?? 90),
      notifyEmail: details.settings?.notifyEmail ?? true,
      notifyNewBooking: details.settings?.notifyNewBooking ?? true,
      notifyNewReview: details.settings?.notifyNewReview ?? true,
      dressCode: details.settings?.dressCode || 'Smart Casual',
    };

    const seatingCapacity = Number(details.seatingCapacity) || 0;
    const avgMealPriceEgp = Number(details.avgMealPriceEgp) || 0;
    const openingHours = details.openingHours || '12:00 ظهراً - 01:00 صباحاً';
    const cuisineAr = restaurants[0]?.cuisine_ar || details.cuisineAr || 'مأكولات فاخرة';
    const addressAr = restaurants[0]?.address_ar || details.addressAr || restaurants[0]?.destination_name || 'مصر';
    const phone = details.phone || providerRow?.support_phone || '';
    const descriptionAr = restaurants[0]?.description_ar || details.descriptionAr || '';

    const confirmedOrCompleted = reservations.filter((r) => r.status !== 'cancelled');
    const totalRevenueEgp = confirmedOrCompleted.reduce((sum, r) => sum + (Number(r.amountEgp) || 0), 0);
    const totalGuests = confirmedOrCompleted.reduce((sum, r) => sum + (Number(r.guestsCount) || 0), 0);
    const avgRating =
      reviews.length > 0
        ? Number((reviews.reduce((s, rv) => s + (Number(rv.rating) || 5), 0) / reviews.length).toFixed(1))
        : 0;
    const totalReelViews = reels.reduce((sum, rl) => sum + (Number(rl.views_count) || 0), 0);
    const totalReelLikes = reels.reduce((sum, rl) => sum + (Number(rl.likes_count) || 0), 0);

    return {
      provider: providerRow,
      application: appRow,
      restaurants,
      menuItems,
      reservations,
      reels,
      offers,
      reviews,
      supportTickets,
      settings,
      profile: {
        nameAr: providerRow?.name_ar || '',
        nameEn: providerRow?.name_en || '',
        cuisineAr,
        addressAr,
        openingHours,
        seatingCapacity,
        avgMealPriceEgp,
        phone,
        descriptionAr,
      },
      stats: {
        restaurantsCount: restaurants.length,
        seatingCapacity,
        avgMealPriceEgp,
        openingHours,
        cuisineAr,
        menuItemsCount: menuItems.length,
        reservationsCount: reservations.length,
        totalGuests,
        totalRevenueEgp,
        avgRating,
        reviewsCount: reviews.length,
        reelsCount: reels.length,
        totalReelViews,
        totalReelLikes,
        activeOffersCount: offers.filter((o) => o.active).length,
      },
    };
  }

  async function addMenuItem(payload = {}) {
    await adminSeedService.ensureSeedData();
    const {
      providerId,
      userId,
      nameAr,
      categoryAr = 'الأطباق الرئيسية الفاخرة',
      priceEgp = 450,
      seatingZone = 'الصالة الرئيسية والتراس',
      descriptionAr = '',
      prepMinutes = 20,
    } = payload;

    if (!nameAr || !String(nameAr).trim()) {
      throw new ApiError(400, 'VALIDATION_ERROR', 'يرجى إدخال اسم الطبق أو باقة الطعام.');
    }

    const { providerRow, appRow, details } = await resolveProviderAndApplication({ providerId, userId });
    if (!providerRow) throw new ApiError(404, 'PROVIDER_NOT_FOUND', 'حساب المطعم غير موجود.');

    const existingMenu = Array.isArray(details.menuItems) ? details.menuItems : [];
    const newItem = {
      id: `menu-${Date.now()}`,
      nameAr: String(nameAr).trim(),
      categoryAr: String(categoryAr).trim(),
      priceEgp: Math.max(10, Number(priceEgp) || 250),
      seatingZone: String(seatingZone).trim(),
      descriptionAr: String(descriptionAr || '').trim(),
      prepMinutes: Math.max(5, Number(prepMinutes) || 20),
      available: true,
      createdAt: new Date().toISOString(),
    };

    await saveApplicationDetails(providerRow, appRow, {
      ...details,
      menuItems: [newItem, ...existingMenu],
    });
    return newItem;
  }

  async function updateMenuItem(itemId, payload = {}) {
    const { providerId, userId, ...updates } = payload;
    const { providerRow, appRow, details } = await resolveProviderAndApplication({ providerId, userId });
    if (!providerRow) throw new ApiError(404, 'PROVIDER_NOT_FOUND', 'حساب المطعم غير موجود.');

    const existingMenu = Array.isArray(details.menuItems) ? details.menuItems : [];
    let updatedItem = null;
    const nextMenu = existingMenu.map((item) => {
      if (item.id !== itemId) return item;
      updatedItem = {
        ...item,
        ...(updates.nameAr !== undefined ? { nameAr: String(updates.nameAr).trim() } : {}),
        ...(updates.categoryAr !== undefined ? { categoryAr: String(updates.categoryAr).trim() } : {}),
        ...(updates.priceEgp !== undefined ? { priceEgp: Math.max(10, Number(updates.priceEgp) || item.priceEgp) } : {}),
        ...(updates.seatingZone !== undefined ? { seatingZone: String(updates.seatingZone).trim() } : {}),
        ...(updates.descriptionAr !== undefined ? { descriptionAr: String(updates.descriptionAr).trim() } : {}),
        ...(updates.available !== undefined ? { available: Boolean(updates.available) } : {}),
      };
      return updatedItem;
    });

    if (!updatedItem) throw new ApiError(404, 'ITEM_NOT_FOUND', 'الطبق غير موجود.');
    await saveApplicationDetails(providerRow, appRow, { ...details, menuItems: nextMenu });
    return updatedItem;
  }

  async function deleteMenuItem(itemId, { providerId, userId } = {}) {
    const { providerRow, appRow, details } = await resolveProviderAndApplication({ providerId, userId });
    if (!providerRow) throw new ApiError(404, 'PROVIDER_NOT_FOUND', 'حساب المطعم غير موجود.');

    const existingMenu = Array.isArray(details.menuItems) ? details.menuItems : [];
    const nextMenu = existingMenu.filter((item) => item.id !== itemId);
    await saveApplicationDetails(providerRow, appRow, { ...details, menuItems: nextMenu });
    return { deletedId: itemId };
  }

  async function addReservation(payload = {}) {
    const {
      providerId,
      userId,
      guestName,
      guestPhone = '',
      guestsCount = 2,
      reservationTime = '20:00 مساءً',
      reservationDate = new Date().toISOString().slice(0, 10),
      zone = 'الصالة الرئيسية',
      packageTitle = 'حجز طاولة عادي',
      amountEgp = 0,
      notes = '',
      status = 'confirmed',
    } = payload;

    if (!guestName || !String(guestName).trim()) {
      throw new ApiError(400, 'VALIDATION_ERROR', 'يرجى إدخال اسم العميل.');
    }

    const { providerRow, appRow, details } = await resolveProviderAndApplication({ providerId, userId });
    if (!providerRow) throw new ApiError(404, 'PROVIDER_NOT_FOUND', 'حساب المطعم غير موجود.');

    const existing = Array.isArray(details.reservations) ? details.reservations : [];
    const newRes = {
      id: `resv-${Date.now()}`,
      reference: `RES-${Math.floor(10000 + Math.random() * 90000)}`,
      guestName: String(guestName).trim(),
      guestPhone: String(guestPhone || '').trim(),
      guestsCount: Math.max(1, Number(guestsCount) || 2),
      reservationDate: String(reservationDate),
      reservationTime: String(reservationTime).trim(),
      zone: String(zone).trim(),
      packageTitle: String(packageTitle).trim(),
      amountEgp: Math.max(0, Number(amountEgp) || 0),
      notes: String(notes || '').trim(),
      status: ['pending', 'confirmed', 'completed', 'cancelled'].includes(status) ? status : 'confirmed',
      createdAt: new Date().toISOString(),
    };

    await saveApplicationDetails(providerRow, appRow, {
      ...details,
      reservations: [newRes, ...existing],
    });
    return newRes;
  }

  async function updateReservationStatus(resId, payload = {}) {
    const { providerId, userId, status } = payload;
    if (!['pending', 'confirmed', 'completed', 'cancelled'].includes(status)) {
      throw new ApiError(400, 'INVALID_STATUS', 'حالة الحجز غير صالحة.');
    }

    const { providerRow, appRow, details } = await resolveProviderAndApplication({ providerId, userId });
    if (!providerRow) throw new ApiError(404, 'PROVIDER_NOT_FOUND', 'حساب المطعم غير موجود.');

    const existing = Array.isArray(details.reservations) ? details.reservations : [];
    let updated = null;
    const next = existing.map((r) => {
      if (r.id !== resId) return r;
      updated = { ...r, status };
      return updated;
    });

    if (!updated) throw new ApiError(404, 'RESERVATION_NOT_FOUND', 'الحجز غير موجود.');
    await saveApplicationDetails(providerRow, appRow, { ...details, reservations: next });
    return updated;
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
      categoryAr = 'فخامة وضيافة',
      shortInfoAr,
      captionAr = '',
      tagsAr = 'مطاعم • عشاء فاخر • ضيافة',
      mediaKey = 'nile-dinner',
      videoUrl = '',
      assetId = null,
      durationSeconds = 20,
      estimatedBudgetEgp = 1200,
      bestTimeAr = '08:00 مساءً',
    } = payload;

    if (!titleAr || !String(titleAr).trim()) {
      throw new ApiError(400, 'VALIDATION_ERROR', 'يرجى إدخال عنوان الريل.');
    }

    const { providerRow } = await resolveProviderAndApplication({ providerId, userId });
    if (!providerRow) throw new ApiError(404, 'PROVIDER_NOT_FOUND', 'حساب المطعم غير موجود.');

    let asset = null;
    if (assetId) {
      const aRes = await pool.query(`SELECT * FROM travora.reel_media_assets WHERE id = $1 LIMIT 1`, [assetId]);
      asset = aRes.rows[0] || null;
    }

    const authorName = providerRow.name_ar || 'شريك ترافورا';
    const handleBase = slugify(providerRow.name_en || providerRow.code || 'restaurant').replace(/-/g, '_');
    const slug = `${slugify(titleAr)}-${crypto.randomBytes(3).toString('hex')}`;
    const cleanPlace = String(placeNameAr || authorName).trim();
    const cleanShort = String(shortInfoAr || `تجربة طعام مميزة في ${authorName}`).trim();
    const vibeKeywords = `${titleAr} ${cleanPlace} ${cityNameAr} ${categoryAr} ${tagsAr} ${captionAr} مطاعم طعام ضيافة`;

    const res = await pool.query(
      `INSERT INTO travora.travel_reels
         (provider_id, slug, author_name, author_handle, author_badge, title_ar, place_name_ar,
          city_slug, city_name_ar, category_ar, short_info_ar, caption_ar, tags_ar, vibe_keywords,
          media_key, video_url, asset_id, hls_url, thumbnail_url, processing_status, qualities_json,
          duration_seconds, rating, estimated_budget_egp, best_time_ar, status)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,$21::jsonb,$22,4.9,$23,$24,'published')
       RETURNING *`,
      [
        providerRow.id,
        slug,
        authorName,
        `@${handleBase}`,
        'شريك مطعم معتمد',
        String(titleAr).trim(),
        cleanPlace,
        String(citySlug).trim(),
        String(cityNameAr).trim(),
        String(categoryAr).trim(),
        cleanShort,
        String(captionAr || '').trim(),
        String(tagsAr || '').trim(),
        vibeKeywords,
        String(mediaKey || 'nile-dinner').trim(),
        asset?.stream_fallback_url || String(videoUrl || '').trim() || null,
        asset?.id || null,
        asset?.hls_master_url || null,
        asset?.thumbnail_url || null,
        asset?.status || 'ready',
        JSON.stringify(asset?.qualities_json || []),
        asset?.duration_seconds || Math.max(5, Math.min(120, Number(durationSeconds) || 20)),
        Math.max(50, Number(estimatedBudgetEgp) || 1200),
        String(bestTimeAr || '08:00 مساءً').trim(),
      ]
    );
    if (asset?.id && res.rows[0]?.id) {
      await pool.query(`UPDATE travora.reel_media_assets SET reel_id = $2 WHERE id = $1`, [asset.id, res.rows[0].id]);
    }
    return res.rows[0];
  }

  async function updateReel(reelId, payload = {}) {
    await ensureReelsProviderColumns();
    const {
      titleAr,
      shortInfoAr,
      captionAr,
      tagsAr,
      mediaKey,
      videoUrl,
      estimatedBudgetEgp,
      bestTimeAr,
      status,
    } = payload;

    const existingRes = await pool.query(`SELECT * FROM travora.travel_reels WHERE id = $1 LIMIT 1`, [reelId]);
    const existing = existingRes.rows[0];
    if (!existing) throw new ApiError(404, 'REEL_NOT_FOUND', 'الريل غير موجود.');

    const nextTitle = titleAr !== undefined ? String(titleAr).trim() : existing.title_ar;
    const nextShort = shortInfoAr !== undefined ? String(shortInfoAr).trim() : existing.short_info_ar;
    const nextCaption = captionAr !== undefined ? String(captionAr).trim() : existing.caption_ar;
    const nextTags = tagsAr !== undefined ? String(tagsAr).trim() : existing.tags_ar;
    const nextMedia = mediaKey !== undefined ? String(mediaKey).trim() : existing.media_key;
    const nextVideo = videoUrl !== undefined ? (String(videoUrl).trim() || null) : existing.video_url;
    const nextBudget = estimatedBudgetEgp !== undefined ? Math.max(50, Number(estimatedBudgetEgp) || existing.estimated_budget_egp) : existing.estimated_budget_egp;
    const nextBestTime = bestTimeAr !== undefined ? String(bestTimeAr).trim() : existing.best_time_ar;
    const nextStatus = status && ['published', 'hidden'].includes(status) ? status : existing.status;

    const res = await pool.query(
      `UPDATE travora.travel_reels
       SET title_ar = $2, short_info_ar = $3, caption_ar = $4, tags_ar = $5,
           media_key = $6, video_url = $7, estimated_budget_egp = $8, best_time_ar = $9, status = $10
       WHERE id = $1
       RETURNING *`,
      [reelId, nextTitle, nextShort, nextCaption, nextTags, nextMedia, nextVideo, nextBudget, nextBestTime, nextStatus]
    );
    return res.rows[0];
  }

  async function deleteReel(reelId) {
    await ensureReelsProviderColumns();
    const res = await pool.query(`DELETE FROM travora.travel_reels WHERE id = $1 RETURNING id`, [reelId]);
    if (!res.rows[0]) throw new ApiError(404, 'REEL_NOT_FOUND', 'الريل غير موجود.');
    return { deletedId: reelId };
  }

  async function addOffer(payload = {}) {
    const {
      providerId,
      userId,
      titleAr,
      code,
      discountType = 'percent',
      discountValue = 15,
      minSpendEgp = 500,
      validUntil = '',
      descriptionAr = '',
    } = payload;

    if (!titleAr || !String(titleAr).trim()) {
      throw new ApiError(400, 'VALIDATION_ERROR', 'يرجى إدخال عنوان العرض.');
    }

    const { providerRow, appRow, details } = await resolveProviderAndApplication({ providerId, userId });
    if (!providerRow) throw new ApiError(404, 'PROVIDER_NOT_FOUND', 'حساب المطعم غير موجود.');

    const existing = Array.isArray(details.offers) ? details.offers : [];
    const cleanCode = String(code || `TRV${Math.floor(100 + Math.random() * 900)}`)
      .trim()
      .toUpperCase();

    const newOffer = {
      id: `offer-${Date.now()}`,
      titleAr: String(titleAr).trim(),
      code: cleanCode,
      discountType: discountType === 'fixed' ? 'fixed' : 'percent',
      discountValue: Math.max(1, Number(discountValue) || 10),
      minSpendEgp: Math.max(0, Number(minSpendEgp) || 0),
      validUntil: String(validUntil || '').trim(),
      descriptionAr: String(descriptionAr || '').trim(),
      active: true,
      usageCount: 0,
      createdAt: new Date().toISOString(),
    };

    await saveApplicationDetails(providerRow, appRow, {
      ...details,
      offers: [newOffer, ...existing],
    });
    return newOffer;
  }

  async function updateOffer(offerId, payload = {}) {
    const { providerId, userId, ...updates } = payload;
    const { providerRow, appRow, details } = await resolveProviderAndApplication({ providerId, userId });
    if (!providerRow) throw new ApiError(404, 'PROVIDER_NOT_FOUND', 'حساب المطعم غير موجود.');

    const existing = Array.isArray(details.offers) ? details.offers : [];
    let updated = null;
    const next = existing.map((o) => {
      if (o.id !== offerId) return o;
      updated = {
        ...o,
        ...(updates.active !== undefined ? { active: Boolean(updates.active) } : {}),
        ...(updates.titleAr !== undefined ? { titleAr: String(updates.titleAr).trim() } : {}),
        ...(updates.discountValue !== undefined ? { discountValue: Math.max(1, Number(updates.discountValue) || o.discountValue) } : {}),
      };
      return updated;
    });
    if (!updated) throw new ApiError(404, 'OFFER_NOT_FOUND', 'العرض غير موجود.');
    await saveApplicationDetails(providerRow, appRow, { ...details, offers: next });
    return updated;
  }

  async function deleteOffer(offerId, { providerId, userId } = {}) {
    const { providerRow, appRow, details } = await resolveProviderAndApplication({ providerId, userId });
    if (!providerRow) throw new ApiError(404, 'PROVIDER_NOT_FOUND', 'حساب المطعم غير موجود.');

    const existing = Array.isArray(details.offers) ? details.offers : [];
    await saveApplicationDetails(providerRow, appRow, {
      ...details,
      offers: existing.filter((o) => o.id !== offerId),
    });
    return { deletedId: offerId };
  }

  async function replyToReview(reviewId, payload = {}) {
    const { providerId, userId, replyText } = payload;
    if (!replyText || !String(replyText).trim()) {
      throw new ApiError(400, 'VALIDATION_ERROR', 'يرجى كتابة نص الرد.');
    }

    const { providerRow, appRow, details } = await resolveProviderAndApplication({ providerId, userId });
    if (!providerRow) throw new ApiError(404, 'PROVIDER_NOT_FOUND', 'حساب المطعم غير موجود.');

    const existing = Array.isArray(details.reviews) ? details.reviews : [];
    let updated = null;
    const next = existing.map((rv) => {
      if (rv.id !== reviewId) return rv;
      updated = {
        ...rv,
        replyText: String(replyText).trim(),
        repliedAt: new Date().toISOString(),
      };
      return updated;
    });
    if (!updated) throw new ApiError(404, 'REVIEW_NOT_FOUND', 'التقييم غير موجود.');
    await saveApplicationDetails(providerRow, appRow, { ...details, reviews: next });
    return updated;
  }

  async function updateProfile(payload = {}) {
    const {
      providerId,
      userId,
      nameAr,
      nameEn,
      cuisineAr,
      addressAr,
      openingHours,
      seatingCapacity,
      avgMealPriceEgp,
      phone,
      descriptionAr,
    } = payload;

    const { providerRow, appRow, details } = await resolveProviderAndApplication({ providerId, userId });
    if (!providerRow) throw new ApiError(404, 'PROVIDER_NOT_FOUND', 'حساب المطعم غير موجود.');

    const nextNameAr = nameAr !== undefined && String(nameAr).trim() ? String(nameAr).trim() : providerRow.name_ar;
    const nextNameEn = nameEn !== undefined && String(nameEn).trim() ? String(nameEn).trim() : providerRow.name_en;

    await pool.query(
      `UPDATE travora.providers SET name_ar = $2, name_en = $3 WHERE id = $1`,
      [providerRow.id, nextNameAr, nextNameEn]
    );

    await pool.query(
      `UPDATE travora.restaurants
       SET name_ar = $2, name_en = $3,
           cuisine_ar = COALESCE($4, cuisine_ar),
           address_ar = COALESCE($5, address_ar),
           description_ar = COALESCE($6, description_ar)
       WHERE provider_id = $1`,
      [
        providerRow.id,
        nextNameAr,
        nextNameEn,
        cuisineAr !== undefined ? String(cuisineAr).trim() : null,
        addressAr !== undefined ? String(addressAr).trim() : null,
        descriptionAr !== undefined ? String(descriptionAr).trim() : null,
      ]
    );

    const updatedDetails = {
      ...details,
      ...(cuisineAr !== undefined ? { cuisineAr: String(cuisineAr).trim() } : {}),
      ...(addressAr !== undefined ? { addressAr: String(addressAr).trim() } : {}),
      ...(openingHours !== undefined ? { openingHours: String(openingHours).trim() } : {}),
      ...(seatingCapacity !== undefined ? { seatingCapacity: Math.max(0, Number(seatingCapacity) || 0) } : {}),
      ...(avgMealPriceEgp !== undefined ? { avgMealPriceEgp: Math.max(0, Number(avgMealPriceEgp) || 0) } : {}),
      ...(phone !== undefined ? { phone: String(phone).trim() } : {}),
      ...(descriptionAr !== undefined ? { descriptionAr: String(descriptionAr).trim() } : {}),
    };

    await saveApplicationDetails(providerRow, appRow, updatedDetails);
    return { nameAr: nextNameAr, nameEn: nextNameEn, ...updatedDetails };
  }

  async function updateSettings(payload = {}) {
    const { providerId, userId, ...incoming } = payload;
    const { providerRow, appRow, details } = await resolveProviderAndApplication({ providerId, userId });
    if (!providerRow) throw new ApiError(404, 'PROVIDER_NOT_FOUND', 'حساب المطعم غير موجود.');

    const nextSettings = {
      ...(details.settings || {}),
      ...incoming,
    };

    if (incoming.cancellationHours !== undefined) {
      await pool.query(
        `UPDATE travora.restaurants SET cancellation_hours = $2 WHERE provider_id = $1`,
        [providerRow.id, Math.max(0, Number(incoming.cancellationHours) || 12)]
      );
    }

    await saveApplicationDetails(providerRow, appRow, {
      ...details,
      settings: nextSettings,
    });
    return nextSettings;
  }

  async function createSupportTicket(payload = {}) {
    const { providerId, userId, subject, category = 'general', priority = 'normal', message } = payload;
    if (!subject || !String(subject).trim() || !message || !String(message).trim()) {
      throw new ApiError(400, 'VALIDATION_ERROR', 'يرجى إدخال عنوان التذكرة وتفاصيل الرسالة.');
    }

    const { providerRow, appRow, details } = await resolveProviderAndApplication({ providerId, userId });
    if (!providerRow) throw new ApiError(404, 'PROVIDER_NOT_FOUND', 'حساب المطعم غير موجود.');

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

    await saveApplicationDetails(providerRow, appRow, {
      ...details,
      supportTickets: [ticket, ...existing],
    });
    return ticket;
  }

  async function createDraftRestaurantForProvider(client, { providerId, destination, cleanNameAr, cleanNameEn, details = {} }) {
    if (!destination) return null;
    const itemSlug = `${slugify(cleanNameEn || cleanNameAr)}-${crypto.randomBytes(2).toString('hex')}`;
    const descAr = String(details.descriptionAr || `تجربة طعام وضيافة مقدمة من ${cleanNameAr} في ${destination.name_ar}.`).trim();
    const addressAr = String(details.addressAr || destination.name_ar || 'مصر').trim();
    const cuisineAr = String(details.cuisineAr || 'مأكولات مصرية وعالمية فاخرة').trim();

    const res = await client.query(
      `INSERT INTO travora.restaurants
         (destination_id, provider_id, slug, name_ar, name_en, description_ar, description_en, cuisine_ar, cuisine_en, address_ar, address_en, timezone, latitude, longitude, currency, cancellation_hours, status)
       VALUES ($1, $2, $3, $4, $5, $6, $5, $7, $7, $8, $8, 'Africa/Cairo', $9, $10, 'EGP', 12, 'draft')
       RETURNING *`,
      [
        destination.id,
        providerId,
        itemSlug,
        cleanNameAr,
        cleanNameEn,
        descAr,
        cuisineAr,
        addressAr,
        destination.latitude || 30.0444,
        destination.longitude || 31.2357,
      ]
    );
    return res.rows[0];
  }

  async function updateRestaurantStatus(restaurantId, status) {
    if (!['draft', 'active', 'archived'].includes(status)) {
      throw new ApiError(400, 'INVALID_STATUS', 'حالة المطعم غير صالحة.');
    }
    const res = await pool.query(
      `UPDATE travora.restaurants SET status = $2 WHERE id = $1 RETURNING *`,
      [restaurantId, status]
    );
    if (!res.rows[0]) {
      throw new ApiError(404, 'RESTAURANT_NOT_FOUND', 'المطعم غير موجود.');
    }
    return res.rows[0];
  }

  return {
    listRestaurants,
    getRestaurantDashboard,
    addMenuItem,
    updateMenuItem,
    deleteMenuItem,
    addReservation,
    updateReservationStatus,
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
    createDraftRestaurantForProvider,
    updateRestaurantStatus,
  };
}

module.exports = createRestaurantProviderService;
