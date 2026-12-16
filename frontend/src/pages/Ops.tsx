import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  ClipboardList,
  Clock,
  Image as ImageIcon,
  LayoutDashboard,
  Loader2,
  LogOut,
  Package,
  Plus,
  Route as RouteIcon,
  Scale,
  Search,
  Settings,
  Smartphone,
  Truck,
  User,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import api, { getErrorMessage } from '../services/api';
import { useAuth } from '../services/auth';
import BrandLogo from '../components/BrandLogo';
import StatusBadge from '../components/StatusBadge';
import LiveMap, { type MapShipment } from '../components/LiveMap';
import ProfileForm from '../components/ProfileForm';
import UserAvatar from '../components/UserAvatar';
import {
  OpsOperatorsPanel,
  OpsRoutesPanel,
  OpsSettingsPanel,
} from '../components/OpsAdminPanels';
import { OpsSiteItemsPanel } from '../components/OpsSiteItemsPanel';
import { STATUS_FLOW } from '../data/site';
import { formatKz } from '../data/tariffs';
import { locationLabel, type GeoPoint, type LiveLocation } from '../utils/geo';

interface Shipment {
  code: string;
  service: string;
  routeLabel: string;
  status: string;
  statusIndex: number;
  weightLabel: string;
  receiver: {
    name: string;
    phone: string;
    city: string;
    province?: string;
    municipality?: string;
    neighborhood?: string;
  };
  sender: {
    name: string;
    phone: string;
    city: string;
    province?: string;
    municipality?: string;
    neighborhood?: string;
  };
  priority: 'normal' | 'urgent';
  paymentMethod: string;
  codEnabled: boolean;
  codValue: number;
  fee: { total: number; underQuote: boolean };
  courier?: string;
  zone?: string;
  manifestCode?: string;
  originGeo?: GeoPoint;
  destinationGeo?: GeoPoint;
  live?: LiveLocation;
  timeline: { label: string; at: string | null; done: boolean; note?: string }[];
  createdAt: string;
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
  destinationLabel: locationLabel(item.receiver),
});

interface Manifest {
  id: string;
  code: string;
  route: string;
  shipmentCodes: string[];
  signedBy: string;
  receivedBy: string;
  status: string;
  dispatchAt: string;
  eta: string;
  createdAt: string;
}

interface Incident {
  id: string;
  shipmentCode: string;
  type: string;
  description: string;
  status: 'aberto' | 'resolvido';
  declaredValue: number;
  createdAt: string;
  resolvedAt?: string;
}

interface Reconciliation {
  received: number;
  delivered: number;
  inTransit: number;
  pending: number;
  returned: number;
  revenue: number;
  codReceived: number;
  codToStores: number;
  difference: number;
}

interface StaffMember {
  id: string;
  name: string;
  role: string;
}

const roleLabels: Record<string, string> = {
  admin: 'TI / Administrador',
  operator: 'Operador',
  agent: 'Estafeta',
};

type Tab =
  | 'visao'
  | 'encomendas'
  | 'manifestos'
  | 'reconciliacao'
  | 'incidentes'
  | 'rotas'
  | 'itens'
  | 'configuracoes'
  | 'operadores'
  | 'perfil';

const NAV: { key: Tab; label: string; icon: typeof LayoutDashboard; adminOnly?: boolean }[] = [
  { key: 'visao', label: 'Visão geral', icon: LayoutDashboard },
  { key: 'encomendas', label: 'Encomendas', icon: Package },
  { key: 'manifestos', label: 'Manifestos', icon: ClipboardList },
  { key: 'reconciliacao', label: 'Reconciliação', icon: Scale },
  { key: 'incidentes', label: 'Incidentes', icon: AlertTriangle },
  { key: 'rotas', label: 'Rotas & Tarifas', icon: RouteIcon },
  { key: 'itens', label: 'Itens do site', icon: ImageIcon, adminOnly: true },
  { key: 'configuracoes', label: 'Configurações', icon: Settings, adminOnly: true },
  { key: 'operadores', label: 'Operadores', icon: Users, adminOnly: true },
  { key: 'perfil', label: 'Perfil', icon: User },
];

const formatDateTime = (iso: string) =>
  new Date(iso).toLocaleString('pt-PT', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });

