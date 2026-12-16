import { Check, Info } from 'lucide-react';
import PageHero from '../components/PageHero';
import TariffSimulator from '../components/TariffSimulator';
import CtaBand from '../components/CtaBand';
import { useSiteConfig } from '../services/SiteConfig';
import { DEFAULT_ROUTES, PAYMENT_METHODS, WEIGHTS, formatKz } from '../data/tariffs';

const EXTRAS = [
  {
    title: 'Urgência',
    value: '+25%',
    text: 'Prioridade na ronda ou na expedição, com tratamento antecipado.',
  },
  {
    title: 'Pagamento na entrega',
    value: '5%',
    text: 'Comissão sobre o valor cobrado ao comprador, deduzida na prestação de contas.',
  },
  {
    title: 'Conta empresarial',
    value: 'Mensal',
    text: 'Facturação consolidada e condições dedicadas para volume recorrente.',
  },
];

const Pricing = () => {
  const { routes } = useSiteConfig();
  const availableRoutes = routes.length > 0 ? routes : DEFAULT_ROUTES;
  const rateRows = availableRoutes.flatMap((route) => {
    const note =
      route.originProvince && route.destinationProvince
        ? `${route.originProvince} ↔ ${route.destinationProvince}`
        : 'Tarifa base';
    if (route.weightPrices) {
      return (['small', 'med', 'large'] as const)
        .filter((key) => typeof route.weightPrices?.[key] === 'number')
        .map((key) => ({
          service: `${route.short} · ${WEIGHTS[key].label}`,
          price: formatKz(route.weightPrices?.[key] || 0),
          note,
        }));
    }
    return [
      {
        service: route.label,
        price: formatKz(route.basePrice),
        note,
      },
    ];
  });
  if (availableRoutes.length > 0) {
    rateRows.push({
      service: 'Acima de 10 kg, aéreo e carga',
      price: 'Sob orçamento',
      note: 'Conferência de peso',
    });
  }

  return (
  <div>
    <PageHero
      eyebrow="Tarifas"
      title="Preços claros, sem surpresas"
      description="Consulte a tabela base, simule o custo do seu envio e confirme as condições. Urgência acresce 25% e o DropLink cobra 5% sobre o valor do pagamento na entrega."
      breadcrumb={[{ label: 'Tarifas' }]}
    />

    <section className="bg-light-surface py-12 lg:py-16">
      <div className="container-page grid gap-8 lg:grid-cols-[0.9fr_1.1fr]">
        <div>
          <p className="flex items-center gap-2 text-label-sm font-semibold uppercase tracking-[0.16em] text-light-secondary">
            <span className="h-px w-6 bg-light-secondary" aria-hidden="true" />
            Simulador
          </p>
          <h2 className="section-title mt-3">Calcule antes de enviar</h2>
          <p className="mt-3 text-body-lg text-light-on-surface-variant">
            Escolha a rota, o peso e a prioridade. O valor apresentado serve de referência e é
            confirmado na conferência da encomenda.
          </p>

          <ul className="mt-5 space-y-2.5">
            {[
              'Tarifas em kwanzas, por encomenda',
              'Peso conferido na recolha ou na base',
              'Documentos e carga especial seguem tabela própria',
              'Sem custos de adesão para lojas online',
            ].map((item) => (
              <li key={item} className="flex items-start gap-2 text-body-sm text-light-on-surface-variant">
                <Check className="mt-0.5 h-4 w-4 shrink-0 text-success" />
                {item}
              </li>
            ))}
          </ul>

          <div className="mt-6">
            <p className="font-label text-label-md uppercase tracking-wide text-light-on-surface-variant">
              Formas de pagamento
            </p>
            <div className="mt-2 flex flex-wrap gap-2">
              {PAYMENT_METHODS.map((method) => (
                <span
                  key={method}
                  className="rounded border border-light-outline-variant bg-white px-3 py-1 text-label-sm text-brand-navy"
                >
                  {method}
                </span>
              ))}
            </div>
          </div>
        </div>

        <TariffSimulator />
      </div>
    </section>

    <section className="border-y border-light-outline-variant bg-light-surface-container-lowest py-12 lg:py-16">
      <div className="container-page">
        <div className="max-w-2xl">
          <p className="flex items-center gap-2 text-label-sm font-semibold uppercase tracking-[0.16em] text-light-secondary">
            <span className="h-px w-6 bg-light-secondary" aria-hidden="true" />
            Tabela base
          </p>
          <h2 className="section-title mt-3">Tarifas de referência</h2>
          <p className="mt-3 text-body-lg text-light-on-surface-variant">
            Valores por encomenda, antes de urgência e comissões. Confirme sempre no simulador ou com
            a equipa.
          </p>
        </div>

        <div className="mt-7 overflow-hidden rounded-lg border border-light-outline-variant bg-white">
          <div className="overflow-x-auto">
            <table className="table-shell min-w-[620px]">
              <thead>
                <tr>
                  <th>Serviço</th>
                  <th>Tarifa base</th>
                  <th>Observações</th>
                </tr>
              </thead>
              <tbody>
                {rateRows.map((row) => (
                  <tr key={row.service}>
                    <td className="font-medium text-brand-navy">{row.service}</td>
                    <td className="whitespace-nowrap font-mono text-mono-sm text-light-secondary">
                      {row.price}
                    </td>
                    <td className="text-light-on-surface-variant">{row.note}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          {EXTRAS.map((extra) => (
            <div
              key={extra.title}
              className="rounded-lg border border-light-outline-variant bg-white p-4"
            >
              <p className="font-label text-label-md uppercase tracking-wide text-light-on-surface-variant">
                {extra.title}
              </p>
              <p className="mt-1 font-display text-headline-md font-bold text-brand-navy">
                {extra.value}
              </p>
              <p className="mt-1 text-body-sm text-light-on-surface-variant">{extra.text}</p>
            </div>
          ))}
        </div>

        <div className="mt-4 flex items-start gap-2 rounded border border-light-outline-variant bg-light-surface-container p-3 text-body-sm text-light-on-surface-variant">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-light-secondary" />
          <p>
            Os valores podem variar em função de volume, peso real, acondicionamento e destino. A
            equipa confirma o preço final antes da recolha. Não há cobrança de adesão ao DropLink.
          </p>
        </div>
      </div>
    </section>

    <CtaBand
      title="Quer uma proposta para volume recorrente?"
      description="Contas empresariais têm condições dedicadas, facturação mensal e recolhas programadas."
      primaryLabel="Solicitar recolha"
    />
  </div>
  );
};

export default Pricing;
