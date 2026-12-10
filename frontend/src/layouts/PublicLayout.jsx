import { Outlet, useLocation } from 'react-router-dom';
import { Navbar } from '../shared/components/Navbar';
import Footer from '../shared/components/Footer';

const NO_NAVBAR_PATHS = ['/login', '/register', '/verify-otp', '/partner-register', '/partner-status', '/provider', '/reels', '/my-trips'];
const NO_FOOTER_PATHS = ['/login', '/register', '/partner-register', '/partner-status', '/verify-otp', '/provider', '/reels', '/my-trips'];

export function PublicLayout() {
  const location = useLocation();
  const hideNavbar = NO_NAVBAR_PATHS.some((p) => location.pathname.startsWith(p));
  const hideFooter = NO_FOOTER_PATHS.some((p) => location.pathname.startsWith(p));

  return (
    <div dir="rtl" className="flex min-h-screen flex-col bg-background-app text-content-primary">
      {!hideNavbar && <Navbar />}
      <main className="flex-1">
        <Outlet />
      </main>
      {!hideFooter && <Footer />}
    </div>
  );
}
