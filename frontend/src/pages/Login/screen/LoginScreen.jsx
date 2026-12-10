import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';

import { DashboardModal } from '../../../shared/components/DashboardModal';
import { OtpVerificationCard } from '../../../shared/components/OtpVerificationCard';
import { TravoraBrandLogo } from '../../../shared/components/TravoraBrandLogo';
import { useAuth } from '../../../shared/context/AuthContext';
import { useLanguage } from '../../../shared/context/LanguageContext';
import { loginApi } from '../../Login/api/loginApi';
import { LOGIN_CHANNELS, getPostLoginRoute } from '../../Login/models/loginModel';
import { registerApi } from '../../Register/api/registerApi';
import { REGISTER_CHANNELS, validateTravelerRegistration } from '../../Register/models/registerModel';
import { extractOtpSessionParams } from '../../VerifyOtp/models/verifyOtpModel';

const COPY = {
  ar: {
    partnerCta: 'انضم كشريك خدمة',
    langSwitch: 'English',
    loginTab: 'تسجيل الدخول',
    registerTab: 'إنشاء حساب',
    directMode: 'كلمة المرور',
    otpMode: 'تحقق ثنائي (OTP)',
    emailPlaceholder: 'البريد الإلكتروني',
    emailOrPhonePlaceholder: 'البريد الإلكتروني أو رقم الهاتف',
    fullNamePlaceholder: 'الاسم الكامل',
    phoneRequired: 'رقم الهاتف (مطلوب) +2010...',
    phoneOptional: 'رقم الهاتف (اختياري) +2010...',
    passwordPlaceholder: 'كلمة المرور',
    newPasswordPlaceholder: 'كلمة المرور (8 أحرف فأكثر)',
    show: 'إظهار',
    hide: 'إخفاء',
    rememberMe: 'تذكرني',
    otpChannelLabel: 'استلام رمز التحقق عبر:',
    instantBadge: 'تفعيل فوري للمسافر بدون انتظار موافقة',
    loginBtn: 'تسجيل الدخول ←',
    loginOtpBtn: 'إرسال رمز الدخول ←',
    registerBtn: 'إنشاء الحساب ←',
    verifying: 'جارٍ التحقق...',
    creating: 'جارٍ إنشاء الحساب...',
    noAccount: 'ليس لديك حساب؟',
    createNow: 'إنشاء حساب جديد',
    haveAccount: 'لديك حساب بالفعل؟',
    signInNow: 'تسجيل الدخول',
    adminRequired: '🔒 لوحة التحكم مخصصة للأدمن فقط. سجل الدخول بحساب الإدارة.',
    providerRequired: '🔒 يرجى تسجيل الدخول بحساب شريك الخدمة للوصول للوحتك.',
    hero: {
      login: {
        l1: 'مرحباً بعودتك إلى',
        l2: 'عالم Travora الذكي',
        sub: 'اكتشف وجهات استثنائية وتجارب سياحية فاخرة مع منصة السياحة الذكية',
      },
      register: {
        l1: 'ابدأ رحلتك الآن',
        l2: 'في عالم Travora الذكي',
        sub: 'أنشئ حساب مسافر خلال ثوانٍ وفعّله فوراً عبر رمز التحقق للبدء مباشرة',
      },
      otp: {
        l1: 'خطوة واحدة أخيرة',
        l2: 'لتأمين حسابك في Travora',
        sub: 'أدخل رمز التحقق المرسل إليك لإتمام التفعيل والانطلاق في رحلتك',
      },
    },
    channels: { EMAIL: 'البريد', SMS: 'SMS', WHATSAPP: 'واتساب' },
  },
  en: {
    partnerCta: 'Become a Partner',
    langSwitch: 'العربية',
    loginTab: 'Sign In',
    registerTab: 'Create Account',
    directMode: 'Password',
    otpMode: '2FA (OTP)',
    emailPlaceholder: 'Email address',
    emailOrPhonePlaceholder: 'Email or phone number',
    fullNamePlaceholder: 'Full name',
    phoneRequired: 'Phone number (required) +2010...',
    phoneOptional: 'Phone number (optional) +2010...',
    passwordPlaceholder: 'Password',
    newPasswordPlaceholder: 'Password (8+ characters)',
    show: 'Show',
    hide: 'Hide',
    rememberMe: 'Remember me',
    otpChannelLabel: 'Receive verification code via:',
    instantBadge: 'Instant traveler activation — no approval wait',
    loginBtn: 'Sign In →',
    loginOtpBtn: 'Send Login Code →',
    registerBtn: 'Create Account →',
    verifying: 'Verifying...',
    creating: 'Creating account...',
    noAccount: "Don't have an account?",
    createNow: 'Create account',
    haveAccount: 'Already have an account?',
    signInNow: 'Sign in',
    adminRequired: '🔒 Admin access only. Please sign in with an Admin account.',
    providerRequired: '🔒 Please sign in with your Partner account to open your dashboard.',
    hero: {
      login: {
        l1: 'Welcome back to',
        l2: 'Travora Smart Travel',
        sub: 'Discover extraordinary destinations and luxury experiences powered by AI.',
      },
      register: {
        l1: 'Start your journey',
        l2: 'with Travora Today',
        sub: 'Create your traveler account in seconds and start exploring immediately.',
      },
      otp: {
        l1: 'One last step',
        l2: 'to verify your account',
        sub: 'Enter the verification code sent to you to complete activation.',
      },
    },
    channels: { EMAIL: 'Email', SMS: 'SMS', WHATSAPP: 'WhatsApp' },
  },
};

