import { Link } from 'react-router-dom';
import {
  ArrowLeftRight,
  ArrowRight,
  Bike,
  Building2,
  Check,
  FileText,
  Package,
  Plane,
  ShoppingCart,
  Truck,
  type LucideIcon,
} from 'lucide-react';
import PageHero from '../components/PageHero';
import CtaBand from '../components/CtaBand';
import { usePickup } from '../components/PickupModal';
import { useSiteConfig } from '../services/SiteConfig';
import { serviceCardFromItem, staticServiceCards } from '../data/site';

const ICONS: Record<string, LucideIcon> = {
  bike: Bike,
  swap: ArrowLeftRight,
  file: FileText,
  building: Building2,
  cart: ShoppingCart,
  plane: Plane,
  package: Package,
  truck: Truck,
};

const STEPS = [
  { title: 'Pedido', text: 'Indique origem, destino, serviço e forma de pagamento.' },
  { title: 'Conferência', text: 'Pesamos, selamos e emitimos o código individual.' },
  { title: 'Transporte', text: 'Ronda urbana ou expedição interprovincial programada.' },
  { title: 'Entrega', text: 'Prova de entrega com hora, recebedor e assinatura.' },
];

const PROFILES = [
  {
    title: 'Particulares',
    text: 'Envie documentos, compras ou presentes entre o Huambo e Luanda com recolha em casa.',
    items: ['Recolha ao domicílio', 'Rastreio individual', 'Pagamento por Multicaixa ou numerário'],
    to: '/tarifas',
    cta: 'Ver tarifas',
  },
  {
    title: 'Empresas',
    text: 'Distribuição dedicada, recolhas programadas e facturação mensal em conta empresarial.',
    items: ['Contrato mensal', 'Recolhas agendadas', 'Relatório de entregas'],
    to: '/empresas',
    cta: 'Soluções empresariais',
  },
  {
    title: 'Lojas online',
    text: 'DropLink com pagamento na entrega, carteira digital e prestação de contas diária.',
    items: ['Cobrança COD', 'Transferência diária', 'Integração por WhatsApp'],
    to: '/empresas',
    cta: 'Conhecer o DropLink',
  },
];

