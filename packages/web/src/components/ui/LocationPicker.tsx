import { useEffect, useState } from 'react';
import L from 'leaflet';
import { MapContainer, Marker, TileLayer, useMap, useMapEvents } from 'react-leaflet';
import { Loader2, LocateFixed, MapPinned, Search } from 'lucide-react';
import 'leaflet/dist/leaflet.css';
import { Button } from './Button';
import { Card } from './Card';
import { Input } from './Input';
import api from '../../lib/api';

export interface LocationValue {
  coordinates: [number, number]; // [longitude, latitude]
  city: string;
  locality: string;
}

interface LocationPickerProps {
  value: LocationValue;
  saving?: boolean;
  onChange: (value: LocationValue) => void;
  onSave: (value: LocationValue) => void;
}

const pinIcon = L.divIcon({
  className: 'location-picker-pin',
  html: '<div style="font-size:26px;line-height:26px;filter:drop-shadow(0 2px 2px rgba(0,0,0,.3))">📍</div>',
  iconSize: [28, 28],
  iconAnchor: [14, 28],
});

const Recenter = ({ position }: { position: [number, number] }) => {
  const map = useMap();
  useEffect(() => {
    map.setView([position[1], position[0]], Math.max(map.getZoom(), 13));
  }, [map, position]);
  return null;
};

const MapClickHandler = ({ onPick }: { onPick: (coordinates: [number, number]) => void }) => {
  useMapEvents({
    click(event) {
      onPick([event.latlng.lng, event.latlng.lat]);
    },
  });
  return null;
};

export const LocationPicker = ({
  value,
  saving = false,
  onChange,
  onSave,
}: LocationPickerProps) => {
  const [draft, setDraft] = useState<LocationValue>(value);
  const [query, setQuery] = useState('');
  const [showMap, setShowMap] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => setDraft(value), [value]);

  const updateDraft = (next: LocationValue) => {
    setDraft(next);
    onChange(next);
  };

  const describeCoordinates = async (coordinates: [number, number]) => {
    setBusy(true);
    setError(null);
    try {
      const { data } = await api.get('/geo/reverse', {
        params: { longitude: coordinates[0], latitude: coordinates[1] },
      });
      const names = { city: data.data?.city ?? '', locality: data.data?.locality ?? '' };
      const next: LocationValue = { coordinates, city: names.city, locality: names.locality };
      updateDraft(next);
      setMessage(`Selected: ${[names.locality, names.city].filter(Boolean).join(', ')}`);
    } catch {
      updateDraft({ coordinates, city: draft.city, locality: draft.locality });
      setMessage('Location selected on the map.');
    } finally {
      setBusy(false);
    }
  };

  const searchLocation = async () => {
    const text = query.trim();
    if (!text) {
      setError('Type a city, area or address first.');
      return;
    }
    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      const { data } = await api.get('/geo/search', { params: { q: text } });
      const results = data.data ?? [];
      if (!results.length) {
        setError('No place found. Try a nearby city or area name.');
        return;
      }
      const result = results[0];
      const next: LocationValue = {
        coordinates: result.coordinates,
        city: result.city,
        locality: result.locality,
      };
      updateDraft(next);
      setQuery([next.locality, next.city].filter(Boolean).join(', ') || text);
      setMessage(`Found: ${[next.locality, next.city].filter(Boolean).join(', ')}`);
    } catch {
      setError('Could not look up that location. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  const useCurrentLocation = () => {
    if (!('geolocation' in navigator)) {
      setError('Your browser does not support location detection.');
      return;
    }
    setError(null);
    setMessage('Requesting your location…');
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const coordinates: [number, number] = [
          position.coords.longitude,
          position.coords.latitude,
        ];
        void describeCoordinates(coordinates);
      },
      (locationError) => {
        setMessage(null);
        setError(
          locationError.code === locationError.PERMISSION_DENIED
            ? 'Location permission was denied. Allow it in your browser or choose a place below.'
            : locationError.message
        );
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
    );
  };

  return (
    <Card padding="md" className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <MapPinned className="text-[var(--accent)]" size={20} />
          <h3 className="font-semibold text-[var(--text)]">Your location</h3>
        </div>
        <span className="rounded-full bg-[var(--accent-light)] px-3 py-1 text-xs font-medium text-[var(--accent)]">
          {[draft.locality, draft.city].filter(Boolean).join(', ') || 'Not set'}
        </span>
      </div>

      <div className="flex flex-col gap-2 sm:flex-row">
        <Input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter') void searchLocation();
          }}
          placeholder="Type a city, area or address"
          leftIcon={<Search size={16} />}
          disabled={busy}
          onFocus={() => setError(null)}
        />
        <div className="flex gap-2">
          <Button
            variant="outline"
            loading={busy}
            leftIcon={<Search size={16} />}
            onClick={() => void searchLocation()}
          >
            Search
          </Button>
          <Button
            variant="outline"
            leftIcon={<LocateFixed size={16} />}
            onClick={useCurrentLocation}
          >
            Use my location
          </Button>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => setShowMap((shown) => !shown)}
          leftIcon={<MapPinned size={16} />}
        >
          {showMap ? 'Hide map' : 'Choose on map'}
        </Button>
        <span className="text-xs text-[var(--text-secondary)]">
          {draft.coordinates[1].toFixed(4)}, {draft.coordinates[0].toFixed(4)}
        </span>
        <Button
          size="sm"
          className="ml-auto"
          loading={saving}
          onClick={() => onSave(draft)}
        >
          Save location
        </Button>
      </div>

      {message && <p className="text-sm text-[var(--accent)]">{message}</p>}
      {error && <p className="text-sm text-[var(--error)]">{error}</p>}

      {showMap && (
        <div className="overflow-hidden rounded-lg border border-[var(--border)]">
          <MapContainer
            center={[draft.coordinates[1], draft.coordinates[0]]}
            zoom={13}
            scrollWheelZoom
            style={{ height: 280, width: '100%' }}
          >
            <TileLayer
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            />
            <Recenter position={draft.coordinates} />
            <MapClickHandler onPick={(coordinates) => void describeCoordinates(coordinates)} />
            <Marker position={[draft.coordinates[1], draft.coordinates[0]]} icon={pinIcon} />
          </MapContainer>
          <p className="bg-[var(--card)] px-3 py-2 text-xs text-[var(--text-secondary)]">
            Click anywhere on the map to move the pin to your location.
          </p>
        </div>
      )}

      {busy && (
        <div className="flex items-center gap-2 text-xs text-[var(--text-secondary)]">
          <Loader2 size={14} className="animate-spin" /> Looking up location…
        </div>
      )}
    </Card>
  );
};
