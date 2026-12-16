import { useEffect, useState, type FormEvent } from 'react';
import {
  CheckCircle2,
  Loader2,
  Pencil,
  Plus,
  Power,
  Route as RouteIcon,
  Save,
  Trash2,
  UserPlus,
  Users,
} from 'lucide-react';
import api, { getErrorMessage } from '../services/api';
import { useSiteConfig, type SiteSettings } from '../services/SiteConfig';
import { formatKz, type RouteDefinition } from '../data/tariffs';

const inputClass = 'field';
const labelClass = 'font-label text-label-md text-brand-navy';

const ErrorBanner = ({ message }: { message: string }) =>
  message ? (
    <p className="rounded bg-light-error-container px-3 py-2 text-body-sm text-light-on-error-container">
      {message}
    </p>
  ) : null;

const SuccessBanner = ({ message }: { message: string }) =>
  message ? (
    <p className="flex items-center gap-1.5 rounded bg-success-container px-3 py-2 text-body-sm text-on-success-container">
      <CheckCircle2 className="h-4 w-4" />
      {message}
    </p>
  ) : null;

interface RouteFormState {
  label: string;
  short: string;
  basePrice: string;
  originProvince: string;
  destinationProvince: string;
  small: string;
  med: string;
  large: string;
  active: boolean;
}

const emptyRouteForm: RouteFormState = {
  label: '',
  short: '',
  basePrice: '',
  originProvince: '',
  destinationProvince: '',
  small: '',
  med: '',
  large: '',
  active: true,
};