const Ops = () => {
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const navItems = NAV.filter((item) => !item.adminOnly || user?.role === 'admin');

  const [tab, setTab] = useState<Tab>('visao');
  const [shipments, setShipments] = useState<Shipment[]>([]);
  const [manifests, setManifests] = useState<Manifest[]>([]);
  const [staff, setStaff] = useState<StaffMember[]>([]);
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [recon, setRecon] = useState<Reconciliation | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<number | 'all'>('all');
  const [manage, setManage] = useState<Shipment | null>(null);

  const [route, setRoute] = useState('Huambo → Luanda');
  const [signedBy, setSignedBy] = useState('');
  const [receivedBy, setReceivedBy] = useState('');
  const [selectedCodes, setSelectedCodes] = useState<string[]>([]);
  const [creatingManifest, setCreatingManifest] = useState(false);

  const [incCode, setIncCode] = useState('');
  const [incType, setIncType] = useState('Avaria');
  const [incDescription, setIncDescription] = useState('');
  const [incValue, setIncValue] = useState('0');
  const [creatingIncident, setCreatingIncident] = useState(false);

  const refreshStaff = async () => {
    try {
      const { data } = await api.get<{ staff: StaffMember[] }>('/ops/staff');
      setStaff(data.staff);
    } catch {
      // mantém a lista de equipa conhecida
    }
  };

  const loadAll = async () => {
    const [shipmentsRes, manifestsRes, reconRes, incidentsRes, staffRes] = await Promise.all([
      api.get<{ shipments: Shipment[] }>('/ops/shipments'),
      api.get<{ manifests: Manifest[] }>('/ops/manifests'),
      api.get<Reconciliation>('/ops/reconciliation'),
      api.get<{ incidents: Incident[] }>('/ops/incidents'),
      api.get<{ staff: StaffMember[] }>('/ops/staff'),
    ]);
    setShipments(shipmentsRes.data.shipments);
    setManifests(manifestsRes.data.manifests);
    setRecon(reconRes.data);
    setIncidents(incidentsRes.data.incidents);
    setStaff(staffRes.data.staff);
  };

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        await loadAll();
      } catch (err) {
        if (active) setError(getErrorMessage(err, 'Não foi possível carregar o painel operacional.'));
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const timer = window.setInterval(async () => {
      try {
        const { data } = await api.get<{ shipments: Shipment[] }>('/ops/shipments');
        setShipments(data.shipments);
        setManage((prev) =>
          prev ? data.shipments.find((item) => item.code === prev.code) ?? prev : prev
        );
      } catch {
        // mantém os últimos dados enquanto o servidor não responde
      }
    }, 12000);
    return () => window.clearInterval(timer);
  }, []);

  const filtered = useMemo(() => {
    const value = query.trim().toLowerCase();
    return shipments.filter((item) => {
      if (statusFilter !== 'all' && item.statusIndex !== statusFilter) return false;
      if (!value) return true;
      return (
        item.code.toLowerCase().includes(value) ||
        item.receiver.name.toLowerCase().includes(value) ||
        item.sender.name.toLowerCase().includes(value) ||
        item.routeLabel.toLowerCase().includes(value)
      );
    });
  }, [shipments, query, statusFilter]);

  const openIncidents = incidents.filter((item) => item.status === 'aberto');

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const handleCreateManifest = async (event: React.FormEvent) => {
    event.preventDefault();
    if (selectedCodes.length === 0) {
      setError('Seleccione pelo menos uma encomenda para o manifesto.');
      return;
    }
    setCreatingManifest(true);
    setError('');
    try {
      const { data } = await api.post<{ manifest: Manifest }>('/ops/manifests', {
        route,
        shipmentCodes: selectedCodes,
        signedBy,
        receivedBy,
      });
      setManifests((prev) => [data.manifest, ...prev]);
      setSelectedCodes([]);
      setSignedBy('');
      setReceivedBy('');
      await loadAll();
    } catch (err) {
      setError(getErrorMessage(err, 'Não foi possível criar o manifesto.'));
    } finally {
      setCreatingManifest(false);
    }
  };

  const handleCreateIncident = async (event: React.FormEvent) => {
    event.preventDefault();
    setCreatingIncident(true);
    setError('');
    try {
      const { data } = await api.post<{ incident: Incident }>('/ops/incidents', {
        shipmentCode: incCode,
        type: incType,
        description: incDescription,
        declaredValue: Number(incValue) || 0,
      });
      setIncidents((prev) => [data.incident, ...prev]);
      setIncCode('');
      setIncDescription('');
      setIncValue('0');
    } catch (err) {
      setError(getErrorMessage(err, 'Não foi possível registar o incidente.'));
    } finally {
      setCreatingIncident(false);
    }
  };

  const handleResolve = async (id: string) => {
    try {
      const { data } = await api.patch<{ incident: Incident }>(`/ops/incidents/${id}/resolve`);
      setIncidents((prev) => prev.map((item) => (item.id === id ? data.incident : item)));
    } catch (err) {
      setError(getErrorMessage(err, 'Não foi possível resolver o incidente.'));
    }
  };

  const handleShipmentUpdated = (updated: Shipment) => {
    setShipments((prev) => prev.map((item) => (item.code === updated.code ? updated : item)));
    setManage(null);
  };

  return (
    <div className="min-h-screen bg-light-surface">
      <header className="sticky top-0 z-40 border-b border-light-outline-variant bg-light-surface-container-lowest">
        <div className="container-page flex h-16 items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <BrandLogo compact />
            <span className="hidden rounded-full bg-brand-navy px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wide text-white sm:inline">
              Operações
            </span>
            <Link
              to="/estafeta"
              className="hidden items-center gap-1.5 rounded-full border border-light-outline-variant px-2.5 py-1 text-[11px] font-semibold text-brand-navy hover:border-brand-orange md:inline-flex"
            >
              <Smartphone className="h-3.5 w-3.5 text-brand-orange" />
              App estafeta
            </Link>
          </div>
          <div className="flex items-center gap-3">
            <div className="hidden text-right sm:block">
              <p className="font-label text-label-md font-semibold text-brand-navy">{user?.name}</p>
              <p className="text-[11px] text-light-on-surface-variant">
                {roleLabels[user?.role || ''] || user?.role}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setTab('perfil')}
              aria-label="Abrir perfil"
              className="rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-orange"
            >
              <UserAvatar
                name={user?.name}
                photo={user?.photo}
                className="h-9 w-9 rounded-full"
                fallbackClassName="bg-brand-orange font-label text-label-md font-bold text-white"
              />
            </button>
            <button type="button" onClick={handleLogout} className="btn-ghost px-2" aria-label="Sair">
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </header>

      <div className="container-page grid gap-6 py-6 lg:grid-cols-[220px_1fr]">
        <aside className="hidden lg:block">
          <nav className="sticky top-24 space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => setTab(item.key)}
                  className={`flex w-full items-center justify-between gap-2 rounded-md px-3 py-2.5 text-label-md font-semibold transition-colors ${
                    tab === item.key
                      ? 'bg-brand-navy text-white'
                      : 'text-light-on-surface-variant hover:bg-light-surface-container hover:text-brand-navy'
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <Icon className="h-4 w-4" />
                    {item.label}
                  </span>
                  {item.key === 'incidentes' && openIncidents.length > 0 && (
                    <span className="rounded-full bg-light-error px-1.5 text-[10px] font-bold text-white">
                      {openIncidents.length}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </aside>

        <main className="min-w-0">
          <div className="no-scrollbar mb-4 flex gap-2 overflow-x-auto lg:hidden">
            {navItems.map((item) => (
              <button
                key={item.key}
                type="button"
                onClick={() => setTab(item.key)}
                className={`flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-label-sm font-semibold ${
                  tab === item.key
                    ? 'bg-brand-navy text-white'
                    : 'border border-light-outline-variant bg-white text-light-on-surface-variant'
                }`}
              >
                <item.icon className="h-3.5 w-3.5" />
                {item.label}
              </button>
            ))}
          </div>

          {error && (
            <div className="mb-4 flex items-start justify-between gap-3 rounded-md bg-light-error-container px-3 py-2 text-body-sm text-light-on-error-container">
              <span>{error}</span>
              <button type="button" onClick={() => setError('')} aria-label="Fechar aviso">
                <X className="h-4 w-4" />
              </button>
            </div>
          )}

          {loading ? (
            <div className="grid place-items-center rounded-lg border border-light-outline-variant bg-white py-20">
              <Loader2 className="h-6 w-6 animate-spin text-brand-orange" />
            </div>
          ) : (
            <>
              {tab === 'visao' && (
                <div className="space-y-5">
                  <div>
                    <p className="text-body-sm text-light-on-surface-variant">
                      Base Huambo · {new Date().toLocaleDateString('pt-PT', { day: '2-digit', month: 'long' })}
                    </p>
                    <h1 className="font-display text-headline-lg font-bold text-brand-navy">
                      Painel operacional
                    </h1>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                    <Metric label="Recebidas" value={String(recon?.received ?? 0)} icon={Package} tone="navy" />
                    <Metric label="Em trânsito" value={String(recon?.inTransit ?? 0)} icon={Truck} tone="orange" />
                    <Metric
                      label="Entregues"
                      value={String(recon?.delivered ?? 0)}
                      icon={CheckCircle2}
                      tone="success"
                    />
                    <Metric label="Pendentes" value={String(recon?.pending ?? 0)} icon={Clock} tone="slate" />
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                    <Metric label="Receita total" value={formatKz(recon?.revenue ?? 0)} icon={Wallet} tone="navy" />
                    <Metric
                      label="COD recebido"
                      value={formatKz(recon?.codReceived ?? 0)}
                      icon={Scale}
                      tone="orange"
                    />
                    <Metric
                      label="A devolver às lojas"
                      value={formatKz(recon?.codToStores ?? 0)}
                      icon={ArrowRight}
                      tone="slate"
                    />
                    <Metric
                      label="Incidentes abertos"
                      value={String(openIncidents.length)}
                      icon={AlertTriangle}
                      tone="danger"
                    />
                  </div>

                  <Panel
                    title="Mapa operacional ao vivo"
                    action={
                      <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-light-on-surface-variant">
                        <span className="inline-block h-1.5 w-1.5 rounded-full bg-success" />
                        Actualização automática
                      </span>
                    }
                  >
                    <LiveMap
                      height={320}
                      shipments={shipments
                        .filter((item) => item.statusIndex < 7)
                        .map(toMapShipment)}
                    />
                  </Panel>

                  <Panel
                    title="Encomendas recentes"
                    action={
                      <button type="button" onClick={() => setTab('encomendas')} className="link-soft">
                        Gerir todas
                      </button>
                    }
                  >
                    <ShipmentsTable shipments={shipments.slice(0, 6)} onManage={setManage} />
                  </Panel>
                </div>
              )}

              {tab === 'encomendas' && (
                <div className="space-y-4">
                  <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
                    <div>
                      <h1 className="font-display text-headline-lg font-bold text-brand-navy">Encomendas</h1>
                      <p className="text-body-sm text-light-on-surface-variant">
                        {shipments.length} registo(s) no sistema.
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-col gap-2 rounded-lg border border-light-outline-variant bg-white p-3 sm:flex-row">
                    <div className="relative flex-1">
                      <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-light-on-surface-variant" />
                      <input
                        value={query}
                        onChange={(event) => setQuery(event.target.value)}
                        placeholder="Pesquisar código, remetente, destinatário ou rota"
                        className="field field-icon"
                      />
                    </div>
                    <select
                      value={statusFilter}
                      onChange={(event) =>
                        setStatusFilter(event.target.value === 'all' ? 'all' : Number(event.target.value))
                      }
                      className="field sm:w-56"
                    >
                      <option value="all">Todos os estados</option>
                      {STATUS_FLOW.map((label, index) => (
                        <option key={label} value={index}>
                          {index + 1}. {label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <Panel title={`Resultados (${filtered.length})`}>
                    <ShipmentsTable shipments={filtered} onManage={setManage} />
                  </Panel>
                </div>
              )}

              {tab === 'manifestos' && (
                <div className="space-y-4">
                  <h1 className="font-display text-headline-lg font-bold text-brand-navy">Manifestos</h1>

                  <form
                    onSubmit={handleCreateManifest}
                    className="space-y-3 rounded-lg border border-light-outline-variant bg-white p-4"
                  >
                    <div className="flex items-center gap-2">
                      <ClipboardList className="h-5 w-5 text-brand-orange" />
                      <h2 className="font-headline text-title-md text-brand-navy">Novo manifesto</h2>
                    </div>
                    <div className="grid gap-3 sm:grid-cols-3">
                      <label className="flex flex-col gap-1">
                        <span className="font-label text-label-md text-brand-navy">Rota</span>
                        <input
                          required
                          value={route}
                          onChange={(event) => setRoute(event.target.value)}
                          className="field"
                        />
                      </label>
                      <label className="flex flex-col gap-1">
                        <span className="font-label text-label-md text-brand-navy">Assinado por</span>
                        <input
                          required
                          value={signedBy}
                          onChange={(event) => setSignedBy(event.target.value)}
                          placeholder="Responsável na base"
                          className="field"
                        />
                      </label>
                      <label className="flex flex-col gap-1">
                        <span className="font-label text-label-md text-brand-navy">Recebido por</span>
                        <input
                          required
                          value={receivedBy}
                          onChange={(event) => setReceivedBy(event.target.value)}
                          placeholder="Motorista / transportador"
                          className="field"
                        />
                      </label>
                    </div>

                    <div>
                      <p className="mb-1.5 font-label text-label-md text-brand-navy">
                        Encomendas a incluir ({selectedCodes.length} seleccionada(s))
                      </p>
                      <div className="max-h-52 space-y-1 overflow-y-auto rounded border border-light-outline-variant p-2">
                        {shipments.map((item) => (
                          <label
                            key={item.code}
                            className="flex cursor-pointer items-center gap-2 rounded px-2 py-1.5 hover:bg-light-surface-container-low"
                          >
                            <input
                              type="checkbox"
                              checked={selectedCodes.includes(item.code)}
                              onChange={(event) =>
                                setSelectedCodes((prev) =>
                                  event.target.checked
                                    ? [...prev, item.code]
                                    : prev.filter((code) => code !== item.code)
                                )
                              }
                              className="h-4 w-4 rounded border-light-outline text-brand-orange focus:ring-brand-orange"
                            />
                            <span className="font-mono text-mono-sm text-brand-navy">{item.code}</span>
                            <span className="truncate text-body-sm text-light-on-surface-variant">
                              {item.receiver.name} · {item.routeLabel}
                            </span>
                          </label>
                        ))}
                      </div>
                    </div>

                    <div className="flex justify-end">
                      <button type="submit" disabled={creatingManifest} className="btn-primary">
                        {creatingManifest ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <Plus className="h-4 w-4" />
                        )}
                        Criar manifesto
                      </button>
                    </div>
                  </form>

                  <Panel title={`Manifestos (${manifests.length})`}>
                    {manifests.length === 0 ? (
                      <p className="text-body-sm text-light-on-surface-variant">
                        Ainda não existem manifestos registados.
                      </p>
                    ) : (
                      <div className="space-y-3">
                        {manifests.map((manifest) => (
                          <div
                            key={manifest.id}
                            className="rounded-md border border-light-outline-variant p-3"
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div>
                                <p className="font-mono text-mono-md font-bold text-brand-navy">
                                  {manifest.code}
                                </p>
                                <p className="text-body-sm text-light-on-surface-variant">
                                  {manifest.route} · {manifest.shipmentCodes.length} encomenda(s)
                                </p>
                              </div>
                              <span className="rounded-full bg-brand-orange-tint px-2.5 py-1 text-label-sm font-semibold text-light-secondary">
                                {manifest.status}
                              </span>
                            </div>
                            <div className="mt-2 grid gap-1 text-[11px] text-light-on-surface-variant sm:grid-cols-3">
                              <p>Assinado: {manifest.signedBy}</p>
                              <p>Recebido: {manifest.receivedBy}</p>
                              <p>Expedição: {formatDateTime(manifest.dispatchAt)}</p>
                            </div>
                            <p className="mt-1 font-mono text-[11px] text-brand-navy">
                              {manifest.shipmentCodes.join(' · ')}
                            </p>
                          </div>
                        ))}
                      </div>
                    )}
                  </Panel>
                </div>
              )}

              {tab === 'reconciliacao' && (
                <div className="space-y-4">
                  <h1 className="font-display text-headline-lg font-bold text-brand-navy">Reconciliação</h1>

                  <div className="overflow-hidden rounded-xl bg-brand-navy p-6 text-white">
                    <p className="text-label-md uppercase tracking-wide text-light-inverse-primary">
                      Diferença de caixa
                    </p>
                    <p className="mt-1 font-display text-display-md-mobile font-bold lg:text-display-md">
                      {formatKz(recon?.difference ?? 0)}
                    </p>
                    <p className="mt-1 text-body-sm text-light-inverse-primary">
                      CODs conferidos e conciliados com as lojas.
                    </p>
                    <div className="mt-5 grid gap-3 sm:grid-cols-3">
                      <div className="rounded-lg bg-white/5 p-3">
                        <p className="text-[11px] uppercase text-light-inverse-primary">COD recebido</p>
                        <p className="font-mono text-mono-md">{formatKz(recon?.codReceived ?? 0)}</p>
                      </div>
                      <div className="rounded-lg bg-white/5 p-3">
                        <p className="text-[11px] uppercase text-light-inverse-primary">A transferir às lojas</p>
                        <p className="font-mono text-mono-md">{formatKz(recon?.codToStores ?? 0)}</p>
                      </div>
                      <div className="rounded-lg bg-white/5 p-3">
                        <p className="text-[11px] uppercase text-light-inverse-primary">Receita de serviços</p>
                        <p className="font-mono text-mono-md">{formatKz(recon?.revenue ?? 0)}</p>
                      </div>
                    </div>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                    <Metric label="Recebidas" value={String(recon?.received ?? 0)} icon={Package} tone="navy" />
                    <Metric label="Entregues" value={String(recon?.delivered ?? 0)} icon={CheckCircle2} tone="success" />
                    <Metric label="Pendentes" value={String(recon?.pending ?? 0)} icon={Clock} tone="slate" />
                    <Metric label="Devolvidas" value={String(recon?.returned ?? 0)} icon={ArrowRight} tone="orange" />
                  </div>

                  <Panel title="COD por encomenda">
                    <div className="overflow-x-auto">
                      <table className="table-shell min-w-[560px]">
                        <thead>
                          <tr>
                            <th>Código</th>
                            <th>Destinatário</th>
                            <th>Cobrado</th>
                            <th>Tarifa</th>
                            <th>Devolver à loja</th>
                          </tr>
                        </thead>
                        <tbody>
                          {shipments.filter((item) => item.codEnabled).length === 0 ? (
                            <tr>
                              <td colSpan={5} className="py-6 text-center text-light-on-surface-variant">
                                Sem encomendas COD registadas.
                              </td>
                            </tr>
                          ) : (
                            shipments
                              .filter((item) => item.codEnabled)
                              .map((item) => (
                                <tr key={item.code}>
                                  <td className="font-mono font-semibold text-brand-navy">{item.code}</td>
                                  <td>{item.receiver.name}</td>
                                  <td>{formatKz(item.codValue)}</td>
                                  <td>{formatKz(item.fee.total)}</td>
                                  <td className="font-semibold text-brand-navy">
                                    {formatKz(Math.max(0, item.codValue - item.fee.total))}
                                  </td>
                                </tr>
                              ))
                          )}
                        </tbody>
                      </table>
                    </div>
                  </Panel>
                </div>
              )}

              {tab === 'incidentes' && (
                <div className="space-y-4">
                  <h1 className="font-display text-headline-lg font-bold text-brand-navy">Incidentes</h1>

                  <form
                    onSubmit={handleCreateIncident}
                    className="grid gap-3 rounded-lg border border-light-outline-variant bg-white p-4 sm:grid-cols-2"
                  >
                    <div className="flex items-center gap-2 sm:col-span-2">
                      <AlertTriangle className="h-5 w-5 text-light-error" />
                      <h2 className="font-headline text-title-md text-brand-navy">Registar incidente</h2>
                    </div>
                    <label className="flex flex-col gap-1">
                      <span className="font-label text-label-md text-brand-navy">Código da encomenda</span>
                      <input
                        required
                        value={incCode}
                        onChange={(event) => setIncCode(event.target.value.toUpperCase())}
                        placeholder="TCE-2026-0000"
                        className="field font-mono"
                      />
                    </label>
                    <label className="flex flex-col gap-1">
                      <span className="font-label text-label-md text-brand-navy">Tipo</span>
                      <select
                        value={incType}
                        onChange={(event) => setIncType(event.target.value)}
                        className="field"
                      >
                        <option>Avaria</option>
                        <option>Extravio</option>
                        <option>Tentativa sem sucesso</option>
                        <option>Atraso</option>
                        <option>Outro</option>
                      </select>
                    </label>
                    <label className="flex flex-col gap-1 sm:col-span-2">
                      <span className="font-label text-label-md text-brand-navy">Descrição</span>
                      <textarea
                        required
                        rows={2}
                        value={incDescription}
                        onChange={(event) => setIncDescription(event.target.value)}
                        className="field resize-none"
                      />
                    </label>
                    <label className="flex flex-col gap-1">
                      <span className="font-label text-label-md text-brand-navy">Valor declarado (Kz)</span>
                      <input
                        type="number"
                        min={0}
                        value={incValue}
                        onChange={(event) => setIncValue(event.target.value)}
                        className="field font-mono"
                      />
                    </label>
                    <div className="flex items-end justify-end">
                      <button type="submit" disabled={creatingIncident} className="btn-primary">
                        {creatingIncident && <Loader2 className="h-4 w-4 animate-spin" />}
                        Registar incidente
                      </button>
                    </div>
                  </form>

                  <Panel title={`Incidentes (${incidents.length})`}>
                    {incidents.length === 0 ? (
                      <p className="text-body-sm text-light-on-surface-variant">
                        Sem incidentes registados.
                      </p>
                    ) : (
                      <div className="space-y-2">
                        {incidents.map((incident) => (
                          <div
                            key={incident.id}
                            className="flex flex-wrap items-start justify-between gap-3 rounded-md border border-light-outline-variant p-3"
                          >
                            <div>
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="font-mono text-mono-sm font-bold text-brand-navy">
                                  {incident.shipmentCode}
                                </span>
                                <span className="rounded-full bg-light-surface-container px-2 py-0.5 text-[11px] font-semibold text-brand-navy">
                                  {incident.type}
                                </span>
                                <span
                                  className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                                    incident.status === 'aberto'
                                      ? 'bg-light-error-container text-light-on-error-container'
                                      : 'bg-success-container text-on-success-container'
                                  }`}
                                >
                                  {incident.status}
                                </span>
                              </div>
                              <p className="mt-1 text-body-sm text-light-on-surface-variant">
                                {incident.description}
                              </p>
                              <p className="text-[11px] text-light-on-surface-variant">
                                {formatDateTime(incident.createdAt)}
                                {incident.declaredValue > 0 && ` · declarado ${formatKz(incident.declaredValue)}`}
                              </p>
                            </div>
                            {incident.status === 'aberto' && (
                              <button
                                type="button"
                                onClick={() => handleResolve(incident.id)}
                                className="btn-outline px-3 py-1.5 text-label-md"
                              >
                                <CheckCircle2 className="h-4 w-4" />
                                Resolver
                              </button>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </Panel>
                </div>
              )}

              {tab === 'rotas' && <OpsRoutesPanel />}

              {tab === 'itens' && user?.role === 'admin' && <OpsSiteItemsPanel />}

              {tab === 'configuracoes' && user?.role === 'admin' && <OpsSettingsPanel />}

              {tab === 'operadores' && user?.role === 'admin' && (
                <OpsOperatorsPanel onChanged={refreshStaff} />
              )}

              {tab === 'perfil' && (
                <div className="max-w-2xl space-y-4">
                  <div>
                    <h1 className="font-display text-headline-lg font-bold text-brand-navy">O meu perfil</h1>
                    <p className="text-body-sm text-light-on-surface-variant">
                      Complete os dados do utilizador e adicione a sua foto para maior segurança.
                    </p>
                  </div>
                  <ProfileForm />
                </div>
              )}
            </>
          )}
        </main>
      </div>

      {manage && (
        <ManageShipmentModal
          shipment={manage}
          staff={staff}
          onClose={() => setManage(null)}
          onUpdated={handleShipmentUpdated}
          onError={setError}
        />
      )}
    </div>
  );
};

