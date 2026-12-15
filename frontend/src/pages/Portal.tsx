import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  LayoutDashboard,
  Loader2,
  LogOut,
  MapPin,
  Package,
  Plus,
  Search,
  ShoppingBag,
  Store,
  Trash2,
  Truck,
  User,
  Wallet,
  X,
} from 'lucide-react';
import api, { getErrorMessage } from '../services/api';
import { useAuth } from '../services/auth';
import BrandLogo from '../components/BrandLogo';
import StatusBadge from '../components/StatusBadge';
import TrackingTimeline from '../components/TrackingTimeline';
import LiveMap, { type MapShipment } from '../components/LiveMap';
import { usePickup } from '../components/PickupModal';
import LocationSelect, { type LocationValue } from '../components/LocationSelect';
import ProfileForm from '../components/ProfileForm';
import UserAvatar from '../components/UserAvatar';
import { formatKz } from '../data/tariffs';
import { locationFull, locationLabel, type GeoPoint, type LiveLocation } from '../utils/geo';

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
  proof?: { receiver: string; code: string; at: string };
  originGeo?: GeoPoint;
  destinationGeo?: GeoPoint;
  live?: LiveLocation;
  timeline: { label: string; at: string | null; done: boolean; note?: string }[];
  createdAt: string;
  updatedAt: string;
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

interface WalletSummary {
  codGross: number;
  fees: number;
  net: number;
  deliveredCount: number;
  inTransitCount: number;
  monthDelivered: number;
  b2bOpen: number;
  nextSettlement: number;
}

interface Address {
  id: string;
  label: string;
  line1: string;
  city: string;
  province?: string;
  municipality?: string;
  neighborhood?: string;
  contactName: string;
  phone: string;
}

type Tab = 'visao' | 'encomendas' | 'carteira' | 'moradas' | 'droplink' | 'perfil';

const NAV: { key: Tab; label: string; icon: typeof LayoutDashboard }[] = [
  { key: 'visao', label: 'Visão geral', icon: LayoutDashboard },
  { key: 'encomendas', label: 'Encomendas', icon: Package },
  { key: 'carteira', label: 'Carteira', icon: Wallet },
  { key: 'moradas', label: 'Moradas', icon: MapPin },
  { key: 'droplink', label: 'DropLink', icon: ShoppingBag },
  { key: 'perfil', label: 'Perfil', icon: User },
];

const formatDate = (iso: string) =>
  new Date(iso).toLocaleDateString('pt-PT', { day: '2-digit', month: 'short', year: 'numeric' });