function resolveModeFromPath(pathname) {
  if (pathname.startsWith('/register')) return 'register';
  if (pathname.startsWith('/verify-otp')) return 'otp';
  return 'login';
}

export default function AuthScreen() {
  const location = useLocation();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { setUser } = useAuth();
  const { lang, isAr, dir, toggleLang } = useLanguage();
  const t = COPY[lang] || COPY.ar;

  const copyCodeParam = searchParams.get('copyCode') || '';
  const requiredRoleParam = searchParams.get('required') || '';

  const routeMode = useMemo(() => resolveModeFromPath(location.pathname), [location.pathname]);

  const [otpStep, setOtpStep] = useState(() => {
    if (location.pathname.startsWith('/verify-otp')) {
      const extracted = extractOtpSessionParams(location.state || {}, searchParams);
      return extracted.userId ? extracted : null;
    }
    return null;
  });

  const activeMode = otpStep ? 'otp' : routeMode === 'otp' ? 'login' : routeMode;
  const heroText = t.hero[activeMode] || t.hero.login;

  const [fullName, setFullName] = useState('');
  const [identifier, setIdentifier] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);

  const [loginMethod, setLoginMethod] = useState('direct');
  const [verifyChannel, setVerifyChannel] = useState('EMAIL');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [copiedBanner, setCopiedBanner] = useState(false);

  // Forgot Password 2-Step Modal state
  const [forgotOpen, setForgotOpen] = useState(false);
  const [forgotStep, setForgotStep] = useState('email'); // 'email' | 'verify' | 'done'
  const [forgotEmail, setForgotEmail] = useState('');
  const [forgotCode, setForgotCode] = useState('');
  const [forgotNewPassword, setForgotNewPassword] = useState('');
  const [forgotDevCode, setForgotDevCode] = useState('');
  const [forgotBusy, setForgotBusy] = useState(false);
  const [forgotError, setForgotError] = useState('');
  const [forgotNotice, setForgotNotice] = useState('');

  const openForgotModal = () => {
    setForgotEmail(identifier.includes('@') ? identifier.trim() : '');
    setForgotCode('');
    setForgotNewPassword('');
    setForgotDevCode('');
    setForgotError('');
    setForgotNotice('');
    setForgotStep('email');
    setForgotOpen(true);
  };

  const handleRequestResetOtp = async (e) => {
    e.preventDefault();
    setForgotError('');
    setForgotNotice('');
    const cleanEmail = forgotEmail.trim();
    if (!cleanEmail || !cleanEmail.includes('@')) {
      setForgotError(isAr ? 'يرجى إدخال بريد إلكتروني صحيح.' : 'Please enter a valid email address.');
      return;
    }
    setForgotBusy(true);
    try {
      const res = await loginApi.forgotPassword({ email: cleanEmail });
      setForgotNotice(
        res?.message || (isAr ? 'تم إرسال رمز التحقق إلى بريدك الإلكتروني.' : 'Verification code sent to your email.')
      );
      if (res?.devCode) {
        setForgotDevCode(String(res.devCode));
      }
      setForgotStep('verify');
    } catch (err) {
      setForgotError(err.message || (isAr ? 'تعذر إرسال رمز الاستعادة.' : 'Could not send reset code.'));
    } finally {
      setForgotBusy(false);
    }
  };

  const handleConfirmResetPassword = async (e) => {
    e.preventDefault();
    setForgotError('');
    if (!forgotCode.trim() || forgotCode.trim().length < 4) {
      setForgotError(isAr ? 'يرجى إدخال رمز التحقق المرسل.' : 'Please enter the verification code.');
      return;
    }
    if (forgotNewPassword.length < 8) {
      setForgotError(isAr ? 'يجب أن تكون كلمة المرور 8 أحرف على الأقل.' : 'Password must be at least 8 characters.');
      return;
    }
    setForgotBusy(true);
    try {
      await loginApi.resetPassword({
        email: forgotEmail.trim(),
        code: forgotCode.trim(),
        newPassword: forgotNewPassword,
      });
      setIdentifier(forgotEmail.trim());
      setForgotStep('done');
    } catch (err) {
      setForgotError(err.message || (isAr ? 'تعذر تحديث كلمة المرور.' : 'Could not reset password.'));
    } finally {
      setForgotBusy(false);
    }
  };

  const needsPhone = verifyChannel === 'SMS' || verifyChannel === 'WHATSAPP';

  useEffect(() => {
    if (copyCodeParam && navigator.clipboard) {
      navigator.clipboard
        .writeText(copyCodeParam)
        .then(() => setCopiedBanner(true))
        .catch(() => {});
    }
  }, [copyCodeParam]);

  const handleSwitchTab = useCallback(
    (targetMode) => {
      setError('');
      setOtpStep(null);
      const targetPath = targetMode === 'register' ? '/register' : '/login';
      if (location.pathname !== targetPath) {
        navigate(targetPath, { replace: true });
      }
    },
    [location.pathname, navigate]
  );

  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    setError('');

    const cleanIdentifier = identifier.trim();
    if (!cleanIdentifier) {
      setError(isAr ? 'يرجى إدخال البريد الإلكتروني أو رقم الهاتف.' : 'Please enter your email or phone.');
      return;
    }
    if (!password) {
      setError(isAr ? 'يرجى إدخال كلمة المرور.' : 'Please enter your password.');
      return;
    }

    setSubmitting(true);
    try {
      if (loginMethod === 'otp') {
        const res = await loginApi.initiateLoginOtp({
          identifier: cleanIdentifier,
          password,
          channel: verifyChannel,
        });
        if (res?.verification && res?.userId) {
          setOtpStep({
            userId: res.userId,
            purpose: 'LOGIN_OTP',
            channel: res.verification.channel || verifyChannel,
            target: res.verification.target || cleanIdentifier,
            cooldownSeconds: res.verification.cooldownSeconds || 60,
            devCode: res.verification.devCode || '',
          });
          return;
        }
      }

      const res = await loginApi.loginDirect({
        email: cleanIdentifier,
        password,
        rememberMe,
      });
      const loggedUser = res?.data?.user || res?.user;
      if (loggedUser) {
        setUser(loggedUser);
      }
      navigate(getPostLoginRoute(loggedUser));
    } catch (err) {
      setError(
        err.message ||
          (isAr ? 'بيانات الدخول غير صحيحة، يرجى المحاولة مرة أخرى.' : 'Invalid credentials, please try again.')
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleRegisterSubmit = async (e) => {
    e.preventDefault();
    setError('');

    const validationError = validateTravelerRegistration({
      fullName,
      email: identifier,
      password,
      phoneNumber,
      verifyChannel,
    });
    if (validationError) {
      setError(validationError);
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        fullName: fullName.trim(),
        email: identifier.trim(),
        password,
        verifyChannel,
      };
      if (phoneNumber.trim()) {
        payload.phoneNumber = phoneNumber.trim();
      }

      const res = await registerApi.registerTraveler(payload);

      if (res?.verification && res?.userId) {
        setOtpStep({
          userId: res.userId,
          purpose: 'REGISTER_VERIFY',
          channel: res.verification.channel || verifyChannel,
          target: res.verification.target || (needsPhone ? phoneNumber.trim() : identifier.trim()),
          cooldownSeconds: res.verification.cooldownSeconds || 60,
          devCode: res.verification.devCode || '',
        });
        return;
      }

      const createdUser = res?.data?.user || res?.user;
      if (createdUser) {
        setUser(createdUser);
      }
      navigate(getPostLoginRoute(createdUser));
    } catch (err) {
      setError(
        err.message ||
          (isAr ? 'تعذر إنشاء الحساب حالياً، يرجى المحاولة مرة أخرى.' : 'Could not create account right now.')
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleOtpSuccess = useCallback(
    (res) => {
      const verifiedUser = res?.user || res?.data?.user;
      if (verifiedUser) {
        setUser(verifiedUser);
      }
      setOtpStep(null);
      navigate(getPostLoginRoute(verifiedUser));
    },
    [navigate, setUser]
  );

  return (
    <main
      dir={dir}
      className="relative flex min-h-screen w-full flex-col overflow-x-hidden bg-[#D8ECFB] font-['Cairo'] text-[#0B2B61] lg:h-screen lg:overflow-hidden"
    >
      {/* Full-viewport fixed hero background — never stretches or crops */}
      <div className="pointer-events-none fixed inset-0 z-0 h-screen w-screen" aria-hidden="true">
        <img
          src="/images/travora-login-hero.png"
          alt=""
          decoding="async"
          fetchPriority="high"
          className="h-full w-full object-cover object-center"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-[#EAF6FF]/35 via-transparent to-[#0B2B61]/10" />
      </div>

      {/* Ultra-slim top bar: Clickable Travora Logo -> Home + Partner pill + Language Toggle */}
      <div
        dir="ltr"
        className="relative z-30 flex shrink-0 items-center justify-between px-4 pt-2.5 pb-1 sm:px-8 lg:px-12"
      >
        <Link
          to="/"
          aria-label={isAr ? 'العودة إلى الصفحة الرئيسية' : 'Back to Home'}
          className="inline-flex items-center rounded-xl border border-white/80 bg-white/75 px-3 py-1 shadow-xs backdrop-blur-md transition hover:bg-white hover:shadow-md"
        >
          <TravoraBrandLogo compact />
        </Link>

        <div className="flex items-center gap-2">
          <Link
            to="/partner-register"
            className="hidden sm:inline-flex items-center gap-1 rounded-full border border-white/80 bg-white/80 px-3 py-1 text-[11px] font-extrabold text-[#0B3B7E] shadow-xs backdrop-blur-md transition hover:bg-white"
          >
            <span>🏨</span>
            <span>{t.partnerCta}</span>
          </Link>

          <button
            type="button"
            onClick={toggleLang}
            className="inline-flex items-center gap-1.5 rounded-full border border-white/80 bg-white/85 px-3 py-1 text-[11px] font-extrabold text-[#0B3B7E] shadow-xs backdrop-blur-md transition hover:bg-white"
          >
            <span>🌐</span>
            <span>{t.langSwitch}</span>
          </button>
        </div>
      </div>

      {/* Main Content Grid — engineered to fit cleanly inside 13-inch (1280x700) screens */}
      <div
        dir="ltr"
        className="relative z-20 mx-auto grid w-full max-w-[1260px] flex-1 grid-cols-1 items-center gap-5 px-4 pb-4 sm:px-8 lg:grid-cols-[1.15fr_0.85fr] lg:gap-8 lg:px-12"
      >
        {/* Left: Compact Hero Copy */}
        <section dir={dir} className="order-2 hidden text-center lg:order-1 lg:block">
          <h1 className="text-[28px] font-black leading-[1.4] text-[#0B3B7E] drop-shadow-[0_2px_10px_rgba(255,255,255,0.75)] xl:text-[34px]">
            {heroText.l1}
            <br />
            {heroText.l2}
          </h1>
          <p className="mx-auto mt-2.5 max-w-sm rounded-2xl bg-white/50 px-3.5 py-1.5 text-xs font-bold leading-6 text-[#1B427A] backdrop-blur-xs">
            {heroText.sub}
          </p>
        </section>

        {/* Right: Ultra-Compact Auth Card tailored for 13-inch screens */}
        <section
          dir={dir}
          className="order-1 w-full max-w-[355px] justify-self-center rounded-[22px] border border-white/85 bg-white/95 p-4 shadow-[0_18px_50px_rgba(10,55,120,0.16)] backdrop-blur-xl sm:p-4.5 lg:order-2 lg:justify-self-end lg:max-h-[calc(100vh-76px)] lg:overflow-y-auto"
        >
          {/* Compact clickable logo inside card */}
          <div className="mb-2.5 flex justify-center">
            <Link to="/" aria-label="Home">
              <TravoraBrandLogo compact />
            </Link>
          </div>

          {/* Compact Tabs */}
          {!otpStep && (
            <div
              dir="ltr"
              role="tablist"
              className="mb-3 flex items-center rounded-full bg-[#EDF2FA] p-1"
            >
              <button
                type="button"
                role="tab"
                aria-selected={activeMode === 'login'}
                onClick={() => handleSwitchTab('login')}
                className={`flex-1 rounded-full px-2.5 py-1.5 text-[11.5px] transition ${
                  activeMode === 'login'
                    ? 'bg-gradient-to-r from-[#0843A6] to-[#0B5AD2] font-extrabold text-white shadow-xs'
                    : 'font-bold text-[#1B3B6F] hover:bg-white/70'
                }`}
              >
                {t.loginTab}
              </button>

              <button
                type="button"
                role="tab"
                aria-selected={activeMode === 'register'}
                onClick={() => handleSwitchTab('register')}
                className={`flex-1 rounded-full px-2.5 py-1.5 text-[11.5px] transition ${
                  activeMode === 'register'
                    ? 'bg-gradient-to-r from-[#0843A6] to-[#0B5AD2] font-extrabold text-white shadow-xs'
                    : 'font-bold text-[#1B3B6F] hover:bg-white/70'
                }`}
              >
                {t.registerTab}
              </button>
            </div>
          )}

          {otpStep ? (
            <OtpVerificationCard
              userId={otpStep.userId}
              purpose={otpStep.purpose || 'REGISTER_VERIFY'}
              initialChannel={otpStep.channel}
              initialTarget={otpStep.target}
              initialCooldown={otpStep.cooldownSeconds}
              initialDevCode={otpStep.devCode}
              onSuccess={handleOtpSuccess}
              onBack={() => setOtpStep(null)}
            />
          ) : activeMode === 'login' ? (
            <>
              {requiredRoleParam && (
                <div className="mb-2.5 rounded-xl border border-blue-200 bg-blue-50 px-2.5 py-1.5 text-[11px] font-bold text-blue-800">
                  {requiredRoleParam === 'admin' ? t.adminRequired : t.providerRequired}
                </div>
              )}

              {copyCodeParam && (
                <div className="mb-2.5 flex items-center justify-between gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-2.5 py-1.5 text-[11px] font-bold text-emerald-800">
                  <strong dir="ltr" className="font-mono tracking-widest">
                    {copyCodeParam}
                  </strong>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard
                        ?.writeText(copyCodeParam)
                        .then(() => setCopiedBanner(true))
                        .catch(() => {});
                    }}
                    className="rounded-md bg-emerald-600 px-2 py-0.5 text-[10px] text-white"
                  >
                    {copiedBanner ? '✓' : 'Copy'}
                  </button>
                </div>
              )}

              <div className="mb-2.5 flex items-center gap-1 rounded-xl bg-[#F4F7FC] p-0.5 text-[11px] font-bold">
                <button
                  type="button"
                  onClick={() => setLoginMethod('direct')}
                  className={`flex-1 rounded-lg py-1 transition ${
                    loginMethod === 'direct'
                      ? 'bg-white font-extrabold text-[#0B5AD2] shadow-2xs'
                      : 'text-[#5B7396] hover:text-[#14356E]'
                  }`}
                >
                  {t.directMode}
                </button>
                <button
                  type="button"
                  onClick={() => setLoginMethod('otp')}
                  className={`flex-1 rounded-lg py-1 transition ${
                    loginMethod === 'otp'
                      ? 'bg-white font-extrabold text-[#0B5AD2] shadow-2xs'
                      : 'text-[#5B7396] hover:text-[#14356E]'
                  }`}
                >
                  {t.otpMode}
                </button>
              </div>

              {error && (
                <div
                  role="alert"
                  className="mb-2.5 rounded-xl border border-red-200 bg-red-50 px-2.5 py-1.5 text-[11px] font-bold text-red-700"
                >
                  {error}
                </div>
              )}

              <form onSubmit={handleLoginSubmit} className="space-y-2">
                <input
                  type={loginMethod === 'otp' ? 'text' : 'email'}
                  dir="ltr"
                  required
                  autoComplete="username"
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder={loginMethod === 'otp' ? t.emailOrPhonePlaceholder : t.emailPlaceholder}
                  className={`h-[36px] w-full rounded-xl border border-[#D9E2F2] bg-white px-3 text-[12px] font-semibold text-[#14356E] outline-none transition placeholder:text-[#93A7C9] focus:border-[#1685EC] focus:ring-2 focus:ring-blue-100 ${
                    isAr ? 'text-right' : 'text-left'
                  }`}
                />

                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={t.passwordPlaceholder}
                    className={`h-[36px] w-full rounded-xl border border-[#D9E2F2] bg-white px-3 text-[12px] font-semibold text-[#14356E] outline-none transition placeholder:text-[#93A7C9] focus:border-[#1685EC] focus:ring-2 focus:ring-blue-100 ${
                      isAr ? 'pl-11 text-right' : 'pr-11 text-left'
                    }`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    className={`absolute top-1/2 -translate-y-1/2 text-[10.5px] font-bold text-[#5E7799] hover:text-[#0B5AD2] ${
                      isAr ? 'left-2.5' : 'right-2.5'
                    }`}
                  >
                    {showPassword ? t.hide : t.show}
                  </button>
                </div>

                {loginMethod === 'otp' && (
                  <div className="grid grid-cols-3 gap-1.5 pt-0.5">
                    {LOGIN_CHANNELS.map((ch) => (
                      <button
                        key={ch.id}
                        type="button"
                        onClick={() => setVerifyChannel(ch.id)}
                        className={`rounded-lg border px-1.5 py-1 text-[10.5px] font-bold transition ${
                          verifyChannel === ch.id
                            ? 'border-[#0B5AD2] bg-blue-50 text-[#0B5AD2]'
                            : 'border-[#D9E2F2] bg-white text-[#7185A8]'
                        }`}
                      >
                        {t.channels[ch.id] || ch.label}
                      </button>
                    ))}
                  </div>
                )}

                <div className="flex items-center justify-between gap-2">
                  <label className="flex cursor-pointer select-none items-center gap-2 text-[11px] font-bold text-[#33507E]">
                    <input
                      type="checkbox"
                      checked={rememberMe}
                      onChange={(e) => setRememberMe(e.target.checked)}
                      className="h-3.5 w-3.5 cursor-pointer accent-[#0B5ED7]"
                    />
                    {t.rememberMe}
                  </label>
                  <button
                    type="button"
                    onClick={openForgotModal}
                    className="text-[11px] font-extrabold text-[#0B5ED7] transition hover:underline"
                  >
                    {isAr ? 'نسيت كلمة المرور؟' : 'Forgot password?'}
                  </button>
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="flex h-[38px] w-full items-center justify-center rounded-full bg-gradient-to-r from-[#093C95] to-[#0C60D2] text-[12.5px] font-extrabold text-white shadow-[0_8px_18px_rgba(8,70,170,0.24)] transition hover:-translate-y-0.5 disabled:opacity-70"
                >
                  {submitting ? t.verifying : loginMethod === 'otp' ? t.loginOtpBtn : t.loginBtn}
                </button>
              </form>
            </>
          ) : (
            <>
              <div className="mb-2.5 flex items-center justify-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50/90 px-2.5 py-1 text-[10.5px] font-extrabold text-emerald-700">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-ping" />
                <span>{t.instantBadge}</span>
              </div>

              {error && (
                <div
                  role="alert"
                  className="mb-2.5 rounded-xl border border-red-200 bg-red-50 px-2.5 py-1.5 text-[11px] font-bold text-red-700"
                >
                  {error}
                </div>
              )}

              <form onSubmit={handleRegisterSubmit} className="space-y-2">
                <input
                  type="text"
                  required
                  autoComplete="name"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder={t.fullNamePlaceholder}
                  className={`h-[35px] w-full rounded-xl border border-[#D9E2F2] bg-white px-3 text-[12px] font-semibold text-[#14356E] outline-none transition placeholder:text-[#93A7C9] focus:border-[#1685EC] focus:ring-2 focus:ring-blue-100 ${
                    isAr ? 'text-right' : 'text-left'
                  }`}
                />

                <input
                  type="email"
                  dir="ltr"
                  required
                  autoComplete="email"
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder={t.emailPlaceholder}
                  className={`h-[35px] w-full rounded-xl border border-[#D9E2F2] bg-white px-3 text-[12px] font-semibold text-[#14356E] outline-none transition placeholder:text-[#93A7C9] focus:border-[#1685EC] focus:ring-2 focus:ring-blue-100 ${
                    isAr ? 'text-right' : 'text-left'
                  }`}
                />

                <input
                  type="tel"
                  dir="ltr"
                  required={needsPhone}
                  autoComplete="tel"
                  value={phoneNumber}
                  onChange={(e) => setPhoneNumber(e.target.value)}
                  placeholder={needsPhone ? t.phoneRequired : t.phoneOptional}
                  className={`h-[35px] w-full rounded-xl border border-[#D9E2F2] bg-white px-3 text-[12px] font-semibold text-[#14356E] outline-none transition placeholder:text-[#93A7C9] focus:border-[#1685EC] focus:ring-2 focus:ring-blue-100 ${
                    isAr ? 'text-right' : 'text-left'
                  }`}
                />

                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={8}
                    autoComplete="new-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={t.newPasswordPlaceholder}
                    className={`h-[35px] w-full rounded-xl border border-[#D9E2F2] bg-white px-3 text-[12px] font-semibold text-[#14356E] outline-none transition placeholder:text-[#93A7C9] focus:border-[#1685EC] focus:ring-2 focus:ring-blue-100 ${
                      isAr ? 'pl-11 text-right' : 'pr-11 text-left'
                    }`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    className={`absolute top-1/2 -translate-y-1/2 text-[10.5px] font-bold text-[#5E7799] hover:text-[#0B5AD2] ${
                      isAr ? 'left-2.5' : 'right-2.5'
                    }`}
                  >
                    {showPassword ? t.hide : t.show}
                  </button>
                </div>

                <div>
                  <p className="mb-1 text-[10.5px] font-bold text-[#284A7C]">{t.otpChannelLabel}</p>
                  <div className="grid grid-cols-3 gap-1.5">
                    {REGISTER_CHANNELS.map((ch) => (
                      <button
                        key={ch.id}
                        type="button"
                        onClick={() => setVerifyChannel(ch.id)}
                        className={`rounded-lg border px-1.5 py-1 text-[10.5px] font-bold transition ${
                          verifyChannel === ch.id
                            ? 'border-[#0B5AD2] bg-blue-50 text-[#0B5AD2]'
                            : 'border-[#D9E2F2] bg-white text-[#7185A8]'
                        }`}
                      >
                        {t.channels[ch.id] || ch.label}
                      </button>
                    ))}
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="flex h-[38px] w-full items-center justify-center rounded-full bg-gradient-to-r from-[#093C95] to-[#0C60D2] text-[12.5px] font-extrabold text-white shadow-[0_8px_18px_rgba(8,70,170,0.24)] transition hover:-translate-y-0.5 disabled:opacity-70"
                >
                  {submitting ? t.creating : t.registerBtn}
                </button>
              </form>
            </>
          )}

          {!otpStep && (
            <div className="mt-2.5 border-t border-[#E6ECF5] pt-2 text-center text-[11px] text-[#64748B]">
              {activeMode === 'login' ? (
                <span>
                  {t.noAccount}{' '}
                  <button
                    type="button"
                    onClick={() => handleSwitchTab('register')}
                    className="font-extrabold text-[#0B5ED7] hover:underline"
                  >
                    {t.createNow}
                  </button>
                </span>
              ) : (
                <span>
                  {t.haveAccount}{' '}
                  <button
                    type="button"
                    onClick={() => handleSwitchTab('login')}
                    className="font-extrabold text-[#0B5ED7] hover:underline"
                  >
                    {t.signInNow}
                  </button>
                </span>
              )}
            </div>
          )}
        </section>
      </div>

      <DashboardModal
        open={forgotOpen}
        onClose={() => !forgotBusy && setForgotOpen(false)}
        title={isAr ? 'استعادة كلمة المرور' : 'Reset Password'}
        subtitle={
          forgotStep === 'email'
            ? isAr
              ? 'أدخل بريدك الإلكتروني لإرسال رمز التحقق'
              : 'Enter your email to receive a verification code'
            : forgotStep === 'verify'
              ? isAr
                ? 'أدخل رمز التحقق وكلمة المرور الجديدة'
                : 'Enter the verification code and your new password'
              : isAr
                ? 'تم تحديث كلمة المرور بنجاح'
                : 'Your password has been updated'
        }
        maxWidthClass="max-w-md"
      >
        {forgotError && (
          <div className="mb-3 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-bold text-rose-700">
            {forgotError}
          </div>
        )}

        {forgotStep === 'email' && (
          <form onSubmit={handleRequestResetOtp} className="space-y-3.5">
            <label className="block space-y-1.5">
              <span className="text-xs font-bold text-slate-600">
                {isAr ? 'البريد الإلكتروني المسجل' : 'Registered Email'}
              </span>
              <input
                type="email"
                dir="ltr"
                required
                value={forgotEmail}
                onChange={(e) => setForgotEmail(e.target.value)}
                placeholder="name@example.com"
                className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 text-sm font-semibold text-slate-900 outline-none focus:border-sky-400 focus:bg-white"
              />
            </label>
            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setForgotOpen(false)}
                className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-extrabold text-slate-600 hover:bg-slate-50"
              >
                {isAr ? 'إلغاء' : 'Cancel'}
              </button>
              <button
                type="submit"
                disabled={forgotBusy}
                className="rounded-xl bg-gradient-to-l from-[#0284c7] to-[#0ea5e9] px-5 py-2 text-xs font-extrabold text-white shadow-sm hover:opacity-95 disabled:opacity-60"
              >
                {forgotBusy ? (isAr ? 'جاري الإرسال...' : 'Sending...') : isAr ? 'إرسال رمز التحقق' : 'Send Code'}
              </button>
            </div>
          </form>
        )}

        {forgotStep === 'verify' && (
          <form onSubmit={handleConfirmResetPassword} className="space-y-3.5">
            {forgotNotice && (
              <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-bold text-emerald-700">
                {forgotNotice}
              </div>
            )}
            {forgotDevCode && (
              <div className="flex items-center justify-between rounded-xl border border-sky-200 bg-sky-50 px-3 py-2 text-xs font-extrabold text-sky-800">
                <span>{isAr ? 'رمز التحقق السريع:' : 'Quick Verification Code:'}</span>
                <button
                  type="button"
                  onClick={() => setForgotCode(forgotDevCode)}
                  className="rounded-lg bg-white px-2.5 py-1 font-mono text-sm tracking-widest text-sky-700 shadow-xs hover:bg-sky-100"
                >
                  {forgotDevCode}
                </button>
              </div>
            )}
            <label className="block space-y-1.5">
              <span className="text-xs font-bold text-slate-600">{isAr ? 'رمز التحقق' : 'Verification Code'}</span>
              <input
                type="text"
                dir="ltr"
                required
                value={forgotCode}
                onChange={(e) => setForgotCode(e.target.value)}
                placeholder="123456"
                className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 text-center font-mono text-base font-extrabold tracking-widest text-slate-900 outline-none focus:border-sky-400 focus:bg-white"
              />
            </label>
            <label className="block space-y-1.5">
              <span className="text-xs font-bold text-slate-600">
                {isAr ? 'كلمة المرور الجديدة (8 أحرف فأكثر)' : 'New Password (8+ chars)'}
              </span>
              <input
                type="password"
                required
                minLength={8}
                value={forgotNewPassword}
                onChange={(e) => setForgotNewPassword(e.target.value)}
                placeholder="••••••••"
                className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 text-sm font-semibold text-slate-900 outline-none focus:border-sky-400 focus:bg-white"
              />
            </label>
            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setForgotStep('email')}
                className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-extrabold text-slate-600 hover:bg-slate-50"
              >
                {isAr ? 'رجوع' : 'Back'}
              </button>
              <button
                type="submit"
                disabled={forgotBusy}
                className="rounded-xl bg-gradient-to-l from-[#0284c7] to-[#0ea5e9] px-5 py-2 text-xs font-extrabold text-white shadow-sm hover:opacity-95 disabled:opacity-60"
              >
                {forgotBusy ? (isAr ? 'جاري التحديث...' : 'Updating...') : isAr ? 'حفظ كلمة المرور الجديدة' : 'Save New Password'}
              </button>
            </div>
          </form>
        )}

        {forgotStep === 'done' && (
          <div className="space-y-4 py-2 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-100 text-2xl">
              ✅
            </div>
            <p className="text-sm font-extrabold text-slate-800">
              {isAr
                ? 'تم تغيير كلمة المرور بنجاح! يمكنك الآن تسجيل الدخول بكلمة المرور الجديدة.'
                : 'Password updated successfully! You can now sign in with your new password.'}
            </p>
            <button
              type="button"
              onClick={() => setForgotOpen(false)}
              className="rounded-xl bg-gradient-to-l from-[#0284c7] to-[#0ea5e9] px-6 py-2.5 text-xs font-extrabold text-white shadow-sm"
            >
              {isAr ? 'العودة لتسجيل الدخول' : 'Back to Sign In'}
            </button>
          </div>
        )}
      </DashboardModal>
    </main>
  );
}