const Metric = ({
  label,
  value,
  icon: Icon,
  tone,
}: {
  label: string;
  value: string;
  icon: typeof LayoutDashboard;
  tone: 'navy' | 'orange' | 'success' | 'slate' | 'danger';
}) => {
  const tones = {
    navy: 'bg-brand-navy text-white',
    orange: 'bg-brand-orange-tint text-light-secondary',
    success: 'bg-success-container text-on-success-container',
    slate: 'bg-light-surface-container text-brand-navy',
    danger: 'bg-light-error-container text-light-on-error-container',
  } as const;
  return (
    <div className="rounded-lg border border-light-outline-variant bg-white p-4">
      <div className="flex items-center justify-between">
        <p className="text-[11px] uppercase tracking-wide text-light-on-surface-variant">{label}</p>
        <span className={`grid h-8 w-8 place-items-center rounded ${tones[tone]}`}>
          <Icon className="h-4 w-4" />
        </span>
      </div>
      <p className="mt-2 font-display text-title-lg font-bold text-brand-navy">{value}</p>
    </div>
  );
};

const Panel = ({
  title,
  action,
  children,
}: {
  title: string;
  action?: React.ReactNode;
  children: React.ReactNode;
}) => (
  <section className="rounded-lg border border-light-outline-variant bg-white p-4">
    <div className="mb-3 flex items-center justify-between gap-3">
      <h2 className="font-headline text-title-md text-brand-navy">{title}</h2>
      {action}
    </div>
    {children}
  </section>
);

