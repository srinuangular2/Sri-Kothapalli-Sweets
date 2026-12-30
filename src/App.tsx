import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  CakeSlice,
  Citrus,
  Cookie,
  Flame,
  Gift,
  Heart,
  MessageCircle,
  Search,
  SlidersHorizontal,
  Sparkles,
  UtensilsCrossed,
} from 'lucide-react';
import type {
  CartItem,
  Category,
  CategorySlug,
  Coupon,
  DeliveryZone,
  Order,
  Product,
  ProductTag,
} from './types.ts';
import {
  SEED_CATEGORIES,
  SEED_COUPONS,
  SEED_ORDERS,
  SEED_PRODUCTS,
  SEED_ZONES,
  STORE_INFO,
} from './data/seed.ts';
import { useStore } from './store/useStore.ts';
import { buildWhatsAppUrl, formatINR } from './lib/format.ts';
import { Header } from './components/Header.tsx';
import { BottomNav } from './components/BottomNav.tsx';
import { HeroCarousel } from './components/HeroCarousel.tsx';
import { ProductCard } from './components/ProductCard.tsx';
import { CustomizationModal } from './components/CustomizationModal.tsx';
import { CartDrawer } from './components/CartDrawer.tsx';
import { CheckoutView } from './components/CheckoutView.tsx';
import { OrdersView } from './components/OrdersView.tsx';
import { ProfileView } from './components/ProfileView.tsx';
import { AdminPartnerApp } from './components/admin/AdminPartnerApp.tsx';
import {
  CustomerReviewsAndAbout,
  type PublicReview,
} from './components/CustomerReviewsAndAbout.tsx';
import { Footer } from './components/Footer.tsx';
import { WhatsAppFab } from './components/WhatsAppFab.tsx';
import { OfflineIndicator } from './components/PWAControls.tsx';

const FILTER_TAGS: ProductTag[] = [
  'Bestseller',
  'Fresh Juice',
  'Gift Box',
  'Sugar-Free',
  'Fresh Today',
  'Eggless',
];

function getCategoryMeta(slug: CategorySlug) {
  switch (slug) {
    case 'desserts-sweets':
      return { icon: Sparkles, color: 'text-[#D97706]', bg: 'bg-[#FEF3C7]' };
    case 'assorted-sweets-box':
      return { icon: Gift, color: 'text-[#BE185D]', bg: 'bg-[#FCE7F3]' };
    case 'snacks':
      return { icon: Flame, color: 'text-[#C2410C]', bg: 'bg-[#FFEDD5]' };
    case 'drinks-juice-bar':
      return { icon: Citrus, color: 'text-[#16A34A]', bg: 'bg-[#DCFCE7]' };
    case 'namkeens':
      return { icon: UtensilsCrossed, color: 'text-[#92400E]', bg: 'bg-[#FEF3C7]' };
    case 'biscuits':
      return { icon: Cookie, color: 'text-[#7F1D1D]', bg: 'bg-[#FEE2E2]' };
    case 'special-cakes':
      return { icon: CakeSlice, color: 'text-[#BE185D]', bg: 'bg-[#FDF2F8]' };
    case 'combos':
      return { icon: Heart, color: 'text-[#65A30D]', bg: 'bg-[#ECFCCB]' };
    default:
      return { icon: Sparkles, color: 'text-[#D97706]', bg: 'bg-[#FEF3C7]' };
  }
}

