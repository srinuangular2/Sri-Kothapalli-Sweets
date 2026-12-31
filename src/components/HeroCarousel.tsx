import React, { useCallback, useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ChevronLeft,
  ChevronRight,
  Pause,
  Play,
  Star,
} from 'lucide-react';
import type { CategorySlug } from '../types.ts';
import { IMG, STORE_INFO } from '../data/seed.ts';
import { FoodImage } from './VegMark.tsx';
import { PWAInstallButton } from './PWAControls.tsx';

interface Slide {
  id: string;
  kicker: string;
  label: string;
  title: string;
  subtitle: string;
  ctaLabel: string;
  ctaClass: string;
  scrimClass: string;
  kickerClass: string;
  category: CategorySlug;
  image: string;
  kbClass: string;
}

const SLIDE_DURATION_MS = 6500;

const SLIDES: Slide[] = [
  {
    id: 'slide-sweets',
    kicker: 'Rajamahendravaram Heritage',
    label: 'Andhra Sweets',
    title: 'Signature Andhra Sweets & Bellam Ghee Halwa',
    subtitle:
      'Slow-simmered pure cow ghee, organic jaggery, and crisp paper-thin Pootharekulu handcrafted fresh every morning at Gandhi Park Rd.',
    ctaLabel: 'Explore Sweets',
    ctaClass: 'bg-[#F59E0B] text-[#291B12] hover:bg-[#FBBF24]',
    scrimClass:
      'bg-gradient-to-r from-[#3B0A0A]/92 via-[#7F1D1D]/70 to-[#3B0A0A]/18',
    kickerClass: 'text-[#FCD34D]',
    category: 'desserts-sweets',
    image: IMG.heroSweets,
    kbClass: 'anim-kb-in',
  },
  {
    id: 'slide-juice',
    kicker: 'Fresh Juice Bar',
    label: 'Juice Bar',
    title: 'Chilled Seasonal Juices & Saffron Badam Milk',
    subtitle:
      'Pressed to order with Banginapalli mangoes, ruby pomegranates, and sweet lime — zero artificial colors, refreshing all day.',
    ctaLabel: 'Order Drinks',
    ctaClass: 'bg-[#65A30D] text-white hover:bg-[#16A34A]',
    scrimClass:
      'bg-gradient-to-r from-[#0F3D22]/92 via-[#166534]/70 to-[#0F3D22]/18',
    kickerClass: 'text-[#BEF264]',
    category: 'drinks-juice-bar',
    image: IMG.heroJuice,
    kbClass: 'anim-kb-right',
  },
  {
    id: 'slide-gifts',
    kicker: 'Festivals & Corporate Gifting',
    label: 'Gift Boxes',
    title: 'Assorted Festive & Royal Dry Fruit Gift Boxes',
    subtitle:
      'Ribbon-tied 500g and 1kg assortments crafted for weddings, Sankranti, Ugadi, housewarmings, and family celebrations.',
    ctaLabel: 'Shop Gift Boxes',
    ctaClass: 'bg-[#BE185D] text-white hover:bg-[#9D174D]',
    scrimClass:
      'bg-gradient-to-r from-[#4A0420]/92 via-[#831843]/70 to-[#4A0420]/18',
    kickerClass: 'text-[#FBCFE8]',
    category: 'assorted-sweets-box',
    image: IMG.assortedBox,
    kbClass: 'anim-kb-out',
  },
  {
    id: 'slide-bakery',
    kicker: 'Daily Home Bakery',
    label: 'Bakery & Cakes',
    title: 'Freshly Baked Biscuits & Celebration Cakes',
    subtitle:
      'Warm Kaju & Badam biscuits, flaky evening masala puffs, and custom eggless truffle cakes with your personal message.',
    ctaLabel: 'Browse Bakery',
    ctaClass: 'bg-[#D97706] text-white hover:bg-[#B45309]',
    scrimClass:
      'bg-gradient-to-r from-[#1D120B]/92 via-[#451A03]/72 to-[#1D120B]/18',
    kickerClass: 'text-[#FCD34D]',
    category: 'special-cakes',
    image: IMG.heroBakery,
    kbClass: 'anim-kb-left',
  },
];

interface HeroCarouselProps {
  onBrowseCategory: (slug: CategorySlug) => void;
}

