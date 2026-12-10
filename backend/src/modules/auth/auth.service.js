const defaultDb = require('../../shared/config/db');
const { withTransaction } = require('../../shared/config/db');
const { loadConfig } = require('../../shared/config/env');
const ApiError = require('../../shared/utils/ApiError');
const { hashPassword, verifyPassword } = require('../../shared/utils/password');
const { newToken, hashToken, createSession: utilsCreateSession } = require('../../shared/utils/session');
const { issueOTP, verifyOTP } = require('../../shared/services/otpService');
const { parsePhoneNumberFromString } = require('libphonenumber-js');
const createAdminSeedService = require('../admin/services/adminSeed.service');

const DEMO_LOGIN_EMAILS = new Set(['admin@travora.eg']);

function normalizePhone(phone) {
  if (!phone) return null;
  const parsed = parsePhoneNumberFromString(phone);
  if (!parsed || !parsed.isValid()) {
    throw new ApiError(400, 'INVALID_PHONE', 'رقم الهاتف غير صالح. يرجى إدخاله بالصيغة الدولية مثل +2010... أو +9665...');
  }
  return parsed.number;
}

function formatUser(row) {
  if (!row) return null;
  const isEmailVerified = Boolean(row.email_verified_at || row.is_email_verified);
  const isPhoneVerified = Boolean(row.phone_verified_at || row.is_phone_verified);
  return {
    id: row.id,
    name: row.display_name || row.name || '',
    fullName: row.display_name || row.name || '',
    email: row.email,
    phoneNumber: row.phone_e164 || row.phone_number || null,
    phone: row.phone_e164 || row.phone_number || null,
    avatarUrl: row.avatar_url || null,
    role: row.role || 'traveler',
    status: row.status || 'active',
    account_status: row.status === 'active' ? (isEmailVerified || isPhoneVerified ? 'ACTIVE' : 'PENDING_VERIFICATION') : (row.status || '').toUpperCase(),
    emailVerified: isEmailVerified,
    is_email_verified: isEmailVerified,
    phoneVerified: isPhoneVerified,
    is_phone_verified: isPhoneVerified,
    createdAt: row.created_at,
  };
}

const userColumns = `id, display_name, email, phone_e164, avatar_url, role, status,
  email_verified_at, phone_verified_at, created_at`;
const publicFields = `u.id, u.display_name, u.email, u.phone_e164, u.avatar_url, u.role, u.status,
  u.email_verified_at, u.phone_verified_at, u.created_at`;
const invalidCredentials = () => new ApiError(401, 'INVALID_CREDENTIALS', 'البريد الإلكتروني أو كلمة المرور غير صحيحة.');

