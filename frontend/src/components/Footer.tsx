import { Link } from 'react-router-dom';
import { Clock, Mail, MapPin, Phone } from 'lucide-react';
import BrandLogo from './BrandLogo';
import { useSiteConfig, whatsappFor } from '../services/SiteConfig';
import { usePickup } from './PickupModal';

const Footer = () => {
  const { settings } = useSiteConfig();
  const { openPickup } = usePickup();

  return (
    <footer className="bg-brand-navy text-white">
      <div className="container-page grid gap-10 py-12 md:grid-cols-2 lg:grid-cols-4">
        <div className="space-y-4">
          <BrandLogo variant="dark" subtitle="Da primeira recolha até à prova de entrega." />
          <p className="max-w-xs text-body-sm text-light-inverse-primary">
            Logística e distribuição no Huambo e no corredor Huambo ↔ Luanda. Simples, transparente e
            feito para o seu negócio crescer.
          </p>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => openPickup()} className="btn-orange text-label-md">
              Pedir recolha
            </button>
          </div>
        </div>

        <div>
          <h3 className="font-label text-label-md uppercase tracking-wide text-brand-orange">Serviços</h3>
          <ul className="mt-4 space-y-2 text-body-sm text-light-inverse-primary">
            <li><Link to="/servicos" className="hover:text-white">Tá Chegar Kwik - Huambo</Link></li>
            <li><Link to="/servicos" className="hover:text-white">Tá Chegar Kwik Luanda</Link></li>
            <li><Link to="/servicos" className="hover:text-white">Corredor Huambo ↔ Luanda</Link></li>
            <li><Link to="/servicos" className="hover:text-white">Documento Express</Link></li>
            <li><Link to="/empresas" className="hover:text-white">Logística Empresarial</Link></li>
            <li><Link to="/empresas" className="hover:text-white">DropLink & E-commerce</Link></li>
          </ul>
        </div>

        <div>
          <h3 className="font-label text-label-md uppercase tracking-wide text-brand-orange">Empresa</h3>
          <ul className="mt-4 space-y-2 text-body-sm text-light-inverse-primary">
            <li><Link to="/empresa" className="hover:text-white">A empresa</Link></li>
            <li><Link to="/servicos" className="hover:text-white">Como funciona</Link></li>
            <li><Link to="/cobertura" className="hover:text-white">Cobertura e prazos</Link></li>
            <li><Link to="/tarifas" className="hover:text-white">Tarifas</Link></li>
            <li><Link to="/rastreio" className="hover:text-white">Rastrear encomenda</Link></li>
            <li><Link to="/entrar" className="hover:text-white">Portal do cliente</Link></li>
            <li><Link to="/contactos" className="hover:text-white">Contactos</Link></li>
          </ul>
        </div>

        <div>
          <h3 className="font-label text-label-md uppercase tracking-wide text-brand-orange">Contactos</h3>
          <ul className="mt-4 space-y-3 text-body-sm text-light-inverse-primary">
            <li className="flex items-start gap-2">
              <Phone className="mt-0.5 h-4 w-4 shrink-0 text-brand-orange" />
              <a href={whatsappFor(settings)} target="_blank" rel="noreferrer" className="hover:text-white">
                {settings.phone}
              </a>
            </li>
            <li className="flex items-start gap-2">
              <Mail className="mt-0.5 h-4 w-4 shrink-0 text-brand-orange" />
              <a href={`mailto:${settings.email}`} className="break-all hover:text-white">
                {settings.email}
              </a>
            </li>
            <li className="flex items-start gap-2">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-brand-orange" />
              <span>{settings.base}</span>
            </li>
            <li className="flex items-start gap-2">
              <Clock className="mt-0.5 h-4 w-4 shrink-0 text-brand-orange" />
              <span>{settings.hours}</span>
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-white/10">
        <div className="container-page flex flex-col items-start justify-between gap-2 py-4 text-[11px] text-light-inverse-primary sm:flex-row sm:items-center">
          <p>
            © {new Date().getFullYear()} {settings.brandName} · {settings.legalName}. Todos os direitos
            reservados.
          </p>
          <p>{settings.website} · Huambo, Angola</p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
