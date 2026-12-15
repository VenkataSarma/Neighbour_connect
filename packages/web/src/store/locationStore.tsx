import {
  createContext,
  useContext,
  useEffect,
  useState,
  ReactNode,
} from 'react';
import { useMyProfile, useUpdateLocation, getErrorMessage } from '../hooks/useProfile';
import { useAuth } from './authStore';
import type { LocationValue } from '../components/ui/LocationPicker';

interface LocationContextType {
  /** The place used for "nearby" lookups, saved on the user's profile. */
  location: LocationValue;
  setLocation: (value: LocationValue) => void;
  /** Persist the place to the profile. Rejects when the request fails. */
  saveLocation: (value: LocationValue) => Promise<void>;
  isSaving: boolean;
  error: string | null;
  clearFeedback: () => void;
}

const DEFAULT_COORDINATES: [number, number] = [78.4867, 17.385];

const LocationContext = createContext<LocationContextType | undefined>(undefined);

export const LocationProvider = ({ children }: { children: ReactNode }) => {
  const { isAuthenticated } = useAuth();
  const { data: profile } = useMyProfile(isAuthenticated);
  const mutation = useUpdateLocation();

  const [location, setLocation] = useState<LocationValue>({
    coordinates: DEFAULT_COORDINATES,
    city: '',
    locality: '',
  });
  const [error, setError] = useState<string | null>(null);

  // Registration stores the City/Locality fields on the profile together with
  // default coordinates, so that becomes the starting place for the user.
  useEffect(() => {
    if (!profile) return;
    setLocation({
      coordinates: profile.location?.coordinates ?? DEFAULT_COORDINATES,
      city: profile.city ?? '',
      locality: profile.locality ?? '',
    });
  }, [
    profile?.city,
    profile?.locality,
    profile?.location?.coordinates?.[0],
    profile?.location?.coordinates?.[1],
  ]);

  const saveLocation = async (value: LocationValue) => {
    setError(null);
    try {
      const updated = await mutation.mutateAsync(value);
      // Prefer what the server actually stored; fall back to the sent value if
      // the response omits a field.
      setLocation({
        coordinates: updated?.location?.coordinates ?? value.coordinates,
        city: updated?.city ?? value.city,
        locality: updated?.locality ?? value.locality,
      });
    } catch (saveError) {
      setError(getErrorMessage(saveError, 'Could not save your location.'));
      throw saveError;
    }
  };

  const clearFeedback = () => {
    setError(null);
  };

  return (
    <LocationContext.Provider
      value={{
        location,
        setLocation,
        saveLocation,
        isSaving: mutation.isPending,
        error,
        clearFeedback,
      }}
    >
      {children}
    </LocationContext.Provider>
  );
};

export const useLocation = () => {
  const context = useContext(LocationContext);
  if (!context) {
    throw new Error('useLocation must be used within LocationProvider');
  }
  return context;
};
