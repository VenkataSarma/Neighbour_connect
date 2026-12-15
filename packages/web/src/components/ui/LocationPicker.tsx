import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import L from 'leaflet';
import { MapContainer, Marker, TileLayer, useMap, useMapEvents } from 'react-leaflet';
import { Loader2, LocateFixed, MapPin, MapPinned, Search } from 'lucide-react';
import { clsx } from 'clsx';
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

/** One place returned by /geo/search. */
interface PlaceSuggestion {
  label: string;
  name?: string;
  type?: string;
  coordinates: [number, number];
  city: string;
  locality: string;
}

interface LocationPickerProps {
  value: LocationValue;
  saving?: boolean;
  onChange: (value: LocationValue) => void;
  onSave: (value: LocationValue) => void;
}

const MIN_QUERY_LENGTH = 2;
const SEARCH_DEBOUNCE_MS = 350;

const pinIcon = L.divIcon({
  className: 'location-picker-pin',
  html: '<div style="font-size:26px;line-height:26px;filter:drop-shadow(0 2px 2px rgba(0,0,0,.3))">📍</div>',
  iconSize: [28, 28],
  iconAnchor: [14, 28],
});

const describePlace = (place: { locality: string; city: string }) =>
  [place.locality, place.city].filter(Boolean).join(', ');

/** Short, human friendly first line for a suggestion. */
const suggestionTitle = (place: PlaceSuggestion) =>
  place.name?.trim() || describePlace(place) || place.label.split(',')[0]?.trim() || 'Unknown place';

/** Context line: the full address when it adds information. */
const suggestionSubtitle = (place: PlaceSuggestion) => {
  const title = suggestionTitle(place);
  if (place.label && place.label !== title) return place.label;
  const described = describePlace(place);
  return described && described !== title ? described : '';
};

/** Human label written into the input after a suggestion is picked. */
const selectedLabel = (place: PlaceSuggestion) => {
  const seen = new Set<string>();
  return [place.name, place.locality, place.city]
    .map((part) => part?.trim())
    .filter((part): part is string => !!part)
    .filter((part) => {
      const key = part.toLowerCase();
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    })
    .join(', ');
};

const typeLabel = (type?: string) =>
  type ? type.replace(/_/g, ' ').replace(/\b\w/g, (letter) => letter.toUpperCase()) : '';

