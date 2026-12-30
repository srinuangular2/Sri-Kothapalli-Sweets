import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ChevronDown,
  MapPin,
  MessageCircle,
  Search,
  ShieldCheck,
  ShoppingBag,
  X,
} from 'lucide-react';
import type { CategorySlug, DeliveryZone } from '../types.ts';
import { STORE_INFO } from '../data/seed.ts';
import { useStore } from '../store/useStore.ts';
import { buildWhatsAppUrl, formatINR } from '../lib/format.ts';
import { BrandLogo } from './BrandLogo.tsx';

const ANNOUNCEMENTS = [
  'Free Delivery above ₹499 in Rajahmundry · Fresh Daily Batches from Danavaipeta',
  'Use code KOTHAPALLI10 for 10% off your first online sweet box order',
  'Bulk Wedding & Corporate Return Gifts — order directly on WhatsApp',
];

const QUICK_SEARCHES = [
  'Bellam Ghee Halwa',
  'Kaju Biscuits',
  'Mango Juice',
  'Gift Boxes',
];

interface HeaderProps {
  zones: DeliveryZone[];
  onBrowseCategory: (slug: CategorySlug) => void;
  onSearchSubmit: (query: string) => void;
  searchInputRef?: React.RefObject<HTMLInputElement | null>;
}

