import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';
import { MapPin, Search } from 'lucide-react-native';
import { Input } from './Input';
import api from '../../lib/api';
import { useDebouncedValue } from '../../lib/useDebouncedValue';

/** One place returned by /geo/search. */
export interface PlaceSuggestion {
  label: string;
  name?: string;
  type?: string;
  coordinates: [number, number];
  city: string;
  locality: string;
}

const MIN_QUERY_LENGTH = 2;

const suggestionTitle = (place: PlaceSuggestion): string =>
  place.name?.trim() ||
  [place.locality, place.city].filter(Boolean).join(', ') ||
  place.label.split(',')[0]?.trim() ||
  'Unknown place';

const suggestionSubtitle = (place: PlaceSuggestion): string => {
  const title = suggestionTitle(place);
  if (place.label && place.label !== title) return place.label;
  return '';
};

const typeLabel = (type?: string): string =>
  type ? type.replace(/_/g, ' ').replace(/\b\w/g, (letter) => letter.toUpperCase()) : '';

const normalizePlaces = (data: unknown): PlaceSuggestion[] => {
  const results = Array.isArray(data) ? data : [];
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

/**
 * Multi-result place search backed by /geo/search. Picking a suggestion fills
 * the city, locality and coordinates used by the profile and onboarding forms.
 */
export const LocationSearch = ({
  onSelect,
  placeholder = 'Search a city, area or address',
}: {
  onSelect: (place: PlaceSuggestion) => void;
  placeholder?: string;
}) => {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<PlaceSuggestion[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const debouncedQuery = useDebouncedValue(query.trim(), 400);
  const programmaticQuery = useRef<string | null>(null);

  useEffect(() => {
    // Ignore the label we wrote into the input after picking a suggestion.
    if (programmaticQuery.current !== null && programmaticQuery.current === debouncedQuery) {
      programmaticQuery.current = null;
      return;
    }

    if (debouncedQuery.length < MIN_QUERY_LENGTH) {
      setResults([]);
      setLoading(false);
      setError('');
      return;
    }

    let cancelled = false;
    setLoading(true);
    setError('');

    api
      .get('/geo/search', { params: { q: debouncedQuery } })
      .then(({ data }) => {
        if (cancelled) return;
        const places = normalizePlaces(data?.data);
        setResults(places);
        if (!places.length) {
          setError('No places found. Try another spelling or a nearby city.');
        }
      })
      .catch(() => {
        if (cancelled) return;
        setResults([]);
        setError('Could not look up that location. Please try again.');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [debouncedQuery]);

  const handleSelect = (place: PlaceSuggestion) => {
    onSelect(place);
    const label = suggestionTitle(place);
    programmaticQuery.current = label;
    setQuery(label);
    setResults([]);
    setError('');
  };

  return (
    <View className="mb-2">
      <Input
        label="Find your area"
        value={query}
        onChangeText={setQuery}
        placeholder={placeholder}
        autoCorrect={false}
        autoCapitalize="none"
      />

      {loading ? (
        <View className="flex-row items-center mb-3 -mt-1">
          <ActivityIndicator size="small" color="#0284c7" />
          <Text className="text-xs text-slate-500 ml-2">Searching places…</Text>
        </View>
      ) : null}

      {results.length > 0 ? (
        <View className="rounded-xl border border-slate-200 bg-white overflow-hidden mb-3 -mt-1">
          {results.slice(0, 6).map((place, index) => (
            <Pressable
              key={`${place.label}-${place.coordinates[0]}-${place.coordinates[1]}-${index}`}
              onPress={() => handleSelect(place)}
              accessibilityRole="button"
              accessibilityLabel={`Use ${suggestionTitle(place)}`}
              className={`flex-row items-start px-3 py-2.5 ${
                index < Math.min(results.length, 6) - 1 ? 'border-b border-slate-100' : ''
              }`}
            >
              <MapPin size={16} color="#0284c7" style={{ marginTop: 2 }} />
              <View className="ml-2 flex-1">
                <Text className="text-sm font-medium text-slate-900" numberOfLines={1}>
                  {suggestionTitle(place)}
                </Text>
                {suggestionSubtitle(place) ? (
                  <Text className="text-xs text-slate-500" numberOfLines={1}>
                    {suggestionSubtitle(place)}
                  </Text>
                ) : null}
              </View>
              {typeLabel(place.type) ? (
                <Text className="text-[10px] uppercase text-slate-400 ml-2 mt-0.5">
                  {typeLabel(place.type)}
                </Text>
              ) : null}
            </Pressable>
          ))}
        </View>
      ) : null}

      {error ? <Text className="text-xs text-slate-500 -mt-1 mb-3">{error}</Text> : null}

      {!loading && !error && results.length === 0 && query.trim().length >= MIN_QUERY_LENGTH ? (
        <View className="flex-row items-center mb-3 -mt-1">
          <Search size={13} color="#94a3b8" />
          <Text className="text-xs text-slate-400 ml-1.5">
            Keep typing to see matching places.
          </Text>
        </View>
      ) : null}
    </View>
  );
};
