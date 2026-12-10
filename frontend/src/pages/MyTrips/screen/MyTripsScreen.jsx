import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import cairoImg from '../../../assets/section2/cairo.webp';
import luxorImg from '../../../assets/section2/luxor.webp';
import sharmImg from '../../../assets/section2/sharm.webp';
import nileImg from '../../../assets/section3/nile.webp';
import pyramidsImg from '../../../assets/section3/pyramids.webp';
import hotelsImg from '../../../assets/section4/hotels.webp';
import experiencesImg from '../../../assets/section4/experiences.webp';
import { useAuth } from '../../../shared/context/AuthContext';
import { useLanguage } from '../../../shared/context/LanguageContext';
import { authApi } from '../../../shared/api/authApi';
import { TravoraBrandLogo } from '../../../shared/components/TravoraBrandLogo';
import { DashboardModal, DashboardStatsStrip } from '../../../shared/components/DashboardModal';
import { BookingVoucherModal } from '../../../shared/components/BookingVoucherModal';
import { myTripsApi } from '../api/myTripsApi';
import { reelsApi } from '../../Reels/api/reelsApi';
import { resolveReelMedia } from '../../Reels/models/reelsModel';

const CITIES = ['القاهرة', 'الجيزة', 'الأقصر', 'أسوان', 'شرم الشيخ', 'الغردقة', 'الإسكندرية', 'الجونة'];

const RECOMMENDED_DESTINATIONS = [
  { id: 'cairo', nameAr: 'القاهرة', nameEn: 'Cairo', img: cairoImg, to: '/destinations' },
  { id: 'luxor', nameAr: 'الأقصر', nameEn: 'Luxor', img: luxorImg, to: '/destinations' },
  { id: 'sharm', nameAr: 'شرم الشيخ', nameEn: 'Sharm El Sheikh', img: sharmImg, to: '/destinations' },
];

function resizeAvatarToDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('تعذر قراءة الصورة المختارة.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('الملف المختار ليس صورة صالحة.'));
      img.onload = () => {
        const size = 256;
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        const minSide = Math.min(img.width, img.height);
        const sx = (img.width - minSide) / 2;
        const sy = (img.height - minSide) / 2;
        ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);
        resolve(canvas.toDataURL('image/jpeg', 0.85));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

function getPasswordStrength(pw) {
  if (!pw) return { score: 0, label: '', color: 'bg-slate-200' };
  let score = 0;
  if (pw.length >= 8) score += 1;
  if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) score += 1;
  if (/[0-9]/.test(pw)) score += 1;
  if (/[^A-Za-z0-9]/.test(pw)) score += 1;
  if (score <= 1) return { score: 1, label: 'ضعيفة', color: 'bg-rose-500' };
  if (score === 2) return { score: 2, label: 'متوسطة', color: 'bg-amber-500' };
  if (score === 3) return { score: 3, label: 'جيدة', color: 'bg-sky-500' };
  return { score: 4, label: 'قوية جداً', color: 'bg-emerald-500' };
}