function createAuthService(pool = defaultDb, config = loadConfig()) {
  const adminSeedService = createAdminSeedService(pool);

  async function ensureDemoAccountIfNeeded(identifier) {
    if (!identifier) return;
    const clean = String(identifier).trim().toLowerCase();
    if (DEMO_LOGIN_EMAILS.has(clean)) {
      await adminSeedService.ensureSeedData();
    }
  }

  async function enrichUser(clientOrPool, user) {
    if (!user || user.role !== 'provider') return user;
    try {
      const provRes = await clientOrPool.query(
        `SELECT p.id, p.code, p.name_ar, p.status AS provider_status,
                (SELECT pca.category_code FROM travora.provider_category_assignments pca WHERE pca.provider_id = p.id LIMIT 1) AS category_code,
                pa.partner_type,
                pa.transport_subtype,
                pa.status AS application_status,
                pa.decision_notes,
                pa.registration_reference
         FROM travora.providers p
         LEFT JOIN travora.provider_applications pa ON pa.provider_id = p.id
         WHERE p.owner_user_id = $1
         ORDER BY p.created_at DESC
         LIMIT 1`,
        [user.id]
      );
      const prov = provRes.rows[0];
      if (!prov) {
        return {
          ...user,
          providerType: 'hotel',
          providerStatus: 'pending',
          applicationStatus: 'submitted',
        };
      }
      const catCode = prov.category_code;
      const appType = prov.partner_type;
      const rawType =
        catCode && ['hotel', 'restaurant', 'guide', 'transport'].includes(catCode)
          ? catCode
          : appType || 'hotel';
      const normalizedType = ['hotel', 'restaurant', 'guide', 'transport'].includes(rawType)
        ? rawType
        : 'hotel';

      return {
        ...user,
        providerId: prov.id,
        providerCode: prov.code,
        providerName: prov.name_ar,
        providerStatus: prov.provider_status,
        providerType: normalizedType,
        transportSubtype: prov.transport_subtype || (normalizedType === 'transport' ? 'transport_company' : null),
        applicationStatus: prov.application_status || (prov.provider_status === 'active' ? 'approved' : 'submitted'),
        decisionNotes: prov.decision_notes || null,
        registrationReference: prov.registration_reference || null,
      };
    } catch {
      return {
        ...user,
        providerType: 'hotel',
      };
    }
  }

  async function createSession(client, userId, deviceLabel, previousToken) {
    return utilsCreateSession(client, userId, deviceLabel, previousToken, config.sessionTtlDays);
  }

  async function register(input, deviceLabel, previousToken, ipAddress) {
    const rawEmail = input.email || '';
    const normalizedEmail = rawEmail.trim().toLowerCase();
    const displayName = (input.fullName || input.name || '').trim();
    const rawPhone = input.phoneNumber || input.phone;
    const formattedPhone = rawPhone ? normalizePhone(rawPhone) : null;
    const verifyChannel = input.verifyChannel; // 'EMAIL', 'SMS', 'WHATSAPP'

    if (verifyChannel === 'SMS' && !formattedPhone) {
      throw new ApiError(400, 'PHONE_REQUIRED', 'يجب إدخال رقم الهاتف لاختيار التحقق عبر الرسائل النصية');
    }

    try {
      return await withTransaction(pool, async (client) => {
        const passwordHash = await hashPassword(input.password);
        const userResult = await client.query(
          `INSERT INTO travora.users (email, display_name, phone_e164, phone_number, account_status)
           VALUES ($1, $2, $3, $4, $5)
           RETURNING ${userColumns}`,
          [normalizedEmail, displayName, formattedPhone, formattedPhone, verifyChannel ? 'PENDING_VERIFICATION' : 'ACTIVE']
        );
        const userRow = userResult.rows[0];

        await client.query(
          `INSERT INTO travora.auth_identities (user_id, provider, provider_subject, password_hash)
           VALUES ($1, 'password', $2, $3)`,
          [userRow.id, userRow.id, passwordHash]
        );

        await client.query(
          `INSERT INTO travora.user_preferences (user_id)
           VALUES ($1)
           ON CONFLICT (user_id) DO NOTHING`,
          [userRow.id]
        );

        const user = formatUser(userRow);

        // إذا تم تحديد قناة تحقق OTP
        if (verifyChannel) {
          const target = verifyChannel === 'SMS' || verifyChannel === 'WHATSAPP' ? user.phoneNumber : user.email;
          const otpInfo = await issueOTP({
            userId: user.id,
            target,
            channel: verifyChannel,
            purpose: 'REGISTER_VERIFY',
            ipAddress,
            pool: client,
            config,
          });

          return {
            user,
            userId: user.id,
            verification: otpInfo,
            message: 'تم إنشاء الحساب بنجاح، يرجى إدخال رمز التحقق لتفعيل الحساب',
          };
        }

        // في حال التسجيل المباشر بدون OTP
        const session = await createSession(client, user.id, deviceLabel, previousToken);
        return { user, session };
      });
    } catch (error) {
      if (error.code === '23505') {
        if (error.constraint === 'users_email_unique') {
          throw new ApiError(409, 'EMAIL_ALREADY_EXISTS', 'البريد الإلكتروني مسجل بالفعل.');
        }
        throw new ApiError(409, 'USER_ALREADY_EXISTS', 'البريد الإلكتروني أو رقم الهاتف مسجل بالفعل.');
      }
      throw error;
    }
  }

  async function verifyAccountRegistration({ userId, channel, code, deviceLabel, previousToken }) {
    const userResult = await pool.query(`SELECT ${publicFields} FROM travora.users u WHERE u.id = $1`, [userId]);
    const userRow = userResult.rows[0];

    if (!userRow) {
      throw new ApiError(404, 'USER_NOT_FOUND', 'المستخدم غير موجود');
    }

    const target = channel === 'SMS' || channel === 'WHATSAPP' ? userRow.phone_e164 : userRow.email;

    await verifyOTP({
      userId,
      target,
      channel,
      purpose: 'REGISTER_VERIFY',
      code,
      pool,
      config,
    });

    const isPhoneChannel = channel === 'SMS' || channel === 'WHATSAPP';
    const verifySql = isPhoneChannel
      ? `UPDATE travora.users SET phone_verified_at = NOW(), is_phone_verified = TRUE, status = 'active', account_status = 'ACTIVE', updated_at = NOW() WHERE id = $1 RETURNING ${userColumns}`
      : `UPDATE travora.users SET email_verified_at = NOW(), is_email_verified = TRUE, status = 'active', account_status = 'ACTIVE', updated_at = NOW() WHERE id = $1 RETURNING ${userColumns}`;

    const updatedUserResult = await pool.query(verifySql, [userId]);
    const user = formatUser(updatedUserResult.rows[0]);
    const session = await createSession(pool, userId, deviceLabel, previousToken);

    return {
      message: 'تم تفعيل الحساب بنجاح',
      user,
      session,
    };
  }

  async function initiateLoginWithOTP({ identifier, password, channel = 'EMAIL', ipAddress }) {
    const cleanId = (identifier || '').trim();
    const isEmail = cleanId.includes('@');
    const lookupParam = isEmail ? cleanId.toLowerCase() : cleanId;

    await ensureDemoAccountIfNeeded(lookupParam);

    const query = isEmail
      ? `SELECT u.id, a.password_hash, u.status, u.deleted_at, ${publicFields}
         FROM travora.users u JOIN travora.auth_identities a ON a.user_id = u.id
         WHERE u.email = $1 AND a.provider = 'password'`
      : `SELECT u.id, a.password_hash, u.status, u.deleted_at, ${publicFields}
         FROM travora.users u JOIN travora.auth_identities a ON a.user_id = u.id
         WHERE (u.phone_e164 = $1 OR u.phone_number = $1) AND a.provider = 'password'`;

    const { rows } = await pool.query(query, [lookupParam]);
    const identity = rows[0];

    const verified = await verifyPassword(identity?.password_hash, password);
    if (!identity || !verified || identity.status !== 'active' || identity.deleted_at) {
      throw invalidCredentials();
    }

    const target = channel === 'SMS' || channel === 'WHATSAPP' ? identity.phone_e164 : identity.email;
    if (!target) {
      throw new ApiError(400, 'CHANNEL_NOT_AVAILABLE', `لا يوجد ${channel === 'EMAIL' ? 'بريد إلكتروني' : 'رقم هاتف'} مسجل لهذا الحساب`);
    }

    const otpInfo = await issueOTP({
      userId: identity.id,
      target,
      channel,
      purpose: 'LOGIN_OTP',
      ipAddress,
      pool,
      config,
    });

    return {
      message: 'تم إرسال رمز التحقق لإتمام تسجيل الدخول',
      userId: identity.id,
      verification: otpInfo,
    };
  }

  async function completeLoginWithOTP({ userId, channel, code, deviceLabel, previousToken }) {
    const userResult = await pool.query(`SELECT ${publicFields} FROM travora.users u WHERE u.id = $1`, [userId]);
    const userRow = userResult.rows[0];

    if (!userRow) {
      throw new ApiError(404, 'USER_NOT_FOUND', 'المستخدم غير موجود');
    }

    const target = channel === 'SMS' || channel === 'WHATSAPP' ? userRow.phone_e164 : userRow.email;

    await verifyOTP({
      userId,
      target,
      channel,
      purpose: 'LOGIN_OTP',
      code,
      pool,
      config,
    });

    await pool.query('UPDATE travora.users SET last_login_at = NOW() WHERE id = $1', [userId]);
    const user = await enrichUser(pool, formatUser(userRow));
    const session = await createSession(pool, userId, deviceLabel, previousToken);

    return {
      message: 'تم تسجيل الدخول بنجاح',
      user,
      session,
    };
  }

  async function resendOTP({ userId, channel, purpose, ipAddress }) {
    const userResult = await pool.query(`SELECT ${publicFields} FROM travora.users u WHERE u.id = $1`, [userId]);
    const user = userResult.rows[0];

    if (!user) {
      throw new ApiError(404, 'USER_NOT_FOUND', 'المستخدم غير موجود');
    }

    const target = channel === 'SMS' || channel === 'WHATSAPP' ? user.phone_e164 : user.email;
    if (!target) {
      throw new ApiError(400, 'TARGET_NOT_FOUND', 'القناة المطلوبة غير متوفرة لهذا المستخدم');
    }

    const otpInfo = await issueOTP({
      userId: user.id,
      target,
      channel,
      purpose,
      ipAddress,
      pool,
      config,
    });

    return {
      message: 'تم إعادة إرسال رمز التحقق بنجاح',
      verification: otpInfo,
    };
  }

  async function login(input, deviceLabel, previousToken) {
    const cleanEmail = (input.email || input.identifier || '').trim().toLowerCase();
    await ensureDemoAccountIfNeeded(cleanEmail);

    const { rows } = await pool.query(
      `SELECT u.id, a.password_hash, u.status, u.deleted_at
       FROM travora.users u JOIN travora.auth_identities a ON a.user_id = u.id
       WHERE u.email = $1 AND a.provider = 'password'`,
      [cleanEmail]
    );
    const identity = rows[0];
    const verified = await verifyPassword(identity?.password_hash, input.password);
    if (!identity || !verified || identity.status !== 'active' || identity.deleted_at) throw invalidCredentials();

    return withTransaction(pool, async (client) => {
      const result = await client.query(
        `SELECT ${publicFields}
         FROM travora.users u JOIN travora.auth_identities a ON a.user_id = u.id
         WHERE u.id = $1 AND u.status = 'active' AND u.deleted_at IS NULL
           AND a.provider = 'password' AND a.password_hash = $2 FOR UPDATE OF u, a`,
        [identity.id, identity.password_hash]
      );
      if (!result.rowCount) throw invalidCredentials();
      await client.query('UPDATE travora.users SET last_login_at = now() WHERE id = $1', [identity.id]);
      // Use pool (not the transaction client) for optional read-only enrichment so any
      // schema fallback never aborts the active PostgreSQL transaction (25P02).
      const user = await enrichUser(pool, formatUser(result.rows[0]));
      return { user, session: await createSession(client, identity.id, deviceLabel, previousToken) };
    });
  }

  async function authenticate(token) {
    if (!token) return null;
    const { rows } = await pool.query(
      `UPDATE travora.sessions s SET last_seen_at = now()
       FROM travora.users u WHERE s.user_id = u.id AND s.token_hash = $1
         AND s.revoked_at IS NULL AND s.expires_at > now() AND u.status = 'active' AND u.deleted_at IS NULL
       RETURNING ${publicFields}, s.id AS session_id`,
      [hashToken(token)]
    );
    if (!rows[0]) return null;
    const { session_id: sessionId, ...userRow } = rows[0];
    const user = await enrichUser(pool, formatUser(userRow));
    return { user, sessionId };
  }

  async function logout(auth) {
    await pool.query(
      'UPDATE travora.sessions SET revoked_at = COALESCE(revoked_at, now()) WHERE id = $1 AND user_id = $2',
      [auth.sessionId, auth.user.id]
    );
  }

  async function forgotPassword({ email, ipAddress = null } = {}) {
    const cleanEmail = String(email || '').trim().toLowerCase();
    if (!cleanEmail || !cleanEmail.includes('@')) {
      throw new ApiError(400, 'VALIDATION_ERROR', 'يرجى إدخال بريد إلكتروني صحيح.');
    }

    const userRes = await pool.query(
      `SELECT id, email, display_name FROM travora.users WHERE lower(email) = $1 LIMIT 1`,
      [cleanEmail]
    );
    const userRow = userRes.rows[0];
    if (!userRow) {
      return {
        sent: true,
        message: 'إذا كان البريد مسجلاً لدينا فقد تم إرسال رمز استعادة كلمة المرور.',
      };
    }

    const otpInfo = await issueOTP({
      userId: userRow.id,
      channel: 'EMAIL',
      purpose: 'PASSWORD_RESET',
      target: userRow.email,
      ipAddress,
      pool,
      config,
    });

    return {
      sent: true,
      message: 'تم إرسال رمز استعادة كلمة المرور إلى بريدك الإلكتروني بنجاح.',
      ...(otpInfo?.devCode ? { devCode: otpInfo.devCode } : {}),
    };
  }

  async function resetPassword({ email, code, newPassword } = {}) {
    const cleanEmail = String(email || '').trim().toLowerCase();
    if (!cleanEmail || !code || String(code).trim().length < 4) {
      throw new ApiError(400, 'VALIDATION_ERROR', 'يرجى إدخال البريد الإلكتروني ورمز التحقق.');
    }
    if (!newPassword || String(newPassword).length < 8) {
      throw new ApiError(400, 'VALIDATION_ERROR', 'يجب أن تكون كلمة المرور الجديدة 8 أحرف على الأقل.');
    }

    const userRes = await pool.query(
      `SELECT id, email FROM travora.users WHERE lower(email) = $1 LIMIT 1`,
      [cleanEmail]
    );
    const userRow = userRes.rows[0];
    if (!userRow) {
      throw new ApiError(400, 'INVALID_OTP', 'رمز التحقق غير صحيح أو منتهي الصلاحية.');
    }

    await verifyOTP(pool, {
      userId: userRow.id,
      channel: 'EMAIL',
      purpose: 'PASSWORD_RESET',
      code: String(code).trim(),
    });

    const newHash = await hashPassword(String(newPassword));
    await pool.query(
      `UPDATE travora.auth_identities
       SET password_hash = $2, updated_at = now()
       WHERE user_id = $1 AND provider = 'password'`,
      [userRow.id, newHash]
    );
    await pool.query(
      `UPDATE travora.sessions SET revoked_at = COALESCE(revoked_at, now()) WHERE user_id = $1`,
      [userRow.id]
    );

    return {
      reset: true,
      message: 'تم تغيير كلمة المرور بنجاح! يمكنك الآن تسجيل الدخول بكلمة المرور الجديدة.',
    };
  }

  function parseDeviceSummary(uaRaw) {
    const ua = String(uaRaw || '');
    if (!ua) return { deviceName: 'جهاز غير معروف', browser: 'متصفح', os: 'غير محدد', icon: '💻' };
    let browser = 'متصفح ويب';
    if (/Edg\//i.test(ua)) browser = 'Microsoft Edge';
    else if (/OPR\/|Opera/i.test(ua)) browser = 'Opera';
    else if (/Chrome\//i.test(ua) && !/Chromium/i.test(ua)) browser = 'Google Chrome';
    else if (/Firefox\//i.test(ua)) browser = 'Firefox';
    else if (/Safari\//i.test(ua) && !/Chrome/i.test(ua)) browser = 'Safari';

    let os = 'نظام غير محدد';
    let icon = '💻';
    if (/iPhone/i.test(ua)) {
      os = 'iPhone';
      icon = '📱';
    } else if (/iPad/i.test(ua)) {
      os = 'iPad';
      icon = '📱';
    } else if (/Android/i.test(ua)) {
      os = 'Android';
      icon = '📱';
    } else if (/Mac OS X|Macintosh/i.test(ua)) {
      os = 'macOS';
      icon = '💻';
    } else if (/Windows/i.test(ua)) {
      os = 'Windows';
      icon = '🖥️';
    } else if (/Linux/i.test(ua)) {
      os = 'Linux';
      icon = '💻';
    }

    return {
      deviceName: `${browser} على ${os}`,
      browser,
      os,
      icon,
    };
  }

  async function changePassword(auth, { currentPassword, newPassword, revokeOtherSessions: shouldRevokeOthers = true } = {}) {
    if (!auth?.user?.id) {
      throw new ApiError(401, 'AUTH_REQUIRED', 'يرجى تسجيل الدخول أولاً.');
    }
    if (!currentPassword || typeof currentPassword !== 'string') {
      throw new ApiError(400, 'VALIDATION_ERROR', 'يرجى إدخال كلمة المرور الحالية.');
    }
    if (!newPassword || typeof newPassword !== 'string' || newPassword.length < 8 || newPassword.length > 128) {
      throw new ApiError(400, 'VALIDATION_ERROR', 'يجب أن تتكون كلمة المرور الجديدة من 8 أحرف على الأقل.');
    }
    if (currentPassword === newPassword) {
      throw new ApiError(400, 'SAME_PASSWORD', 'يجب أن تختلف كلمة المرور الجديدة عن كلمة المرور الحالية.');
    }

    const { rows } = await pool.query(
      `SELECT password_hash FROM travora.auth_identities WHERE user_id = $1 AND provider = 'password' LIMIT 1`,
      [auth.user.id]
    );
    const identity = rows[0];
    const isMatch = await verifyPassword(identity?.password_hash, currentPassword);
    if (!identity || !isMatch) {
      throw new ApiError(401, 'INVALID_CURRENT_PASSWORD', 'كلمة المرور الحالية غير صحيحة.');
    }

    const newHash = await hashPassword(newPassword);
    await pool.query(
      `UPDATE travora.auth_identities
       SET password_hash = $2, updated_at = now()
       WHERE user_id = $1 AND provider = 'password'`,
      [auth.user.id, newHash]
    );

    let revokedCount = 0;
    if (shouldRevokeOthers && auth.sessionId) {
      const rev = await pool.query(
        `UPDATE travora.sessions
         SET revoked_at = COALESCE(revoked_at, now())
         WHERE user_id = $1 AND id <> $2 AND revoked_at IS NULL`,
        [auth.user.id, auth.sessionId]
      );
      revokedCount = rev.rowCount || 0;
    }

    return {
      changed: true,
      revokedOtherSessions: revokedCount,
      message:
        revokedCount > 0
          ? `تم تغيير كلمة المرور بنجاح وتسجيل الخروج من ${revokedCount} جهاز آخر.`
          : 'تم تغيير كلمة المرور بنجاح بأمان.',
    };
  }

  async function listSessions(auth) {
    if (!auth?.user?.id) {
      throw new ApiError(401, 'AUTH_REQUIRED', 'يرجى تسجيل الدخول أولاً.');
    }
    const { rows } = await pool.query(
      `SELECT id, device_label, created_at, last_seen_at, expires_at
       FROM travora.sessions
       WHERE user_id = $1 AND revoked_at IS NULL AND expires_at > now()
       ORDER BY (id = $2) DESC, last_seen_at DESC`,
      [auth.user.id, auth.sessionId]
    );
    return rows.map((row) => {
      const parsed = parseDeviceSummary(row.device_label);
      return {
        id: row.id,
        ...parsed,
        rawAgent: row.device_label || '',
        createdAt: row.created_at,
        lastSeenAt: row.last_seen_at,
        expiresAt: row.expires_at,
        isCurrent: row.id === auth.sessionId,
      };
    });
  }

  async function revokeSession(auth, sessionId) {
    if (!auth?.user?.id) {
      throw new ApiError(401, 'AUTH_REQUIRED', 'يرجى تسجيل الدخول أولاً.');
    }
    if (!sessionId) {
      throw new ApiError(400, 'VALIDATION_ERROR', 'معرّف الجلسة مطلوب.');
    }
    if (sessionId === auth.sessionId) {
      throw new ApiError(400, 'CANNOT_REVOKE_CURRENT', 'استخدم زر تسجيل الخروج لإنهاء جلستك الحالية.');
    }
    const res = await pool.query(
      `UPDATE travora.sessions
       SET revoked_at = COALESCE(revoked_at, now())
       WHERE id = $1 AND user_id = $2 AND revoked_at IS NULL`,
      [sessionId, auth.user.id]
    );
    if (!res.rowCount) {
      throw new ApiError(404, 'SESSION_NOT_FOUND', 'الجلسة غير موجودة أو تم إنهاؤها بالفعل.');
    }
    return { revoked: true };
  }

  async function revokeOtherSessions(auth) {
    if (!auth?.user?.id) {
      throw new ApiError(401, 'AUTH_REQUIRED', 'يرجى تسجيل الدخول أولاً.');
    }
    const res = await pool.query(
      `UPDATE travora.sessions
       SET revoked_at = COALESCE(revoked_at, now())
       WHERE user_id = $1 AND id <> $2 AND revoked_at IS NULL`,
      [auth.user.id, auth.sessionId]
    );
    return { revokedCount: res.rowCount || 0 };
  }

  return {
    register,
    registerUser: register,
    verifyAccountRegistration,
    initiateLoginWithOTP,
    completeLoginWithOTP,
    resendOTP,
    forgotPassword,
    resetPassword,
    changePassword,
    listSessions,
    revokeSession,
    revokeOtherSessions,
    login,
    authenticate,
    logout,
  };
}

const defaultService = createAuthService();

module.exports = createAuthService;
module.exports.createAuthService = createAuthService;
module.exports.registerUser = (args) => defaultService.register(args);
module.exports.verifyAccountRegistration = (args) => defaultService.verifyAccountRegistration(args);
module.exports.initiateLoginWithOTP = (args) => defaultService.initiateLoginWithOTP(args);
module.exports.completeLoginWithOTP = (args) => defaultService.completeLoginWithOTP(args);
module.exports.resendOTP = (args) => defaultService.resendOTP(args);
module.exports.login = (args) => defaultService.login(args);
module.exports.authenticate = (args) => defaultService.authenticate(args);
module.exports.logout = (args) => defaultService.logout(args);
