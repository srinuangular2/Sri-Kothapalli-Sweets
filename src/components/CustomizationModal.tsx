import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Minus, Plus, Star, X } from 'lucide-react';
import type { CakeOptions, JuiceOptions, Product } from '../types.ts';
import { useStore } from '../store/useStore.ts';
import { formatINR } from '../lib/format.ts';
import { FoodImage, VegMark } from './VegMark.tsx';

interface CustomizationModalProps {
  product: Product | null;
  onClose: () => void;
}

export const CustomizationModal: React.FC<CustomizationModalProps> = ({
  product,
  onClose,
}) => {
  const { addToCart, setCartOpen } = useStore();
  const [selectedVariantId, setSelectedVariantId] = useState<string>('');
  const [qty, setQty] = useState(1);
  const [ice, setIce] = useState<JuiceOptions['ice']>('Less Ice');
  const [sugar, setSugar] = useState<JuiceOptions['sugar']>('Regular Sugar');
  const [eggless, setEggless] = useState(true);
  const [cakeMessage, setCakeMessage] = useState('');

  useEffect(() => {
    if (product) {
      setSelectedVariantId(product.variants[0]?.id || '');
      setQty(1);
      setIce('Less Ice');
      setSugar('Regular Sugar');
      setEggless(true);
      setCakeMessage('');
    }
  }, [product]);

  const variant =
    product?.variants.find((v) => v.id === selectedVariantId) ||
    product?.variants[0];

  const handleAdd = () => {
    if (!product || !variant) return;
    const juiceOpts: JuiceOptions | undefined =
      product.customizationKind === 'juice' ? { ice, sugar } : undefined;
    const cakeOpts: CakeOptions | undefined =
      product.customizationKind === 'cake'
        ? { eggless, message: cakeMessage.trim() }
        : undefined;
    addToCart(product, variant, qty, juiceOpts, cakeOpts);
    onClose();
    setCartOpen(true);
  };

  return (
    <AnimatePresence>
      {product && variant && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-[#1D120B]/55 backdrop-blur-[2px]"
          />

          <motion.div
            initial={{ y: 40, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 40, opacity: 0 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            className="relative z-10 flex max-h-[90vh] w-full max-w-lg flex-col overflow-hidden rounded-t-3xl sm:rounded-2xl bg-[#FFFBF5] shadow-2xl border border-[#291B12]/10"
          >
            <div className="sm:hidden mx-auto mt-2.5 h-1 w-10 rounded-full bg-[#291B12]/20" />

            <button
              type="button"
              onClick={onClose}
              aria-label="Close customization"
              className="absolute top-3 right-3 z-20 flex h-9 w-9 items-center justify-center rounded-full bg-[#FFFBF5]/90 text-[#291B12] shadow-sm hover:bg-white cursor-pointer"
            >
              <X className="h-4.5 w-4.5" />
            </button>

            <div className="overflow-y-auto flex-1">
              <div className="aspect-[16/9] w-full bg-[#F7EFE2]">
                <FoodImage
                  src={product.image}
                  alt={product.name}
                  className="h-full w-full object-cover"
                />
              </div>

              <div className="p-5 sm:p-6">
                <div className="flex items-center gap-2 text-xs text-[#6B5344]">
                  <VegMark size="sm" showLabel />
                  <span aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-1 font-medium text-[#291B12] tabular-nums">
                    <Star className="h-3.5 w-3.5 fill-[#D97706] text-[#D97706]" />
                    {product.rating.toFixed(1)} ({product.reviewsCount})
                  </span>
                  {product.shelfLife && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span>{product.shelfLife}</span>
                    </>
                  )}
                </div>

                <h2 className="mt-2 font-display text-2xl font-semibold text-[#291B12]">
                  {product.name}
                </h2>
                <p className="mt-1.5 text-sm leading-relaxed text-[#6B5344]">
                  {product.description}
                </p>

                {/* Variant / Weight / Size selector */}
                <div className="mt-5">
                  <h3 className="text-xs font-semibold text-[#291B12] mb-2.5">
                    {product.customizationKind === 'juice'
                      ? 'Choose Glass Size'
                      : product.customizationKind === 'weight'
                      ? 'Choose Weight / Pack'
                      : 'Select Option'}
                  </h3>
                  <div className="grid grid-cols-1 gap-2">
                    {product.variants.map((v) => {
                      const active = v.id === variant.id;
                      return (
                        <button
                          key={v.id}
                          type="button"
                          onClick={() => setSelectedVariantId(v.id)}
                          className={`flex items-center justify-between rounded-xl border px-4 py-3 text-left transition-all cursor-pointer ${
                            active
                              ? 'border-[#D97706] bg-[#D97706]/8'
                              : 'border-[#291B12]/12 bg-white hover:border-[#291B12]/30'
                          }`}
                        >
                          <span className="text-sm font-medium text-[#291B12]">
                            {v.label}
                          </span>
                          <span className="text-sm font-bold text-[#291B12] tabular-nums">
                            {formatINR(v.price)}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Juice customization */}
                {product.customizationKind === 'juice' && (
                  <div className="mt-5 space-y-4">
                    <div>
                      <h3 className="text-xs font-semibold text-[#291B12] mb-2">
                        Ice Preference
                      </h3>
                      <div className="grid grid-cols-3 gap-2">
                        {(['No Ice', 'Less Ice', 'Regular Ice'] as const).map(
                          (opt) => (
                            <button
                              key={opt}
                              type="button"
                              onClick={() => setIce(opt)}
                              className={`rounded-lg border py-2 text-xs font-semibold transition-colors cursor-pointer ${
                                ice === opt
                                  ? 'border-[#D97706] bg-[#D97706] text-white'
                                  : 'border-[#291B12]/15 bg-white text-[#291B12] hover:bg-[#F7EFE2]'
                              }`}
                            >
                              {opt}
                            </button>
                          )
                        )}
                      </div>
                    </div>
                    <div>
                      <h3 className="text-xs font-semibold text-[#291B12] mb-2">
                        Sweetness Level
                      </h3>
                      <div className="grid grid-cols-3 gap-2">
                        {(
                          ['No Sugar', 'Less Sugar', 'Regular Sugar'] as const
                        ).map((opt) => (
                          <button
                            key={opt}
                            type="button"
                            onClick={() => setSugar(opt)}
                            className={`rounded-lg border py-2 text-xs font-semibold transition-colors cursor-pointer ${
                              sugar === opt
                                ? 'border-[#D97706] bg-[#D97706] text-white'
                                : 'border-[#291B12]/15 bg-white text-[#291B12] hover:bg-[#F7EFE2]'
                            }`}
                          >
                            {opt}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                {/* Cake customization */}
                {product.customizationKind === 'cake' && (
                  <div className="mt-5 space-y-4">
                    <div className="flex items-center justify-between rounded-xl border border-[#291B12]/12 bg-white px-4 py-3">
                      <div>
                        <p className="text-sm font-semibold text-[#291B12]">
                          100% Eggless Preparation
                        </p>
                        <p className="text-xs text-[#6B5344]">
                          Baked fresh without egg in our vegetarian kitchen
                        </p>
                      </div>
                      <button
                        type="button"
                        role="switch"
                        aria-checked={eggless}
                        onClick={() => setEggless((v) => !v)}
                        className={`relative h-6 w-11 rounded-full transition-colors cursor-pointer ${
                          eggless ? 'bg-[#15803D]' : 'bg-[#291B12]/25'
                        }`}
                      >
                        <span
                          className={`block h-5 w-5 rounded-full bg-white shadow transition-transform ${
                            eggless ? 'translate-x-[22px]' : 'translate-x-0.5'
                          }`}
                        />
                      </button>
                    </div>
                    <div>
                      <label
                        htmlFor="cake-message"
                        className="block text-xs font-semibold text-[#291B12] mb-1.5"
                      >
                        Message on Cake (Optional)
                      </label>
                      <input
                        id="cake-message"
                        type="text"
                        maxLength={50}
                        value={cakeMessage}
                        onChange={(e) => setCakeMessage(e.target.value)}
                        placeholder="e.g., Happy Birthday Sravani"
                        className="w-full rounded-lg border border-[#291B12]/15 bg-white px-3.5 py-2.5 text-sm text-[#291B12] placeholder:text-[#6B5344]/70 focus:border-[#D97706] focus:outline-none"
                      />
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Sticky purchase footer */}
            <div className="flex items-center gap-3 border-t border-[#291B12]/10 bg-white px-5 py-4 pb-safe">
              <div className="inline-flex items-center rounded-lg border border-[#291B12]/20 bg-[#FFFBF5]">
                <button
                  type="button"
                  onClick={() => setQty((q) => Math.max(1, q - 1))}
                  aria-label="Decrease quantity"
                  className="flex h-11 w-10 items-center justify-center text-[#291B12] hover:bg-[#F7EFE2] cursor-pointer"
                >
                  <Minus className="h-4 w-4" />
                </button>
                <span className="min-w-[28px] text-center text-sm font-bold tabular-nums">
                  {qty}
                </span>
                <button
                  type="button"
                  onClick={() => setQty((q) => Math.min(25, q + 1))}
                  aria-label="Increase quantity"
                  className="flex h-11 w-10 items-center justify-center text-[#291B12] hover:bg-[#F7EFE2] cursor-pointer"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>
              <button
                type="button"
                disabled={!product.inStock}
                onClick={handleAdd}
                className="flex-1 h-11 rounded-lg bg-[#D97706] text-sm font-semibold text-white hover:bg-[#B45309] disabled:opacity-50 active:scale-[0.98] transition-all tabular-nums cursor-pointer"
              >
                {product.inStock
                  ? `Add to Cart · ${formatINR(variant.price * qty)}`
                  : 'Currently Unavailable'}
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
