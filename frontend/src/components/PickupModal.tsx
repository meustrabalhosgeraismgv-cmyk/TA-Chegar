import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowUpRight, Check, Copy, Loader2, X } from 'lucide-react';
import api, { getErrorMessage } from '../services/api';
import { useAuth } from '../services/auth';
import { useSiteConfig } from '../services/SiteConfig';
import {
  DEFAULT_ROUTES,
  PAYMENT_METHODS,
  SERVICES,
  WEIGHTS,
  formatKz,
  quoteTariff,
  type Priority,
  type RouteKey,
  type WeightKey,
} from '../data/tariffs';
import { PICKUP_SERVICE_OPTIONS } from '../data/site';
import LiveMap from './LiveMap';
import LocationSelect, { type LocationValue } from './LocationSelect';
import { locationLabel, type GeoPoint, type LiveLocation } from '../utils/geo';

export interface PickupPrefill {
  serviceKey?: string;
  route?: RouteKey;
  weight?: WeightKey;
  priority?: Priority;
  codEnabled?: boolean;
  codValue?: number;
}

interface PickupContextValue {
  openPickup: (prefill?: PickupPrefill) => void;
}

const PickupContext = createContext<PickupContextValue>({ openPickup: () => undefined });

export const usePickup = () => useContext(PickupContext);

interface CreatedShipment {
  code: string;
  fee: { total: number; underQuote: boolean };
  service: string;
  routeLabel: string;
  sender: { city: string; province?: string; municipality?: string; neighborhood?: string };
  receiver: { city: string; province?: string; municipality?: string; neighborhood?: string };
  originGeo?: GeoPoint;
  destinationGeo?: GeoPoint;
  live?: LiveLocation;
}

export const PickupProvider = ({ children }: { children: ReactNode }) => {
  const [open, setOpen] = useState(false);
  const [prefill, setPrefill] = useState<PickupPrefill | undefined>(undefined);

  return (
    <PickupContext.Provider
      value={{
        openPickup: (next) => {
          setPrefill(next);
          setOpen(true);
        },
      }}
    >
      {children}
      <PickupModal open={open} prefill={prefill} onClose={() => setOpen(false)} />
    </PickupContext.Provider>
  );
};

const Field = ({
  label,
  children,
  className = '',
}: {
  label: string;
  children: ReactNode;
  className?: string;
}) => (
  <label className={`flex flex-col gap-1 ${className}`}>
    <span className="font-label text-label-md text-brand-navy">{label}</span>
    {children}
  </label>
);

