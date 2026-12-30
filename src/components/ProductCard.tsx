import React from 'react';
import { Minus, Plus, Star } from 'lucide-react';
import type { Product } from '../types.ts';
import { useStore } from '../store/useStore.ts';
import { formatINR } from '../lib/format.ts';
import { FoodImage, VegMark } from './VegMark.tsx';

interface ProductCardProps {
  product: Product;
  onCustomize: (product: Product) => void;
}

export const ProductCard: React.FC<ProductCardProps> = ({
  product,
  onCustomize,
}) => {
  const { cart, addToCart, updateQuantity } = useStore();
  const baseVariant = product.variants[0];
  const needsModal =
    product.variants.length > 1 ||
    product.customizationKind === 'juice' ||
    product.customizationKind === 'cake';

  const matchingItems = cart.filter((i) => i.productId === product.id);
  const totalQty = matchingItems.reduce((s, i) => s + i.quantity, 0);
  const simpleCartItem =
    !needsModal && matchingItems.length === 1 ? matchingItems[0] : null;

  const primaryTag = product.tags[0];

  return (
    <article
      className={`group flex flex-col overflow-hidden rounded-xl border border-[#291B12]/10 bg-white transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md hover:shadow-[#291B12]/5 ${
        !product.inStock ? 'opacity-70' : ''
      }`}
    >
      <button
        type="button"
        onClick={() => onCustomize(product)}
        className="relative block aspect-[4/3] w-full overflow-hidden bg-[#F7EFE2] text-left cursor-pointer"
      >
        <FoodImage
          src={product.image}
          alt={product.name}
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
        />
        {!product.inStock && (
          <div className="absolute inset-0 flex items-center justify-center bg-[#291B12]/60">
            <span className="text-xs font-semibold tracking-wide text-[#FFFBF5]">
              Currently Out of Stock
            </span>
          </div>
        )}
      </button>

      <div className="flex flex-1 flex-col p-4">
        {/* Quiet unboxed metadata line */}
        <div className="flex items-center justify-between gap-2 text-xs text-[#6B5344]">
          <div className="flex items-center gap-1.5 min-w-0">
            <VegMark size="sm" />
            <span className="truncate">
              {primaryTag || product.variants[0]?.label}
            </span>
          </div>
          <span className="inline-flex items-center gap-1 font-medium text-[#291B12] tabular-nums shrink-0">
            <Star className="h-3 w-3 fill-[#D97706] text-[#D97706]" />
            {product.rating.toFixed(1)}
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

        {/* Baseline-aligned price & ADD control */}
        <div className="mt-auto flex items-end justify-between gap-3 pt-4">
          <div className="min-w-0">
            <div className="flex items-baseline gap-1.5">
              <span className="text-base font-bold text-[#291B12] tabular-nums">
                {formatINR(product.price)}
              </span>
              {product.originalPrice && product.originalPrice > product.price && (
                <span className="text-xs text-[#6B5344] line-through tabular-nums">
                  {formatINR(product.originalPrice)}
                </span>
              )}
            </div>
            <p className="text-[11px] text-[#6B5344] truncate">
              {baseVariant?.label}
              {needsModal ? ' · Customizable' : ''}
            </p>
          </div>

          {!product.inStock ? (
            <span className="text-xs font-medium text-[#6B5344] whitespace-nowrap">
              Restocking
            </span>
          ) : simpleCartItem ? (
            <div className="inline-flex items-center rounded-lg border border-[#D97706] bg-[#FFFBF5] overflow-hidden shrink-0">
              <button
                type="button"
                aria-label={`Decrease quantity of ${product.name}`}
                onClick={() => updateQuantity(simpleCartItem.cartKey, -1)}
                className="flex h-9 w-8 items-center justify-center text-[#D97706] hover:bg-[#D97706]/10 cursor-pointer"
              >
                <Minus className="h-3.5 w-3.5" />
              </button>
              <span className="min-w-[24px] text-center text-xs font-bold text-[#291B12] tabular-nums">
                {simpleCartItem.quantity}
              </span>
              <button
                type="button"
                aria-label={`Increase quantity of ${product.name}`}
                onClick={() => updateQuantity(simpleCartItem.cartKey, 1)}
                className="flex h-9 w-8 items-center justify-center text-[#D97706] hover:bg-[#D97706]/10 cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => {
                if (needsModal) {
                  onCustomize(product);
                } else {
                  addToCart(product, baseVariant, 1);
                }
              }}
              className="inline-flex h-9 items-center gap-1 rounded-lg border border-[#D97706] bg-[#FFFBF5] px-3.5 text-xs font-bold text-[#B45309] hover:bg-[#D97706] hover:text-white active:scale-[0.97] transition-all whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>{totalQty > 0 ? `ADD (${totalQty})` : 'ADD +'}</span>
            </button>
          )}
        </div>
      </div>
    </article>
  );
};
