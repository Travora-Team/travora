import { Suspense, lazy } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { PublicLayout } from '../layouts/PublicLayout';
import { AuthProvider } from '../shared/context/AuthContext';
import { LanguageProvider } from '../shared/context/LanguageContext';
import { AdminRouteGuard, ProviderRouteGuard, TravelerRouteGuard } from './RoleRouteGuard';
import HomePage from '../pages/Home';
import AuthScreen from '../pages/Login/screen/LoginScreen';
import NotFoundPage from '../pages/NotFound';

// التحميل الكسول (Code Splitting) للوحات التحكم الثقيلة لمنع استهلاك الذاكرة والبيانات عند فتح صفحات المصادقة أو الرئيسية
const PartnerRegisterPage = lazy(() => import('../pages/PartnerRegister'));
const PartnerStatusPage = lazy(() => import('../pages/PartnerPending'));
const AdminDashboardPage = lazy(() => import('../pages/Admin'));
const ReelsPage = lazy(() => import('../pages/Reels'));
const HotelsPage = lazy(() => import('../pages/Hotels'));
const DestinationsPage = lazy(() => import('../pages/Destinations'));
const MyTripsPage = lazy(() => import('../pages/MyTrips'));
const TravelerServicesPage = lazy(() => import('../pages/TravelerServices/TravelerServicesScreen'));
const HotelDashboardScreen = lazy(() =>
  import('../providers/hotels').then((m) => ({ default: m.HotelDashboardScreen }))
);
const RestaurantDashboardScreen = lazy(() =>
  import('../providers/restaurants').then((m) => ({ default: m.RestaurantDashboardScreen }))
);
const GuideDashboardScreen = lazy(() =>
  import('../providers/guides').then((m) => ({ default: m.GuideDashboardScreen }))
);
const TransportDashboardScreen = lazy(() =>
  import('../providers/transport').then((m) => ({ default: m.TransportDashboardScreen }))
);

function RouteLoadingFallback() {
  return (
    <div
      dir="rtl"
      className="flex min-h-[60vh] items-center justify-center font-['Cairo'] text-sm font-bold text-[#0D2447]"
    >
      جارٍ تحميل الواجهة...
    </div>
  );
}

export function AppRouter() {
  return (
    <BrowserRouter>
      <LanguageProvider>
        <AuthProvider>
          <Suspense fallback={<RouteLoadingFallback />}>
          <Routes>
            <Route
              path="/admin/*"
              element={
                <AdminRouteGuard>
                  <AdminDashboardPage />
                </AdminRouteGuard>
              }
            />
            <Route element={<PublicLayout />}>
              <Route index element={<HomePage />} />
              <Route path="reels" element={<ReelsPage />} />
              <Route path="hotels" element={<HotelsPage />} />
              <Route path="restaurants" element={<TravelerServicesPage serviceType="restaurants" />} />
              <Route path="guides" element={<TravelerServicesPage serviceType="guides" />} />
              <Route path="transport" element={<TravelerServicesPage serviceType="transport" />} />
              <Route path="destinations" element={<DestinationsPage />} />
              <Route
                path="my-trips"
                element={
                  <TravelerRouteGuard>
                    <MyTripsPage />
                  </TravelerRouteGuard>
                }
              />

              {/* مسارات المصادقة الثلاثة تشترك في نفس المكون (AuthScreen) ليُحمّل مرة واحدة فقط في الذاكرة */}
              <Route path="login" element={<AuthScreen />} />
              <Route path="register" element={<AuthScreen />} />
              <Route path="verify-otp" element={<AuthScreen />} />

              <Route path="partner-register" element={<PartnerRegisterPage />} />
              <Route path="partner-status" element={<PartnerStatusPage />} />

              {/* لوحات تحكم الشركاء المحمّلة عند الطلب فقط */}
              <Route
                path="provider/hotel"
                element={
                  <ProviderRouteGuard expectedType="hotel">
                    <HotelDashboardScreen />
                  </ProviderRouteGuard>
                }
              />
              <Route
                path="provider/restaurant"
                element={
                  <ProviderRouteGuard expectedType="restaurant">
                    <RestaurantDashboardScreen />
                  </ProviderRouteGuard>
                }
              />
              <Route
                path="provider/guide"
                element={
                  <ProviderRouteGuard expectedType="guide">
                    <GuideDashboardScreen />
                  </ProviderRouteGuard>
                }
              />
              <Route
                path="provider/transport"
                element={
                  <ProviderRouteGuard expectedType="transport">
                    <TransportDashboardScreen />
                  </ProviderRouteGuard>
                }
              />
              <Route path="provider" element={<Navigate to="/provider/hotel" replace />} />

              <Route path="*" element={<NotFoundPage />} />
            </Route>
          </Routes>
        </Suspense>
        </AuthProvider>
      </LanguageProvider>
    </BrowserRouter>
  );
}