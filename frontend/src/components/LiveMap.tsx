import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { MapContainer, Marker, Polyline, Popup, TileLayer, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { Clock, Map as MapIcon, MapPin, Navigation, Satellite } from 'lucide-react';
import {
  estimateTrip,
  formatDistance,
  formatDuration,
  formatRelative,
  type GeoPoint,
  type LiveLocation,
} from '../utils/geo';

export interface MapShipment {
  code: string;
  status?: string;
  statusIndex?: number;
  courier?: string;
  originGeo?: GeoPoint;
  destinationGeo?: GeoPoint;
  live?: LiveLocation | null;
  originLabel?: string;
  destinationLabel?: string;
}

interface LiveMapProps {
  shipments: MapShipment[];
  height?: number | string;
  focusCode?: string | null;
  self?: GeoPoint | null;
  className?: string;
}

const center: [number, number] = [-12.7761, 15.7392];

const icon = (html: string, size: number, anchor: [number, number], popupAnchor: [number, number] = [0, -size / 2]) =>
  L.divIcon({
    className: 'tce-map-icon',
    html,
    iconSize: [size, size],
    iconAnchor: anchor,
    popupAnchor,
  });

const originIcon = icon('<span class="tce-map-dot tce-map-dot--origin"></span>', 16, [8, 8]);
const destinationIcon = icon(
  '<span class="tce-map-pin"><svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 2C8.1 2 5 5.1 5 9c0 5.3 7 13 7 13s7-7.7 7-13c0-3.9-3.1-7-7-7zm0 9.5A2.5 2.5 0 1 1 12 6a2.5 2.5 0 0 0 0 5.5z"/></svg></span>',
  36,
  [18, 35]
);
const selfIcon = icon('<span class="tce-map-dot tce-map-dot--self"></span>', 22, [11, 11]);

const courierIcon = (heading?: number) =>
  icon(
    `<span class="tce-map-courier"><svg viewBox="0 0 24 24" aria-hidden="true" style="transform: rotate(${Math.round(heading ?? 0)}deg)"><polygon points="3 11 22 2 13 21 11 13 3 11" fill="currentColor"/></svg></span>`,
    40,
    [20, 20]
  );

const MapViewport = ({
  points,
  focus,
}: {
  points: [number, number][];
  focus: [number, number] | null;
}) => {
  const map = useMap();
  const key = `${points.map((point) => point.join(',')).join('|')}#${focus ? focus.join(',') : ''}`;

  useEffect(() => {
    if (focus) {
      map.setView(focus, Math.max(map.getZoom(), 14), { animate: false });
      return;
    }
    if (points.length === 0) return;
    if (points.length === 1) {
      map.setView(points[0], 14, { animate: false });
      return;
    }
    map.fitBounds(L.latLngBounds(points), { padding: [38, 38], maxZoom: 14, animate: false });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [map, key]);

  return null;
};

const LiveMap = ({
  shipments,
  height = 280,
  focusCode,
  self,
  className = '',
}: LiveMapProps) => {
  const valid = useMemo(
    () =>
      shipments
        .map((shipment) =>
          shipment.statusIndex === 7 ? { ...shipment, live: undefined } : shipment
        )
        .filter((shipment) => shipment.destinationGeo || shipment.live),
    [shipments]
  );

  const primary = useMemo(() => {
    if (focusCode) return valid.find((shipment) => shipment.code === focusCode);
    return valid.length === 1 ? valid[0] : undefined;
  }, [valid, focusCode]);

  const liveShipments = valid.filter((shipment) => shipment.live);
  const latestAt = liveShipments.reduce(
    (latest, shipment) => (shipment.live && shipment.live.at > latest ? shipment.live.at : latest),
    ''
  );

  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 15000);
    return () => window.clearInterval(timer);
  }, []);

  const [baseLayer, setBaseLayer] = useState<'satellite' | 'map'>('satellite');

  const [route, setRoute] = useState<[number, number][]>([]);
  const [routeMeta, setRouteMeta] = useState<{ distanceKm: number; minutes: number } | null>(null);
  const primaryKey = primary
    ? `${primary.code}:${primary.live?.lat}:${primary.live?.lng}:${primary.destinationGeo?.lat}:${primary.destinationGeo?.lng}`
    : '';

  useEffect(() => {
    if (!primary?.live || !primary.destinationGeo) {
      setRoute([]);
      setRouteMeta(null);
      return;
    }
    const from = primary.live;
    const to = primary.destinationGeo;
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 10000);
    let cancelled = false;
    setRouteMeta(null);

    fetch(
      `https://router.project-osrm.org/route/v1/driving/${from.lng},${from.lat};${to.lng},${to.lat}?overview=full&geometries=geojson`,
      { signal: controller.signal }
    )
      .then((response) => (response.ok ? response.json() : null))
      .then((data) => {
        if (cancelled || !data) return;
        const routeData = data.routes?.[0];
        const coordinates = routeData?.geometry?.coordinates;
        if (Array.isArray(coordinates)) {
          setRoute(
            coordinates.map(([lng, lat]: [number, number]) => [lat, lng] as [number, number])
          );
        }
        if (routeData && typeof routeData.distance === 'number' && typeof routeData.duration === 'number') {
          setRouteMeta({
            distanceKm: routeData.distance / 1000,
            minutes: Math.max(1, Math.round(routeData.duration / 60)),
          });
        }
      })
      .catch(() => {
        if (!cancelled) setRoute([]);
      })
      .finally(() => window.clearTimeout(timeout));

    return () => {
      cancelled = true;
      window.clearTimeout(timeout);
      controller.abort();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [primaryKey]);

  if (valid.length === 0) {
    return (
      <div
        style={{ height }}
        className={`grid place-items-center rounded-lg border border-dashed border-light-outline-variant bg-light-surface-container-low text-center ${className}`}
      >
        <div className="px-4">
          <MapPin className="mx-auto h-6 w-6 text-light-outline" />
          <p className="mt-1.5 text-body-sm text-light-on-surface-variant">
            Ainda sem localização para mostrar no mapa.
          </p>
        </div>
      </div>
    );
  }

  const points: [number, number][] = [];
  valid.forEach((shipment) => {
    if (shipment.originGeo) points.push([shipment.originGeo.lat, shipment.originGeo.lng]);
    if (shipment.destinationGeo) points.push([shipment.destinationGeo.lat, shipment.destinationGeo.lng]);
    if (shipment.live) points.push([shipment.live.lat, shipment.live.lng]);
  });
  if (self) points.push([self.lat, self.lng]);

  const focusPoint: [number, number] | null =
    focusCode && valid.length > 1 && primary?.live
      ? [primary.live.lat, primary.live.lng]
      : null;

  const primaryLive = primary?.live
    ? ([primary.live.lat, primary.live.lng] as [number, number])
    : null;
  const primaryDestination = primary?.destinationGeo
    ? ([primary.destinationGeo.lat, primary.destinationGeo.lng] as [number, number])
    : null;
  const primaryOrigin = primary?.originGeo
    ? ([primary.originGeo.lat, primary.originGeo.lng] as [number, number])
    : null;

  const trip =
    primary?.live && primary.destinationGeo
      ? routeMeta ?? estimateTrip(primary.live, primary.destinationGeo)
      : null;

  const liveLabel = primary
    ? primary.live
      ? 'Ao vivo'
      : primary.statusIndex === 7
        ? 'Entregue'
        : 'Rota da encomenda'
    : liveShipments.length > 0
      ? `${liveShipments.length} em rota`
      : 'Sem sinal GPS';
  const liveDotClass = primary
    ? primary.live
      ? 'bg-success'
      : 'bg-light-outline'
    : liveShipments.length > 0
      ? 'bg-success'
      : 'bg-light-outline';

  return (
    <div
      style={{ height }}
      className={`map-shell relative isolate z-0 overflow-hidden rounded-lg border border-light-outline-variant bg-light-surface-container-low ${className}`}
    >
      <MapContainer
        center={center}
        zoom={13}
        scrollWheelZoom={false}
        className="h-full w-full"
        attributionControl
      >
        {baseLayer === 'satellite' ? (
          <>
            <TileLayer
              key="esri-imagery"
              url="https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"
              attribution="Tiles &copy; Esri &mdash; Source: Esri, Maxar, Earthstar Geographics, and the GIS User Community"
              maxZoom={19}
            />
            <TileLayer
              key="esri-labels"
              url="https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}"
              attribution=""
              maxZoom={19}
              opacity={0.95}
              zIndex={2}
            />
          </>
        ) : (
          <TileLayer
            key="osm"
            url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            maxZoom={19}
          />
        )}
        <MapViewport points={points} focus={focusPoint} />

        {primary && primaryOrigin && primaryDestination && !primaryLive && (
          <Polyline
            positions={[primaryOrigin, primaryDestination]}
            pathOptions={{ color: '#002657', weight: 2, opacity: 0.45, dashArray: '5 8' }}
          />
        )}

        {primaryLive && primaryDestination && route.length > 1 && (
          <Polyline positions={route} pathOptions={{ color: '#F26522', weight: 4, opacity: 0.9 }} />
        )}
        {primaryLive && primaryDestination && route.length <= 1 && (
          <Polyline
            positions={[primaryLive, primaryDestination]}
            pathOptions={{ color: '#F26522', weight: 3, opacity: 0.85, dashArray: '6 8' }}
          />
        )}

        {valid.map((shipment) => (
          <ShipmentMarkers key={shipment.code} shipment={shipment} />
        ))}

        {self && (
          <Marker position={[self.lat, self.lng]} icon={selfIcon} zIndexOffset={500}>
            <Popup>
              <p className="font-label text-label-md font-bold text-brand-navy">A sua posição</p>
              <p className="text-[11px] text-light-on-surface-variant">Localização actual do dispositivo</p>
            </Popup>
          </Marker>
        )}
      </MapContainer>

      <div className="absolute left-2.5 top-2.5 z-[500] inline-flex rounded-lg border border-light-outline-variant bg-white/95 p-1 shadow-sm backdrop-blur">
        <button
          type="button"
          onClick={() => setBaseLayer('satellite')}
          aria-pressed={baseLayer === 'satellite'}
          className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-semibold transition-colors ${
            baseLayer === 'satellite'
              ? 'bg-brand-navy text-white'
              : 'text-brand-navy hover:bg-light-surface-container'
          }`}
        >
          <Satellite className="h-3 w-3" />
          Satélite HD
        </button>
        <button
          type="button"
          onClick={() => setBaseLayer('map')}
          aria-pressed={baseLayer === 'map'}
          className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-semibold transition-colors ${
            baseLayer === 'map'
              ? 'bg-brand-navy text-white'
              : 'text-brand-navy hover:bg-light-surface-container'
          }`}
        >
          <MapIcon className="h-3 w-3" />
          Mapa
        </button>
      </div>

      <div className="pointer-events-none absolute right-2.5 top-2.5 z-[500] flex flex-col items-end gap-1.5">
        <div className="rounded-lg border border-light-outline-variant bg-white/95 px-2.5 py-1.5 shadow-sm backdrop-blur">
          <div className="flex items-center gap-1.5 text-[11px] font-bold text-brand-navy">
            <span className={`inline-block h-2 w-2 rounded-full ${liveDotClass}`} />
            {liveLabel}
          </div>
          <p className="mt-0.5 flex items-center gap-1 text-[10px] text-light-on-surface-variant">
            <Clock className="h-3 w-3" />
            {latestAt ? `Actualizado ${formatRelative(latestAt, now)}` : 'A aguardar sinal GPS'}
          </p>
        </div>
        {trip && (
          <div className="flex items-center gap-2 rounded-lg border border-light-outline-variant bg-white/95 px-2.5 py-1.5 text-[10px] font-semibold text-brand-navy shadow-sm backdrop-blur">
            <span className="inline-flex items-center gap-1">
              <Navigation className="h-3 w-3 text-brand-orange" />
              {formatDistance(trip.distanceKm)}
            </span>
            <span className="text-light-outline">·</span>
            <span>~{formatDuration(trip.minutes)}</span>
          </div>
        )}
      </div>
    </div>
  );
};