const ShipmentsTable = ({
  shipments,
  onManage,
}: {
  shipments: Shipment[];
  onManage: (shipment: Shipment) => void;
}) => (
  <div className="overflow-x-auto">
    <table className="table-shell min-w-[820px]">
      <thead>
        <tr>
          <th>Código</th>
          <th>Remetente → Destinatário</th>
          <th>Rota</th>
          <th>Estafeta</th>
          <th>Estado</th>
          <th>Serviço</th>
          <th />
        </tr>
      </thead>
      <tbody>
        {shipments.map((item) => (
          <tr key={item.code}>
            <td>
              <p className="font-mono font-semibold text-brand-navy">{item.code}</p>
              <p className="text-[11px] text-light-on-surface-variant">{formatDateTime(item.createdAt)}</p>
            </td>
            <td>
              <p className="font-medium text-brand-navy">{item.receiver.name}</p>
              <p className="text-[11px] text-light-on-surface-variant">
                {locationLabel(item.sender)} → {locationLabel(item.receiver)}
              </p>
            </td>
            <td className="text-light-on-surface-variant">{item.routeLabel}</td>
            <td className="text-light-on-surface-variant">{item.courier || '—'}</td>
            <td>
              <StatusBadge statusIndex={item.statusIndex} label={item.status} />
            </td>
            <td className="font-mono text-brand-navy">
              {item.fee.underQuote ? 'Orçamento' : formatKz(item.fee.total)}
            </td>
            <td>
              <button
                type="button"
                onClick={() => onManage(item)}
                className="link-soft inline-flex items-center gap-1"
              >
                Gerir <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  </div>
);

const ManageShipmentModal = ({
  shipment,
  staff,
  onClose,
  onUpdated,
  onError,
}: {
  shipment: Shipment;
  staff: StaffMember[];
  onClose: () => void;
  onUpdated: (shipment: Shipment) => void;
  onError: (message: string) => void;
}) => {
  const [courier, setCourier] = useState(shipment.courier || staff[0]?.name || '');
  const [zone, setZone] = useState(shipment.zone || 'Zona A');
  const [statusIndex, setStatusIndex] = useState(shipment.statusIndex);
  const [saving, setSaving] = useState(false);

  const assign = async () => {
    setSaving(true);
    onError('');
    try {
      const { data } = await api.patch<{ shipment: Shipment }>(
        `/ops/shipments/${shipment.code}/assign`,
        { courier, zone }
      );
      onUpdated(data.shipment);
    } catch (err) {
      onError(getErrorMessage(err, 'Não foi possível atribuir o estafeta.'));
    } finally {
      setSaving(false);
    }
  };

  const saveStatus = async () => {
    setSaving(true);
    onError('');
    try {
      const { data } = await api.patch<{ shipment: Shipment }>(
        `/ops/shipments/${shipment.code}/status`,
        { statusIndex }
      );
      onUpdated(data.shipment);
    } catch (err) {
      onError(getErrorMessage(err, 'Não foi possível actualizar o estado.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-brand-navy/50 p-4 backdrop-blur-sm">
      <div className="my-6 w-full max-w-md rounded-xl bg-white p-5 shadow-float">
        <div className="flex items-start justify-between gap-3 border-b border-light-outline-variant pb-3">
          <div>
            <p className="font-mono text-title-lg font-bold text-brand-navy">{shipment.code}</p>
            <p className="text-body-sm text-light-on-surface-variant">
              {shipment.receiver.name} · {shipment.routeLabel}
            </p>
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

        <div className="mt-3">
          <LiveMap height={210} focusCode={shipment.code} shipments={[toMapShipment(shipment)]} />
        </div>

        <div className="mt-4 space-y-4">
          <div>
            <p className="mb-2 font-label text-label-md font-semibold uppercase tracking-wide text-light-on-surface-variant">
              Atribuir estafeta
            </p>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <div>
                <input
                  list="ops-staff-list"
                  required
                  value={courier}
                  onChange={(event) => setCourier(event.target.value)}
                  placeholder="Estafeta ou transportador"
                  className="field"
                />
                <datalist id="ops-staff-list">
                  {staff.map((member) => (
                    <option key={member.id} value={member.name} />
                  ))}
                </datalist>
              </div>
              <select value={zone} onChange={(event) => setZone(event.target.value)} className="field">
                <option>Zona A</option>
                <option>Zona B</option>
                <option>Zona C</option>
              </select>
            </div>
            <button
              type="button"
              onClick={assign}
              disabled={saving}
              className="btn-primary mt-2 w-full"
            >
              {saving && <Loader2 className="h-4 w-4 animate-spin" />}
              Guardar e pôr em distribuição
            </button>
          </div>

          <div className="border-t border-light-outline-variant pt-4">
            <p className="mb-2 font-label text-label-md font-semibold uppercase tracking-wide text-light-on-surface-variant">
              Actualizar estado
            </p>
            <select
              value={statusIndex}
              onChange={(event) => setStatusIndex(Number(event.target.value))}
              className="field"
            >
              {STATUS_FLOW.map((label, index) => (
                <option key={label} value={index}>
                  {index + 1}. {label}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={saveStatus}
              disabled={saving}
              className="btn-outline mt-2 w-full"
            >
              {saving && <Loader2 className="h-4 w-4 animate-spin" />}
              Aplicar estado
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Ops;