const Portal = () => {
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const { openPickup } = usePickup();

  const [tab, setTab] = useState<Tab>('visao');
  const [shipments, setShipments] = useState<Shipment[]>([]);
  const [wallet, setWallet] = useState<WalletSummary | null>(null);
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [filter, setFilter] = useState<'todas' | 'activas' | 'entregues'>('todas');
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState<Shipment | null>(null);

  const [showAddress, setShowAddress] = useState(false);
  const [addrLabel, setAddrLabel] = useState('');
  const [addrLine, setAddrLine] = useState('');
  const [addrLocation, setAddrLocation] = useState<LocationValue>({
    province: 'Huambo',
    municipality: 'Huambo',
    neighborhood: '',
  });
  const [addrContact, setAddrContact] = useState('');
  const [addrPhone, setAddrPhone] = useState('');
  const [savingAddress, setSavingAddress] = useState(false);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const [shipmentsRes, walletRes, addressesRes] = await Promise.all([
          api.get<{ shipments: Shipment[] }>('/client/shipments'),
          api.get<WalletSummary>('/client/wallet'),
          api.get<{ addresses: Address[] }>('/client/addresses'),
        ]);
        if (!active) return;
        setShipments(shipmentsRes.data.shipments);
        setWallet(walletRes.data);
        setAddresses(addressesRes.data.addresses);
      } catch (err) {
        if (active) setError(getErrorMessage(err, 'Não foi possível carregar o portal.'));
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
        const { data } = await api.get<{ shipments: Shipment[] }>('/client/shipments');
        setShipments(data.shipments);
        setSelected((prev) =>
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
      if (filter === 'activas' && item.statusIndex >= 7) return false;
      if (filter === 'entregues' && item.statusIndex !== 7) return false;
      if (!value) return true;
      return (
        item.code.toLowerCase().includes(value) ||
        item.receiver.name.toLowerCase().includes(value) ||
        item.routeLabel.toLowerCase().includes(value)
      );
    });
  }, [shipments, filter, query]);

  const codShipments = shipments.filter((item) => item.codEnabled);

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const handleAddAddress = async (event: React.FormEvent) => {
    event.preventDefault();
    setSavingAddress(true);
    setError('');
    try {
      const { data } = await api.post<{ address: Address }>('/client/addresses', {
        label: addrLabel,
        line1: addrLine,
        province: addrLocation.province,
        municipality: addrLocation.municipality,
        neighborhood: addrLocation.neighborhood,
        city: addrLocation.municipality,
        contactName: addrContact,
        phone: addrPhone,
      });
      setAddresses((prev) => [...prev, data.address]);
      setAddrLabel('');
      setAddrLine('');
      setAddrLocation({
        province: addrLocation.province,
        municipality: addrLocation.municipality,
        neighborhood: '',
      });
      setAddrContact('');
      setAddrPhone('');
      setShowAddress(false);
    } catch (err) {
      setError(getErrorMessage(err, 'Não foi possível guardar a morada.'));
    } finally {
      setSavingAddress(false);
    }
  };

  const handleDeleteAddress = async (id: string) => {
    try {
      await api.delete(`/client/addresses/${id}`);
      setAddresses((prev) => prev.filter((item) => item.id !== id));
    } catch (err) {
      setError(getErrorMessage(err, 'Não foi possível remover a morada.'));
    }
  };

  return (
    <div className="min-h-screen bg-light-surface">
      <header className="sticky top-0 z-40 border-b border-light-outline-variant bg-light-surface-container-lowest">
        <div className="container-page flex h-16 items-center justify-between gap-4">
          <BrandLogo compact />
          <div className="flex items-center gap-3">
            <div className="hidden text-right sm:block">
              <p className="font-label text-label-md font-semibold text-brand-navy">
                {user?.storeName || user?.name}
              </p>
              <p className="text-[11px] capitalize text-light-on-surface-variant">
                Portal do cliente · {user?.accountType}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setTab('perfil')}
              aria-label="Abrir perfil"
              className="rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-orange"
            >
              <UserAvatar name={user?.storeName || user?.name} photo={user?.photo} className="h-9 w-9 rounded-full" />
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
            {NAV.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => setTab(item.key)}
                  className={`flex w-full items-center gap-2.5 rounded-md px-3 py-2.5 text-label-md font-semibold transition-colors ${
                    tab === item.key
                      ? 'bg-brand-navy text-white'
                      : 'text-light-on-surface-variant hover:bg-light-surface-container hover:text-brand-navy'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  {item.label}
                </button>
              );
            })}

            <div className="mt-4 rounded-lg bg-brand-orange-tint p-3">
              <p className="font-label text-label-md font-bold text-brand-navy">Precisa de enviar?</p>
              <p className="mt-1 text-[11px] text-light-on-surface-variant">
                Recolha porta-a-porta em minutos.
              </p>
              <button
                type="button"
                onClick={() => openPickup()}
                className="btn-orange mt-2 w-full px-3 py-2 text-label-md"
              >
                Nova recolha
              </button>
            </div>

            <Link
              to="/"
              className="mt-2 flex items-center gap-2 px-3 py-2 text-label-sm text-light-on-surface-variant hover:text-brand-navy"
            >
              Ir para o site público
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </nav>
        </aside>

        <main className="min-w-0">
          <div className="no-scrollbar mb-4 flex gap-2 overflow-x-auto lg:hidden">
            {NAV.map((item) => (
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
                <div className="space-y-6">
                  <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
                    <div>
                      <p className="text-body-sm text-light-on-surface-variant">
                        {new Date().toLocaleDateString('pt-PT', {
                          weekday: 'long',
                          day: '2-digit',
                          month: 'long',
                        })}
                      </p>
                      <h1 className="font-display text-headline-lg font-bold text-brand-navy">
                        Olá, {user?.storeName || user?.name?.split(' ')[0]}!
                      </h1>
                    </div>
                    <div className="flex gap-2">
                      <button type="button" onClick={() => openPickup()} className="btn-accent">
                        <Plus className="h-4 w-4" />
                        Nova recolha
                      </button>
                      <button type="button" onClick={() => setTab('encomendas')} className="btn-outline">
                        Ver encomendas
                      </button>
                    </div>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                    <StatCard
                      icon={Wallet}
                      label="Saldo a receber (COD)"
                      value={formatKz(wallet?.net ?? 0)}
                      tone="navy"
                    />
                    <StatCard
                      icon={Truck}
                      label="Em trânsito"
                      value={String(wallet?.inTransitCount ?? 0)}
                      tone="orange"
                    />
                    <StatCard
                      icon={CheckCircle2}
                      label="Entregues"
                      value={String(wallet?.deliveredCount ?? 0)}
                      tone="success"
                    />
                    <StatCard
                      icon={Clock}
                      label="Facturação B2B aberta"
                      value={formatKz(wallet?.b2bOpen ?? 0)}
                      tone="slate"
                    />
                  </div>

                  <Panel
                    title="Operação ao vivo"
                    action={
                      <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-light-on-surface-variant">
                        <span className="inline-block h-1.5 w-1.5 rounded-full bg-success" />
                        Actualização automática
                      </span>
                    }
                  >
                    <LiveMap
                      height={300}
                      shipments={shipments
                        .filter((item) => item.statusIndex < 7)
                        .map(toMapShipment)}
                    />
                  </Panel>

                  <Panel
                    title="Encomendas recentes"
                    action={
                      <button type="button" onClick={() => setTab('encomendas')} className="link-soft">
                        Ver todas
                      </button>
                    }
                  >
                    {shipments.length === 0 ? (
                      <EmptyState
                        text="Ainda não tem encomendas. Peça a sua primeira recolha."
                        onAction={() => openPickup()}
                      />
                    ) : (
                      <ShipmentTable
                        shipments={shipments.slice(0, 5)}
                        onSelect={setSelected}
                      />
                    )}
                  </Panel>

                  <div className="grid gap-4 lg:grid-cols-2">
                    <Panel title="Carteira DropLink">
                      <p className="text-body-sm text-light-on-surface-variant">
                        Valor líquido a transferir na próxima prestação de contas.
                      </p>
                      <p className="mt-2 font-display text-display-md-mobile font-bold text-brand-navy">
                        {formatKz(wallet?.nextSettlement ?? 0)}
                      </p>
                      <div className="mt-3 grid grid-cols-2 gap-2 text-body-sm">
                        <div className="rounded-md bg-light-surface-container-low p-2.5">
                          <p className="text-[11px] text-light-on-surface-variant">COD cobrado</p>
                          <p className="font-mono font-semibold text-brand-navy">
                            {formatKz(wallet?.codGross ?? 0)}
                          </p>
                        </div>
                        <div className="rounded-md bg-light-surface-container-low p-2.5">
                          <p className="text-[11px] text-light-on-surface-variant">Tarifas + comissão</p>
                          <p className="font-mono font-semibold text-brand-navy">
                            {formatKz(wallet?.fees ?? 0)}
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => setTab('carteira')}
                        className="link-soft mt-3 inline-flex items-center gap-1"
                      >
                        Ver detalhe da carteira <ArrowRight className="h-3.5 w-3.5" />
                      </button>
                    </Panel>

                    <Panel title="Atalhos">
                      <div className="grid gap-2">
                        <button
                          type="button"
                          onClick={() => openPickup({ serviceKey: 'droplink', codEnabled: true })}
                          className="flex items-center justify-between rounded-md border border-light-outline-variant px-3 py-2.5 text-left hover:border-brand-orange"
                        >
                          <span className="flex items-center gap-2 text-label-md font-semibold text-brand-navy">
                            <ShoppingBag className="h-4 w-4 text-brand-orange" />
                            Enviar com Pagamento na Entrega
                          </span>
                          <ArrowRight className="h-4 w-4 text-light-on-surface-variant" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setTab('moradas')}
                          className="flex items-center justify-between rounded-md border border-light-outline-variant px-3 py-2.5 text-left hover:border-brand-orange"
                        >
                          <span className="flex items-center gap-2 text-label-md font-semibold text-brand-navy">
                            <MapPin className="h-4 w-4 text-brand-orange" />
                            Gerir moradas guardadas
                          </span>
                          <ArrowRight className="h-4 w-4 text-light-on-surface-variant" />
                        </button>
                        <Link
                          to="/rastreio"
                          className="flex items-center justify-between rounded-md border border-light-outline-variant px-3 py-2.5 hover:border-brand-orange"
                        >
                          <span className="flex items-center gap-2 text-label-md font-semibold text-brand-navy">
                            <Search className="h-4 w-4 text-brand-orange" />
                            Rastrear uma encomenda
                          </span>
                          <ArrowRight className="h-4 w-4 text-light-on-surface-variant" />
                        </Link>
                      </div>
                    </Panel>
                  </div>
                </div>
              )}

              {tab === 'encomendas' && (
                <div className="space-y-4">
                  <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
                    <div>
                      <h1 className="font-display text-headline-lg font-bold text-brand-navy">Encomendas</h1>
                      <p className="text-body-sm text-light-on-surface-variant">
                        {shipments.length} encomenda(s) na sua conta.
                      </p>
                    </div>
                    <button type="button" onClick={() => openPickup()} className="btn-accent">
                      <Plus className="h-4 w-4" />
                      Nova recolha
                    </button>
                  </div>

                  <div className="flex flex-col gap-2 rounded-lg border border-light-outline-variant bg-white p-3 sm:flex-row sm:items-center">
                    <div className="relative flex-1">
                      <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-light-on-surface-variant" />
                      <input
                        value={query}
                        onChange={(event) => setQuery(event.target.value)}
                        placeholder="Pesquisar por código, destinatário ou rota"
                        className="field field-icon"
                      />
                    </div>
                    <div className="flex gap-1 rounded-md bg-light-surface-container p-1">
                      {(
                        [
                          { key: 'todas', label: 'Todas' },
                          { key: 'activas', label: 'Activas' },
                          { key: 'entregues', label: 'Entregues' },
                        ] as const
                      ).map((option) => (
                        <button
                          key={option.key}
                          type="button"
                          onClick={() => setFilter(option.key)}
                          className={`rounded px-3 py-1.5 text-label-sm font-semibold ${
                            filter === option.key
                              ? 'bg-white text-brand-navy shadow-sm'
                              : 'text-light-on-surface-variant'
                          }`}
                        >
                          {option.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <Panel title={`Resultados (${filtered.length})`}>
                    {filtered.length === 0 ? (
                      <EmptyState
                        text="Nenhuma encomenda corresponde ao filtro."
                        onAction={() => {
                          setFilter('todas');
                          setQuery('');
                        }}
                        actionLabel="Limpar filtros"
                      />
                    ) : (
                      <ShipmentTable shipments={filtered} onSelect={setSelected} />
                    )}
                  </Panel>
                </div>
              )}

              {tab === 'carteira' && (
                <div className="space-y-5">
                  <h1 className="font-display text-headline-lg font-bold text-brand-navy">Carteira</h1>

                  <div className="overflow-hidden rounded-xl bg-brand-navy p-6 text-white">
                    <div className="flex flex-wrap items-start justify-between gap-4">
                      <div>
                        <p className="text-label-md uppercase tracking-wide text-light-inverse-primary">
                          Prestação de contas (próximo pagamento)
                        </p>
                        <p className="mt-1 font-display text-display-md-mobile font-bold lg:text-display-md">
                          {formatKz(wallet?.net ?? 0)}
                        </p>
                        <p className="mt-1 text-body-sm text-light-inverse-primary">
                          {wallet?.deliveredCount ?? 0} entrega(s) COD concluída(s)
                        </p>
                      </div>
                      <span className="rounded-full bg-white/10 px-3 py-1 text-label-sm font-semibold text-brand-orange">
                        Transferência diária
                      </span>
                    </div>

                    <div className="mt-5 grid gap-3 sm:grid-cols-3">
                      <div className="rounded-lg bg-white/5 p-3">
                        <p className="text-[11px] uppercase tracking-wide text-light-inverse-primary">
                          Total cobrado (COD)
                        </p>
                        <p className="mt-1 font-mono text-mono-md text-white">
                          {formatKz(wallet?.codGross ?? 0)}
                        </p>
                      </div>
                      <div className="rounded-lg bg-white/5 p-3">
                        <p className="text-[11px] uppercase tracking-wide text-light-inverse-primary">
                          Tarifas + comissão
                        </p>
                        <p className="mt-1 font-mono text-mono-md text-white">
                          {formatKz(wallet?.fees ?? 0)}
                        </p>
                      </div>
                      <div className="rounded-lg bg-white/5 p-3">
                        <p className="text-[11px] uppercase tracking-wide text-light-inverse-primary">
                          Entregas do mês
                        </p>
                        <p className="mt-1 font-mono text-mono-md text-white">
                          {wallet?.monthDelivered ?? 0}
                        </p>
                      </div>
                    </div>
                  </div>

                  <Panel title="Movimentos COD">
                    {codShipments.length === 0 ? (
                      <EmptyState text="Ainda não há encomendas com Pagamento na Entrega." />
                    ) : (
                      <div className="overflow-x-auto">
                        <table className="table-shell min-w-[600px]">
                          <thead>
                            <tr>
                              <th>Código</th>
                              <th>Cobrado</th>
                              <th>Tarifa</th>
                              <th>Líquido</th>
                              <th>Estado</th>
                            </tr>
                          </thead>
                          <tbody>
                            {codShipments.map((item) => (
                              <tr key={item.code}>
                                <td className="font-mono font-semibold text-brand-navy">{item.code}</td>
                                <td>{formatKz(item.codValue)}</td>
                                <td>{formatKz(item.fee.total)}</td>
                                <td className="font-semibold text-brand-navy">
                                  {formatKz(Math.max(0, item.codValue - item.fee.total))}
                                </td>
                                <td>
                                  <StatusBadge statusIndex={item.statusIndex} label={item.status} />
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </Panel>
                </div>
              )}

              {tab === 'moradas' && (
                <div className="space-y-4">
                  <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
                    <div>
                      <h1 className="font-display text-headline-lg font-bold text-brand-navy">Moradas</h1>
                      <p className="text-body-sm text-light-on-surface-variant">
                        Guarde moradas de recolha e entrega para enviar mais rápido.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowAddress((value) => !value)}
                      className="btn-outline"
                    >
                      <Plus className="h-4 w-4" />
                      Adicionar morada
                    </button>
                  </div>

                  {showAddress && (
                    <form
                      onSubmit={handleAddAddress}
                      className="grid gap-3 rounded-lg border border-light-outline-variant bg-white p-4 sm:grid-cols-2"
                    >
                      <label className="flex flex-col gap-1 sm:col-span-2">
                        <span className="font-label text-label-md text-brand-navy">Etiqueta</span>
                        <input
                          required
                          value={addrLabel}
                          onChange={(event) => setAddrLabel(event.target.value)}
                          placeholder="Ex.: Armazém, Casa, Loja"
                          className="field"
                        />
                      </label>
                      <div className="sm:col-span-2">
                        <LocationSelect
                          idPrefix="portal-address"
                          legend="Localização real (província, município e bairro)"
                          value={addrLocation}
                          onChange={setAddrLocation}
                        />
                      </div>
                      <label className="flex flex-col gap-1 sm:col-span-2">
                        <span className="font-label text-label-md text-brand-navy">Morada completa</span>
                        <input
                          required
                          value={addrLine}
                          onChange={(event) => setAddrLine(event.target.value)}
                          placeholder="Rua e ponto de referência"
                          className="field"
                        />
                      </label>
                      <label className="flex flex-col gap-1">
                        <span className="font-label text-label-md text-brand-navy">Pessoa de contacto</span>
                        <input
                          required
                          value={addrContact}
                          onChange={(event) => setAddrContact(event.target.value)}
                          className="field"
                        />
                      </label>
                      <label className="flex flex-col gap-1">
                        <span className="font-label text-label-md text-brand-navy">Telefone</span>
                        <input
                          required
                          value={addrPhone}
                          onChange={(event) => setAddrPhone(event.target.value)}
                          className="field font-mono"
                        />
                      </label>
                      <div className="flex justify-end gap-2 sm:col-span-2">
                        <button
                          type="button"
                          onClick={() => setShowAddress(false)}
                          className="btn-ghost"
                        >
                          Cancelar
                        </button>
                        <button type="submit" disabled={savingAddress} className="btn-primary">
                          {savingAddress && <Loader2 className="h-4 w-4 animate-spin" />}
                          Guardar morada
                        </button>
                      </div>
                    </form>
                  )}

                  {addresses.length === 0 ? (
                    <Panel title="Moradas guardadas">
                      <EmptyState
                        text="Ainda não guardou moradas. Adicione a primeira para agilizar as recolhas."
                        onAction={() => setShowAddress(true)}
                        actionLabel="Adicionar morada"
                      />
                    </Panel>
                  ) : (
                    <div className="grid gap-3 sm:grid-cols-2">
                      {addresses.map((address) => (
                        <div
                          key={address.id}
                          className="rounded-lg border border-light-outline-variant bg-white p-4"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <span className="rounded-full bg-brand-orange-tint px-2.5 py-0.5 text-label-sm font-semibold text-light-secondary">
                              {address.label}
                            </span>
                            <button
                              type="button"
                              onClick={() => handleDeleteAddress(address.id)}
                              aria-label="Remover morada"
                              className="text-light-on-surface-variant hover:text-light-error"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                          <p className="mt-2 text-body-sm font-medium text-brand-navy">{address.line1}</p>
                          <p className="text-body-sm text-light-on-surface-variant">
                            {locationFull(address) || address.city}
                          </p>
                          <p className="mt-1 text-[11px] text-light-on-surface-variant">
                            {address.contactName} · {address.phone}
                          </p>
                          <button
                            type="button"
                            onClick={() => openPickup()}
                            className="link-soft mt-2 inline-flex items-center gap-1"
                          >
                            Enviar daqui <ArrowRight className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {tab === 'droplink' && (
                <div className="space-y-4">
                  <div className="overflow-hidden rounded-xl bg-brand-navy text-white">
                    <div className="grid gap-6 p-6 lg:grid-cols-[1.1fr_0.9fr] lg:items-center">
                      <div>
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-label-sm font-semibold text-brand-orange">
                          <Store className="h-3.5 w-3.5" />
                          DropLink
                        </span>
                        <h1 className="mt-3 font-display text-headline-lg font-bold text-white">
                          A sua loja, entregue e paga.
                        </h1>
                        <p className="mt-2 text-body-md text-light-inverse-primary">
                          Recolhemos no fornecedor e entregamos ao comprador com COD. O valor líquido
                          fica na sua carteira para transferência.
                        </p>
                        <div className="mt-4 flex flex-col gap-2 sm:flex-row">
                          <button
                            type="button"
                            onClick={() => openPickup({ serviceKey: 'droplink', codEnabled: true })}
                            className="btn-orange"
                          >
                            Criar envio DropLink
                            <ArrowRight className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setTab('carteira')}
                            className="btn inline-flex border border-white/25 text-white hover:bg-white/10"
                          >
                            <Wallet className="h-4 w-4" />
                            Ver carteira
                          </button>
                        </div>
                      </div>
                      <div className="rounded-lg bg-white/5 p-4">
                        <p className="text-[11px] uppercase tracking-wide text-light-inverse-primary">
                          A receber na próxima prestação
                        </p>
                        <p className="mt-1 font-display text-display-md-mobile font-bold text-brand-orange">
                          {formatKz(wallet?.nextSettlement ?? 0)}
                        </p>
                        <div className="mt-3 space-y-1.5 text-body-sm text-light-inverse-primary">
                          <p className="flex items-center gap-2">
                            <CheckCircle2 className="h-4 w-4 text-success" />
                            Cobrança ao comprador no acto da entrega
                          </p>
                          <p className="flex items-center gap-2">
                            <CheckCircle2 className="h-4 w-4 text-success" />
                            Comissão de 5% sobre o COD
                          </p>
                          <p className="flex items-center gap-2">
                            <CheckCircle2 className="h-4 w-4 text-success" />
                            Prestação de contas diária
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>

                  <Panel title="Envios DropLink">
                    {codShipments.length === 0 ? (
                      <EmptyState
                        text="Ainda não há envios com COD. Crie o primeiro envio DropLink."
                        onAction={() => openPickup({ serviceKey: 'droplink', codEnabled: true })}
                        actionLabel="Criar envio"
                      />
                    ) : (
                      <ShipmentTable shipments={codShipments} onSelect={setSelected} />
                    )}
                  </Panel>
                </div>
              )}

              {tab === 'perfil' && (
                <div className="max-w-2xl space-y-4">
                  <div>
                    <h1 className="font-display text-headline-lg font-bold text-brand-navy">O meu perfil</h1>
                    <p className="text-body-sm text-light-on-surface-variant">
                      Actualize os dados da conta e a foto de perfil para maior segurança.
                    </p>
                  </div>
                  <ProfileForm />
                </div>
              )}
            </>
          )}
        </main>
      </div>

      {selected && (
        <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-brand-navy/50 p-4 backdrop-blur-sm">
          <div className="my-6 w-full max-w-lg rounded-xl bg-white p-5 shadow-float">
            <div className="flex items-start justify-between gap-3 border-b border-light-outline-variant pb-3">
              <div>
                <p className="font-mono text-title-lg font-bold text-brand-navy">{selected.code}</p>
                <p className="text-body-sm text-light-on-surface-variant">
                  {selected.service} · {selected.routeLabel}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelected(null)}
                aria-label="Fechar detalhe"
                className="grid h-8 w-8 place-items-center rounded-full bg-light-surface-container text-brand-navy"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
              <StatusBadge statusIndex={selected.statusIndex} label={selected.status} />
              <span className="font-mono text-mono-sm text-brand-navy">
                {selected.fee.underQuote ? 'Sob orçamento' : formatKz(selected.fee.total)}
              </span>
            </div>

            <div className="mt-4">
              <LiveMap height={220} shipments={[toMapShipment(selected)]} />
            </div>

            <div className="mt-4 grid grid-cols-2 gap-2 text-body-sm">
              <div>
                <p className="text-[11px] text-light-on-surface-variant">Destinatário</p>
                <p className="font-medium text-brand-navy">{selected.receiver.name}</p>
              </div>
              <div>
                <p className="text-[11px] text-light-on-surface-variant">Telefone</p>
                <p className="font-mono text-brand-navy">{selected.receiver.phone}</p>
              </div>
              <div>
                <p className="text-[11px] text-light-on-surface-variant">Peso</p>
                <p className="text-brand-navy">{selected.weightLabel}</p>
              </div>
              <div>
                <p className="text-[11px] text-light-on-surface-variant">Estafeta</p>
                <p className="text-brand-navy">{selected.courier || 'Por atribuir'}</p>
              </div>
            </div>

            <div className="mt-4">
              <TrackingTimeline statusIndex={selected.statusIndex} />
            </div>

            {selected.proof && (
              <div className="mt-4 rounded-md bg-success-container p-3 text-on-success-container">
                <p className="text-label-sm font-bold">Prova de entrega</p>
                <p className="text-body-sm">
                  {selected.proof.receiver} · <span className="font-mono">{selected.proof.code}</span>
                </p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

const StatCard = ({
  icon: Icon,
  label,
  value,
  tone,
}: {
  icon: typeof LayoutDashboard;
  label: string;
  value: string;
  tone: 'navy' | 'orange' | 'success' | 'slate';
}) => {
  const tones = {
    navy: 'bg-brand-navy text-white',
    orange: 'bg-brand-orange-tint text-light-secondary',
    success: 'bg-success-container text-on-success-container',
    slate: 'bg-light-surface-container text-brand-navy',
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

const EmptyState = ({
  text,
  onAction,
  actionLabel = 'Nova recolha',
}: {
  text: string;
  onAction?: () => void;
  actionLabel?: string;
}) => (
  <div className="rounded-md border border-dashed border-light-outline-variant py-8 text-center">
    <Package className="mx-auto h-7 w-7 text-light-outline" />
    <p className="mt-2 text-body-sm text-light-on-surface-variant">{text}</p>
    {onAction && (
      <button type="button" onClick={onAction} className="link-soft mt-2">
        {actionLabel}
      </button>
    )}
  </div>
);

const ShipmentTable = ({
  shipments,
  onSelect,
}: {
  shipments: Shipment[];
  onSelect: (shipment: Shipment) => void;
}) => (
  <div className="overflow-x-auto">
    <table className="table-shell min-w-[680px]">
      <thead>
        <tr>
          <th>Código</th>
          <th>Destinatário</th>
          <th>Rota</th>
          <th>Estado</th>
          <th>Serviço</th>
          <th>Data</th>
          <th />
        </tr>
      </thead>
      <tbody>
        {shipments.map((item) => (
          <tr key={item.code}>
            <td className="font-mono font-semibold text-brand-navy">{item.code}</td>
            <td>
              <p className="font-medium text-brand-navy">{item.receiver.name}</p>
                          <p className="text-[11px] text-light-on-surface-variant">
                            {locationLabel(item.receiver) || item.receiver.city}
                          </p>
            </td>
            <td className="text-light-on-surface-variant">{item.routeLabel}</td>
            <td>
              <StatusBadge statusIndex={item.statusIndex} label={item.status} />
            </td>
            <td className="font-mono text-brand-navy">
              {item.fee.underQuote ? 'Orçamento' : formatKz(item.fee.total)}
            </td>
            <td className="whitespace-nowrap text-light-on-surface-variant">
              {formatDate(item.createdAt)}
            </td>
            <td>
              <button
                type="button"
                onClick={() => onSelect(item)}
                className="link-soft inline-flex items-center gap-1"
              >
                Ver <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  </div>
);

export default Portal;
