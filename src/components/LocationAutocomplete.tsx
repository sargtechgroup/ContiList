import { useEffect, useRef, useState } from 'react';
import { MapPin, LocateFixed, Loader2, Navigation } from 'lucide-react';
import { api } from '../lib/api';

export interface LocationSuggestion {
  label: string;
  primary: string;
  secondary: string;
  country: 'CA' | 'US';
  type: 'address' | 'city' | 'postal';
}

interface LocationAutocompleteProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  required?: boolean;
  variant?: 'default' | 'hero';
  className?: string;
}

export function LocationAutocomplete({
  value,
  onChange,
  placeholder = 'Address, city, ZIP or postal code (CA / US)',
  required = false,
  variant = 'default',
  className = '',
}: LocationAutocompleteProps) {
  const [open, setOpen] = useState(false);
  const [suggestions, setSuggestions] = useState<LocationSuggestion[]>([]);
  const [loading, setLoading] = useState(false);
  const [locating, setLocating] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const skipFetchRef = useRef(false);

  // Close on outside click
  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  // Debounced fetch from backend Canada/USA location endpoint
  useEffect(() => {
    if (!open) return;
    if (skipFetchRef.current) {
      skipFetchRef.current = false;
      return;
    }

    const q = value.trim();
    const timer = setTimeout(() => {
      setLoading(true);
      api<LocationSuggestion[]>(`/api/locations/search?q=${encodeURIComponent(q)}`)
        .then((res) => {
          setSuggestions(res);
          setActiveIndex(-1);
        })
        .catch(() => {})
        .finally(() => setLoading(false));
    }, q.length >= 2 ? 240 : 0);

    return () => clearTimeout(timer);
  }, [value, open]);

  const handleSelect = (item: LocationSuggestion) => {
    skipFetchRef.current = true;
    onChange(item.label);
    setOpen(false);
  };

  const handleUseCurrentLocation = () => {
    if (!navigator.geolocation) return;
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        try {
          const res = await api<LocationSuggestion | null>(
            `/api/locations/reverse?lat=${pos.coords.latitude}&lon=${pos.coords.longitude}`
          );
          if (res?.label) {
            skipFetchRef.current = true;
            onChange(res.label);
            setOpen(false);
          }
        } catch {
          // ignore
        } finally {
          setLocating(false);
        }
      },
      () => {
        setLocating(false);
      },
      { timeout: 6000 }
    );
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!open || suggestions.length === 0) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((prev) => (prev + 1) % suggestions.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((prev) => (prev <= 0 ? suggestions.length - 1 : prev - 1));
    } else if (e.key === 'Enter' && activeIndex >= 0) {
      e.preventDefault();
      handleSelect(suggestions[activeIndex]);
    } else if (e.key === 'Escape') {
      setOpen(false);
    }
  };

  const inputClasses =
    variant === 'hero'
      ? 'w-full pl-10 pr-9 py-3.5 text-sm sm:text-base text-slate-900 placeholder:text-slate-400 rounded-xl focus:outline-none focus:bg-slate-50 transition-colors'
      : 'w-full pl-10 pr-9 py-2.5 rounded-xl border border-slate-200 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 bg-white';

  return (
    <div ref={containerRef} className={`relative ${className}`}>
      <MapPin className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
      <input
        type="text"
        required={required}
        value={value}
        autoComplete="off"
        onFocus={() => setOpen(true)}
        onChange={(e) => {
          onChange(e.target.value);
          setOpen(true);
        }}
        onKeyDown={handleKeyDown}
        placeholder={placeholder}
        className={inputClasses}
      />

      <button
        type="button"
        onClick={handleUseCurrentLocation}
        disabled={locating}
        title="Use my current location (Canada / USA)"
        className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-blue-600 rounded-lg hover:bg-blue-50 transition-colors cursor-pointer"
      >
        {locating || loading ? (
          <Loader2 className="w-4 h-4 animate-spin text-blue-600" />
        ) : (
          <LocateFixed className="w-4 h-4" />
        )}
      </button>

      {open && (
        <div className="absolute left-0 right-0 top-full mt-2 bg-white rounded-xl shadow-2xl border border-slate-200 py-1.5 z-50 min-w-[260px] max-h-72 overflow-y-auto">
          <div className="px-3 py-1.5 flex items-center justify-between border-b border-slate-100">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Canada & USA Addresses / Cities
            </span>
            <button
              type="button"
              onMouseDown={(e) => {
                e.preventDefault();
                handleUseCurrentLocation();
              }}
              className="inline-flex items-center gap-1 text-[11px] font-semibold text-blue-600 hover:text-blue-700 cursor-pointer"
            >
              <Navigation className="w-3 h-3" /> Detect location
            </button>
          </div>

          {suggestions.length === 0 && !loading ? (
            <div className="px-3.5 py-3 text-xs text-slate-500">
              Type a Canadian or US street address, city, postal code, or ZIP...
            </div>
          ) : (
            suggestions.map((item, idx) => (
              <button
                key={`${item.label}-${idx}`}
                type="button"
                onMouseDown={(e) => {
                  e.preventDefault();
                  handleSelect(item);
                }}
                className={`w-full px-3.5 py-2.5 text-left flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                  idx === activeIndex ? 'bg-blue-50' : 'hover:bg-slate-50'
                }`}
              >
                <div className="flex items-start gap-2.5 min-w-0">
                  <MapPin className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                  <div className="min-w-0">
                    <div className="text-sm font-medium text-slate-900 truncate">
                      {item.primary}
                    </div>
                    <div className="text-xs text-slate-500 truncate">{item.secondary}</div>
                  </div>
                </div>
                <span
                  className={`text-[10px] font-bold px-1.5 py-0.5 rounded shrink-0 ${
                    item.country === 'CA'
                      ? 'bg-red-50 text-red-700 border border-red-200/70'
                      : 'bg-blue-50 text-blue-700 border border-blue-200/70'
                  }`}
                >
                  {item.country}
                </span>
              </button>
            ))
          )}
        </div>
      )}
    </div>
  );
}
