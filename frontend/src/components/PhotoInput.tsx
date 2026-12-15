import { useRef, useState } from 'react';
import { Camera, Loader2, Trash2, UserRound } from 'lucide-react';

interface PhotoInputProps {
  value?: string;
  onChange: (value: string | null) => void;
  name?: string;
  hint?: string;
  size?: 'md' | 'lg';
}

const MAX_PHOTO_LENGTH = 550000;

const resizePhoto = (file: File): Promise<string> =>
  new Promise((resolve, reject) => {
    if (!file.type.startsWith('image/')) {
      reject(new Error('Seleccione uma imagem válida (JPG, PNG ou WEBP).'));
      return;
    }
    if (file.size > 8 * 1024 * 1024) {
      reject(new Error('A imagem não pode exceder 8 MB.'));
      return;
    }
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Não foi possível ler a imagem.'));
    reader.onload = () => {
      const image = new Image();
      image.onerror = () => reject(new Error('A imagem seleccionada é inválida.'));
      image.onload = () => {
        const maxSide = 512;
        const scale = Math.min(1, maxSide / image.width, maxSide / image.height);
        const width = Math.max(1, Math.round(image.width * scale));
        const height = Math.max(1, Math.round(image.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const context = canvas.getContext('2d');
        if (!context) {
          reject(new Error('Não foi possível processar a imagem.'));
          return;
        }
        context.fillStyle = '#ffffff';
        context.fillRect(0, 0, width, height);
        context.drawImage(image, 0, 0, width, height);
        let quality = 0.82;
        let dataUrl = canvas.toDataURL('image/jpeg', quality);
        while (dataUrl.length > MAX_PHOTO_LENGTH && quality > 0.4) {
          quality -= 0.1;
          dataUrl = canvas.toDataURL('image/jpeg', quality);
        }
        if (dataUrl.length > 600000) {
          reject(new Error('A foto continua demasiado grande. Escolha outra imagem.'));
          return;
        }
        resolve(dataUrl);
      };
      image.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });

const PhotoInput = ({
  value,
  onChange,
  name,
  hint = 'JPG, PNG ou WEBP. A foto é reduzida automaticamente para carregar mais rápido.',
  size = 'lg',
}: PhotoInputProps) => {
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const handleFile = async (file?: File) => {
    if (!file) return;
    setBusy(true);
    setError('');
    try {
      const dataUrl = await resizePhoto(file);
      onChange(dataUrl);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Não foi possível carregar a foto.');
    } finally {
      setBusy(false);
      if (inputRef.current) inputRef.current.value = '';
    }
  };

  const avatarSize = size === 'lg' ? 'h-20 w-20' : 'h-14 w-14';

  return (
    <div className="flex flex-wrap items-center gap-3">
      <div
        className={`relative grid ${avatarSize} shrink-0 place-items-center overflow-hidden rounded-full border border-light-outline-variant bg-light-surface-container`}
      >
        {value ? (
          <img src={value} alt="Foto de perfil" className="h-full w-full object-cover" />
        ) : (
          <UserRound className="h-8 w-8 text-light-on-surface-variant" />
        )}
        {busy && (
          <span className="absolute inset-0 grid place-items-center bg-brand-navy/60 text-white">
            <Loader2 className="h-5 w-5 animate-spin" />
          </span>
        )}
      </div>

      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            disabled={busy}
            className="btn-outline px-3 py-1.5 text-label-md"
          >
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Camera className="h-4 w-4" />}
            {value ? 'Alterar foto' : 'Carregar foto'}
          </button>
          {value && (
            <button
              type="button"
              onClick={() => {
                onChange(null);
                setError('');
              }}
              disabled={busy}
              className="btn-ghost px-3 py-1.5 text-label-md text-light-error"
            >
              <Trash2 className="h-4 w-4" />
              Remover
            </button>
          )}
        </div>
        <p className="mt-1.5 text-[11px] text-light-on-surface-variant">
          {value ? `Foto de ${name || 'perfil'} pronta para guardar.` : hint}
        </p>
        {error && <p className="mt-1 text-[11px] text-light-error">{error}</p>}
      </div>

      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        className="hidden"
        aria-label="Escolher foto de perfil"
        onChange={(event) => void handleFile(event.target.files?.[0])}
      />
    </div>
  );
};

export default PhotoInput;