export const OpsRoutesPanel = () => {
  const { refresh } = useSiteConfig();
  const [routes, setRoutes] = useState<RouteDefinition[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState('');
  const [saving, setSaving] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<RouteFormState>(emptyRouteForm);

  const load = async () => {
    const { data } = await api.get<{ routes: RouteDefinition[] }>('/ops/routes');
    setRoutes(data.routes);
  };

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        await load();
      } catch (err) {
        if (active) setError(getErrorMessage(err, 'Não foi possível carregar as rotas.'));
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const resetForm = () => {
    setForm(emptyRouteForm);
    setEditingId(null);
  };

  const startEdit = (route: RouteDefinition) => {
    setEditingId(route.id);
    setSaved('');
    setError('');
    setForm({
      label: route.label,
      short: route.short,
      basePrice: String(route.basePrice),
      originProvince: route.originProvince || '',
      destinationProvince: route.destinationProvince || '',
      small: route.weightPrices?.small !== undefined ? String(route.weightPrices.small) : '',
      med: route.weightPrices?.med !== undefined ? String(route.weightPrices.med) : '',
      large: route.weightPrices?.large !== undefined ? String(route.weightPrices.large) : '',
      active: route.active !== false,
    });
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setSaving(true);
    setError('');
    setSaved('');
    try {
      const weightPrices: Record<string, number> = {};
      if (form.small.trim() !== '') weightPrices.small = Number(form.small);
      if (form.med.trim() !== '') weightPrices.med = Number(form.med);
      if (form.large.trim() !== '') weightPrices.large = Number(form.large);
      const payload = {
        label: form.label,
        short: form.short,
        basePrice: Number(form.basePrice),
        originProvince: form.originProvince,
        destinationProvince: form.destinationProvince,
        weightPrices,
        active: form.active,
      };
      if (editingId) {
        await api.patch(`/ops/routes/${editingId}`, payload);
        setSaved('Rota actualizada com sucesso.');
      } else {
        await api.post('/ops/routes', payload);
        setSaved('Rota criada com sucesso.');
      }
      await load();
      await refresh();
      resetForm();
    } catch (err) {
      setError(getErrorMessage(err, 'Não foi possível guardar a rota.'));
    } finally {
      setSaving(false);
    }
  };

  const toggleActive = async (route: RouteDefinition) => {
    setError('');
    setSaved('');
    try {
      await api.patch(`/ops/routes/${route.id}`, { active: route.active === false });
      await load();
      await refresh();
      setSaved(route.active === false ? 'Rota activada.' : 'Rota desactivada.');
    } catch (err) {
      setError(getErrorMessage(err, 'Não foi possível actualizar a rota.'));
    }
  };

  const removeRoute = async (route: RouteDefinition) => {
    if (!window.confirm(`Eliminar a rota "${route.label}"?`)) return;
    setError('');
    setSaved('');
    try {
      await api.delete(`/ops/routes/${route.id}`);
      await load();
      await refresh();
      if (editingId === route.id) resetForm();
      setSaved('Rota eliminada.');
    } catch (err) {
      setError(getErrorMessage(err, 'Não foi possível eliminar a rota.'));
    }
  };

  return (
    <div className="space-y-4">
      <div>
        <h1 className="font-display text-headline-lg font-bold text-brand-navy">Rotas &amp; Tarifas</h1>
        <p className="text-body-sm text-light-on-surface-variant">
          As rotas activas ficam disponíveis no simulador e na ficha de recolha.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="space-y-3 rounded-lg border border-light-outline-variant bg-white p-4"
      >
        <div className="flex items-center justify-between gap-3">
          <h2 className="flex items-center gap-2 font-headline text-title-md text-brand-navy">
            <RouteIcon className="h-5 w-5 text-brand-orange" />
            {editingId ? `Editar rota (${editingId})` : 'Nova rota'}
          </h2>
          {editingId && (
            <button type="button" onClick={resetForm} className="btn-ghost px-3 py-1.5 text-label-md">
              Cancelar edição
            </button>
          )}
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <label className="flex flex-col gap-1 sm:col-span-2">
            <span className={labelClass}>Nome da rota</span>
            <input
              required
              value={form.label}
              onChange={(event) => setForm({ ...form, label: event.target.value })}
              placeholder="Ex.: Huambo ↔ Benguela"
              className={inputClass}
            />
          </label>
          <label className="flex flex-col gap-1">
            <span className={labelClass}>Nome curto</span>
            <input
              required
              value={form.short}
              onChange={(event) => setForm({ ...form, short: event.target.value })}
              placeholder="Ex.: Huambo ↔ Benguela"
              className={inputClass}
            />
          </label>
          <label className="flex flex-col gap-1">
            <span className={labelClass}>Preço base (Kz)</span>
            <input
              required
              type="number"
              min={0}
              step={100}
              value={form.basePrice}
              onChange={(event) => setForm({ ...form, basePrice: event.target.value })}
              className={`${inputClass} font-mono`}
            />
          </label>
          <label className="flex flex-col gap-1">
            <span className={labelClass}>Província de origem</span>
            <input
              value={form.originProvince}
              onChange={(event) => setForm({ ...form, originProvince: event.target.value })}
              placeholder="Huambo"
              className={inputClass}
            />
          </label>
          <label className="flex flex-col gap-1">
            <span className={labelClass}>Província de destino</span>
            <input
              value={form.destinationProvince}
              onChange={(event) => setForm({ ...form, destinationProvince: event.target.value })}
              placeholder="Luanda"
              className={inputClass}
            />
          </label>
          <label className="flex flex-col gap-1">
            <span className={labelClass}>Preço até 2 kg (opcional)</span>
            <input
              type="number"
              min={0}
              step={100}
              value={form.small}
              onChange={(event) => setForm({ ...form, small: event.target.value })}
              className={`${inputClass} font-mono`}
            />
          </label>
          <label className="flex flex-col gap-1">
            <span className={labelClass}>Preço 2–5 kg (opcional)</span>
            <input
              type="number"
              min={0}
              step={100}
              value={form.med}
              onChange={(event) => setForm({ ...form, med: event.target.value })}
              className={`${inputClass} font-mono`}
            />
          </label>
          <label className="flex flex-col gap-1">
            <span className={labelClass}>Preço 5–10 kg (opcional)</span>
            <input
              type="number"
              min={0}
              step={100}
              value={form.large}
              onChange={(event) => setForm({ ...form, large: event.target.value })}
              className={`${inputClass} font-mono`}
            />
          </label>
          <label className="flex items-center gap-2 self-end pb-2">
            <input
              type="checkbox"
              checked={form.active}
              onChange={(event) => setForm({ ...form, active: event.target.checked })}
              className="h-4 w-4 rounded border-light-outline text-brand-orange focus:ring-brand-orange"
            />
            <span className="text-body-sm text-brand-navy">Rota activa</span>
          </label>
        </div>

        <ErrorBanner message={error} />
        <SuccessBanner message={saved} />

        <button type="submit" disabled={saving} className="btn-primary">
          {saving ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : editingId ? (
            <Save className="h-4 w-4" />
          ) : (
            <Plus className="h-4 w-4" />
          )}
          {editingId ? 'Guardar alterações' : 'Criar rota'}
        </button>
      </form>

      <section className="rounded-lg border border-light-outline-variant bg-white p-4">
        <h2 className="mb-3 font-headline text-title-md text-brand-navy">
          Rotas configuradas ({routes.length})
        </h2>
        {loading ? (
          <div className="grid place-items-center py-10">
            <Loader2 className="h-5 w-5 animate-spin text-brand-orange" />
          </div>
        ) : routes.length === 0 ? (
          <p className="text-body-sm text-light-on-surface-variant">Ainda não existem rotas.</p>
        ) : (
          <div className="space-y-2">
            {routes.map((route) => (
              <div
                key={route.id}
                className="flex flex-wrap items-start justify-between gap-3 rounded-md border border-light-outline-variant p-3"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-semibold text-brand-navy">{route.label}</p>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                        route.active !== false
                          ? 'bg-success-container text-on-success-container'
                          : 'bg-light-surface-container text-light-on-surface-variant'
                      }`}
                    >
                      {route.active !== false ? 'Activa' : 'Inactiva'}
                    </span>
                  </div>
                  <p className="mt-0.5 text-body-sm text-light-on-surface-variant">
                    <span className="font-mono">{route.id}</span> · {route.short} · base{' '}
                    {formatKz(route.basePrice)}
                  </p>
                  {route.weightPrices && (
                    <p className="mt-0.5 text-[11px] text-light-on-surface-variant">
                      {route.weightPrices.small !== undefined && `Até 2 kg: ${formatKz(route.weightPrices.small)} · `}
                      {route.weightPrices.med !== undefined && `2–5 kg: ${formatKz(route.weightPrices.med)} · `}
                      {route.weightPrices.large !== undefined && `5–10 kg: ${formatKz(route.weightPrices.large)}`}
                    </p>
                  )}
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => startEdit(route)}
                    className="btn-outline px-3 py-1.5 text-label-md"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                    Editar
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleActive(route)}
                    className="btn-outline px-3 py-1.5 text-label-md"
                  >
                    <Power className="h-3.5 w-3.5" />
                    {route.active !== false ? 'Desactivar' : 'Activar'}
                  </button>
                  <button
                    type="button"
                    onClick={() => removeRoute(route)}
                    className="btn-outline px-3 py-1.5 text-label-md text-light-error"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Eliminar
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};

const settingsFields: { key: keyof SiteSettings; label: string; type?: string }[] = [
  { key: 'brandName', label: 'Nome da marca' },
  { key: 'legalName', label: 'Designação legal' },
  { key: 'tagline', label: 'Slogan' },
  { key: 'phone', label: 'Telefone' },
  { key: 'whatsapp', label: 'WhatsApp' },
  { key: 'email', label: 'Email', type: 'email' },
  { key: 'website', label: 'Website' },
  { key: 'base', label: 'Base' },
  { key: 'city', label: 'Cidade' },
  { key: 'hours', label: 'Horário' },
  { key: 'mapsUrl', label: 'URL do mapa', type: 'url' },
];

export const OpsSettingsPanel = () => {
  const { settings, refresh } = useSiteConfig();
  const [form, setForm] = useState<SiteSettings>(settings);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState('');

  useEffect(() => {
    setForm(settings);
  }, [settings]);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setSaving(true);
    setError('');
    setSaved('');
    try {
      await api.put('/ops/settings', form);
      await refresh();
      setSaved('Configurações guardadas com sucesso.');
    } catch (err) {
      setError(getErrorMessage(err, 'Não foi possível guardar as configurações.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4">
      <div>
        <h1 className="font-display text-headline-lg font-bold text-brand-navy">Configurações</h1>
        <p className="text-body-sm text-light-on-surface-variant">
          Dados institucionais e de contacto apresentados no site. Apenas o TI/Administrador pode alterar.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="space-y-3 rounded-lg border border-light-outline-variant bg-white p-4"
      >
        <div className="grid gap-3 sm:grid-cols-2">
          {settingsFields.map((field) => (
            <label
              key={field.key}
              className={`flex flex-col gap-1 ${field.key === 'tagline' || field.key === 'mapsUrl' ? 'sm:col-span-2' : ''}`}
            >
              <span className={labelClass}>{field.label}</span>
              <input
                required
                type={field.type || 'text'}
                value={form[field.key]}
                onChange={(event) => setForm({ ...form, [field.key]: event.target.value })}
                className={field.key === 'email' || field.key === 'whatsapp' || field.key === 'phone' ? inputClass : inputClass}
              />
            </label>
          ))}
        </div>
        <ErrorBanner message={error} />
        <SuccessBanner message={saved} />
        <button type="submit" disabled={saving} className="btn-primary">
          {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
          Guardar configurações
        </button>
      </form>
    </div>
  );
};

interface OperatorRecord {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: 'admin' | 'operator' | 'agent';
  active: boolean;
  createdAt: string;
}

const roleLabels: Record<string, string> = {
  admin: 'TI / Administrador',
  operator: 'Operador',
  agent: 'Estafeta',
};

export const OpsOperatorsPanel = ({ onChanged }: { onChanged?: () => void }) => {
  const [operators, setOperators] = useState<OperatorRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState('');
  const [creating, setCreating] = useState(false);
  const [saving, setSaving] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [createForm, setCreateForm] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
    role: 'operator',
  });
  const [editForm, setEditForm] = useState({
    name: '',
    email: '',
    phone: '',
    role: 'operator',
    active: true,
    password: '',
  });

  const load = async () => {
    const { data } = await api.get<{ operators: OperatorRecord[] }>('/ops/operators');
    setOperators(data.operators);
  };

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        await load();
      } catch (err) {
        if (active) setError(getErrorMessage(err, 'Não foi possível carregar os operadores.'));
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const handleCreate = async (event: FormEvent) => {
    event.preventDefault();
    setCreating(true);
    setError('');
    setSaved('');
    try {
      await api.post('/ops/operators', createForm);
      setCreateForm({ name: '', email: '', phone: '', password: '', role: 'operator' });
      await load();
      onChanged?.();
      setSaved('Operador criado com sucesso.');
    } catch (err) {
      setError(getErrorMessage(err, 'Não foi possível criar o operador.'));
    } finally {
      setCreating(false);
    }
  };

  const startEdit = (operator: OperatorRecord) => {
    setEditingId(operator.id);
    setError('');
    setSaved('');
    setEditForm({
      name: operator.name,
      email: operator.email,
      phone: operator.phone,
      role: operator.role === 'agent' ? 'agent' : 'operator',
      active: operator.active,
      password: '',
    });
  };

  const handleUpdate = async (event: FormEvent) => {
    event.preventDefault();
    if (!editingId) return;
    setSaving(true);
    setError('');
    setSaved('');
    try {
      const payload: Record<string, unknown> = {
        name: editForm.name,
        email: editForm.email,
        phone: editForm.phone,
        role: editForm.role,
        active: editForm.active,
      };
      if (editForm.password) payload.password = editForm.password;
      await api.patch(`/ops/operators/${editingId}`, payload);
      setEditingId(null);
      await load();
      onChanged?.();
      setSaved('Operador actualizado com sucesso.');
    } catch (err) {
      setError(getErrorMessage(err, 'Não foi possível actualizar o operador.'));
    } finally {
      setSaving(false);
    }
  };

  const toggleActive = async (operator: OperatorRecord) => {
    setError('');
    setSaved('');
    try {
      await api.patch(`/ops/operators/${operator.id}`, { active: !operator.active });
      await load();
      onChanged?.();
      setSaved(operator.active ? 'Operador desactivado.' : 'Operador activado.');
    } catch (err) {
      setError(getErrorMessage(err, 'Não foi possível actualizar o operador.'));
    }
  };

  const removeOperator = async (operator: OperatorRecord) => {
    if (!window.confirm(`Eliminar o operador "${operator.name}"?`)) return;
    setError('');
    setSaved('');
    try {
      await api.delete(`/ops/operators/${operator.id}`);
      await load();
      onChanged?.();
      if (editingId === operator.id) setEditingId(null);
      setSaved('Operador eliminado.');
    } catch (err) {
      setError(getErrorMessage(err, 'Não foi possível eliminar o operador.'));
    }
  };

  return (
    <div className="space-y-4">
      <div>
        <h1 className="font-display text-headline-lg font-bold text-brand-navy">Operadores</h1>
        <p className="text-body-sm text-light-on-surface-variant">
          Crie contas de operador ou estafeta. Os clientes continuam a auto-registar-se no site.
        </p>
      </div>

      <form
        onSubmit={handleCreate}
        className="space-y-3 rounded-lg border border-light-outline-variant bg-white p-4"
      >
        <h2 className="flex items-center gap-2 font-headline text-title-md text-brand-navy">
          <UserPlus className="h-5 w-5 text-brand-orange" />
          Novo operador
        </h2>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          <label className="flex flex-col gap-1">
            <span className={labelClass}>Nome</span>
            <input
              required
              value={createForm.name}
              onChange={(event) => setCreateForm({ ...createForm, name: event.target.value })}
              className={inputClass}
            />
          </label>
          <label className="flex flex-col gap-1">
            <span className={labelClass}>Email</span>
            <input
              required
              type="email"
              value={createForm.email}
              onChange={(event) => setCreateForm({ ...createForm, email: event.target.value })}
              className={inputClass}
            />
          </label>
          <label className="flex flex-col gap-1">
            <span className={labelClass}>Telefone</span>
            <input
              required
              value={createForm.phone}
              onChange={(event) => setCreateForm({ ...createForm, phone: event.target.value })}
              placeholder="+244 923 000 000"
              className={`${inputClass} font-mono`}
            />
          </label>
          <label className="flex flex-col gap-1">
            <span className={labelClass}>Palavra-passe inicial</span>
            <input
              required
              type="password"
              minLength={6}
              value={createForm.password}
              onChange={(event) => setCreateForm({ ...createForm, password: event.target.value })}
              autoComplete="new-password"
              className={inputClass}
            />
          </label>
          <label className="flex flex-col gap-1">
            <span className={labelClass}>Função</span>
            <select
              value={createForm.role}
              onChange={(event) => setCreateForm({ ...createForm, role: event.target.value })}
              className={inputClass}
            >
              <option value="operator">Operador</option>
              <option value="agent">Estafeta</option>
            </select>
          </label>
        </div>
        <ErrorBanner message={error} />
        <SuccessBanner message={saved} />
        <button type="submit" disabled={creating} className="btn-primary">
          {creating ? <Loader2 className="h-4 w-4 animate-spin" /> : <UserPlus className="h-4 w-4" />}
          Criar operador
        </button>
      </form>

      <section className="rounded-lg border border-light-outline-variant bg-white p-4">
        <h2 className="mb-3 flex items-center gap-2 font-headline text-title-md text-brand-navy">
          <Users className="h-5 w-5 text-brand-orange" />
          Equipa ({operators.length})
        </h2>
        {loading ? (
          <div className="grid place-items-center py-10">
            <Loader2 className="h-5 w-5 animate-spin text-brand-orange" />
          </div>
        ) : (
          <div className="space-y-2">
            {operators.map((operator) => (
              <div
                key={operator.id}
                className="rounded-md border border-light-outline-variant p-3"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-semibold text-brand-navy">{operator.name}</p>
                      <span className="rounded-full bg-light-surface-container px-2 py-0.5 text-[11px] font-semibold text-brand-navy">
                        {roleLabels[operator.role] || operator.role}
                      </span>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                          operator.active
                            ? 'bg-success-container text-on-success-container'
                            : 'bg-light-error-container text-light-on-error-container'
                        }`}
                      >
                        {operator.active ? 'Activo' : 'Inactivo'}
                      </span>
                    </div>
                    <p className="mt-0.5 text-body-sm text-light-on-surface-variant">
                      {operator.email} · {operator.phone}
                    </p>
                  </div>
                  {operator.role !== 'admin' && (
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => startEdit(operator)}
                        className="btn-outline px-3 py-1.5 text-label-md"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                        Editar
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleActive(operator)}
                        className="btn-outline px-3 py-1.5 text-label-md"
                      >
                        <Power className="h-3.5 w-3.5" />
                        {operator.active ? 'Desactivar' : 'Activar'}
                      </button>
                      <button
                        type="button"
                        onClick={() => removeOperator(operator)}
                        className="btn-outline px-3 py-1.5 text-label-md text-light-error"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Eliminar
                      </button>
                    </div>
                  )}
                </div>

                {editingId === operator.id && (
                  <form
                    onSubmit={handleUpdate}
                    className="mt-3 grid gap-3 border-t border-light-outline-variant pt-3 sm:grid-cols-2 xl:grid-cols-3"
                  >
                    <label className="flex flex-col gap-1">
                      <span className={labelClass}>Nome</span>
                      <input
                        required
                        value={editForm.name}
                        onChange={(event) => setEditForm({ ...editForm, name: event.target.value })}
                        className={inputClass}
                      />
                    </label>
                    <label className="flex flex-col gap-1">
                      <span className={labelClass}>Email</span>
                      <input
                        required
                        type="email"
                        value={editForm.email}
                        onChange={(event) => setEditForm({ ...editForm, email: event.target.value })}
                        className={inputClass}
                      />
                    </label>
                    <label className="flex flex-col gap-1">
                      <span className={labelClass}>Telefone</span>
                      <input
                        required
                        value={editForm.phone}
                        onChange={(event) => setEditForm({ ...editForm, phone: event.target.value })}
                        className={`${inputClass} font-mono`}
                      />
                    </label>
                    <label className="flex flex-col gap-1">
                      <span className={labelClass}>Função</span>
                      <select
                        value={editForm.role}
                        onChange={(event) => setEditForm({ ...editForm, role: event.target.value })}
                        className={inputClass}
                      >
                        <option value="operator">Operador</option>
                        <option value="agent">Estafeta</option>
                      </select>
                    </label>
                    <label className="flex flex-col gap-1">
                      <span className={labelClass}>Nova palavra-passe (opcional)</span>
                      <input
                        type="password"
                        minLength={6}
                        value={editForm.password}
                        onChange={(event) => setEditForm({ ...editForm, password: event.target.value })}
                        autoComplete="new-password"
                        className={inputClass}
                      />
                    </label>
                    <label className="flex items-center gap-2 self-end pb-2">
                      <input
                        type="checkbox"
                        checked={editForm.active}
                        onChange={(event) => setEditForm({ ...editForm, active: event.target.checked })}
                        className="h-4 w-4 rounded border-light-outline text-brand-orange focus:ring-brand-orange"
                      />
                      <span className="text-body-sm text-brand-navy">Conta activa</span>
                    </label>
                    <div className="flex gap-2 sm:col-span-2 xl:col-span-3">
                      <button type="submit" disabled={saving} className="btn-primary">
                        {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                        Guardar operador
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingId(null)}
                        className="btn-outline"
                      >
                        Cancelar
                      </button>
                    </div>
                  </form>
                )}
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
