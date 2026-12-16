import { useEffect, useState, type FormEvent } from 'react';
import {
  CheckCircle2,
  Image as ImageIcon,
  Loader2,
  Pencil,
  Power,
  Save,
  Trash2,
  Upload,
} from 'lucide-react';
import api, { getErrorMessage } from '../services/api';
import { useSiteConfig } from '../services/SiteConfig';
import type { SiteItem, SiteItemCategory } from '../data/site';

const inputClass = 'field';
const labelClass = 'font-label text-label-md text-brand-navy';

const SITE_ITEM_CATEGORIES: Array<{ value: SiteItemCategory; label: string }> = [
  { value: 'servico', label: 'Serviço' },
  { value: 'zona', label: 'Zona' },
  { value: 'geral', label: 'Outro item' },
];

const SITE_ITEM_ICONS = [
  { value: 'package', label: 'Pacote' },
  { value: 'bike', label: 'Motorizada' },
  { value: 'swap', label: 'Corredor / Troca' },
  { value: 'file', label: 'Documento' },
  { value: 'building', label: 'Empresa' },
  { value: 'cart', label: 'Loja / Carrinho' },
  { value: 'plane', label: 'Aéreo' },
  { value: 'truck', label: 'Camião' },
];

interface SiteItemFormState {
  category: SiteItemCategory;
  title: string;
  subtitle: string;
  description: string;
  price: string;
  cta: string;
  link: string;
  icon: string;
  image: string;
  route: string;
  active: boolean;
  order: string;
}

const emptySiteItemForm: SiteItemFormState = {
  category: 'servico',
  title: '',
  subtitle: '',
  description: '',
  price: '',
  cta: 'Solicitar',
  link: '',
  icon: 'package',
  image: '',
  route: '',
  active: true,
  order: '0',
};

const compressImageFile = (file: File): Promise<string> =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Não foi possível ler a imagem.'));
    reader.onload = () => {
      const img = new window.Image();
      img.onerror = () => reject(new Error('O ficheiro escolhido não é uma imagem válida.'));
      img.onload = () => {
        const maxSide = 1200;
        const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
        const width = Math.max(1, Math.round(img.width * scale));
        const height = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Não foi possível processar a imagem.'));
          return;
        }
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, width, height);
        ctx.drawImage(img, 0, 0, width, height);
        let quality = 0.82;
        let dataUrl = canvas.toDataURL('image/jpeg', quality);
        while (dataUrl.length > 850000 && quality > 0.4) {
          quality -= 0.1;
          dataUrl = canvas.toDataURL('image/jpeg', quality);
        }
        if (dataUrl.length > 900000) {
          reject(new Error('A imagem é demasiado grande. Escolha uma imagem mais leve.'));
          return;
        }
        resolve(dataUrl);
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });

