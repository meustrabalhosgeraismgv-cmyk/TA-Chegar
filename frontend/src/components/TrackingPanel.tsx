import { useEffect, useRef, useState } from 'react';
import { Loader2, MapPin, Package, Search, ShieldCheck } from 'lucide-react';
import api, { getErrorMessage } from '../services/api';
import StatusBadge from './StatusBadge';
import TrackingTimeline from './TrackingTimeline';
import LiveMap from './LiveMap';
import { EXAMPLE_CODES } from '../data/site';
import { formatKz } from '../data/tariffs';
import { locationFull, locationLabel, type GeoPoint, type LiveLocation } from '../utils/geo';

export interface TrackedShipment {
  code: string;
  status: string;
  statusIndex: number;
  service: string;
  routeLabel: string;
  weightLabel: string;
  priority: 'normal' | 'urgent';
  paymentMethod: string;
  sender: {
    name: string;
    city: string;
    province?: string;
    municipality?: string;
    neighborhood?: string;
  };
  receiver: {
    name: string;
    phone: string;
    city: string;
    province?: string;
    municipality?: string;
    neighborhood?: string;
  };
  courier?: string;
  manifestCode?: string;
  codEnabled: boolean;
  codValue: number;
  declaredValue: number;
  fee: { total: number; underQuote: boolean };
  proof?: { receiver: string; code: string; at: string };
  originGeo?: GeoPoint;
  destinationGeo?: GeoPoint;
  live?: LiveLocation;
  timeline: { label: string; at: string | null; done: boolean; note?: string }[];
  createdAt: string;
  updatedAt: string;
}

const formatDateTime = (iso?: string | null) =>
  iso
    ? new Date(iso).toLocaleString('pt-PT', {
        day: '2-digit',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit',
      })
    : '—';

