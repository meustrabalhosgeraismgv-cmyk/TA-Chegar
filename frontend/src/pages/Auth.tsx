import { useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  Check,
  CreditCard,
  Eye,
  EyeOff,
  Lock,
  Loader2,
  Mail,
  MapPin,
  Phone,
  ShieldCheck,
  User,
} from 'lucide-react';
import api, { getErrorMessage } from '../services/api';
import { useAuth, type AuthUser } from '../services/auth';
import BrandLogo from '../components/BrandLogo';
import LocationSelect, { type LocationValue } from '../components/LocationSelect';
import PhotoInput from '../components/PhotoInput';
import { useSiteConfig, whatsappFor } from '../services/SiteConfig';

type Mode = 'login' | 'registo';

const DEMO_IDENTIFIER = 'cliente@demo.ao';
const DEMO_PASSWORD = 'cliente123';

const roleHome = (role: string) => (role === 'client' ? '/portal' : '/operacoes');

const DEMOS = [
  { label: 'Cliente demo', email: 'cliente@demo.ao', password: 'cliente123', hint: 'Portal & DropLink' },
  {
    label: 'Operações',
    email: 'admin@tachegarexpress.ao',
    password: 'tce-admin-2026',
    hint: 'Painel admin',
  },
  {
    label: 'Estafeta',
    email: 'estafeta@tachegarexpress.ao',
    password: 'estafeta123',
    hint: 'App mobile',
  },
];

