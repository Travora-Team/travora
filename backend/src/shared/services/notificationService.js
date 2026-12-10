const fs = require('fs');
const path = require('path');
const { Resend } = require('resend');
const twilio = require('twilio');
const env = require('../config/env');
const ApiError = require('../utils/ApiError');

const LOGO_ASSET_PATH = path.join(__dirname, '..', 'assets', 'travora-logo.png');
let cachedLogoBuffer = null;

function getInlineLogoAttachment() {
  try {
    if (!cachedLogoBuffer && fs.existsSync(LOGO_ASSET_PATH)) {
      cachedLogoBuffer = fs.readFileSync(LOGO_ASSET_PATH);
    }
    if (!cachedLogoBuffer) return [];
    return [
      {
        filename: 'travora-logo.png',
        content: cachedLogoBuffer,
        content_id: 'travora-logo',
      },
    ];
  } catch {
    return [];
  }
}

let resendInstance = null;
function getResendClient() {
  if (!resendInstance) {
    const apiKey = env.RESEND_API_KEY;
    if (!apiKey) return null;
    resendInstance = new Resend(apiKey);
  }
  return resendInstance;
}

let twilioInstance = null;
function getTwilioClient() {
  if (!twilioInstance) {
    const sid = env.TWILIO_ACCOUNT_SID;
    const token = env.TWILIO_AUTH_TOKEN;
    if (!sid || !token) return null;
    try {
      twilioInstance = twilio(sid, token);
    } catch {
      twilioInstance = null;
    }
  }
  return twilioInstance;
}

const isDevFallbackEnabled = (customFallback) => {
  if (customFallback === true) return true;
  return env.NODE_ENV !== 'production' && String(env.OTP_DEV_FALLBACK) === 'true';
};

/**
 * القالب الموحد الخفيف المتوافق مع Gmail / Apple Mail / Outlook بهوية Travora السماوية الفاخرة
 */