export default function MyTripsScreen() {
  const { user, setUser, logoutUser } = useAuth();
  const { isAr, dir } = useLanguage();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const initialTab = searchParams.get('tab') || 'overview';

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState(initialTab); // overview | bookings | plans | saved | profile | notifications | support
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [busyId, setBusyId] = useState(null);
  const [banner, setBanner] = useState({ msg: '', isErr: false });

  // Create Trip Plan Popup Modal
  const [planModalOpen, setPlanModalOpen] = useState(false);
  const [creatingPlan, setCreatingPlan] = useState(false);
  const [planForm, setPlanForm] = useState({
    titleAr: '',
    cityNameAr: 'الأقصر',
    days: 3,
    totalEstimatedEgp: 12500,
  });

  // Voucher, Review & Support Modals
  const [voucherBooking, setVoucherBooking] = useState(null);
  const [reviewBooking, setReviewBooking] = useState(null);
  const [reviewForm, setReviewForm] = useState({ rating: 5, comment: '' });
  const [submittingReview, setSubmittingReview] = useState(false);

  const [savingProfile, setSavingProfile] = useState(false);
  const [profileForm, setProfileForm] = useState({
    fullName: user?.fullName || user?.name || '',
    phone: user?.phone || '',
    avatarUrl: user?.avatarUrl || '',
  });
  const [avatarChanged, setAvatarChanged] = useState(false);

  // Secure Change Password state
  const [passwordForm, setPasswordForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
    revokeOtherSessions: true,
  });
  const [showPasswords, setShowPasswords] = useState(false);
  const [changingPassword, setChangingPassword] = useState(false);

  // Active Devices / Sessions state
  const [sessions, setSessions] = useState([]);
  const [loadingSessions, setLoadingSessions] = useState(false);
  const [revokingId, setRevokingId] = useState(null);

  const [supportForm, setSupportForm] = useState({ subject: '', message: '' });
  const [submittingSupport, setSubmittingSupport] = useState(false);

  const fetchSessions = async () => {
    setLoadingSessions(true);
    try {
      const res = await authApi.listSessions();
      setSessions(res?.data?.sessions || []);
    } catch {
      // ignore
    } finally {
      setLoadingSessions(false);
    }
  };

  useEffect(() => {
    if (activeTab !== 'profile') return undefined;
    let active = true;
    authApi
      .listSessions()
      .then((res) => {
        if (active) setSessions(res?.data?.sessions || []);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [activeTab]);

  useEffect(() => {
    let active = true;
    myTripsApi
      .getMyTrips()
      .then((res) => {
        if (active) setData(res);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const notify = (msg, isErr = false) => {
    setBanner({ msg, isErr });
    window.setTimeout(() => setBanner((b) => (b.msg === msg ? { msg: '', isErr: false } : b)), 4000);
  };

  const reloadTrips = async () => {
    try {
      const res = await myTripsApi.getMyTrips();
      setData(res);
    } catch {
      // ignore
    }
  };

  const bookings = useMemo(() => data?.bookings || [], [data]);
  const savedPlans = useMemo(() => data?.savedPlans || [], [data]);
  const savedReels = useMemo(() => data?.savedReels || [], [data]);
  const favorites = useMemo(() => data?.favorites || [], [data]);
  const supportTickets = useMemo(() => data?.supportTickets || [], [data]);
  const stats = data?.stats || {};

  const displayName = user?.fullName || user?.name || (isAr ? 'مسافر Travora' : 'Travora Traveler');

  const notifications = useMemo(() => {
    const list = [];
    bookings.slice(0, 4).forEach((b) => {
      list.push({
        id: `bk-${b.id}`,
        icon: b.status === 'cancelled' ? '⚠️' : '✈️',
        bg: b.status === 'cancelled' ? 'bg-rose-50 text-rose-600' : 'bg-sky-50 text-sky-600',
        title:
          b.status === 'cancelled'
            ? isAr
              ? `تم إلغاء حجز ${b.hotelName || b.serviceTitle || 'الخدمة'}`
              : `Cancelled ${b.hotelName || 'booking'}`
            : isAr
              ? `تم تأكيد حجز ${b.hotelName || b.serviceTitle || 'رحلتك'}`
              : `Confirmed ${b.hotelName || 'booking'}`,
        time: b.checkInDate || (isAr ? 'مؤخراً' : 'Recently'),
      });
    });
    if (savedPlans.length > 0) {
      list.push({
        id: `pl-${savedPlans[0].id}`,
        icon: '🗺️',
        bg: 'bg-emerald-50 text-emerald-600',
        title: isAr ? `خطتك جاهزة: ${savedPlans[0].titleAr}` : `Trip plan ready: ${savedPlans[0].titleAr}`,
        time: isAr ? 'منذ يوم' : '1d ago',
      });
    }
    if (list.length < 3) {
      list.push(
        {
          id: 'promo-1',
          icon: '🎁',
          bg: 'bg-amber-50 text-amber-600',
          title: isAr ? 'عروض موسمية حصرية على فنادق شرم الشيخ والأقصر' : 'Exclusive hotel deals in Sharm & Luxor',
          time: isAr ? 'منذ يوم' : '1d ago',
        },
        {
          id: 'tip-1',
          icon: 'ℹ️',
          bg: 'bg-indigo-50 text-indigo-600',
          title: isAr ? 'يمكنك الآن عرض تذكرة QR وتقييم الشركاء من حجوزاتي' : 'QR vouchers & partner reviews are now live',
          time: isAr ? 'منذ 3 أيام' : '3d ago',
        }
      );
    }
    return list;
  }, [bookings, savedPlans, isAr]);

  const handleCancelBooking = async (bookingId) => {
    setBusyId(bookingId);
    try {
      await myTripsApi.cancelBooking(bookingId);
      notify(isAr ? 'تم إلغاء الحجز بنجاح.' : 'Booking cancelled.');
      await reloadTrips();
    } catch (err) {
      notify(err.message || 'Error', true);
    } finally {
      setBusyId(null);
    }
  };

  const handleDeletePlan = async (planId) => {
    setBusyId(planId);
    try {
      await myTripsApi.deleteTripPlan(planId);
      notify(isAr ? 'تم حذف خطة الرحلة.' : 'Trip plan removed.');
      await reloadTrips();
    } catch (err) {
      notify(err.message || 'Error', true);
    } finally {
      setBusyId(null);
    }
  };

  const handleCreatePlan = async (e) => {
    e.preventDefault();
    if (!planForm.titleAr.trim()) return;
    setCreatingPlan(true);
    try {
      await myTripsApi.saveTripPlan({ ...planForm, sourceType: 'custom_planner' });
      setPlanModalOpen(false);
      setPlanForm({ titleAr: '', cityNameAr: 'الأقصر', days: 3, totalEstimatedEgp: 12500 });
      notify(isAr ? 'تم إنشاء خطة رحلتك الجديدة بنجاح!' : 'New trip plan created!');
      setActiveTab('plans');
      await reloadTrips();
    } catch (err) {
      notify(err.message || 'Error', true);
    } finally {
      setCreatingPlan(false);
    }
  };

  const handleSubmitReview = async (e) => {
    e.preventDefault();
    if (!reviewBooking || !reviewForm.comment.trim()) return;
    setSubmittingReview(true);
    try {
      await myTripsApi.submitReview({
        bookingId: reviewBooking.id,
        providerId: reviewBooking.providerId,
        rating: reviewForm.rating,
        comment: reviewForm.comment,
        guestName: displayName || reviewBooking.guestName,
      });
      setReviewBooking(null);
      setReviewForm({ rating: 5, comment: '' });
      notify(isAr ? 'شكراً لتقييمك! تم نشر التقييم في صفحة الشريك.' : 'Thank you! Review published.');
      await reloadTrips();
    } catch (err) {
      notify(err.message || 'Error', true);
    } finally {
      setSubmittingReview(false);
    }
  };

  const handleAvatarFileChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      notify(isAr ? 'يرجى اختيار ملف صورة صالح (JPG / PNG / WebP).' : 'Please select an image file.', true);
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      notify(isAr ? 'حجم الصورة يجب ألا يتجاوز 5 ميجابايت.' : 'Image must be under 5MB.', true);
      return;
    }
    try {
      const resized = await resizeAvatarToDataUrl(file);
      setProfileForm((p) => ({ ...p, avatarUrl: resized }));
      setAvatarChanged(true);
    } catch (err) {
      notify(err.message || 'تعذر معالجة الصورة.', true);
    }
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    if (!profileForm.fullName.trim()) return;
    setSavingProfile(true);
    try {
      const payload = {
        fullName: profileForm.fullName.trim(),
        phone: profileForm.phone,
        ...(avatarChanged ? { avatarUrl: profileForm.avatarUrl || null } : {}),
      };
      const res = await myTripsApi.updateProfile(payload);
      const updated = res?.data?.user || res?.user || res;
      if (setUser && user) {
        setUser({
          ...user,
          name: updated?.fullName || profileForm.fullName.trim(),
          fullName: updated?.fullName || profileForm.fullName.trim(),
          phone: updated?.phone ?? profileForm.phone,
          phoneNumber: updated?.phone ?? profileForm.phone,
          avatarUrl: avatarChanged ? profileForm.avatarUrl || null : user.avatarUrl,
        });
      }
      setAvatarChanged(false);
      notify(isAr ? 'تم تحديث بيانات وصورة حسابك بنجاح.' : 'Profile updated.');
    } catch (err) {
      notify(err.message || 'Error', true);
    } finally {
      setSavingProfile(false);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    if (!passwordForm.currentPassword) {
      notify(isAr ? 'يرجى إدخال كلمة المرور الحالية.' : 'Enter current password.', true);
      return;
    }
    if (passwordForm.newPassword.length < 8) {
      notify(isAr ? 'كلمة المرور الجديدة يجب أن تكون 8 أحرف على الأقل.' : 'New password must be 8+ chars.', true);
      return;
    }
    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      notify(isAr ? 'تأكيد كلمة المرور الجديدة غير متطابق.' : 'Passwords do not match.', true);
      return;
    }
    setChangingPassword(true);
    try {
      const res = await authApi.changePassword({
        currentPassword: passwordForm.currentPassword,
        newPassword: passwordForm.newPassword,
        revokeOtherSessions: passwordForm.revokeOtherSessions,
      });
      setPasswordForm({
        currentPassword: '',
        newPassword: '',
        confirmPassword: '',
        revokeOtherSessions: true,
      });
      notify(res?.message || (isAr ? 'تم تغيير كلمة المرور بنجاح.' : 'Password changed.'));
      await fetchSessions();
    } catch (err) {
      notify(err.message || (isAr ? 'تعذر تغيير كلمة المرور.' : 'Failed to change password.'), true);
    } finally {
      setChangingPassword(false);
    }
  };

  const handleRevokeSession = async (sessionId) => {
    setRevokingId(sessionId);
    try {
      await authApi.revokeSession(sessionId);
      notify(isAr ? 'تم إنهاء جلسة الجهاز بنجاح.' : 'Device session ended.');
      await fetchSessions();
    } catch (err) {
      notify(err.message || 'Error', true);
    } finally {
      setRevokingId(null);
    }
  };

  const handleRevokeOtherSessions = async () => {
    setRevokingId('all');
    try {
      const res = await authApi.revokeOtherSessions();
      notify(
        isAr
          ? `تم تسجيل الخروج من ${res?.revokedCount || 0} جهاز آخر بنجاح.`
          : `Signed out from ${res?.revokedCount || 0} other devices.`
      );
      await fetchSessions();
    } catch (err) {
      notify(err.message || 'Error', true);
    } finally {
      setRevokingId(null);
    }
  };

  const handleCreateSupportTicket = async (e) => {
    e.preventDefault();
    if (!supportForm.subject.trim() || !supportForm.message.trim()) return;
    setSubmittingSupport(true);
    try {
      await myTripsApi.createSupportTicket(supportForm);
      setSupportForm({ subject: '', message: '' });
      notify(isAr ? 'تم إرسال تذكرة الدعم وحفظها بنجاح.' : 'Support ticket submitted.');
      await reloadTrips();
    } catch (err) {
      notify(err.message || 'Error', true);
    } finally {
      setSubmittingSupport(false);
    }
  };

  const handleRemoveFavorite = async (favId) => {
    setBusyId(favId);
    try {
      await myTripsApi.removeFavorite(favId);
      notify(isAr ? 'تمت الإزالة من المفضلة.' : 'Removed from favorites.');
      await reloadTrips();
    } catch (err) {
      notify(err.message || 'Error', true);
    } finally {
      setBusyId(null);
    }
  };

  const handleUnsaveReel = async (reelId) => {
    setBusyId(reelId);
    try {
      await reelsApi.recordInteraction(reelId, 'save', 0);
      notify(isAr ? 'تمت إزالة المكان من المفضلة.' : 'Removed from favorites.');
      await reloadTrips();
    } catch (err) {
      notify(err.message || 'Error', true);
    } finally {
      setBusyId(null);
    }
  };

  const handleGlobalSearch = (e) => {
    e.preventDefault();
    const q = searchQuery.trim();
    if (!q) return;
    navigate(`/destinations?q=${encodeURIComponent(q)}`);
  };

  const serviceBadge = (type) => {
    if (type === 'restaurant') return { ar: 'مطعم', en: 'Dining' };
    if (type === 'guide') return { ar: 'مرشد سياحي', en: 'Guide' };
    if (type === 'transport') return { ar: 'نقل سياحي', en: 'Transport' };
    return { ar: 'فندق', en: 'Hotel' };
  };

  const statusBadge = (st) => {
    if (st === 'cancelled') return { cls: 'bg-rose-50 text-rose-700 border-rose-200', ar: 'ملغي', en: 'Cancelled' };
    if (st === 'pending') return { cls: 'bg-amber-50 text-amber-700 border-amber-200', ar: 'قيد الانتظار', en: 'Pending' };
    return { cls: 'bg-emerald-50 text-emerald-700 border-emerald-200', ar: 'مؤكدة', en: 'Confirmed' };
  };

  const navItems = [
    { id: 'overview', label: isAr ? 'الرئيسية' : 'Home', icon: '🏠' },
    { id: 'bookings', label: isAr ? 'حجوزاتي' : 'My Bookings', icon: '📅', count: bookings.length },
    { id: 'plans', label: isAr ? 'رحلاتي القادمة' : 'Upcoming Trips', icon: '✈️', count: savedPlans.length },
    { id: 'saved', label: isAr ? 'المفضلة' : 'Favorites', icon: '♡', count: savedReels.length + favorites.length },
    { id: 'profile', label: isAr ? 'ملفي الشخصي' : 'My Profile', icon: '👤' },
    { id: 'notifications', label: isAr ? 'الإشعارات' : 'Notifications', icon: '🔔', badge: notifications.length },
    { id: 'support', label: isAr ? 'الدعم والمساعدة' : 'Support', icon: '🎧' },
  ];

  const latestBooking = bookings[0] || null;
  const latestPlan = savedPlans[0] || null;

  return (
    <div dir={dir} className="min-h-screen bg-[#EDF4FB] font-['Cairo'] text-[#0D2447]">
      <div className="flex min-h-screen">
        {/* Mobile Sidebar Backdrop */}
        {sidebarOpen && (
          <button
            type="button"
            aria-label="Close menu"
            onClick={() => setSidebarOpen(false)}
            className="fixed inset-0 z-40 bg-slate-900/35 backdrop-blur-xs lg:hidden"
          />
        )}

        {/* =====================================================
            TRAVORA UNIFIED SIDEBAR (RIGHT IN RTL)
        ===================================================== */}
        <aside
          className={`fixed inset-y-0 right-0 z-50 flex w-[256px] shrink-0 flex-col justify-between border-l border-[#E0ECF8] bg-white px-4 py-5 shadow-[0_8px_30px_rgba(13,36,71,0.05)] transition-transform duration-300 lg:static lg:translate-x-0 ${
            sidebarOpen ? 'translate-x-0' : 'translate-x-full'
          }`}
        >
          <div className="space-y-5">
            {/* Clickable Brand Logo -> Home */}
            <div className="flex items-center justify-between px-1">
              <Link to="/" className="transition hover:opacity-90">
                <TravoraBrandLogo compact />
              </Link>
              <button
                type="button"
                onClick={() => setSidebarOpen(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 lg:hidden"
              >
                ✕
              </button>
            </div>

            {/* Sidebar Nav Items */}
            <nav className="space-y-1">
              {navItems.map((item) => {
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setActiveTab(item.id);
                      setSidebarOpen(false);
                    }}
                    className={`flex w-full items-center justify-between rounded-2xl px-3.5 py-2.5 text-[13.5px] font-extrabold transition cursor-pointer ${
                      active
                        ? 'bg-gradient-to-l from-[#00C4FF] to-[#007BFF] text-white shadow-[0_8px_18px_rgba(0,123,255,0.22)]'
                        : 'text-[#35527A] hover:bg-[#F1F7FD] hover:text-[#007BFF]'
                    }`}
                  >
                    <span className="flex items-center gap-2.5">
                      <span className="text-base leading-none">{item.icon}</span>
                      <span>{item.label}</span>
                    </span>
                    {item.badge > 0 ? (
                      <span
                        className={`flex h-5 min-w-[20px] items-center justify-center rounded-full px-1.5 text-[10px] font-black ${
                          active ? 'bg-white/25 text-white' : 'bg-rose-500 text-white'
                        }`}
                      >
                        {item.badge}
                      </span>
                    ) : item.count > 0 ? (
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-black ${
                          active ? 'bg-white/20 text-white' : 'bg-[#EDF5FD] text-[#007BFF]'
                        }`}
                      >
                        {item.count}
                      </span>
                    ) : null}
                  </button>
                );
              })}
            </nav>

            <div className="border-t border-[#EAF1F8] pt-3">
              <Link
                to="/"
                className="flex w-full items-center gap-2.5 rounded-2xl px-3.5 py-2.5 text-[13px] font-extrabold text-[#4A6B94] transition hover:bg-[#F1F7FD] hover:text-[#007BFF]"
              >
                <span>🌐</span>
                <span>{isAr ? 'العودة لواجهة المنصة' : 'Back to Storefront'}</span>
              </Link>
              <button
                type="button"
                onClick={() => {
                  logoutUser();
                  navigate('/');
                }}
                className="mt-1 flex w-full items-center gap-2.5 rounded-2xl border border-slate-200/80 bg-slate-50/80 px-3.5 py-2.5 text-[13px] font-extrabold text-slate-600 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
              >
                <span>↩</span>
                <span>{isAr ? 'تسجيل الخروج' : 'Sign Out'}</span>
              </button>
            </div>
          </div>

          {/* Support 24/7 Card */}
          <div className="mt-5 rounded-3xl border border-[#DCEBFA] bg-gradient-to-b from-[#F2F8FF] to-[#E5F2FF] p-4 text-center">
            <div className="mx-auto mb-2 flex h-10 w-10 items-center justify-center rounded-2xl bg-white text-lg text-[#007BFF] shadow-2xs">
              🎧
            </div>
            <p className="text-xs font-black text-[#0D2447]">{isAr ? 'مركز الدعم' : 'Support Center'}</p>
            <p className="text-[11px] font-black text-[#007BFF]">24/7</p>
            <p className="mt-1 text-[10.5px] font-semibold text-[#5C7A9E]">
              {isAr ? 'نحن هنا لمساعدتك دائماً' : 'Always here to help you'}
            </p>
            <button
              type="button"
              onClick={() => setActiveTab('support')}
              className="mt-3 w-full rounded-xl bg-white py-2 text-[11px] font-black text-[#007BFF] shadow-2xs transition hover:bg-[#007BFF] hover:text-white cursor-pointer"
            >
              {isAr ? 'تواصل معنا' : 'Contact Us'}
            </button>
          </div>
        </aside>

        {/* =====================================================
            MAIN CONTENT AREA
        ===================================================== */}
        <div className="flex min-w-0 flex-1 flex-col">
          {/* Top Bar */}
          <header className="sticky top-0 z-30 flex items-center justify-between gap-3 border-b border-white/80 bg-[#EDF4FB]/90 px-4 py-3.5 backdrop-blur-md sm:px-6 lg:px-8">
            <div className="flex flex-1 items-center gap-3">
              <button
                type="button"
                onClick={() => setSidebarOpen(true)}
                className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#DCEBFA] bg-white text-[#0D2447] lg:hidden"
                aria-label="Open menu"
              >
                ☰
              </button>

              <form onSubmit={handleGlobalSearch} className="relative w-full max-w-md">
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={isAr ? 'ابحث عن وجهة أو فندق أو خدمة...' : 'Search destinations, hotels, services...'}
                  className="h-10 w-full rounded-full border border-white bg-white/95 pr-4 pl-10 text-xs font-bold text-[#0D2447] shadow-[0_4px_14px_rgba(13,36,71,0.04)] outline-none placeholder:text-[#8CA4C4] focus:border-[#0095FF]"
                />
                <button
                  type="submit"
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-sm text-[#5C7A9E] hover:text-[#007BFF]"
                  aria-label="Search"
                >
                  🔍
                </button>
              </form>
            </div>

            {/* Right User + Notifications */}
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setActiveTab('notifications')}
                className="relative flex h-10 w-10 items-center justify-center rounded-full border border-white bg-white text-base text-[#0D2447] shadow-2xs transition hover:border-[#BCE3FF] cursor-pointer"
                aria-label="Notifications"
              >
                <span>🔔</span>
                {notifications.length > 0 && (
                  <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-rose-500 px-1 text-[9px] font-black text-white">
                    {notifications.length}
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('profile')}
                className="flex items-center gap-2.5 rounded-full border border-white bg-white py-1 pr-1.5 pl-3 shadow-2xs transition hover:border-[#BCE3FF] cursor-pointer"
              >
                {user?.avatarUrl ? (
                  <img
                    src={user.avatarUrl}
                    alt={displayName}
                    className="h-8 w-8 rounded-full object-cover ring-2 ring-white"
                  />
                ) : (
                  <div className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-[#00C4FF] to-[#007BFF] text-xs font-black text-white">
                    {displayName.charAt(0).toUpperCase()}
                  </div>
                )}
                <div className="hidden text-right sm:block">
                  <p className="text-xs font-black leading-tight text-[#0D2447]">{displayName}</p>
                  <p className="text-[10px] font-bold text-[#64748B]">
                    {isAr ? 'مسافر مميز' : 'Premium Traveler'}
                  </p>
                </div>
              </button>
            </div>
          </header>

          {/* Main Workspace */}
          <main className="mx-auto w-full max-w-[1220px] flex-1 space-y-5 px-4 py-5 sm:px-6 lg:px-8">
            {banner.msg && (
              <div
                className={`rounded-2xl border px-4 py-2.5 text-xs font-extrabold ${
                  banner.isErr
                    ? 'border-rose-200 bg-rose-50 text-rose-700'
                    : 'border-emerald-200 bg-emerald-50 text-emerald-800'
                }`}
              >
                {banner.isErr ? '✕ ' : '✓ '}
                {banner.msg}
              </div>
            )}

            {/* =================================================
                TAB 1: OVERVIEW (الرئيسية — مطابقة لتصميم لوحة المسافر)
            ================================================= */}
            {activeTab === 'overview' && (
              <div className="space-y-5">
                {/* Hero Scenic Banner */}
                <section className="relative overflow-hidden rounded-[26px] border border-white/85 bg-white shadow-[0_12px_32px_rgba(13,36,71,0.06)] min-h-[185px]">
                  <img
                    src={sharmImg}
                    alt=""
                    className="absolute inset-0 h-full w-full object-cover object-center"
                  />
                  <div className="absolute inset-0 bg-gradient-to-l from-[#E8F3FE]/95 via-[#E8F3FE]/80 to-transparent" />
                  <div className="relative z-10 flex flex-col justify-center gap-3 px-6 py-7 sm:px-9 md:max-w-[64%]">
                    <h1 className="text-2xl font-black text-[#0D2447] sm:text-[28px]">
                      {isAr ? 'اكتشف العالم بطريقة مختلفة' : 'Discover the World Differently'}
                    </h1>
                    <p className="text-xs font-bold text-[#35527A] sm:text-sm">
                      {isAr
                        ? 'مع Travora ... رحلات أجمل وتجارب لا تُنسى في أجمل الوجهات'
                        : 'With Travora ... smarter trips and unforgettable experiences'}
                    </p>
                    <div className="pt-1 flex flex-wrap gap-2.5">
                      <Link
                        to="/destinations"
                        className="inline-flex items-center gap-2 rounded-full bg-gradient-to-l from-[#007BFF] to-[#0056D2] px-5 py-2.5 text-xs font-black text-white shadow-[0_8px_18px_rgba(0,102,224,0.28)] transition hover:-translate-y-0.5"
                      >
                        <span>{isAr ? 'استكشف الوجهات' : 'Explore Destinations'}</span>
                        <span>←</span>
                      </Link>
                      <button
                        type="button"
                        onClick={() => setPlanModalOpen(true)}
                        className="inline-flex items-center gap-1.5 rounded-full border border-[#BCE3FF] bg-white/95 px-4 py-2.5 text-xs font-black text-[#0077CC] transition hover:bg-[#EEF8FF] cursor-pointer"
                      >
                        <span>+ {isAr ? 'خطط رحلتك الآن' : 'Plan a Trip'}</span>
                      </button>
                    </div>
                  </div>
                </section>

                {/* Row 1: Profile Card + Quick Actions */}
                <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
                  {/* Profile Card */}
                  <section className="rounded-[24px] border border-white bg-white p-5 shadow-[0_8px_24px_rgba(13,36,71,0.04)] lg:col-span-5">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="text-xs font-black text-[#0D2447]">
                          {isAr ? 'ملفك الشخصي' : 'Your Profile'}
                        </p>
                        <h2 className="mt-1.5 text-base font-black text-[#0D2447]">
                          {isAr ? `مرحباً، ${displayName} 👋` : `Welcome, ${displayName} 👋`}
                        </h2>
                        <p className="mt-0.5 text-[11px] font-bold text-[#64748B]">
                          {isAr ? 'مسافر مميز في Travora' : 'Verified Travora Traveler'}
                        </p>
                      </div>
                      {user?.avatarUrl ? (
                        <img
                          src={user.avatarUrl}
                          alt={displayName}
                          className="h-14 w-14 shrink-0 rounded-full border-4 border-[#E8F4FF] object-cover shadow-xs"
                        />
                      ) : (
                        <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full border-4 border-[#E8F4FF] bg-gradient-to-br from-[#00C4FF] to-[#007BFF] text-lg font-black text-white shadow-xs">
                          {displayName.charAt(0).toUpperCase()}
                        </div>
                      )}
                    </div>

                    <div className="mt-4 grid grid-cols-3 gap-2.5 text-center">
                      <div className="rounded-2xl bg-[#F8FBFF] p-2.5">
                        <p className="text-sm font-black text-[#0D2447]">
                          {savedReels.length + RECOMMENDED_DESTINATIONS.length} ❤️
                        </p>
                        <p className="mt-0.5 text-[10px] font-bold text-[#64748B]">
                          {isAr ? 'وجهة مفضلة' : 'Favorites'}
                        </p>
                      </div>
                      <div className="rounded-2xl bg-[#F8FBFF] p-2.5">
                        <p className="text-sm font-black text-[#0D2447]">
                          {bookings.length + savedPlans.length} 🧳
                        </p>
                        <p className="mt-0.5 text-[10px] font-bold text-[#64748B]">
                          {isAr ? 'رحلة وحجز' : 'Trips'}
                        </p>
                      </div>
                      <div className="rounded-2xl bg-[#F8FBFF] p-2.5">
                        <p className="text-sm font-black text-[#0D2447]">4.9 ⭐</p>
                        <p className="mt-0.5 text-[10px] font-bold text-[#64748B]">
                          {isAr ? 'تقييمك' : 'Rating'}
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => setActiveTab('profile')}
                      className="mt-4 flex w-full items-center justify-center gap-1.5 rounded-xl border border-[#E3EEF8] bg-[#F8FBFF] py-2 text-xs font-black text-[#0077CC] transition hover:bg-[#EAF4FF] cursor-pointer"
                    >
                      <span>👤</span>
                      <span>{isAr ? 'عرض وتعديل الملف الشخصي' : 'View & Edit Profile'}</span>
                    </button>
                  </section>

                  {/* Quick Actions Card */}
                  <section className="rounded-[24px] border border-white bg-white p-5 shadow-[0_8px_24px_rgba(13,36,71,0.04)] lg:col-span-7">
                    <div className="mb-4 flex items-center justify-between">
                      <h2 className="text-sm font-black text-[#0D2447]">
                        ⚡ {isAr ? 'إجراءات سريعة' : 'Quick Actions'}
                      </h2>
                      <Link to="/reels" className="text-[11px] font-extrabold text-[#007BFF] hover:underline">
                        {isAr ? 'شاهد الريلز ←' : 'Watch Reels →'}
                      </Link>
                    </div>

                    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                      <Link
                        to="/hotels"
                        className="flex flex-col items-center justify-center gap-2.5 rounded-2xl bg-[#F3EEFF] p-4 text-center transition hover:-translate-y-0.5 hover:shadow-xs"
                      >
                        <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white text-xl shadow-2xs">
                          🏨
                        </span>
                        <span className="text-xs font-black text-[#0D2447]">
                          {isAr ? 'البحث عن فنادق' : 'Find Hotels'}
                        </span>
                      </Link>

                      <Link
                        to="/destinations"
                        className="flex flex-col items-center justify-center gap-2.5 rounded-2xl bg-[#E8F4FF] p-4 text-center transition hover:-translate-y-0.5 hover:shadow-xs"
                      >
                        <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white text-xl shadow-2xs">
                          📍
                        </span>
                        <span className="text-xs font-black text-[#0D2447]">
                          {isAr ? 'استكشاف الوجهات' : 'Destinations'}
                        </span>
                      </Link>

                      <Link
                        to="/transport"
                        className="flex flex-col items-center justify-center gap-2.5 rounded-2xl bg-[#E6FAF5] p-4 text-center transition hover:-translate-y-0.5 hover:shadow-xs"
                      >
                        <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white text-xl shadow-2xs">
                          🚐
                        </span>
                        <span className="text-xs font-black text-[#0D2447]">
                          {isAr ? 'حجز النقل والرحلات' : 'Transport'}
                        </span>
                      </Link>

                      <Link
                        to="/restaurants"
                        className="flex flex-col items-center justify-center gap-2.5 rounded-2xl bg-[#FFF6E6] p-4 text-center transition hover:-translate-y-0.5 hover:shadow-xs"
                      >
                        <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white text-xl shadow-2xs">
                          🍽️
                        </span>
                        <span className="text-xs font-black text-[#0D2447]">
                          {isAr ? 'المطاعم والمرشدون' : 'Dining & Guides'}
                        </span>
                      </Link>
                    </div>
                  </section>
                </div>

                {/* Row 2: Recent Bookings + Upcoming Trips */}
                <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
                  {/* Recent Bookings */}
                  <section className="rounded-[24px] border border-white bg-white p-5 shadow-[0_8px_24px_rgba(13,36,71,0.04)]">
                    <div className="mb-4 flex items-center justify-between">
                      <h2 className="text-sm font-black text-[#0D2447]">
                        🎫 {isAr ? 'حجوزاتي الأخيرة' : 'Recent Bookings'}
                      </h2>
                      <button
                        type="button"
                        onClick={() => setActiveTab('bookings')}
                        className="text-xs font-extrabold text-[#007BFF] hover:underline cursor-pointer"
                      >
                        {isAr ? 'عرض الكل ←' : 'View All →'}
                      </button>
                    </div>

                    {loading ? (
                      <div className="py-8 text-center text-xs font-bold text-slate-400">
                        {isAr ? 'جاري التحميل...' : 'Loading...'}
                      </div>
                    ) : latestBooking ? (
                      <div className="flex flex-col gap-4 rounded-2xl border border-[#EAF2FA] bg-[#F9FCFF] p-3.5 sm:flex-row sm:items-center">
                        <img
                          src={hotelsImg}
                          alt=""
                          className="h-28 w-full shrink-0 rounded-xl object-cover sm:w-36"
                        />
                        <div className="flex-1 space-y-2">
                          <div className="flex items-center justify-between gap-2">
                            <h3 className="text-sm font-black text-[#0D2447]">
                              {latestBooking.hotelName || latestBooking.serviceTitle || 'حجز Travora'}
                            </h3>
                            <span className="rounded-full bg-[#E8F4FF] px-2 py-0.5 text-[10px] font-black text-[#0077CC]">
                              {isAr
                                ? serviceBadge(latestBooking.serviceType).ar
                                : serviceBadge(latestBooking.serviceType).en}
                            </span>
                          </div>
                          <p className="text-xs font-semibold text-[#64748B]">
                            {latestBooking.checkInDate || '—'} •{' '}
                            {Number(latestBooking.totalEgp || 0).toLocaleString('ar-EG')} ج.م
                          </p>
                          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                            <span
                              className={`inline-flex rounded-full border px-2.5 py-0.5 text-[10.5px] font-black ${
                                statusBadge(latestBooking.status).cls
                              }`}
                            >
                              {isAr ? statusBadge(latestBooking.status).ar : statusBadge(latestBooking.status).en}
                            </span>
                            <button
                              type="button"
                              onClick={() => setVoucherBooking(latestBooking)}
                              className="rounded-lg bg-white px-3 py-1.5 text-[11px] font-black text-[#0077CC] shadow-2xs ring-1 ring-[#DCEBFA] hover:bg-[#EAF4FF] cursor-pointer"
                            >
                              🎫 {isAr ? 'عرض التذكرة' : 'Voucher'}
                            </button>
                          </div>
                        </div>
                      </div>
                    ) : (
                      <div className="flex flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-[#DCEBFA] bg-[#F8FBFF] py-8 text-center">
                        <p className="text-xs font-bold text-[#64748B]">
                          {isAr ? 'لا توجد حجوزات بعد — احجز فندقاً أو مطعماً لتظهر هنا فوراً' : 'No bookings yet'}
                        </p>
                        <Link
                          to="/hotels"
                          className="rounded-full bg-[#007BFF] px-4 py-1.5 text-[11px] font-black text-white"
                        >
                          {isAr ? 'استعرض الفنادق' : 'Browse Hotels'}
                        </Link>
                      </div>
                    )}
                  </section>

                  {/* Upcoming Trips */}
                  <section className="rounded-[24px] border border-white bg-white p-5 shadow-[0_8px_24px_rgba(13,36,71,0.04)]">
                    <div className="mb-4 flex items-center justify-between">
                      <h2 className="text-sm font-black text-[#0D2447]">
                        📅 {isAr ? 'رحلاتك القادمة' : 'Upcoming Trips'}
                      </h2>
                      <button
                        type="button"
                        onClick={() => setActiveTab('plans')}
                        className="text-xs font-extrabold text-[#007BFF] hover:underline cursor-pointer"
                      >
                        {isAr ? 'عرض الكل ←' : 'View All →'}
                      </button>
                    </div>

                    {latestPlan ? (
                      <div className="flex flex-col gap-4 rounded-2xl border border-[#EAF2FA] bg-[#F9FCFF] p-3.5 sm:flex-row sm:items-center">
                        <img
                          src={pyramidsImg}
                          alt=""
                          className="h-28 w-full shrink-0 rounded-xl object-cover sm:w-36"
                        />
                        <div className="flex-1 space-y-2">
                          <h3 className="text-sm font-black text-[#0D2447]">{latestPlan.titleAr}</h3>
                          <p className="text-xs font-semibold text-[#64748B]">
                            📍 {latestPlan.cityNameAr} • {latestPlan.days} {isAr ? 'أيام' : 'days'}
                          </p>
                          <div className="flex items-center justify-between pt-1">
                            <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[10.5px] font-black text-emerald-700">
                              ✓ {isAr ? 'مؤكدة' : 'Planned'}
                            </span>
                            <button
                              type="button"
                              onClick={() => setActiveTab('plans')}
                              className="rounded-lg bg-white px-3 py-1.5 text-[11px] font-black text-[#0077CC] shadow-2xs ring-1 ring-[#DCEBFA] hover:bg-[#EAF4FF] cursor-pointer"
                            >
                              👁 {isAr ? 'عرض التفاصيل' : 'Details'}
                            </button>
                          </div>
                        </div>
                      </div>
                    ) : (
                      <div className="flex flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-[#DCEBFA] bg-[#F8FBFF] py-8 text-center">
                        <p className="text-xs font-bold text-[#64748B]">
                          {isAr ? 'لم تنشئ خطة رحلة بعد — ابدأ ببناء خطتك الأولى في ثوانٍ' : 'No trip plans yet'}
                        </p>
                        <button
                          type="button"
                          onClick={() => setPlanModalOpen(true)}
                          className="rounded-full bg-[#007BFF] px-4 py-1.5 text-[11px] font-black text-white cursor-pointer"
                        >
                          + {isAr ? 'تخطيط رحلة جديدة' : 'New Trip Plan'}
                        </button>
                      </div>
                    )}
                  </section>
                </div>

                {/* Row 3: Notifications + Recommended Destinations + Travel Tips */}
                <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
                  {/* Notifications */}
                  <section className="rounded-[24px] border border-white bg-white p-5 shadow-[0_8px_24px_rgba(13,36,71,0.04)] lg:col-span-4">
                    <div className="mb-3.5 flex items-center justify-between">
                      <h2 className="text-sm font-black text-[#0D2447]">
                        🔔 {isAr ? 'إشعاراتك' : 'Notifications'}
                      </h2>
                      <button
                        type="button"
                        onClick={() => setActiveTab('notifications')}
                        className="text-[11px] font-extrabold text-[#007BFF] hover:underline cursor-pointer"
                      >
                        {isAr ? 'عرض الكل ←' : 'View All →'}
                      </button>
                    </div>
                    <div className="space-y-2.5">
                      {notifications.slice(0, 3).map((item) => (
                        <div
                          key={item.id}
                          className="flex items-center justify-between gap-2.5 rounded-xl bg-[#F8FBFF] px-3 py-2.5"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <span
                              className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-sm ${item.bg}`}
                            >
                              {item.icon}
                            </span>
                            <p className="truncate text-xs font-bold text-[#0D2447]">{item.title}</p>
                          </div>
                          <span className="shrink-0 text-[10px] font-bold text-[#8CA4C4]">{item.time}</span>
                        </div>
                      ))}
                    </div>
                  </section>

                  {/* Recommended Destinations */}
                  <section className="rounded-[24px] border border-white bg-white p-5 shadow-[0_8px_24px_rgba(13,36,71,0.04)] lg:col-span-4">
                    <div className="mb-3.5 flex items-center justify-between">
                      <h2 className="text-sm font-black text-[#0D2447]">
                        📍 {isAr ? 'وجهات مقترحة لك' : 'Recommended for You'}
                      </h2>
                      <Link to="/destinations" className="text-[11px] font-extrabold text-[#007BFF] hover:underline">
                        {isAr ? 'المزيد ←' : 'More →'}
                      </Link>
                    </div>
                    <div className="grid grid-cols-3 gap-2.5">
                      {RECOMMENDED_DESTINATIONS.map((dest) => (
                        <Link
                          key={dest.id}
                          to={dest.to}
                          className="group space-y-1.5 text-center"
                        >
                          <div className="overflow-hidden rounded-2xl">
                            <img
                              src={dest.img}
                              alt={dest.nameAr}
                              className="h-24 w-full object-cover transition duration-300 group-hover:scale-105"
                            />
                          </div>
                          <p className="text-xs font-black text-[#0D2447] group-hover:text-[#007BFF]">
                            {isAr ? dest.nameAr : dest.nameEn}
                          </p>
                        </Link>
                      ))}
                    </div>
                  </section>

                  {/* Travel Tips */}
                  <section className="rounded-[24px] border border-white bg-white p-5 shadow-[0_8px_24px_rgba(13,36,71,0.04)] lg:col-span-4">
                    <h2 className="mb-3.5 text-sm font-black text-[#0D2447]">
                      💡 {isAr ? 'نصائح لك' : 'Tips for You'}
                    </h2>
                    <div className="flex items-center gap-3.5">
                      <img
                        src={experiencesImg}
                        alt=""
                        className="h-24 w-24 shrink-0 rounded-2xl object-cover"
                      />
                      <div className="space-y-1.5">
                        <h3 className="text-xs font-black text-[#0D2447]">
                          {isAr ? 'أفضل وقت لزيارة شرم الشيخ والأقصر' : 'Best Time to Visit Sharm & Luxor'}
                        </h3>
                        <p className="text-[11px] font-semibold leading-relaxed text-[#64748B]">
                          {isAr
                            ? 'اكتشف البحر الأحمر في أفضل الأوقات وخطط رحلتك الشتوية مبكراً.'
                            : 'Enjoy mild winter weather and book top-rated experiences early.'}
                        </p>
                        <Link
                          to="/destinations"
                          className="inline-block text-[11px] font-black text-[#007BFF] hover:underline"
                        >
                          {isAr ? 'اقرأ المزيد ←' : 'Read More →'}
                        </Link>
                      </div>
                    </div>
                  </section>
                </div>
              </div>
            )}

            {/* =================================================
                TAB 2: BOOKINGS (حجوزاتي)
            ================================================= */}
            {activeTab === 'bookings' && (
              <div className="space-y-4">
                <DashboardStatsStrip
                  items={[
                    { label: isAr ? 'إجمالي الحجوزات' : 'Total Bookings', value: bookings.length, icon: '📅', bg: 'bg-[#E8F4FF]' },
                    {
                      label: isAr ? 'حجوزات مؤكدة' : 'Confirmed',
                      value: bookings.filter((b) => b.status !== 'cancelled').length,
                      icon: '✅',
                      bg: 'bg-[#E6FBF6]',
                    },
                    { label: isAr ? 'خطط الرحلات' : 'Trip Plans', value: savedPlans.length, icon: '🗺️', bg: 'bg-[#FFF4E5]' },
                    {
                      label: isAr ? 'إجمالي المدفوعات' : 'Total Spent',
                      value: Number(stats.totalBookingsEgp || 0).toLocaleString('ar-EG'),
                      unit: 'EGP',
                      icon: '💳',
                      bg: 'bg-[#F1ECFF]',
                    },
                  ]}
                />

                <section className="rounded-[24px] border border-white bg-white p-5 shadow-[0_8px_24px_rgba(13,36,71,0.04)]">
                  <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                    <h2 className="text-base font-black text-[#0D2447]">
                      📅 {isAr ? 'جميع حجوزاتي' : 'All My Bookings'}
                    </h2>
                    <div className="flex flex-wrap gap-2">
                      <Link
                        to="/hotels"
                        className="rounded-full bg-gradient-to-l from-[#00C4FF] to-[#007BFF] px-4 py-2 text-xs font-black text-white shadow-xs"
                      >
                        + {isAr ? 'حجز فندق' : 'Book Hotel'}
                      </Link>
                      <Link
                        to="/restaurants"
                        className="rounded-full border border-[#DCEBFA] bg-[#F8FBFF] px-3.5 py-2 text-xs font-extrabold text-[#0077CC]"
                      >
                        {isAr ? 'مطاعم وخدمات' : 'Services'}
                      </Link>
                    </div>
                  </div>

                  {bookings.length === 0 ? (
                    <div className="rounded-2xl border border-dashed border-[#DCEBFA] bg-[#F8FBFF] p-10 text-center space-y-2">
                      <div className="text-3xl">🏨</div>
                      <p className="text-xs font-bold text-[#64748B]">
                        {isAr ? 'ليس لديك حجوزات بعد. استكشف الفنادق والخدمات واحجز أول رحلة لك!' : 'No bookings yet.'}
                      </p>
                    </div>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-xs">
                        <thead>
                          <tr className="border-b border-[#EAF1F8] text-right text-[11px] font-black text-[#64748B]">
                            <th className="py-3 px-2">{isAr ? 'رقم الحجز' : 'Ref'}</th>
                            <th className="py-3 px-2">{isAr ? 'الخدمة' : 'Service'}</th>
                            <th className="py-3 px-2">{isAr ? 'التاريخ' : 'Date'}</th>
                            <th className="py-3 px-2">{isAr ? 'الإجمالي' : 'Total'}</th>
                            <th className="py-3 px-2">{isAr ? 'الحالة' : 'Status'}</th>
                            <th className="py-3 px-2">{isAr ? 'إجراءات' : 'Actions'}</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#F1F5F9]">
                          {bookings.map((b) => {
                            const st = statusBadge(b.status);
                            const sb = serviceBadge(b.serviceType);
                            return (
                              <tr key={b.id} className="hover:bg-[#F9FCFF]">
                                <td className="py-3 px-2 font-mono font-bold text-[#0077CC]">
                                  {b.bookingReference || b.id}
                                </td>
                                <td className="py-3 px-2">
                                  <div className="flex items-center gap-1.5">
                                    <span className="rounded-md bg-[#EEF6FF] px-2 py-0.5 text-[10px] font-black text-[#0077CC]">
                                      {isAr ? sb.ar : sb.en}
                                    </span>
                                    <span className="font-black text-[#0D2447]">
                                      {b.hotelName || b.serviceTitle || '—'}
                                    </span>
                                  </div>
                                  <p className="mt-0.5 text-[11px] font-semibold text-[#64748B]">
                                    {b.roomName || b.notes || ''}
                                  </p>
                                </td>
                                <td className="py-3 px-2 font-semibold text-[#475569]">
                                  {b.checkInDate || '—'}
                                  {b.checkOutDate ? ` → ${b.checkOutDate}` : ''}
                                </td>
                                <td className="py-3 px-2 font-black text-[#0D2447]">
                                  {Number(b.totalEgp || 0).toLocaleString('ar-EG')} ج.م
                                </td>
                                <td className="py-3 px-2">
                                  <span className={`inline-flex rounded-full border px-2.5 py-0.5 text-[10.5px] font-black ${st.cls}`}>
                                    {isAr ? st.ar : st.en}
                                  </span>
                                </td>
                                <td className="py-3 px-2">
                                  <div className="flex flex-wrap items-center gap-1.5">
                                    <button
                                      type="button"
                                      onClick={() => setVoucherBooking(b)}
                                      className="rounded-lg border border-sky-200 bg-sky-50 px-2.5 py-1 text-[11px] font-extrabold text-sky-700 hover:bg-sky-100 cursor-pointer"
                                    >
                                      🎫 {isAr ? 'التذكرة' : 'Ticket'}
                                    </button>
                                    {b.status !== 'cancelled' && !b.hasReviewed && b.providerId && (
                                      <button
                                        type="button"
                                        onClick={() => {
                                          setReviewBooking(b);
                                          setReviewForm({ rating: 5, comment: '' });
                                        }}
                                        className="rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-1 text-[11px] font-extrabold text-amber-700 hover:bg-amber-100 cursor-pointer"
                                      >
                                        ⭐ {isAr ? 'قيّم' : 'Review'}
                                      </button>
                                    )}
                                    {b.status !== 'cancelled' && (
                                      <button
                                        type="button"
                                        disabled={busyId === b.id}
                                        onClick={() => handleCancelBooking(b.id)}
                                        className="rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1 text-[11px] font-extrabold text-rose-600 hover:bg-rose-100 disabled:opacity-50 cursor-pointer"
                                      >
                                        {busyId === b.id ? '...' : isAr ? 'إلغاء' : 'Cancel'}
                                      </button>
                                    )}
                                  </div>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  )}
                </section>
              </div>
            )}

            {/* =================================================
                TAB 3: UPCOMING TRIP PLANS (رحلاتي القادمة)
            ================================================= */}
            {activeTab === 'plans' && (
              <section className="rounded-[24px] border border-white bg-white p-5 shadow-[0_8px_24px_rgba(13,36,71,0.04)]">
                <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-base font-black text-[#0D2447]">
                    ✈️ {isAr ? 'خطط رحلاتي القادمة' : 'My Trip Plans'}
                  </h2>
                  <button
                    type="button"
                    onClick={() => setPlanModalOpen(true)}
                    className="rounded-full bg-gradient-to-l from-[#00C4FF] to-[#007BFF] px-4 py-2 text-xs font-black text-white shadow-xs cursor-pointer"
                  >
                    + {isAr ? 'إنشاء خطة جديدة' : 'New Plan'}
                  </button>
                </div>

                {savedPlans.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-[#DCEBFA] bg-[#F8FBFF] p-10 text-center space-y-2">
                    <div className="text-3xl">🗺️</div>
                    <p className="text-xs font-bold text-[#64748B]">
                      {isAr ? 'لا توجد خطط رحلات محفوظة بعد.' : 'No trip plans saved yet.'}
                    </p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                    {savedPlans.map((plan) => (
                      <div
                        key={plan.id}
                        className="flex flex-col justify-between gap-3 rounded-2xl border border-[#E3EEF8] bg-[#F9FCFF] p-4"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <h3 className="text-sm font-black text-[#0D2447]">{plan.titleAr}</h3>
                            <p className="mt-1 text-xs font-semibold text-[#64748B]">
                              📍 {plan.cityNameAr} • {plan.days} {isAr ? 'أيام' : 'days'}
                            </p>
                          </div>
                          <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-black text-emerald-700">
                            {Number(plan.totalEstimatedEgp || 0).toLocaleString('ar-EG')} ج.م
                          </span>
                        </div>
                        <div className="flex justify-end">
                          <button
                            type="button"
                            disabled={busyId === plan.id}
                            onClick={() => handleDeletePlan(plan.id)}
                            className="rounded-lg border border-rose-200 bg-white px-3 py-1 text-[11px] font-extrabold text-rose-600 hover:bg-rose-50 cursor-pointer"
                          >
                            {isAr ? 'حذف الخطة' : 'Delete'}
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            )}

            {/* =================================================
                TAB 4: FAVORITES (المفضلة)
            ================================================= */}
            {activeTab === 'saved' && (
              <section className="rounded-[24px] border border-white bg-white p-5 shadow-[0_8px_24px_rgba(13,36,71,0.04)] space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-base font-black text-[#0D2447]">
                    ❤️ {isAr ? 'المفضلة والأماكن والخدمات المحفوظة' : 'Saved Places & Services'}
                  </h2>
                  <div className="flex items-center gap-3 text-xs font-extrabold">
                    <Link to="/hotels" className="text-[#007BFF] hover:underline">
                      {isAr ? 'الفنادق' : 'Hotels'}
                    </Link>
                    <Link to="/reels" className="text-[#007BFF] hover:underline">
                      {isAr ? 'الريلز ←' : 'Reels →'}
                    </Link>
                  </div>
                </div>

                {favorites.length > 0 && (
                  <div className="space-y-3">
                    <h3 className="text-xs font-black text-[#4A6B94]">
                      {isAr ? `الفنادق والخدمات المحفوظة (${favorites.length})` : `Saved Services (${favorites.length})`}
                    </h3>
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                      {favorites.map((fav) => {
                        const sb = serviceBadge(fav.item_type);
                        return (
                          <div
                            key={fav.id}
                            className="flex flex-col justify-between gap-3 rounded-2xl border border-[#E3EEF8] bg-[#F9FCFF] p-4"
                          >
                            <div className="space-y-1.5">
                              <div className="flex items-center justify-between gap-2">
                                <span className="rounded-full bg-[#E8F4FF] px-2.5 py-0.5 text-[10px] font-black text-[#0077CC]">
                                  {isAr ? sb.ar : sb.en}
                                </span>
                                <button
                                  type="button"
                                  disabled={busyId === fav.id}
                                  onClick={() => handleRemoveFavorite(fav.id)}
                                  className="text-[11px] font-extrabold text-rose-500 hover:text-rose-700 cursor-pointer"
                                >
                                  {busyId === fav.id ? '...' : isAr ? 'إزالة ✕' : 'Remove'}
                                </button>
                              </div>
                              <h4 className="text-sm font-black text-[#0D2447]">{fav.title_ar}</h4>
                              <p className="text-[11px] font-semibold text-[#64748B]">
                                📍 {fav.city_ar || 'مصر'}
                                {fav.subtitle_ar ? ` • ${fav.subtitle_ar}` : ''}
                              </p>
                            </div>
                            <div className="flex items-center justify-between border-t border-[#EAF2FA] pt-2.5">
                              <span className="text-xs font-black text-[#0077CC]">
                                {Number(fav.price_egp || 0) > 0
                                  ? `${Number(fav.price_egp).toLocaleString('ar-EG')} ج.م`
                                  : isAr
                                    ? 'حسب الطلب'
                                    : 'On request'}
                              </span>
                              <Link
                                to={fav.route_path || '/hotels'}
                                className="rounded-lg bg-white px-3 py-1 text-[11px] font-black text-[#007BFF] ring-1 ring-[#DCEBFA] hover:bg-[#EAF4FF]"
                              >
                                {isAr ? 'عرض وحجز ←' : 'View →'}
                              </Link>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {savedReels.length > 0 && (
                  <div className="space-y-3">
                    <h3 className="text-xs font-black text-[#4A6B94]">
                      {isAr ? `أماكن محفوظة من الريلز (${savedReels.length})` : `Saved from Reels (${savedReels.length})`}
                    </h3>
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                      {savedReels.map((reel) => {
                        const thumbSrc = reel.thumbnail_url || resolveReelMedia(reel.media_key) || nileImg;
                        return (
                          <div
                            key={reel.id}
                            className="group overflow-hidden rounded-2xl border border-[#E3EEF8] bg-[#F9FCFF] transition hover:-translate-y-0.5 hover:shadow-sm"
                          >
                            <Link to={`/reels?v=${reel.id}`} className="relative block">
                              <img
                                src={thumbSrc}
                                alt={reel.place_name_ar || reel.title_ar || ''}
                                className="h-44 w-full object-cover transition duration-300 group-hover:scale-105"
                              />
                              {reel.category_ar && (
                                <span className="absolute right-2.5 top-2.5 rounded-full bg-white/95 px-2.5 py-0.5 text-[10px] font-black text-[#0077CC] shadow-2xs">
                                  {reel.category_ar}
                                </span>
                              )}
                            </Link>
                            <div className="p-3.5 flex items-start justify-between gap-2">
                              <Link to={`/reels?v=${reel.id}`} className="space-y-1 min-w-0">
                                <h4 className="truncate text-xs font-black text-[#0D2447] group-hover:text-[#007BFF]">
                                  {reel.place_name_ar || reel.title_ar || 'مكان محفوظ'}
                                </h4>
                                <p className="text-[11px] font-semibold text-[#64748B]">
                                  📍 {reel.city_name_ar || 'مصر'}
                                  {reel.estimated_budget_egp
                                    ? ` • ${Number(reel.estimated_budget_egp).toLocaleString('ar-EG')} ج.م`
                                    : ''}
                                </p>
                              </Link>
                              <button
                                type="button"
                                disabled={busyId === reel.id}
                                onClick={() => handleUnsaveReel(reel.id)}
                                className="shrink-0 rounded-lg border border-rose-200 bg-white px-2.5 py-1 text-[10.5px] font-extrabold text-rose-600 hover:bg-rose-50 cursor-pointer"
                              >
                                {busyId === reel.id ? '...' : isAr ? 'إزالة' : 'Remove'}
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {favorites.length === 0 && savedReels.length === 0 && (
                  <div className="space-y-4">
                    <p className="rounded-2xl border border-dashed border-[#DCEBFA] bg-[#F8FBFF] p-5 text-center text-xs font-bold text-[#64748B]">
                      {isAr
                        ? 'لم تحفظ أماكن أو خدمات بعد — اضغط على أيقونة المفضلة في الريلز أو الفنادق والخدمات لتظهر هنا فوراً.'
                        : 'No favorites yet.'}
                    </p>
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                      {RECOMMENDED_DESTINATIONS.map((dest) => (
                        <Link
                          key={dest.id}
                          to={dest.to}
                          className="group overflow-hidden rounded-2xl border border-[#E3EEF8] bg-[#F9FCFF]"
                        >
                          <img src={dest.img} alt={dest.nameAr} className="h-40 w-full object-cover" />
                          <div className="p-3.5 flex items-center justify-between">
                            <span className="text-sm font-black text-[#0D2447]">
                              {isAr ? dest.nameAr : dest.nameEn}
                            </span>
                            <span className="text-xs font-extrabold text-[#007BFF]">←</span>
                          </div>
                        </Link>
                      ))}
                    </div>
                  </div>
                )}
              </section>
            )}

            {/* =================================================
                TAB 5: PROFILE, SECURITY & DEVICES (ملفي الشخصي)
            ================================================= */}
            {activeTab === 'profile' && (() => {
              const strength = getPasswordStrength(passwordForm.newPassword);
              const otherSessionsCount = sessions.filter((s) => !s.isCurrent).length;
              return (
                <div className="space-y-5">
                  <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
                    {/* Card 1: Avatar + Personal Info */}
                    <section className="rounded-[24px] border border-white bg-white p-6 shadow-[0_8px_24px_rgba(13,36,71,0.04)]">
                      <h2 className="text-base font-black text-[#0D2447]">
                        👤 {isAr ? 'صورة الحساب والمعلومات الشخصية' : 'Avatar & Personal Info'}
                      </h2>
                      <p className="mt-1 text-xs font-semibold text-[#64748B]">
                        {isAr ? 'حدّث صورتك الشخصية واسمك ورقم هاتفك في أي وقت.' : 'Update your photo and contact details.'}
                      </p>

                      {/* Avatar Uploader */}
                      <div className="mt-5 flex flex-wrap items-center gap-4 rounded-2xl border border-[#EAF2FA] bg-[#F9FCFF] p-4">
                        {profileForm.avatarUrl ? (
                          <img
                            src={profileForm.avatarUrl}
                            alt={displayName}
                            className="h-20 w-20 shrink-0 rounded-full border-4 border-white object-cover shadow-sm"
                          />
                        ) : (
                          <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-full border-4 border-white bg-gradient-to-br from-[#00C4FF] to-[#007BFF] text-2xl font-black text-white shadow-sm">
                            {displayName.charAt(0).toUpperCase()}
                          </div>
                        )}

                        <div className="space-y-2">
                          <div className="flex flex-wrap items-center gap-2">
                            <label className="inline-flex cursor-pointer items-center rounded-xl bg-gradient-to-l from-[#00C4FF] to-[#007BFF] px-4 py-2 text-xs font-black text-white shadow-2xs transition hover:opacity-95">
                              <span>{isAr ? 'اختيار صورة جديدة' : 'Upload Photo'}</span>
                              <input
                                type="file"
                                accept="image/png,image/jpeg,image/webp"
                                onChange={handleAvatarFileChange}
                                className="hidden"
                              />
                            </label>
                            {profileForm.avatarUrl && (
                              <button
                                type="button"
                                onClick={() => {
                                  setProfileForm((p) => ({ ...p, avatarUrl: '' }));
                                  setAvatarChanged(true);
                                }}
                                className="rounded-xl border border-rose-200 bg-white px-3 py-2 text-xs font-extrabold text-rose-600 hover:bg-rose-50 cursor-pointer"
                              >
                                {isAr ? 'حذف الصورة' : 'Remove'}
                              </button>
                            )}
                          </div>
                          <p className="text-[11px] font-semibold text-[#64748B]">
                            {isAr ? 'صيغة JPG أو PNG أو WebP (حتى 5 ميجابايت)' : 'JPG, PNG or WebP (max 5MB)'}
                          </p>
                        </div>
                      </div>

                      <form onSubmit={handleSaveProfile} className="mt-5 space-y-4">
                        <label className="block space-y-1.5">
                          <span className="text-xs font-extrabold text-[#35527A]">{isAr ? 'الاسم الكامل' : 'Full Name'}</span>
                          <input
                            type="text"
                            required
                            value={profileForm.fullName}
                            onChange={(e) => setProfileForm((p) => ({ ...p, fullName: e.target.value }))}
                            className="h-11 w-full rounded-xl border border-[#DCEBFA] bg-[#F8FBFF] px-4 text-sm font-bold text-[#0D2447] outline-none focus:border-[#0095FF] focus:bg-white"
                          />
                        </label>

                        <label className="block space-y-1.5">
                          <span className="text-xs font-extrabold text-[#35527A]">{isAr ? 'رقم الهاتف' : 'Phone'}</span>
                          <input
                            type="tel"
                            dir="ltr"
                            value={profileForm.phone}
                            onChange={(e) => setProfileForm((p) => ({ ...p, phone: e.target.value }))}
                            placeholder="+201000000000"
                            className="h-11 w-full rounded-xl border border-[#DCEBFA] bg-[#F8FBFF] px-4 text-right text-sm font-bold text-[#0D2447] outline-none focus:border-[#0095FF] focus:bg-white"
                          />
                        </label>

                        <label className="block space-y-1.5">
                          <span className="text-xs font-extrabold text-[#35527A]">{isAr ? 'البريد الإلكتروني' : 'Email'}</span>
                          <input
                            type="email"
                            disabled
                            value={user?.email || ''}
                            className="h-11 w-full rounded-xl border border-slate-200 bg-slate-100 px-4 text-sm font-bold text-slate-500"
                          />
                        </label>

                        <div className="pt-2 flex justify-end">
                          <button
                            type="submit"
                            disabled={savingProfile}
                            className="rounded-xl bg-gradient-to-l from-[#00C4FF] to-[#007BFF] px-6 py-2.5 text-xs font-black text-white shadow-sm hover:opacity-95 disabled:opacity-60 cursor-pointer"
                          >
                            {savingProfile ? (isAr ? 'جاري الحفظ...' : 'Saving...') : isAr ? 'حفظ التعديلات' : 'Save Changes'}
                          </button>
                        </div>
                      </form>
                    </section>

                    {/* Card 2: Secure Change Password */}
                    <section className="rounded-[24px] border border-white bg-white p-6 shadow-[0_8px_24px_rgba(13,36,71,0.04)]">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <h2 className="text-base font-black text-[#0D2447]">
                            🔒 {isAr ? 'الأمان وتغيير كلمة المرور' : 'Security & Change Password'}
                          </h2>
                          <p className="mt-1 text-xs font-semibold text-[#64748B]">
                            {isAr
                              ? 'للأمان، نتحقق من كلمة المرور الحالية قبل اعتماد الكلمة الجديدة.'
                              : 'We verify your current password before updating.'}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => setShowPasswords((v) => !v)}
                          className="rounded-lg border border-[#DCEBFA] bg-[#F8FBFF] px-3 py-1.5 text-[11px] font-extrabold text-[#0077CC] cursor-pointer"
                        >
                          {showPasswords ? (isAr ? 'إخفاء' : 'Hide') : isAr ? 'إظهار' : 'Show'}
                        </button>
                      </div>

                      <form onSubmit={handleChangePassword} className="mt-5 space-y-4">
                        <label className="block space-y-1.5">
                          <span className="text-xs font-extrabold text-[#35527A]">
                            {isAr ? 'كلمة المرور الحالية' : 'Current Password'}
                          </span>
                          <input
                            type={showPasswords ? 'text' : 'password'}
                            required
                            autoComplete="current-password"
                            value={passwordForm.currentPassword}
                            onChange={(e) => setPasswordForm((p) => ({ ...p, currentPassword: e.target.value }))}
                            placeholder="••••••••"
                            className="h-11 w-full rounded-xl border border-[#DCEBFA] bg-[#F8FBFF] px-4 text-sm font-bold text-[#0D2447] outline-none focus:border-[#0095FF] focus:bg-white"
                          />
                        </label>

                        <div className="space-y-1.5">
                          <label className="block space-y-1.5">
                            <span className="text-xs font-extrabold text-[#35527A]">
                              {isAr ? 'كلمة المرور الجديدة (8 أحرف فأكثر)' : 'New Password (8+ chars)'}
                            </span>
                            <input
                              type={showPasswords ? 'text' : 'password'}
                              required
                              minLength={8}
                              autoComplete="new-password"
                              value={passwordForm.newPassword}
                              onChange={(e) => setPasswordForm((p) => ({ ...p, newPassword: e.target.value }))}
                              placeholder="••••••••"
                              className="h-11 w-full rounded-xl border border-[#DCEBFA] bg-[#F8FBFF] px-4 text-sm font-bold text-[#0D2447] outline-none focus:border-[#0095FF] focus:bg-white"
                            />
                          </label>
                          {passwordForm.newPassword && (
                            <div className="space-y-1 pt-0.5">
                              <div className="grid grid-cols-4 gap-1.5">
                                {[1, 2, 3, 4].map((lvl) => (
                                  <span
                                    key={lvl}
                                    className={`h-1.5 rounded-full transition ${
                                      lvl <= strength.score ? strength.color : 'bg-slate-200'
                                    }`}
                                  />
                                ))}
                              </div>
                              <p className="text-[11px] font-extrabold text-[#64748B]">
                                {isAr ? `قوة كلمة المرور: ${strength.label}` : `Strength: ${strength.score}/4`}
                              </p>
                            </div>
                          )}
                        </div>

                        <label className="block space-y-1.5">
                          <span className="text-xs font-extrabold text-[#35527A]">
                            {isAr ? 'تأكيد كلمة المرور الجديدة' : 'Confirm New Password'}
                          </span>
                          <input
                            type={showPasswords ? 'text' : 'password'}
                            required
                            minLength={8}
                            autoComplete="new-password"
                            value={passwordForm.confirmPassword}
                            onChange={(e) => setPasswordForm((p) => ({ ...p, confirmPassword: e.target.value }))}
                            placeholder="••••••••"
                            className="h-11 w-full rounded-xl border border-[#DCEBFA] bg-[#F8FBFF] px-4 text-sm font-bold text-[#0D2447] outline-none focus:border-[#0095FF] focus:bg-white"
                          />
                        </label>

                        <label className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-[#EAF2FA] bg-[#F9FCFF] px-3.5 py-2.5 text-xs font-bold text-[#35527A]">
                          <input
                            type="checkbox"
                            checked={passwordForm.revokeOtherSessions}
                            onChange={(e) =>
                              setPasswordForm((p) => ({ ...p, revokeOtherSessions: e.target.checked }))
                            }
                            className="h-4 w-4 accent-[#007BFF]"
                          />
                          <span>
                            {isAr
                              ? 'تسجيل الخروج تلقائياً من جميع الأجهزة الأخرى بعد التغيير'
                              : 'Sign out of all other devices after changing password'}
                          </span>
                        </label>

                        <div className="pt-1 flex justify-end">
                          <button
                            type="submit"
                            disabled={changingPassword}
                            className="rounded-xl bg-[#0D2447] px-6 py-2.5 text-xs font-black text-white shadow-sm transition hover:bg-[#16386B] disabled:opacity-60 cursor-pointer"
                          >
                            {changingPassword
                              ? isAr
                                ? 'جاري التحديث...'
                                : 'Updating...'
                              : isAr
                                ? 'تحديث كلمة المرور بأمان'
                                : 'Update Password'}
                          </button>
                        </div>
                      </form>
                    </section>
                  </div>

                  {/* Card 3: Active Devices / Sessions */}
                  <section className="rounded-[24px] border border-white bg-white p-6 shadow-[0_8px_24px_rgba(13,36,71,0.04)]">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <h2 className="text-base font-black text-[#0D2447]">
                          💻 {isAr ? 'الأجهزة المسجلة بالحساب' : 'Signed-in Devices'}
                        </h2>
                        <p className="mt-1 text-xs font-semibold text-[#64748B]">
                          {isAr
                            ? 'راقب الأجهزة المتصلة بحسابك حالياً ويمكنك إنهاء جلسة أي جهاز لا تتعرف عليه فوراً.'
                            : 'Review active devices and end any session you do not recognize.'}
                        </p>
                      </div>

                      {otherSessionsCount > 0 && (
                        <button
                          type="button"
                          disabled={revokingId === 'all'}
                          onClick={handleRevokeOtherSessions}
                          className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2 text-xs font-black text-rose-600 transition hover:bg-rose-100 disabled:opacity-60 cursor-pointer"
                        >
                          {revokingId === 'all'
                            ? '...'
                            : isAr
                              ? `تسجيل الخروج من باقي الأجهزة (${otherSessionsCount})`
                              : `Sign out other devices (${otherSessionsCount})`}
                        </button>
                      )}
                    </div>

                    {loadingSessions ? (
                      <div className="py-8 text-center text-xs font-bold text-slate-400">
                        {isAr ? 'جاري تحميل الأجهزة المسجلة...' : 'Loading active devices...'}
                      </div>
                    ) : sessions.length === 0 ? (
                      <div className="mt-4 rounded-2xl border border-dashed border-[#DCEBFA] bg-[#F8FBFF] p-6 text-center text-xs font-bold text-[#64748B]">
                        {isAr ? 'لا توجد جلسات نشطة مسجلة حالياً.' : 'No active sessions found.'}
                      </div>
                    ) : (
                      <div className="mt-4 divide-y divide-[#F1F5F9] rounded-2xl border border-[#EAF2FA] bg-[#F9FCFF]">
                        {sessions.map((s) => (
                          <div
                            key={s.id}
                            className="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5"
                          >
                            <div className="flex items-center gap-3">
                              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-white text-xl shadow-2xs ring-1 ring-[#E2EEF8]">
                                {s.icon || '💻'}
                              </span>
                              <div>
                                <div className="flex flex-wrap items-center gap-2">
                                  <p className="text-xs font-black text-[#0D2447]">{s.deviceName}</p>
                                  {s.isCurrent && (
                                    <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[10px] font-black text-emerald-700">
                                      {isAr ? 'الجهاز الحالي' : 'This Device'}
                                    </span>
                                  )}
                                </div>
                                <p className="mt-0.5 text-[11px] font-semibold text-[#64748B]">
                                  {isAr ? 'آخر نشاط:' : 'Last active:'}{' '}
                                  {s.lastSeenAt
                                    ? new Date(s.lastSeenAt).toLocaleString(isAr ? 'ar-EG' : 'en-US', {
                                        dateStyle: 'medium',
                                        timeStyle: 'short',
                                      })
                                    : 'الآن'}
                                </p>
                              </div>
                            </div>

                            {!s.isCurrent && (
                              <button
                                type="button"
                                disabled={revokingId === s.id}
                                onClick={() => handleRevokeSession(s.id)}
                                className="rounded-xl border border-rose-200 bg-white px-3.5 py-1.5 text-[11px] font-black text-rose-600 transition hover:bg-rose-50 disabled:opacity-50 cursor-pointer"
                              >
                                {revokingId === s.id ? '...' : isAr ? 'إنهاء الجلسة' : 'End Session'}
                              </button>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </section>
                </div>
              );
            })()}

            {/* =================================================
                TAB 6: NOTIFICATIONS (الإشعارات)
            ================================================= */}
            {activeTab === 'notifications' && (
              <section className="rounded-[24px] border border-white bg-white p-5 shadow-[0_8px_24px_rgba(13,36,71,0.04)] space-y-3">
                <h2 className="text-base font-black text-[#0D2447]">🔔 {isAr ? 'جميع الإشعارات' : 'All Notifications'}</h2>
                <div className="space-y-2.5">
                  {notifications.map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center justify-between gap-3 rounded-2xl border border-[#EAF2FA] bg-[#F9FCFF] px-4 py-3.5"
                    >
                      <div className="flex items-center gap-3">
                        <span className={`flex h-10 w-10 items-center justify-center rounded-xl text-base ${item.bg}`}>
                          {item.icon}
                        </span>
                        <p className="text-xs font-extrabold text-[#0D2447]">{item.title}</p>
                      </div>
                      <span className="text-[11px] font-bold text-[#8CA4C4]">{item.time}</span>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* =================================================
                TAB 7: SUPPORT (الدعم والمساعدة — مربوط بقاعدة البيانات)
            ================================================= */}
            {activeTab === 'support' && (
              <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
                <section className="rounded-[24px] border border-white bg-white p-6 shadow-[0_8px_24px_rgba(13,36,71,0.04)] lg:col-span-6">
                  <h2 className="text-base font-black text-[#0D2447]">
                    🎧 {isAr ? 'فتح تذكرة دعم جديدة' : 'Open Support Ticket'}
                  </h2>
                  <p className="mt-1 text-xs font-semibold text-[#64748B]">
                    {isAr ? 'هل لديك استفسار حول حجز أو رحلة؟ اكتب لنا وسيتابع معك فريق الدعم.' : 'Need help with a booking?'}
                  </p>

                  <form onSubmit={handleCreateSupportTicket} className="mt-5 space-y-4">
                    <input
                      type="text"
                      required
                      value={supportForm.subject}
                      onChange={(e) => setSupportForm((s) => ({ ...s, subject: e.target.value }))}
                      placeholder={isAr ? 'موضوع الاستفسار' : 'Subject'}
                      className="h-11 w-full rounded-xl border border-[#DCEBFA] bg-[#F8FBFF] px-4 text-sm font-bold text-[#0D2447] outline-none focus:border-[#0095FF] focus:bg-white"
                    />
                    <textarea
                      rows={4}
                      required
                      value={supportForm.message}
                      onChange={(e) => setSupportForm((s) => ({ ...s, message: e.target.value }))}
                      placeholder={isAr ? 'اكتب تفاصيل استفسارك هنا...' : 'Write your message...'}
                      className="w-full rounded-xl border border-[#DCEBFA] bg-[#F8FBFF] p-4 text-sm font-bold text-[#0D2447] outline-none focus:border-[#0095FF] focus:bg-white"
                    />
                    <button
                      type="submit"
                      disabled={submittingSupport}
                      className="rounded-xl bg-gradient-to-l from-[#00C4FF] to-[#007BFF] px-6 py-2.5 text-xs font-black text-white shadow-sm disabled:opacity-60 cursor-pointer"
                    >
                      {submittingSupport ? (isAr ? 'جاري الإرسال...' : 'Sending...') : isAr ? 'إرسال تذكرة الدعم' : 'Submit Ticket'}
                    </button>
                  </form>
                </section>

                <section className="rounded-[24px] border border-white bg-white p-6 shadow-[0_8px_24px_rgba(13,36,71,0.04)] lg:col-span-6">
                  <h2 className="text-base font-black text-[#0D2447]">
                    📋 {isAr ? `تذاكر الدعم السابقة (${supportTickets.length})` : `My Tickets (${supportTickets.length})`}
                  </h2>
                  {supportTickets.length === 0 ? (
                    <div className="mt-5 rounded-2xl border border-dashed border-[#DCEBFA] bg-[#F8FBFF] p-8 text-center text-xs font-bold text-[#64748B]">
                      {isAr ? 'لا توجد تذاكر دعم مفتوحة حالياً.' : 'No support tickets yet.'}
                    </div>
                  ) : (
                    <div className="mt-4 space-y-3">
                      {supportTickets.map((tk) => (
                        <div
                          key={tk.id}
                          className="rounded-2xl border border-[#EAF2FA] bg-[#F9FCFF] p-4 space-y-1.5"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-mono text-[11px] font-black text-[#0077CC]">{tk.ticket_number}</span>
                            <span
                              className={`rounded-full px-2.5 py-0.5 text-[10px] font-black ${
                                tk.status === 'resolved'
                                  ? 'bg-emerald-100 text-emerald-700'
                                  : 'bg-amber-100 text-amber-700'
                              }`}
                            >
                              {tk.status === 'resolved' ? (isAr ? 'تم الرد' : 'Resolved') : isAr ? 'مفتوحة' : 'Open'}
                            </span>
                          </div>
                          <h3 className="text-xs font-black text-[#0D2447]">{tk.subject}</h3>
                          <p className="text-[11px] font-semibold text-[#64748B]">{tk.message}</p>
                          {tk.admin_reply && (
                            <p className="mt-2 rounded-xl bg-emerald-50 px-3 py-2 text-[11px] font-bold text-emerald-800">
                              رد الدعم: {tk.admin_reply}
                            </p>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </section>
              </div>
            )}
          </main>
        </div>
      </div>

      {/* =====================================================
          MODALS (NEW TRIP PLAN, REVIEW, QR VOUCHER)
      ===================================================== */}
      <DashboardModal
        open={planModalOpen}
        onClose={() => !creatingPlan && setPlanModalOpen(false)}
        title={isAr ? 'إنشاء خطة رحلة جديدة' : 'Create New Trip Plan'}
        subtitle={isAr ? 'خطط رحلتك القادمة واحفظها في جدولك' : 'Plan and save your upcoming trip'}
      >
        <form onSubmit={handleCreatePlan} className="space-y-3.5">
          <label className="block space-y-1">
            <span className="text-xs font-bold text-slate-600">{isAr ? 'عنوان الرحلة' : 'Trip Title'}</span>
            <input
              type="text"
              required
              value={planForm.titleAr}
              onChange={(e) => setPlanForm((p) => ({ ...p, titleAr: e.target.value }))}
              placeholder={isAr ? 'مثال: رحلة استكشاف الأقصر وأسوان' : 'e.g. Luxor & Aswan Explorer'}
              className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-sm font-bold text-slate-900 outline-none focus:border-sky-400 focus:bg-white"
            />
          </label>
          <div className="grid grid-cols-2 gap-3">
            <label className="block space-y-1">
              <span className="text-xs font-bold text-slate-600">{isAr ? 'المدينة' : 'City'}</span>
              <select
                value={planForm.cityNameAr}
                onChange={(e) => setPlanForm((p) => ({ ...p, cityNameAr: e.target.value }))}
                className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm font-bold text-slate-900"
              >
                {CITIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </label>
            <label className="block space-y-1">
              <span className="text-xs font-bold text-slate-600">{isAr ? 'عدد الأيام' : 'Days'}</span>
              <input
                type="number"
                min={1}
                max={30}
                value={planForm.days}
                onChange={(e) => setPlanForm((p) => ({ ...p, days: Number(e.target.value) }))}
                className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm font-bold text-slate-900"
              />
            </label>
          </div>
          <label className="block space-y-1">
            <span className="text-xs font-bold text-slate-600">{isAr ? 'الميزانية التقديرية (ج.م)' : 'Budget (EGP)'}</span>
            <input
              type="number"
              min={500}
              step={500}
              value={planForm.totalEstimatedEgp}
              onChange={(e) => setPlanForm((p) => ({ ...p, totalEstimatedEgp: Number(e.target.value) }))}
              className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-sm font-bold text-slate-900"
            />
          </label>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setPlanModalOpen(false)}
              className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-extrabold text-slate-600"
            >
              {isAr ? 'إلغاء' : 'Cancel'}
            </button>
            <button
              type="submit"
              disabled={creatingPlan}
              className="rounded-xl bg-gradient-to-l from-[#00C4FF] to-[#007BFF] px-5 py-2 text-xs font-black text-white"
            >
              {creatingPlan ? '...' : isAr ? 'حفظ الخطة' : 'Save Plan'}
            </button>
          </div>
        </form>
      </DashboardModal>

      <DashboardModal
        open={Boolean(reviewBooking)}
        onClose={() => !submittingReview && setReviewBooking(null)}
        title={isAr ? 'تقييم تجربتك' : 'Rate Your Experience'}
        subtitle={reviewBooking?.hotelName || reviewBooking?.serviceTitle || ''}
      >
        <form onSubmit={handleSubmitReview} className="space-y-4">
          <div className="flex items-center justify-center gap-2">
            {[1, 2, 3, 4, 5].map((star) => (
              <button
                key={star}
                type="button"
                onClick={() => setReviewForm((r) => ({ ...r, rating: star }))}
                className={`text-2xl transition cursor-pointer ${
                  star <= reviewForm.rating ? 'scale-110 text-amber-400' : 'text-slate-300'
                }`}
              >
                ★
              </button>
            ))}
          </div>
          <textarea
            rows={3}
            required
            value={reviewForm.comment}
            onChange={(e) => setReviewForm((r) => ({ ...r, comment: e.target.value }))}
            placeholder={isAr ? 'شاركنا رأيك في جودة الخدمة...' : 'Share your feedback...'}
            className="w-full rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-sm font-bold text-slate-900 outline-none focus:border-sky-400 focus:bg-white"
          />
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setReviewBooking(null)}
              className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-extrabold text-slate-600"
            >
              {isAr ? 'إلغاء' : 'Cancel'}
            </button>
            <button
              type="submit"
              disabled={submittingReview}
              className="rounded-xl bg-gradient-to-l from-[#00C4FF] to-[#007BFF] px-5 py-2 text-xs font-black text-white"
            >
              {submittingReview ? '...' : isAr ? 'نشر التقييم' : 'Submit Review'}
            </button>
          </div>
        </form>
      </DashboardModal>

      <BookingVoucherModal
        open={Boolean(voucherBooking)}
        onClose={() => setVoucherBooking(null)}
        booking={voucherBooking}
      />
    </div>
  );
}
