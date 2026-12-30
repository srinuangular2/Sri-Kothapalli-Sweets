import React, { useState } from 'react';
import { Heart, Minus, Plus, Star } from 'lucide-react';
import type { Product } from '../types.ts';
import { useStore } from '../store/useStore.ts';
import { formatINR } from '../lib/format.ts';
import { FoodImage, VegMark } from './VegMark.tsx';

interface ProductCardProps {
  product: Product;
  onCustomize: (product: Product) => void;
  onNotify?: (msg: string) => void;
}

export const ProductCard: React.FC<ProductCardProps> = ({
  product,
  onCustomize,
  onNotify,
}) => {
  const { cart, addToCart, updateQuantity, wishlistIds, toggleWishlist } = useStore();
  const availableVariants = product.variants.filter((v) => v.inStock !== false);
  const [selectedVariantIdx, setSelectedVariantIdx] = useState(0);

  const activeVariant =
    availableVariants[selectedVariantIdx] || availableVariants[0] || product.variants[0];

  const isWished = wishlistIds.includes(product.id);
  const needsModal =
    product.customizationKind === 'juice' || product.customizationKind === 'cake';

  const simpleKeyMatch = cart.find(
    (i) => i.productId === product.id && i.variantId === activeVariant?.id && !i.giftWrap
  );
  const totalQty = cart
    .filter((i) => i.productId === product.id)
    .reduce((s, i) => s + i.quantity, 0);

  const savePct =
    product.originalPrice && product.originalPrice > product.price
      ? Math.round(((product.originalPrice - product.price) / product.originalPrice) * 100)
      : 0;

  const ribbon = product.tags.includes('Gift Box')
    ? {
        label: 'Gift Box',
        cls: 'bg-gradient-to-r from-[#7F1D1D] via-[#BE185D] to-[#7F1D1D] text-white animate-badge-shimmer',
      }
    : savePct >= 10
    ? { label: `Save ${savePct}%`, cls: 'bg-[#BE185D] text-white' }
    : product.tags.includes('Fresh Juice')
    ? { label: 'Freshly Pressed', cls: 'bg-[#16A34A] text-white' }
    : product.tags.includes('Bestseller')
    ? { label: 'Bestseller', cls: 'bg-[#D97706] text-white' }
    : null;

  const handleQuickAdd = () => {
    if (!activeVariant || !product.inStock) return;
    if (needsModal) {
      onCustomize(product);
      return;
    }
    addToCart(product, activeVariant, 1);
    onNotify?.(`Added ${product.name} (${activeVariant.label}) to cart`);
  };

  return (
    <article
      className={`group flex flex-col overflow-hidden rounded-2xl border border-[#291B12]/10 bg-white transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg hover:shadow-[#291B12]/8 ${
        !product.inStock ? 'opacity-70' : ''
      }`}
    >
      {/* Image area with subtle ribbon & wishlist button */}
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#F7EFE2]">
        <button
          type="button"
          onClick={() => onCustomize(product)}
          className="block h-full w-full text-left cursor-pointer"
          aria-label={`Customize ${product.name}`}
        >
          <FoodImage
            src={product.image}
            alt={product.name}
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.04]"
          />
        </button>

        {ribbon && product.inStock && (
          <span
            className={`pointer-events-none absolute top-3 left-3 rounded-md px-2 py-0.5 text-[11px] font-semibold shadow-sm ${ribbon.cls}`}
          >
            {ribbon.label}
          </span>
        )}

        <button
          type="button"
          onClick={() => {
            toggleWishlist(product.id);
            onNotify?.(
              isWished
                ? `Removed ${product.name} from favorites`
                : `Saved ${product.name} to favorites`
            );
          }}
          aria-label={isWished ? `Remove ${product.name} from wishlist` : `Save ${product.name} to wishlist`}
          className="absolute top-3 right-3 flex h-8 w-8 items-center justify-center rounded-full bg-white/90 text-[#291B12] shadow-sm hover:bg-white active:scale-90 transition-all cursor-pointer"
        >
          <Heart
            className={`h-4 w-4 ${
              isWished ? 'fill-[#BE185D] text-[#BE185D]' : 'text-[#6B5344]'
            }`}
          />
        </button>

        {!product.inStock && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-[#291B12]/60">
            <span className="rounded-md bg-[#291B12] px-3 py-1 text-xs font-semibold text-[#FFFBF5]">
              Currently Out of Stock
            </span>
          </div>
        )}
      </div>

      <div className="flex flex-1 flex-col p-4">
        {/* Quiet unboxed metadata line */}
        <div className="flex items-center justify-between gap-2 text-xs text-[#6B5344]">
          <div className="flex items-center gap-1.5 min-w-0">
            <VegMark size="sm" />
            <span className="truncate">
              {product.tags.includes('Sugar-Free')
                ? 'Sugar-Free'
                : product.tags.includes('Eggless')
                ? 'Eggless'
                : product.shelfLife || activeVariant?.label}
            </span>
          </div>
          <span className="inline-flex items-center gap-1 font-semibold text-[#291B12] tabular-nums shrink-0">
            <Star className="h-3 w-3 fill-[#F59E0B] text-[#F59E0B]" />
            {product.rating.toFixed(1)}
            <span className="font-normal text-[#6B5344]">({product.reviewsCount})</span>
          </span>
        </div>

        <button
          type="button"
          onClick={() => onCustomize(product)}
          className="mt-2 text-left cursor-pointer"
        >
          <h3 className="font-sans text-[15px] font-semibold leading-snug text-[#291B12] group-hover:text-[#B45309] transition-colors line-clamp-1">
            {product.name}
          </h3>
          <p className="mt-1 text-xs leading-relaxed text-[#6B5344] line-clamp-2">
            {product.description}
          </p>
        </button>

        {/* Quick variant pills for multi-weight sweets/biscuits/namkeens */}
        {!needsModal && availableVariants.length > 1 && (
          <div className="mt-3 flex flex-wrap gap-1.5">
            {availableVariants.slice(0, 3).map((v, idx) => (
              <button
                key={v.id}
                type="button"
                onClick={() => setSelectedVariantIdx(idx)}
                className={`rounded-md px-2 py-1 text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  idx === selectedVariantIdx
                    ? 'bg-[#291B12] text-[#FFFBF5]'
                    : 'bg-[#F7EFE2] text-[#6B5344] hover:text-[#291B12]'
                }`}
              >
                {v.weight || v.label}
              </button>
            ))}
          </div>
        )}

        {/* Baseline-aligned price & ADD / Stepper control */}
        <div className="mt-auto flex items-end justify-between gap-3 pt-4">
          <div className="min-w-0">
            <div className="flex items-baseline gap-1.5">
              <span className="text-base font-bold text-[#291B12] tabular-nums">
                {formatINR(activeVariant?.price ?? product.price)}
              </span>
              {selectedVariantIdx === 0 &&
                product.originalPrice &&
                product.originalPrice > product.price && (
                  <span className="text-xs text-[#6B5344] line-through tabular-nums">
                    {formatINR(product.originalPrice)}
                  </span>
                )}
            </div>
            <p className="text-[11px] text-[#6B5344] truncate">
              {activeVariant?.label}
              {needsModal ? ' · Customizable' : ''}
            </p>
          </div>

          {!product.inStock ? (
            <span className="text-xs font-medium text-[#6B5344] whitespace-nowrap">
              Restocking
            </span>
          ) : !needsModal && simpleKeyMatch ? (
            <div className="inline-flex items-center rounded-lg border-2 border-[#D97706] bg-[#FFFBEB] overflow-hidden shrink-0">
              <button
                type="button"
                aria-label={`Decrease quantity of ${product.name}`}
                onClick={() => updateQuantity(simpleKeyMatch.cartKey, -1)}
                className="flex h-9 w-8 items-center justify-center text-[#B45309] hover:bg-[#FEF3C7] active:scale-90 transition-transform cursor-pointer"
              >
                <Minus className="h-3.5 w-3.5" />
              </button>
              <span className="min-w-[24px] text-center text-xs font-bold text-[#291B12] tabular-nums">
                {simpleKeyMatch.quantity}
              </span>
              <button
                type="button"
                aria-label={`Increase quantity of ${product.name}`}
                onClick={() => {
                  updateQuantity(simpleKeyMatch.cartKey, 1);
                  onNotify?.(`Updated ${product.name} quantity`);
                }}
                className="flex h-9 w-8 items-center justify-center text-[#B45309] hover:bg-[#FEF3C7] active:scale-90 transition-transform cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={handleQuickAdd}
              className="inline-flex h-9 items-center gap-1 rounded-lg border-2 border-[#D97706] bg-[#FFFBF5] px-4 text-xs font-bold text-[#B45309] hover:bg-[#D97706] hover:text-white active:scale-[0.95] transition-all whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>{totalQty > 0 ? `ADD (${totalQty})` : 'ADD +'}</span>
            </button>
          )}
        </div>
      </div>
    </article>
  );
};
