import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type {
  CakeOptions,
  CartItem,
  CategorySlug,
  Coupon,
  JuiceOptions,
  Order,
  Product,
  ProductVariant,
  UserProfile,
} from '../types.ts';

export type AppView = 'home' | 'menu' | 'orders' | 'profile' | 'admin';

interface StoreState {
  activeView: AppView;
  selectedCategory: CategorySlug | 'all';
  searchQuery: string;
  selectedPincode: string;
  selectedArea: string;
  cart: CartItem[];
  cartOpen: boolean;
  appliedCoupon: { code: string; discountAmount: number; coupon: Coupon } | null;
  user: UserProfile | null;
  trackedOrderId: string | null;

  setActiveView: (view: AppView) => void;
  setSelectedCategory: (slug: CategorySlug | 'all') => void;
  setSearchQuery: (q: string) => void;
  setLocation: (pincode: string, area: string) => void;
  setCartOpen: (open: boolean) => void;
  setUser: (user: UserProfile | null) => void;
  setTrackedOrderId: (id: string | null) => void;
  setAppliedCoupon: (
    val: { code: string; discountAmount: number; coupon: Coupon } | null
  ) => void;

  addToCart: (
    product: Product,
    variant: ProductVariant,
    quantity?: number,
    juiceOptions?: JuiceOptions,
    cakeOptions?: CakeOptions
  ) => void;
  updateQuantity: (cartKey: string, delta: number) => void;
  removeFromCart: (cartKey: string) => void;
  clearCart: () => void;
  reorderItems: (order: Order, catalog: Product[]) => void;
}

function buildCartKey(
  productId: string,
  variantId: string,
  juice?: JuiceOptions,
  cake?: CakeOptions
) {
  const parts = [productId, variantId];
  if (juice) parts.push(juice.ice, juice.sugar);
  if (cake) parts.push(cake.eggless ? 'eggless' : 'egg', cake.message.trim());
  return parts.join('|');
}

export const useStore = create<StoreState>()(
  persist(
    (set, get) => ({
      activeView:
        typeof window !== 'undefined' && window.location.pathname.startsWith('/admin')
          ? 'admin'
          : 'home',
      selectedCategory: 'all',
      searchQuery: '',
      selectedPincode: '533103',
      selectedArea: 'Danavaipeta / Prakasam Nagar',
      cart: [],
      cartOpen: false,
      appliedCoupon: null,
      user: null,
      trackedOrderId: null,

      setActiveView: (view) => {
        if (typeof window !== 'undefined') {
          const targetPath = view === 'admin' ? '/admin' : '/';
          if (window.location.pathname !== targetPath) {
            window.history.pushState({}, '', targetPath);
          }
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }
        set({ activeView: view });
      },
      setSelectedCategory: (slug) => set({ selectedCategory: slug }),
      setSearchQuery: (q) => set({ searchQuery: q }),
      setLocation: (pincode, area) => set({ selectedPincode: pincode, selectedArea: area }),
      setCartOpen: (open) => set({ cartOpen: open }),
      setUser: (user) => set({ user }),
      setTrackedOrderId: (id) => set({ trackedOrderId: id }),
      setAppliedCoupon: (val) => set({ appliedCoupon: val }),

      addToCart: (product, variant, quantity = 1, juiceOptions, cakeOptions) => {
        const key = buildCartKey(product.id, variant.id, juiceOptions, cakeOptions);
        const current = get().cart;
        const existing = current.find((i) => i.cartKey === key);
        if (existing) {
          set({
            cart: current.map((i) =>
              i.cartKey === key
                ? { ...i, quantity: Math.min(50, i.quantity + quantity) }
                : i
            ),
          });
        } else {
          set({
            cart: [
              ...current,
              {
                cartKey: key,
                productId: product.id,
                name: product.name,
                categorySlug: product.categorySlug,
                image: product.image,
                variantId: variant.id,
                variantLabel: variant.label,
                unitPrice: variant.price,
                quantity,
                juiceOptions,
                cakeOptions,
              },
            ],
          });
        }
      },

      updateQuantity: (cartKey, delta) => {
        const current = get().cart;
        const next = current
          .map((i) =>
            i.cartKey === cartKey ? { ...i, quantity: i.quantity + delta } : i
          )
          .filter((i) => i.quantity > 0);
        set({ cart: next, appliedCoupon: next.length === 0 ? null : get().appliedCoupon });
      },

      removeFromCart: (cartKey) => {
        const next = get().cart.filter((i) => i.cartKey !== cartKey);
        set({ cart: next, appliedCoupon: next.length === 0 ? null : get().appliedCoupon });
      },

      clearCart: () => set({ cart: [], appliedCoupon: null }),

      reorderItems: (order, catalog) => {
        const items: CartItem[] = order.items.map((oi) => {
          const prod = catalog.find((p) => p.id === oi.productId);
          const matchedVariant = prod?.variants.find((v) => v.label === oi.variantLabel);
          const variantId = matchedVariant?.id || 'reorder-var';
          return {
            cartKey: `${oi.productId}|${variantId}`,
            productId: oi.productId,
            name: oi.name,
            categorySlug: oi.categorySlug,
            image: prod?.image || oi.image,
            variantId,
            variantLabel: oi.variantLabel,
            unitPrice: matchedVariant?.price || oi.unitPrice,
            quantity: oi.quantity,
          };
        });
        set({ cart: items, cartOpen: true, appliedCoupon: null });
      },
    }),
    {
      name: 'sri-kothapalli-store-v1',
      partialize: (state) => ({
        cart: state.cart,
        selectedPincode: state.selectedPincode,
        selectedArea: state.selectedArea,
        user: state.user,
        trackedOrderId: state.trackedOrderId,
      }),
    }
  )
);