const PickupModal = ({
  open,
  prefill,
  onClose,
}: {
  open: boolean;
  prefill?: PickupPrefill;
  onClose: () => void;
}) => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { routes, items, ready } = useSiteConfig();
  const availableRoutes = routes.length > 0 ? routes : DEFAULT_ROUTES;
  const serviceOptions = useMemo(() => {
    if (ready) {
      const dynamic = items
        .filter((item) => item.category === 'servico')
        .map((item) => ({
          key: item.id,
          label: item.title,
          route: item.route || SERVICES[item.id]?.route || '',
        }));
      if (dynamic.length > 0) return dynamic;
    }
    return PICKUP_SERVICE_OPTIONS.map((option) => ({
      key: option.key,
      label: option.label,
      route: option.route,
    }));
  }, [items, ready]);

  const [senderName, setSenderName] = useState('');
  const [senderPhone, setSenderPhone] = useState('');
  const [pickupAddress, setPickupAddress] = useState('');
  const [senderLocation, setSenderLocation] = useState<LocationValue>({
    province: 'Huambo',
    municipality: 'Huambo',
    neighborhood: '',
  });
  const [receiverName, setReceiverName] = useState('');
  const [receiverPhone, setReceiverPhone] = useState('');
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [receiverLocation, setReceiverLocation] = useState<LocationValue>({
    province: 'Luanda',
    municipality: 'Ingombota',
    neighborhood: '',
  });
  const [serviceKey, setServiceKey] = useState('huambo_luanda');
  const [route, setRoute] = useState<RouteKey>('enc_hl');
  const [weight, setWeight] = useState<WeightKey>('small');
  const [priority, setPriority] = useState<Priority>('normal');
  const [codEnabled, setCodEnabled] = useState(false);
  const [codValue, setCodValue] = useState('30000');
  const [paymentMethod, setPaymentMethod] = useState<string>('Multicaixa Express');
  const [declaredValue, setDeclaredValue] = useState('0');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState<CreatedShipment | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!open) return;
    setError('');
    setResult(null);
    setCopied(false);
    setSenderName(user?.storeName || user?.name || '');
    setSenderPhone(user?.phone || '');
    setSenderLocation({
      province: user?.province || 'Huambo',
      municipality: user?.municipality || user?.city || 'Huambo',
      neighborhood: user?.neighborhood || '',
    });
    setPickupAddress('');
    setReceiverName('');
    setReceiverPhone('');
    setDeliveryAddress('');
    const dynamicServices = ready
      ? items.filter((item) => item.category === 'servico')
      : [];
    const fallbackService =
      dynamicServices.length === 0 ||
      dynamicServices.some((item) => item.id === 'huambo_luanda')
        ? 'huambo_luanda'
        : dynamicServices[0].id;
    const nextService = prefill?.serviceKey || fallbackService;
    const preferredRoute =
      prefill?.route ||
      dynamicServices.find((item) => item.id === nextService)?.route ||
      SERVICES[nextService]?.route;
    const nextRoute =
      preferredRoute && availableRoutes.some((item) => item.id === preferredRoute)
        ? preferredRoute
        : availableRoutes[0]?.id || 'enc_hl';
    setReceiverLocation(
      nextRoute.startsWith('urbano')
        ? { province: 'Huambo', municipality: 'Huambo', neighborhood: '' }
        : { province: 'Luanda', municipality: 'Ingombota', neighborhood: '' }
    );
    setServiceKey(nextService);
    setRoute(nextRoute);
    setWeight(prefill?.weight || 'small');
    setPriority(prefill?.priority || 'normal');
    setCodEnabled(prefill?.codEnabled ?? false);
    setCodValue(String(prefill?.codValue ?? 30000));
    setPaymentMethod('Multicaixa Express');
    setDeclaredValue('0');
  }, [open, prefill, user, items, ready]);

  const selectedRoute =
    availableRoutes.find((item) => item.id === route) || availableRoutes[0] || DEFAULT_ROUTES[0];

  const quote = useMemo(
    () =>
      quoteTariff(
        {
          weight,
          priority,
          codEnabled,
          codValue: Number(codValue) || 0,
        },
        selectedRoute
      ),
    [selectedRoute, weight, priority, codEnabled, codValue]
  );

  if (!open) return null;

  const handleServiceChange = (next: string) => {
    setServiceKey(next);
    const preferredRoute =
      serviceOptions.find((option) => option.key === next)?.route || SERVICES[next]?.route;
    const nextRoute =
      preferredRoute && availableRoutes.some((item) => item.id === preferredRoute)
        ? preferredRoute
        : availableRoutes[0]?.id || 'enc_hl';
    setRoute(nextRoute);
    setReceiverLocation(
      nextRoute.startsWith('urbano')
        ? { province: 'Huambo', municipality: 'Huambo', neighborhood: '' }
        : { province: 'Luanda', municipality: 'Ingombota', neighborhood: '' }
    );
    if (next === 'droplink') {
      setCodEnabled(true);
    }
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const { data } = await api.post<{ shipment: CreatedShipment }>('/shipments', {
        sender: {
          name: senderName,
          phone: senderPhone,
          address: pickupAddress,
          province: senderLocation.province,
          municipality: senderLocation.municipality,
          neighborhood: senderLocation.neighborhood,
          city: senderLocation.municipality,
        },
        receiver: {
          name: receiverName,
          phone: receiverPhone,
          address: deliveryAddress,
          province: receiverLocation.province,
          municipality: receiverLocation.municipality,
          neighborhood: receiverLocation.neighborhood,
          city: receiverLocation.municipality,
        },
        serviceKey,
        service:
          serviceOptions.find((option) => option.key === serviceKey)?.label ||
          SERVICES[serviceKey]?.label ||
          'Corredor Huambo ↔ Luanda',
        route: selectedRoute.id,
        weight,
        priority,
        paymentMethod,
        codEnabled,
        codValue: codEnabled ? Number(codValue) || 0 : 0,
        declaredValue: Number(declaredValue) || 0,
      });
      setResult(data.shipment);
    } catch (err) {
      setError(getErrorMessage(err, 'Não foi possível registar a recolha. Tente novamente.'));
    } finally {
      setSubmitting(false);
    }
  };

  const copyCode = async () => {
    if (!result) return;
    try {
      await navigator.clipboard.writeText(result.code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  const goToTracking = () => {
    if (!result) return;
    onClose();
    navigate(`/rastreio?codigo=${encodeURIComponent(result.code)}`);
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-start justify-center overflow-y-auto bg-light-primary/60 p-gutter-md backdrop-blur-sm">
      <div className="my-6 w-full max-w-2xl rounded-xl border border-light-outline-variant bg-light-surface-container-lowest p-gutter-lg shadow-float">
        <div className="mb-4 flex items-start justify-between gap-4 border-b border-light-outline-variant pb-3">
          <div>
            <h3 className="font-headline text-headline-md text-brand-navy">Ficha de Recolha / Encomenda</h3>
            <p className="text-body-sm text-light-on-surface-variant">
              Preencha os dados para gerar o código individual e agendar o estafeta.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar janela"
            className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-light-surface-container text-brand-navy hover:bg-light-surface-container-high"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {result ? (
          <div className="flex flex-col gap-4">
            <div className="flex items-start gap-3 rounded-lg bg-success-container p-5 text-on-success-container">
              <Check className="mt-0.5 h-6 w-6 shrink-0" />
              <div className="min-w-0">
                <h4 className="font-headline text-title-lg">Pedido registado com sucesso!</h4>
                <p className="mt-1 text-body-sm">
                  O código da sua encomenda é{' '}
                  <strong className="font-mono text-mono-md">{result.code}</strong>. Um estafeta entrará em
                  contacto para confirmar a hora de recolha.
                </p>
                <p className="mt-2 text-body-sm">
                  {result.service} · {result.routeLabel} ·{' '}
                  <strong>{result.fee.underQuote ? 'Sob orçamento' : formatKz(result.fee.total)}</strong>
                </p>
              </div>
            </div>

            <div>
              <p className="mb-2 text-body-sm font-medium text-brand-navy">
                O seu pedido já está no mapa. A posição do estafeta será actualizada automaticamente.
              </p>
              <LiveMap
                height={200}
                shipments={[
                  {
                    code: result.code,
                    originGeo: result.originGeo,
                    destinationGeo: result.destinationGeo,
                    live: result.live,
                    originLabel: locationLabel(result.sender),
                    destinationLabel: locationLabel(result.receiver),
                  },
                ]}
              />
            </div>

            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={goToTracking} className="btn-primary">
                Acompanhar no mapa
                <ArrowUpRight className="h-4 w-4" />
              </button>
              <button type="button" onClick={copyCode} className="btn-outline">
                {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                {copied ? 'Copiado' : 'Copiar código'}
              </button>
              <button type="button" onClick={onClose} className="btn-ghost">
                Fechar
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Field label="Nome do remetente">
                <input
                  required
                  value={senderName}
                  onChange={(event) => setSenderName(event.target.value)}
                  placeholder="Ex.: António Gabriel"
                  className="field"
                />
              </Field>
              <Field label="Telefone / WhatsApp">
                <input
                  required
                  value={senderPhone}
                  onChange={(event) => setSenderPhone(event.target.value)}
                  placeholder="+244 923 000 000"
                  className="field font-mono"
                />
              </Field>
              <Field label="Morada de recolha" className="sm:col-span-2">
                <input
                  required
                  value={pickupAddress}
                  onChange={(event) => setPickupAddress(event.target.value)}
                  placeholder="Rua, referência ou ponto de referência"
                  className="field"
                />
              </Field>
              <div className="sm:col-span-2">
                <LocationSelect
                  idPrefix="pickup-sender"
                  legend="Local de recolha (província, município e bairro reais)"
                  value={senderLocation}
                  onChange={setSenderLocation}
                />
              </div>
              <Field label="Nome do destinatário">
                <input
                  required
                  value={receiverName}
                  onChange={(event) => setReceiverName(event.target.value)}
                  placeholder="Ex.: Maria Tchissola"
                  className="field"
                />
              </Field>
              <Field label="Telefone do destinatário">
                <input
                  required
                  value={receiverPhone}
                  onChange={(event) => setReceiverPhone(event.target.value)}
                  placeholder="+244 924 000 000"
                  className="field font-mono"
                />
              </Field>
              <Field label="Morada de entrega" className="sm:col-span-2">
                <input
                  required
                  value={deliveryAddress}
                  onChange={(event) => setDeliveryAddress(event.target.value)}
                  placeholder="Rua, referência ou ponto de referência"
                  className="field"
                />
              </Field>
              <div className="sm:col-span-2">
                <LocationSelect
                  idPrefix="pickup-receiver"
                  legend="Local de entrega (província, município e bairro reais)"
                  value={receiverLocation}
                  onChange={setReceiverLocation}
                />
              </div>
              <Field label="Serviço contratado">
                <select
                  value={serviceKey}
                  onChange={(event) => handleServiceChange(event.target.value)}
                  className="field"
                >
                  {serviceOptions.map((option) => (
                    <option key={option.key} value={option.key}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Rota / Zona">
                <select
                  value={selectedRoute.id}
                  onChange={(event) => setRoute(event.target.value as RouteKey)}
                  className="field"
                >
                  {availableRoutes.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.label}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Peso estimado">
                <select
                  value={weight}
                  onChange={(event) => setWeight(event.target.value as WeightKey)}
                  className="field"
                >
                  {(Object.keys(WEIGHTS) as WeightKey[]).map((key) => (
                    <option key={key} value={key}>
                      {WEIGHTS[key].label}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Forma de pagamento">
                <select
                  value={paymentMethod}
                  onChange={(event) => setPaymentMethod(event.target.value)}
                  className="field"
                >
                  {PAYMENT_METHODS.map((method) => (
                    <option key={method} value={method}>
                      {method}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Valor declarado (Kz)">
                <input
                  type="number"
                  min={0}
                  step={500}
                  value={declaredValue}
                  onChange={(event) => setDeclaredValue(event.target.value)}
                  className="field font-mono"
                />
              </Field>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="flex flex-col gap-1">
                <span className="font-label text-label-md text-brand-navy">Prioridade</span>
                <div className="grid grid-cols-2 gap-2">
                  {(['normal', 'urgent'] as Priority[]).map((value) => (
                    <button
                      key={value}
                      type="button"
                      onClick={() => setPriority(value)}
                      className={`rounded border px-3 py-2 text-label-md font-semibold transition-colors ${
                        priority === value
                          ? 'border-brand-orange bg-brand-orange-tint text-brand-navy'
                          : 'border-light-outline-variant bg-white text-brand-navy hover:border-brand-orange'
                      }`}
                    >
                      {value === 'normal' ? 'Normal' : 'Urgente (+25%)'}
                    </button>
                  ))}
                </div>
              </div>
              <div className="rounded-md border border-light-outline-variant bg-light-surface-container-low p-3">
                <label className="flex items-center justify-between gap-3">
                  <span className="font-body text-body-sm text-brand-navy">
                    Pagamento na Entrega (COD)
                  </span>
                  <input
                    type="checkbox"
                    checked={codEnabled}
                    onChange={(event) => setCodEnabled(event.target.checked)}
                    className="h-5 w-5 rounded border-light-outline text-brand-orange focus:ring-brand-orange"
                  />
                </label>
                {codEnabled && (
                  <input
                    type="number"
                    min={1000}
                    step={500}
                    value={codValue}
                    onChange={(event) => setCodValue(event.target.value)}
                    placeholder="Valor a cobrar (Kz)"
                    className="field mt-2 font-mono"
                  />
                )}
              </div>
            </div>

            <div className="rounded-lg bg-brand-navy px-4 py-3 text-white">
              <div className="flex items-center justify-between text-body-sm text-light-inverse-primary">
                <span>{selectedRoute.short} · {WEIGHTS[weight].short}</span>
                <span className="font-mono text-mono-sm text-white">
                  {quote.underQuote ? 'Sob orçamento' : formatKz(quote.total)}
                </span>
              </div>
              {codEnabled && !quote.underQuote && (
                <div className="mt-1 flex items-center justify-between text-body-sm text-light-inverse-primary">
                  <span>Líquido ao comerciante</span>
                  <span className="font-mono text-mono-sm text-brand-orange">{formatKz(quote.net)}</span>
                </div>
              )}
            </div>

            {error && (
              <p className="rounded bg-light-error-container px-3 py-2 text-body-sm text-light-on-error-container">
                {error}
              </p>
            )}

            <div className="flex justify-end gap-2 border-t border-light-outline-variant pt-3">
              <button type="button" onClick={onClose} className="btn-outline">
                Cancelar
              </button>
              <button type="submit" disabled={submitting} className="btn-accent">
                {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                Confirmar pedido de recolha
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};

export default PickupModal;
