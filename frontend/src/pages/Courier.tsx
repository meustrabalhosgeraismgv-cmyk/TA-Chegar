import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Check,
  CheckCircle2,
  ClipboardCheck,
  Loader2,
  LocateFixed,
  LogOut,
  MapPin,
  Navigation,
  Package,
  Phone,
  Route as RouteIcon,
  User,
  X,
  XCircle,
} from 'lucide-react';
import api, { getErrorMessage } from '../services/api';
import { useAuth } from '../services/auth';
import BrandLogo from '../components/BrandLogo';
import StatusBadge from '../components/StatusBadge';
import LiveMap, { type MapShipment } from '../components/LiveMap';
import ProfileForm from '../components/ProfileForm';
import UserAvatar from '../components/UserAvatar';
import { formatKz } from '../data/tariffs';
import { locationFull, locationLabel, type GeoPoint, type LiveLocation } from '../utils/geo';

interface Shipment {
  code: string;
  routeLabel: string;
  status: string;
  statusIndex: number;
  weightLabel: string;
  priority: 'normal' | 'urgent';
  receiver: {
    name: string;
    phone: string;
    address: string;
    city: string;
    province?: string;
    municipality?: string;
    neighborhood?: string;
  };
  sender: {
    name: string;
    city: string;
    province?: string;
    municipality?: string;
    neighborhood?: string;
  };
  codEnabled: boolean;
  codValue: number;
  fee: { total: number; underQuote: boolean };
  courier?: string;
  zone?: string;
  originGeo?: GeoPoint;
  destinationGeo?: GeoPoint;
  live?: LiveLocation;
}

const toMapShipment = (item: Shipment): MapShipment => ({
  code: item.code,
  status: item.status,
  statusIndex: item.statusIndex,
  courier: item.courier,
  originGeo: item.originGeo,
  destinationGeo: item.destinationGeo,
  live: item.live,
  originLabel: locationLabel(item.sender),
  destinationLabel: `${item.receiver.name} · ${locationLabel(item.receiver)}`,
});

interface ChecklistItem {
  label: string;
  done: boolean;
}

interface Checklist {
  userId: string;
  items: ChecklistItem[];
  at: string;
}

type Tab = 'rota' | 'checklist' | 'perfil';

