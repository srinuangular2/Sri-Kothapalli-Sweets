import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { MessageCircle, Search, SlidersHorizontal } from 'lucide-react';
import type {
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
import { OrdersView } from './components/OrdersView.tsx';
import { ProfileView } from './components/ProfileView.tsx';
import { AdminDashboard } from './components/AdminDashboard.tsx';
import { Footer } from './components/Footer.tsx';
import { WhatsAppFab } from './components/WhatsAppFab.tsx';
import { OfflineIndicator } from './components/PWAControls.tsx';

const FILTER_TAGS: ProductTag[] = [
  'Bestseller',
  'Fresh Juice',
  'Gift Box',
  'Sugar-Free',
  'Fresh Today',
];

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

  const [customizing, setCustomizing] = useState<Product | null>(null);
  const [selectedTag, setSelectedTag] = useState<ProductTag | 'all'>('all');
  const [sortBy, setSortBy] = useState<'popular' | 'price-asc' | 'price-desc'>('popular');
  const [toast, setToast] = useState<string | null>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(null), 3200);
  }, []);

  const loadAll = useCallback(async () => {
    try {
      const [bootRes, ordRes] = await Promise.all([
        fetch('/api/bootstrap'),
        fetch('/api/orders'),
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
    } catch {
      // Retain cached / bundled seed data seamlessly offline
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  // Browser back/forward sync for /admin vs /
  useEffect(() => {
    const onPopState = () => {
      if (window.location.pathname.startsWith('/admin')) {
        setActiveView('admin');
      } else {
        setActiveView('home');
      }
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, [setActiveView]);

  // Live SSE updates for orders & catalog changes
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

  const freshToday = useMemo(
    () =>
      products
        .filter((p) => p.freshToday && !bestsellers.some((b) => b.id === p.id))
        .slice(0, 3)
        .concat(
          products
            .filter((p) => p.freshToday)
            .slice(0, 3)
        )
        .filter((v, idx, arr) => arr.findIndex((x) => x.id === v.id) === idx)
        .slice(0, 6),
    [products, bestsellers]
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
    setActiveView('menu');
  };

  const cartCount = cart.reduce((s, i) => s + i.quantity, 0);
  const cartSubtotal = cart.reduce((s, i) => s + i.unitPrice * i.quantity, 0);

  return (
    <div className="min-h-screen flex flex-col bg-[#FFFBF5] text-[#291B12]">
      <OfflineIndicator />
      <Header />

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
              <HeroCarousel
                zones={zones}
                onBrowseCategory={handleBrowseCategory}
                onSearchSubmit={handleSearchSubmit}
              />

              {/* Horizontal scrollable category controls */}
              <section className="mx-auto max-w-7xl px-4 pt-8 sm:px-6 lg:px-8">
                <div className="flex items-center justify-between gap-4 mb-4">
                  <h2 className="font-display text-2xl font-semibold text-[#291B12]">
                    Explore Menu
                  </h2>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedCategory('all');
                      setActiveView('menu');
                    }}
                    className="text-sm font-semibold text-[#B45309] hover:underline whitespace-nowrap cursor-pointer"
                  >
                    View all →
                  </button>
                </div>

                <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-2">
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedCategory('all');
                      setActiveView('menu');
                    }}
                    className="rounded-lg border border-[#291B12]/15 bg-white px-4 py-2.5 text-xs font-semibold text-[#291B12] hover:border-[#D97706] hover:text-[#B45309] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    All Items
                  </button>
                  {categories.map((cat) => (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => handleBrowseCategory(cat.slug)}
                      className="rounded-lg border border-[#291B12]/15 bg-white px-4 py-2.5 text-xs font-semibold text-[#291B12] hover:border-[#D97706] hover:bg-[#D97706] hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      {cat.name}
                    </button>
                  ))}
                </div>
              </section>

              {/* Bestsellers */}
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
                </div>

                <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
                  {bestsellers.map((product) => (
                    <ProductCard
                      key={product.id}
                      product={product}
                      onCustomize={setCustomizing}
                    />
                  ))}
                </div>
              </section>

              {/* Freshly Prepared Today */}
              <section className="mx-auto max-w-7xl px-4 pt-14 sm:px-6 lg:px-8">
                <div className="flex items-end justify-between gap-4 mb-6">
                  <div>
                    <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#291B12]">
                      Freshly Prepared Today
                    </h2>
                    <p className="mt-1 text-sm text-[#6B5344]">
                      Morning batch sweets, warm bakery biscuits, and evening snacks.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedCategory('all');
                      setSelectedTag('Fresh Today');
                      setActiveView('menu');
                    }}
                    className="text-sm font-semibold text-[#B45309] hover:underline whitespace-nowrap cursor-pointer"
                  >
                    See all →
                  </button>
                </div>

                <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
                  {freshToday.map((product) => (
                    <ProductCard
                      key={product.id}
                      product={product}
                      onCustomize={setCustomizing}
                    />
                  ))}
                </div>
              </section>

              {/* Heritage & Bulk Wedding Orders Banner */}
              <section className="mx-auto max-w-7xl px-4 pt-14 sm:px-6 lg:px-8">
                <div className="flex flex-col gap-6 rounded-2xl border border-[#291B12]/10 bg-[#F7EFE2] p-6 sm:p-10 md:flex-row md:items-center md:justify-between">
                  <div className="max-w-xl">
                    <p className="text-xs font-semibold text-[#B45309]">
                      Weddings, Festivals & Corporate Gifting
                    </p>
                    <h2 className="mt-1 font-display text-2xl sm:text-3xl font-semibold text-[#291B12]">
                      Custom Sweet Boxes & Bulk Party Orders
                    </h2>
                    <p className="mt-2 text-sm leading-relaxed text-[#6B5344]">
                      Planning a wedding return gift, housewarming, or birthday celebration? Use code{' '}
                      <strong className="text-[#291B12]">KOTHAPALLI10</strong> for 10% off your first online order, or message our Danavaipeta kitchen directly on WhatsApp.
                    </p>
                  </div>
                  <a
                    href={buildWhatsAppUrl(STORE_INFO.whatsappNumber)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#15803D] px-5 py-3 text-sm font-semibold text-white hover:bg-[#166534] transition-colors whitespace-nowrap shrink-0"
                  >
                    <MessageCircle className="h-4 w-4" />
                    Chat on WhatsApp
                  </a>
                </div>
              </section>
            </motion.div>
          )}

          {activeView === 'menu' && (
            <motion.section
              key="view-menu"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8"
            >
              <div className="flex flex-col gap-4 border-b border-[#291B12]/10 pb-6 md:flex-row md:items-end md:justify-between">
                <div>
                  <h1 className="font-display text-3xl font-semibold text-[#291B12]">
                    {selectedCategory === 'all'
                      ? 'Complete Menu'
                      : categories.find((c) => c.slug === selectedCategory)?.name ||
                        'Menu'}
                  </h1>
                  <p className="mt-1 text-sm text-[#6B5344]">
                    {filteredMenu.length} items available · 100% pure vegetarian
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  <div className="relative flex-1 sm:flex-none sm:w-64">
                    <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#6B5344]" />
                    <input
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

              {/* Category selector rail */}
              <div className="mt-5 flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
                <button
                  type="button"
                  onClick={() => setSelectedCategory('all')}
                  className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    selectedCategory === 'all'
                      ? 'bg-[#291B12] text-[#FFFBF5]'
                      : 'border border-[#291B12]/15 bg-white text-[#6B5344] hover:text-[#291B12]'
                  }`}
                >
                  All Categories
                </button>
                {categories.map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setSelectedCategory(cat.slug)}
                    className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      selectedCategory === cat.slug
                        ? 'bg-[#291B12] text-[#FFFBF5]'
                        : 'border border-[#291B12]/15 bg-white text-[#6B5344] hover:text-[#291B12]'
                    }`}
                  >
                    {cat.shortName}
                  </button>
                ))}
              </div>

              {/* Tag filters */}
              <div className="mt-3 flex items-center gap-2 overflow-x-auto no-scrollbar pb-2">
                <button
                  type="button"
                  onClick={() => setSelectedTag('all')}
                  className={`rounded-md px-3 py-1 text-xs font-medium cursor-pointer whitespace-nowrap ${
                    selectedTag === 'all'
                      ? 'bg-[#D97706] text-white'
                      : 'bg-[#F7EFE2] text-[#6B5344] hover:text-[#291B12]'
                  }`}
                >
                  All Tags
                </button>
                {FILTER_TAGS.map((tag) => (
                  <button
                    key={tag}
                    type="button"
                    onClick={() =>
                      setSelectedTag((prev) => (prev === tag ? 'all' : tag))
                    }
                    className={`rounded-md px-3 py-1 text-xs font-medium cursor-pointer whitespace-nowrap ${
                      selectedTag === tag
                        ? 'bg-[#D97706] text-white'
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
                      onCustomize={setCustomizing}
                    />
                  ))}
                </div>
              )}
            </motion.section>
          )}

          {activeView === 'orders' && (
            <motion.div
              key="view-orders"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
            >
              <OrdersView orders={orders} products={products} />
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
              <ProfileView zones={zones} />
            </motion.div>
          )}

          {activeView === 'admin' && (
            <motion.div
              key="view-admin"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
            >
              <AdminDashboard
                categories={categories}
                products={products}
                orders={orders}
                coupons={coupons}
                zones={zones}
                onRefresh={loadAll}
              />
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      <Footer />

      {/* Mobile sticky cart summary bar when cart has items */}
      {cartCount > 0 && activeView !== 'admin' && (
        <div className="fixed right-3 bottom-17 left-3 z-30 md:hidden">
          <button
            type="button"
            onClick={() => setCartOpen(true)}
            className="flex w-full items-center justify-between rounded-xl bg-[#291B12] px-4 py-3 text-sm font-semibold text-[#FFFBF5] shadow-xl active:scale-[0.98] transition-transform"
          >
            <span className="tabular-nums">
              {cartCount} {cartCount === 1 ? 'item' : 'items'} · {formatINR(cartSubtotal)}
            </span>
            <span className="text-[#FBBF24]">View Cart →</span>
          </button>
        </div>
      )}

      {activeView !== 'admin' && (
        <WhatsAppFab whatsappNumber={STORE_INFO.whatsappNumber} />
      )}

      <BottomNav />

      <CustomizationModal
        product={customizing}
        onClose={() => setCustomizing(null)}
      />

      <CartDrawer
        coupons={coupons}
        zones={zones}
        onOrderPlaced={(order) => {
          setOrders((prev) =>
            prev.some((o) => o.id === order.id) ? prev : [order, ...prev]
          );
          showToast(`Order ${order.orderNumber} placed — preparing fresh!`);
        }}
      />

      {/* Toast notification */}
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 20 }}
            className="fixed bottom-20 left-1/2 z-[60] -translate-x-1/2 rounded-lg bg-[#15803D] px-4 py-2.5 text-xs font-semibold text-white shadow-lg whitespace-nowrap"
          >
            {toast}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