export const Header: React.FC<HeaderProps> = ({
  zones,
  onBrowseCategory,
  onSearchSubmit,
  searchInputRef,
}) => {
  const {
    activeView,
    setActiveView,
    cart,
    setCartOpen,
    selectedPincode,
    selectedArea,
    setLocation,
    searchQuery,
    setSearchQuery,
    selectedCategory,
  } = useStore();

  const [tickerIdx, setTickerIdx] = useState(0);
  const [tickerVisible, setTickerVisible] = useState(true);
  const [locOpen, setLocOpen] = useState(false);
  const [searchFocused, setSearchFocused] = useState(false);
  const [localSearch, setLocalSearch] = useState(searchQuery);
  const locRef = useRef<HTMLDivElement>(null);
  const searchWrapRef = useRef<HTMLDivElement>(null);

  const itemCount = cart.reduce((s, i) => s + i.quantity, 0);
  const subtotal = cart.reduce((s, i) => s + i.unitPrice * i.quantity, 0);

  // Sync external resets
  useEffect(() => {
    setLocalSearch(searchQuery);
  }, [searchQuery]);

  // Debounced live search update
  useEffect(() => {
    const timer = window.setTimeout(() => {
      if (localSearch !== searchQuery) {
        setSearchQuery(localSearch);
      }
    }, 180);
    return () => window.clearTimeout(timer);
  }, [localSearch, searchQuery, setSearchQuery]);

  // Rotating festive ticker
  useEffect(() => {
    if (!tickerVisible) return;
    const timer = window.setInterval(() => {
      setTickerIdx((prev) => (prev + 1) % ANNOUNCEMENTS.length);
    }, 4500);
    return () => window.clearInterval(timer);
  }, [tickerVisible]);

  // Close popovers on outside click
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (locRef.current && !locRef.current.contains(e.target as Node)) {
        setLocOpen(false);
      }
      if (searchWrapRef.current && !searchWrapRef.current.contains(e.target as Node)) {
        setSearchFocused(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const triggerQuickSearch = (term: string) => {
    setLocalSearch(term);
    setSearchQuery(term);
    setSearchFocused(false);
    onSearchSubmit(term);
  };

  const quickLinks: { label: string; active: boolean; onClick: () => void }[] = [
    {
      label: 'Sweets',
      active: activeView === 'menu' && selectedCategory === 'desserts-sweets',
      onClick: () => onBrowseCategory('desserts-sweets'),
    },
    {
      label: 'Bakery',
      active: activeView === 'menu' && selectedCategory === 'biscuits',
      onClick: () => onBrowseCategory('biscuits'),
    },
    {
      label: 'Juice Bar',
      active: activeView === 'menu' && selectedCategory === 'drinks-juice-bar',
      onClick: () => onBrowseCategory('drinks-juice-bar'),
    },
    {
      label: 'Combos',
      active: activeView === 'menu' && selectedCategory === 'combos',
      onClick: () => onBrowseCategory('combos'),
    },
    {
      label: 'Track Order',
      active: activeView === 'orders',
      onClick: () => setActiveView('orders'),
    },
    {
      label: 'Account',
      active: activeView === 'profile',
      onClick: () => setActiveView('profile'),
    },
  ];

  return (
    <>
      {/* Slim rotating announcement ticker */}
      {tickerVisible && (
        <div className="bg-[#7F1D1D] text-[#FFFBF5]">
          <div className="mx-auto flex h-8 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8 text-[11px] sm:text-xs font-medium">
            <div className="flex-1 overflow-hidden text-center">
              <AnimatePresence mode="wait">
                <motion.span
                  key={tickerIdx}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.25 }}
                  className="inline-block truncate max-w-full"
                >
                  {ANNOUNCEMENTS[tickerIdx]}
                </motion.span>
              </AnimatePresence>
            </div>
            <div className="hidden sm:flex items-center gap-3.5 shrink-0">
              <a
                href={buildWhatsAppUrl(STORE_INFO.whatsappNumber)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-[#FCD34D] hover:underline whitespace-nowrap"
              >
                <MessageCircle className="h-3 w-3" />
                WhatsApp
              </a>
              <span className="text-white/30" aria-hidden="true">|</span>
              <button
                type="button"
                onClick={() => setActiveView('admin')}
                className="inline-flex items-center gap-1 text-[#FFFBF5]/90 hover:text-[#FCD34D] transition-colors whitespace-nowrap cursor-pointer"
              >
                <ShieldCheck className="h-3 w-3" />
                Partner Admin
              </button>
              <button
                type="button"
                aria-label="Dismiss announcement"
                onClick={() => setTickerVisible(false)}
                className="opacity-75 hover:opacity-100 cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Sticky main header */}
      <header className="sticky top-0 z-40 border-b border-[#291B12]/10 bg-[#FFFBF5]/95 backdrop-blur-md">
        <div className="mx-auto flex h-14 md:h-16 max-w-7xl items-center justify-between gap-3 md:gap-5 px-4 sm:px-6 lg:px-8">
          {/* Brand Logo */}
          <button
            type="button"
            onClick={() => setActiveView('home')}
            className="hover:opacity-90 transition-opacity whitespace-nowrap shrink-0 cursor-pointer"
            aria-label="Sri Kothapalli Home"
          >
            <BrandLogo size="md" variant="dark" showSubtitle />
          </button>

          {/* Interactive pin-code / area picker (desktop) */}
          <div ref={locRef} className="relative hidden lg:block shrink-0">
            <button
              type="button"
              onClick={() => setLocOpen((o) => !o)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#291B12]/12 bg-white px-3 py-1.5 text-xs hover:border-[#D97706] transition-colors whitespace-nowrap cursor-pointer"
            >
              <MapPin className="h-3.5 w-3.5 text-[#D97706] shrink-0" />
              <span className="text-[#6B5344]">Rajahmundry</span>
              <span className="font-semibold text-[#291B12] tabular-nums">
                ({selectedPincode})
              </span>
              <ChevronDown className="h-3.5 w-3.5 text-[#6B5344]" />
            </button>

            <AnimatePresence>
              {locOpen && (
                <motion.div
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 6 }}
                  transition={{ duration: 0.15 }}
                  className="absolute left-0 top-full mt-2 w-72 rounded-xl border border-[#291B12]/12 bg-white p-2 shadow-xl z-50"
                >
                  <p className="px-2.5 pt-1 pb-2 text-[11px] font-semibold text-[#6B5344] border-b border-[#291B12]/8">
                    Select Delivery Area in Rajamahendravaram
                  </p>
                  <div className="mt-1 max-h-64 overflow-y-auto">
                    {zones
                      .filter((z) => z.active)
                      .map((z) => {
                        const active = z.pincode === selectedPincode;
                        return (
                          <button
                            key={z.id}
                            type="button"
                            onClick={() => {
                              setLocation(z.pincode, z.areaName);
                              setLocOpen(false);
                            }}
                            className={`flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-xs transition-colors cursor-pointer ${
                              active
                                ? 'bg-[#FEF3C7] text-[#291B12] font-semibold'
                                : 'text-[#291B12] hover:bg-[#FFFBF5]'
                            }`}
                          >
                            <span className="truncate">{z.areaName}</span>
                            <span className="ml-2 shrink-0 tabular-nums text-[#6B5344]">
                              {z.pincode} · {z.etaMinutes}
                            </span>
                          </button>
                        );
                      })}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Live debounced search with quick chips */}
          <div ref={searchWrapRef} className="relative flex-1 max-w-sm hidden md:block">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                setSearchQuery(localSearch);
                setSearchFocused(false);
                onSearchSubmit(localSearch);
              }}
              className="relative"
            >
              <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#6B5344]" />
              <input
                ref={searchInputRef}
                type="search"
                value={localSearch}
                onFocus={() => setSearchFocused(true)}
                onChange={(e) => setLocalSearch(e.target.value)}
                placeholder="Search halwa, biscuits, juices..."
                className="w-full rounded-lg border border-[#291B12]/12 bg-white py-2 pr-3 pl-9 text-xs text-[#291B12] placeholder:text-[#6B5344]/75 focus:border-[#D97706] focus:outline-none"
              />
            </form>

            <AnimatePresence>
              {searchFocused && (
                <motion.div
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 4 }}
                  transition={{ duration: 0.14 }}
                  className="absolute left-0 right-0 top-full mt-2 rounded-xl border border-[#291B12]/12 bg-white p-3 shadow-xl z-50"
                >
                  <p className="text-[11px] font-semibold text-[#6B5344] mb-2">
                    Popular searches
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {QUICK_SEARCHES.map((term) => (
                      <button
                        key={term}
                        type="button"
                        onClick={() => triggerQuickSearch(term)}
                        className="rounded-md bg-[#F7EFE2] px-2.5 py-1 text-xs font-medium text-[#291B12] hover:bg-[#D97706] hover:text-white transition-colors cursor-pointer whitespace-nowrap"
                      >
                        {term}
                      </button>
                    ))}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Clean single-line quick links */}
          <nav
            aria-label="Primary navigation"
            className="hidden xl:flex items-center gap-5 text-[13px] font-medium text-[#6B5344]"
          >
            {quickLinks.map((item) => (
              <button
                key={item.label}
                type="button"
                onClick={item.onClick}
                className={`relative py-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  item.active ? 'text-[#291B12] font-semibold' : 'hover:text-[#291B12]'
                }`}
              >
                {item.label}
                {item.active && (
                  <span className="absolute right-0 -bottom-[1px] left-0 h-[2px] bg-[#D97706]" />
                )}
              </button>
            ))}
          </nav>

          {/* Right action: Cart */}
          <button
            type="button"
            onClick={() => setCartOpen(true)}
            className="inline-flex items-center gap-2 rounded-lg bg-[#D97706] px-3.5 sm:px-4 py-2 text-xs sm:text-sm font-semibold text-white hover:bg-[#B45309] active:scale-[0.98] transition-all whitespace-nowrap shrink-0 cursor-pointer min-h-[40px]"
          >
            <ShoppingBag className="h-4 w-4" />
            <span>Cart</span>
            {itemCount > 0 && (
              <span className="tabular-nums opacity-95">
                · {itemCount} ({formatINR(subtotal)})
              </span>
            )}
          </button>
        </div>

        {/* Compact mobile area + search note inside header area */}
        <div className="flex items-center justify-between border-t border-[#291B12]/6 px-4 py-1.5 text-[11px] md:hidden bg-[#FFFBF5]">
          <button
            type="button"
            onClick={() => setLocOpen((o) => !o)}
            className="inline-flex items-center gap-1 text-[#291B12] font-medium truncate cursor-pointer"
          >
            <MapPin className="h-3 w-3 text-[#D97706] shrink-0" />
            <span className="truncate">
              {selectedArea} ({selectedPincode})
            </span>
          </button>
          <div className="flex items-center gap-3 shrink-0 ml-2">
            <button
              type="button"
              onClick={() => setActiveView('admin')}
              className="text-[#7F1D1D] font-semibold cursor-pointer"
            >
              Admin
            </button>
            <button
              type="button"
              onClick={() => setActiveView('profile')}
              className="text-[#B45309] font-semibold cursor-pointer"
            >
              Account
            </button>
          </div>
        </div>
      </header>
    </>
  );
};
