import { Link } from 'react-router-dom';
import { ArrowRight, Phone } from 'lucide-react';
import { usePickup } from './PickupModal';

interface CtaBandProps {
  title?: string;
  description?: string;
  primaryLabel?: string;
}

const CtaBand = ({
  title = 'Pronto para enviar a sua encomenda?',
  description = 'Solicite a recolha em menos de um minuto ou fale com a nossa equipa para preparar o envio.',
  primaryLabel = 'Solicitar recolha',
}: CtaBandProps) => {
  const { openPickup } = usePickup();

  return (
    <section className="border-t border-light-outline-variant bg-brand-navy">
      <div className="container-page flex flex-col justify-between gap-6 py-9 md:flex-row md:items-center">
        <div className="max-w-2xl">
          <h2 className="font-display text-headline-lg font-bold text-white">{title}</h2>
          <p className="mt-2 text-body-md text-light-inverse-primary">{description}</p>
        </div>
        <div className="flex flex-col gap-2 sm:flex-row">
          <button type="button" onClick={() => openPickup()} className="btn-orange">
            {primaryLabel}
            <ArrowRight className="h-4 w-4" />
          </button>
          <Link
            to="/contactos"
            className="btn inline-flex border border-white/25 text-white hover:bg-white/10"
          >
            <Phone className="h-4 w-4" />
            Falar connosco
          </Link>
        </div>
      </div>
    </section>
  );
};

export default CtaBand;