const Courier = () => {
  const navigate = useNavigate();
  const { user, logout } = useAuth();

  const [tab, setTab] = useState<Tab>('rota');
  const [shipments, setShipments] = useState<Shipment[]>([]);
  const [checklist, setChecklist] = useState<ChecklistItem[]>([]);
  const [checklistAt, setChecklistAt] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');

  const [podShipment, setPodShipment] = useState<Shipment | null>(null);
  const [failShipment, setFailShipment] = useState<Shipment | null>(null);
  const [savingChecklist, setSavingChecklist] = useState(false);

  const [position, setPosition] = useState<GeoPoint | null>(null);
  const [gpsStatus, setGpsStatus] = useState<'idle' | 'requesting' | 'sharing' | 'denied' | 'unavailable'>('idle');
  const watchRef = useRef<number | null>(null);
  const shipmentsRef = useRef<Shipment[]>([]);

  useEffect(() => {
    shipmentsRef.current = shipments;
  }, [shipments]);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const [shipmentsRes, checklistRes] = await Promise.all([
          api.get<{ shipments: Shipment[] }>('/courier/shipments'),
          api.get<{ checklist: Checklist }>('/courier/checklist'),
        ]);
        if (!active) return;
        setShipments(shipmentsRes.data.shipments);
        setChecklist(checklistRes.data.checklist.items);
        setChecklistAt(checklistRes.data.checklist.at);
      } catch (err) {
        if (active) setError(getErrorMessage(err, 'Não foi possível carregar a rota.'));
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(''), 2600);
    return () => window.clearTimeout(timer);
  }, [toast]);

  useEffect(() => {
    const timer = window.setInterval(async () => {
      try {
        const { data } = await api.get<{ shipments: Shipment[] }>('/courier/shipments');
        setShipments(data.shipments);
      } catch {
        // mantém a última rota conhecida enquanto o servidor não responde
      }
    }, 12000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(
    () => () => {
      if (watchRef.current !== null) navigator.geolocation.clearWatch(watchRef.current);
    },
    []
  );

  const shareLocation = () => {
    if (!('geolocation' in navigator)) {
      setGpsStatus('unavailable');
      return;
    }
    setGpsStatus('requesting');
    if (watchRef.current !== null) navigator.geolocation.clearWatch(watchRef.current);
    watchRef.current = navigator.geolocation.watchPosition(
      (current) => {
        const next = {
          lat: Number(current.coords.latitude.toFixed(6)),
          lng: Number(current.coords.longitude.toFixed(6)),
        };
        setPosition(next);
        setGpsStatus('sharing');
        const myName = (user?.name || '').toLowerCase();
        const targets = shipmentsRef.current.filter(
          (item) => !item.courier || item.courier.toLowerCase().includes(myName)
        );
        targets.forEach((item) => {
          void api
            .post(`/courier/shipments/${encodeURIComponent(item.code)}/location`, {
              ...next,
              heading: current.coords.heading ?? undefined,
              speed:
                current.coords.speed !== null && current.coords.speed >= 0
                  ? Math.round(current.coords.speed * 3.6)
                  : undefined,
              accuracy: current.coords.accuracy ?? undefined,
            })
            .catch(() => undefined);
        });
      },
      (err) => {
        setGpsStatus(err.code === 1 ? 'denied' : 'unavailable');
      },
      { enableHighAccuracy: true, maximumAge: 8000, timeout: 15000 }
    );
  };

  const stopSharing = () => {
    if (watchRef.current !== null) {
      navigator.geolocation.clearWatch(watchRef.current);
      watchRef.current = null;
    }
    setGpsStatus('idle');
  };

  const codTotal = useMemo(
    () => shipments.reduce((sum, item) => sum + (item.codEnabled ? item.codValue : 0), 0),
    [shipments]
  );

  const checklistDone = checklist.filter((item) => item.done).length;

  const toggleChecklist = (label: string) => {
    setChecklist((prev) =>
      prev.map((item) => (item.label === label ? { ...item, done: !item.done } : item))
    );
  };

  const saveChecklist = async () => {
    setSavingChecklist(true);
    try {
      await api.post('/courier/checklist', { items: checklist });
      setToast('Checklist guardada. Boa ronda!');
    } catch (err) {
      setError(getErrorMessage(err, 'Não foi possível guardar a checklist.'));
    } finally {
      setSavingChecklist(false);
    }
  };

  const handleDelivered = (code: string) => {
    setShipments((prev) => prev.filter((item) => item.code !== code));
    setPodShipment(null);
    setToast(`${code} entregue com prova registada.`);
  };

  const handleFailed = (code: string) => {
    setFailShipment(null);
    setToast(`Tentativa registada para ${code}.`);
  };

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <div className="min-h-screen bg-light-surface">
      <div className="mx-auto flex min-h-screen w-full max-w-md flex-col bg-light-surface shadow-float">
        <header className="relative bg-brand-navy px-5 pb-6 pt-5 text-white">
          <div className="flex items-center justify-between">
            <BrandLogo variant="dark" compact />
            <button
              type="button"
              onClick={handleLogout}
              aria-label="Sair"
              className="grid h-9 w-9 place-items-center rounded-full bg-white/10 hover:bg-white/20"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>

          <div className="relative mt-5 flex items-center gap-3">
            <button
              type="button"
              onClick={() => setTab('perfil')}
              aria-label="Abrir perfil"
              className="rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-orange"
            >
              <UserAvatar
                name={user?.name}
                photo={user?.photo}
                className="h-12 w-12 rounded-full"
                fallbackClassName="bg-brand-orange font-display text-title-lg font-bold text-white"
              />
            </button>
            <div>
              <p className="text-[11px] uppercase tracking-wide text-light-inverse-primary">
                App do estafeta
              </p>
              <p className="font-display text-title-lg font-bold">Olá, {user?.name}</p>
              <p className="text-[11px] text-light-inverse-primary">
                {new Date().toLocaleDateString('pt-PT', {
                  weekday: 'long',
                  day: '2-digit',
                  month: 'long',
                })}
              </p>
            </div>
          </div>

          <div className="relative mt-4 grid grid-cols-3 gap-2">
            <div className="rounded-lg bg-white/10 p-2.5">
              <p className="text-[10px] uppercase tracking-wide text-light-inverse-primary">Na rota</p>
              <p className="font-display text-title-lg font-bold">{shipments.length}</p>
            </div>
            <div className="rounded-lg bg-white/10 p-2.5">
              <p className="text-[10px] uppercase tracking-wide text-light-inverse-primary">COD a cobrar</p>
              <p className="font-display text-title-md font-bold">{formatKz(codTotal)}</p>
            </div>
            <div className="rounded-lg bg-white/10 p-2.5">
              <p className="text-[10px] uppercase tracking-wide text-light-inverse-primary">Checklist</p>
              <p className="font-display text-title-lg font-bold">
                {checklistDone}/{checklist.length}
              </p>
            </div>
          </div>
        </header>

        {error && (
          <div className="mx-4 mt-3 flex items-start justify-between gap-2 rounded-md bg-light-error-container px-3 py-2 text-body-sm text-light-on-error-container">
            <span>{error}</span>
            <button type="button" onClick={() => setError('')} aria-label="Fechar aviso">
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        <main className="flex-1 px-4 py-4 pb-24">
          {loading ? (
            <div className="grid place-items-center py-20">
              <Loader2 className="h-6 w-6 animate-spin text-brand-orange" />
            </div>
          ) : (
            <>
              {tab === 'rota' && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h1 className="font-headline text-title-lg text-brand-navy">A minha rota</h1>
                    <span className="rounded-full bg-brand-orange-tint px-2.5 py-1 text-[11px] font-semibold text-light-secondary">
                      {shipments.length} parada(s)
                    </span>
                  </div>

                  {shipments.length > 0 && (
                    <div className="rounded-lg border border-light-outline-variant bg-white p-3">
                      <div className="mb-2 flex items-center justify-between gap-2">
                        <div>
                          <h2 className="font-headline text-title-md text-brand-navy">Mapa da rota</h2>
                          <p className="text-[11px] text-light-on-surface-variant">
                            Paradas e estafeta em tempo real.
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={gpsStatus === 'sharing' ? stopSharing : shareLocation}
                          disabled={gpsStatus === 'requesting'}
                          className={
                            gpsStatus === 'sharing'
                              ? 'inline-flex shrink-0 items-center gap-1.5 rounded-full bg-success-container px-2.5 py-1.5 text-[11px] font-semibold text-on-success-container'
                              : 'btn-primary shrink-0 rounded-full px-3 py-1.5 text-[11px]'
                          }
                        >
                          {gpsStatus === 'requesting' ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : gpsStatus === 'sharing' ? (
                            <LocateFixed className="h-3.5 w-3.5" />
                          ) : (
                            <Navigation className="h-3.5 w-3.5" />
                          )}
                          {gpsStatus === 'requesting'
                            ? 'A localizar…'
                            : gpsStatus === 'sharing'
                              ? 'Parar partilha'
                              : 'Partilhar GPS'}
                        </button>
                      </div>
                      <LiveMap height={260} shipments={shipments.map(toMapShipment)} self={position} />
                      {gpsStatus !== 'idle' && (
                        <p
                          className={`mt-2 text-[11px] ${
                            gpsStatus === 'denied' || gpsStatus === 'unavailable'
                              ? 'font-semibold text-light-error'
                              : 'text-light-on-surface-variant'
                          }`}
                        >
                          {gpsStatus === 'requesting' && 'A obter permissão e sinal GPS…'}
                          {gpsStatus === 'sharing' && 'Localização partilhada com o cliente e a central.'}
                          {gpsStatus === 'denied' &&
                            'Permissão de localização recusada. Active o GPS nas definições do navegador.'}
                          {gpsStatus === 'unavailable' &&
                            'GPS indisponível neste dispositivo. Toque em Partilhar GPS para tentar novamente.'}
                        </p>
                      )}
                    </div>
                  )}

                  {shipments.length === 0 ? (
                    <div className="rounded-lg border border-dashed border-light-outline-variant bg-white py-12 text-center">
                      <Package className="mx-auto h-8 w-8 text-light-outline" />
                      <p className="mt-2 text-body-sm text-light-on-surface-variant">
                        Sem encomendas atribuídas neste momento.
                      </p>
                    </div>
                  ) : (
                    shipments.map((shipment) => (
                      <article
                        key={shipment.code}
                        className="rounded-lg border border-light-outline-variant bg-white p-4"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <p className="font-mono text-mono-md font-bold text-brand-navy">
                            {shipment.code}
                          </p>
                          <StatusBadge statusIndex={shipment.statusIndex} label={shipment.status} />
                        </div>

                        <div className="mt-2">
                          <p className="font-label text-label-lg font-semibold text-brand-navy">
                            {shipment.receiver.name}
                          </p>
                          <p className="flex items-start gap-1.5 text-body-sm text-light-on-surface-variant">
                            <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-brand-orange" />
                            {shipment.receiver.address}
                            {locationFull(shipment.receiver)
                              ? ` · ${locationFull(shipment.receiver)}`
                              : `, ${shipment.receiver.city}`}
                          </p>
                        </div>

                        <div className="mt-2 flex flex-wrap gap-1.5">
                          {shipment.priority === 'urgent' && (
                            <span className="rounded-full bg-brand-orange-tint px-2 py-0.5 text-[11px] font-semibold text-light-secondary">
                              Urgente
                            </span>
                          )}
                          {shipment.codEnabled && (
                            <span className="rounded-full bg-warning-container px-2 py-0.5 text-[11px] font-semibold text-on-warning-container">
                              Cobrar {formatKz(shipment.codValue)}
                            </span>
                          )}
                          <span className="rounded-full bg-light-surface-container px-2 py-0.5 text-[11px] text-brand-navy">
                            {shipment.weightLabel}
                          </span>
                        </div>

                        <div className="mt-3 grid grid-cols-2 gap-2">
                          <a href={`tel:${shipment.receiver.phone}`} className="btn-outline px-3 py-2 text-label-md">
                            <Phone className="h-4 w-4" />
                            Ligar
                          </a>
                          <button
                            type="button"
                            onClick={() => setPodShipment(shipment)}
                            className="btn bg-success px-3 py-2 text-label-md text-white hover:bg-success/90"
                          >
                            <CheckCircle2 className="h-4 w-4" />
                            Entregar
                          </button>
                        </div>
                        <button
                          type="button"
                          onClick={() => setFailShipment(shipment)}
                          className="mt-2 inline-flex items-center gap-1 text-[11px] font-semibold text-light-on-surface-variant hover:text-light-error"
                        >
                          <XCircle className="h-3.5 w-3.5" />
                          Registar tentativa sem sucesso
                        </button>
                      </article>
                    ))
                  )}
                </div>
              )}

              {tab === 'checklist' && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h1 className="font-headline text-title-lg text-brand-navy">Checklist do turno</h1>
                    <span className="text-[11px] text-light-on-surface-variant">
                      {checklistAt ? new Date(checklistAt).toLocaleTimeString('pt-PT', { hour: '2-digit', minute: '2-digit' }) : ''}
                    </span>
                  </div>

                  <div className="rounded-lg border border-light-outline-variant bg-white p-4">
                    <p className="text-body-sm text-light-on-surface-variant">
                      Confirme os itens antes de sair para a rota. O registo fica guardado no painel.
                    </p>

                    <div className="mt-3 space-y-2">
                      {checklist.map((item) => (
                        <button
                          key={item.label}
                          type="button"
                          onClick={() => toggleChecklist(item.label)}
                          className={`flex w-full items-center justify-between gap-3 rounded-md border px-3 py-3 text-left transition-colors ${
                            item.done
                              ? 'border-success bg-success-container'
                              : 'border-light-outline-variant bg-white'
                          }`}
                        >
                          <span className="text-label-lg font-semibold text-brand-navy">{item.label}</span>
                          <span
                            className={`grid h-6 w-6 place-items-center rounded-full border ${
                              item.done
                                ? 'border-success bg-success text-white'
                                : 'border-light-outline-variant text-transparent'
                            }`}
                          >
                            <Check className="h-4 w-4" strokeWidth={3} />
                          </span>
                        </button>
                      ))}
                    </div>

                    <button
                      type="button"
                      onClick={saveChecklist}
                      disabled={savingChecklist}
                      className="btn-primary mt-4 w-full"
                    >
                      {savingChecklist && <Loader2 className="h-4 w-4 animate-spin" />}
                      Guardar checklist ({checklistDone}/{checklist.length})
                    </button>
                  </div>
                </div>
              )}

              {tab === 'perfil' && (
                <div className="space-y-3">
                  <div>
                    <h1 className="font-headline text-title-lg text-brand-navy">O meu perfil</h1>
                    <p className="text-body-sm text-light-on-surface-variant">
                      Complete os seus dados e adicione a foto para maior segurança.
                    </p>
                  </div>

                  <ProfileForm />

                  <div className="rounded-lg border border-light-outline-variant bg-white p-4">
                    <p className="text-body-sm text-light-on-surface-variant">
                      Turno com {shipments.length} entrega(s) por concluir e {formatKz(codTotal)} de COD a
                      cobrar.
                    </p>
                    <button
                      type="button"
                      onClick={() => setTab('rota')}
                      className="btn-outline mt-3 w-full"
                    >
                      <RouteIcon className="h-4 w-4" />
                      Voltar à rota
                    </button>
                  </div>

                  {user?.role !== 'agent' && (
                    <button type="button" onClick={() => navigate('/operacoes')} className="btn-ghost w-full">
                      Abrir painel operacional
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="btn w-full border border-light-outline-variant text-light-error hover:bg-light-error-container"
                  >
                    <LogOut className="h-4 w-4" />
                    Terminar sessão
                  </button>
                </div>
              )}
            </>
          )}
        </main>

        <nav className="fixed inset-x-0 bottom-0 z-30 mx-auto flex w-full max-w-md border-t border-light-outline-variant bg-white">
          {(
            [
              { key: 'rota', label: 'Rota', icon: RouteIcon },
              { key: 'checklist', label: 'Checklist', icon: ClipboardCheck },
              { key: 'perfil', label: 'Perfil', icon: User },
            ] as const
          ).map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => setTab(item.key)}
                className={`flex flex-1 flex-col items-center gap-0.5 py-2.5 text-[10px] font-semibold ${
                  tab === item.key ? 'text-brand-orange' : 'text-light-on-surface-variant'
                }`}
              >
                <Icon className="h-5 w-5" />
                {item.label}
              </button>
            );
          })}
        </nav>
      </div>

      {toast && (
        <div className="fixed inset-x-0 top-4 z-[70] mx-auto w-fit max-w-[90%] rounded-full bg-brand-navy px-4 py-2 text-label-md font-semibold text-white shadow-float">
          {toast}
        </div>
      )}

      {podShipment && (
        <PodModal shipment={podShipment} onClose={() => setPodShipment(null)} onDone={handleDelivered} />
      )}

      {failShipment && (
        <FailModal shipment={failShipment} onClose={() => setFailShipment(null)} onDone={handleFailed} />
      )}
    </div>
  );
};