function wrapTravoraEmailCard({
  title,
  badgeText = '',
  headingHtml,
  subtitleHtml = '',
  bodyHtml = '',
  ctaLabel = 'زيارة منصة Travora ←',
  ctaUrl = 'http://localhost:5173',
  securityNote = 'إذا لم تطلب هذه الرسالة، يرجى تجاهلها أو التواصل معنا فوراً.',
  hasInlineLogo = true,
}) {
  const logoHtml = hasInlineLogo
    ? `<img src="cid:travora-logo" alt="Travora — More Than a Destination" width="165" style="display:block; margin:0 auto; max-width:165px; height:auto; border:0;" />`
    : `<div style="font-family:Georgia, 'Times New Roman', serif; font-size:30px; font-weight:900; color:#072B61; letter-spacing:0.3px;">Travora<span style="color:#0099FF;">.</span></div>
       <div style="font-size:11px; color:#475569; margin-top:2px;">More Than a Destination</div>`;

  return `<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${title}</title>
</head>
<body style="margin:0; padding:0; background-color:#EAF4FD; font-family:'Segoe UI', Tahoma, Arial, sans-serif; direction:rtl; text-align:right; color:#0D2447;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color:#EAF4FD; padding:28px 14px;">
    <tr>
      <td align="center">
        <!-- Main Light-Luxury White Card -->
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width:580px; background-color:#FFFFFF; border-radius:26px; overflow:hidden; border:1px solid #DCEBFA; box-shadow:0 18px 46px rgba(13,36,71,0.08);">

          <!-- Top Clean White Logo Header -->
          <tr>
            <td align="center" style="background-color:#FFFFFF; padding:22px 28px 16px; border-bottom:1px solid #EEF5FC;">
              ${logoHtml}
              ${
                badgeText
                  ? `<div style="margin-top:10px; display:inline-block; background-color:#EEF8FF; border:1px solid #BCE3FF; color:#0077CC; font-size:11px; font-weight:800; padding:4px 14px; border-radius:999px;">${badgeText}</div>`
                  : ''
              }
            </td>
          </tr>

          <!-- Subtle Sky-Ocean Wave Accent Strip -->
          <tr>
            <td style="height:5px; background:linear-gradient(90deg, #00C4FF 0%, #0088FF 55%, #00C8A8 100%);"></td>
          </tr>

          <!-- Main Content -->
          <tr>
            <td style="padding:30px 32px 24px; background:linear-gradient(180deg, #F8FCFF 0%, #FFFFFF 38%); text-align:center;">
              <h1 style="margin:0 0 10px; font-size:24px; font-weight:900; color:#0D2447; line-height:1.4;">
                ${headingHtml}
              </h1>
              ${
                subtitleHtml
                  ? `<p style="margin:0 0 22px; font-size:14px; line-height:1.8; color:#475569;">${subtitleHtml}</p>`
                  : ''
              }

              ${bodyHtml}

              ${
                securityNote
                  ? `<p style="margin:18px 0 20px; padding-top:14px; border-top:1px solid #EEF4FA; font-size:12px; color:#64748B; line-height:1.7;">${securityNote}</p>`
                  : ''
              }

              <!-- Rounded Sky-Blue CTA Pill Button -->
              <table role="presentation" cellspacing="0" cellpadding="0" border="0" style="margin:0 auto;">
                <tr>
                  <td align="center" style="border-radius:999px; background:linear-gradient(90deg, #0099FF 0%, #006CE6 100%); box-shadow:0 8px 20px rgba(0,136,255,0.28);">
                    <a href="${ctaUrl}" style="display:inline-block; padding:12px 32px; font-size:14px; font-weight:800; color:#FFFFFF; text-decoration:none; border-radius:999px;">
                      ${ctaLabel}
                    </a>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Soft Sky Wave Footer -->
          <tr>
            <td align="center" style="background:linear-gradient(180deg, #FFFFFF 0%, #EBF5FE 100%); padding:18px 28px 22px; border-top:1px solid #EEF5FC;">
              <div style="display:inline-block; background-color:#F4F9FF; border:1px solid #DCEBFA; border-radius:999px; padding:6px 20px; font-size:12px; font-weight:800; color:#0D2447;">
                💙 مع تحيات فريق Travora
              </div>
              <p style="margin:10px 0 0; font-size:11px; color:#94A3B8;">
                © ${new Date().getFullYear()} Travora — More Than a Destination • منصة السياحة الذكية
              </p>
            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

/**
 * بناء قالب البريد الإلكتروني لرموز التحقق (OTP) مطابقاً تماماً لقالب Travora السماوي الخفيف
 */
function buildTravoraEmailTemplate({ code, purpose, expiryMinutes, frontendUrl, hasInlineLogo = true }) {
  const isRegister = purpose === 'REGISTER_VERIFY';
  const headingHtml = isRegister
    ? `مرحباً بك في <span style="color:#0099FF;">Travora</span> !`
    : `رمز الأمان للدخول إلى <span style="color:#0099FF;">Travora</span>`;
  const subtitleHtml = isRegister
    ? 'شكراً لك على إنشاء حسابك معنا. يرجى استخدام رمز التحقق أدناه لإكمال تفعيل حسابك والبدء في رحلتك.'
    : 'تلقينا طلباً لتسجيل الدخول إلى حسابك. يرجى استخدام رمز التحقق أدناه لإتمام الدخول بأمان.';

  const quickCopyUrl = `${frontendUrl}/login?copyCode=${encodeURIComponent(code)}`;

  const bodyHtml = `
    <!-- Light-Sky Shield OTP Pill Box -->
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color:#EEF6FE; border:1px solid #CFE5FA; border-radius:18px; padding:16px 20px; margin:0 auto 14px;">
      <tr>
        <td align="center">
          <table role="presentation" cellspacing="0" cellpadding="0" border="0" style="margin:0 auto;">
            <tr>
              <td valign="middle" style="padding-left:12px;">
                <span style="display:inline-block; width:38px; height:38px; line-height:38px; text-align:center; border-radius:12px; background:linear-gradient(135deg, #00A3FF, #0066E6); color:#FFFFFF; font-size:18px; font-weight:900;">✓</span>
              </td>
              <td valign="middle" style="padding-left:14px; font-size:13px; font-weight:800; color:#334155;">
                رمز التحقق الخاص بك:
              </td>
              <td valign="middle">
                <div dir="ltr" style="display:inline-block; background-color:#FFFFFF; border:1px solid #BAE6FD; border-radius:12px; padding:8px 18px; font-family:'Courier New', Courier, monospace; font-size:30px; font-weight:900; letter-spacing:6px; color:#0B4DB8; user-select:all; -webkit-user-select:all;">
                  ${code}
                </div>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
    <p style="margin:6px 0 0; font-size:12px; font-weight:700; color:#475569;">
      ⏱️ هذا الرمز صالح لمدة <strong style="color:#0D2447;">${expiryMinutes} دقائق</strong> فقط ويُستخدم لمرة واحدة.
    </p>
  `;

  return wrapTravoraEmailCard({
    title: isRegister ? 'مرحباً بك في Travora — رمز التفعيل' : 'رمز التحقق لتسجيل الدخول — Travora',
    headingHtml,
    subtitleHtml,
    bodyHtml,
    ctaLabel: 'زيارة منصة Travora ←',
    ctaUrl: quickCopyUrl,
    securityNote: 'إذا لم تطلب هذا الرمز، يرجى تجاهل هذه الرسالة أو التواصل معنا فوراً.',
    hasInlineLogo,
  });
}

/**
 * 1. إرسال رمز التحقق الفعلي عبر البريد الإلكتروني (Resend API)
 */
async function sendEmailOTP(toEmail, code, purpose, { devFallback } = {}) {
  const expiryMinutes = env.OTP_EXPIRY_MINUTES || 5;
  const isRegister = purpose === 'REGISTER_VERIFY';
  const subject = isRegister
    ? `${code} — رمز تفعيل حسابك في منصة Travora ✈️`
    : `${code} — رمز التحقق لتسجيل الدخول في Travora 🔐`;

  const frontendUrl = (process.env.CORS_ORIGINS || 'http://localhost:5173').split(',')[0].trim();
  const attachments = getInlineLogoAttachment();
  const html = buildTravoraEmailTemplate({
    code,
    purpose,
    expiryMinutes,
    frontendUrl,
    hasInlineLogo: attachments.length > 0,
  });

  const textVersion = [
    `Travora — اكتشف أكثر من مجرد وجهة`,
    ``,
    isRegister ? 'تفعيل حسابك الجديد في Travora' : 'تسجيل الدخول الآمن إلى Travora',
    `رمز التحقق الخاص بك: ${code}`,
    `صالح لمدة ${expiryMinutes} دقائق فقط.`,
  ].join('\n');

  try {
    const resend = getResendClient();
    if (!resend) {
      if (isDevFallbackEnabled(devFallback)) {
        console.warn(`[DEV FALLBACK - EMAIL SIMULATED] OTP for ${toEmail}: ${code}`);
        return { delivered: false, fallback: 'DEV_CONSOLE' };
      }
      throw new ApiError(502, 'EMAIL_NOT_CONFIGURED', 'خدمة البريد الإلكتروني غير مهيأة حالياً.');
    }

    const { data, error } = await resend.emails.send({
      from: env.RESEND_FROM_EMAIL || 'Travora <notifications@orthino.com>',
      to: [toEmail],
      subject,
      html,
      text: textVersion,
      ...(attachments.length > 0 ? { attachments } : {}),
    });

    if (error) {
      if (isDevFallbackEnabled(devFallback)) {
        console.warn(`[DEV FALLBACK - RESEND] OTP for ${toEmail}: ${code} (Reason: ${error.message})`);
        return { delivered: false, fallback: 'DEV_CONSOLE' };
      }
      throw new ApiError(502, 'EMAIL_SEND_FAILED', `فشل إرسال البريد الإلكتروني: ${error.message}`);
    }

    return { delivered: true, channel: 'EMAIL', messageId: data?.id };
  } catch (err) {
    if (isDevFallbackEnabled(devFallback)) {
      console.warn(`[DEV FALLBACK - RESEND] OTP for ${toEmail}: ${code} (Reason: ${err.message})`);
      return { delivered: false, fallback: 'DEV_CONSOLE' };
    }
    throw err instanceof ApiError
      ? err
      : new ApiError(502, 'EMAIL_SEND_FAILED', `فشل في إرسال البريد الإلكتروني: ${err.message}`);
  }
}

/**
 * 2. إرسال رمز التحقق الفعلي عبر الرسائل النصية (Twilio SMS)
 */
async function sendSmsOTP(toPhone, code, purpose, { devFallback } = {}) {
  const expiryMinutes = env.OTP_EXPIRY_MINUTES || 5;
  const actionText = purpose === 'REGISTER_VERIFY' ? 'لتفعيل حسابك الجديد' : 'لتسجيل الدخول الآمن';
  const frontendHost = new URL(
    (process.env.CORS_ORIGINS || 'http://localhost:5173').split(',')[0].trim()
  ).hostname;

  const smsBody = [
    `✈️ Travora | اكتشف أكثر من مجرد وجهة`,
    `رمز التحقق الخاص بك ${actionText}:`,
    `${code}`,
    `⏱️ صالح لمدة ${expiryMinutes} دقائق. لا تشاركه مع أحد.`,
    `@${frontendHost} #${code}`,
  ].join('\n');

  try {
    const twilioClient = getTwilioClient();
    if (!twilioClient || !env.TWILIO_PHONE_NUMBER) {
      if (isDevFallbackEnabled(devFallback)) {
        console.warn(`[DEV FALLBACK - SMS SIMULATED] OTP for ${toPhone}: ${code}`);
        return { delivered: false, fallback: 'DEV_CONSOLE' };
      }
      throw new ApiError(502, 'SMS_NOT_CONFIGURED', 'خدمة الرسائل النصية Twilio غير مهيأة حالياً.');
    }

    const msg = await twilioClient.messages.create({
      body: smsBody,
      from: env.TWILIO_PHONE_NUMBER,
      to: toPhone,
    });
    return { delivered: true, channel: 'SMS', sid: msg.sid };
  } catch (err) {
    if (isDevFallbackEnabled(devFallback)) {
      console.warn(`[DEV FALLBACK - TWILIO SMS] OTP for ${toPhone}: ${code} (${err.message})`);
      return { delivered: false, fallback: 'DEV_CONSOLE' };
    }
    throw new ApiError(502, 'SMS_SEND_FAILED', `فشل إرسال الرسالة النصية عبر Twilio: ${err.message}`);
  }
}

