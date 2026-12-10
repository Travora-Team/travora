import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { TravoraBrandLogo } from '../../../shared/components/TravoraBrandLogo';
import { useAuth } from '../../../shared/context/AuthContext';
import { useLanguage } from '../../../shared/context/LanguageContext';

export default function PartnerStatusScreen() {
  const { user, refreshUser, logoutUser } = useAuth();
  const { isAr, dir, toggleLang } = useLanguage();
  const navigate = useNavigate();
  const [checking, setChecking] = useState(false);

  const appStatus = user?.applicationStatus || 'submitted';
  const isApproved = appStatus === 'approved' || user?.providerStatus === 'active';
  const isRejected = appStatus === 'rejected';

  const handleCheckStatus = async () => {
    setChecking(true);
    try {
      const updated = await refreshUser();
      if (updated && (updated.applicationStatus === 'approved' || updated.providerStatus === 'active')) {
        navigate(`/provider/${updated.providerType || 'hotel'}`, { replace: true });
      }
    } finally {
      setChecking(false);
    }
  };

  return (
    <main
      dir={dir}
      className="relative flex min-h-screen w-full flex-col overflow-x-hidden bg-[#D8ECFB] font-['Cairo'] text-[#0B2B61] lg:h-screen lg:overflow-hidden"
    >
      {/* Fixed full-screen scenic background */}
      <div className="pointer-events-none fixed inset-0 z-0 h-screen w-screen" aria-hidden="true">
        <img
          src="/images/travora-login-hero.png"
          alt=""
          className="h-full w-full object-cover object-center"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-[#EAF6FF]/45 via-transparent to-[#0B2B61]/10" />
      </div>

      {/* Slim top bar with clickable logo -> Home + Language Toggle */}
      <div
        dir="ltr"
        className="relative z-30 flex shrink-0 items-center justify-between px-4 pt-3 pb-1 sm:px-8 lg:px-12"
      >
        <Link
          to="/"
          aria-label={isAr ? 'العودة إلى الصفحة الرئيسية' : 'Back to Home'}
          className="inline-flex items-center rounded-xl border border-white/80 bg-white/80 px-3 py-1 shadow-xs backdrop-blur-md transition hover:bg-white"
        >
          <TravoraBrandLogo compact />
        </Link>

        <button
          type="button"
          onClick={toggleLang}
          className="inline-flex items-center gap-1.5 rounded-full border border-white/80 bg-white/85 px-3 py-1 text-[11px] font-extrabold text-[#0B3B7E] shadow-xs backdrop-blur-md transition hover:bg-white"
        >
          <span>🌐</span>
          <span>{isAr ? 'English' : 'العربية'}</span>
        </button>
      </div>

      {/* Centered Status Card */}
      <div className="relative z-20 flex flex-1 items-center justify-center px-4 py-4">
        <div className="w-full max-w-[490px] rounded-[24px] border border-white/85 bg-white/95 p-5 shadow-[0_20px_60px_rgba(10,55,120,0.18)] backdrop-blur-xl sm:p-6">
          {/* Status Icon & Pill */}
          <div className="flex flex-col items-center text-center">
            <div
              className={`mb-2.5 flex size-14 items-center justify-center rounded-full border text-2xl ${
                isApproved
                  ? 'border-emerald-200 bg-emerald-50'
                  : isRejected
                    ? 'border-red-200 bg-red-50'
                    : 'border-amber-200 bg-amber-50'
              }`}
            >
              {isApproved ? '🎉' : isRejected ? '❌' : '⏳'}
            </div>

            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-extrabold ${
                isApproved
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                  : isRejected
                    ? 'border-red-200 bg-red-50 text-red-700'
                    : 'border-amber-200 bg-amber-50 text-amber-800'
              }`}
            >
              {isApproved
                ? isAr
                  ? 'تم اعتماد وتوثيق حسابك بنجاح'
                  : 'Your Partner Account is Approved!'
                : isRejected
                  ? isAr
                    ? 'تم رفض طلب التوثيق من الإدارة'
                    : 'Verification Request Declined'
                  : isAr
                    ? 'حسابك قيد المراجعة والتوثيق من الإدارة'
                    : 'Account Under Admin Review'}
            </span>

            <h1 className="mt-2.5 text-lg font-black text-[#0D2447]">
              {isApproved
                ? isAr
                  ? `أهلاً بك في لوحة تحكم «${user?.providerName || 'منشأتك'}»`
                  : `Welcome to ${user?.providerName || 'Your Dashboard'}`
                : isRejected
                  ? isAr
                    ? `تعذر اعتماد طلب «${user?.providerName || 'منشأتك'}» حالياً`
                    : `Application for ${user?.providerName || 'Your Business'} was Declined`
                  : isAr
                    ? `طلب توثيق «${user?.providerName || 'منشأتك'}» قيد المراجعة`
                    : `${user?.providerName || 'Your Business'} is Pending Verification`}
            </h1>

            <p className="mt-1 text-xs leading-relaxed text-[#64748B]">
              {isApproved
                ? isAr
                  ? 'تم تفعيل حسابك وإرسال بريد التأكيد. يمكنك الدخول الآن لإدارة خدماتك وحجوزاتك.'
                  : 'Your account is active and a confirmation email has been sent.'
                : isRejected
                  ? isAr
                    ? 'تم إرسال بريد إلكتروني بتفاصيل القرار وسبب الرفض إلى بريدك المسجل.'
                    : 'An email explaining the rejection reason has been sent to your registered inbox.'
                  : isAr
                    ? 'تم إرسال بريد تأكيد استلام الطلب إليك وإشعار فوري للأدمن. ستصلك رسالة بريد إلكتروني فور الموافقة وتفعيل لوحة التحكم.'
                    : 'A confirmation email was sent to you and an alert was sent to our Admin team. You will be notified by email as soon as your account is approved.'}
            </p>
          </div>

          {/* Rejection Reason Highlight Box */}
          {isRejected && (
            <div className="mt-3.5 rounded-2xl border border-red-200 bg-red-50/90 p-3.5 text-right">
              <div className="text-[11px] font-black text-red-800">
                {isAr ? 'سبب الرفض الموضح من الإدارة:' : 'Rejection Reason from Admin:'}
              </div>
              <p className="mt-1 text-xs font-bold leading-relaxed text-red-900">
                {user?.decisionNotes ||
                  (isAr
                    ? 'يرجى استكمال المستندات والتراخيص السياحية المطلوبة وإعادة التقديم.'
                    : 'Please complete the required tourism licenses and resubmit.')}
              </p>
            </div>
          )}

          {/* 3-Step Verification Progress (when pending) */}
          {!isRejected && !isApproved && (
            <div className="mt-4 grid grid-cols-3 gap-2 text-center">
              <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-2">
                <div className="text-[11px] font-black text-emerald-700">
                  ✓ {isAr ? '1. استلام الطلب' : '1. Submitted'}
                </div>
                <div className="mt-0.5 text-[10px] text-emerald-800/80">
                  {isAr ? 'تم إرسال البريد' : 'Emails sent'}
                </div>
              </div>
              <div className="rounded-xl border border-amber-200 bg-amber-50/80 p-2">
                <div className="text-[11px] font-black text-amber-800">
                  ⏳ {isAr ? '2. مراجعة الأدمن' : '2. Admin Review'}
                </div>
                <div className="mt-0.5 text-[10px] text-amber-900/80">
                  {isAr ? 'جاري فحص التراخيص' : 'In progress'}
                </div>
              </div>
              <div className="rounded-xl border border-[#DCEBFA] bg-[#F8FAFC] p-2">
                <div className="text-[11px] font-black text-[#64748B]">
                  3. {isAr ? 'تفعيل اللوحة' : 'Activation'}
                </div>
                <div className="mt-0.5 text-[10px] text-[#94A3B8]">
                  {isAr ? 'إشعار بالبريد' : 'Email notice'}
                </div>
              </div>
            </div>
          )}

          {/* Reference & Email Info */}
          {user && (
            <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#DCEBFA] bg-[#F8FAFC] px-3.5 py-2 text-[11px]">
              <span className="font-bold text-[#64748B]">
                {isAr ? 'البريد المسجل:' : 'Registered Email:'}{' '}
                <strong dir="ltr" className="text-[#0D2447]">
                  {user.email}
                </strong>
              </span>
              {user.registrationReference && (
                <span className="font-mono font-extrabold text-[#0099FF]">
                  {user.registrationReference}
                </span>
              )}
            </div>
          )}

          {/* Actions */}
          <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
            {isApproved ? (
              <Link
                to={`/provider/${user?.providerType || 'hotel'}`}
                className="inline-flex h-10 items-center rounded-full bg-gradient-to-r from-[#0843A6] to-[#0099FF] px-5 text-xs font-extrabold text-white shadow-sm"
              >
                {isAr ? 'دخول لوحة تحكم الشريك ←' : 'Open Partner Dashboard →'}
              </Link>
            ) : isRejected ? (
              <Link
                to="/partner-register"
                className="inline-flex h-10 items-center rounded-full bg-gradient-to-r from-[#0843A6] to-[#0099FF] px-5 text-xs font-extrabold text-white shadow-sm"
              >
                {isAr ? 'تقديم طلب جديد بعد التعديل ←' : 'Submit Updated Application →'}
              </Link>
            ) : (
              <button
                type="button"
                disabled={checking}
                onClick={handleCheckStatus}
                className="inline-flex h-10 items-center gap-1.5 rounded-full bg-gradient-to-r from-[#0843A6] to-[#0099FF] px-5 text-xs font-extrabold text-white shadow-sm transition hover:-translate-y-0.5 disabled:opacity-60"
              >
                <span>🔄</span>
                <span>
                  {checking
                    ? isAr
                      ? 'جارٍ التحقق...'
                      : 'Checking...'
                    : isAr
                      ? 'تحديث حالة الموافقة'
                      : 'Refresh Approval Status'}
                </span>
              </button>
            )}

            <Link
              to="/"
              className="inline-flex h-10 items-center rounded-full border border-[#DCEBFA] bg-white px-4 text-xs font-bold text-[#475569] hover:bg-[#F8FAFC]"
            >
              {isAr ? 'الرئيسية' : 'Home'}
            </Link>

            {user && (
              <button
                type="button"
                onClick={async () => {
                  await logoutUser();
                  navigate('/login');
                }}
                className="inline-flex h-10 items-center rounded-full border border-red-200 bg-red-50 px-3.5 text-xs font-bold text-red-600 hover:bg-red-100"
              >
                {isAr ? 'خروج' : 'Sign Out'}
              </button>
            )}
          </div>
        </div>
      </div>
    </main>
  );
}