export const HeroCarousel: React.FC<HeroCarouselProps> = ({ onBrowseCategory }) => {
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [touchStartX, setTouchStartX] = useState<number | null>(null);

  const goNext = useCallback(
    () => setIndex((prev) => (prev + 1) % SLIDES.length),
    []
  );
  const goPrev = useCallback(
    () => setIndex((prev) => (prev - 1 + SLIDES.length) % SLIDES.length),
    []
  );

  useEffect(() => {
    if (!playing) return;
    const timer = window.setInterval(goNext, SLIDE_DURATION_MS);
    return () => window.clearInterval(timer);
  }, [playing, goNext, index]);

  const current = SLIDES[index];

  return (
    <section className="w-full" aria-label="Featured collections">
      {/* Full-width edge-to-edge animated video-style slider */}
      <div
        className="relative w-full overflow-hidden bg-[#1D120B] h-[300px] sm:h-[480px] lg:h-[560px]"
        onTouchStart={(e) => setTouchStartX(e.touches[0].clientX)}
        onTouchEnd={(e) => {
          if (touchStartX === null) return;
          const diff = e.changedTouches[0].clientX - touchStartX;
          if (diff > 50) goPrev();
          if (diff < -50) goNext();
          setTouchStartX(null);
        }}
      >
        <AnimatePresence mode="wait">
          <motion.div
            key={current.id}
            initial={{ opacity: 0.15 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0.15 }}
            transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
            className="absolute inset-0 overflow-hidden"
          >
            {/* Ken Burns animated backdrop creating a smooth cinematic video feel */}
            <div
              className={`absolute inset-0 will-change-transform ${
                playing ? current.kbClass : ''
              }`}
              style={{ animationPlayState: playing ? 'running' : 'paused' }}
            >
              <FoodImage
                src={current.image}
                alt={current.title}
                className="h-full w-full object-cover"
              />
            </div>

            {/* Layered contrast scrim */}
            <div className={`absolute inset-0 ${current.scrimClass}`} />

            {/* Subtle warm light-sweep animation across frame */}
            {playing && (
              <div
                className="pointer-events-none absolute inset-y-0 w-1/3 bg-gradient-to-r from-transparent via-white/20 to-transparent anim-light-sweep"
                aria-hidden="true"
              />
            )}
          </motion.div>
        </AnimatePresence>

        {/* Subtle ambient floating bokeh lights (pure CSS compositor opacity/transform) */}
        <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
          <motion.span
            animate={playing ? { y: [0, -18, 0], opacity: [0.18, 0.42, 0.18] } : {}}
            transition={{ duration: 5.5, repeat: Infinity, ease: 'easeInOut' }}
            className="absolute right-[18%] top-[22%] h-24 w-24 rounded-full bg-[#FCD34D]/25 blur-2xl"
          />
          <motion.span
            animate={playing ? { y: [0, 14, 0], opacity: [0.12, 0.3, 0.12] } : {}}
            transition={{ duration: 6.8, repeat: Infinity, ease: 'easeInOut' }}
            className="absolute right-[8%] bottom-[26%] h-32 w-32 rounded-full bg-[#F59E0B]/20 blur-3xl"
          />
        </div>

        {/* Slide Copy aligned to centered max-w-7xl container */}
        <div className="relative z-10 mx-auto flex h-full max-w-7xl flex-col justify-center px-5 sm:px-8 lg:px-10 pb-16">
          <AnimatePresence mode="wait">
            <motion.div
              key={`copy-${current.id}`}
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.42, ease: [0.16, 1, 0.3, 1] }}
              className="max-w-2xl"
            >
              <p className={`text-xs sm:text-sm font-semibold tracking-wide ${current.kickerClass}`}>
                {current.kicker}
              </p>
              <h1
                className="mt-2 font-display text-3xl sm:text-5xl lg:text-[3.4rem] font-semibold leading-[1.08] tracking-tight text-[#FFFBF5]"
                style={{ textWrap: 'balance' }}
              >
                {current.title}
              </h1>
              <p className="mt-3 text-sm sm:text-base lg:text-lg leading-relaxed text-[#FFFBF5]/90 max-w-xl">
                {current.subtitle}
              </p>

              <div className="mt-6 flex flex-wrap items-center gap-3 sm:gap-4">
                <button
                  type="button"
                  onClick={() => onBrowseCategory(current.category)}
                  className={`rounded-xl px-6 py-3 text-sm font-bold active:scale-[0.98] transition-all cursor-pointer whitespace-nowrap shadow-md ${current.ctaClass}`}
                >
                  {current.ctaLabel} →
                </button>
                <PWAInstallButton />
                <a
                  href="#about-kothapalli"
                  className="text-xs sm:text-sm font-semibold text-[#FFFBF5]/90 underline underline-offset-4 hover:text-[#FCD34D] transition-colors whitespace-nowrap"
                >
                  Our Story
                </a>
              </div>
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Left / Right edge navigation buttons */}
        <button
          type="button"
          onClick={goPrev}
          aria-label="Previous slide"
          className="hidden sm:flex absolute left-4 lg:left-6 top-1/2 -translate-y-1/2 z-20 h-11 w-11 items-center justify-center rounded-full bg-black/35 text-[#FFFBF5] backdrop-blur-sm hover:bg-black/60 transition-colors cursor-pointer"
        >
          <ChevronLeft className="h-5 w-5" />
        </button>
        <button
          type="button"
          onClick={goNext}
          aria-label="Next slide"
          className="hidden sm:flex absolute right-4 lg:right-6 top-1/2 -translate-y-1/2 z-20 h-11 w-11 items-center justify-center rounded-full bg-black/35 text-[#FFFBF5] backdrop-blur-sm hover:bg-black/60 transition-colors cursor-pointer"
        >
          <ChevronRight className="h-5 w-5" />
        </button>

        {/* Bottom slide selector with animated progress bars & Play/Pause toggle */}
        <div className="absolute right-0 bottom-0 left-0 z-20 bg-gradient-to-t from-black/65 to-transparent">
          <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-5 py-4 sm:px-8 lg:px-10">
            <div className="grid flex-1 grid-cols-4 gap-2 sm:gap-3">
              {SLIDES.map((s, i) => {
                const isActive = i === index;
                return (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => setIndex(i)}
                    className="group text-left cursor-pointer"
                    aria-label={`Show ${s.label} banner`}
                  >
                    <span
                      className={`hidden sm:block text-xs font-semibold mb-1.5 truncate transition-colors ${
                        isActive
                          ? 'text-[#FCD34D]'
                          : 'text-[#FFFBF5]/70 group-hover:text-white'
                      }`}
                    >
                      {s.label}
                    </span>
                    <div className="h-1 w-full overflow-hidden rounded-full bg-white/30">
                      {isActive && playing ? (
                        <div
                          key={`${s.id}-${index}`}
                          className="h-full w-full rounded-full bg-[#FCD34D] anim-slide-progress"
                        />
                      ) : isActive ? (
                        <div className="h-full w-1/2 rounded-full bg-[#FCD34D]" />
                      ) : (
                        <div className="h-full w-0" />
                      )}
                    </div>
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => setPlaying((p) => !p)}
              aria-label={playing ? 'Pause animated banner' : 'Play animated banner'}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-black/45 text-[#FFFBF5] hover:bg-black/75 transition-colors cursor-pointer"
            >
              {playing ? (
                <Pause className="h-4 w-4" />
              ) : (
                <Play className="h-4 w-4 ml-0.5" />
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Social proof & promise strip */}
      <div className="border-b border-[#291B12]/10 bg-white">
        <div className="mx-auto grid max-w-7xl grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-[#291B12]/8 px-4 py-3.5 text-xs sm:px-6 sm:text-sm lg:px-8">
          <a
            href="#customer-reviews"
            className="flex items-center gap-2 px-3 py-1 hover:text-[#B45309] transition-colors"
          >
            <Star className="h-4 w-4 fill-[#F59E0B] text-[#F59E0B] shrink-0" />
            <span className="font-semibold tabular-nums">
              {STORE_INFO.googleRating}★ Google Rating
            </span>
          </a>
          <a
            href="#customer-reviews"
            className="flex items-center gap-2 px-3 py-1 hover:text-[#15803D] transition-colors"
          >
            <Star className="h-4 w-4 fill-[#16A34A] text-[#16A34A] shrink-0" />
            <span className="font-semibold tabular-nums">
              {STORE_INFO.deliveryRating}★ Delivery Rating
            </span>
          </a>
          <div className="px-3 py-1 text-[#6B5344] truncate">
            <span className="font-semibold text-[#15803D]">100% Pure Veg</span>
            <span className="mx-1.5" aria-hidden="true">·</span>
            <span>Fresh Daily Batches</span>
          </div>
          <div className="px-3 py-1 text-[#6B5344] truncate">
            <span className="font-semibold text-[#291B12]">Free delivery</span>
            <span> above ₹{STORE_INFO.freeDeliveryThreshold}</span>
          </div>
        </div>
      </div>
    </section>
  );
};