/**
 * 3. إرسال رمز التحقق الفعلي عبر واتساب (Twilio WhatsApp)
 */
async function sendWhatsAppOTP(toPhone, code, purpose, { devFallback } = {}) {
  const expiryMinutes = env.OTP_EXPIRY_MINUTES || 5;
  const actionText = purpose === 'REGISTER_VERIFY' ? 'تفعيل حسابك الجديد' : 'تسجيل الدخول الآمن';
  const fromNum = env.TWILIO_WHATSAPP_NUMBER || env.TWILIO_PHONE_NUMBER;
  const fromWhatsApp = fromNum && fromNum.startsWith('whatsapp:') ? fromNum : `whatsapp:${fromNum}`;
  const toWhatsApp = toPhone.startsWith('whatsapp:') ? toPhone : `whatsapp:${toPhone}`;

  const whatsappBody = [
    `🌍 *Travora | اكتشف أكثر من مجرد وجهة*`,
    `رمز التحقق الخاص بك لـ *${actionText}* هو: *${code}*`,
    `⏱️ صالح لمدة ${expiryMinutes} دقائق فقط.`,
  ].join('\n');

  try {
    const twilioClient = getTwilioClient();
    if (!twilioClient || !fromNum) {
      if (isDevFallbackEnabled(devFallback)) {
        console.warn(`[DEV FALLBACK - WHATSAPP SIMULATED] OTP for ${toPhone}: ${code}`);
        return { delivered: false, fallback: 'DEV_CONSOLE' };
      }
      throw new ApiError(502, 'WHATSAPP_NOT_CONFIGURED', 'خدمة واتساب غير مهيأة حالياً.');
    }

    const msg = await twilioClient.messages.create({
      body: whatsappBody,
      from: fromWhatsApp,
      to: toWhatsApp,
    });
    return { delivered: true, channel: 'WHATSAPP', sid: msg.sid };
  } catch (err) {
    if (isDevFallbackEnabled(devFallback)) {
      console.warn(`[DEV FALLBACK - TWILIO WHATSAPP] OTP for ${toPhone}: ${code} (${err.message})`);
      return { delivered: false, fallback: 'DEV_CONSOLE' };
    }
    throw new ApiError(502, 'WHATSAPP_SEND_FAILED', `فشل إرسال رسالة واتساب: ${err.message}`);
  }
}

