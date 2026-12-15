import { useSearchParams } from 'react-router-dom';
import { Phone, ShieldCheck } from 'lucide-react';
import PageHero from '../components/PageHero';
import TrackingPanel from '../components/TrackingPanel';
import CtaBand from '../components/CtaBand';
import { useSiteConfig, whatsappFor } from '../services/SiteConfig';
import { STATUS_FLOW } from '../data/site';

const Tracking = () => {
  const [params] = useSearchParams();
  const { settings } = useSiteConfig();
  const initialCode = params.get('codigo') ?? params.get('track') ?? undefined;

  return (
    <div>
      <PageHero
        eyebrow="Rastreio"
        title="Acompanhe a sua encomenda"
        description="Introduza o código individual para consultar o estado actual, a linha temporal, o estafeta responsável e a prova de entrega."
        breadcrumb={[{ label: 'Rastreio' }]}
      />

      <section className="bg-light-surface py-12 lg:py-16">
        <div className="container-page grid gap-6 lg:grid-cols-[1.15fr_0.85fr]">
          <TrackingPanel initialCode={initialCode} />

          <div className="space-y-4">
            <div className="rounded-lg border border-light-outline-variant bg-white p-5">
              <h2 className="font-headline text-title-lg text-brand-navy">Estados da encomenda</h2>
              <p className="mt-1 text-body-sm text-light-on-surface-variant">
                Oito etapas registadas, do pedido à entrega.
              </p>
              <ol className="mt-4 space-y-2">
                {STATUS_FLOW.map((status, index) => (
                  <li key={status} className="flex items-center gap-2.5 text-body-sm">
                    <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full border border-light-outline-variant text-[11px] font-semibold text-light-secondary">
                      {index + 1}
                    </span>
                    <span className="text-brand-navy">{status}</span>
                  </li>
                ))}
              </ol>
            </div>

            <div className="rounded-lg border border-light-outline-variant bg-white p-5">
              <p className="flex items-center gap-2 font-label text-label-md font-semibold text-brand-navy">
                <ShieldCheck className="h-4 w-4 text-success" />
                O que precisa de saber
              </p>
              <ul className="mt-2 space-y-2 text-body-sm text-light-on-surface-variant">
                <li>O código é emitido na conferência e enviado ao remetente.</li>
                <li>O destinatário pode ser identificado pelo nome e telefone.</li>
                <li>A prova de entrega inclui hora, recebedor e assinatura ou código.</li>
                <li>Não partilhe o código com terceiros antes da entrega.</li>
              </ul>
            </div>

            <div className="rounded-lg bg-brand-navy p-5 text-white">
              <p className="font-label text-label-md font-semibold text-brand-orange">Precisa de ajuda?</p>
              <p className="mt-1 text-body-sm text-light-inverse-primary">
                Fale com a equipa pelo WhatsApp {settings.phone}, de {settings.hours}.
              </p>
              <a
                href={whatsappFor(settings, 'Olá! Preciso de ajuda com o rastreio de uma encomenda.')}
                target="_blank"
                rel="noreferrer"
                className="btn-orange mt-3 w-full"
              >
                <Phone className="h-4 w-4" />
                Falar no WhatsApp
              </a>
            </div>
          </div>
        </div>
      </section>

      <CtaBand
        title="Ainda não tem código de rastreio?"
        description="Solicite uma recolha e receba o código individual assim que a encomenda for conferida."
        primaryLabel="Solicitar recolha"
      />
    </div>
  );
};

export default Tracking;