const Auth = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, setSession } = useAuth();
  const { settings } = useSiteConfig();

  const initialMode: Mode =
    new URLSearchParams(location.search).get('modo') === 'registo' ? 'registo' : 'login';
  const [mode, setMode] = useState<Mode>(initialMode);

  const [identifier, setIdentifier] = useState(initialMode === 'login' ? DEMO_IDENTIFIER : '');
  const [password, setPassword] = useState(initialMode === 'login' ? DEMO_PASSWORD : '');
  const [showPassword, setShowPassword] = useState(false);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [accountType, setAccountType] = useState<'particular' | 'droplink' | 'empresa'>('particular');
  const [baseLocation, setBaseLocation] = useState<LocationValue>({
    province: 'Huambo',
    municipality: 'Huambo',
    neighborhood: '',
  });
  const [storeName, setStoreName] = useState('');
  const [address, setAddress] = useState('');
  const [documentNumber, setDocumentNumber] = useState('');
  const [photo, setPhoto] = useState<string | undefined>(undefined);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    setMode(new URLSearchParams(location.search).get('modo') === 'registo' ? 'registo' : 'login');
  }, [location.search]);

  useEffect(() => {
    if (user) navigate(roleHome(user.role), { replace: true });
  }, [user, navigate]);

  const switchMode = (next: Mode) => {
    setMode(next);
    setError('');
    if (next === 'login') {
      setIdentifier(DEMO_IDENTIFIER);
      setPassword(DEMO_PASSWORD);
    } else {
      setPassword('');
    }
  };

  const useDemo = (demo: (typeof DEMOS)[number]) => {
    setMode('login');
    setIdentifier(demo.email);
    setPassword(demo.password);
    setError('');
  };

  const handleLogin = async (event: React.FormEvent) => {
    event.preventDefault();
    setLoading(true);
    setError('');
    try {
      const { data } = await api.post<{ token: string; user: AuthUser }>('/auth/login', {
        identifier,
        password,
      });
      setSession(data.token, data.user);
      navigate(roleHome(data.user.role), { replace: true });
    } catch (err) {
      setError(getErrorMessage(err, 'Não foi possível entrar. Verifique os dados.'));
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (event: React.FormEvent) => {
    event.preventDefault();
    setLoading(true);
    setError('');
    try {
      const { data } = await api.post<{ token: string; user: AuthUser }>('/auth/register', {
        name,
        email,
        phone,
        password,
        accountType,
        province: baseLocation.province,
        municipality: baseLocation.municipality,
        neighborhood: baseLocation.neighborhood,
        city: baseLocation.municipality,
        address,
        documentNumber: documentNumber || undefined,
        photo: photo || undefined,
        storeName: accountType === 'particular' ? undefined : storeName || name,
      });
      setSession(data.token, data.user);
      navigate('/portal', { replace: true });
    } catch (err) {
      setError(getErrorMessage(err, 'Não foi possível criar a conta. Verifique os dados.'));
    } finally {
      setLoading(false);
    }
  };

  const heading = useMemo(
    () =>
      mode === 'login'
        ? { title: 'Bem-vindo de volta', subtitle: 'Aceda ao seu portal para acompanhar envios e carteira.' }
        : { title: 'Crie a sua conta', subtitle: 'Comece a enviar em minutos — particular, DropLink ou empresa.' },
    [mode]
  );

  return (
    <div className="grid min-h-screen bg-light-surface lg:grid-cols-2">
      {/* Brand panel */}
      <aside className="relative hidden flex-col justify-between overflow-hidden bg-brand-navy p-10 text-white lg:flex">
        <div className="relative">
          <BrandLogo variant="dark" />
        </div>

        <div className="relative max-w-md">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-label-sm font-semibold text-brand-orange">
            <ShieldCheck className="h-3.5 w-3.5" />
            Segurança e confiança
          </span>
          <h1 className="mt-4 font-display text-[34px] font-extrabold leading-tight text-white">
            A sua encomenda, o seu negócio, sempre a chegar.
          </h1>
          <p className="mt-3 text-body-md text-light-inverse-primary">
            Portal do cliente, carteira DropLink, rastreio em tempo real e prestação de contas — tudo
            num só lugar.
          </p>

          <ul className="mt-6 space-y-2.5 text-body-sm text-light-inverse-primary">
            {[
              'Acompanhe cada encomenda em 8 estados',
              'Carteira COD com prestação diária',
              'Moradas guardadas e recolhas rápidas',
            ].map((item) => (
              <li key={item} className="flex items-start gap-2">
                <Check className="mt-0.5 h-4 w-4 shrink-0 text-brand-orange" />
                {item}
              </li>
            ))}
          </ul>
        </div>

        <a
          href={whatsappFor(settings)}
          target="_blank"
          rel="noreferrer"
          className="relative flex items-center gap-3 rounded-lg border border-white/10 bg-white/5 p-3 hover:border-white/25"
        >
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded bg-white/10">
            <Phone className="h-5 w-5 text-brand-orange" />
          </span>
          <div>
            <p className="font-label text-label-md font-semibold text-white">Precisa de ajuda a entrar?</p>
            <p className="text-body-sm text-light-inverse-primary">
              Fale com a equipa pelo WhatsApp {settings.phone}.
            </p>
          </div>
        </a>
      </aside>

      {/* Form panel */}
      <div className="flex flex-col">
        <div className="flex items-center justify-between px-5 py-4 lg:px-10">
          <div className="lg:hidden">
            <BrandLogo />
          </div>
          <Link
            to="/"
            className="ml-auto inline-flex items-center gap-1.5 font-label text-label-md text-light-on-surface-variant hover:text-brand-navy"
          >
            <ArrowLeft className="h-4 w-4" />
            Voltar ao site
          </Link>
        </div>

        <div className="flex flex-1 items-center justify-center px-5 py-6 lg:px-10">
          <div className="w-full max-w-md">
            <div className="mb-5">
              <h2 className="font-display text-headline-lg font-bold text-brand-navy">{heading.title}</h2>
              <p className="mt-1 text-body-sm text-light-on-surface-variant">{heading.subtitle}</p>
            </div>

            <div className="mb-5 grid grid-cols-2 rounded-lg bg-light-surface-container p-1">
              {(['login', 'registo'] as Mode[]).map((value) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => switchMode(value)}
                  className={`rounded-md px-3 py-2 text-label-md font-semibold transition-colors ${
                    mode === value
                      ? 'bg-white text-brand-navy shadow-sm'
                      : 'text-light-on-surface-variant hover:text-brand-navy'
                  }`}
                >
                  {value === 'login' ? 'Entrar' : 'Criar conta'}
                </button>
              ))}
            </div>

            {mode === 'login' ? (
              <form onSubmit={handleLogin} className="space-y-3">
                <label className="flex flex-col gap-1">
                  <span className="font-label text-label-md text-brand-navy">Email ou telefone</span>
                  <div className="relative">
                    <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-light-on-surface-variant" />
                    <input
                      required
                      value={identifier}
                      onChange={(event) => setIdentifier(event.target.value)}
                      placeholder="cliente@demo.ao"
                      autoComplete="username"
                      className="field field-icon"
                    />
                  </div>
                </label>

                <label className="flex flex-col gap-1">
                  <span className="font-label text-label-md text-brand-navy">Palavra-passe</span>
                  <div className="relative">
                    <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-light-on-surface-variant" />
                    <input
                      required
                      type={showPassword ? 'text' : 'password'}
                      value={password}
                      onChange={(event) => setPassword(event.target.value)}
                      placeholder="••••••••"
                      autoComplete="current-password"
                      className="field field-icon pr-10"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((value) => !value)}
                      aria-label={showPassword ? 'Ocultar palavra-passe' : 'Mostrar palavra-passe'}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-light-on-surface-variant hover:text-brand-navy"
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </label>

                {identifier === DEMO_IDENTIFIER && password === DEMO_PASSWORD && (
                  <p className="rounded bg-brand-orange-tint px-3 py-2 text-[11px] text-light-secondary">
                    Conta demo pré-preenchida — basta clicar em <strong>Entrar no portal</strong>.
                  </p>
                )}

                {error && (
                  <p className="rounded bg-light-error-container px-3 py-2 text-body-sm text-light-on-error-container">
                    {error}
                  </p>
                )}

                <button type="submit" disabled={loading} className="btn-primary w-full">
                  {loading && <Loader2 className="h-4 w-4 animate-spin" />}
                  Entrar no portal
                  {!loading && <ArrowRight className="h-4 w-4" />}
                </button>
              </form>
            ) : (
              <form onSubmit={handleRegister} className="space-y-3">
                <div className="rounded-lg border border-light-outline-variant bg-light-surface-container-low p-3">
                  <PhotoInput
                    value={photo}
                    onChange={(value) => setPhoto(value ?? undefined)}
                    name={name}
                    hint="Adicione uma foto nítida para maior segurança da conta (opcional)."
                  />
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <label className="flex flex-col gap-1">
                    <span className="font-label text-label-md text-brand-navy">Nome</span>
                    <div className="relative">
                      <User className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-light-on-surface-variant" />
                      <input
                        required
                        value={name}
                        onChange={(event) => setName(event.target.value)}
                        placeholder="O seu nome"
                        className="field field-icon"
                      />
                    </div>
                  </label>

                  <label className="flex flex-col gap-1">
                    <span className="font-label text-label-md text-brand-navy">Telefone</span>
                    <div className="relative">
                      <Phone className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-light-on-surface-variant" />
                      <input
                        required
                        value={phone}
                        onChange={(event) => setPhone(event.target.value)}
                        placeholder="+244 923 000 000"
                        className="field field-icon font-mono"
                      />
                    </div>
                  </label>
                </div>

                <label className="flex flex-col gap-1">
                  <span className="font-label text-label-md text-brand-navy">Email</span>
                  <div className="relative">
                    <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-light-on-surface-variant" />
                    <input
                      required
                      type="email"
                      value={email}
                      onChange={(event) => setEmail(event.target.value)}
                      placeholder="voce@exemplo.ao"
                      autoComplete="email"
                      className="field field-icon"
                    />
                  </div>
                </label>

                <label className="flex flex-col gap-1">
                  <span className="font-label text-label-md text-brand-navy">Nº BI / NIF (opcional)</span>
                  <div className="relative">
                    <CreditCard className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-light-on-surface-variant" />
                    <input
                      value={documentNumber}
                      onChange={(event) => setDocumentNumber(event.target.value)}
                      placeholder="Documento de identificação"
                      className="field field-icon"
                    />
                  </div>
                </label>

                <label className="flex flex-col gap-1">
                  <span className="font-label text-label-md text-brand-navy">Endereço completo</span>
                  <div className="relative">
                    <MapPin className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-light-on-surface-variant" />
                    <input
                      required
                      value={address}
                      onChange={(event) => setAddress(event.target.value)}
                      placeholder="Rua, casa, ponto de referência"
                      autoComplete="street-address"
                      className="field field-icon"
                    />
                  </div>
                </label>

                <label className="flex flex-col gap-1">
                  <span className="font-label text-label-md text-brand-navy">Palavra-passe</span>
                  <div className="relative">
                    <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-light-on-surface-variant" />
                    <input
                      required
                      type={showPassword ? 'text' : 'password'}
                      value={password}
                      onChange={(event) => setPassword(event.target.value)}
                      placeholder="Mínimo 6 caracteres"
                      autoComplete="new-password"
                      className="field field-icon pr-10"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((value) => !value)}
                      aria-label={showPassword ? 'Ocultar palavra-passe' : 'Mostrar palavra-passe'}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-light-on-surface-variant hover:text-brand-navy"
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </label>

                <div className="flex flex-col gap-1">
                  <span className="font-label text-label-md text-brand-navy">Tipo de conta</span>
                  <div className="grid grid-cols-3 gap-2">
                    {(
                      [
                        { key: 'particular', label: 'Particular' },
                        { key: 'droplink', label: 'DropLink' },
                        { key: 'empresa', label: 'Empresa' },
                      ] as const
                    ).map((option) => (
                      <button
                        key={option.key}
                        type="button"
                        onClick={() => setAccountType(option.key)}
                        className={`rounded border px-2 py-2 text-label-md font-semibold transition-colors ${
                          accountType === option.key
                            ? 'border-brand-orange bg-brand-orange-tint text-brand-navy'
                            : 'border-light-outline-variant bg-white text-light-on-surface-variant hover:border-brand-orange'
                        }`}
                      >
                        {option.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3">
                  <LocationSelect
                    idPrefix="auth-register"
                    legend="Base operacional (província, município e bairro reais)"
                    value={baseLocation}
                    onChange={setBaseLocation}
                  />

                  {accountType !== 'particular' && (
                    <label className="flex flex-col gap-1">
                      <span className="font-label text-label-md text-brand-navy">Nome da loja / empresa</span>
                      <div className="relative">
                        <Building2 className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-light-on-surface-variant" />
                        <input
                          value={storeName}
                          onChange={(event) => setStoreName(event.target.value)}
                          placeholder="Ex.: Boutique Kamba"
                          className="field field-icon"
                        />
                      </div>
                    </label>
                  )}
                </div>

                {error && (
                  <p className="rounded bg-light-error-container px-3 py-2 text-body-sm text-light-on-error-container">
                    {error}
                  </p>
                )}

                <button type="submit" disabled={loading} className="btn-accent w-full">
                  {loading && <Loader2 className="h-4 w-4 animate-spin" />}
                  Criar conta
                  {!loading && <ArrowRight className="h-4 w-4" />}
                </button>
                <p className="text-center text-[11px] text-light-on-surface-variant">
                  Ao criar conta aceita os termos de serviço e a política de privacidade.
                </p>
              </form>
            )}

            <div className="mt-6 rounded-lg border border-light-outline-variant bg-light-surface-container-low p-3">
              <p className="font-label text-label-sm uppercase tracking-wide text-light-on-surface-variant">
                Contas de demonstração
              </p>
              <div className="mt-2 space-y-1.5">
                {DEMOS.map((demo) => (
                  <button
                    key={demo.email}
                    type="button"
                    onClick={() => useDemo(demo)}
                    className="flex w-full items-center justify-between gap-2 rounded border border-transparent bg-white px-2.5 py-1.5 text-left hover:border-brand-orange"
                  >
                    <span>
                      <span className="block text-label-md font-semibold text-brand-navy">
                        {demo.label}
                      </span>
                      <span className="block font-mono text-[11px] text-light-on-surface-variant">
                        {demo.email} · {demo.password}
                      </span>
                    </span>
                    <span className="text-[10px] font-semibold uppercase tracking-wide text-light-secondary">
                      {demo.hint}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Auth;