/**
 * 4. إرسال رسائل البريد الإلكتروني لدورة انضمام وتوثيق شركاء الخدمة بنفس القالب السماوي الفاخر
 */
async function sendPartnerLifecycleEmail(type, payload = {}) {
  const {
    toEmail,
    partnerName = 'منشأة سياحية',
    applicantName = 'شريك ترافورا',
    partnerTypeLabel = 'شريك خدمة',
    registrationReference = '',
    decisionNotes = '',
    contactEmail = '',
    contactPhone = '',
  } = payload;

  if (!toEmail) return { delivered: false, reason: 'NO_RECIPIENT' };

  const frontendUrl = (process.env.CORS_ORIGINS || 'http://localhost:5173').split(',')[0].trim();
  const attachments = getInlineLogoAttachment();

  let subject = '';
  let badgeText = '';
  let headingHtml = '';
  let subtitleHtml = '';
  let bodyHtml = '';
  let ctaLabel = 'زيارة منصة Travora ←';
  let ctaUrl = frontendUrl;

  if (type === 'PARTNER_SUBMITTED_TO_PARTNER') {
    subject = `⏳ تم استلام طلب توثيق «${partnerName}» في Travora — قيد المراجعة`;
    badgeText = 'الحساب قيد المراجعة والتوثيق';
    headingHtml = `مرحباً ${applicantName} في <span style="color:#0099FF;">Travora</span> !`;
    subtitleHtml = `تم استلام طلب توثيق منشأتك <strong>«${partnerName}»</strong> (${partnerTypeLabel}) بنجاح، وحسابك الآن قيد المراجعة من فريق الإدارة.`;
    bodyHtml = `
      <div style="background:#FFF8EE; border:1px solid #FED7AA; border-radius:16px; padding:16px; text-align:center;">
        <div style="font-size:12px; color:#9A3412; font-weight:800;">رقم مرجع الطلب والترخيص:</div>
        <div dir="ltr" style="font-family:monospace; font-size:20px; font-weight:900; color:#0D2447; margin-top:4px;">${registrationReference}</div>
        <div style="font-size:12px; color:#9A3412; margin-top:6px;">سنرسل لك بريداً فور اعتماد حسابك وتفعيل لوحة التحكم.</div>
      </div>
    `;
    ctaLabel = 'متابعة حالة حسابك ←';
    ctaUrl = `${frontendUrl}/login`;
  } else if (type === 'PARTNER_SUBMITTED_TO_ADMIN') {
    subject = `🔔 طلب توثيق شريك جديد بانتظار المراجعة — ${partnerName}`;
    badgeText = 'تنبيه إداري • طلب توثيق جديد';
    headingHtml = `طلب توثيق شريك جديد في <span style="color:#0099FF;">Travora</span>`;
    subtitleHtml = 'قام شريك خدمة جديد بتسجيل منشأته عبر بوابة الشركاء وبانتظار قرار المراجعة والاعتماد:';
    bodyHtml = `
      <div style="background:#EEF6FE; border:1px solid #CFE5FA; border-radius:16px; padding:16px; text-align:right; font-size:13px; line-height:1.9; color:#0D2447;">
        <div><strong>المنشأة:</strong> ${partnerName} (${partnerTypeLabel})</div>
        <div><strong>مقدم الطلب:</strong> ${applicantName}</div>
        <div><strong>البريد:</strong> ${contactEmail} • <strong>الهاتف:</strong> ${contactPhone}</div>
        <div><strong>الترخيص / المرجع:</strong> <span dir="ltr" style="font-family:monospace; font-weight:800;">${registrationReference}</span></div>
      </div>
    `;
    ctaLabel = 'فتح لوحة تحكم الأدمن للمراجعة ←';
    ctaUrl = `${frontendUrl}/admin?tab=applications`;
  } else if (type === 'PARTNER_APPROVED_TO_PARTNER') {
    subject = `🎉 تمت الموافقة على توثيق «${partnerName}» في Travora — حسابك نشط الآن!`;
    badgeText = 'تم الاعتماد والتفعيل ✓';
    headingHtml = `مبارك! تم تفعيل حسابك في <span style="color:#0099FF;">Travora</span>`;
    subtitleHtml = `يسعدنا إبلاغك بأن فريق إدارة Travora قد اعتمد منشأتك <strong>«${partnerName}»</strong> رسمياً وأصبحت لوحة التحكم الخاصة بك نشطة الآن.`;
    bodyHtml = `
      <div style="background:#ECFDF5; border:1px solid #A7F3D0; border-radius:16px; padding:16px; text-align:right;">
        <div style="font-size:12px; color:#065F46; font-weight:800;">ملاحظة فريق التوثيق:</div>
        <div style="font-size:13px; color:#0D2447; margin-top:4px; line-height:1.7;">${decisionNotes || 'تم استيفاء جميع التراخيص واعتماد الشريك بنجاح.'}</div>
      </div>
    `;
    ctaLabel = 'دخول لوحة تحكم الشريك ←';
    ctaUrl = `${frontendUrl}/login`;
  } else if (type === 'PARTNER_REJECTED_TO_PARTNER') {
    subject = `❌ تحديث حول طلب توثيق «${partnerName}» في Travora`;
    badgeText = 'تحديث حالة الطلب';
    headingHtml = `تحديث بخصوص طلب توثيق «${partnerName}»`;
    subtitleHtml = 'بعد مراجعة طلب الانضمام والبيانات المرفقة من قِبل فريق التوثيق، تعذر قبول الطلب حالياً للسبب التالي:';
    bodyHtml = `
      <div style="background:#FEF2F2; border:1px solid #FECACA; border-radius:16px; padding:16px; text-align:right;">
        <div style="font-size:12px; color:#991B1B; font-weight:800;">سبب الرفض الموضح من الإدارة:</div>
        <div style="font-size:14px; font-weight:700; color:#7F1D1D; margin-top:6px; line-height:1.7;">${decisionNotes || 'يرجى استكمال المستندات والتراخيص المطلوبة وإعادة التقديم.'}</div>
      </div>
    `;
    ctaLabel = 'إعادة التقديم بعد التعديل ←';
    ctaUrl = `${frontendUrl}/partner-register`;
  } else {
    return { delivered: false, reason: 'UNKNOWN_TYPE' };
  }

  const html = wrapTravoraEmailCard({
    title: subject,
    badgeText,
    headingHtml,
    subtitleHtml,
    bodyHtml,
    ctaLabel,
    ctaUrl,
    hasInlineLogo: attachments.length > 0,
  });

  try {
    const resend = getResendClient();
    if (!resend) {
      console.log(`[PARTNER EMAIL SIMULATED - ${type}] To: ${toEmail} | Subject: ${subject}`);
      return { delivered: false, simulated: true, to: toEmail };
    }
    const { data, error } = await resend.emails.send({
      from: env.RESEND_FROM_EMAIL || 'Travora <notifications@orthino.com>',
      to: [toEmail],
      subject,
      html,
      ...(attachments.length > 0 ? { attachments } : {}),
    });
    if (error) {
      console.warn(`[PARTNER EMAIL FALLBACK - ${type}] To: ${toEmail} | Error: ${error.message}`);
      return { delivered: false, simulated: true, to: toEmail, error: error.message };
    }
    return { delivered: true, messageId: data?.id, to: toEmail };
  } catch (err) {
    console.warn(`[PARTNER EMAIL ERROR - ${type}] To: ${toEmail} | ${err.message}`);
    return { delivered: false, simulated: true, to: toEmail, error: err.message };
  }
}

module.exports = {
  sendEmailOTP,
  sendSmsOTP,
  sendWhatsAppOTP,
  buildTravoraEmailTemplate,
  sendPartnerLifecycleEmail,
};
