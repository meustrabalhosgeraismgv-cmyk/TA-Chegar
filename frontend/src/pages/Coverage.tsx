import { Clock, MapPin, Timer } from 'lucide-react';
import PageHero from '../components/PageHero';
import CtaBand from '../components/CtaBand';
import { useSiteConfig } from '../services/SiteConfig';
import {
  DAILY_SCHEDULE,
  EXPEDITIONS,
  staticZones,
  zoneCardFromItem,
} from '../data/site';
import { formatKz } from '../data/tariffs';

const Coverage = () => {
  const { settings, routes, items, ready } = useSiteConfig();
  const zones = ready
    ? items.filter((item) => item.category === 'zona').map(zoneCardFromItem)
    : staticZones();
  const routeRows = routes.map((route) => ({
    id: route.id,
    route: route.label,
    time: route.label.toLowerCase().includes('urbano') ? 'Mesmo dia' : 'Sob consulta',
    note: [
      route.short,
      route.originProvince && route.destinationProvince
        ? `${route.originProvince} → ${route.destinationProvince}`
        : '',
      `Tarifa base ${formatKz(route.basePrice)}`,
    ]
      .filter(Boolean)
      .join(' · '),
  }));

  return (
    <div>
      <PageHero
        eyebrow="Cobertura"
        title="Onde entregamos e em quanto tempo"
        description="Operação própria no Huambo, corredor diário e semanal para Luanda e ligação progressiva às províncias vizinhas. Consulte prazos e horários antes de solicitar a recolha."
        breadcrumb={[{ label: 'Cobertura' }]}
      />

      <section className="bg-light-surface py-12 lg:py-16">
        <div className="container-page">
          <div className="grid gap-4 md:grid-cols-3">
            {zones.map((zone) => (
              <article
                key={zone.name}
                className="overflow-hidden rounded-lg border border-light-outline-variant bg-white"
              >
                {zone.image && (
                  <img
                    src={zone.image}
                    alt={zone.name}
                    className="h-36 w-full object-cover"
                    loading="lazy"
                  />
                )}
                <div className="p-5">
                  <span className="grid h-10 w-10 place-items-center rounded bg-brand-orange-tint text-light-secondary">
                    <MapPin className="h-5 w-5" />
                  </span>
                  <h2 className="mt-3 font-headline text-title-lg text-brand-navy">{zone.name}</h2>
                  {zone.subtitle && (
                    <p className="mt-1 text-label-md text-light-secondary">{zone.subtitle}</p>
                  )}
                  <p className="mt-1 text-body-sm text-light-on-surface-variant">{zone.detail}</p>
                </div>
              </article>
            ))}
          </div>

          <div className="mt-8 overflow-hidden rounded-lg border border-light-outline-variant bg-white">
            <div className="border-b border-light-outline-variant px-5 py-4">
              <h2 className="font-headline text-headline-md text-brand-navy">Rotas e prazos</h2>
              <p className="mt-1 text-body-sm text-light-on-surface-variant">
                Prazos contados a partir da conferência na base do Huambo.
              </p>
            </div>
            <div className="overflow-x-auto">
              <table className="table-shell min-w-[640px]">
                <thead>
                  <tr>
                    <th>Rota</th>
                    <th>Prazo</th>
                    <th>Observações</th>
                  </tr>
                </thead>
                <tbody>
                  {routeRows.length === 0 ? (
                    <tr>
                      <td colSpan={3} className="py-6 text-center text-light-on-surface-variant">
                        Sem rotas ativas de momento.
                      </td>
                    </tr>
                  ) : (
                    routeRows.map((item) => (
                      <tr key={item.id}>
                        <td className="font-medium text-brand-navy">{item.route}</td>
                        <td className="whitespace-nowrap font-mono text-mono-sm text-light-secondary">
                          {item.time}
                        </td>
                        <td className="text-light-on-surface-variant">{item.note}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </section>

      <section className="border-y border-light-outline-variant bg-light-surface-container-lowest py-12 lg:py-16">
        <div className="container-page grid gap-6 lg:grid-cols-2">
          <div className="rounded-lg border border-light-outline-variant bg-white p-5">
            <div className="flex items-center gap-2">
              <Clock className="h-5 w-5 text-brand-orange" />
              <h2 className="font-headline text-headline-md text-brand-navy">Rondas diárias no Huambo</h2>
            </div>
            <ul className="mt-4 divide-y divide-light-outline-variant">
              {DAILY_SCHEDULE.map((item) => (
                <li key={item.label} className="flex items-center justify-between gap-3 py-3">
                  <span className="text-body-sm text-brand-navy">{item.label}</span>
                  <span className="font-mono text-mono-sm text-light-secondary">{item.time}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-lg bg-brand-navy p-5 text-white">
            <div className="flex items-center gap-2">
              <Timer className="h-5 w-5 text-brand-orange" />
              <h2 className="font-headline text-headline-md text-white">
                Expedições Huambo → Luanda
              </h2>
            </div>
            <div className="mt-4 grid grid-cols-2 gap-3 text-body-sm">
              {EXPEDITIONS.map((item) => (
                <div key={item.day} className="rounded border border-white/15 bg-white/5 p-3">
                  <p className="font-semibold text-white">{item.day}</p>
                  <p className="text-light-inverse-primary">{item.label}</p>
                </div>
              ))}
            </div>
            <p className="mt-4 text-[11px] text-light-inverse-primary">
              Fecho às 18h00. Encomendas conferidas até ao fecho seguem na expedição do dia, com
              entrega prevista na manhã seguinte em Luanda.
            </p>
          </div>
        </div>
      </section>

      <section className="bg-light-surface py-12 lg:py-16">
        <div className="container-page">
          <div className="rounded-lg border border-light-outline-variant bg-white p-6">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
              <div className="flex items-start gap-3">
                <span className="grid h-11 w-11 shrink-0 place-items-center rounded bg-brand-orange-tint text-light-secondary">
                  <MapPin className="h-5 w-5" />
                </span>
                <div>
                  <h2 className="font-headline text-title-lg text-brand-navy">Base operacional</h2>
                  <p className="text-body-sm text-light-on-surface-variant">{settings.base}</p>
                  <p className="mt-1 text-body-sm text-light-on-surface-variant">
                    Recolhas e entregas de balcão: {settings.hours}.
                  </p>
                </div>
              </div>
              <a
                href={settings.mapsUrl}
                target="_blank"
                rel="noreferrer"
                className="btn-outline shrink-0"
              >
                <MapPin className="h-4 w-4" />
                Abrir no mapa
              </a>
            </div>
          </div>
        </div>
      </section>

      <CtaBand />
    </div>
  );
};

export default Coverage;
