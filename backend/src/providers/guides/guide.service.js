const crypto = require('crypto');
const ApiError = require('../../shared/utils/ApiError');
const { slugify } = require('../../shared/utils/slugify');
const createAdminSeedService = require('../../modules/admin/services/adminSeed.service');

function createGuideProviderService(pool) {
  const adminSeedService = createAdminSeedService(pool);
  let reelsMetaReady = false;

  async function ensureReelsProviderColumns() {
    if (reelsMetaReady) return;
    await pool.query(`
      CREATE TABLE IF NOT EXISTS travora.travel_reels (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        slug TEXT UNIQUE NOT NULL,
        author_name TEXT NOT NULL,
        author_handle TEXT NOT NULL DEFAULT '@travora_guide',
        author_badge TEXT NOT NULL DEFAULT 'مرشد سياحي معتمد',
        title_ar TEXT NOT NULL,
        place_name_ar TEXT NOT NULL,
        city_slug TEXT NOT NULL DEFAULT 'cairo',
        city_name_ar TEXT NOT NULL DEFAULT 'القاهرة',
        category_ar TEXT NOT NULL DEFAULT 'آثار وحضارة',
        short_info_ar TEXT NOT NULL,
        caption_ar TEXT NOT NULL DEFAULT '',
        tags_ar TEXT NOT NULL DEFAULT '',
        vibe_keywords TEXT NOT NULL DEFAULT '',
        media_key TEXT NOT NULL DEFAULT 'pyramids',
        duration_seconds INT NOT NULL DEFAULT 18,
        rating NUMERIC(3,1) NOT NULL DEFAULT 4.9,
        estimated_budget_egp INT NOT NULL DEFAULT 2200,
        best_time_ar TEXT NOT NULL DEFAULT '09:00 صباحاً',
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
         WHERE pca.category_code = 'guide'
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

  async function listGuides({ destinationSlug, status = 'active' } = {}) {
    await adminSeedService.ensureSeedData();
    const params = [];
    const conditions = [];

    if (status && status !== 'all') {
      params.push(status);
      conditions.push(`g.status = $${params.length}`);
    }
    if (destinationSlug) {
      params.push(destinationSlug);
      conditions.push(`d.slug = $${params.length}`);
    }

    const whereClause = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const res = await pool.query(
      `SELECT g.*, d.name_ar AS destination_name, d.slug AS destination_slug, p.name_ar AS provider_name
       FROM travora.guide_profiles g
       JOIN travora.destinations d ON d.id = g.destination_id
       LEFT JOIN travora.providers p ON p.id = g.provider_id
       ${whereClause}
       ORDER BY g.created_at DESC`,
      params
    );
    if (res.rows.length > 0 || destinationSlug) return res.rows;

    // Fallback: list all active tour guide partners directly from travora.providers
    const provRes = await pool.query(
      `SELECT p.id, p.id AS provider_id, p.name_ar, p.name_en, p.status, p.created_at,
              pa.registration_reference, pa.details_json
       FROM travora.providers p
       JOIN travora.provider_category_assignments pca ON pca.provider_id = p.id
       LEFT JOIN LATERAL (
         SELECT registration_reference, details_json FROM travora.provider_applications
         WHERE provider_id = p.id ORDER BY submitted_at DESC LIMIT 1
       ) pa ON true
       WHERE pca.category_code = 'guide' AND p.status = 'active'
       ORDER BY p.created_at DESC`
    );
    return provRes.rows.map((row) => {
      const d = row.details_json || {};
      return {
        id: row.id,
        provider_id: row.provider_id,
        name_ar: row.name_ar,
        name_en: row.name_en,
        bio_ar: d.descriptionAr || `مرشد سياحي معتمد ومُرخص في ${d.cityAr || 'مصر'}.`,
        license_reference: row.registration_reference || 'مرخّص',
        destination_name: d.cityAr || 'القاهرة والجيزة',
        status: row.status,
      };
    });
  }

  async function getGuideDashboard({ providerId, userId } = {}) {
    await adminSeedService.ensureSeedData();
    await ensureReelsProviderColumns();

    const { providerRow, appRow, details } = await resolveProviderAndApplication({ providerId, userId });

    const guidesRes = providerRow
      ? await pool.query(
          `SELECT g.*, d.name_ar AS destination_name, d.slug AS destination_slug
           FROM travora.guide_profiles g
           JOIN travora.destinations d ON d.id = g.destination_id
           WHERE g.provider_id = $1
           ORDER BY g.created_at DESC`,
          [providerRow.id]
        )
      : { rows: [] };
    const guides = guidesRes.rows;

    const reelsRes = providerRow
      ? await pool.query(
          `SELECT * FROM travora.travel_reels WHERE provider_id = $1 ORDER BY created_at DESC`,
          [providerRow.id]
        )
      : { rows: [] };
    const reels = reelsRes.rows;

    const tours = Array.isArray(details.tours) ? details.tours : [];
    const bookings = Array.isArray(details.guideBookings) ? details.guideBookings : [];
    const schedule = Array.isArray(details.scheduleSlots) ? details.scheduleSlots : [];
    const reviews = Array.isArray(details.reviews) ? details.reviews : [];
    const messages = Array.isArray(details.messages) ? details.messages : [];
    const supportTickets = Array.isArray(details.supportTickets) ? details.supportTickets : [];

    const languages = Array.isArray(details.languages) ? details.languages : [];
    const specialties = Array.isArray(details.specialties) ? details.specialties : [];

    const settings = {
      availabilityStatus: details.settings?.availabilityStatus || 'available',
      instantBooking: details.settings?.instantBooking ?? true,
      autoConfirm: details.settings?.autoConfirm ?? false,
      cancellationHours: Number(details.settings?.cancellationHours ?? guides[0]?.cancellation_hours ?? 24),
      maxDailyTours: Number(details.settings?.maxDailyTours ?? 2),
      notifyEmail: details.settings?.notifyEmail ?? true,
      notifyNewBooking: details.settings?.notifyNewBooking ?? true,
      notifyMessages: details.settings?.notifyMessages ?? true,
    };

    const experienceYears = Number(details.experienceYears) || 0;
    const dailyRateEgp = Number(details.dailyRateEgp) || 0;
    const licenseReference = guides[0]?.license_reference || appRow?.registration_reference || 'غير محدد';
    const cityAr = details.cityAr || guides[0]?.destination_name || 'القاهرة والجيزة';
    const bioAr = guides[0]?.bio_ar || details.descriptionAr || '';
    const phone = details.phone || '';

    const activeBookings = bookings.filter((b) => b.status !== 'cancelled');
    const upcomingCount = bookings.filter((b) => b.status === 'confirmed' || b.status === 'pending').length;
    const totalRevenueEgp = activeBookings.reduce((sum, b) => sum + (Number(b.amountEgp) || 0), 0);
    const totalTravelers = activeBookings.reduce((sum, b) => sum + (Number(b.guestsCount) || 0), 0);
    const avgRating =
      reviews.length > 0
        ? Number((reviews.reduce((s, rv) => s + (Number(rv.rating) || 5), 0) / reviews.length).toFixed(1))
        : 0;

    return {
      provider: providerRow,
      application: appRow,
      guides,
      tours,
      bookings,
      reels,
      schedule,
      reviews,
      messages,
      supportTickets,
      settings,
      profile: {
        nameAr: providerRow?.name_ar || '',
        nameEn: providerRow?.name_en || '',
        licenseReference,
        cityAr,
        languages: languages.join(' • '),
        specialties: specialties.join(' • '),
        experienceYears,
        dailyRateEgp,
        phone,
        bioAr,
      },
      stats: {
        guidesCount: guides.length,
        toursCount: tours.length,
        bookingsCount: bookings.length,
        upcomingCount,
        totalTravelers,
        languages,
        specialties,
        experienceYears,
        dailyRateEgp,
        licenseReference,
        totalRevenueEgp,
        avgRating,
        reviewsCount: reviews.length,
        reelsCount: reels.length,
        totalReelViews: reels.reduce((s, r) => s + (Number(r.views_count) || 0), 0),
        unreadMessagesCount: messages.filter((m) => !m.read).length,
      },
    };
  }

  async function addGuidedTour(payload = {}) {
    await adminSeedService.ensureSeedData();
    const {
      providerId,
      userId,
      titleAr,
      cityAr = 'القاهرة والجيزة',
      durationHours = 5,
      languages = 'العربية • الإنجليزية',
      maxGroupSize = 6,
      pricePerDayEgp = 3000,
      meetingPoint = 'نقطة التجمع الرئيسية بالمعلم السياحي',
      descriptionAr = '',
    } = payload;

    if (!titleAr || !String(titleAr).trim()) {
      throw new ApiError(400, 'VALIDATION_ERROR', 'يرجى إدخال عنوان الجولة السياحية.');
    }

    const { providerRow, appRow, details } = await resolveProviderAndApplication({ providerId, userId });
    if (!providerRow) throw new ApiError(404, 'PROVIDER_NOT_FOUND', 'حساب المرشد السياحي غير موجود.');

    const existingTours = Array.isArray(details.tours) ? details.tours : [];
    const newTour = {
      id: `tour-${Date.now()}`,
      titleAr: String(titleAr).trim(),
      cityAr: String(cityAr).trim(),
      durationHours: Math.max(1, Number(durationHours) || 4),
      languages: String(languages).trim(),
      maxGroupSize: Math.max(1, Number(maxGroupSize) || 6),
      pricePerDayEgp: Math.max(200, Number(pricePerDayEgp) || 2800),
      meetingPoint: String(meetingPoint).trim(),
      descriptionAr: String(descriptionAr || '').trim(),
      status: 'active',
      createdAt: new Date().toISOString(),
    };

    await saveApplicationDetails(providerRow, appRow, { ...details, tours: [newTour, ...existingTours] });
    return newTour;
  }

  async function updateGuidedTour(tourId, payload = {}) {
    const { providerId, userId, ...updates } = payload;
    const { providerRow, appRow, details } = await resolveProviderAndApplication({ providerId, userId });
    if (!providerRow) throw new ApiError(404, 'PROVIDER_NOT_FOUND', 'حساب المرشد غير موجود.');

    const existing = Array.isArray(details.tours) ? details.tours : [];
    let updated = null;
    const next = existing.map((t) => {
      if (t.id !== tourId) return t;
      updated = {
        ...t,
        ...(updates.titleAr !== undefined ? { titleAr: String(updates.titleAr).trim() } : {}),
        ...(updates.cityAr !== undefined ? { cityAr: String(updates.cityAr).trim() } : {}),
        ...(updates.durationHours !== undefined ? { durationHours: Math.max(1, Number(updates.durationHours) || t.durationHours) } : {}),
        ...(updates.languages !== undefined ? { languages: String(updates.languages).trim() } : {}),
        ...(updates.maxGroupSize !== undefined ? { maxGroupSize: Math.max(1, Number(updates.maxGroupSize) || t.maxGroupSize) } : {}),
        ...(updates.pricePerDayEgp !== undefined ? { pricePerDayEgp: Math.max(100, Number(updates.pricePerDayEgp) || t.pricePerDayEgp) } : {}),
        ...(updates.meetingPoint !== undefined ? { meetingPoint: String(updates.meetingPoint).trim() } : {}),
        ...(updates.descriptionAr !== undefined ? { descriptionAr: String(updates.descriptionAr).trim() } : {}),
        ...(updates.status !== undefined ? { status: updates.status === 'paused' ? 'paused' : 'active' } : {}),
      };
      return updated;
    });
    if (!updated) throw new ApiError(404, 'TOUR_NOT_FOUND', 'الجولة غير موجودة.');
    await saveApplicationDetails(providerRow, appRow, { ...details, tours: next });
    return updated;
  }

  async function deleteGuidedTour(tourId, { providerId, userId } = {}) {
    const { providerRow, appRow, details } = await resolveProviderAndApplication({ providerId, userId });
    if (!providerRow) throw new ApiError(404, 'PROVIDER_NOT_FOUND', 'حساب المرشد غير موجود.');

    const existing = Array.isArray(details.tours) ? details.tours : [];
    await saveApplicationDetails(providerRow, appRow, { ...details, tours: existing.filter((t) => t.id !== tourId) });
    return { deletedId: tourId };
  }

  async function addBooking(payload = {}) {
    const {
      providerId,
      userId,
      travelerName,
      travelerPhone = '',
      tourTitle = 'جولة إرشادية خاصة',
      tourDate = new Date().toISOString().slice(0, 10),
      tourTime = '09:00 صباحاً',
      language = 'العربية والإنجليزية',
      guestsCount = 2,
      amountEgp = 2500,
      status = 'confirmed',
    } = payload;

    if (!travelerName || !String(travelerName).trim()) {
      throw new ApiError(400, 'VALIDATION_ERROR', 'يرجى إدخال اسم المسافر أو المجموعة.');
    }

    const { providerRow, appRow, details } = await resolveProviderAndApplication({ providerId, userId });
    if (!providerRow) throw new ApiError(404, 'PROVIDER_NOT_FOUND', 'حساب المرشد غير موجود.');

    const existing = Array.isArray(details.guideBookings) ? details.guideBookings : [];
    const newBooking = {
      id: `gb-${Date.now()}`,
      reference: `GDE-${Math.floor(1000 + Math.random() * 9000)}`,
      travelerName: String(travelerName).trim(),
      travelerPhone: String(travelerPhone || '').trim(),
      tourTitle: String(tourTitle).trim(),
      tourDate: String(tourDate).trim(),
      tourTime: String(tourTime).trim(),
      language: String(language).trim(),
      guestsCount: Math.max(1, Number(guestsCount) || 2),
      amountEgp: Math.max(0, Number(amountEgp) || 0),
      status: ['pending', 'confirmed', 'completed', 'cancelled'].includes(status) ? status : 'confirmed',
      createdAt: new Date().toISOString(),
    };

    await saveApplicationDetails(providerRow, appRow, { ...details, guideBookings: [newBooking, ...existing] });
    return newBooking;
  }

  async function updateBookingStatus(bookingId, payload = {}) {
    const { providerId, userId, status } = payload;
    if (!['pending', 'confirmed', 'completed', 'cancelled'].includes(status)) {
      throw new ApiError(400, 'INVALID_STATUS', 'حالة الحجز غير صالحة.');
    }
    const { providerRow, appRow, details } = await resolveProviderAndApplication({ providerId, userId });
    if (!providerRow) throw new ApiError(404, 'PROVIDER_NOT_FOUND', 'حساب المرشد غير موجود.');

    const existing = Array.isArray(details.guideBookings) ? details.guideBookings : [];
    let updated = null;
    const next = existing.map((b) => {
      if (b.id !== bookingId) return b;
      updated = { ...b, status };
      return updated;
    });
    if (!updated) throw new ApiError(404, 'BOOKING_NOT_FOUND', 'الحجز غير موجود.');
    await saveApplicationDetails(providerRow, appRow, { ...details, guideBookings: next });
    return updated;
  }

  async function createReel(payload = {}) {
    await ensureReelsProviderColumns();
    const {
      providerId,
      userId,
      titleAr,
      placeNameAr,
      citySlug = 'giza',
      cityNameAr = 'الجيزة',
      categoryAr = 'آثار وحضارة',
      shortInfoAr,
      tagsAr = 'آثار • مرشد سياحي • تاريخ • جولات',
      mediaKey = 'pyramids',
      videoUrl = '',
      assetId = null,
      durationSeconds = 20,
      estimatedBudgetEgp = 2500,
      bestTimeAr = '09:00 صباحاً',
    } = payload;

    if (!titleAr || !String(titleAr).trim()) {
      throw new ApiError(400, 'VALIDATION_ERROR', 'يرجى إدخال عنوان الريل.');
    }

    const { providerRow } = await resolveProviderAndApplication({ providerId, userId });
    if (!providerRow) throw new ApiError(404, 'PROVIDER_NOT_FOUND', 'حساب المرشد غير موجود.');

    let asset = null;
    if (assetId) {
      const aRes = await pool.query(`SELECT * FROM travora.reel_media_assets WHERE id = $1 LIMIT 1`, [assetId]);
      asset = aRes.rows[0] || null;
    }

    const authorName = providerRow.name_ar || 'مرشد ترافورا';
    const handleBase = slugify(providerRow.name_en || providerRow.code || 'guide').replace(/-/g, '_');
    const slug = `${slugify(titleAr)}-${crypto.randomBytes(3).toString('hex')}`;
    const cleanPlace = String(placeNameAr || authorName).trim();
    const cleanShort = String(shortInfoAr || `جولة إرشادية مميزة مع ${authorName}`).trim();
    const vibeKeywords = `${titleAr} ${cleanPlace} ${cityNameAr} ${categoryAr} ${tagsAr} مرشد سياحي آثار حضارة`;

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
        'مرشد سياحي معتمد',
        String(titleAr).trim(),
        cleanPlace,
        String(citySlug).trim(),
        String(cityNameAr).trim(),
        String(categoryAr).trim(),
        cleanShort,
        String(tagsAr || '').trim(),
        vibeKeywords,
        String(mediaKey || 'pyramids').trim(),
        asset?.stream_fallback_url || String(videoUrl || '').trim() || null,
        asset?.id || null,
        asset?.hls_master_url || null,
        asset?.thumbnail_url || null,
        asset?.status || 'ready',
        JSON.stringify(asset?.qualities_json || []),
        asset?.duration_seconds || Math.max(5, Math.min(120, Number(durationSeconds) || 20)),
        Math.max(100, Number(estimatedBudgetEgp) || 2500),
        String(bestTimeAr || '09:00 صباحاً').trim(),
      ]
    );
    if (asset?.id && res.rows[0]?.id) {
      await pool.query(`UPDATE travora.reel_media_assets SET reel_id = $2 WHERE id = $1`, [asset.id, res.rows[0].id]);
    }
    return res.rows[0];
  }

  async function updateReel(reelId, payload = {}) {
    await ensureReelsProviderColumns();
    const existingRes = await pool.query(`SELECT * FROM travora.travel_reels WHERE id = $1 LIMIT 1`, [reelId]);
    const existing = existingRes.rows[0];
    if (!existing) throw new ApiError(404, 'REEL_NOT_FOUND', 'الريل غير موجود.');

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
    return res.rows[0];
  }

  async function deleteReel(reelId) {
    await ensureReelsProviderColumns();
    const res = await pool.query(`DELETE FROM travora.travel_reels WHERE id = $1 RETURNING id`, [reelId]);
    if (!res.rows[0]) throw new ApiError(404, 'REEL_NOT_FOUND', 'الريل غير موجود.');
    return { deletedId: reelId };
  }

  async function addScheduleSlot(payload = {}) {
    const { providerId, userId, date, timeRange = '08:00 ص - 04:00 م', slotType = 'available', note = '' } = payload;
    if (!date) throw new ApiError(400, 'VALIDATION_ERROR', 'يرجى تحديد التاريخ.');

    const { providerRow, appRow, details } = await resolveProviderAndApplication({ providerId, userId });
    if (!providerRow) throw new ApiError(404, 'PROVIDER_NOT_FOUND', 'حساب المرشد غير موجود.');

    const existing = Array.isArray(details.scheduleSlots) ? details.scheduleSlots : [];
    const slot = {
      id: `slot-${Date.now()}`,
      date: String(date),
      timeRange: String(timeRange).trim(),
      slotType: ['available', 'booked', 'off'].includes(slotType) ? slotType : 'available',
      note: String(note || '').trim(),
    };
    await saveApplicationDetails(providerRow, appRow, { ...details, scheduleSlots: [slot, ...existing] });
    return slot;
  }

  async function deleteScheduleSlot(slotId, { providerId, userId } = {}) {
    const { providerRow, appRow, details } = await resolveProviderAndApplication({ providerId, userId });
    if (!providerRow) throw new ApiError(404, 'PROVIDER_NOT_FOUND', 'حساب المرشد غير موجود.');

    const existing = Array.isArray(details.scheduleSlots) ? details.scheduleSlots : [];
    await saveApplicationDetails(providerRow, appRow, { ...details, scheduleSlots: existing.filter((s) => s.id !== slotId) });
    return { deletedId: slotId };
  }

  async function replyToReview(reviewId, payload = {}) {
    const { providerId, userId, replyText } = payload;
    if (!replyText || !String(replyText).trim()) {
      throw new ApiError(400, 'VALIDATION_ERROR', 'يرجى كتابة نص الرد.');
    }
    const { providerRow, appRow, details } = await resolveProviderAndApplication({ providerId, userId });
    if (!providerRow) throw new ApiError(404, 'PROVIDER_NOT_FOUND', 'حساب المرشد غير موجود.');

    const existing = Array.isArray(details.reviews) ? details.reviews : [];
    let updated = null;
    const next = existing.map((rv) => {
      if (rv.id !== reviewId) return rv;
      updated = { ...rv, replyText: String(replyText).trim(), repliedAt: new Date().toISOString() };
      return updated;
    });
    if (!updated) throw new ApiError(404, 'REVIEW_NOT_FOUND', 'التقييم غير موجود.');
    await saveApplicationDetails(providerRow, appRow, { ...details, reviews: next });
    return updated;
  }

  async function addMessage(payload = {}) {
    const { providerId, userId, recipientName, subject, body } = payload;
    if (!recipientName || !body) {
      throw new ApiError(400, 'VALIDATION_ERROR', 'يرجى إدخال اسم المستلم ونص الرسالة.');
    }
    const { providerRow, appRow, details } = await resolveProviderAndApplication({ providerId, userId });
    if (!providerRow) throw new ApiError(404, 'PROVIDER_NOT_FOUND', 'حساب المرشد غير موجود.');

    const existing = Array.isArray(details.messages) ? details.messages : [];
    const msg = {
      id: `msg-${Date.now()}`,
      recipientName: String(recipientName).trim(),
      subject: String(subject || 'تحديث حول الجولة السياحية').trim(),
      body: String(body).trim(),
      read: true,
      direction: 'outgoing',
      createdAt: new Date().toISOString(),
    };
    await saveApplicationDetails(providerRow, appRow, { ...details, messages: [msg, ...existing] });
    return msg;
  }

  async function updateProfile(payload = {}) {
    const {
      providerId,
      userId,
      nameAr,
      nameEn,
      licenseReference,
      cityAr,
      languages,
      specialties,
      experienceYears,
      dailyRateEgp,
      phone,
      bioAr,
    } = payload;

    const { providerRow, appRow, details } = await resolveProviderAndApplication({ providerId, userId });
    if (!providerRow) throw new ApiError(404, 'PROVIDER_NOT_FOUND', 'حساب المرشد غير موجود.');

    const nextNameAr = nameAr !== undefined && String(nameAr).trim() ? String(nameAr).trim() : providerRow.name_ar;
    const nextNameEn = nameEn !== undefined && String(nameEn).trim() ? String(nameEn).trim() : providerRow.name_en;

    await pool.query(`UPDATE travora.providers SET name_ar = $2, name_en = $3 WHERE id = $1`, [
      providerRow.id,
      nextNameAr,
      nextNameEn,
    ]);

    await pool.query(
      `UPDATE travora.guide_profiles
       SET name_ar = $2, name_en = $3,
           license_reference = COALESCE($4, license_reference),
           bio_ar = COALESCE($5, bio_ar)
       WHERE provider_id = $1`,
      [
        providerRow.id,
        nextNameAr,
        nextNameEn,
        licenseReference !== undefined ? String(licenseReference).trim() : null,
        bioAr !== undefined ? String(bioAr).trim() : null,
      ]
    );

    const parseList = (v) =>
      Array.isArray(v)
        ? v
        : String(v || '')
            .split(/[•,،]/)
            .map((s) => s.trim())
            .filter(Boolean);

    const updatedDetails = {
      ...details,
      ...(cityAr !== undefined ? { cityAr: String(cityAr).trim() } : {}),
      ...(languages !== undefined ? { languages: parseList(languages) } : {}),
      ...(specialties !== undefined ? { specialties: parseList(specialties) } : {}),
      ...(experienceYears !== undefined ? { experienceYears: Math.max(0, Number(experienceYears) || 0) } : {}),
      ...(dailyRateEgp !== undefined ? { dailyRateEgp: Math.max(0, Number(dailyRateEgp) || 0) } : {}),
      ...(phone !== undefined ? { phone: String(phone).trim() } : {}),
      ...(bioAr !== undefined ? { descriptionAr: String(bioAr).trim() } : {}),
    };

    await saveApplicationDetails(providerRow, appRow, updatedDetails);
    return { nameAr: nextNameAr, nameEn: nextNameEn, ...updatedDetails };
  }

  async function updateSettings(payload = {}) {
    const { providerId, userId, ...incoming } = payload;
    const { providerRow, appRow, details } = await resolveProviderAndApplication({ providerId, userId });
    if (!providerRow) throw new ApiError(404, 'PROVIDER_NOT_FOUND', 'حساب المرشد غير موجود.');

    const nextSettings = { ...(details.settings || {}), ...incoming };
    if (incoming.cancellationHours !== undefined) {
      await pool.query(`UPDATE travora.guide_profiles SET cancellation_hours = $2 WHERE provider_id = $1`, [
        providerRow.id,
        Math.max(0, Number(incoming.cancellationHours) || 24),
      ]);
    }
    await saveApplicationDetails(providerRow, appRow, { ...details, settings: nextSettings });
    return nextSettings;
  }

  async function createSupportTicket(payload = {}) {
    const { providerId, userId, subject, category = 'bookings', priority = 'normal', message } = payload;
    if (!subject || !message) {
      throw new ApiError(400, 'VALIDATION_ERROR', 'يرجى إدخال عنوان التذكرة وتفاصيلها.');
    }
    const { providerRow, appRow, details } = await resolveProviderAndApplication({ providerId, userId });
    if (!providerRow) throw new ApiError(404, 'PROVIDER_NOT_FOUND', 'حساب المرشد غير موجود.');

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

  async function createDraftGuideForProvider(client, { providerId, destination, cleanNameAr, cleanNameEn, regRef, details = {} }) {
    if (!destination) return null;
    const itemSlug = `${slugify(cleanNameEn || cleanNameAr)}-${crypto.randomBytes(2).toString('hex')}`;
    const descAr = String(details.descriptionAr || `مرشد سياحي مرخص في ${destination.name_ar}.`).trim();

    const res = await client.query(
      `INSERT INTO travora.guide_profiles
         (provider_id, destination_id, slug, name_ar, name_en, bio_ar, bio_en, license_reference, currency, cancellation_hours, status)
       VALUES ($1, $2, $3, $4, $5, $6, $5, $7, 'EGP', 24, 'draft')
       RETURNING *`,
      [providerId, destination.id, itemSlug, cleanNameAr, cleanNameEn, descAr, regRef]
    );
    return res.rows[0];
  }

  async function updateGuideStatus(guideId, status) {
    if (!['draft', 'active', 'archived'].includes(status)) {
      throw new ApiError(400, 'INVALID_STATUS', 'حالة المرشد السياحي غير صالحة.');
    }
    const res = await pool.query(
      `UPDATE travora.guide_profiles SET status = $2 WHERE id = $1 RETURNING *`,
      [guideId, status]
    );
    if (!res.rows[0]) {
      throw new ApiError(404, 'GUIDE_NOT_FOUND', 'ملف المرشد السياحي غير موجود.');
    }
    return res.rows[0];
  }

  return {
    listGuides,
    getGuideDashboard,
    addGuidedTour,
    updateGuidedTour,
    deleteGuidedTour,
    addBooking,
    updateBookingStatus,
    createReel,
    updateReel,
    deleteReel,
    addScheduleSlot,
    deleteScheduleSlot,
    replyToReview,
    addMessage,
    updateProfile,
    updateSettings,
    createSupportTicket,
    createDraftGuideForProvider,
    updateGuideStatus,
  };
}

module.exports = createGuideProviderService;
