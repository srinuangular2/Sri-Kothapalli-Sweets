import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronLeft, ChevronRight, MapPin, Search, Star } from 'lucide-react';
import type { CategorySlug, DeliveryZone } from '../types.ts';
import { IMG, STORE_INFO } from '../data/seed.ts';
import { useStore } from '../store/useStore.ts';
import { FoodImage } from './VegMark.tsx';
import { PWAInstallButton } from './PWAControls.tsx';

interface Slide {
  id: string;
  kicker: string;
  title: string;
  subtitle: string;
  ctaLabel: string;
  category: CategorySlug;
  image: string;
}

const SLIDES: Slide[] = [
  {
    id: 'slide-sweets',
    kicker: 'Rajamahendravaram Heritage',
    title: 'Pure Ghee Andhra Sweets & Festive Boxes',
    subtitle:
      'Handcrafted Bellam Ghee Halwa, Kaju Katli, and paper-thin Pootharekulu packed fresh every morning.',
    ctaLabel: 'Explore Sweets',
    category: 'desserts-sweets',
    image: IMG.heroSweets,
  },
  {
    id: 'slide-juice',
    kicker: 'Fresh Juice Bar',
    title: 'Chilled Badam Milk & Seasonal Fruit Juices',
    subtitle:
      'Pressed to order with Banginapalli mangoes, ruby pomegranates, and sweet lime — zero artificial colors.',
    ctaLabel: 'Order Drinks',
    category: 'drinks-juice-bar',
    image: IMG.heroJuice,
  },
  {
    id: 'slide-bakery',
    kicker: 'Daily Home Bakery',
    title: 'Warm Kaju Biscuits & Celebration Cakes',
    subtitle:
      'Crisp oven-fresh cookies, flaky masala puffs, and custom eggless truffle cakes delivered across the city.',
    ctaLabel: 'Browse Bakery',
    category: 'biscuits',
    image: IMG.heroBakery,
  },
];

interface HeroCarouselProps {
  zones: DeliveryZone[];
  onBrowseCategory: (slug: CategorySlug) => void;
  onSearchSubmit: (query: string) => void;
}