export const OpsSiteItemsPanel = () => {
  const { routes, refresh } = useSiteConfig();
  const [items, setItems] = useState<SiteItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<SiteItemFormState>(emptySiteItemForm);

  const load = async () => {
    const { data } = await api.get<{ items: SiteItem[] }>('/ops/site-items');
    setItems(data.items);
  };

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        await load();
      } catch (err) {
        if (active) setError(getErrorMessage(err, 'Não foi possível carregar os itens do site.'));
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const resetForm = () => {
    setForm(emptySiteItemForm);
    setEditingId(null);
  };

  const startEdit = (item: SiteItem) => {
    setEditingId(item.id);
    setSaved('');
    setError('');
    setForm({
      category: item.category,
      title: item.title,
      subtitle: item.subtitle || '',
      description: item.description || '',
      price: item.price || '',
      cta: item.cta || '',
      link: item.link || '',
      icon: item.icon || 'package',
      image: item.image || '',
      route: item.route || '',
      active: item.active !== false,
      order: String(item.order ?? 0),
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleImageFile = async (file: File | undefined) => {
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setError('Formato inválido. Utilize JPG, PNG ou WEBP.');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setError('A imagem é demasiado grande. Escolha um ficheiro até 5 MB.');
      return;
    }
    setUploadingImage(true);
    setError('');
    try {
      const dataUrl = await compressImageFile(file);
      setForm((prev) => ({ ...prev, image: dataUrl }));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Não foi possível processar a imagem.');
    } finally {
      setUploadingImage(false);
    }
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setSaving(true);
    setError('');
    setSaved('');
    try {
      const payload = {
        category: form.category,
        title: form.title,
        subtitle: form.subtitle,
        description: form.description,
        price: form.price,
        cta: form.cta,
        link: form.link,
        icon: form.icon,
        image: form.image,
        route: form.route,
        active: form.active,
        order: Number(form.order) || 0,
      };
      if (editingId) {
        await api.patch(`/ops/site-items/${editingId}`, payload);
        setSaved('Item actualizado com sucesso.');
      } else {
        await api.post('/ops/site-items', payload);
        setSaved('Item criado com sucesso.');
      }
      await load();
      await refresh();
      resetForm();
    } catch (err) {
      setError(getErrorMessage(err, 'Não foi possível guardar o item do site.'));
    } finally {
      setSaving(false);
    }
  };

  const toggleActive = async (item: SiteItem) => {
    setError('');
    setSaved('');
    try {
      await api.patch(`/ops/site-items/${item.id}`, { active: item.active === false });
      await load();
      await refresh();
      setSaved(item.active === false ? 'Item activado.' : 'Item desactivado.');
    } catch (err) {
      setError(getErrorMessage(err, 'Não foi possível actualizar o item.'));
    }
  };

  const removeItem = async (item: SiteItem) => {
    if (!window.confirm(`Eliminar o item "${item.title}"?`)) return;
    setError('');
    setSaved('');
    try {
      await api.delete(`/ops/site-items/${item.id}`);
      await load();
      await refresh();
      if (editingId === item.id) resetForm();
      setSaved('Item eliminado.');
    } catch (err) {
      setError(getErrorMessage(err, 'Não foi possível eliminar o item.'));
    }
  };

  return (
    <div className="space-y-4">
      <div>
        <h1 className="font-display text-headline-lg font-bold text-brand-navy">Itens do site</h1>
        <p className="text-body-sm text-light-on-surface-variant">
          Serviços, zonas e outros conteúdos públicos com imagem. As alterações aparecem no site
          após guardar.
        </p>
      </div>

      {error && (
        <p className="rounded bg-light-error-container px-3 py-2 text-body-sm text-light-on-error-container">
          {error}
        </p>
      )}
      {saved && (
        <p className="flex items-center gap-1.5 rounded bg-success-container px-3 py-2 text-body-sm text-on-success-container">
          <CheckCircle2 className="h-4 w-4" />
          {saved}
        </p>
      )}

      <form
        onSubmit={handleSubmit}
        className="grid gap-3 rounded-lg border border-light-outline-variant bg-white p-4 sm:grid-cols-2"
      >
        <div className="flex items-center gap-2 sm:col-span-2">
          <ImageIcon className="h-5 w-5 text-brand-orange" />
          <h2 className="font-headline text-title-md text-brand-navy">
            {editingId ? 'Editar item' : 'Novo item'}
          </h2>
        </div>

        <label className="flex flex-col gap-1">
          <span className={labelClass}>Categoria</span>
          <select
            value={form.category}
            onChange={(event) =>
              setForm({ ...form, category: event.target.value as SiteItemCategory })
            }
            className={inputClass}
          >
            {SITE_ITEM_CATEGORIES.map((category) => (
              <option key={category.value} value={category.value}>
                {category.label}
              </option>
            ))}
          </select>
        </label>

        <label className="flex flex-col gap-1">
          <span className={labelClass}>Título</span>
          <input
            required
            value={form.title}
            onChange={(event) => setForm({ ...form, title: event.target.value })}
            placeholder="Ex.: Tá Chegar Kwik - Huambo"
            className={inputClass}
          />
        </label>

        <label className="flex flex-col gap-1">
          <span className={labelClass}>Subtítulo</span>
          <input
            value={form.subtitle}
            onChange={(event) => setForm({ ...form, subtitle: event.target.value })}
            placeholder="Frase curta de apresentação"
            className={inputClass}
          />
        </label>

        <label className="flex flex-col gap-1">
          <span className={labelClass}>Preço / etiqueta</span>
          <input
            value={form.price}
            onChange={(event) => setForm({ ...form, price: event.target.value })}
            placeholder="Ex.: Desde 5.000 Kz"
            className={inputClass}
          />
        </label>

        <label className="flex flex-col gap-1 sm:col-span-2">
          <span className={labelClass}>Descrição</span>
          <textarea
            rows={3}
            value={form.description}
            onChange={(event) => setForm({ ...form, description: event.target.value })}
            className={`${inputClass} resize-y`}
          />
        </label>

        <label className="flex flex-col gap-1">
          <span className={labelClass}>Texto do botão</span>
          <input
            value={form.cta}
            onChange={(event) => setForm({ ...form, cta: event.target.value })}
            placeholder="Solicitar"
            className={inputClass}
          />
        </label>

        <label className="flex flex-col gap-1">
          <span className={labelClass}>Link (opcional)</span>
          <input
            value={form.link}
            onChange={(event) => setForm({ ...form, link: event.target.value })}
            placeholder="https://... ou /tarifas"
            className={inputClass}
          />
        </label>

        <label className="flex flex-col gap-1">
          <span className={labelClass}>Ícone</span>
          <select
            value={form.icon}
            onChange={(event) => setForm({ ...form, icon: event.target.value })}
            className={inputClass}
          >
            {SITE_ITEM_ICONS.map((icon) => (
              <option key={icon.value} value={icon.value}>
                {icon.label}
              </option>
            ))}
          </select>
        </label>

        <label className="flex flex-col gap-1">
          <span className={labelClass}>Rota / Zona associada (opcional)</span>
          <select
            value={form.route}
            onChange={(event) => setForm({ ...form, route: event.target.value })}
            className={inputClass}
          >
            <option value="">Sem rota associada</option>
            {routes.map((route) => (
              <option key={route.id} value={route.id}>
                {route.label}
              </option>
            ))}
          </select>
        </label>

        <label className="flex flex-col gap-1">
          <span className={labelClass}>Ordem</span>
          <input
            type="number"
            min={0}
            max={9999}
            value={form.order}
            onChange={(event) => setForm({ ...form, order: event.target.value })}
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
          <span className="text-body-sm text-brand-navy">Item visível no site</span>
        </label>

        <div className="space-y-3 rounded-md border border-light-outline-variant bg-light-surface-container-lowest p-3 sm:col-span-2">
          <p className={labelClass}>Imagem do item (opcional)</p>
          {form.image && (
            <div className="flex flex-wrap items-start gap-3">
              <img
                src={form.image}
                alt="Pré-visualização"
                className="h-36 w-56 rounded object-cover"
              />
              <button
                type="button"
                onClick={() => setForm({ ...form, image: '' })}
                className="btn-outline px-3 py-1.5 text-label-md"
              >
                <Trash2 className="h-4 w-4" />
                Remover imagem
              </button>
            </div>
          )}
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="flex flex-col gap-1">
              <span className="text-label-sm font-semibold text-light-secondary">
                Carregar imagem (JPG, PNG ou WEBP)
              </span>
              <span className="inline-flex cursor-pointer items-center gap-2 rounded border border-light-outline-variant bg-white px-3 py-2 text-body-sm text-brand-navy hover:border-brand-orange">
                {uploadingImage ? (
                  <Loader2 className="h-4 w-4 animate-spin text-brand-orange" />
                ) : (
                  <Upload className="h-4 w-4 text-brand-orange" />
                )}
                {uploadingImage ? 'A processar...' : 'Escolher ficheiro'}
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  disabled={uploadingImage}
                  onChange={(event) => {
                    const file = event.target.files?.[0];
                    event.target.value = '';
                    void handleImageFile(file);
                  }}
                  className="sr-only"
                />
              </span>
            </label>
            <label className="flex flex-col gap-1">
              <span className="text-label-sm font-semibold text-light-secondary">
                Ou URL da imagem
              </span>
              <input
                value={form.image.startsWith('data:') ? '' : form.image}
                onChange={(event) => setForm({ ...form, image: event.target.value })}
                placeholder="https://... ou /brand/imagem.jpg"
                className={inputClass}
              />
            </label>
          </div>
          {form.image.startsWith('data:') && (
            <p className="text-[11px] text-light-on-surface-variant">
              Imagem carregada do dispositivo e optimizada automaticamente.
            </p>
          )}
        </div>

        <div className="flex flex-wrap gap-2 sm:col-span-2">
          <button type="submit" disabled={saving || uploadingImage} className="btn-primary">
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
            {editingId ? 'Guardar alterações' : 'Criar item'}
          </button>
          {editingId && (
            <button type="button" onClick={resetForm} className="btn-outline">
              Cancelar edição
            </button>
          )}
        </div>
      </form>

      <section className="rounded-lg border border-light-outline-variant bg-white p-4">
        <h2 className="font-headline text-title-md text-brand-navy">
          Itens registados ({items.length})
        </h2>
        {loading ? (
          <div className="grid place-items-center py-10">
            <Loader2 className="h-5 w-5 animate-spin text-brand-orange" />
          </div>
        ) : items.length === 0 ? (
          <p className="mt-3 text-body-sm text-light-on-surface-variant">
            Ainda não existem itens do site registados.
          </p>
        ) : (
          <div className="mt-3 space-y-2">
            {items.map((item) => (
              <div
                key={item.id}
                className="flex flex-wrap items-start justify-between gap-3 rounded-md border border-light-outline-variant p-3"
              >
                <div className="flex min-w-0 items-start gap-3">
                  {item.image ? (
                    <img
                      src={item.image}
                      alt={item.title}
                      className="h-16 w-20 shrink-0 rounded object-cover"
                    />
                  ) : (
                    <span className="grid h-16 w-20 shrink-0 place-items-center rounded bg-light-surface-container text-light-secondary">
                      <ImageIcon className="h-5 w-5" />
                    </span>
                  )}
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-headline text-title-md text-brand-navy">{item.title}</p>
                      <span className="rounded-full bg-brand-orange-tint px-2 py-0.5 text-[11px] font-semibold text-light-secondary">
                        {SITE_ITEM_CATEGORIES.find((c) => c.value === item.category)?.label ||
                          item.category}
                      </span>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                          item.active === false
                            ? 'bg-light-surface-container text-light-on-surface-variant'
                            : 'bg-success-container text-on-success-container'
                        }`}
                      >
                        {item.active === false ? 'Oculto' : 'Visível'}
                      </span>
                    </div>
                    {item.subtitle && (
                      <p className="text-label-md text-light-secondary">{item.subtitle}</p>
                    )}
                    {item.description && (
                      <p className="mt-1 line-clamp-2 text-body-sm text-light-on-surface-variant">
                        {item.description}
                      </p>
                    )}
                    <p className="mt-1 text-[11px] text-light-on-surface-variant">
                      Ordem {item.order}
                      {item.price ? ` · ${item.price}` : ''}
                      {item.route ? ` · Rota: ${item.route}` : ''}
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() => startEdit(item)}
                    className="btn-outline px-2.5 py-1.5 text-label-sm"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                    Editar
                  </button>
                  <button
                    type="button"
                    onClick={() => void toggleActive(item)}
                    className="btn-outline px-2.5 py-1.5 text-label-sm"
                  >
                    <Power className="h-3.5 w-3.5" />
                    {item.active === false ? 'Activar' : 'Ocultar'}
                  </button>
                  <button
                    type="button"
                    onClick={() => void removeItem(item)}
                    className="inline-flex items-center gap-1 rounded border border-light-error/40 px-2.5 py-1.5 text-label-sm font-semibold text-light-error hover:bg-light-error-container"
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
