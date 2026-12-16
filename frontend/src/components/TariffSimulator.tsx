import { useMemo, useState } from 'react';
import { ArrowRight, MapPin, Package, Sparkles } from 'lucide-react';
import { usePickup } from './PickupModal';
import { useSiteConfig } from '../services/SiteConfig';
import {
  DEFAULT_ROUTES,
  WEIGHTS,
  formatKz,
  quoteTariff,
  type Priority,
  type RouteKey,
  type WeightKey,
} from '../data/tariffs';

const TariffSimulator = () => {
  const { openPickup } = usePickup();
  const { routes } = useSiteConfig();
  const availableRoutes = routes.length > 0 ? routes : DEFAULT_ROUTES;
  const [routeId, setRouteId] = useState<RouteKey>('enc_hl');
  const [weight, setWeight] = useState<WeightKey>('small');
  const [priority, setPriority] = useState<Priority>('normal');
  const [codEnabled, setCodEnabled] = useState(false);
  const [codValue, setCodValue] = useState('30000');
  const selectedRoute =
    availableRoutes.find((item) => item.id === routeId) || availableRoutes[0];

  const quote = useMemo(
    () =>
      quoteTariff(
        { weight, priority, codEnabled, codValue: Number(codValue) || 0 },
        selectedRoute
      ),
    [selectedRoute, weight, priority, codEnabled, codValue]
  );

  return (
    <div className="rounded-lg border border-light-outline-variant bg-white">
      <div className="flex items-center gap-2 border-b border-light-outline-variant px-5 py-4">
        <Sparkles className="h-5 w-5 text-brand-orange" />
        <h2 className="font-headline text-title-lg text-brand-navy">Simulador de tarifa</h2>
      </div>

      <div className="grid gap-3 p-5 sm:grid-cols-2">
        <label className="flex flex-col gap-1">
          <span className="font-label text-label-md text-brand-navy">Rota / Zona</span>
          <div className="relative">
            <MapPin className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-light-on-surface-variant" />
            <select
              value={selectedRoute.id}
              onChange={(event) => setRouteId(event.target.value)}
              className="field field-icon"
            >
              {availableRoutes.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.label}
                </option>
              ))}
            </select>
          </div>
        </label>

        <label className="flex flex-col gap-1">
          <span className="font-label text-label-md text-brand-navy">Peso</span>
          <div className="relative">
            <Package className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-light-on-surface-variant" />
            <select
              value={weight}
              onChange={(event) => setWeight(event.target.value as WeightKey)}
              className="field field-icon"
            >
              {(Object.keys(WEIGHTS) as WeightKey[]).map((key) => (
                <option key={key} value={key}>
                  {WEIGHTS[key].label}
                </option>
              ))}
            </select>
          </div>
        </label>

        <label className="flex flex-col gap-1">
          <span className="font-label text-label-md text-brand-navy">Prioridade</span>
          <select
            value={priority}
            onChange={(event) => setPriority(event.target.value as Priority)}
            className="field"
          >
            <option value="normal">Normal</option>
            <option value="urgent">Urgente (+25%)</option>
          </select>
        </label>

        <div className="flex flex-col gap-1">
          <span className="font-label text-label-md text-brand-navy">Pagamento na entrega (COD)</span>
          <label className="flex h-[42px] cursor-pointer items-center justify-between rounded border border-light-outline-variant bg-white px-3">
            <span className="text-body-sm text-light-on-surface-variant">Activar cobrança</span>
            <input
              type="checkbox"
              checked={codEnabled}
              onChange={(event) => setCodEnabled(event.target.checked)}
              className="h-4 w-4 rounded border-light-outline text-brand-orange focus:ring-brand-orange"
            />
          </label>
        </div>

        {codEnabled && (
          <label className="flex flex-col gap-1 sm:col-span-2">
            <span className="font-label text-label-md text-brand-navy">
              Valor a cobrar ao comprador (Kz)
            </span>
            <input
              type="number"
              min={1000}
              step={500}
              value={codValue}
              onChange={(event) => setCodValue(event.target.value)}
              className="field font-mono"
            />
          </label>
        )}
      </div>

      <div className="mx-5 mb-5 rounded-lg bg-brand-navy p-4 text-white">
        {quote.underQuote ? (
          <div>
            <p className="font-display text-title-lg font-bold text-brand-orange">Sob orçamento</p>
            <p className="text-body-sm text-light-inverse-primary">
              Acima de 10 kg ou carga especial. A equipa confirma o valor antes da recolha.
            </p>
          </div>
        ) : (
          <>
            <dl className="space-y-1.5 text-body-sm text-light-inverse-primary">
              <div className="flex justify-between">
                <dt>Base</dt>
                <dd className="font-mono text-white">{formatKz(quote.base)}</dd>
              </div>
              <div className="flex justify-between">
                <dt>Urgência (25%)</dt>
                <dd className="font-mono text-white">{formatKz(quote.urgency)}</dd>
              </div>
              <div className="flex justify-between">
                <dt>Comissão COD (5%)</dt>
                <dd className="font-mono text-white">{formatKz(quote.codFee)}</dd>
              </div>
              <div className="flex justify-between border-t border-white/10 pt-2 text-body-md">
                <dt className="font-semibold text-white">Total do serviço</dt>
                <dd className="font-mono text-mono-md text-brand-orange">{formatKz(quote.total)}</dd>
              </div>
              {codEnabled && (
                <div className="flex justify-between">
                  <dt>Líquido ao comerciante</dt>
                  <dd className="font-mono text-mono-sm text-white">{formatKz(quote.net)}</dd>
                </div>
              )}
            </dl>

            <button
              type="button"
              onClick={() =>
                openPickup({
                  route: selectedRoute.id,
                  weight,
                  priority,
                  codEnabled,
                  codValue: Number(codValue) || 0,
                })
              }
              className="btn-orange mt-3 w-full"
            >
              Solicitar recolha com esta tarifa
              <ArrowRight className="h-4 w-4" />
            </button>
          </>
        )}
      </div>

      <p className="px-5 pb-5 text-[11px] text-light-on-surface-variant">
        Valores em kwanzas, sujeitos a conferência de peso na recolha. Documentos e carga especial seguem
        tabela própria.
      </p>
    </div>
  );
};

export default TariffSimulator;