export const HeroCarousel: React.FC<HeroCarouselProps> = ({
  zones,
  onBrowseCategory,
  onSearchSubmit,
}) => {
  const [index, setIndex] = useState(0);
  const { selectedPincode, selectedArea, setLocation, searchQuery, setSearchQuery } =
    useStore();

  useEffect(() => {
    const timer = window.setInterval(() => {
      setIndex((prev) => (prev + 1) % SLIDES.length);
    }, 6500);
    return () => window.clearInterval(timer);
  }, []);

  const current = SLIDES[index];

  return (
    <section className="mx-auto max-w-7xl px-4 pt-5 sm:px-6 lg:px-8">
      {/* Discovery bar: location selector + live search + PWA install */}
      <div className="mb-4 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div className="flex items-center gap-2 text-sm text-[#291B12] min-w-0">
          <MapPin className="h-4 w-4 shrink-0 text-[#D97706]" />
          <label htmlFor="delivery-zone-select" className="text-[#6B5344] shrink-0">
            Delivering to:
          </label>
          <select
            id="delivery-zone-select"
            value={selectedPincode}
            onChange={(e) => {
              const found = zones.find((z) => z.pincode === e.target.value);
              if (found) setLocation(found.pincode, found.areaName);
            }}
            className="truncate rounded-lg border border-[#291B12]/15 bg-white px-2.5 py-1.5 text-sm font-semibold text-[#291B12] focus:border-[#D97706] focus:outline-none cursor-pointer"
          >
            {zones
              .filter((z) => z.active)
              .map((z) => (
                <option key={z.id} value={z.pincode}>
                  Rajahmundry — {z.areaName} ({z.pincode})
                </option>
              ))}
          </select>
        </div>

        <div className="flex items-center gap-2.5 w-full md:w-auto">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              onSearchSubmit(searchQuery);
            }}
            className="relative flex-1 md:w-72"
          >
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#6B5344]" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search halwa, biscuits, badam milk..."
              className="w-full rounded-lg border border-[#291B12]/15 bg-white py-2 pr-3 pl-9 text-sm text-[#291B12] placeholder:text-[#6B5344]/75 focus:border-[#D97706] focus:outline-none"
            />
          </form>
          <PWAInstallButton />
        </div>
      </div>

      {/* Main campaign hero carousel */}
      <div className="relative overflow-hidden rounded-2xl bg-[#291B12] aspect-[4/3] sm:aspect-[16/8] lg:aspect-[16/6.6]">
        <AnimatePresence mode="wait">
          <motion.div
            key={current.id}
            initial={{ opacity: 0.25, scale: 1.02 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0.25 }}
            transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
            className="absolute inset-0"
          >
            <FoodImage
              src={current.image}
              alt={current.title}
              className="h-full w-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-[#1D120B]/92 via-[#1D120B]/65 to-[#1D120B]/15" />
          </motion.div>
        </AnimatePresence>

        <div className="relative z-10 flex h-full flex-col justify-end sm:justify-center p-6 sm:p-10 lg:p-14 max-w-2xl">
          <p className="text-xs font-medium tracking-wide text-[#FBBF24]">
            {current.kicker}
          </p>
          <h1
            className="mt-2 font-display text-2xl sm:text-4xl lg:text-[2.85rem] font-semibold leading-[1.12] tracking-tight text-[#FFFBF5]"
            style={{ textWrap: 'balance' }}
          >
            {current.title}
          </h1>
          <p className="mt-3 text-sm sm:text-base leading-relaxed text-[#F7EFE2]/90 max-w-lg">
            {current.subtitle}
          </p>
          <div className="mt-5 flex flex-wrap items-center gap-4">
            <button
              type="button"
              onClick={() => onBrowseCategory(current.category)}
              className="rounded-lg bg-[#D97706] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#B45309] active:scale-[0.98] transition-all cursor-pointer whitespace-nowrap"
            >
              {current.ctaLabel}
            </button>
            <span className="text-xs sm:text-sm text-[#F7EFE2]/85">
              {STORE_INFO.hours}
            </span>
          </div>
        </div>

        {/* Subtle carousel controls */}
        <div className="absolute right-4 bottom-4 z-10 flex items-center gap-2">
          <button
            type="button"
            onClick={() =>
              setIndex((prev) => (prev - 1 + SLIDES.length) % SLIDES.length)
            }
            aria-label="Previous slide"
            className="flex h-9 w-9 items-center justify-center rounded-full bg-[#1D120B]/60 text-[#FFFBF5] hover:bg-[#1D120B]/85 transition-colors cursor-pointer"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <div className="flex items-center gap-1.5 px-1">
            {SLIDES.map((s, i) => (
              <button
                key={s.id}
                type="button"
                aria-label={`Slide ${i + 1}`}
                onClick={() => setIndex(i)}
                className={`h-1.5 rounded-full transition-all cursor-pointer ${
                  i === index ? 'w-6 bg-[#FBBF24]' : 'w-1.5 bg-[#FFFBF5]/50'
                }`}
              />
            ))}
          </div>
          <button
            type="button"
            onClick={() => setIndex((prev) => (prev + 1) % SLIDES.length)}
            aria-label="Next slide"
            className="flex h-9 w-9 items-center justify-center rounded-full bg-[#1D120B]/60 text-[#FFFBF5] hover:bg-[#1D120B]/85 transition-colors cursor-pointer"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Social proof & promise strip */}
      <div className="mt-4 grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-[#291B12]/10 border-y border-[#291B12]/10 py-3.5 text-sm">
        <div className="flex items-center gap-2 px-3 py-1">
          <Star className="h-4 w-4 fill-[#D97706] text-[#D97706] shrink-0" />
          <span className="font-semibold tabular-nums">
            {STORE_INFO.googleRating}★ Google Rating
          </span>
        </div>
        <div className="flex items-center gap-2 px-3 py-1">
          <Star className="h-4 w-4 fill-[#D97706] text-[#D97706] shrink-0" />
          <span className="font-semibold tabular-nums">
            {STORE_INFO.deliveryRating}★ Delivery Rating
          </span>
        </div>
        <div className="px-3 py-1 text-[#6B5344] truncate">
          <span className="font-semibold text-[#15803D]">100% Pure Veg</span>
          <span className="mx-1.5" aria-hidden="true">·</span>
          <span>Made Fresh Daily</span>
        </div>
        <div className="px-3 py-1 text-[#6B5344] truncate">
          <span className="font-semibold text-[#291B12]">Free delivery</span>
          <span> above ₹{STORE_INFO.freeDeliveryThreshold}</span>
          {selectedArea && (
            <span className="hidden xl:inline text-xs"> · {selectedPincode}</span>
          )}
        </div>
      </div>
    </section>
  );
};
