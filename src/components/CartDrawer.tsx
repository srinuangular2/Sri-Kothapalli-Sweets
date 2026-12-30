import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  CheckCircle2,
  Edit3,
  Gift,
  MessageCircle,
  Minus,
  Plus,
  ShoppingBag,
  Sparkles,
  Tag,
  Trash2,
  X,
} from 'lucide-react';
import type { CartItem, Coupon, DeliveryZone, Product } from '../types.ts';
import { STORE_INFO } from '../data/seed.ts';
import { useStore } from '../store/useStore.ts';
import { buildCustomizationSummary, formatINR } from '../lib/format.ts';
import { FoodImage } from './VegMark.tsx';

interface CartDrawerProps {
  coupons: Coupon[];
  zones: DeliveryZone[];
  products: Product[];
  onEditItem: (product: Product, item: CartItem) => void;
}

export const CartDrawer: React.FC<CartDrawerProps> = ({
  coupons,
  zones,
  products,
  onEditItem,
}) => {
  const {
    cart,
    cartOpen,
    setCartOpen,
    updateQuantity,
    updateCartItemMeta,
    removeFromCart,
    appliedCoupon,
    setAppliedCoupon,
    selectedPincode,
    selectedArea,
    loyaltyPoints,
    setActiveView,
  } = useStore();

  const [couponInput, setCouponInput] = useState('');
  const [couponMsg, setCouponMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(
    null
  );
  const [editingNoteKey, setEditingNoteKey] = useState<string | null>(null);

  const subtotal = useMemo(
    () => cart.reduce((sum, i) => sum + i.unitPrice * i.quantity, 0),
    [cart]
  );
  const giftWrapFee = useMemo(
    () => cart.reduce((sum, i) => sum + (i.giftWrap ? 25 * i.quantity : 0), 0),
    [cart]
  );

  const activeZone = useMemo(
    () => zones.find((z) => z.pincode === selectedPincode.trim() && z.active),
    [zones, selectedPincode]
  );

  const discountAmount = appliedCoupon
    ? Math.min(appliedCoupon.discountAmount, subtotal)
    : 0;
  const freeThreshold = STORE_INFO.freeDeliveryThreshold;
  const remainingForFree = Math.max(0, freeThreshold - subtotal);
  const progressPct = Math.min(100, Math.round((subtotal / freeThreshold) * 100));
  const deliveryFee =
    subtotal === 0
      ? 0
      : subtotal >= freeThreshold
      ? 0
      : activeZone?.deliveryFee ?? 30;
  const taxable = Math.max(0, subtotal + giftWrapFee - discountAmount);
  const taxAmount = Math.round(taxable * STORE_INFO.gstRate);
  const totalAmount = taxable + taxAmount + deliveryFee;
  const pointsToEarn = Math.max(10, Math.floor(totalAmount / 25));

  const applyCouponCode = async (rawCode: string) => {
    const code = rawCode.trim().toUpperCase();
    if (!code) return;
    setCouponMsg(null);
    try {
      const res = await fetch('/api/coupons/validate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code, subtotal }),
      });
      const data = await res.json();
      if (!res.ok) {
        setCouponMsg({ type: 'err', text: data.error || 'Could not apply coupon.' });
        return;
      }
      setAppliedCoupon({
        code: data.coupon.code,
        discountAmount: data.discountAmount,
        coupon: data.coupon,
      });
      setCouponInput(data.coupon.code);
      setCouponMsg({
        type: 'ok',
        text: `${data.coupon.code} applied — you saved ${formatINR(data.discountAmount)}.`,
      });
    } catch {
      setCouponMsg({ type: 'err', text: 'Unable to validate coupon right now.' });
    }
  };

  const whatsappSummaryUrl = useMemo(() => {
    const lines = cart.map(
      (i) =>
        `• ${i.quantity}x ${i.name} (${i.variantLabel})${i.giftWrap ? ' [Gift Wrap]' : ''} — ${formatINR(i.unitPrice * i.quantity)}`
    );
    const msg = `Namaste Sri Kothapalli Sweets! I'd like to inquire/order:\n${lines.join('\n')}\nEstimated Total: ${formatINR(totalAmount)}\nArea: ${selectedArea} (${selectedPincode})`;
    return `https://wa.me/${STORE_INFO.whatsappNumber.replace(/\D/g, '')}?text=${encodeURIComponent(msg)}`;
  }, [cart, totalAmount, selectedArea, selectedPincode]);

  const handleGoCheckout = () => {
    setCartOpen(false);
    setActiveView('checkout');
  };

  return (
    <AnimatePresence>
      {cartOpen && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setCartOpen(false)}
            className="absolute inset-0 bg-[#1D120B]/55 backdrop-blur-[2px]"
          />

          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
            className="relative z-10 flex h-full w-full max-w-md flex-col bg-[#FFFBF5] shadow-2xl border-l border-[#291B12]/10"
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-[#291B12]/10 px-5 py-4 bg-white">
              <div>
                <h2 className="font-display text-xl font-semibold text-[#291B12]">
                  Your Basket
                </h2>
                <p className="text-xs text-[#6B5344]">
                  {cart.reduce((s, i) => s + i.quantity, 0)} items · {selectedArea}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setCartOpen(false)}
                aria-label="Close cart"
                className="flex h-9 w-9 items-center justify-center rounded-full text-[#291B12] hover:bg-[#F7EFE2] cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {cart.length === 0 ? (
              <div className="flex flex-1 flex-col items-center justify-center p-8 text-center">
                <div className="flex h-16 w-16 items-center justify-center rounded-full bg-[#FEF3C7] text-[#D97706]">
                  <ShoppingBag className="h-7 w-7" />
                </div>
                <h3 className="mt-4 font-display text-xl font-semibold text-[#291B12]">
                  Your basket is empty
                </h3>
                <p className="mt-1.5 text-sm text-[#6B5344] max-w-xs">
                  Add Bellam Ghee Halwa, freshly baked Kaju Biscuits, or a chilled Badam Milk to get started.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setCartOpen(false);
                    setActiveView('menu');
                  }}
                  className="mt-6 rounded-lg bg-[#D97706] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#B45309] cursor-pointer"
                >
                  Browse Full Menu
                </button>
              </div>
            ) : (
              <>
                {/* Free delivery progress */}
                <div className="border-b border-[#291B12]/10 bg-[#F0FDF4] px-5 py-3">
                  <div className="flex items-center justify-between text-xs font-medium text-[#291B12]">
                    {remainingForFree === 0 ? (
                      <span className="inline-flex items-center gap-1.5 text-[#15803D] font-semibold">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Free Delivery unlocked in Rajahmundry!
                      </span>
                    ) : (
                      <span>
                        Add <strong className="tabular-nums">{formatINR(remainingForFree)}</strong> more for Free Delivery
                      </span>
                    )}
                    <span className="tabular-nums text-[#15803D] font-semibold">{progressPct}%</span>
                  </div>
                  <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[#15803D]/15">
                    <div
                      className="h-full rounded-full bg-[#16A34A] transition-all duration-300"
                      style={{ width: `${progressPct}%` }}
                    />
                  </div>
                </div>

                <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
                  {/* Cart items */}
                  <ul className="divide-y divide-[#291B12]/10">
                    {cart.map((item) => {
                      const summary = buildCustomizationSummary(
                        item.juiceOptions,
                        item.cakeOptions
                      );
                      const matchedProd = products.find((p) => p.id === item.productId);
                      return (
                        <li key={item.cartKey} className="py-3.5 first:pt-0">
                          <div className="flex gap-3.5">
                            <div className="h-16 w-16 shrink-0 overflow-hidden rounded-xl bg-[#F7EFE2]">
                              <FoodImage
                                src={item.image}
                                alt={item.name}
                                className="h-full w-full object-cover"
                              />
                            </div>
                            <div className="flex-1 min-w-0">
                              <div className="flex items-start justify-between gap-2">
                                <h4 className="text-sm font-semibold text-[#291B12] truncate">
                                  {item.name}
                                </h4>
                                <button
                                  type="button"
                                  aria-label={`Remove ${item.name}`}
                                  onClick={() => removeFromCart(item.cartKey)}
                                  className="p-0.5 text-[#6B5344] hover:text-red-700 cursor-pointer"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              </div>
                              <p className="text-xs text-[#6B5344]">
                                {item.variantLabel}
                                {summary ? ` · ${summary}` : ''}
                                {item.cakeOptions?.preferredSlot
                                  ? ` · ${item.cakeOptions.preferredSlot}`
                                  : ''}
                              </p>
                              {item.giftWrap && (
                                <p className="mt-0.5 inline-flex items-center gap-1 text-[11px] font-medium text-[#BE185D]">
                                  <Gift className="h-3 w-3" />
                                  Festive Gift Wrap (+₹25 each)
                                </p>
                              )}

                              <div className="mt-2 flex items-center justify-between">
                                <div className="flex items-center gap-2">
                                  <div className="inline-flex items-center rounded-md border border-[#291B12]/15 bg-white">
                                    <button
                                      type="button"
                                      onClick={() => updateQuantity(item.cartKey, -1)}
                                      className="flex h-7 w-7 items-center justify-center text-[#291B12] hover:bg-[#F7EFE2] cursor-pointer"
                                    >
                                      <Minus className="h-3 w-3" />
                                    </button>
                                    <span className="min-w-[22px] text-center text-xs font-bold tabular-nums">
                                      {item.quantity}
                                    </span>
                                    <button
                                      type="button"
                                      onClick={() => updateQuantity(item.cartKey, 1)}
                                      className="flex h-7 w-7 items-center justify-center text-[#291B12] hover:bg-[#F7EFE2] cursor-pointer"
                                    >
                                      <Plus className="h-3 w-3" />
                                    </button>
                                  </div>

                                  {matchedProd && (
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setCartOpen(false);
                                        onEditItem(matchedProd, item);
                                      }}
                                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#B45309] hover:underline cursor-pointer"
                                    >
                                      <Edit3 className="h-3 w-3" />
                                      Edit
                                    </button>
                                  )}
                                </div>

                                <span className="text-sm font-bold text-[#291B12] tabular-nums">
                                  {formatINR(
                                    (item.unitPrice + (item.giftWrap ? 25 : 0)) *
                                      item.quantity
                                  )}
                                </span>
                              </div>
                            </div>
                          </div>

                          {/* Item-level kitchen / gift note toggle */}
                          <div className="mt-2 pl-[78px]">
                            {editingNoteKey === item.cartKey ? (
                              <div className="flex gap-1.5">
                                <input
                                  type="text"
                                  maxLength={100}
                                  value={item.kitchenNote || ''}
                                  onChange={(e) =>
                                    updateCartItemMeta(item.cartKey, {
                                      kitchenNote: e.target.value,
                                    })
                                  }
                                  placeholder="Note for kitchen or gift card..."
                                  className="flex-1 rounded-md border border-[#291B12]/15 bg-white px-2.5 py-1 text-[11px] focus:border-[#D97706] focus:outline-none"
                                />
                                <button
                                  type="button"
                                  onClick={() => setEditingNoteKey(null)}
                                  className="rounded-md bg-[#291B12] px-2.5 py-1 text-[11px] font-semibold text-white cursor-pointer"
                                >
                                  Done
                                </button>
                              </div>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setEditingNoteKey(item.cartKey)}
                                className="text-[11px] text-[#6B5344] hover:text-[#291B12] underline cursor-pointer"
                              >
                                {item.kitchenNote
                                  ? `Note: "${item.kitchenNote}"`
                                  : '+ Add kitchen / gift note'}
                              </button>
                            )}
                          </div>
                        </li>
                      );
                    })}
                  </ul>

                  {/* Coupon section */}
                  <div className="rounded-xl border border-[#291B12]/10 bg-white p-4">
                    <div className="flex items-center justify-between text-xs font-semibold text-[#291B12] mb-2">
                      <span className="inline-flex items-center gap-1.5">
                        <Tag className="h-3.5 w-3.5 text-[#D97706]" />
                        Offers & Promo Code
                      </span>
                      <span className="inline-flex items-center gap-1 text-[11px] text-[#7F1D1D]">
                        <Sparkles className="h-3 w-3 text-[#F59E0B]" />
                        {loyaltyPoints} pts available
                      </span>
                    </div>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={couponInput}
                        onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                        placeholder="e.g., KOTHAPALLI10"
                        className="flex-1 rounded-lg border border-[#291B12]/15 bg-[#FFFBF5] px-3 py-2 text-xs font-semibold uppercase tracking-wide text-[#291B12] focus:border-[#D97706] focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => applyCouponCode(couponInput)}
                        className="rounded-lg bg-[#291B12] px-4 py-2 text-xs font-semibold text-[#FFFBF5] hover:bg-[#3B281B] cursor-pointer"
                      >
                        Apply
                      </button>
                    </div>
                    {couponMsg && (
                      <p
                        className={`mt-2 text-xs font-medium ${
                          couponMsg.type === 'ok' ? 'text-[#15803D]' : 'text-red-700'
                        }`}
                      >
                        {couponMsg.text}
                      </p>
                    )}
                    {appliedCoupon && (
                      <div className="mt-2 flex items-center justify-between text-xs text-[#15803D]">
                        <span className="font-semibold">
                          Applied: {appliedCoupon.code} (-{formatINR(discountAmount)})
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            setAppliedCoupon(null);
                            setCouponMsg(null);
                          }}
                          className="underline text-[#6B5344] cursor-pointer"
                        >
                          Remove
                        </button>
                      </div>
                    )}
                    <div className="mt-3 flex flex-wrap gap-x-3 gap-y-1.5 text-[11px] text-[#6B5344]">
                      {coupons
                        .filter((c) => c.active)
                        .slice(0, 3)
                        .map((c) => (
                          <button
                            key={c.id}
                            type="button"
                            onClick={() => applyCouponCode(c.code)}
                            className="font-semibold text-[#B45309] hover:underline cursor-pointer"
                          >
                            {c.code}
                          </button>
                        ))}
                    </div>
                  </div>

                  {/* Bill details */}
                  <div className="space-y-2 border-t border-[#291B12]/10 pt-4 text-sm">
                    <div className="flex justify-between text-[#6B5344]">
                      <span>Item Subtotal</span>
                      <span className="tabular-nums text-[#291B12] font-medium">
                        {formatINR(subtotal)}
                      </span>
                    </div>
                    {giftWrapFee > 0 && (
                      <div className="flex justify-between text-[#6B5344]">
                        <span>Festive Gift Wrap</span>
                        <span className="tabular-nums text-[#291B12] font-medium">
                          {formatINR(giftWrapFee)}
                        </span>
                      </div>
                    )}
                    {discountAmount > 0 && (
                      <div className="flex justify-between text-[#15803D]">
                        <span>Coupon Discount ({appliedCoupon?.code})</span>
                        <span className="tabular-nums font-medium">
                          -{formatINR(discountAmount)}
                        </span>
                      </div>
                    )}
                    <div className="flex justify-between text-[#6B5344]">
                      <span>Delivery Fee ({selectedPincode})</span>
                      <span className="tabular-nums text-[#291B12] font-medium">
                        {deliveryFee === 0 ? 'FREE' : formatINR(deliveryFee)}
                      </span>
                    </div>
                    <div className="flex justify-between text-[#6B5344]">
                      <span>GST (5%)</span>
                      <span className="tabular-nums text-[#291B12] font-medium">
                        {formatINR(taxAmount)}
                      </span>
                    </div>
                    <div className="flex justify-between border-t border-[#291B12]/10 pt-2.5 text-base font-bold text-[#291B12]">
                      <span>Estimated Total</span>
                      <span className="tabular-nums">{formatINR(totalAmount)}</span>
                    </div>
                    <p className="text-[11px] text-[#15803D] font-medium">
                      Earn +{pointsToEarn} loyalty points on this order · Redeem points at checkout
                    </p>
                  </div>
                </div>

                {/* Footer CTAs */}
                <div className="border-t border-[#291B12]/10 bg-white p-5 pb-safe space-y-2.5">
                  <button
                    type="button"
                    onClick={handleGoCheckout}
                    className="w-full h-12 rounded-xl bg-[#D97706] text-sm font-semibold text-white hover:bg-[#B45309] active:scale-[0.98] transition-all cursor-pointer tabular-nums"
                  >
                    Proceed to Secure Checkout · {formatINR(totalAmount)}
                  </button>
                  <a
                    href={whatsappSummaryUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex w-full h-10 items-center justify-center gap-2 rounded-xl border border-[#15803D]/30 bg-[#F0FDF4] text-xs font-semibold text-[#15803D] hover:bg-[#DCFCE7] transition-colors"
                  >
                    <MessageCircle className="h-4 w-4" />
                    Order / Bulk Inquiry on WhatsApp
                  </a>
                </div>
              </>
            )}
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
};
