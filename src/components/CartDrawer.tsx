import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  CheckCircle2,
  Clock,
  CreditCard,
  MapPin,
  Minus,
  Plus,
  ShoppingBag,
  Tag,
  Trash2,
  X,
} from 'lucide-react';
import type {
  Address,
  Coupon,
  DeliverySlotType,
  DeliveryZone,
  Order,
  PaymentMethod,
  UpiApp,
} from '../types.ts';
import { STORE_INFO } from '../data/seed.ts';
import { useStore } from '../store/useStore.ts';
import { buildCustomizationSummary, formatINR } from '../lib/format.ts';
import { FoodImage } from './VegMark.tsx';

interface CartDrawerProps {
  coupons: Coupon[];
  zones: DeliveryZone[];
  onOrderPlaced: (order: Order) => void;
}

const SCHEDULE_SLOTS = [
  'Today, 12:30 PM – 1:30 PM',
  'Today, 4:00 PM – 5:00 PM',
  'Today, 6:30 PM – 7:30 PM',
  'Tomorrow, 10:00 AM – 11:00 AM',
  'Tomorrow, 5:00 PM – 6:00 PM',
];

export const CartDrawer: React.FC<CartDrawerProps> = ({
  coupons,
  zones,
  onOrderPlaced,
}) => {
  const {
    cart,
    cartOpen,
    setCartOpen,
    updateQuantity,
    removeFromCart,
    clearCart,
    appliedCoupon,
    setAppliedCoupon,
    selectedPincode,
    selectedArea,
    setLocation,
    user,
    setActiveView,
    setTrackedOrderId,
  } = useStore();

  const [step, setStep] = useState<'cart' | 'checkout'>('cart');
  const [couponInput, setCouponInput] = useState('');
  const [couponMsg, setCouponMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(
    null
  );
  const [recipientName, setRecipientName] = useState(user?.name || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [line1, setLine1] = useState(user?.addresses[0]?.line1 || '');
  const [landmark, setLandmark] = useState(user?.addresses[0]?.landmark || '');
  const [pincode, setPincode] = useState(selectedPincode || '533103');
  const [instructions, setInstructions] = useState('');
  const [deliverySlot, setDeliverySlot] = useState<DeliverySlotType>('Express');
  const [scheduledTime, setScheduledTime] = useState(SCHEDULE_SLOTS[1]);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('UPI');
  const [upiApp, setUpiApp] = useState<UpiApp>('PhonePe');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const subtotal = useMemo(
    () => cart.reduce((sum, i) => sum + i.unitPrice * i.quantity, 0),
    [cart]
  );

  const activeZone = useMemo(
    () => zones.find((z) => z.pincode === pincode.trim() && z.active),
    [zones, pincode]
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
  const taxable = Math.max(0, subtotal - discountAmount);
  const taxAmount = Math.round(taxable * STORE_INFO.gstRate);
  const totalAmount = taxable + taxAmount + deliveryFee;

  const handleClose = () => {
    setCartOpen(false);
    setErrorMsg('');
    window.setTimeout(() => setStep('cart'), 200);
  };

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

  const fillAddress = (addr: Address) => {
    setRecipientName(addr.recipientName);
    setPhone(addr.phone);
    setLine1(addr.line1);
    setLandmark(addr.landmark || '');
    setPincode(addr.pincode);
    setLocation(addr.pincode, addr.area);
  };

  const handleProceedCheckout = () => {
    setRecipientName((prev) => prev || user?.name || '');
    setPhone((prev) => prev || user?.phone || '');
    if (!line1 && user?.addresses[0]) {
      fillAddress(user.addresses[0]);
    } else {
      setPincode(selectedPincode);
    }
    setErrorMsg('');
    setStep('checkout');
  };

  const handlePlaceOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    if (!recipientName.trim() || phone.replace(/\D/g, '').length < 10) {
      setErrorMsg('Please enter your name and a valid 10-digit mobile number.');
      return;
    }
    if (!line1.trim()) {
      setErrorMsg('Please enter your house/flat number and street address.');
      return;
    }
    if (!activeZone) {
      setErrorMsg(
        `Pincode ${pincode} is outside our Rajamahendravaram delivery zones. Try 533103, 533101, 533102, 533104, 533105, 533106, or 533107.`
      );
      return;
    }
    if (subtotal < activeZone.minOrderValue) {
      setErrorMsg(
        `Minimum order for ${activeZone.areaName} (${activeZone.pincode}) is ${formatINR(
          activeZone.minOrderValue
        )}.`
      );
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: user?.id,
          customerName: recipientName.trim(),
          customerPhone: phone.trim(),
          items: cart.map((c) => ({
            productId: c.productId,
            name: c.name,
            variantLabel: c.variantLabel,
            unitPrice: c.unitPrice,
            quantity: c.quantity,
            lineTotal: c.unitPrice * c.quantity,
            image: c.image,
            categorySlug: c.categorySlug,
            customizationSummary: buildCustomizationSummary(
              c.juiceOptions,
              c.cakeOptions
            ),
          })),
          couponCode: appliedCoupon?.code,
          deliverySlot,
          scheduledTime: deliverySlot === 'Scheduled' ? scheduledTime : undefined,
          paymentMethod,
          upiApp: paymentMethod === 'UPI' ? upiApp : undefined,
          instructions: instructions.trim() || undefined,
          address: {
            id: `addr-${Date.now()}`,
            label: 'Home',
            recipientName: recipientName.trim(),
            phone: phone.trim(),
            line1: line1.trim(),
            landmark: landmark.trim() || undefined,
            area: activeZone.areaName,
            city: 'Rajamahendravaram',
            pincode: activeZone.pincode,
          },
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || 'Could not place order.');
        setSubmitting(false);
        return;
      }
      setLocation(activeZone.pincode, activeZone.areaName);
      clearCart();
      setTrackedOrderId(data.id);
      onOrderPlaced(data as Order);
      setCartOpen(false);
      setStep('cart');
      setActiveView('orders');
    } catch {
      setErrorMsg('Network error placing order. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AnimatePresence>
      {cartOpen && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={handleClose}
            className="absolute inset-0 bg-[#1D120B]/55 backdrop-blur-[2px]"
          />

          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
            className="relative z-10 flex h-full w-full max-w-md flex-col bg-[#FFFBF5] shadow-2xl border-l border-[#291B12]/10"
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-[#291B12]/10 px-5 py-4 bg-white">
              <div>
                <h2 className="font-display text-xl font-semibold text-[#291B12]">
                  {step === 'cart' ? 'Your Basket' : 'Checkout'}
                </h2>
                <p className="text-xs text-[#6B5344]">
                  {step === 'cart'
                    ? `${cart.reduce((s, i) => s + i.quantity, 0)} items · ${selectedArea}`
                    : `Delivering to ${pincode || selectedPincode}`}
                </p>
              </div>
              <button
                type="button"
                onClick={handleClose}
                aria-label="Close cart"
                className="flex h-9 w-9 items-center justify-center rounded-full text-[#291B12] hover:bg-[#F7EFE2] cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {cart.length === 0 ? (
              <div className="flex flex-1 flex-col items-center justify-center p-8 text-center">
                <div className="flex h-16 w-16 items-center justify-center rounded-full bg-[#F7EFE2] text-[#D97706]">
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
                    handleClose();
                    setActiveView('menu');
                  }}
                  className="mt-6 rounded-lg bg-[#D97706] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#B45309] cursor-pointer"
                >
                  Browse Full Menu
                </button>
              </div>
            ) : step === 'cart' ? (
              <>
                {/* Free delivery progress */}
                <div className="border-b border-[#291B12]/10 bg-[#F7EFE2]/60 px-5 py-3">
                  <div className="flex items-center justify-between text-xs font-medium text-[#291B12]">
                    {remainingForFree === 0 ? (
                      <span className="inline-flex items-center gap-1.5 text-[#15803D] font-semibold">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        You unlocked Free Delivery across Rajahmundry
                      </span>
                    ) : (
                      <span>
                        Add <strong className="tabular-nums">{formatINR(remainingForFree)}</strong> more for Free Delivery
                      </span>
                    )}
                    <span className="tabular-nums text-[#6B5344]">{progressPct}%</span>
                  </div>
                  <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[#291B12]/10">
                    <div
                      className="h-full rounded-full bg-[#15803D] transition-all duration-300"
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
                      return (
                        <li key={item.cartKey} className="flex gap-3.5 py-3.5 first:pt-0">
                          <div className="h-16 w-16 shrink-0 overflow-hidden rounded-lg bg-[#F7EFE2]">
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
                            </p>
                            <div className="mt-2 flex items-center justify-between">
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
                              <span className="text-sm font-bold text-[#291B12] tabular-nums">
                                {formatINR(item.unitPrice * item.quantity)}
                              </span>
                            </div>
                          </div>
                        </li>
                      );
                    })}
                  </ul>

                  {/* Coupon section */}
                  <div className="rounded-xl border border-[#291B12]/10 bg-white p-4">
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-[#291B12] mb-2">
                      <Tag className="h-3.5 w-3.5 text-[#D97706]" />
                      Apply Coupon Code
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
                      <span>To Pay</span>
                      <span className="tabular-nums">{formatINR(totalAmount)}</span>
                    </div>
                  </div>
                </div>

                <div className="border-t border-[#291B12]/10 bg-white p-5 pb-safe">
                  <button
                    type="button"
                    onClick={handleProceedCheckout}
                    className="w-full h-12 rounded-xl bg-[#D97706] text-sm font-semibold text-white hover:bg-[#B45309] active:scale-[0.98] transition-all cursor-pointer tabular-nums"
                  >
                    Proceed to Checkout · {formatINR(totalAmount)}
                  </button>
                </div>
              </>
            ) : (
              <form
                onSubmit={handlePlaceOrder}
                className="flex flex-1 flex-col overflow-hidden"
              >
                <div className="flex-1 overflow-y-auto px-5 py-4 space-y-5">
                  <button
                    type="button"
                    onClick={() => setStep('cart')}
                    className="text-xs font-semibold text-[#B45309] hover:underline cursor-pointer"
                  >
                    ← Back to basket
                  </button>

                  {/* Saved addresses */}
                  {user && user.addresses.length > 0 && (
                    <div>
                      <p className="text-xs font-semibold text-[#291B12] mb-2">
                        Saved Addresses
                      </p>
                      <div className="flex flex-col gap-2">
                        {user.addresses.map((addr) => (
                          <button
                            key={addr.id}
                            type="button"
                            onClick={() => fillAddress(addr)}
                            className="rounded-lg border border-[#291B12]/15 bg-white p-3 text-left text-xs hover:border-[#D97706] cursor-pointer"
                          >
                            <span className="font-semibold text-[#291B12]">
                              {addr.label} · {addr.pincode}
                            </span>
                            <p className="mt-0.5 text-[#6B5344] truncate">
                              {addr.line1}, {addr.area}
                            </p>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Delivery address fields */}
                  <div className="space-y-3">
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-[#291B12]">
                      <MapPin className="h-3.5 w-3.5 text-[#D97706]" />
                      Delivery Details (Rajamahendravaram)
                    </div>
                    <div className="grid grid-cols-2 gap-2.5">
                      <input
                        type="text"
                        required
                        value={recipientName}
                        onChange={(e) => setRecipientName(e.target.value)}
                        placeholder="Full name"
                        className="rounded-lg border border-[#291B12]/15 bg-white px-3 py-2.5 text-sm focus:border-[#D97706] focus:outline-none"
                      />
                      <input
                        type="tel"
                        required
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="10-digit mobile"
                        className="rounded-lg border border-[#291B12]/15 bg-white px-3 py-2.5 text-sm focus:border-[#D97706] focus:outline-none"
                      />
                    </div>
                    <input
                      type="text"
                      required
                      value={line1}
                      onChange={(e) => setLine1(e.target.value)}
                      placeholder="Flat / House No., Building, Street"
                      className="w-full rounded-lg border border-[#291B12]/15 bg-white px-3 py-2.5 text-sm focus:border-[#D97706] focus:outline-none"
                    />
                    <div className="grid grid-cols-2 gap-2.5">
                      <input
                        type="text"
                        value={landmark}
                        onChange={(e) => setLandmark(e.target.value)}
                        placeholder="Landmark (optional)"
                        className="rounded-lg border border-[#291B12]/15 bg-white px-3 py-2.5 text-sm focus:border-[#D97706] focus:outline-none"
                      />
                      <input
                        type="text"
                        required
                        maxLength={6}
                        value={pincode}
                        onChange={(e) => setPincode(e.target.value.replace(/\D/g, ''))}
                        placeholder="Pin code (e.g. 533103)"
                        className="rounded-lg border border-[#291B12]/15 bg-white px-3 py-2.5 text-sm font-medium tabular-nums focus:border-[#D97706] focus:outline-none"
                      />
                    </div>
                    {pincode.length === 6 && (
                      <p
                        className={`text-xs font-medium ${
                          activeZone ? 'text-[#15803D]' : 'text-red-700'
                        }`}
                      >
                        {activeZone
                          ? `Deliverable: ${activeZone.areaName} · ETA ${activeZone.etaMinutes} · Min order ${formatINR(
                              activeZone.minOrderValue
                            )}`
                          : 'Sorry, this pincode is outside our current delivery zones.'}
                      </p>
                    )}
                    <input
                      type="text"
                      value={instructions}
                      onChange={(e) => setInstructions(e.target.value)}
                      placeholder="Delivery note (e.g., pack sweets separately)"
                      className="w-full rounded-lg border border-[#291B12]/15 bg-white px-3 py-2.5 text-sm focus:border-[#D97706] focus:outline-none"
                    />
                  </div>

                  {/* Delivery slot */}
                  <div>
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-[#291B12] mb-2">
                      <Clock className="h-3.5 w-3.5 text-[#D97706]" />
                      Delivery Slot
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => setDeliverySlot('Express')}
                        className={`rounded-xl border p-3 text-left text-xs transition-colors cursor-pointer ${
                          deliverySlot === 'Express'
                            ? 'border-[#D97706] bg-[#D97706]/10'
                            : 'border-[#291B12]/15 bg-white'
                        }`}
                      >
                        <p className="font-semibold text-[#291B12]">Express Delivery</p>
                        <p className="text-[#6B5344] mt-0.5">30–45 mins</p>
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeliverySlot('Scheduled')}
                        className={`rounded-xl border p-3 text-left text-xs transition-colors cursor-pointer ${
                          deliverySlot === 'Scheduled'
                            ? 'border-[#D97706] bg-[#D97706]/10'
                            : 'border-[#291B12]/15 bg-white'
                        }`}
                      >
                        <p className="font-semibold text-[#291B12]">Schedule for Later</p>
                        <p className="text-[#6B5344] mt-0.5">Pick a time slot</p>
                      </button>
                    </div>
                    {deliverySlot === 'Scheduled' && (
                      <select
                        value={scheduledTime}
                        onChange={(e) => setScheduledTime(e.target.value)}
                        className="mt-2 w-full rounded-lg border border-[#291B12]/15 bg-white px-3 py-2 text-sm text-[#291B12] focus:border-[#D97706] focus:outline-none"
                      >
                        {SCHEDULE_SLOTS.map((slot) => (
                          <option key={slot} value={slot}>
                            {slot}
                          </option>
                        ))}
                      </select>
                    )}
                  </div>

                  {/* Payment options */}
                  <div>
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-[#291B12] mb-2">
                      <CreditCard className="h-3.5 w-3.5 text-[#D97706]" />
                      Payment Method
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      {(['UPI', 'Card', 'Net Banking', 'COD'] as PaymentMethod[]).map(
                        (pm) => (
                          <button
                            key={pm}
                            type="button"
                            onClick={() => setPaymentMethod(pm)}
                            className={`rounded-lg border px-3 py-2.5 text-xs font-semibold transition-colors cursor-pointer ${
                              paymentMethod === pm
                                ? 'border-[#D97706] bg-[#D97706] text-white'
                                : 'border-[#291B12]/15 bg-white text-[#291B12] hover:bg-[#F7EFE2]'
                            }`}
                          >
                            {pm === 'COD' ? 'Cash on Delivery' : pm}
                          </button>
                        )
                      )}
                    </div>
                    {paymentMethod === 'UPI' && (
                      <div className="mt-2.5 flex gap-2">
                        {(['GPay', 'PhonePe', 'Paytm'] as UpiApp[]).map((app) => (
                          <button
                            key={app}
                            type="button"
                            onClick={() => setUpiApp(app)}
                            className={`flex-1 rounded-lg border py-2 text-xs font-semibold cursor-pointer ${
                              upiApp === app
                                ? 'border-[#291B12] bg-[#291B12] text-[#FFFBF5]'
                                : 'border-[#291B12]/15 bg-white text-[#291B12]'
                            }`}
                          >
                            {app}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  {errorMsg && (
                    <p className="rounded-lg bg-red-50 border border-red-200 px-3 py-2 text-xs font-medium text-red-800">
                      {errorMsg}
                    </p>
                  )}
                </div>

                <div className="border-t border-[#291B12]/10 bg-white p-5 pb-safe">
                  <div className="mb-3 flex justify-between text-sm font-bold text-[#291B12]">
                    <span>Total Payable</span>
                    <span className="tabular-nums">{formatINR(totalAmount)}</span>
                  </div>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full h-12 rounded-xl bg-[#D97706] text-sm font-semibold text-white hover:bg-[#B45309] disabled:opacity-60 active:scale-[0.98] transition-all cursor-pointer"
                  >
                    {submitting
                      ? 'Confirming Order...'
                      : paymentMethod === 'COD'
                      ? `Place Order (Pay on Delivery) · ${formatINR(totalAmount)}`
                      : `Pay & Place Order · ${formatINR(totalAmount)}`}
                  </button>
                </div>
              </form>
            )}
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
};
