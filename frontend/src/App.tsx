import { useEffect, type ReactNode } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { SiteConfigProvider } from './services/SiteConfig';
import { AuthProvider, useAuth, type Role } from './services/auth';
import { PickupProvider } from './components/PickupModal';
import PublicLayout from './components/PublicLayout';
import Home from './pages/Home';
import Services from './pages/Services';
import Coverage from './pages/Coverage';
import Pricing from './pages/Pricing';
import Business from './pages/Business';
import Tracking from './pages/Tracking';
import Contact from './pages/Contact';
import About from './pages/About';
import Auth from './pages/Auth';
import Portal from './pages/Portal';
import Ops from './pages/Ops';
import Courier from './pages/Courier';
import NotFound from './pages/NotFound';

const homeFor = (role: Role) => {
  if (role === 'client') return '/portal';
  if (role === 'agent') return '/estafeta';
  return '/operacoes';
};

const FullScreenLoader = () => (
  <div className="grid min-h-screen place-items-center bg-light-surface">
    <div className="flex flex-col items-center gap-3">
      <Loader2 className="h-7 w-7 animate-spin text-brand-orange" />
      <p className="text-body-sm text-light-on-surface-variant">A carregar…</p>
    </div>
  </div>
);

const Protected = ({ children, roles }: { children: ReactNode; roles?: Role[] }) => {
  const { user, loading } = useAuth();
  if (loading) return <FullScreenLoader />;
  if (!user) return <Navigate to="/entrar" replace />;
  if (roles && !roles.includes(user.role)) return <Navigate to={homeFor(user.role)} replace />;
  return <>{children}</>;
};

const ScrollToTop = () => {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
};

const App = () => (
  <BrowserRouter>
    <SiteConfigProvider>
      <AuthProvider>
        <PickupProvider>
          <ScrollToTop />
          <Routes>
            <Route element={<PublicLayout />}>
              <Route path="/" element={<Home />} />
              <Route path="/servicos" element={<Services />} />
              <Route path="/cobertura" element={<Coverage />} />
              <Route path="/tarifas" element={<Pricing />} />
              <Route path="/empresas" element={<Business />} />
              <Route path="/rastreio" element={<Tracking />} />
              <Route path="/contactos" element={<Contact />} />
              <Route path="/empresa" element={<About />} />
              <Route path="*" element={<NotFound />} />
            </Route>
            <Route path="/entrar" element={<Auth />} />
            <Route
              path="/portal"
              element={
                <Protected roles={['client']}>
                  <Portal />
                </Protected>
              }
            />
            <Route
              path="/operacoes"
              element={
                <Protected roles={['operator', 'admin']}>
                  <Ops />
                </Protected>
              }
            />
            <Route
              path="/estafeta"
              element={
                <Protected roles={['agent', 'operator', 'admin']}>
                  <Courier />
                </Protected>
              }
            />
          </Routes>
        </PickupProvider>
      </AuthProvider>
    </SiteConfigProvider>
  </BrowserRouter>
);

export default App;
