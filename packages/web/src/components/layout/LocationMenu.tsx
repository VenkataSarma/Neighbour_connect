import { useEffect, useState } from 'react';
import { MapPin, X } from 'lucide-react';
import { useLocation } from '../../store/locationStore';
import { LocationPicker, type LocationValue } from '../ui/LocationPicker';

const describe = (value: LocationValue) =>
  [value.locality, value.city].filter(Boolean).join(', ') || 'your new location';

/**
 * Header control that shows the saved place and opens the location editor.
 * The editor is the same picker that used to sit inside the dashboard's
 * "Nearby Activities" block.
 */
export const LocationMenu = () => {
  const { location, saveLocation, isSaving, error, clearFeedback } = useLocation();
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<LocationValue>(location);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  useEffect(() => {
    if (!savedNotice) return;
    const timer = window.setTimeout(() => setSavedNotice(null), 4000);
    return () => window.clearTimeout(timer);
  }, [savedNotice]);

  const label =
    [location.locality, location.city].filter(Boolean).join(', ') || 'Set location';

  const openMenu = () => {
    setDraft(location);
    clearFeedback();
    setOpen(true);
  };

  const handleSave = async (value: LocationValue) => {
    try {
      await saveLocation(value);
      setOpen(false);
      setSavedNotice(`Location updated to ${describe(value)}`);
    } catch {
      // The failure message is rendered inside the dialog below.
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={openMenu}
        title={`Location: ${label}`}
        aria-label="Change your location"
        className="flex max-w-[12rem] items-center gap-1.5 rounded-lg p-2 text-[var(--text)] transition-colors hover:bg-[var(--accent-light)]"
      >
        <MapPin size={20} className="shrink-0" />
        <span className="hidden truncate text-sm lg:block">{label}</span>
      </button>

      {open && (
        <div
          className="fixed inset-0 z-[60] overflow-y-auto bg-black/50 p-4 pt-20"
          onClick={() => setOpen(false)}
          role="presentation"
        >
          <div
            className="mx-auto w-full max-w-xl"
            onClick={(event) => event.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-label="Change your location"
          >
            <div className="mb-2 flex items-center justify-between text-white">
              <h2 className="text-lg font-semibold">Your location</h2>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close location editor"
                className="rounded-lg p-1 transition-colors hover:bg-white/20"
              >
                <X size={20} />
              </button>
            </div>

            <LocationPicker
              value={draft}
              saving={isSaving}
              onChange={setDraft}
              onSave={handleSave}
            />

            {error && <p className="mt-2 text-sm text-[var(--error)]">{error}</p>}
          </div>
        </div>
      )}

      {savedNotice && (
        <div
          role="status"
          className="fixed right-4 top-20 z-[70] max-w-xs rounded-lg border border-[var(--border)] bg-[var(--card)] px-4 py-3 text-sm text-[var(--text)] shadow-lg"
        >
          <span className="flex items-start gap-2">
            <MapPin size={16} className="mt-0.5 shrink-0 text-[var(--accent)]" />
            {savedNotice}
          </span>
        </div>
      )}
    </>
  );
};
