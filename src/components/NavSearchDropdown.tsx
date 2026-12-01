import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import {
  Search,
  X,
  ChevronRight,
  ShieldCheck,
  Star,
  Lock,
  Zap,
  Droplets,
  Flame,
  Wrench,
  Sparkles,
  Layers,
  ArrowRight,
  Clock,
  Check,
} from 'lucide-react';
import { Category, ProviderProfile } from '../types/index.ts';
import { formatNaira } from '../lib/currency.ts';
import { triggerHaptic } from '../lib/deviceDetection.ts';
import { recordCategoryView } from '../lib/personalizedPushEngine.ts';

export interface PopularServiceItem {
  id: string;
  name: string;
  categorySlug: string;
  categoryName: string;
  priceFrom: number;
  priceTo: number;
  duration?: string;
  popularScore?: number;
}

// Port Harcourt Curated Artisan Benchmark Services
export const CURATED_POPULAR_SERVICES: PopularServiceItem[] = [
  {
    id: 'ps-gen-01',
    name: 'Generator Carburettor & Servicing',
    categorySlug: 'generator-repair',
    categoryName: 'Generator Repair',
    priceFrom: 8500,
    priceTo: 25000,
    duration: '1 - 2 hours',
    popularScore: 98,
  },
  {
    id: 'ps-gen-02',
    name: 'Mikano Diesel Generator Overhaul & AVR',
    categorySlug: 'generator-repair',
    categoryName: 'Generator Repair',
    priceFrom: 18000,
    priceTo: 60000,
    duration: '2 - 4 hours',
    popularScore: 92,
  },
  {
    id: 'ps-ac-01',
    name: 'AC Gas Refill & Compressor Check',
    categorySlug: 'ac-refrigeration',
    categoryName: 'AC & Refrigeration',
    priceFrom: 14000,
    priceTo: 38000,
    duration: '1 - 2 hours',
    popularScore: 96,
  },
  {
    id: 'ps-ac-02',
    name: 'AC Deep Chemical Cleaning & Unclogging',
    categorySlug: 'ac-refrigeration',
    categoryName: 'AC & Refrigeration',
    priceFrom: 10000,
    priceTo: 22000,
    duration: '1 - 2 hours',
    popularScore: 88,
  },
  {
    id: 'ps-plumb-01',
    name: 'Pumping Machine & Water Flow Repair',
    categorySlug: 'plumbing',
    categoryName: 'Plumbing & Water Flow',
    priceFrom: 9000,
    priceTo: 28000,
    duration: '1 - 3 hours',
    popularScore: 95,
  },
  {
    id: 'ps-plumb-02',
    name: 'Overhead Water Tank Cleaning & Pipe Rerun',
    categorySlug: 'plumbing',
    categoryName: 'Plumbing & Water Flow',
    priceFrom: 12000,
    priceTo: 35000,
    duration: '2 - 3 hours',
    popularScore: 90,
  },
  {
    id: 'ps-elec-01',
    name: 'Distribution Board & Circuit Breaker Setup',
    categorySlug: 'electrical',
    categoryName: 'Electrical & Power',
    priceFrom: 12000,
    priceTo: 40000,
    duration: '2 - 4 hours',
    popularScore: 97,
  },
  {
    id: 'ps-elec-02',
    name: 'Conduit Wiring, Sockets & Lighting Repair',
    categorySlug: 'electrical',
    categoryName: 'Electrical & Power',
    priceFrom: 8000,
    priceTo: 25000,
    duration: '1 - 2 hours',
    popularScore: 91,
  },
  {
    id: 'ps-solar-01',
    name: 'Solar Inverter Battery Bank Installation',
    categorySlug: 'solar-inverter',
    categoryName: 'Solar & Inverter',
    priceFrom: 25000,
    priceTo: 85000,
    duration: '3 - 6 hours',
    popularScore: 94,
  },
  {
    id: 'ps-paint-01',
    name: 'Interior Wall Screeding & Dulux Painting',
    categorySlug: 'painting',
    categoryName: 'Painting & Screeding',
    priceFrom: 15000,
    priceTo: 50000,
    duration: '4 - 8 hours',
    popularScore: 86,
  },
  {
    id: 'ps-carp-01',
    name: 'Door Locks, Hinges & Kitchen Cabinet Repair',
    categorySlug: 'carpentry',
    categoryName: 'Carpentry & Woodwork',
    priceFrom: 7500,
    priceTo: 22000,
    duration: '1 - 2 hours',
    popularScore: 89,
  },
  {
    id: 'ps-clean-01',
    name: 'Post-Construction Deep Cleaning & Fumigation',
    categorySlug: 'cleaning',
    categoryName: 'Cleaning & Sanitation',
    priceFrom: 15000,
    priceTo: 45000,
    duration: '3 - 6 hours',
    popularScore: 93,
  },
];

