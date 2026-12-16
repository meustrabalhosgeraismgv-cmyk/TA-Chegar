import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowLeftRight,
  ArrowRight,
  Bike,
  Building2,
  Check,
  Clock,
  FileText,
  Handshake,
  MapPin,
  Package,
  Phone,
  Plane,
  Search,
  ShieldCheck,
  ShoppingCart,
  Star,
  Timer,
  Truck,
  Zap,
  type LucideIcon,
} from 'lucide-react';
import { usePickup } from '../components/PickupModal';
import CtaBand from '../components/CtaBand';
import { useSiteConfig, whatsappFor } from '../services/SiteConfig';
import {
  DAILY_SCHEDULE,
  PILLARS,
  TESTIMONIALS,
  serviceCardFromItem,
  staticServiceCards,
  staticZones,
  zoneCardFromItem,
} from '../data/site';

const ICONS: Record<string, LucideIcon> = {
  bolt: Zap,
  check: Check,
  handshake: Handshake,
  shield: ShieldCheck,
  bike: Bike,
  swap: ArrowLeftRight,
  file: FileText,
  building: Building2,
  cart: ShoppingCart,
  plane: Plane,
  package: Package,
};

const HERO_STATS = [
  { value: '> 95%', label: 'Entregas dentro do prazo' },
  { value: '2', label: 'Rondas urbanas por dia' },
  { value: '3x', label: 'Expedições semanais a Luanda' },
  { value: '0 Kz', label: 'Adesão ao DropLink' },
];

const STEPS = [
  { title: 'Pedir recolha', text: 'Indique origem, destino, serviço e forma de pagamento.' },
  { title: 'Conferência e etiqueta', text: 'Pesamos, selamos e geramos o código individual.' },
  { title: 'Transporte', text: 'Ronda urbana no Huambo ou expedição para Luanda.' },
  { title: 'Prova de entrega', text: 'Registamos hora, recebedor e assinatura ou código.' },
];

const SectionLabel = ({ children }: { children: string }) => (
  <p className="flex items-center gap-2 text-label-sm font-semibold uppercase tracking-[0.16em] text-light-secondary">
    <span className="h-px w-6 bg-light-secondary" aria-hidden="true" />
    {children}
  </p>
);