export default function App() {
  const {
    activeView,
    setActiveView,
    selectedCategory,
    setSelectedCategory,
    searchQuery,
    setSearchQuery,
    cart,
    setCartOpen,
  } = useStore();

  const [categories, setCategories] = useState<Category[]>(SEED_CATEGORIES);
  const [products, setProducts] = useState<Product[]>(SEED_PRODUCTS);
  const [coupons, setCoupons] = useState<Coupon[]>(SEED_COUPONS);
  const [zones, setZones] = useState<DeliveryZone[]>(SEED_ZONES);
  const [orders, setOrders] = useState<Order[]>(SEED_ORDERS);
  const [reviews, setReviews] = useState<PublicReview[]>([]);
  const [loadingCatalog, setLoadingCatalog] = useState(true);

  const [customizing, setCustomizing] = useState<Product | null>(null);
  const [editingCartItem, setEditingCartItem] = useState<CartItem | null>(null);
  const [selectedTag, setSelectedTag] = useState<ProductTag | 'all'>('all');
  const [sortBy, setSortBy] = useState<'popular' | 'price-asc' | 'price-desc'>('popular');
  const [toast, setToast] = useState<string | null>(null);
  const toastTimer = useRef<number | null>(null);
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimer.current) window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(null), 2800);
  }, []);

  const loadAll = useCallback(async () => {
    try {
      const [bootRes, ordRes, revRes] = await Promise.all([
        fetch('/api/bootstrap'),
        fetch('/api/orders'),
        fetch('/api/reviews'),
      ]);
      if (bootRes.ok) {
        const boot = await bootRes.json();
        setCategories(boot.categories);
        setProducts(boot.products);
        setCoupons(boot.coupons);
        setZones(boot.deliveryZones);
      }
      if (ordRes.ok) {
        setOrders(await ordRes.json());
      }
      if (revRes.ok) {
        setReviews(await revRes.json());
      }
    } catch {
      // Retain cached / bundled seed data seamlessly offline
    } finally {
      setLoadingCatalog(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  // Browser back/forward sync
  useEffect(() => {
    const onPopState = () => {
      if (window.location.pathname.startsWith('/admin')) {
        setActiveView('admin');
      } else if (window.location.pathname === '/checkout') {
        setActiveView('checkout');
      } else {
        setActiveView('home');
      }
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, [setActiveView]);

  // Live SSE updates
  useEffect(() => {
    let es: EventSource | null = null;
    try {
      es = new EventSource('/api/events');
      es.addEventListener('order_created', (e) => {
        const created = JSON.parse((e as MessageEvent).data) as Order;
        setOrders((prev) =>
          prev.some((o) => o.id === created.id) ? prev : [created, ...prev]
        );
      });
      es.addEventListener('order_updated', (e) => {
        const updated = JSON.parse((e as MessageEvent).data) as Order;
        setOrders((prev) => prev.map((o) => (o.id === updated.id ? updated : o)));
      });
      es.addEventListener('catalog_updated', () => {
        loadAll();
      });
      es.addEventListener('coupons_updated', (e) => {
        setCoupons(JSON.parse((e as MessageEvent).data) as Coupon[]);
      });
      es.addEventListener('zones_updated', (e) => {
        setZones(JSON.parse((e as MessageEvent).data) as DeliveryZone[]);
      });
    } catch {
      // SSE unsupported or offline
    }
    return () => es?.close();
  }, [loadAll]);

  const bestsellers = useMemo(
    () => products.filter((p) => p.featured || p.tags.includes('Bestseller')).slice(0, 6),
    [products]
  );

  const filteredMenu = useMemo(() => {
    let list = products;
    if (selectedCategory !== 'all') {
      list = list.filter((p) => p.categorySlug === selectedCategory);
    }
    if (selectedTag !== 'all') {
      list = list.filter((p) => p.tags.includes(selectedTag));
    }
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      list = list.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.description.toLowerCase().includes(q) ||
          p.tags.some((t) => t.toLowerCase().includes(q))
      );
    }
    if (sortBy === 'price-asc') {
      list = [...list].sort((a, b) => a.price - b.price);
    } else if (sortBy === 'price-desc') {
      list = [...list].sort((a, b) => b.price - a.price);
    } else {
      list = [...list].sort((a, b) => b.rating - a.rating);
    }
    return list;
  }, [products, selectedCategory, selectedTag, searchQuery, sortBy]);

  const handleBrowseCategory = (slug: CategorySlug) => {
    setSelectedCategory(slug);
    setSelectedTag('all');
    setActiveView('menu');
  };

  const handleSearchSubmit = () => {
    setSelectedCategory('all');
    setSelectedTag('all');
    setActiveView('menu');
  };

  const cartCount = cart.reduce((s, i) => s + i.quantity, 0);
  const cartSubtotal = cart.reduce((s, i) => s + i.unitPrice * i.quantity, 0);

  if (activeView === 'admin') {
    return (
      <AdminPartnerApp
        onBackToStore={() => {
          loadAll();
          setActiveView('home');
        }}
      />
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#FFFBF5] text-[#291B12]">
      <OfflineIndicator />
      <Header
        zones={zones}
        onBrowseCategory={handleBrowseCategory}
        onSearchSubmit={handleSearchSubmit}
        searchInputRef={searchInputRef}
      />

      {/* Horizontal scrollable category pill bar with colorful icons */}
      {(activeView === 'home' || activeView === 'menu') && (
        <div className="border-b border-[#291B12]/8 bg-white/80 backdrop-blur-sm">
          <div className="mx-auto max-w-7xl px-4 py-2.5 sm:px-6 lg:px-8">
            <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
              {categories.map((cat) => {
                const { icon: Icon, color, bg } = getCategoryMeta(cat.slug);
                const active = activeView === 'menu' && selectedCategory === cat.slug;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => handleBrowseCategory(cat.slug)}
                    className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-semibold transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                      active
                        ? 'border-[#D97706] bg-[#FEF3C7] text-[#291B12] shadow-sm'
                        : 'border-[#291B12]/10 bg-white text-[#291B12] hover:border-[#D97706]/50 hover:bg-[#FFFBF5]'
                    }`}
                  >
                    <span
                      className={`flex h-5 w-5 items-center justify-center rounded-full ${bg} ${color}`}
                    >
                      <Icon className="h-3 w-3" />
                    </span>
                    {cat.shortName}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      <main className="flex-1">
        <AnimatePresence mode="wait">
          {activeView === 'home' && (
            <motion.div
              key="view-home"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
            >
              <HeroCarousel onBrowseCategory={handleBrowseCategory} />

              {/* Bestsellers Grid */}
              <section className="mx-auto max-w-7xl px-4 pt-10 sm:px-6 lg:px-8">
                <div className="flex items-end justify-between gap-4 mb-6">
                  <div>
                    <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#291B12]">
                      Bestsellers in Rajamahendravaram
                    </h2>
                    <p className="mt-1 text-sm text-[#6B5344]">
                      Customer favorites crafted with pure cow ghee, fresh nuts, and real fruit.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedCategory('all');
                      setSelectedTag('all');
                      setActiveView('menu');
                    }}
                    className="text-sm font-semibold text-[#B45309] hover:underline whitespace-nowrap cursor-pointer"
                  >
                    View all →
                  </button>
                </div>

                {loadingCatalog ? (
                  <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
                    {Array.from({ length: 6 }).map((_, idx) => (
                      <div
                        key={idx}
                        className="rounded-2xl border border-[#291B12]/8 bg-white overflow-hidden animate-pulse"
                      >
                        <div className="aspect-[4/3] bg-[#F7EFE2]" />
                        <div className="p-4 space-y-2.5">
                          <div className="h-3 w-20 rounded bg-[#F7EFE2]" />
                          <div className="h-4 w-3/4 rounded bg-[#F7EFE2]" />
                          <div className="h-3 w-full rounded bg-[#F7EFE2]" />
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
                    {bestsellers.map((product) => (
                      <ProductCard
                        key={product.id}
                        product={product}
                        onCustomize={(p) => {
                          setEditingCartItem(null);
                          setCustomizing(p);
                        }}
                        onNotify={showToast}
                      />
                    ))}
                  </div>
                )}
              </section>

              {/* Mid-Page Colorful Bento Promo Cards */}
              <section className="mx-auto max-w-7xl px-4 pt-12 sm:px-6 lg:px-8">
                <div className="grid gap-4 md:grid-cols-3">
                  <button
                    type="button"
                    onClick={() => handleBrowseCategory('combos')}
                    className="group relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#14532D] via-[#16A34A] to-[#65A30D] p-6 text-left text-white shadow-sm hover:-translate-y-0.5 hover:shadow-lg transition-all cursor-pointer"
                  >
                    <p className="text-[11px] font-semibold text-[#ECFCCB]">
                      Value Party Packs
                    </p>
                    <h3 className="mt-1.5 font-display text-2xl font-semibold leading-snug">
                      Evening Snack + Juice Combos
                    </h3>
                    <p className="mt-2 text-xs text-white/85">
                      Save up to 15% on crispy mixtures paired with chilled fruit juices.
                    </p>
                    <span className="mt-4 inline-block text-xs font-bold underline">
                      Explore Combos →
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setSelectedCategory('all');
                      setSelectedTag('Sugar-Free');
                      setActiveView('menu');
                    }}
                    className="group relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#7F1D1D] via-[#991B1B] to-[#D97706] p-6 text-left text-white shadow-sm hover:-translate-y-0.5 hover:shadow-lg transition-all cursor-pointer"
                  >
                    <p className="text-[11px] font-semibold text-[#FDE68A]">
                      Thoughtful Indulgence
                    </p>
                    <h3 className="mt-1.5 font-display text-2xl font-semibold leading-snug">
                      Sugar-Free & Dry Fruit Specials
                    </h3>
                    <p className="mt-2 text-xs text-white/85">
                      Pure nut & date confections tailored for wellness gifting.
                    </p>
                    <span className="mt-4 inline-block text-xs font-bold underline">
                      Shop Specials →
                    </span>
                  </button>

                  <a
                    href={buildWhatsAppUrl(STORE_INFO.whatsappNumber)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#831843] via-[#BE185D] to-[#E11D48] p-6 text-left text-white shadow-sm hover:-translate-y-0.5 hover:shadow-lg transition-all"
                  >
                    <p className="text-[11px] font-semibold text-[#FCE7F3]">
                      Gifting Made Easy
                    </p>
                    <h3 className="mt-1.5 font-display text-2xl font-semibold leading-snug">
                      Send Mithai to Family
                    </h3>
                    <p className="mt-2 text-xs text-white/85">
                      Ribbon-wrapped wedding return gifts & custom boxes via WhatsApp.
                    </p>
                    <span className="mt-4 inline-flex items-center gap-1.5 text-xs font-bold underline">
                      <MessageCircle className="h-3.5 w-3.5" />
                      Order on WhatsApp →
                    </span>
                  </a>
                </div>
              </section>

              <CustomerReviewsAndAbout
                reviews={reviews}
                onReviewAdded={(rev) => setReviews((prev) => [rev, ...prev])}
                onBrowseCategory={handleBrowseCategory}
                onNotify={showToast}
              />
            </motion.div>
          )}

          {activeView === 'menu' && (
            <motion.section
              key="view-menu"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 pb-24 md:pb-12"
            >
              <div className="flex flex-col gap-4 border-b border-[#291B12]/10 pb-6 md:flex-row md:items-end md:justify-between">
                <div>
                  <h1 className="font-display text-3xl font-semibold text-[#291B12]">
                    {selectedCategory === 'all'
                      ? 'Complete Menu'
                      : categories.find((c) => c.slug === selectedCategory)?.name || 'Menu'}
                  </h1>
                  <p className="mt-1 text-sm text-[#6B5344]">
                    {filteredMenu.length} items available · 100% pure vegetarian
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  <div className="relative flex-1 sm:flex-none sm:w-64">
                    <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#6B5344]" />
                    <input
                      ref={searchInputRef}
                      type="search"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Filter menu..."
                      className="w-full rounded-lg border border-[#291B12]/15 bg-white py-2 pr-3 pl-9 text-sm focus:border-[#D97706] focus:outline-none"
                    />
                  </div>
                  <div className="inline-flex items-center gap-1.5 rounded-lg border border-[#291B12]/15 bg-white px-3 py-2 text-xs font-medium">
                    <SlidersHorizontal className="h-3.5 w-3.5 text-[#6B5344]" />
                    <select
                      value={sortBy}
                      onChange={(e) =>
                        setSortBy(e.target.value as 'popular' | 'price-asc' | 'price-desc')
                      }
                      aria-label="Sort products"
                      className="bg-transparent text-xs font-semibold text-[#291B12] focus:outline-none cursor-pointer"
                    >
                      <option value="popular">Top Rated</option>
                      <option value="price-asc">Price: Low to High</option>
                      <option value="price-desc">Price: High to Low</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* All Categories + Tag filters */}
              <div className="mt-4 flex items-center gap-2 overflow-x-auto no-scrollbar pb-2">
                <button
                  type="button"
                  onClick={() => {
                    setSelectedCategory('all');
                    setSelectedTag('all');
                  }}
                  className={`rounded-md px-3 py-1.5 text-xs font-semibold cursor-pointer whitespace-nowrap ${
                    selectedCategory === 'all' && selectedTag === 'all'
                      ? 'bg-[#291B12] text-white'
                      : 'bg-[#F7EFE2] text-[#6B5344] hover:text-[#291B12]'
                  }`}
                >
                  All Items
                </button>
                {FILTER_TAGS.map((tag) => (
                  <button
                    key={tag}
                    type="button"
                    onClick={() =>
                      setSelectedTag((prev) => (prev === tag ? 'all' : tag))
                    }
                    className={`rounded-md px-3 py-1.5 text-xs font-semibold cursor-pointer whitespace-nowrap ${
                      selectedTag === tag
                        ? 'bg-[#BE185D] text-white'
                        : 'bg-[#F7EFE2] text-[#6B5344] hover:text-[#291B12]'
                    }`}
                  >
                    {tag}
                  </button>
                ))}
              </div>

              {filteredMenu.length === 0 ? (
                <div className="py-16 text-center">
                  <p className="font-display text-xl font-semibold text-[#291B12]">
                    No items match your filters
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedCategory('all');
                      setSelectedTag('all');
                      setSearchQuery('');
                    }}
                    className="mt-4 rounded-lg bg-[#D97706] px-4 py-2 text-xs font-semibold text-white cursor-pointer"
                  >
                    Reset Filters
                  </button>
                </div>
              ) : (
                <div className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
                  {filteredMenu.map((product) => (
                    <ProductCard
                      key={product.id}
                      product={product}
                      onCustomize={(p) => {
                        setEditingCartItem(null);
                        setCustomizing(p);
                      }}
                      onNotify={showToast}
                    />
                  ))}
                </div>
              )}
            </motion.section>
          )}

          {activeView === 'checkout' && (
            <motion.div
              key="view-checkout"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
            >
              <CheckoutView
                coupons={coupons}
                zones={zones}
                onOrderPlaced={(order) => {
                  setOrders((prev) =>
                    prev.some((o) => o.id === order.id) ? prev : [order, ...prev]
                  );
                  showToast(`Order ${order.orderNumber} confirmed — preparing fresh!`);
                }}
              />
            </motion.div>
          )}

          {activeView === 'orders' && (
            <motion.div
              key="view-orders"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
            >
              <OrdersView
                orders={orders}
                products={products}
                onOrderRated={(orderId, rating) =>
                  setOrders((prev) =>
                    prev.map((o) => (o.id === orderId ? { ...o, customerRating: rating } : o))
                  )
                }
                onNotify={showToast}
              />
            </motion.div>
          )}

          {activeView === 'profile' && (
            <motion.div
              key="view-profile"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
            >
              <ProfileView
                zones={zones}
                coupons={coupons}
                products={products}
                onNotify={showToast}
              />
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      <Footer />

      {/* Mobile sticky cart bar */}
      {cartCount > 0 && activeView !== 'checkout' && (
        <div className="fixed right-3 bottom-17 left-3 z-30 md:hidden">
          <button
            type="button"
            onClick={() => setCartOpen(true)}
            className="flex w-full items-center justify-between rounded-xl bg-[#291B12] px-4 py-3 text-sm font-semibold text-[#FFFBF5] shadow-xl active:scale-[0.98] transition-transform"
          >
            <span className="tabular-nums">
              {cartCount} {cartCount === 1 ? 'item' : 'items'} · {formatINR(cartSubtotal)}
            </span>
            <span className="text-[#FCD34D]">View Cart →</span>
          </button>
        </div>
      )}

      <WhatsAppFab whatsappNumber={STORE_INFO.whatsappNumber} />

      <BottomNav
        onFocusSearch={() => {
          searchInputRef.current?.focus();
        }}
      />

      <CustomizationModal
        product={customizing}
        editingItem={editingCartItem}
        onClose={() => {
          setCustomizing(null);
          setEditingCartItem(null);
        }}
        onAdded={showToast}
      />

      <CartDrawer
        coupons={coupons}
        zones={zones}
        products={products}
        onEditItem={(prod, item) => {
          setCustomizing(prod);
          setEditingCartItem(item);
        }}
      />

      {/* Toast notification */}
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 20 }}
            className="fixed bottom-20 left-1/2 z-[80] -translate-x-1/2 rounded-lg bg-[#15803D] px-4 py-2.5 text-xs font-semibold text-white shadow-lg whitespace-nowrap"
          >
            {toast}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
