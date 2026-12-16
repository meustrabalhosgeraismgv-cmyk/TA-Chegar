import { useState } from 'react';
import {
  Building2,
  CheckCircle2,
  CreditCard,
  Loader2,
  Lock,
  Mail,
  MapPin,
  Phone,
  Save,
  ShieldCheck,
  UserRound,
} from 'lucide-react';
import api, { getErrorMessage } from '../services/api';
import { useAuth, type AuthUser } from '../services/auth';
import LocationSelect, { type LocationValue } from './LocationSelect';
import PhotoInput from './PhotoInput';

interface ProfileFormProps {
  onSaved?: (user: AuthUser) => void;
}

const ProfileForm = ({ onSaved }: ProfileFormProps) => {
  const { user, updateUser } = useAuth();
  const [name, setName] = useState(user?.name || '');
  const [email, setEmail] = useState(user?.email || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [documentNumber, setDocumentNumber] = useState(user?.documentNumber || '');
  const [address, setAddress] = useState(user?.address || '');
  const [photo, setPhoto] = useState<string | undefined>(user?.photo);
  const [location, setLocation] = useState<LocationValue>({
    province: user?.province || 'Huambo',
    municipality: user?.municipality || user?.city || 'Huambo',
    neighborhood: user?.neighborhood || '',
  });
  const [accountType, setAccountType] = useState<'particular' | 'droplink' | 'empresa'>(
    user?.accountType === 'droplink' || user?.accountType === 'empresa'
      ? user.accountType
      : 'particular'
  );
  const [storeName, setStoreName] = useState(user?.storeName || '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordSaving, setPasswordSaving] = useState(false);
  const [passwordError, setPasswordError] = useState('');
  const [passwordSaved, setPasswordSaved] = useState(false);

  const isClient = user?.role === 'client';

  const handlePasswordChange = async (event: React.FormEvent) => {
    event.preventDefault();
    setPasswordError('');
    setPasswordSaved(false);
    if (newPassword.length < 6) {
      setPasswordError('A nova palavra-passe deve ter pelo menos 6 caracteres.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordError('A confirmação não corresponde à nova palavra-passe.');
      return;
    }
    setPasswordSaving(true);
    try {
      await api.put('/auth/password', { currentPassword, newPassword });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setPasswordSaved(true);
    } catch (err) {
      setPasswordError(getErrorMessage(err, 'Não foi possível alterar a palavra-passe.'));
    } finally {
      setPasswordSaving(false);
    }
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setSaving(true);
    setError('');
    setSaved(false);
    try {
      const payload: Record<string, unknown> = {
        name,
        email,
        phone,
        photo: photo ?? null,
        address,
        documentNumber,
        province: location.province,
        municipality: location.municipality,
        neighborhood: location.neighborhood,
        city: location.municipality,
      };
      if (isClient) {
        payload.accountType = accountType;
        payload.storeName = accountType === 'particular' ? undefined : storeName || name;
      }
      const { data } = await api.put<{ user: AuthUser }>('/auth/profile', payload);
      updateUser(data.user);
      setSaved(true);
      onSaved?.(data.user);
    } catch (err) {
      setError(getErrorMessage(err, 'Não foi possível guardar os dados do perfil.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
    <form
      onSubmit={handleSubmit}
      className="space-y-4 rounded-lg border border-light-outline-variant bg-white p-4 sm:p-5"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-headline text-title-md text-brand-navy">Dados do perfil</h2>
          <p className="mt-1 text-body-sm text-light-on-surface-variant">
            Complete todos os seus dados e adicione uma foto para maior segurança da conta.
          </p>
        </div>
        {photo ? (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-success-container px-2.5 py-1 text-[11px] font-semibold text-on-success-container">
            <CheckCircle2 className="h-3.5 w-3.5" />
            Foto adicionada
          </span>
        ) : (
          <span className="rounded-full bg-warning-container px-2.5 py-1 text-[11px] font-semibold text-on-warning-container">
            Foto em falta
          </span>
        )}
      </div>

      <div className="rounded-lg bg-light-surface-container-low p-3">
        <PhotoInput
          value={photo}
          onChange={(value) => {
            setPhoto(value ?? undefined);
            setSaved(false);
          }}
          name={name}
          hint="Recomendada uma foto nítida do rosto ou o logótipo da loja/empresa, para confirmar a identidade."
        />
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <label className="flex flex-col gap-1">
          <span className="font-label text-label-md text-brand-navy">Nome completo</span>
          <div className="relative">
            <UserRound className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-light-on-surface-variant" />
            <input
              required
              value={name}
              onChange={(event) => {
                setName(event.target.value);
                setSaved(false);
              }}
              placeholder="Nome completo"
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
              onChange={(event) => {
                setDocumentNumber(event.target.value);
                setSaved(false);
              }}
              placeholder="Documento de identificação"
              className="field field-icon"
            />
          </div>
        </label>

        <label className="flex flex-col gap-1">
          <span className="font-label text-label-md text-brand-navy">Email</span>
          <div className="relative">
            <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-light-on-surface-variant" />
            <input
              required
              type="email"
              value={email}
              onChange={(event) => {
                setEmail(event.target.value);
                setSaved(false);
              }}
              placeholder="voce@exemplo.ao"
              autoComplete="email"
              className="field field-icon"
            />
          </div>
        </label>

        <label className="flex flex-col gap-1">
          <span className="font-label text-label-md text-brand-navy">Telefone / WhatsApp</span>
          <div className="relative">
            <Phone className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-light-on-surface-variant" />
            <input
              required
              value={phone}
              onChange={(event) => {
                setPhone(event.target.value);
                setSaved(false);
              }}
              placeholder="+244 923 000 000"
              autoComplete="tel"
              className="field field-icon font-mono"
            />
          </div>
        </label>

        <label className="flex flex-col gap-1 sm:col-span-2">
          <span className="font-label text-label-md text-brand-navy">Endereço completo</span>
          <div className="relative">
            <MapPin className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-light-on-surface-variant" />
            <input
              required
              value={address}
              onChange={(event) => {
                setAddress(event.target.value);
                setSaved(false);
              }}
              placeholder="Rua, casa, ponto de referência"
              autoComplete="street-address"
              className="field field-icon"
            />
          </div>
        </label>
      </div>

      <LocationSelect
        idPrefix="profile"
        legend="Localização real (província, município e bairro)"
        value={location}
        onChange={(next) => {
          setLocation(next);
          setSaved(false);
        }}
      />

      {isClient && (
        <div className="space-y-3 rounded-lg border border-light-outline-variant p-3">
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
                  onClick={() => {
                    setAccountType(option.key);
                    setSaved(false);
                  }}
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
          {accountType !== 'particular' && (
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-md text-brand-navy">Nome da loja / empresa</span>
              <div className="relative">
                <Building2 className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-light-on-surface-variant" />
                <input
                  value={storeName}
                  onChange={(event) => {
                    setStoreName(event.target.value);
                    setSaved(false);
                  }}
                  placeholder="Ex.: Boutique Kamba"
                  className="field field-icon"
                />
              </div>
            </label>
          )}
        </div>
      )}

      {error && (
        <p className="rounded bg-light-error-container px-3 py-2 text-body-sm text-light-on-error-container">
          {error}
        </p>
      )}
      {saved && (
        <p className="flex items-center gap-1.5 rounded bg-success-container px-3 py-2 text-body-sm text-on-success-container">
          <CheckCircle2 className="h-4 w-4" />
          Dados actualizados com sucesso.
        </p>
      )}

      <button type="submit" disabled={saving} className="btn-primary w-full sm:w-auto">
        {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
        Guardar dados
      </button>
    </form>

    <form
      onSubmit={handlePasswordChange}
      className="space-y-4 rounded-lg border border-light-outline-variant bg-white p-4 sm:p-5"
    >
      <div>
        <h2 className="flex items-center gap-2 font-headline text-title-md text-brand-navy">
          <ShieldCheck className="h-5 w-5 text-brand-orange" />
          Alterar palavra-passe
        </h2>
        <p className="mt-1 text-body-sm text-light-on-surface-variant">
          Use uma palavra-passe forte e única para proteger a sua conta.
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <label className="flex flex-col gap-1">
          <span className="font-label text-label-md text-brand-navy">Palavra-passe actual</span>
          <div className="relative">
            <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-light-on-surface-variant" />
            <input
              required
              type="password"
              value={currentPassword}
              onChange={(event) => {
                setCurrentPassword(event.target.value);
                setPasswordSaved(false);
              }}
              autoComplete="current-password"
              className="field field-icon"
            />
          </div>
        </label>
        <label className="flex flex-col gap-1">
          <span className="font-label text-label-md text-brand-navy">Nova palavra-passe</span>
          <div className="relative">
            <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-light-on-surface-variant" />
            <input
              required
              type="password"
              value={newPassword}
              onChange={(event) => {
                setNewPassword(event.target.value);
                setPasswordSaved(false);
              }}
              autoComplete="new-password"
              className="field field-icon"
            />
          </div>
        </label>
        <label className="flex flex-col gap-1">
          <span className="font-label text-label-md text-brand-navy">Confirmar nova palavra-passe</span>
          <div className="relative">
            <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-light-on-surface-variant" />
            <input
              required
              type="password"
              value={confirmPassword}
              onChange={(event) => {
                setConfirmPassword(event.target.value);
                setPasswordSaved(false);
              }}
              autoComplete="new-password"
              className="field field-icon"
            />
          </div>
        </label>
      </div>

      {passwordError && (
        <p className="rounded bg-light-error-container px-3 py-2 text-body-sm text-light-on-error-container">
          {passwordError}
        </p>
      )}
      {passwordSaved && (
        <p className="flex items-center gap-1.5 rounded bg-success-container px-3 py-2 text-body-sm text-on-success-container">
          <CheckCircle2 className="h-4 w-4" />
          Palavra-passe alterada com sucesso.
        </p>
      )}

      <button type="submit" disabled={passwordSaving} className="btn-outline">
        {passwordSaving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Lock className="h-4 w-4" />}
        Alterar palavra-passe
      </button>
    </form>
    </>
  );
};

export default ProfileForm;