const toLocationValue = (place: PlaceSuggestion): LocationValue => ({
  coordinates: place.coordinates,
  city: place.city,
  locality: place.locality,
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

  // Autocomplete state
  const [suggestions, setSuggestions] = useState<PlaceSuggestion[]>([]);
  const [suggestOpen, setSuggestOpen] = useState(false);
  const [suggestLoading, setSuggestLoading] = useState(false);
  const [highlighted, setHighlighted] = useState(-1);
  const [searchedQuery, setSearchedQuery] = useState('');

  // Guards against out-of-order responses while the user keeps typing.
  const requestRef = useRef(0);
  // Set right before we fill the input with a chosen place, so the debounced
  // effect does not immediately search for that label again.
  const programmaticQueryRef = useRef<string | null>(null);
  // True while the draft came from a picked suggestion/point, so "Save" should
  // use it directly instead of looking the label up again.
  const pickedRef = useRef(false);
  const blurTimerRef = useRef<number | undefined>(undefined);
  const debounceTimerRef = useRef<number | undefined>(undefined);
  const listRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => setDraft(value), [value]);

  useEffect(
    () => () => {
      if (blurTimerRef.current) window.clearTimeout(blurTimerRef.current);
      if (debounceTimerRef.current) window.clearTimeout(debounceTimerRef.current);
    },
    []
  );

  const updateDraft = (next: LocationValue) => {
    setDraft(next);
    onChange(next);
  };

  const fetchPlaces = async (text: string): Promise<PlaceSuggestion[]> => {
    const { data } = await api.get('/geo/search', { params: { q: text } });
    const results = Array.isArray(data.data) ? data.data : [];

    return results
      .filter(
        (result: unknown): result is Record<string, unknown> =>
          !!result && Array.isArray((result as Record<string, unknown>).coordinates)
      )
      .map((result: Record<string, unknown>) => {
        const coordinates = result.coordinates as unknown[];
        return {
          label: String(result.label ?? ''),
          name: String(result.name ?? ''),
          type: String(result.type ?? ''),
          coordinates: [Number(coordinates[0]), Number(coordinates[1])] as [number, number],
          city: String(result.city ?? ''),
          locality: String(result.locality ?? ''),
        };
      })
      .filter(
        (place: PlaceSuggestion) =>
          Number.isFinite(place.coordinates[0]) && Number.isFinite(place.coordinates[1])
      );
  };

  const loadSuggestions = async (text: string) => {
    const requestId = ++requestRef.current;
    setSuggestLoading(true);
    setSuggestOpen(true);
    setError(null);

    try {
      const places = await fetchPlaces(text);
      if (requestId !== requestRef.current) return;
      setSuggestions(places);
      setHighlighted(places.length === 1 ? 0 : -1);
      setSearchedQuery(text);
    } catch {
      if (requestId !== requestRef.current) return;
      setSuggestions([]);
      setSearchedQuery(text);
    } finally {
      if (requestId === requestRef.current) setSuggestLoading(false);
    }
  };

  // Debounced live suggestions: show related matches while the user types.
  useEffect(() => {
    const text = query.trim();

    // Ignore the programmatic label we wrote after the user picked a place.
    const programmatic = programmaticQueryRef.current;
    programmaticQueryRef.current = null;
    if (programmatic !== null && programmatic === query) return;

    pickedRef.current = false;

    if (text.length < MIN_QUERY_LENGTH) {
      requestRef.current += 1; // invalidate anything in flight
      setSuggestions([]);
      setSuggestLoading(false);
      setSuggestOpen(false);
      setHighlighted(-1);
      setSearchedQuery('');
      return;
    }

    const timer = window.setTimeout(() => {
      void loadSuggestions(text);
    }, SEARCH_DEBOUNCE_MS);
    debounceTimerRef.current = timer;

    return () => window.clearTimeout(timer);
    // loadSuggestions is intentionally not a dependency: it only depends on text.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query]);

  // Keep the highlighted option visible inside the scrollable dropdown.
  useEffect(() => {
    if (highlighted < 0) return;
    const option = listRef.current?.querySelector<HTMLElement>(
      `[data-suggestion-index="${highlighted}"]`
    );
    option?.scrollIntoView({ block: 'nearest' });
  }, [highlighted]);

  const selectSuggestion = (place: PlaceSuggestion) => {
    requestRef.current += 1; // drop any in-flight suggestions

    const next = toLocationValue(place);
    updateDraft(next);

    const title = suggestionTitle(place);
    const label = selectedLabel(place) || title;
    pickedRef.current = true;
    programmaticQueryRef.current = label;
    setQuery(label);
    setSuggestions([]);
    setSuggestOpen(false);
    setSuggestLoading(false);
    setHighlighted(-1);
    setSearchedQuery('');
    setError(null);
    setMessage(`Selected: ${title}`);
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

      const label = describePlace(next);
      pickedRef.current = true;
      if (label) {
        programmaticQueryRef.current = label;
        setQuery(label);
      }
      setSuggestions([]);
      setSuggestOpen(false);
      setSearchedQuery('');
      setMessage(`Selected: ${label || 'point on the map'}`);
    } catch {
      const next = { coordinates, city: draft.city, locality: draft.locality };
      updateDraft(next);

      const label = describePlace(next);
      pickedRef.current = true;
      if (label) {
        programmaticQueryRef.current = label;
        setQuery(label);
      }
      setSuggestions([]);
      setSuggestOpen(false);
      setSearchedQuery('');
      setMessage('Location selected on the map.');
    } finally {
      setBusy(false);
    }
  };

  /**
   * Explicit lookup (Search button, or Save with typed-but-unpicked text).
   * A single match is applied straight away; several matches open the
   * suggestion list so the user can pick the right one.
   */
  const searchLocation = async (): Promise<LocationValue | null> => {
    if (blurTimerRef.current) window.clearTimeout(blurTimerRef.current);
    if (debounceTimerRef.current) window.clearTimeout(debounceTimerRef.current);

    const text = query.trim();
    if (text.length < MIN_QUERY_LENGTH) {
      setError('Type at least 2 characters of a city, area or address.');
      return null;
    }

    const requestId = ++requestRef.current;
    setBusy(true);
    setError(null);
    setMessage(null);

    try {
      const places = await fetchPlaces(text);
      if (requestId !== requestRef.current) return null;

      setSuggestions(places);
      setSearchedQuery(text);

      if (!places.length) {
        setSuggestOpen(true);
        setHighlighted(-1);
        setError('No place found. Try a nearby city or area name.');
        return null;
      }

      if (places.length > 1) {
        setSuggestOpen(true);
        setHighlighted(0);
        setMessage(`Found ${places.length} matching places. Pick the one you want.`);
        return null;
      }

      const only = places[0];
      const next = toLocationValue(only);
      updateDraft(next);

      const title = suggestionTitle(only);
      const label = selectedLabel(only) || title;
      pickedRef.current = true;
      programmaticQueryRef.current = label;
      setQuery(label);
      setSuggestOpen(false);
      setHighlighted(-1);
      setSearchedQuery('');
      setSuggestions([]);
      setMessage(`Found: ${title}`);
      return next;
    } catch {
      if (requestId === requestRef.current) {
        setError('Could not look up that location. Please try again.');
      }
      return null;
    } finally {
      if (requestId === requestRef.current) setBusy(false);
    }
  };

  /**
   * Saving should never silently keep the previous place. If the user typed a
   * new address but did not pick one of the suggestions, resolve that text
   * first and save the result.
   */
  const saveLocation = async () => {
    const text = query.trim();
    const currentLabel = describePlace(draft);
    const typedNewPlace = text.length > 0 && !pickedRef.current && text !== currentLabel;

    if (typedNewPlace) {
      const resolved = await searchLocation();
      if (!resolved) return;
      onSave(resolved);
      return;
    }

    onSave(draft);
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
        setSuggestOpen(false);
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

  const handleSearchKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'ArrowDown') {
      if (!suggestions.length) return;
      event.preventDefault();
      if (!suggestOpen) {
        setSuggestOpen(true);
        setHighlighted(0);
        return;
      }
      setHighlighted((index) => Math.min(index + 1, suggestions.length - 1));
      return;
    }

    if (event.key === 'ArrowUp') {
      if (!suggestions.length) return;
      event.preventDefault();
      setHighlighted((index) => Math.max(index - 1, 0));
      return;
    }

    if (event.key === 'Escape') {
      if (suggestOpen) {
        event.preventDefault();
        setSuggestOpen(false);
        setHighlighted(-1);
      }
      return;
    }

    if (event.key === 'Enter') {
      // Never let the search box submit a surrounding form (e.g. onboarding).
      event.preventDefault();
      if (suggestOpen && highlighted >= 0 && suggestions[highlighted]) {
        selectSuggestion(suggestions[highlighted]);
        return;
      }
      void searchLocation();
    }
  };

  const showDropdown =
    suggestOpen &&
    (suggestLoading || suggestions.length > 0 || (!!searchedQuery && query.trim() === searchedQuery));

  return (
    <Card padding="md" className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <MapPinned className="text-[var(--accent)]" size={20} />
          <h3 className="font-semibold text-[var(--text)]">Your location</h3>
        </div>
        <span className="rounded-full bg-[var(--accent-light)] px-3 py-1 text-xs font-medium text-[var(--accent)]">
          {describePlace(draft) || 'Not set'}
        </span>
      </div>

      <div className="flex flex-col gap-2 sm:flex-row">
        <div className="relative flex-1">
          <Input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            onKeyDown={handleSearchKeyDown}
            onFocus={() => {
              if (blurTimerRef.current) window.clearTimeout(blurTimerRef.current);
              setError(null);
              if (suggestions.length) setSuggestOpen(true);
            }}
            onBlur={() => {
              if (debounceTimerRef.current) window.clearTimeout(debounceTimerRef.current);
              blurTimerRef.current = window.setTimeout(() => setSuggestOpen(false), 150);
            }}
            placeholder="Type a city, area or address"
            leftIcon={<Search size={16} />}
            rightIcon={
              suggestLoading ? <Loader2 size={16} className="animate-spin" /> : undefined
            }
            disabled={busy}
            role="combobox"
            aria-expanded={showDropdown}
            aria-autocomplete="list"
            aria-controls="location-suggestions"
            autoComplete="off"
          />

          {showDropdown && (
            <div
              ref={listRef}
              id="location-suggestions"
              role="listbox"
              aria-label="Location suggestions"
              className="absolute inset-x-0 top-full z-30 mt-1 max-h-72 overflow-y-auto rounded-lg border border-[var(--border)] bg-[var(--card)] shadow-lg"
            >
              {suggestLoading && suggestions.length === 0 && (
                <div className="flex items-center gap-2 px-3 py-3 text-sm text-[var(--text-secondary)]">
                  <Loader2 size={14} className="animate-spin" /> Searching places…
                </div>
              )}

              {!suggestLoading && suggestions.length === 0 && searchedQuery && (
                <div className="px-3 py-3 text-sm text-[var(--text-secondary)]">
                  No places match “{searchedQuery}”. Try another spelling or a nearby city.
                </div>
              )}

              {suggestions.map((place, index) => {
                const title = suggestionTitle(place);
                const subtitle = suggestionSubtitle(place);
                const badge = typeLabel(place.type);

                return (
                  <button
                    type="button"
                    key={`${place.label}-${place.coordinates[0]}-${place.coordinates[1]}-${index}`}
                    role="option"
                    aria-selected={index === highlighted}
                    data-suggestion-index={index}
                    // Keep focus in the input so onBlur does not close the list
                    // before the click lands.
                    onMouseDown={(event) => event.preventDefault()}
                    onMouseEnter={() => setHighlighted(index)}
                    onClick={() => selectSuggestion(place)}
                    className={clsx(
                      'flex w-full items-start gap-2 border-b border-[var(--border)] px-3 py-2.5 text-left last:border-b-0',
                      index === highlighted
                        ? 'bg-[var(--accent-light)]'
                        : 'hover:bg-[var(--bg)]'
                    )}
                  >
                    <MapPin className="mt-0.5 shrink-0 text-[var(--accent)]" size={16} />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium text-[var(--text)]">
                        {title}
                      </span>
                      {subtitle && (
                        <span className="block truncate text-xs text-[var(--text-secondary)]">
                          {subtitle}
                        </span>
                      )}
                    </span>
                    {badge && (
                      <span className="mt-0.5 shrink-0 rounded-full bg-[var(--bg)] px-2 py-0.5 text-[10px] font-medium uppercase tracking-wide text-[var(--text-secondary)]">
                        {badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <div className="flex gap-2">
          <Button
            type="button"
            variant="outline"
            loading={busy}
            leftIcon={<Search size={16} />}
            onClick={() => void searchLocation()}
          >
            Search
          </Button>
          <Button
            type="button"
            variant="outline"
            leftIcon={<LocateFixed size={16} />}
            onClick={useCurrentLocation}
          >
            Use my location
          </Button>
        </div>
      </div>

      <p className="text-xs text-[var(--text-secondary)]">
        Start typing and pick the matching place from the suggestions. Use ↑ ↓ and Enter to
        choose without the mouse.
      </p>

      <div className="flex flex-wrap items-center gap-2">
        <Button
          type="button"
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
          type="button"
          size="sm"
          className="ml-auto"
          loading={saving || busy}
          onClick={() => void saveLocation()}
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
