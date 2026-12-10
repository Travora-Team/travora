const crypto = require('crypto');
const ApiError = require('../../shared/utils/ApiError');
const createAdminSeedService = require('../admin/services/adminSeed.service');
const {
  buildTfidfCorpus,
  vectorizeTextWithIdf,
  cosineSimilarity,
  getSharedTopTerms,
  buildUserPreferenceVector,
  inferPersonaAndCategories,
} = require('./tfidfEngine');

const SEED_REELS = [
  {
    slug: 'giza-pyramids-golden-sunset',
    author_name: 'كريم المنصوري',
    author_handle: '@kareem_travels',
    author_badge: 'مسافر موثق',
    title_ar: 'سحر الغروب أمام أهرامات الجيزة وأبو الهول',
    place_name_ar: 'هضبة أهرامات الجيزة العظيمة',
    city_slug: 'giza',
    city_name_ar: 'الجيزة',
    category_ar: 'آثار وحضارة',
    short_info_ar: 'إحدى عجائب العالم السبع القديمة — أفضل وقت للتصوير والركوب البانورامي قبل الغروب بساعة.',
    caption_ar: 'تجربة لا تُنسى بين أهرامات خوفو وخفرع ومنقرع مع مرشد أثري خاص يشرح أسرار البناء الفرعوني.',
    tags_ar: 'آثار • أهرامات • تاريخ فرعوني • تصوير • مغامرة • جيزة',
    vibe_keywords: 'آثار فرعونية حضارة معابد متاحف تاريخ مرشد سياحي أهرامات جيزة تصوير',
    media_key: 'pyramids',
    duration_seconds: 18,
    rating: 4.9,
    estimated_budget_egp: 2400,
    best_time_ar: '04:00 عصراً — وقت الغروب الذهبي',
    views_count: 1420,
    likes_count: 318,
    saves_count: 142,
  },
  {
    slug: 'sharm-tiran-coral-diving',
    author_name: 'ندى الشريف',
    author_handle: '@nada_redsea',
    author_badge: 'مستكشفة بحرية',
    title_ar: 'غوص الشعاب المرجانية والمياه الفيروزية في جزيرة تيران',
    place_name_ar: 'محمية جزيرة تيران — شرم الشيخ',
    city_slug: 'sharm-el-sheikh',
    city_name_ar: 'شرم الشيخ',
    category_ar: 'بحر وغوص',
    short_info_ar: 'رحلة يخت ملكي يوم كامل مع غوص وسط الشعاب المرجانية الملونة وغداء مأكولات بحرية طازجة.',
    caption_ar: 'أجمل مياه فيروزية في البحر الأحمر! استمتعنا بالسنوركلنج والسباحة مع الأسماك النادرة والاسترخاء على اليخت.',
    tags_ar: 'بحر • غوص • يخت • شعاب مرجانية • شرم الشيخ • استرخاء',
    vibe_keywords: 'بحر أحمر غوص سنوركلنج يخت شاطئ استرخاء شعاب مرجانية شرم الشيخ منتجعات بحرية',
    media_key: 'sharm',
    duration_seconds: 22,
    rating: 4.9,
    estimated_budget_egp: 3200,
    best_time_ar: '09:00 صباحاً — رحلة بحرية ليوم كامل',
    views_count: 1890,
    likes_count: 425,
    saves_count: 215,
  },
  {
    slug: 'luxor-karnak-temple-night',
    author_name: 'د. طارق زكي',
    author_handle: '@dr_tarek_egyptology',
    author_badge: 'مرشد أثري معتمد',
    title_ar: 'إضاءة معبد الكرنك وطريق الكباش الملكي ليلاً',
    place_name_ar: 'معبد الكرنك وطريق الكباش — الأقصر',
    city_slug: 'luxor',
    city_name_ar: 'الأقصر',
    category_ar: 'آثار وحضارة',
    short_info_ar: 'أكبر مجمع معابد ديني في العالم القديم — جولة مسائية ساحرة وسط الأعمدة الفرعونية المضاءة.',
    caption_ar: 'المشي في بهو الأعمدة العظيم في الأقصر ليلاً مع شرح الهيروغليفية تجربة تنقلك 3500 عام إلى الوراء.',
    tags_ar: 'آثار • معابد • الأقصر • حضارة فرعونية • مرشد سياحي • تاريخ',
    vibe_keywords: 'آثار فرعونية معابد حضارة الأقصر الكرنك وادي الملوك مرشد سياحي تاريخ هيروغليفية',
    media_key: 'luxor',
    duration_seconds: 20,
    rating: 4.8,
    estimated_budget_egp: 2900,
    best_time_ar: '06:30 مساءً — عرض الصوت والضوء',
    views_count: 1260,
    likes_count: 289,
    saves_count: 164,
  },
  {
    slug: 'cairo-nile-luxury-dinner',
    author_name: 'سارة الخليل',
    author_handle: '@sara_luxury_bites',
    author_badge: 'ناقدة ضيافة',
    title_ar: 'عشاء فاخر على ضفاف النيل بإطلالة بانورامية ساحرة',
    place_name_ar: 'كورنيش النيل — مطاعم القاهرة الفاخرة',
    city_slug: 'cairo',
    city_name_ar: 'القاهرة',
    category_ar: 'فخامة وضيافة',
    short_info_ar: 'أمسية عشاء راقية مع قائمة تذوق عالمية وموسيقى هادئة وإطلالة مباشرة على نهر النيل المتلألئ.',
    caption_ar: 'أجواء رومانسية وخدمة 5 نجوم حقيقية! مثالية لختام يوم سياحي في قلب القاهرة مع أطباق شيف عالمية.',
    tags_ar: 'مطاعم • عشاء فاخر • نيل • القاهرة • فخامة • رومانسية',
    vibe_keywords: 'مطاعم فخامة عشاء نيلي ضيافة راقية طعام فاخر القاهرة نيل رومانسية 5 نجوم',
    media_key: 'nile-dinner',
    duration_seconds: 16,
    rating: 4.8,
    estimated_budget_egp: 1850,
    best_time_ar: '08:00 مساءً — أجواء العشاء النيلي',
    views_count: 1640,
    likes_count: 374,
    saves_count: 198,
  },
  {
    slug: 'khan-el-khalili-heritage-walk',
    author_name: 'عمر حسن الشافعي',
    author_handle: '@omar_oldcairo',
    author_badge: 'مصور تراث',
    title_ar: 'جولة الفوانيس والقهوة الأصيلة في خان الخليلي والمعز',
    place_name_ar: 'شارع المعز وخان الخليلي — القاهرة التاريخية',
    city_slug: 'cairo',
    city_name_ar: 'القاهرة',
    category_ar: 'تراث وثقافة',
    short_info_ar: 'أعرق سوق تاريخي في الشرق الأوسط — تحف يدوية، فوانيس نحاسية، ومقاهي تراثية منذ قرون.',
    caption_ar: 'رائحة القهوة المحوجة والعمارة المملوكية في شارع المعز تعطي القاهرة روحاً لا مثيل لها في العالم.',
    tags_ar: 'تراث • ثقافة • خان الخليلي • تسوق • مقاهي • القاهرة التاريخية',
    vibe_keywords: 'تراث ثقافة أسواق تاريخية خان الخليلي شارع المعز القاهرة التاريخية مقاهي تصوير فنون',
    media_key: 'khan-el-khalili',
    duration_seconds: 19,
    rating: 4.9,
    estimated_budget_egp: 1100,
    best_time_ar: '07:00 مساءً — إضاءة الفوانيس التراثية',
    views_count: 2150,
    likes_count: 512,
    saves_count: 274,
  },
  {
    slug: 'grand-egyptian-museum-treasures',
    author_name: 'ياسمين فؤاد',
    author_handle: '@yasmin_culture',
    author_badge: 'باحثة ثقافية',
    title_ar: 'جولة داخل قاعات المتحف المصري الكبير وكنوز توت عنخ آمون',
    place_name_ar: 'المتحف المصري الكبير — الجيزة',
    city_slug: 'giza',
    city_name_ar: 'الجيزة',
    category_ar: 'آثار وحضارة',
    short_info_ar: 'أكبر متحف أثري لحضارة واحدة في العالم — يضم أكثر من 100 ألف قطعة أثرية بتصميم معماري مذهل.',
    caption_ar: 'الدرج العظيم وتمثال رمسيس الثاني في البهو الرئيسي يأخذون الأنفاس! أنصح بحجز مرشد متخصص.',
    tags_ar: 'متاحف • آثار فرعونية • ثقافة • الجيزة • تاريخ • توت عنخ آمون',
    vibe_keywords: 'متاحف آثار فرعونية حضارة تاريخ الجيزة ثقافة مرشد سياحي كنوز ملكية أهرامات',
    media_key: 'egyptian-museum',
    duration_seconds: 21,
    rating: 4.9,
    estimated_budget_egp: 1950,
    best_time_ar: '10:00 صباحاً — جولة إرشادية متكاملة',
    views_count: 1730,
    likes_count: 402,
    saves_count: 230,
  },
  {
    slug: 'nile-palace-royal-suite-stay',
    author_name: 'أحمد منصور',
    author_handle: '@ahmed_vip_stays',
    author_badge: 'عضو بلاتيني',
    title_ar: 'إقامة ملكية 5 نجوم بإطلالة بانورامية مباشرة على النيل',
    place_name_ar: 'فندق سانت ريجيس قصر النيل — القاهرة',
    city_slug: 'cairo',
    city_name_ar: 'القاهرة',
    category_ar: 'فخامة وضيافة',
    short_info_ar: 'أجنحة ملكية مع خدمة كبير الخدم الشخصي، سبا فاخر، وإفطار عالمي على تراس النيل.',
    caption_ar: 'إذا كنت تبحث عن الرفاهية الكاملة والاستجمام مع استقبال ليموزين VIP من المطار فهذا الفندق هو الأفضل.',
    tags_ar: 'فنادق • فخامة • 5 نجوم • نيل • سبا • استجمام • القاهرة',
    vibe_keywords: 'فنادق منتجعات فخامة 5 نجوم ضيافة ملكية سبا نيل استجمام ليموزين القاهرة',
    media_key: 'hotels',
    duration_seconds: 17,
    rating: 4.9,
    estimated_budget_egp: 9500,
    best_time_ar: 'تسجيل وصول مرن مع استقبال مطار VIP',
    views_count: 1380,
    likes_count: 295,
    saves_count: 185,
  },
  {
    slug: 'aswan-nubian-nile-dahabiya',
    author_name: 'مريم النوبي',
    author_handle: '@mariam_aswan',
    author_badge: 'سفيرة النوبة',
    title_ar: 'الإبحار بالذهبية الملكية بين جزر أسوان والقرى النوبية',
    place_name_ar: 'نيل أسوان وجزيرة فيلة — أسوان',
    city_slug: 'aswan',
    city_name_ar: 'أسوان',
    category_ar: 'نيل واستجمام',
    short_info_ar: 'هدوء استثنائي على متن مركب شراعي فاخر وسط صخور الجرانيت والبيوت النوبية الملونة.',
    caption_ar: 'أصفى سماء وأهدأ لحظات في مصر كلها! شاي الكركديه النوبي مع صوت النيل والغروب علاج حقيقي للروح.',
    tags_ar: 'نيل • أسوان • تراث نوبي • استجمام • طبيعة • ذهبية ملكية',
    vibe_keywords: 'نيل أسوان استجمام هدوء طبيعة تراث نوبي ذهبية ملكية رحلات نيلية استرخاء معبد فيلة',
    media_key: 'nile',
    duration_seconds: 23,
    rating: 4.9,
    estimated_budget_egp: 4800,
    best_time_ar: 'نوفمبر — مارس (شتاء أسوان الدافئ)',
    views_count: 1510,
    likes_count: 368,
    saves_count: 204,
  },
];

