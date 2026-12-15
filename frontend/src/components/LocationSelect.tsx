import { useId } from 'react';
import { useAdministrativeData } from '../services/geoData';

export interface LocationValue {
  province: string;
  municipality: string;
  neighborhood: string;
}

interface LocationSelectProps {
  value: LocationValue;
  onChange: (next: LocationValue) => void;
  idPrefix?: string;
  legend?: string;
  disabled?: boolean;
}

const LocationSelect = ({
  value,
  onChange,
  idPrefix,
  legend,
  disabled = false,
}: LocationSelectProps) => {
  const generatedId = useId().replace(/:/g, '');
  const prefix = idPrefix || generatedId;
  const { provinces, municipalitiesFor, bairrosFor, findProvince, loading, error } =
    useAdministrativeData();

  const municipalities = municipalitiesFor(value.province);
  const bairros = bairrosFor(value.province, value.municipality);
  const datalistId = `${prefix}-bairros`;
  const provinceKnown = provinces.some((province) => province.name === value.province);
  const municipalityKnown = municipalities.some(
    (municipality) => municipality.name === value.municipality
  );

  const handleProvince = (provinceName: string) => {
    const province = findProvince(provinceName);
    const municipality =
      province?.municipalities.find((item) => item.name === province.seat)?.name ||
      province?.municipalities[0]?.name ||
      '';
    onChange({ province: provinceName, municipality, neighborhood: '' });
  };

  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
      {legend && (
        <p className="text-[11px] font-semibold uppercase tracking-wide text-light-on-surface-variant sm:col-span-3">
          {legend}
        </p>
      )}
      <label className="flex flex-col gap-1">
        <span className="font-label text-label-md text-brand-navy">Província</span>
        <select
          required
          disabled={disabled || loading}
          value={value.province}
          onChange={(event) => handleProvince(event.target.value)}
          className="field"
        >
          {!provinceKnown && value.province && <option value={value.province}>{value.province}</option>}
          {provinces.map((province) => (
            <option key={province.id} value={province.name}>
              {province.name}
            </option>
          ))}
        </select>
      </label>

      <label className="flex flex-col gap-1">
        <span className="font-label text-label-md text-brand-navy">Município</span>
        <select
          required
          disabled={disabled || loading || !value.province}
          value={value.municipality}
          onChange={(event) =>
            onChange({ ...value, municipality: event.target.value, neighborhood: '' })
          }
          className="field"
        >
          {!municipalityKnown && value.municipality && (
            <option value={value.municipality}>{value.municipality}</option>
          )}
          {municipalities.map((municipality) => (
            <option key={municipality.id} value={municipality.name}>
              {municipality.name}
            </option>
          ))}
        </select>
      </label>

      <label className="flex flex-col gap-1">
        <span className="font-label text-label-md text-brand-navy">Bairro</span>
        <input
          required
          disabled={disabled}
          list={bairros.length > 0 ? datalistId : undefined}
          value={value.neighborhood}
          onChange={(event) => onChange({ ...value, neighborhood: event.target.value })}
          placeholder={bairros.length > 0 ? 'Seleccione ou escreva o bairro' : 'Escreva o bairro real'}
          className="field"
        />
        {bairros.length > 0 && (
          <datalist id={datalistId}>
            {bairros.map((bairro) => (
              <option key={bairro} value={bairro} />
            ))}
          </datalist>
        )}
      </label>

      {error && <p className="text-[11px] text-light-error sm:col-span-3">{error}</p>}
    </div>
  );
};

export default LocationSelect;
