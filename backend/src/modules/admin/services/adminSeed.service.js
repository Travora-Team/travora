const { hashPassword } = require('../../../shared/utils/password');

function createAdminSeedService(pool) {
  let schemaEnsured = false;
  let adminEnsured = false;

  async function ensureAdminAccount(clientOrPool = pool) {
    if (adminEnsured) return;
    try {
      const pwHash = await hashPassword('Travora@2026!');
      const adminRes = await clientOrPool.query(
        `INSERT INTO travora.users (email, email_verified_at, display_name, role, status)
         VALUES ('admin@travora.eg', now(), 'مدير منصة ترافورا', 'admin', 'active')
         ON CONFLICT (email) DO UPDATE
           SET role = 'admin',
               status = 'active',
               email_verified_at = COALESCE(travora.users.email_verified_at, now())
         RETURNING id`
      );
      const adminId = adminRes.rows[0]?.id;
      if (adminId) {
        const existingAuth = await clientOrPool.query(
          `SELECT id FROM travora.auth_identities WHERE user_id = $1 AND provider = 'password' LIMIT 1`,
          [adminId]
        );
        if (!existingAuth.rows[0]) {
          await clientOrPool.query(
            `INSERT INTO travora.auth_identities (user_id, provider, provider_subject, password_hash)
             VALUES ($1, 'password', $2, $3)
             ON CONFLICT (provider, provider_subject) DO NOTHING`,
            [adminId, adminId, pwHash]
          );
        }
      }
      adminEnsured = true;
    } catch (err) {
      console.warn('[adminSeedService.ensureAdminAccount] warning:', err.message);
    }
  }

  async function resolveAdminReviewerId(clientOrPool, preferredUserId) {
    if (preferredUserId) {
      const check = await clientOrPool.query(
        `SELECT id FROM travora.users WHERE id = $1 AND role = 'admin' AND status = 'active' LIMIT 1`,
        [preferredUserId]
      );
      if (check.rows[0]) return check.rows[0].id;
    }

    const existingAdmin = await clientOrPool.query(
      `SELECT id FROM travora.users WHERE role = 'admin' AND status = 'active' ORDER BY created_at ASC LIMIT 1`
    );
    if (existingAdmin.rows[0]) return existingAdmin.rows[0].id;

    await ensureAdminAccount(clientOrPool);
    const created = await clientOrPool.query(
      `SELECT id FROM travora.users WHERE email = 'admin@travora.eg' LIMIT 1`
    );
    return created.rows[0]?.id || null;
  }

  async function ensureDestinationsRichSchema(clientOrPool = pool) {
    if (schemaEnsured) return;

    await clientOrPool.query(`
      ALTER TABLE travora.destinations
        ADD COLUMN IF NOT EXISTS tags_ar TEXT NOT NULL DEFAULT 'ثقافة • تاريخ • سياحة',
        ADD COLUMN IF NOT EXISTS image_url TEXT NOT NULL DEFAULT 'cairo',
        ADD COLUMN IF NOT EXISTS country_label_ar TEXT NOT NULL DEFAULT 'مصر',
        ADD COLUMN IF NOT EXISTS category_label_ar TEXT NOT NULL DEFAULT 'معالم',
        ADD COLUMN IF NOT EXISTS visitors_text TEXT NOT NULL DEFAULT '+1K',
        ADD COLUMN IF NOT EXISTS rating NUMERIC(3,1) NOT NULL DEFAULT 4.8,
        ADD COLUMN IF NOT EXISTS cta_label_ar TEXT NOT NULL DEFAULT 'استكشف الآن',
        ADD COLUMN IF NOT EXISTS is_featured BOOLEAN NOT NULL DEFAULT true,
        ADD COLUMN IF NOT EXISTS display_order INT NOT NULL DEFAULT 10
    `);

    await clientOrPool.query(`
      ALTER TABLE travora.provider_applications
        ADD COLUMN IF NOT EXISTS partner_type TEXT NOT NULL DEFAULT 'hotel',
        ADD COLUMN IF NOT EXISTS transport_subtype TEXT,
        ADD COLUMN IF NOT EXISTS city_slug TEXT NOT NULL DEFAULT 'cairo',
        ADD COLUMN IF NOT EXISTS details_json JSONB NOT NULL DEFAULT '{}'::jsonb
    `);

    // Reference lookup tables required by foreign keys (not demo data)
    await clientOrPool.query(`
      INSERT INTO travora.currencies (code, name_ar, name_en, symbol, minor_units)
      VALUES
        ('EGP', 'جنيه مصري', 'Egyptian Pound', 'ج.م', 2),
        ('USD', 'دولار أمريكي', 'US Dollar', '$', 2),
        ('EUR', 'يورو', 'Euro', '€', 2),
        ('SAR', 'ريال سعودي', 'Saudi Riyal', 'ر.س', 2)
      ON CONFLICT (code) DO NOTHING
    `);

    await clientOrPool.query(`
      INSERT INTO travora.countries (code, name_ar, name_en, default_currency)
      VALUES
        ('EG', 'جمهورية مصر العربية', 'Egypt', 'EGP'),
        ('SA', 'المملكة العربية السعودية', 'Saudi Arabia', 'SAR'),
        ('AE', 'الإمارات العربية المتحدة', 'United Arab Emirates', 'USD')
      ON CONFLICT (code) DO NOTHING
    `);

    schemaEnsured = true;
  }

  async function ensureSeedData(preferredAdminId = null) {
    await ensureDestinationsRichSchema(pool);
    await ensureAdminAccount(pool);
    await resolveAdminReviewerId(pool, preferredAdminId);
    return { seeded: false };
  }

  return {
    resolveAdminReviewerId,
    ensureDestinationsRichSchema,
    ensureDemoCredentials: ensureAdminAccount,
    ensureSeedData,
  };
}

module.exports = createAdminSeedService;