const PodModal = ({
  shipment,
  onClose,
  onDone,
}: {
  shipment: Shipment;
  onClose: () => void;
  onDone: (code: string) => void;
}) => {
  const [receiver, setReceiver] = useState(shipment.receiver.name);
  const [code, setCode] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setSaving(true);
    setError('');
    try {
      await api.post(`/courier/shipments/${shipment.code}/pod`, { receiver, code });
      onDone(shipment.code);
    } catch (err) {
      setError(getErrorMessage(err, 'Não foi possível registar a entrega.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-end justify-center bg-brand-navy/50 p-0 backdrop-blur-sm sm:items-center sm:p-4">
      <form
        onSubmit={submit}
        className="w-full max-w-md rounded-t-2xl bg-white p-5 shadow-float sm:rounded-xl"
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="font-headline text-title-lg text-brand-navy">Prova de entrega</h2>
            <p className="font-mono text-body-sm text-light-on-surface-variant">{shipment.code}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar"
            className="grid h-8 w-8 place-items-center rounded-full bg-light-surface-container text-brand-navy"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {shipment.codEnabled && (
          <p className="mt-3 rounded-md bg-warning-container px-3 py-2 text-label-md font-semibold text-on-warning-container">
            Cobrar {formatKz(shipment.codValue)} ao recebedor.
          </p>
        )}

        <label className="mt-3 flex flex-col gap-1">
          <span className="font-label text-label-md text-brand-navy">Nome de quem recebe</span>
          <input
            required
            value={receiver}
            onChange={(event) => setReceiver(event.target.value)}
            className="field"
          />
        </label>
        <label className="mt-3 flex flex-col gap-1">
          <span className="font-label text-label-md text-brand-navy">Código / assinatura</span>
          <input
            required
            value={code}
            onChange={(event) => setCode(event.target.value)}
            placeholder="Ex.: #8841 ou iniciais"
            className="field font-mono"
          />
        </label>

        {error && (
          <p className="mt-3 rounded bg-light-error-container px-3 py-2 text-body-sm text-light-on-error-container">
            {error}
          </p>
        )}

        <button type="submit" disabled={saving} className="btn mt-4 w-full bg-success text-white hover:bg-success/90">
          {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />}
          Confirmar entrega
        </button>
      </form>
    </div>
  );
};

const FailModal = ({
  shipment,
  onClose,
  onDone,
}: {
  shipment: Shipment;
  onClose: () => void;
  onDone: (code: string) => void;
}) => {
  const [reason, setReason] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setSaving(true);
    setError('');
    try {
      await api.post(`/courier/shipments/${shipment.code}/failed`, { reason });
      onDone(shipment.code);
    } catch (err) {
      setError(getErrorMessage(err, 'Não foi possível registar a tentativa.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-end justify-center bg-brand-navy/50 p-0 backdrop-blur-sm sm:items-center sm:p-4">
      <form
        onSubmit={submit}
        className="w-full max-w-md rounded-t-2xl bg-white p-5 shadow-float sm:rounded-xl"
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="font-headline text-title-lg text-brand-navy">Tentativa sem sucesso</h2>
            <p className="font-mono text-body-sm text-light-on-surface-variant">{shipment.code}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar"
            className="grid h-8 w-8 place-items-center rounded-full bg-light-surface-container text-brand-navy"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <label className="mt-3 flex flex-col gap-1">
          <span className="font-label text-label-md text-brand-navy">Motivo</span>
          <textarea
            required
            rows={3}
            value={reason}
            onChange={(event) => setReason(event.target.value)}
            placeholder="Ex.: ninguém atendeu, morada não encontrada, telefone desligado."
            className="field resize-none"
          />
        </label>

        {error && (
          <p className="mt-3 rounded bg-light-error-container px-3 py-2 text-body-sm text-light-on-error-container">
            {error}
          </p>
        )}

        <button type="submit" disabled={saving} className="btn mt-4 w-full bg-light-error text-white hover:bg-light-error/90">
          {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <XCircle className="h-4 w-4" />}
          Registar tentativa
        </button>
      </form>
    </div>
  );
};

export default Courier;