const TrackingPanel = ({ initialCode }: { initialCode?: string }) => {
  const [code, setCode] = useState(initialCode?.toUpperCase() ?? '');
  const [shipment, setShipment] = useState<TrackedShipment | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);
  const autoRef = useRef(false);

  async function trackShipment(value: string) {
    const clean = value.trim().toUpperCase();
    if (!clean) {
      setError('Introduza o código da encomenda.');
      return;
    }
    setLoading(true);
    setError('');
    setSearched(true);
    try {
      const { data } = await api.get<{ shipment: TrackedShipment }>(
        `/shipments/track/${encodeURIComponent(clean)}`
      );
      setShipment(data.shipment);
    } catch (err) {
      setShipment(null);
      setError(getErrorMessage(err, 'Não encontrámos nenhuma encomenda com esse código.'));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (autoRef.current || !initialCode) return;
    autoRef.current = true;
    setCode(initialCode.toUpperCase());
    void trackShipment(initialCode);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialCode]);

  useEffect(() => {
    const activeCode = shipment?.code;
    if (!activeCode || (shipment?.statusIndex ?? 0) >= 7) return;
    const timer = window.setInterval(async () => {
      try {
        const { data } = await api.get<{ shipment: TrackedShipment }>(
          `/shipments/track/${encodeURIComponent(activeCode)}`
        );
        setShipment(data.shipment);
      } catch {
        // mantém a última posição conhecida enquanto o servidor não responde
      }
    }, 10000);
    return () => window.clearInterval(timer);
  }, [shipment?.code, shipment?.statusIndex]);

  return (
    <div className="rounded-lg border border-light-outline-variant bg-white">
      <div className="border-b border-light-outline-variant p-5">
        <form
          onSubmit={(event) => {
            event.preventDefault();
            void trackShipment(code);
          }}
          className="flex flex-col gap-2 sm:flex-row"
        >
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-light-on-surface-variant" />
            <input
              value={code}
              onChange={(event) => setCode(event.target.value.toUpperCase())}
              placeholder="Introduza o código da encomenda"
              aria-label="Código da encomenda"
              className="field field-icon font-mono uppercase"
            />
          </div>
          <button type="submit" disabled={loading} className="btn-primary">
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
            Rastrear
          </button>
        </form>

        <div className="mt-3 flex flex-wrap items-center gap-2 text-[11px] text-light-on-surface-variant">
          <span>Exemplos:</span>
          {EXAMPLE_CODES.map((example) => (
            <button
              key={example}
              type="button"
              onClick={() => {
                setCode(example);
                void trackShipment(example);
              }}
              className="rounded border border-light-outline-variant px-2 py-0.5 font-mono text-brand-navy hover:border-brand-orange"
            >
              {example}
            </button>
          ))}
        </div>
      </div>

      <div className="p-5">
        {error && (
          <p className="rounded bg-light-error-container px-3 py-2 text-body-sm text-light-on-error-container">
            {error}
          </p>
        )}

        {!searched && !error && (
          <div className="rounded border border-dashed border-light-outline-variant py-10 text-center">
            <Package className="mx-auto h-8 w-8 text-light-outline" />
            <p className="mt-2 text-body-sm text-light-on-surface-variant">
              Introduza o código individual para acompanhar o estado da encomenda.
            </p>
          </div>
        )}

        {shipment && (
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-light-outline-variant pb-3">
              <div>
                <p className="font-mono text-title-lg font-bold text-brand-navy">{shipment.code}</p>
                <p className="text-body-sm text-light-on-surface-variant">
                  {shipment.service} · {shipment.routeLabel}
                </p>
              </div>
              <StatusBadge statusIndex={shipment.statusIndex} label={shipment.status} />
            </div>

            <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-light-surface-container">
              <div
                className="h-full rounded-full bg-brand-orange"
                style={{ width: `${(shipment.statusIndex / 7) * 100}%` }}
              />
            </div>

            <div className="mt-4">
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                <p className="font-label text-label-md uppercase tracking-wide text-light-on-surface-variant">
                  Localização em tempo real
                </p>
                {shipment.live && shipment.statusIndex < 7 ? (
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-light-secondary">
                    <span className="inline-block h-1.5 w-1.5 rounded-full bg-success" />
                    Em rota
                  </span>
                ) : (
                  <span className="text-[11px] text-light-on-surface-variant">Rota da encomenda</span>
                )}
              </div>
              <LiveMap
                height={270}
                shipments={[
                  {
                    code: shipment.code,
                    status: shipment.status,
                    statusIndex: shipment.statusIndex,
                    courier: shipment.courier,
                    originGeo: shipment.originGeo,
                    destinationGeo: shipment.destinationGeo,
                    live: shipment.live,
                    originLabel: locationLabel(shipment.sender),
                    destinationLabel: locationLabel(shipment.receiver),
                  },
                ]}
              />
            </div>

            <div className="mt-5 grid gap-6 sm:grid-cols-[1.1fr_0.9fr]">
              <div>
                <p className="mb-3 font-label text-label-md uppercase tracking-wide text-light-on-surface-variant">
                  Linha temporal
                </p>
                <TrackingTimeline statusIndex={shipment.statusIndex} />
              </div>

              <dl className="space-y-2.5 text-body-sm">
                <div className="flex justify-between gap-3">
                  <dt className="text-light-on-surface-variant">Destinatário</dt>
                  <dd className="text-right font-medium text-brand-navy">{shipment.receiver.name}</dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-light-on-surface-variant">Localização</dt>
                  <dd className="text-right text-brand-navy">
                    {locationFull(shipment.receiver) || shipment.receiver.city}
                  </dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-light-on-surface-variant">Peso</dt>
                  <dd className="text-right text-brand-navy">{shipment.weightLabel}</dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-light-on-surface-variant">Estafeta</dt>
                  <dd className="text-right text-brand-navy">{shipment.courier || 'Por atribuir'}</dd>
                </div>
                {shipment.manifestCode && (
                  <div className="flex justify-between gap-3">
                    <dt className="text-light-on-surface-variant">Manifesto</dt>
                    <dd className="text-right font-mono text-brand-navy">{shipment.manifestCode}</dd>
                  </div>
                )}
                <div className="flex justify-between gap-3">
                  <dt className="text-light-on-surface-variant">Valor do serviço</dt>
                  <dd className="text-right font-mono font-semibold text-brand-navy">
                    {shipment.fee.underQuote ? 'Sob orçamento' : formatKz(shipment.fee.total)}
                  </dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-light-on-surface-variant">Actualizado</dt>
                  <dd className="text-right text-brand-navy">{formatDateTime(shipment.updatedAt)}</dd>
                </div>

                {shipment.proof && (
                  <div className="mt-3 rounded-md bg-success-container p-3 text-on-success-container">
                    <p className="flex items-center gap-1.5 text-label-sm font-bold">
                      <ShieldCheck className="h-4 w-4" />
                      Prova de entrega
                    </p>
                    <p className="mt-1 text-body-sm">
                      Recebido por <strong>{shipment.proof.receiver}</strong> · código{' '}
                      <span className="font-mono">{shipment.proof.code}</span>
                    </p>
                    <p className="text-[11px]">{formatDateTime(shipment.proof.at)}</p>
                  </div>
                )}
              </dl>
            </div>

            <div className="mt-4 flex items-start gap-2 rounded border border-light-outline-variant bg-light-surface-container-low p-3 text-[11px] text-light-on-surface-variant">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-brand-orange" />
              Destino: {locationFull(shipment.receiver) || shipment.receiver.city} · Rota{' '}
              {shipment.routeLabel}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default TrackingPanel;
