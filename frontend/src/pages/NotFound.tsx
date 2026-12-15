import { Link } from 'react-router-dom';
import { ArrowLeft, MapPin, PackageSearch } from 'lucide-react';

const NotFound = () => (
  <div className="container-page flex min-h-[60vh] flex-col items-center justify-center py-16 text-center">
    <span className="grid h-16 w-16 place-items-center rounded-2xl bg-brand-orange-tint text-light-secondary">
      <PackageSearch className="h-8 w-8" />
    </span>
    <p className="mt-4 font-mono text-mono-md text-light-on-surface-variant">Erro 404</p>
    <h1 className="mt-2 font-display text-display-md-mobile font-bold text-brand-navy lg:text-display-md">
      Esta encomenda perdeu-se no caminho.
    </h1>
    <p className="mt-2 max-w-md text-body-md text-light-on-surface-variant">
      A página que procura não existe ou foi movida. Volte ao início e continue a acompanhar os seus
      envios.
    </p>
    <div className="mt-6 flex flex-col gap-2 sm:flex-row">
      <Link to="/" className="btn-primary">
        <ArrowLeft className="h-4 w-4" />
        Voltar ao início
      </Link>
      <Link to="/rastreio" className="btn-outline">
        <MapPin className="h-4 w-4" />
        Rastrear encomenda
      </Link>
    </div>
  </div>
);

export default NotFound;
