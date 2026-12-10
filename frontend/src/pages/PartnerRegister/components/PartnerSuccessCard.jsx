import { Link } from 'react-router-dom';
import { TravoraBrandLogo } from '../../../shared/components/TravoraBrandLogo';
import { useAuth } from '../../../shared/context/AuthContext';
import { useLanguage } from '../../../shared/context/LanguageContext';

export function PartnerSuccessCard({ submittedResult, onReset }) {
  const { user } = useAuth();
  const { isAr, dir } = useLanguage();
  const app = submittedResult?.application || {};
  const details = app.details_json || {};

  return (
    <main
      dir={dir}
      className="relative flex min-h-screen w-full flex-col overflow-x-hidden bg-[#D8ECFB] font-['Cairo'] text-[#0D2447] lg:h-screen lg:overflow-hidden"
    >
      <div className="pointer-events-none fixed inset-0 z-0 h-screen w-screen" aria-hidden="true">
        <img
          src="/images/travora-login-hero.png"
          alt=""
          className="h-full w-full object-cover object-center"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-[#EAF6FF]/45 via-transparent to-[#0B2B61]/10" />
      </div>

      <div dir="ltr" className="relative z-30 flex shrink-0 items-center justify-between px-4 pt-3 pb-1 sm:px-8 lg:px-12">
        <Link
          to="/"
          className="inline-flex items-center rounded-xl border border-white/80 bg-white/80 px-3 py-1 shadow-xs backdrop-blur-md transition hover:bg-white"
        >
          <TravoraBrandLogo compact />
        </Link>
      </div>

      <div className="relative z-20 flex flex-1 items-center justify-center px-4 py-4">
        <div className="w-full max-w-[520px] rounded-[24px] border border-white/85 bg-white/95 p-5 sm:p-6 shadow-[0_20px_60px_rgba(10,55,120,0.18)] backdrop-blur-xl">
          <div className="flex flex-col items-center text-center">
            <div className="mb-2.5 flex size-14 items-center justify-center rounded-full border border-amber-200 bg-amber-50 text-2xl">
              ⏳
            </div>

            <span className="rounded-full border border-[#FED7AA] bg-[#FFF5EB] px-3.5 py-1 text-[11px] font-extrabold text-[#CC6D00]">
              {isAr
                ? 'حسابك قيد المراجعة • بانتظار موافقة الأدمن'
                : 'Account Under Review • Pending Admin Approval'}
            </span>

            <h1 className="mt-2.5 text-lg sm:text-xl font-black text-[#0D2447]">
              {isAr
                ? `تم استلام طلب توثيق «${app.public_name_ar}» بنجاح!`
                : `Verification request for "${app.public_name_ar}" submitted!`}
            </h1>
            <p className="mt-1 text-xs text-[#64748B] leading-relaxed">
              {isAr
                ? 'لن يتم تفعيل لوحة تحكم الشريك إلا بعد مراجعة التراخيص وموافقة الإدارة. سنُعلمك فور صدور القرار عبر البريد الإلكتروني.'
                : 'Your partner dashboard will unlock once our Admin team verifies your details. You will receive an email upon decision.'}
            </p>
          </div>

          {/* Email Notification Confirmation Badges */}
          <div className="mt-4 space-y-1.5 rounded-2xl border border-[#BCE3FF] bg-[#EEF8FF]/80 p-3 text-xs">
            <div className="flex items-center gap-2 font-bold text-[#0077CC]">
              <span>📧</span>
              <span>
                {isAr ? 'تم إرسال بريد تأكيد استلام الطلب إلى:' : 'Confirmation email sent to:'}{' '}
                <strong dir="ltr">{app.contact_email}</strong>
              </span>
            </div>
            <div className="flex items-center gap-2 font-bold text-[#00806B]">
              <span>🔔</span>
              <span>
                {isAr
                  ? 'تم إرسال إشعار بريد إلكتروني فوري إلى الأدمن بوجود طلب توثيق جديد.'
                  : 'An instant notification email has been sent to the Admin team.'}
              </span>
            </div>
          </div>

          {/* Summary Grid */}
          <div className="mt-3.5 grid grid-cols-3 gap-2 rounded-2xl border border-[#DCEBFA] bg-[#F8FAFC] p-3 text-center">
            <div>
              <div className="text-[10px] text-[#64748B]">{isAr ? 'رقم المرجع' : 'Reference'}</div>
              <div className="mt-0.5 font-mono text-[11px] font-extrabold text-[#0099FF]">
                {app.registration_reference}
              </div>
            </div>
            <div>
              <div className="text-[10px] text-[#64748B]">{isAr ? 'القطاع' : 'Category'}</div>
              <div className="mt-0.5 text-[11px] font-extrabold text-[#0D2447]">
                {details.partnerCategoryLabel || app.partner_type}
              </div>
            </div>
            <div>
              <div className="text-[10px] text-[#64748B]">{isAr ? 'الحالة' : 'Status'}</div>
              <div className="mt-0.5 inline-flex items-center gap-1 text-[11px] font-extrabold text-[#CC6D00]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#FF8A00] animate-pulse" />
                {isAr ? 'قيد المراجعة' : 'Pending'}
              </div>
            </div>
          </div>

          {/* Actions */}
          <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
            <Link
              to="/login"
              className="inline-flex h-9 items-center gap-1.5 rounded-full bg-gradient-to-r from-[#0843A6] to-[#0099FF] px-5 text-xs font-extrabold text-white shadow-sm transition hover:-translate-y-0.5"
            >
              <span>{isAr ? 'تسجيل الدخول لمتابعة حالة الطلب ←' : 'Sign In to Track Status →'}</span>
            </Link>

            {user?.role === 'admin' && (
              <Link
                to="/admin?tab=applications"
                className="inline-flex h-9 items-center rounded-full border border-[#99F6E4] bg-[#E8FFFB] px-4 text-xs font-extrabold text-[#00806B]"
              >
                {isAr ? 'مراجعة في لوحة الأدمن ↗' : 'Review in Admin ↗'}
              </Link>
            )}

            <button
              type="button"
              onClick={onReset}
              className="h-9 rounded-full border border-[#DCEBFA] bg-white px-4 text-xs font-bold text-[#0D2447] hover:bg-[#F8FAFC]"
            >
              {isAr ? 'تسجيل شريك آخر' : 'Register Another'}
            </button>
          </div>
        </div>
      </div>
    </main>
  );
}