interface NavSearchDropdownProps {
  categories?: Category[];
  providers?: ProviderProfile[];
  onSelectCategory?: (categorySlug: string) => void;
  onSelectService?: (serviceName: string, categorySlug?: string) => void;
  onSelectProvider?: (provider: ProviderProfile) => void;
  placeholder?: string;
  className?: string;
}

export const NavSearchDropdown: React.FC<NavSearchDropdownProps> = ({
  categories = [],
  providers = [],
  onSelectCategory,
  onSelectService,
  onSelectProvider,
  placeholder = 'Search services & categories (e.g. Generator, AC, Wiring)...',
  className = '',
}) => {
  const [query, setQuery] = useState('');
  const [isOpen, setIsOpen] = useState(false);
  const [highlightedIndex, setHighlightedIndex] = useState<number>(-1);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  // Global keyboard shortcut: Cmd+K / Ctrl+K
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        inputRef.current?.focus();
        setIsOpen(true);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Close dropdown on click outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Build combined list of services from real providers + curated catalogue
  const allServices = useMemo<PopularServiceItem[]>(() => {
    const items: PopularServiceItem[] = [...CURATED_POPULAR_SERVICES];
    const seenNames = new Set(items.map((i) => i.name.toLowerCase()));

    providers.forEach((p) => {
      p.services?.forEach((s) => {
        const lowerName = s.name.toLowerCase();
        if (!seenNames.has(lowerName)) {
          seenNames.add(lowerName);
          const matchedCat = categories.find((c) => c.id === s.categoryId);
          items.push({
            id: `prov-s-${s.id}`,
            name: s.name,
            categorySlug: matchedCat?.slug || 'general',
            categoryName: matchedCat?.name || p.specialty || 'General Service',
            priceFrom: s.priceFrom || 10000,
            priceTo: s.priceTo || 30000,
            duration: s.duration || '1 - 2 hours',
            popularScore: 85,
          });
        }
      });
    });

    return items;
  }, [providers, categories]);

  // Filter categories and services based on real-time query
  const searchResults = useMemo(() => {
    const cleanQ = query.trim().toLowerCase();

    if (!cleanQ) {
      // Trending defaults when user clicks input
      return {
        matchedCategories: categories.slice(0, 5),
        matchedServices: allServices.slice(0, 4),
        matchedProviders: providers.slice(0, 2),
        isQueryEmpty: true,
      };
    }

    const matchedCategories = categories.filter((c) => {
      return (
        c.name.toLowerCase().includes(cleanQ) ||
        c.slug.toLowerCase().includes(cleanQ) ||
        (c.description && c.description.toLowerCase().includes(cleanQ))
      );
    });

    const matchedServices = allServices.filter((s) => {
      return (
        s.name.toLowerCase().includes(cleanQ) ||
        s.categoryName.toLowerCase().includes(cleanQ) ||
        s.categorySlug.toLowerCase().includes(cleanQ)
      );
    });

    const matchedProviders = providers.filter((p) => {
      const bName = (p.businessName || '').toLowerCase();
      const uName = (p.user?.fullName || '').toLowerCase();
      const spec = (p.specialty || '').toLowerCase();
      return bName.includes(cleanQ) || uName.includes(cleanQ) || spec.includes(cleanQ);
    });

    return {
      matchedCategories: matchedCategories.slice(0, 4),
      matchedServices: matchedServices.slice(0, 5),
      matchedProviders: matchedProviders.slice(0, 2),
      isQueryEmpty: false,
    };
  }, [query, categories, allServices, providers]);

  // Flatten searchable interactive items for keyboard navigation
  const flatSelectableItems = useMemo(() => {
    const items: Array<{
      type: 'category' | 'service' | 'provider';
      payload: any;
      key: string;
    }> = [];

    searchResults.matchedCategories.forEach((cat) => {
      items.push({ type: 'category', payload: cat, key: `cat-${cat.slug}` });
    });

    searchResults.matchedServices.forEach((serv) => {
      items.push({ type: 'service', payload: serv, key: `serv-${serv.id}` });
    });

    searchResults.matchedProviders.forEach((prov) => {
      items.push({ type: 'provider', payload: prov, key: `prov-${prov.id}` });
    });

    return items;
  }, [searchResults]);

  // Reset highlight index when query changes
  useEffect(() => {
    setHighlightedIndex(-1);
  }, [query]);

  const handleSelectItem = useCallback(
    (item: { type: 'category' | 'service' | 'provider'; payload: any }) => {
      triggerHaptic('light');
      setIsOpen(false);

      if (item.type === 'category') {
        const cat = item.payload as Category;
        recordCategoryView({ slug: cat.slug, name: cat.name });
        setQuery(cat.name);
        onSelectCategory?.(cat.slug);
      } else if (item.type === 'service') {
        const serv = item.payload as PopularServiceItem;
        recordCategoryView({ slug: serv.categorySlug, name: serv.categoryName }, serv.name);
        setQuery(serv.name);
        onSelectService?.(serv.name, serv.categorySlug);
      } else if (item.type === 'provider') {
        const prov = item.payload as ProviderProfile;
        recordCategoryView({ name: prov.specialty || 'General Service' }, prov.businessName);
        onSelectProvider?.(prov);
      }
    },
    [onSelectCategory, onSelectService, onSelectProvider]
  );

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!isOpen && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) {
      setIsOpen(true);
      return;
    }

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setHighlightedIndex((prev) =>
        prev < flatSelectableItems.length - 1 ? prev + 1 : 0
      );
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setHighlightedIndex((prev) =>
        prev > 0 ? prev - 1 : flatSelectableItems.length - 1
      );
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (highlightedIndex >= 0 && highlightedIndex < flatSelectableItems.length) {
        handleSelectItem(flatSelectableItems[highlightedIndex]);
      } else if (query.trim()) {
        triggerHaptic('light');
        setIsOpen(false);
        onSelectService?.(query.trim());
      }
    } else if (e.key === 'Escape') {
      setIsOpen(false);
      inputRef.current?.blur();
    }
  };

  const handleClear = () => {
    triggerHaptic('light');
    setQuery('');
    setHighlightedIndex(-1);
    inputRef.current?.focus();
  };

  // Helper to highlight matched query substring
  const highlightMatch = (text: string, q: string) => {
    if (!q.trim()) return text;
    const parts = text.split(new RegExp(`(${q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'gi'));
    return (
      <>
        {parts.map((part, i) =>
          part.toLowerCase() === q.toLowerCase() ? (
            <span
              key={i}
              className="text-emerald-700 dark:text-emerald-400 font-extrabold bg-emerald-100/70 dark:bg-emerald-950/80 px-0.5 rounded-xs"
            >
              {part}
            </span>
          ) : (
            part
          )
        )}
      </>
    );
  };

  const getCategoryIcon = (slug: string) => {
    const s = slug.toLowerCase();
    if (s.includes('electr') || s.includes('power')) return <Zap className="w-3.5 h-3.5 text-amber-500" />;
    if (s.includes('plumb') || s.includes('water')) return <Droplets className="w-3.5 h-3.5 text-blue-500" />;
    if (s.includes('ac') || s.includes('refrig')) return <Flame className="w-3.5 h-3.5 text-rose-500" />;
    if (s.includes('gen')) return <Wrench className="w-3.5 h-3.5 text-emerald-500" />;
    if (s.includes('clean')) return <Sparkles className="w-3.5 h-3.5 text-emerald-600" />;
    return <Layers className="w-3.5 h-3.5 text-stone-500" />;
  };

  let globalRunningIndex = -1;

  const totalResultsCount =
    searchResults.matchedCategories.length +
    searchResults.matchedServices.length +
    searchResults.matchedProviders.length;

  return (
    <div ref={containerRef} className={`relative ${className}`}>
      {/* Search Input Box */}
      <div className="relative flex items-center">
        <div className="absolute left-3 pointer-events-none text-slate-400 dark:text-slate-500 flex items-center">
          <Search className="w-3.5 h-3.5" />
        </div>

        <input
          ref={inputRef}
          type="text"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            if (!isOpen) setIsOpen(true);
          }}
          onFocus={() => setIsOpen(true)}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          aria-expanded={isOpen}
          aria-label="Real-time search categories and services"
          className="w-full pl-9 pr-14 py-1.5 min-h-[36px] bg-white dark:bg-[#151B2B] text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 text-xs font-medium rounded-xl border border-stone-200/90 dark:border-slate-800 focus:border-emerald-700 dark:focus:border-emerald-500 focus:ring-1 focus:ring-emerald-700 dark:focus:ring-emerald-500 focus:outline-hidden transition-all shadow-2xs"
        />

        {/* Right side controls: Clear (X) or Shortcut indicator */}
        <div className="absolute right-2.5 flex items-center gap-1.5">
          {query ? (
            <button
              type="button"
              onClick={handleClear}
              className="p-1 rounded-md text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer transition-colors"
              title="Clear search"
            >
              <X className="w-3 h-3" />
            </button>
          ) : (
            <kbd className="hidden sm:inline-flex items-center gap-0.5 px-1.5 py-0.5 text-[10px] font-mono text-slate-400 dark:text-slate-500 bg-stone-100 dark:bg-slate-800 border border-stone-200 dark:border-slate-700 rounded-md">
              <span className="text-[9px]">⌘</span>K
            </kbd>
          )}
        </div>
      </div>

      {/* Real-Time Search Suggestion Dropdown Panel */}
      {isOpen && (
        <div className="absolute top-full left-0 right-0 sm:right-auto sm:w-[420px] lg:w-[480px] mt-2 bg-white dark:bg-[#0F1420] text-slate-900 dark:text-slate-100 rounded-2xl border border-stone-200/90 dark:border-slate-800 shadow-2xl overflow-hidden z-50 animate-in fade-in zoom-in-95 duration-150">
          {/* Header indicator */}
          <div className="px-3.5 py-2 border-b border-stone-100 dark:border-slate-800/80 bg-stone-50/70 dark:bg-slate-900/60 flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
            <span className="font-semibold">
              {searchResults.isQueryEmpty
                ? 'Popular Categories & Services in Port Harcourt'
                : `Suggestions for "${query.trim()}"`}
            </span>
            <span className="text-[10px] text-slate-400 dark:text-slate-500">
              {searchResults.isQueryEmpty ? 'Trending now' : `${totalResultsCount} results`}
            </span>
          </div>

          <div className="max-h-[380px] overflow-y-auto divide-y divide-stone-100 dark:divide-slate-800/60 p-1.5 space-y-1">
            {/* 1. MATCHED CATEGORIES SECTION */}
            {searchResults.matchedCategories.length > 0 && (
              <div className="py-1">
                <div className="px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 flex items-center gap-1">
                  <span>Categories</span>
                  <span className="text-slate-400 font-normal">
                    ({searchResults.matchedCategories.length})
                  </span>
                </div>

                <div className="space-y-0.5">
                  {searchResults.matchedCategories.map((cat) => {
                    globalRunningIndex += 1;
                    const isHighlighted = highlightedIndex === globalRunningIndex;
                    const provCountInCat = providers.filter(
                      (p) =>
                        (p.specialty || '').toLowerCase().includes(cat.slug) ||
                        cat.name.toLowerCase().includes((p.specialty || '').toLowerCase())
                    ).length;

                    return (
                      <div
                        key={cat.id || cat.slug}
                        onClick={() =>
                          handleSelectItem({ type: 'category', payload: cat })
                        }
                        className={`px-3 py-2 rounded-xl flex items-center justify-between gap-3 cursor-pointer transition-colors ${
                          isHighlighted
                            ? 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-950 dark:text-emerald-100 ring-1 ring-emerald-500/30'
                            : 'hover:bg-stone-50 dark:hover:bg-slate-800/60 text-slate-800 dark:text-slate-200'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className="w-7 h-7 rounded-lg bg-stone-100 dark:bg-slate-800 flex items-center justify-center shrink-0">
                            {getCategoryIcon(cat.slug)}
                          </div>
                          <div className="min-w-0">
                            <span className="text-xs font-bold block truncate">
                              {highlightMatch(cat.name, query)}
                            </span>
                            <span className="text-[10px] text-slate-500 dark:text-slate-400 block truncate">
                              {provCountInCat > 0
                                ? `${provCountInCat} verified ${
                                    provCountInCat === 1 ? 'artisan' : 'artisans'
                                  }`
                                : 'Available for booking'}
                              {cat.description ? ` · ${cat.description}` : ''}
                            </span>
                          </div>
                        </div>

                        <div className="flex items-center gap-1 text-[11px] font-medium text-emerald-700 dark:text-emerald-400 shrink-0">
                          <span>Browse</span>
                          <ChevronRight className="w-3.5 h-3.5" />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* 2. MATCHED POPULAR SERVICES SECTION */}
            {searchResults.matchedServices.length > 0 && (
              <div className="py-1">
                <div className="px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 flex items-center justify-between">
                  <div className="flex items-center gap-1">
                    <span>Popular Services</span>
                    <span className="text-slate-400 font-normal">
                      ({searchResults.matchedServices.length})
                    </span>
                  </div>
                  <span className="text-[10px] text-emerald-700 dark:text-emerald-400 flex items-center gap-0.5">
                    <Lock className="w-2.5 h-2.5" /> Escrow Protected
                  </span>
                </div>

                <div className="space-y-0.5">
                  {searchResults.matchedServices.map((service) => {
                    globalRunningIndex += 1;
                    const isHighlighted = highlightedIndex === globalRunningIndex;

                    return (
                      <div
                        key={service.id}
                        onClick={() =>
                          handleSelectItem({ type: 'service', payload: service })
                        }
                        className={`px-3 py-2 rounded-xl flex items-center justify-between gap-3 cursor-pointer transition-colors ${
                          isHighlighted
                            ? 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-950 dark:text-emerald-100 ring-1 ring-emerald-500/30'
                            : 'hover:bg-stone-50 dark:hover:bg-slate-800/60 text-slate-800 dark:text-slate-200'
                        }`}
                      >
                        <div className="min-w-0">
                          <span className="text-xs font-bold block truncate">
                            {highlightMatch(service.name, query)}
                          </span>
                          <div className="flex items-center gap-1.5 text-[10px] text-slate-500 dark:text-slate-400 mt-0.5">
                            <span className="text-emerald-700 dark:text-emerald-400 font-semibold truncate">
                              {service.categoryName}
                            </span>
                            <span>·</span>
                            <span className="font-mono text-slate-700 dark:text-slate-300">
                              {formatNaira(service.priceFrom)} – {formatNaira(service.priceTo)}
                            </span>
                          </div>
                        </div>

                        <div className="flex items-center gap-1 text-[11px] font-bold text-slate-900 dark:text-slate-100 shrink-0">
                          <span className="text-[10px] px-2 py-0.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300">
                            Book
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* 3. MATCHED VERIFIED ARTISANS / PROVIDERS */}
            {searchResults.matchedProviders.length > 0 && !searchResults.isQueryEmpty && (
              <div className="py-1">
                <div className="px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 flex items-center gap-1">
                  <span>Verified Professionals</span>
                  <span className="text-slate-400 font-normal">
                    ({searchResults.matchedProviders.length})
                  </span>
                </div>

                <div className="space-y-0.5">
                  {searchResults.matchedProviders.map((prov) => {
                    globalRunningIndex += 1;
                    const isHighlighted = highlightedIndex === globalRunningIndex;

                    return (
                      <div
                        key={prov.id}
                        onClick={() =>
                          handleSelectItem({ type: 'provider', payload: prov })
                        }
                        className={`px-3 py-2 rounded-xl flex items-center justify-between gap-3 cursor-pointer transition-colors ${
                          isHighlighted
                            ? 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-950 dark:text-emerald-100 ring-1 ring-emerald-500/30'
                            : 'hover:bg-stone-50 dark:hover:bg-slate-800/60 text-slate-800 dark:text-slate-200'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <img
                            src={
                              prov.user?.avatarUrl ||
                              `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(
                                prov.user?.fullName || prov.businessName
                              )}`
                            }
                            alt=""
                            className="w-7 h-7 rounded-full object-cover border border-emerald-600/30 shrink-0"
                          />
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <span className="text-xs font-bold truncate">
                                {highlightMatch(prov.businessName, query)}
                              </span>
                              <ShieldCheck className="w-3 h-3 text-emerald-600 shrink-0" />
                            </div>
                            <span className="text-[10px] text-slate-500 dark:text-slate-400 block truncate">
                              {prov.specialty || 'General Service'} · {prov.rating || '5.0'} ★ ({prov.completedJobs || 0} jobs)
                            </span>
                          </div>
                        </div>

                        <span className="text-[10px] font-semibold text-emerald-700 dark:text-emerald-400 shrink-0">
                          View Profile
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* EMPTY STATE */}
            {totalResultsCount === 0 && !searchResults.isQueryEmpty && (
              <div className="py-6 px-4 text-center space-y-2">
                <Search className="w-8 h-8 text-slate-300 dark:text-slate-600 mx-auto stroke-1" />
                <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  No matching services or categories for "{query}"
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 max-w-xs mx-auto">
                  Try searching for "Generator", "Electrician", "AC", "Plumber", or "GRA Phase 2".
                </p>
                <button
                  type="button"
                  onClick={() => {
                    triggerHaptic('light');
                    setIsOpen(false);
                    onSelectService?.(query.trim());
                  }}
                  className="mt-1 px-3 py-1.5 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
                >
                  <span>Search in Services Directory</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
          </div>

          {/* Footer Action Bar */}
          <div className="p-2.5 bg-stone-50 dark:bg-slate-900 border-t border-stone-100 dark:border-slate-800 flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
            <div className="flex items-center gap-1.5">
              <kbd className="px-1.5 py-0.5 rounded-md bg-white dark:bg-slate-800 border border-stone-200 dark:border-slate-700 text-[10px] font-mono">
                ↑↓
              </kbd>
              <span>to navigate</span>
              <kbd className="px-1.5 py-0.5 rounded-md bg-white dark:bg-slate-800 border border-stone-200 dark:border-slate-700 text-[10px] font-mono ml-1">
                ↵
              </kbd>
              <span>to select</span>
            </div>

            {query.trim() && (
              <button
                type="button"
                onClick={() => {
                  triggerHaptic('light');
                  setIsOpen(false);
                  onSelectService?.(query.trim());
                }}
                className="text-emerald-700 dark:text-emerald-400 font-bold hover:underline cursor-pointer"
              >
                View all results &rarr;
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