const Home = () => {
  const { settings, items, ready } = useSiteConfig();
  const { openPickup } = usePickup();
  const navigate = useNavigate();
  const [trackCode, setTrackCode] = useState('');

  const serviceCards = ready
    ? items.filter((item) => item.category === 'servico').map(serviceCardFromItem)
    : staticServiceCards();
  const zones = ready
    ? items.filter((item) => item.category === 'zona').map(zoneCardFromItem)
    : staticZones();
  const previewServices = serviceCards.slice(0, 3);

  return (
    <div>
      {/* HERO */}
      <section className="border-b border-light-outline-variant bg-light-surface">
        <div className="container-page grid items-center gap-10 py-10 lg:grid-cols-[1.02fr_0.98fr] lg:py-16">
          <div>
            <SectionLabel>Logística no Huambo · Corredor Huambo–Luanda</SectionLabel>
            <h1 className="mt-4 font-display text-display-lg-mobile font-extrabold text-brand-navy lg:text-display-lg">
              Entregas porta-a-porta com rastreio e prova de entrega.
            </h1>
            <p className="mt-5 max-w-xl text-body-lg text-light-on-surface-variant">
              Recolhemos, transportamos e entregamos encomendas, documentos e compras online no
              Huambo e entre o Huambo e Luanda. Uma operação única, com conferência, manifesto e
              acompanhamento em cada etapa.
            </p>

            <div className="mt-7 flex flex-col gap-3 sm:flex-row">
              <button type="button" onClick={() => openPickup()} className="btn-accent">
                Solicitar recolha
                <ArrowRight className="h-4 w-4" />
              </button>
              <Link to="/rastreio" className="btn-outline">
                <Search className="h-4 w-4" />
                Rastrear encomenda
              </Link>
            </div>

            <ul className="mt-6 grid gap-2 text-body-sm text-light-on-surface-variant sm:grid-cols-2">
              {[
                'Recolha na porta, sem deslocações',
                'Pagamento na entrega para lojas online',
                'Código individual por encomenda',
                'Atendimento directo por WhatsApp',
              ].map((item) => (
                <li key={item} className="flex items-start gap-2">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-success" />
                  {item}
                </li>
              ))}
            </ul>
          </div>

          <figure className="overflow-hidden rounded-lg border border-light-outline-variant bg-white">
            <img
              src="/brand/hero-reception.jpg"
              alt="Recepção da Tá Chegar Express com encomendas conferidas"
              className="h-[320px] w-full object-cover sm:h-[400px]"
              loading="eager"
            />
            <figcaption className="flex items-center gap-3 border-t border-light-outline-variant px-4 py-3">
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded bg-brand-orange-tint text-light-secondary">
                <Package className="h-4 w-4" />
              </span>
              <div>
                <p className="font-label text-label-md font-semibold text-brand-navy">
                  Base operacional no Huambo
                </p>
                <p className="text-body-sm text-light-on-surface-variant">
                  Conferência, etiquetagem e expedição no mesmo dia.
                </p>
              </div>
            </figcaption>
          </figure>
        </div>
      </section>

      {/* STATS */}
      <section className="border-b border-light-outline-variant bg-light-surface-container-lowest">
        <div className="container-page grid grid-cols-2 divide-light-outline-variant py-6 sm:grid-cols-4 sm:divide-x">
          {HERO_STATS.map((stat) => (
            <div key={stat.label} className="px-2 py-2 text-center sm:px-6">
              <p className="font-display text-headline-lg font-bold text-brand-navy">{stat.value}</p>
              <p className="mt-1 text-body-sm text-light-on-surface-variant">{stat.label}</p>
            </div>
          ))}
        </div>
      </section>

      {/* PILLARS */}
      <section className="bg-light-surface-container-lowest">
        <div className="container-page grid gap-6 py-8 sm:grid-cols-2 lg:grid-cols-4">
          {PILLARS.map((pillar) => {
            const Icon = ICONS[pillar.icon] ?? Check;
            return (
              <div key={pillar.title} className="flex items-start gap-3">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded bg-brand-navy text-brand-orange">
                  <Icon className="h-5 w-5" />
                </span>
                <div>
                  <h2 className="font-headline text-title-md text-brand-navy">{pillar.title}</h2>
                  <p className="text-body-sm text-light-on-surface-variant">{pillar.text}</p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* SERVICES PREVIEW */}
      <section className="border-t border-light-outline-variant bg-light-surface py-14 lg:py-20">
        <div className="container-page">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div className="max-w-2xl">
              <SectionLabel>Serviços</SectionLabel>
              <h2 className="section-title mt-3">Um serviço para cada envio</h2>
              <p className="mt-3 text-body-lg text-light-on-surface-variant">
                Do documento urgente à operação de e-commerce, escolha o serviço e nós tratamos da
                recolha, transporte e entrega.
              </p>
            </div>
            <Link to="/servicos" className="link-soft inline-flex shrink-0 items-center gap-1.5">
              Ver todos os serviços
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="mt-8 grid gap-4 md:grid-cols-3">
            {previewServices.map((service) => {
              const Icon = ICONS[service.icon] ?? Package;
              return (
                <article
                  key={service.serviceKey}
                  className="flex flex-col rounded-lg border border-light-outline-variant bg-light-surface-container-lowest p-5"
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
                  <h3 className="mt-4 font-headline text-title-lg text-brand-navy">{service.title}</h3>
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
                    className="mt-4 inline-flex items-center gap-1.5 font-label text-label-md font-semibold text-light-secondary hover:text-brand-orange-hover"
                  >
                    {service.cta}
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section className="border-t border-light-outline-variant bg-light-surface-container-lowest py-14 lg:py-20">
        <div className="container-page grid items-center gap-10 lg:grid-cols-2">
          <figure className="overflow-hidden rounded-lg border border-light-outline-variant bg-white">
            <img
              src="/brand/motorcycle.jpg"
              alt="Estafeta da Tá Chegar Express em serviço no Huambo"
              className="h-[300px] w-full object-cover sm:h-[360px]"
              loading="lazy"
            />
            <figcaption className="flex items-center gap-2 border-t border-light-outline-variant px-4 py-3">
              <Truck className="h-4 w-4 text-brand-orange" />
              <p className="text-body-sm text-light-on-surface-variant">
                Duas rondas urbanas por dia e expedição diária para Luanda às 18h00.
              </p>
            </figcaption>
          </figure>

          <div>
            <SectionLabel>Como funciona</SectionLabel>
            <h2 className="section-title mt-3">Quatro passos, zero complicação</h2>
            <p className="mt-3 text-body-lg text-light-on-surface-variant">
              Do pedido à prova de entrega, tudo é registado e visível para si.
            </p>

            <ol className="mt-6 space-y-4">
              {STEPS.map((step, index) => (
                <li key={step.title} className="flex gap-3">
                  <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full border border-brand-navy text-label-md font-bold text-brand-navy">
                    {index + 1}
                  </span>
                  <div>
                    <h3 className="font-headline text-title-md text-brand-navy">{step.title}</h3>
                    <p className="text-body-sm text-light-on-surface-variant">{step.text}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </section>

      {/* TRACKING */}
      <section className="bg-brand-navy py-12 text-white lg:py-16">
        <div className="container-page grid items-center gap-8 lg:grid-cols-[1fr_0.9fr]">
          <div>
            <p className="flex items-center gap-2 text-label-sm font-semibold uppercase tracking-[0.16em] text-brand-orange">
              <span className="h-px w-6 bg-brand-orange" aria-hidden="true" />
              Rastreio
            </p>
            <h2 className="mt-3 font-display text-display-md-mobile font-bold text-white lg:text-display-md">
              Saiba exactamente onde está a sua encomenda.
            </h2>
            <p className="mt-3 max-w-xl text-body-lg text-light-inverse-primary">
              Cada envio tem um código individual e uma linha temporal de oito estados. Consulte o
              histórico, o estafeta responsável e a prova de entrega.
            </p>
            <Link
              to="/rastreio"
              className="mt-5 inline-flex items-center gap-1.5 font-label text-label-md font-semibold text-brand-orange hover:text-white"
            >
              Abrir página de rastreio
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="rounded-lg border border-white/15 bg-white/5 p-4">
            <form
              onSubmit={(event) => {
                event.preventDefault();
                const clean = trackCode.trim().toUpperCase();
                navigate(clean ? `/rastreio?codigo=${encodeURIComponent(clean)}` : '/rastreio');
              }}
              className="flex flex-col gap-2 sm:flex-row"
            >
              <input
                value={trackCode}
                onChange={(event) => setTrackCode(event.target.value.toUpperCase())}
                placeholder="Código da encomenda"
                aria-label="Código da encomenda"
                className="field h-11 flex-1 border-white/20 bg-white font-mono uppercase text-brand-navy"
              />
              <button type="submit" className="btn-orange h-11">
                <Search className="h-4 w-4" />
                Rastrear
              </button>
            </form>
            <p className="mt-3 text-[11px] text-light-inverse-primary">
              Exemplo: TCE-2026-0842 · Também pode apresentar o código na base do Huambo.
            </p>
          </div>
        </div>
      </section>

      {/* COVERAGE */}
      <section className="bg-light-surface py-14 lg:py-20">
        <div className="container-page grid gap-10 lg:grid-cols-2">
          <div>
            <SectionLabel>Cobertura</SectionLabel>
            <h2 className="section-title mt-3">Onde entregamos</h2>
            <p className="mt-3 text-body-lg text-light-on-surface-variant">
              Base operacional no Huambo, com corredor regular para Luanda e expansão progressiva
              para Benguela, Bié e Huíla.
            </p>

            <div className="mt-6 divide-y divide-light-outline-variant rounded-lg border border-light-outline-variant bg-white">
              {zones.map((zone) => (
                <div key={zone.name} className="flex items-center gap-3 px-4 py-3">
                  {zone.image ? (
                    <img
                      src={zone.image}
                      alt={zone.name}
                      className="h-10 w-10 shrink-0 rounded object-cover"
                      loading="lazy"
                    />
                  ) : (
                    <MapPin className="h-4 w-4 shrink-0 text-brand-orange" />
                  )}
                  <div>
                    <p className="font-label text-label-md font-bold text-brand-navy">{zone.name}</p>
                    {zone.subtitle && (
                      <p className="text-label-sm text-light-secondary">{zone.subtitle}</p>
                    )}
                    <p className="text-body-sm text-light-on-surface-variant">{zone.detail}</p>
                  </div>
                </div>
              ))}
            </div>

            <Link to="/cobertura" className="link-soft mt-4 inline-flex items-center gap-1.5">
              Ver cobertura e prazos
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="rounded-lg border border-light-outline-variant bg-light-surface-container-lowest p-5">
            <div className="flex items-center gap-2">
              <Clock className="h-5 w-5 text-brand-orange" />
              <h3 className="font-headline text-headline-md text-brand-navy">Horários operacionais</h3>
            </div>
            <p className="mt-1 text-body-sm text-light-on-surface-variant">
              Rondas urbanas no Huambo e expedições do corredor Huambo ↔ Luanda.
            </p>

            <ul className="mt-4 divide-y divide-light-outline-variant">
              {DAILY_SCHEDULE.map((item) => (
                <li key={item.label} className="flex items-center justify-between gap-3 py-2.5">
                  <span className="text-body-sm text-brand-navy">{item.label}</span>
                  <span className="font-mono text-mono-sm text-light-secondary">{item.time}</span>
                </li>
              ))}
            </ul>

            <div className="mt-4 flex items-start gap-2 rounded bg-brand-navy p-3 text-white">
              <Timer className="mt-0.5 h-4 w-4 shrink-0 text-brand-orange" />
              <p className="text-body-sm text-light-inverse-primary">
                Expedições regulares segunda, quarta e sexta. Fecho às 18h00 com entrega prevista na
                manhã seguinte em Luanda.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* DROPLINK */}
      <section className="border-y border-light-outline-variant bg-light-surface-container-lowest py-14 lg:py-20">
        <div className="container-page grid items-center gap-10 lg:grid-cols-[1.05fr_0.95fr]">
          <div>
            <SectionLabel>DropLink & E-commerce</SectionLabel>
            <h2 className="section-title mt-3">Vende online? A entrega e a cobrança ficam connosco.</h2>
            <p className="mt-3 text-body-lg text-light-on-surface-variant">
              O DropLink foi desenhado para lojas online, vendedores de WhatsApp e Instagram e
              comerciantes que não querem perder vendas por falta de logística.
            </p>

            <ul className="mt-5 space-y-3 text-body-sm text-light-on-surface-variant">
              {[
                'Recolha no fornecedor, armazém ou loja',
                'Entrega ao comprador com Pagamento na Entrega (COD)',
                'Carteira digital com prestação de contas diária',
                'Facturação mensal para contas empresariais',
              ].map((item) => (
                <li key={item} className="flex items-start gap-2">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-success" />
                  {item}
                </li>
              ))}
            </ul>

            <div className="mt-7 flex flex-col gap-3 sm:flex-row">
              <Link to="/empresas" className="btn-primary">
                Conhecer o DropLink
                <ArrowRight className="h-4 w-4" />
              </Link>
              <a
                href={whatsappFor(settings, 'Olá! Quero saber mais sobre o DropLink da Tá Chegar Express.')}
                target="_blank"
                rel="noreferrer"
                className="btn-outline"
              >
                <Phone className="h-4 w-4" />
                Falar com especialista
              </a>
            </div>
          </div>

          <figure className="overflow-hidden rounded-lg border border-light-outline-variant bg-white">
            <img
              src="/brand/boxes.jpg"
              alt="Encomendas de e-commerce preparadas para entrega"
              className="h-[300px] w-full object-cover"
              loading="lazy"
            />
            <figcaption className="border-t border-light-outline-variant px-4 py-3">
              <p className="font-label text-label-sm uppercase tracking-wide text-light-on-surface-variant">
                Exemplo de prestação de contas
              </p>
              <div className="mt-1 flex items-center justify-between gap-3">
                <p className="font-display text-headline-md font-bold text-brand-navy">14.600 Kz</p>
                <span className="rounded border border-success/30 bg-success-container px-2 py-1 text-[11px] font-semibold text-on-success-container">
                  Transferência diária
                </span>
              </div>
              <p className="mt-1 text-[11px] text-light-on-surface-variant">
                COD recebido menos tarifa e comissão · exemplo ilustrativo.
              </p>
            </figcaption>
          </figure>
        </div>
      </section>

      {/* TESTIMONIALS */}
      <section className="bg-light-surface py-14 lg:py-20">
        <div className="container-page">
          <div className="max-w-2xl">
            <SectionLabel>Confiança</SectionLabel>
            <h2 className="section-title mt-3">Quem já conta com a Tá Chegar</h2>
          </div>
          <div className="mt-7 grid gap-4 md:grid-cols-3">
            {TESTIMONIALS.map((item) => (
              <figure
                key={item.name}
                className="flex flex-col rounded-lg border border-light-outline-variant bg-white p-5"
              >
                <div className="flex gap-0.5 text-brand-orange" aria-hidden="true">
                  {Array.from({ length: 5 }).map((_, index) => (
                    <Star key={index} className="h-4 w-4 fill-current" />
                  ))}
                </div>
                <blockquote className="mt-3 flex-1 text-body-sm text-light-on-surface-variant">
                  “{item.quote}”
                </blockquote>
                <figcaption className="mt-4 border-t border-light-outline-variant pt-3">
                  <p className="font-label text-label-md font-bold text-brand-navy">{item.name}</p>
                  <p className="text-[11px] text-light-on-surface-variant">{item.role}</p>
                </figcaption>
              </figure>
            ))}
          </div>
        </div>
      </section>

      <CtaBand />
    </div>
  );
};

export default Home;