const Services = () => {
  const { openPickup } = usePickup();
  const { items, ready } = useSiteConfig();
  const serviceCards = ready
    ? items.filter((item) => item.category === 'servico').map(serviceCardFromItem)
    : staticServiceCards();
  const generalItems = ready ? items.filter((item) => item.category === 'geral') : [];

  return (
    <div>
      <PageHero
        eyebrow="Serviços"
        title="Soluções de entrega para cada necessidade"
        description="Escolha o serviço adequado ao seu envio. Tratamos da recolha, conferência, transporte e entrega, com rastreio e prova de entrega em todos os casos."
        breadcrumb={[{ label: 'Serviços' }]}
      />

      <section className="bg-light-surface py-12 lg:py-16">
        <div className="container-page">
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {serviceCards.map((service) => {
              const Icon = ICONS[service.icon] ?? Package;
              return (
                <article
                  key={service.serviceKey}
                  className="flex flex-col rounded-lg border border-light-outline-variant bg-white p-5"
                >
                  {service.image && (
                    <img
                      src={service.image}
                      alt={service.title}
                      className="mb-4 h-40 w-full rounded object-cover"
                      loading="lazy"
                    />
                  )}
                  <div className="flex items-start justify-between gap-3">
                    <span className="grid h-11 w-11 place-items-center rounded bg-brand-navy text-brand-orange">
                      <Icon className="h-5 w-5" />
                    </span>
                    <span className="rounded border border-light-outline-variant bg-light-surface-container px-2.5 py-1 text-[11px] font-semibold text-brand-navy">
                      {service.price}
                    </span>
                  </div>
                  <h2 className="mt-4 font-headline text-title-lg text-brand-navy">{service.title}</h2>
                  <p className="text-label-md text-light-secondary">{service.subtitle}</p>
                  <p className="mt-2 flex-1 text-body-sm text-light-on-surface-variant">
                    {service.description}
                  </p>
                  <button
                    type="button"
                    onClick={() =>
                      openPickup({
                        serviceKey: service.serviceKey,
                        route: service.route || undefined,
                      })
                    }
                    className="mt-4 inline-flex items-center gap-1.5 self-start font-label text-label-md font-semibold text-light-secondary hover:text-brand-orange-hover"
                  >
                    {service.cta}
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </article>
              );
            })}
          </div>

          <div className="mt-8 flex flex-col items-start justify-between gap-3 rounded-lg border border-light-outline-variant bg-light-surface-container-lowest p-5 sm:flex-row sm:items-center">
            <p className="text-body-sm text-light-on-surface-variant">
              Precisa de comparar custos antes de decidir? O simulador calcula a tarifa em segundos.
            </p>
            <Link to="/tarifas" className="btn-outline shrink-0">
              Abrir simulador
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>

      {generalItems.length > 0 && (
        <section className="border-t border-light-outline-variant bg-light-surface-container-lowest py-12 lg:py-16">
          <div className="container-page">
            <div className="max-w-2xl">
              <p className="flex items-center gap-2 text-label-sm font-semibold uppercase tracking-[0.16em] text-light-secondary">
                <span className="h-px w-6 bg-light-secondary" aria-hidden="true" />
                Outros itens
              </p>
              <h2 className="section-title mt-3">Novidades e informações</h2>
            </div>
            <div className="mt-8 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {generalItems.map((item) => (
                <article
                  key={item.id}
                  className="flex flex-col overflow-hidden rounded-lg border border-light-outline-variant bg-white"
                >
                  {item.image && (
                    <img
                      src={item.image}
                      alt={item.title}
                      className="h-44 w-full object-cover"
                      loading="lazy"
                    />
                  )}
                  <div className="flex flex-1 flex-col p-5">
                    <div className="flex items-start justify-between gap-3">
                      <h3 className="font-headline text-title-lg text-brand-navy">{item.title}</h3>
                      {item.price && (
                        <span className="shrink-0 rounded border border-light-outline-variant bg-light-surface-container px-2.5 py-1 text-[11px] font-semibold text-brand-navy">
                          {item.price}
                        </span>
                      )}
                    </div>
                    {item.subtitle && (
                      <p className="mt-1 text-label-md text-light-secondary">{item.subtitle}</p>
                    )}
                    {item.description && (
                      <p className="mt-2 flex-1 text-body-sm text-light-on-surface-variant">
                        {item.description}
                      </p>
                    )}
                    {item.link && (item.link.startsWith('/') || item.link.startsWith('http')) && (
                      item.link.startsWith('http') ? (
                        <a
                          href={item.link}
                          target="_blank"
                          rel="noreferrer"
                          className="mt-4 inline-flex items-center gap-1.5 self-start font-label text-label-md font-semibold text-light-secondary hover:text-brand-orange-hover"
                        >
                          {item.cta || 'Saber mais'}
                          <ArrowRight className="h-4 w-4" />
                        </a>
                      ) : (
                        <Link
                          to={item.link}
                          className="mt-4 inline-flex items-center gap-1.5 self-start font-label text-label-md font-semibold text-light-secondary hover:text-brand-orange-hover"
                        >
                          {item.cta || 'Saber mais'}
                          <ArrowRight className="h-4 w-4" />
                        </Link>
                      )
                    )}
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>
      )}

      <section className="border-y border-light-outline-variant bg-light-surface-container-lowest py-12 lg:py-16">
        <div className="container-page">
          <div className="max-w-2xl">
            <p className="flex items-center gap-2 text-label-sm font-semibold uppercase tracking-[0.16em] text-light-secondary">
              <span className="h-px w-6 bg-light-secondary" aria-hidden="true" />
              Processo
            </p>
            <h2 className="section-title mt-3">Do pedido à entrega, sem surpresas</h2>
            <p className="mt-3 text-body-lg text-light-on-surface-variant">
              Um processo simples e auditável, pensado para proteger o remetente, o destinatário e a
              mercadoria.
            </p>
          </div>

          <ol className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {STEPS.map((step, index) => (
              <li key={step.title} className="rounded-lg border border-light-outline-variant bg-white p-5">
                <span className="grid h-8 w-8 place-items-center rounded-full border border-brand-navy text-label-md font-bold text-brand-navy">
                  {index + 1}
                </span>
                <h3 className="mt-3 font-headline text-title-md text-brand-navy">{step.title}</h3>
                <p className="mt-1 text-body-sm text-light-on-surface-variant">{step.text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="bg-light-surface py-12 lg:py-16">
        <div className="container-page">
          <div className="max-w-2xl">
            <p className="flex items-center gap-2 text-label-sm font-semibold uppercase tracking-[0.16em] text-light-secondary">
              <span className="h-px w-6 bg-light-secondary" aria-hidden="true" />
              Para quem
            </p>
            <h2 className="section-title mt-3">Soluções por perfil de cliente</h2>
          </div>

          <div className="mt-8 grid gap-4 md:grid-cols-3">
            {PROFILES.map((profile) => (
              <article
                key={profile.title}
                className="flex flex-col rounded-lg border border-light-outline-variant bg-white p-5"
              >
                <h3 className="font-headline text-title-lg text-brand-navy">{profile.title}</h3>
                <p className="mt-2 text-body-sm text-light-on-surface-variant">{profile.text}</p>
                <ul className="mt-4 flex-1 space-y-2 text-body-sm text-light-on-surface-variant">
                  {profile.items.map((item) => (
                    <li key={item} className="flex items-start gap-2">
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-success" />
                      {item}
                    </li>
                  ))}
                </ul>
                <Link to={profile.to} className="link-soft mt-4 inline-flex items-center gap-1.5">
                  {profile.cta}
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </article>
            ))}
          </div>
        </div>
      </section>

      <CtaBand />
    </div>
  );
};

export default Services;