const ShipmentMarkers = ({ shipment }: { shipment: MapShipment }) => (
  <>
    {shipment.originGeo && (
      <Marker position={[shipment.originGeo.lat, shipment.originGeo.lng]} icon={originIcon}>
        <Popup>
          <p className="font-label text-[10px] uppercase tracking-wide text-light-on-surface-variant">Origem</p>
          <p className="font-label text-label-md font-bold text-brand-navy">
            {shipment.originLabel || 'Local de recolha'}
          </p>
          <p className="font-mono text-[11px] text-light-on-surface-variant">{shipment.code}</p>
        </Popup>
      </Marker>
    )}

    {shipment.destinationGeo && (
      <Marker
        position={[shipment.destinationGeo.lat, shipment.destinationGeo.lng]}
        icon={destinationIcon}
      >
        <Popup>
          <p className="font-label text-[10px] uppercase tracking-wide text-light-on-surface-variant">Destino</p>
          <p className="font-label text-label-md font-bold text-brand-navy">
            {shipment.destinationLabel || 'Local de entrega'}
          </p>
          <p className="font-mono text-[11px] text-light-on-surface-variant">
            {shipment.code}
            {shipment.status ? ` · ${shipment.status}` : ''}
          </p>
          <Link
            to={`/rastreio?codigo=${encodeURIComponent(shipment.code)}`}
            className="mt-1 inline-block text-[11px] font-semibold text-light-secondary hover:underline"
          >
            Abrir rastreio
          </Link>
        </Popup>
      </Marker>
    )}

    {shipment.live && (
      <Marker
        position={[shipment.live.lat, shipment.live.lng]}
        icon={courierIcon(shipment.live.heading)}
        zIndexOffset={400}
      >
        <Popup>
          <p className="font-label text-[10px] uppercase tracking-wide text-light-on-surface-variant">
            {shipment.live.source === 'courier' ? 'Estafeta em rota' : 'Última posição'}
          </p>
          <p className="font-label text-label-md font-bold text-brand-navy">
            {shipment.live.courierName || shipment.courier || 'Estafeta Tá Chegar'}
          </p>
          <p className="font-mono text-[11px] text-light-on-surface-variant">{shipment.code}</p>
          <p className="mt-0.5 text-[11px] text-light-on-surface-variant">
            {formatRelative(shipment.live.at)}
            {typeof shipment.live.speed === 'number' && shipment.live.speed > 0
              ? ` · ${Math.round(shipment.live.speed)} km/h`
              : ''}
          </p>
        </Popup>
      </Marker>
    )}
  </>
);

export default LiveMap;