function createReelsService(pool) {
  const adminSeedService = createAdminSeedService(pool);
  let schemaReady = false;

  async function ensureReelsSchema() {
    if (schemaReady) return;
    await adminSeedService.ensureSeedData();

    await pool.query(`
      CREATE TABLE IF NOT EXISTS travora.travel_reels (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        slug TEXT UNIQUE NOT NULL,
        author_name TEXT NOT NULL,
        author_handle TEXT NOT NULL DEFAULT '@travora_explorer',
        author_badge TEXT NOT NULL DEFAULT 'مسافر موثق',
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
        rating NUMERIC(3,1) NOT NULL DEFAULT 4.8,
        estimated_budget_egp INT NOT NULL DEFAULT 2500,
        best_time_ar TEXT NOT NULL DEFAULT 'طوال العام',
        views_count INT NOT NULL DEFAULT 0,
        likes_count INT NOT NULL DEFAULT 0,
        saves_count INT NOT NULL DEFAULT 0,
        created_at TIMESTAMPTZ NOT NULL DEFAULT now()
      )
    `);

    await pool.query(`
      CREATE TABLE IF NOT EXISTS travora.reel_interactions (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        visitor_key TEXT NOT NULL,
        user_id UUID NULL,
        reel_id UUID NOT NULL REFERENCES travora.travel_reels(id) ON DELETE CASCADE,
        action TEXT NOT NULL CHECK (action IN ('watch', 'like', 'save', 'plan')),
        watch_seconds INT NOT NULL DEFAULT 0,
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

    await pool.query(`
      ALTER TABLE travora.reel_interactions
      DROP CONSTRAINT IF EXISTS reel_interactions_action_check
    `);
    await pool.query(`
      ALTER TABLE travora.reel_interactions
      ADD CONSTRAINT reel_interactions_action_check
      CHECK (action IN ('watch', 'like', 'save', 'share', 'plan'))
    `);

    await pool.query(`
      CREATE INDEX IF NOT EXISTS idx_reel_interactions_visitor
      ON travora.reel_interactions (visitor_key, created_at DESC)
    `);

    schemaReady = true;
  }

  function resolveVisitorKey(visitorId, userId) {
    if (userId) return `user:${userId}`;
    if (visitorId && String(visitorId).trim()) return `guest:${String(visitorId).trim().slice(0, 64)}`;
    return 'guest:anonymous';
  }

  async function getFeed({ visitorId, userId, focusReelId = null, limit = 20, offset = 0 } = {}) {
    await ensureReelsSchema();
    const visitorKey = resolveVisitorKey(visitorId, userId);
    const safeLimit = Math.max(1, Math.min(50, Number(limit) || 20));
    const safeOffset = Math.max(0, Number(offset) || 0);

    const [reelsRes, countRes, interactionsRes, focusedRes] = await Promise.all([
      pool.query(
        `SELECT * FROM travora.travel_reels
         WHERE COALESCE(status, 'published') = 'published'
         ORDER BY created_at DESC, views_count DESC
         LIMIT $1 OFFSET $2`,
        [safeLimit, safeOffset]
      ),
      pool.query(
        `SELECT COUNT(*)::int AS total FROM travora.travel_reels
         WHERE COALESCE(status, 'published') = 'published'`
      ),
      pool.query(
        `SELECT reel_id, action, watch_seconds, created_at
         FROM travora.reel_interactions
         WHERE visitor_key = $1
         ORDER BY created_at DESC
         LIMIT 100`,
        [visitorKey]
      ),
      focusReelId && safeOffset === 0
        ? pool.query(
            `SELECT * FROM travora.travel_reels
             WHERE id = $1 AND COALESCE(status, 'published') = 'published'
             LIMIT 1`,
            [focusReelId]
          ).catch(() => ({ rows: [] }))
        : Promise.resolve({ rows: [] }),
    ]);

    const totalCount = countRes.rows[0]?.total || 0;
    let reels = reelsRes.rows;
    const focusedRow = focusedRes.rows[0];
    if (focusedRow && safeOffset === 0) {
      reels = [focusedRow, ...reels.filter((r) => r.id !== focusedRow.id)];
    }
    const interactions = interactionsRes.rows;

    const { vectors } = buildTfidfCorpus(reels);
    const profileVec = buildUserPreferenceVector(interactions, vectors, focusReelId);
    const inferredProfile = inferPersonaAndCategories(reels, interactions, profileVec, vectors);

    const likedIds = new Set(interactions.filter((i) => i.action === 'like').map((i) => i.reel_id));
    const savedIds = new Set(interactions.filter((i) => i.action === 'save').map((i) => i.reel_id));

    const scoredReels = reels.map((reel) => {
      const reelVec = vectors.get(reel.id);
      const rawSim = profileVec.size > 0 ? cosineSimilarity(profileVec, reelVec) : 0;
      const matchPercent =
        profileVec.size > 0
          ? Math.min(99, Math.max(22, Math.round(rawSim * 100)))
          : Math.min(92, Math.max(70, Math.round(Number(reel.rating || 4.8) * 18)));
      const matchedTerms =
        profileVec.size > 0 ? getSharedTopTerms(profileVec, reelVec, 4) : [];

      return {
        ...reel,
        rating: Number(reel.rating),
        isLiked: likedIds.has(reel.id),
        isSaved: savedIds.has(reel.id),
        similarityScore: Number(rawSim.toFixed(4)),
        matchPercent,
        matchedTerms,
      };
    });

    // Ranked recommendations (excluding focus reel if provided)
    const rankedRecommendations = [...scoredReels]
      .filter((r) => !focusReelId || r.id !== focusReelId)
      .sort((a, b) => b.similarityScore - a.similarityScore || b.saves_count - a.saves_count)
      .slice(0, 5)
      .map((r) => ({
        id: r.id,
        title_ar: r.title_ar,
        place_name_ar: r.place_name_ar,
        city_name_ar: r.city_name_ar,
        category_ar: r.category_ar,
        media_key: r.media_key,
        similarityScore: r.similarityScore,
        matchPercent: r.matchPercent,
        matchedTerms: r.matchedTerms,
        isSaved: r.isSaved,
      }));

    return {
      reels: scoredReels,
      totalCount,
      hasMore: safeOffset + reelsRes.rows.length < totalCount,
      nextOffset: safeOffset + reelsRes.rows.length,
      inferredProfile,
      rankedRecommendations,
    };
  }

  async function recordInteraction(reelId, { visitorId, userId, action, watchSeconds = 0 } = {}) {
    await ensureReelsSchema();
    const validActions = ['watch', 'like', 'save', 'plan'];
    if (!validActions.includes(action)) {
      throw new ApiError(400, 'INVALID_ACTION', 'نوع التفاعل غير صالح.');
    }

    const reelCheck = await pool.query(`SELECT id FROM travora.travel_reels WHERE id = $1 LIMIT 1`, [reelId]);
    if (!reelCheck.rows[0]) {
      throw new ApiError(404, 'REEL_NOT_FOUND', 'الريل السياحي غير موجود.');
    }

    const visitorKey = resolveVisitorKey(visitorId, userId);

    if (action === 'like' || action === 'save') {
      const existing = await pool.query(
        `SELECT id FROM travora.reel_interactions WHERE visitor_key = $1 AND reel_id = $2 AND action = $3 LIMIT 1`,
        [visitorKey, reelId, action]
      );
      if (existing.rows[0]) {
        // Toggle off
        await pool.query(`DELETE FROM travora.reel_interactions WHERE id = $1`, [existing.rows[0].id]);
        const col = action === 'like' ? 'likes_count' : 'saves_count';
        await pool.query(
          `UPDATE travora.travel_reels SET ${col} = GREATEST(0, ${col} - 1) WHERE id = $1`,
          [reelId]
        );
      } else {
        await pool.query(
          `INSERT INTO travora.reel_interactions (visitor_key, user_id, reel_id, action, watch_seconds)
           VALUES ($1, $2, $3, $4, $5)`,
          [visitorKey, userId || null, reelId, action, Math.max(0, Number(watchSeconds) || 0)]
        );
        const col = action === 'like' ? 'likes_count' : 'saves_count';
        await pool.query(
          `UPDATE travora.travel_reels SET ${col} = ${col} + 1 WHERE id = $1`,
          [reelId]
        );
      }
    } else {
      await pool.query(
        `INSERT INTO travora.reel_interactions (visitor_key, user_id, reel_id, action, watch_seconds)
         VALUES ($1, $2, $3, $4, $5)`,
        [visitorKey, userId || null, reelId, action, Math.max(0, Number(watchSeconds) || 0)]
      );
      if (action === 'watch') {
        await pool.query(
          `UPDATE travora.travel_reels SET views_count = views_count + 1 WHERE id = $1`,
          [reelId]
        );
      }
    }

    return getFeed({ visitorId, userId, focusReelId: reelId });
  }

  async function buildTripPlanFromReel(reelId, { visitorId, userId, days = 3 } = {}) {
    await ensureReelsSchema();
    const numDays = Math.min(5, Math.max(2, Number(days) || 3));

    const reelsRes = await pool.query(`SELECT * FROM travora.travel_reels`);
    const reels = reelsRes.rows;
    const selectedReel = reels.find((r) => r.id === reelId);
    if (!selectedReel) {
      throw new ApiError(404, 'REEL_NOT_FOUND', 'لم يتم العثور على الريل المطلوب لبناء الخطة.');
    }

    // Record implicit 'plan' signal (strongest weight 3.5)
    const visitorKey = resolveVisitorKey(visitorId, userId);
    await pool.query(
      `INSERT INTO travora.reel_interactions (visitor_key, user_id, reel_id, action, watch_seconds)
       VALUES ($1, $2, $3, 'plan', 15)`,
      [visitorKey, userId || null, reelId]
    );

    const { idf, vectors } = buildTfidfCorpus(reels);
    const selectedVec = vectors.get(selectedReel.id);

    // Query real PostgreSQL catalog services
    const [hotelsRes, restaurantsRes, guidesRes, transportRes] = await Promise.all([
      pool.query(
        `SELECT h.id, h.name_ar, h.description_ar, h.address_ar, h.star_rating,
                d.slug AS destination_slug, d.name_ar AS destination_name,
                COALESCE((SELECT ri.price_minor FROM travora.room_types rt JOIN travora.room_inventory ri ON ri.room_type_id = rt.id WHERE rt.hotel_id = h.id LIMIT 1), 650000) AS price_minor
         FROM travora.hotels h
         JOIN travora.destinations d ON d.id = h.destination_id
         WHERE h.status = 'active'
         LIMIT 12`
      ),
      pool.query(
        `SELECT r.id, r.name_ar, r.description_ar, r.cuisine_ar, r.address_ar,
                d.slug AS destination_slug, d.name_ar AS destination_name
         FROM travora.restaurants r
         JOIN travora.destinations d ON d.id = r.destination_id
         WHERE r.status = 'active'
         LIMIT 12`
      ),
      pool.query(
        `SELECT g.id, g.name_ar, g.bio_ar, g.license_reference,
                d.slug AS destination_slug, d.name_ar AS destination_name
         FROM travora.guide_profiles g
         JOIN travora.destinations d ON d.id = g.destination_id
         WHERE g.status = 'active'
         LIMIT 12`
      ),
      pool.query(
        `SELECT t.id, t.name_ar, t.description_ar, t.service_type, t.seats, t.price_minor,
                d.slug AS destination_slug, d.name_ar AS destination_name
         FROM travora.transport_services t
         JOIN travora.destinations d ON d.id = t.destination_id
         WHERE t.status = 'active'
         LIMIT 12`
      ),
    ]);

    function pickBestMatch(items, textBuilder) {
      if (!items.length) return null;
      const scored = items.map((item) => {
        const itemVec = vectorizeTextWithIdf(textBuilder(item), idf);
        const sim = cosineSimilarity(selectedVec, itemVec);
        const cityBoost = item.destination_slug === selectedReel.city_slug ? 0.35 : 0;
        const totalScore = Math.min(0.99, sim + cityBoost);
        return {
          ...item,
          tfidfScore: Number(totalScore.toFixed(3)),
          matchPercent: Math.min(98, Math.max(76, Math.round(totalScore * 100))),
        };
      });
      scored.sort((a, b) => b.tfidfScore - a.tfidfScore);
      return scored[0];
    }

    const bestHotel = pickBestMatch(
      hotelsRes.rows,
      (h) => `${h.name_ar} ${h.description_ar} ${h.destination_name} فنادق إقامة فخامة`
    );
    const bestRestaurant = pickBestMatch(
      restaurantsRes.rows,
      (r) => `${r.name_ar} ${r.cuisine_ar} ${r.description_ar} ${r.destination_name} مطاعم طعام عشاء`
    );
    const bestGuide = pickBestMatch(
      guidesRes.rows,
      (g) => `${g.name_ar} ${g.bio_ar} ${g.destination_name} مرشد سياحي آثار جولات`
    );
    const bestTransport = pickBestMatch(
      transportRes.rows,
      (t) => `${t.name_ar} ${t.description_ar} ${t.destination_name} نقل استقبال مطار ليموزين`
    );

    // Find top similar reels for Days 2..N activities
    const similarReels = reels
      .filter((r) => r.id !== selectedReel.id)
      .map((r) => ({
        ...r,
        sim: cosineSimilarity(selectedVec, vectors.get(r.id)),
      }))
      .sort((a, b) => b.sim - a.sim);

    const hotelNightlyEgp = bestHotel
      ? Math.round((Number(bestHotel.price_minor) || 650000) / 100)
      : 6500;
    const transportEgp = bestTransport
      ? Math.round((Number(bestTransport.price_minor) || 250000) / 100)
      : 2500;
    const diningEgp = 1450 * numDays;
    const guideEgp = 2800;

    const itineraryDays = [];
    for (let d = 1; d <= numDays; d++) {
      const companionReel = similarReels[d - 2];
      if (d === 1) {
        itineraryDays.push({
          dayNumber: 1,
          titleAr: `اليوم الأول: الوصول والاستكشاف الرئيسي في ${selectedReel.city_name_ar}`,
          slots: [
            {
              time: '10:00 ص',
              title: bestTransport ? bestTransport.name_ar : `استقبال VIP خاص في ${selectedReel.city_name_ar}`,
              type: 'نقل VIP',
            },
            {
              time: '01:00 م',
              title: bestHotel
                ? `تسجيل الوصول في ${bestHotel.name_ar} (${bestHotel.star_rating} نجوم)`
                : `تسجيل الوصول في فندق 5 نجوم بـ ${selectedReel.city_name_ar}`,
              type: 'إقامة فندقية',
            },
            {
              time: '04:00 م',
              title: `التجربة الأساسية: ${selectedReel.place_name_ar}`,
              type: selectedReel.category_ar,
            },
            {
              time: '08:00 م',
              title: bestRestaurant
                ? `عشاء فاخر في ${bestRestaurant.name_ar} (${bestRestaurant.cuisine_ar})`
                : `عشاء ضيافة راقٍ في ${selectedReel.city_name_ar}`,
              type: 'مطاعم وضيافة',
            },
          ],
        });
      } else {
        itineraryDays.push({
          dayNumber: d,
          titleAr: companionReel
            ? `اليوم ${d}: تجربة مرشحة بالذكاء الاصطناعي (${companionReel.place_name_ar})`
            : `اليوم ${d}: جولة حرة واستجمام فاخر في ${selectedReel.city_name_ar}`,
          slots: [
            {
              time: '09:30 ص',
              title: bestGuide
                ? `مرافقة خاصة مع ${bestGuide.name_ar}`
                : 'جولة إرشادية خاصة لأبرز المعالم القريبة',
              type: 'مرشد سياحي',
            },
            {
              time: '01:30 م',
              title: companionReel
                ? `${companionReel.title_ar} — تطابق TF-IDF بنسبة ${Math.min(98, Math.max(72, Math.round(companionReel.sim * 100)))}%`
                : 'استجمام ووقت حر للتسوق والتصوير',
              type: companionReel?.category_ar || 'تجربة مرشحة',
            },
            {
              time: '07:30 م',
              title: `أمسية هادئة وتجربة طعام محلي أصيل`,
              type: 'ضيافة مسائية',
            },
          ],
        });
      }
    }

    const totalEstimatedEgp =
      hotelNightlyEgp * Math.max(1, numDays - 1) + transportEgp + diningEgp + guideEgp;

    const topKeywords = [...selectedVec.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([term]) => term);

    return {
      sourceReel: {
        id: selectedReel.id,
        title_ar: selectedReel.title_ar,
        place_name_ar: selectedReel.place_name_ar,
        city_name_ar: selectedReel.city_name_ar,
        category_ar: selectedReel.category_ar,
      },
      days: numDays,
      tfidfExplanation: {
        algorithm: 'TF-IDF Vector Space + Cosine Similarity',
        extractedKeywords: topKeywords,
        summaryAr: `تم تحليل متجه السمات النصية للريل «${selectedReel.place_name_ar}» ومطابقته فورياً مع الفنادق والمطاعم والمرشدين وخدمات النقل المسجلة في قاعدة البيانات.`,
      },
      recommendedServices: {
        hotel: bestHotel
          ? {
              id: bestHotel.id,
              nameAr: bestHotel.name_ar,
              cityAr: bestHotel.destination_name,
              starRating: bestHotel.star_rating,
              priceEgp: hotelNightlyEgp,
              matchPercent: bestHotel.matchPercent,
            }
          : null,
        restaurant: bestRestaurant
          ? {
              id: bestRestaurant.id,
              nameAr: bestRestaurant.name_ar,
              cuisineAr: bestRestaurant.cuisine_ar,
              cityAr: bestRestaurant.destination_name,
              matchPercent: bestRestaurant.matchPercent,
            }
          : null,
        guide: bestGuide
          ? {
              id: bestGuide.id,
              nameAr: bestGuide.name_ar,
              licenseRef: bestGuide.license_reference,
              cityAr: bestGuide.destination_name,
              matchPercent: bestGuide.matchPercent,
            }
          : null,
        transport: bestTransport
          ? {
              id: bestTransport.id,
              nameAr: bestTransport.name_ar,
              seats: bestTransport.seats,
              priceEgp: transportEgp,
              matchPercent: bestTransport.matchPercent,
            }
          : null,
      },
      itineraryDays,
      budgetBreakdown: {
        hotelEgp: hotelNightlyEgp * Math.max(1, numDays - 1),
        transportEgp,
        diningEgp,
        guideEgp,
        totalEstimatedEgp,
      },
    };
  }

  async function recordInteractionsBatch({ visitorId, userId, events = [], focusReelId = null } = {}) {
    await ensureReelsSchema();
    const visitorKey = resolveVisitorKey(visitorId, userId);
    const allowed = new Set(['watch', 'like', 'save', 'share', 'plan']);
    const cleanEvents = (Array.isArray(events) ? events : [])
      .filter((e) => e && e.reelId && allowed.has(e.action))
      .slice(0, 50);

    for (const ev of cleanEvents) {
      const watchSec = Math.max(0, Math.min(600, Number(ev.watchSeconds) || 0));
      try {
        await pool.query(
          `INSERT INTO travora.reel_interactions (visitor_key, user_id, reel_id, action, watch_seconds)
           VALUES ($1, $2, $3, $4, $5)`,
          [visitorKey, userId || null, ev.reelId, ev.action, watchSec]
        );
        if (ev.action === 'watch') {
          await pool.query(`UPDATE travora.travel_reels SET views_count = views_count + 1 WHERE id = $1`, [ev.reelId]);
        } else if (ev.action === 'like') {
          await pool.query(`UPDATE travora.travel_reels SET likes_count = likes_count + 1 WHERE id = $1`, [ev.reelId]);
        } else if (ev.action === 'save') {
          await pool.query(`UPDATE travora.travel_reels SET saves_count = saves_count + 1 WHERE id = $1`, [ev.reelId]);
        }
      } catch {
        // Skip invalid/deleted reel_id in batch
      }
    }

    const feed = await getFeed({ visitorId, userId, focusReelId });
    return {
      processedCount: cleanEvents.length,
      ...feed,
    };
  }

  async function createReel(payload = {}, user = null) {
    await ensureReelsSchema();
    const {
      titleAr,
      placeNameAr,
      citySlug = 'cairo',
      cityNameAr = 'القاهرة',
      categoryAr = 'آثار وحضارة',
      shortInfoAr,
      captionAr = '',
      tagsAr = '',
      mediaKey = 'pyramids',
      estimatedBudgetEgp = 2200,
      assetId = null,
    } = payload;

    if (!titleAr || !String(titleAr).trim()) {
      throw new ApiError(400, 'VALIDATION_ERROR', 'يرجى إدخال عنوان الريل السياحي.');
    }
    if (!placeNameAr || !String(placeNameAr).trim()) {
      throw new ApiError(400, 'VALIDATION_ERROR', 'يرجى إدخال اسم المكان السياحي.');
    }
    if (!shortInfoAr || !String(shortInfoAr).trim()) {
      throw new ApiError(400, 'VALIDATION_ERROR', 'يرجى كتابة معلومة قصيرة مفيدة عن المكان.');
    }

    let asset = null;
    if (assetId) {
      const aRes = await pool.query(`SELECT * FROM travora.reel_media_assets WHERE id = $1 LIMIT 1`, [assetId]);
      asset = aRes.rows[0] || null;
    }

    const slug = `reel-${Date.now()}-${crypto.randomBytes(2).toString('hex')}`;
    const authorName = user?.fullName || user?.name || payload.authorName || 'مسافر ترافورا';
    const authorHandle = `@${(user?.email || 'travora_user').split('@')[0]}`;
    const vibeKeywords = `${titleAr} ${placeNameAr} ${cityNameAr} ${categoryAr} ${tagsAr} ${shortInfoAr}`;

    const res = await pool.query(
      `INSERT INTO travora.travel_reels
         (slug, author_name, author_handle, author_badge, title_ar, place_name_ar, city_slug, city_name_ar,
          category_ar, short_info_ar, caption_ar, tags_ar, vibe_keywords, media_key, duration_seconds,
          rating, estimated_budget_egp, best_time_ar, asset_id, hls_url, video_url, thumbnail_url,
          processing_status, qualities_json)
       VALUES ($1,$2,$3,'تجربة مسافر',$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,4.9,$15,'موصى به من المسافرين',$16,$17,$18,$19,$20,$21::jsonb)
       RETURNING *`,
      [
        slug,
        String(authorName).trim(),
        authorHandle,
        String(titleAr).trim(),
        String(placeNameAr).trim(),
        String(citySlug).trim(),
        String(cityNameAr).trim(),
        String(categoryAr).trim(),
        String(shortInfoAr).trim(),
        String(captionAr || shortInfoAr).trim(),
        String(tagsAr || `${categoryAr} • ${cityNameAr}`).trim(),
        vibeKeywords,
        String(mediaKey).trim(),
        asset?.duration_seconds || 18,
        Math.max(300, Number(estimatedBudgetEgp) || 2200),
        asset?.id || null,
        asset?.hls_master_url || null,
        asset?.stream_fallback_url || null,
        asset?.thumbnail_url || null,
        asset?.status || 'ready',
        JSON.stringify(asset?.qualities_json || []),
      ]
    );

    if (asset?.id && res.rows[0]?.id) {
      await pool.query(`UPDATE travora.reel_media_assets SET reel_id = $2 WHERE id = $1`, [asset.id, res.rows[0].id]);
    }

    return res.rows[0];
  }

  return {
    getFeed,
    recordInteraction,
    recordInteractionsBatch,
    buildTripPlanFromReel,
    createReel,
  };
}

module.exports = createReelsService;
