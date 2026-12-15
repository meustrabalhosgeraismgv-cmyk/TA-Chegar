import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { ArrowRight, Clock, LayoutDashboard, MapPin, Menu, Phone, Search, X } from 'lucide-react';
import BrandLogo from './BrandLogo';
import { useAuth } from '../services/auth';
import { usePickup } from './PickupModal';
import { useSiteConfig, whatsappFor } from '../services/SiteConfig';

const LINKS = [
  { label: 'Serviços', to: '/servicos' },
  { label: 'Cobertura', to: '/cobertura' },
  { label: 'Tarifas', to: '/tarifas' },
  { label: 'Empresas', to: '/empresas' },
  { label: 'Rastreio', to: '/rastreio' },
  { label: 'Contactos', to: '/contactos' },
];

const roleHome = (role: string) => (role === 'client' ? '/portal' : '/operacoes');

const Navbar = () => {
  const { user, logout } = useAuth();
  const { openPickup } = usePickup();
  const { settings } = useSiteConfig();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);

  const handleLogout = () => {
    logout();
    setMenuOpen(false);
    navigate('/');
  };

  return (
    <header className="sticky top-0 z-40 border-b border-light-outline-variant bg-light-surface-container-lowest">
      <div className="hidden border-b border-light-outline-variant bg-light-surface-container-low md:block">
        <div className="container-page flex h-9 items-center justify-between gap-4 text-[11px] text-light-on-surface-variant">
          <div className="flex items-center gap-5">
            <span className="flex items-center gap-1.5">
              <MapPin className="h-3.5 w-3.5 text-light-secondary" />
              {settings.base}
            </span>
            <span className="flex items-center gap-1.5">
              <Clock className="h-3.5 w-3.5 text-light-secondary" />
              {settings.hours}
            </span>
          </div>
          <div className="flex items-center gap-5">
            <Link to="/empresa" className="hover:text-brand-navy">
              A empresa
            </Link>
            <a
              href={whatsappFor(settings)}
              target="_blank"
              rel="noreferrer"
              className="flex items-center gap-1.5 hover:text-brand-navy"
            >
              <Phone className="h-3.5 w-3.5 text-light-secondary" />
              {settings.phone}
            </a>
            <Link to="/rastreio" className="flex items-center gap-1.5 font-semibold hover:text-brand-navy">
              <Search className="h-3.5 w-3.5 text-light-secondary" />
              Rastrear encomenda
            </Link>
          </div>
        </div>
      </div>

      <div className="container-page flex h-16 items-center justify-between gap-4">
        <BrandLogo />

        <nav className="hidden h-16 items-center gap-6 lg:flex" aria-label="Navegação principal">
          {LINKS.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              className={({ isActive }) =>
                `relative flex h-16 items-center font-label text-label-md transition-colors ${
                  isActive
                    ? 'font-semibold text-brand-navy after:absolute after:inset-x-0 after:bottom-0 after:h-0.5 after:bg-brand-orange'
                    : 'text-light-on-surface-variant hover:text-brand-navy'
                }`
              }
            >
              {link.label}
            </NavLink>
          ))}
        </nav>

        <div className="hidden items-center gap-2 lg:flex">
          {user ? (
            <>
              <Link
                to={roleHome(user.role)}
                className="inline-flex items-center gap-1.5 rounded bg-brand-navy px-3.5 py-2 font-label text-label-md font-semibold text-white hover:bg-light-primary"
              >
                <LayoutDashboard className="h-4 w-4" />
                {user.role === 'client' ? 'Meu Portal' : 'Operações'}
              </Link>
              <button type="button" onClick={handleLogout} className="btn-ghost">
                Sair
              </button>
            </>
          ) : (
            <Link to="/entrar" className="btn-ghost">
              Entrar
            </Link>
          )}
          <button type="button" onClick={() => openPickup()} className="btn-accent">
            Solicitar recolha
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>

        <button
          type="button"
          onClick={() => setMenuOpen((value) => !value)}
          aria-label={menuOpen ? 'Fechar menu' : 'Abrir menu'}
          aria-expanded={menuOpen}
          className="grid h-10 w-10 place-items-center rounded border border-light-outline-variant text-brand-navy lg:hidden"
        >
          {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {menuOpen && (
        <div className="border-t border-light-outline-variant bg-light-surface-container-lowest px-4 pb-4 pt-2 lg:hidden">
          <nav className="flex flex-col" aria-label="Navegação móvel">
            {LINKS.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                onClick={() => setMenuOpen(false)}
                className={({ isActive }) =>
                  `border-b border-light-outline-variant py-3 font-label text-label-md ${
                    isActive ? 'font-semibold text-light-secondary' : 'text-brand-navy'
                  }`
                }
              >
                {link.label}
              </NavLink>
            ))}
            <Link
              to="/empresa"
              onClick={() => setMenuOpen(false)}
              className="border-b border-light-outline-variant py-3 font-label text-label-md text-brand-navy"
            >
              A empresa
            </Link>
          </nav>

          <div className="mt-3 flex flex-col gap-2">
            {user ? (
              <>
                <Link
                  to={roleHome(user.role)}
                  onClick={() => setMenuOpen(false)}
                  className="btn-primary"
                >
                  <LayoutDashboard className="h-4 w-4" />
                  {user.role === 'client' ? 'Meu Portal' : 'Operações'}
                </Link>
                <button type="button" onClick={handleLogout} className="btn-outline">
                  Terminar sessão
                </button>
              </>
            ) : (
              <Link to="/entrar" onClick={() => setMenuOpen(false)} className="btn-outline">
                Entrar / Criar conta
              </Link>
            )}
            <button
              type="button"
              onClick={() => {
                setMenuOpen(false);
                openPickup();
              }}
              className="btn-accent"
            >
              Solicitar recolha
              <ArrowRight className="h-4 w-4" />
            </button>
            <a href={whatsappFor(settings)} target="_blank" rel="noreferrer" className="btn-ghost justify-center">
              <Phone className="h-4 w-4" />
              {settings.phone}
            </a>
          </div>
        </div>
      )}
    </header>
  );
};

export default Navbar;
