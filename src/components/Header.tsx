import React from 'react';
import { ShoppingBag } from 'lucide-react';
import { useStore, type AppView } from '../store/useStore.ts';
import { formatINR } from '../lib/format.ts';

export const Header: React.FC = () => {
  const { activeView, setActiveView, cart, setCartOpen } = useStore();
  const itemCount = cart.reduce((s, i) => s + i.quantity, 0);
  const subtotal = cart.reduce((s, i) => s + i.unitPrice * i.quantity, 0);

  const navItems: { id: AppView; label: string }[] = [
    { id: 'home', label: 'Home' },
    { id: 'menu', label: 'Menu' },
    { id: 'orders', label: 'Orders' },
    { id: 'profile', label: 'Profile' },
    { id: 'admin', label: 'Admin' },
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-[#291B12]/10 bg-[#FFFBF5]/95 backdrop-blur-md">
      <div className="mx-auto flex h-14 md:h-16 max-w-7xl items-center justify-between gap-8 px-4 sm:px-6 lg:px-8">
        {/* Zone 1: Single-element brand wordmark */}
        <button
          type="button"
          onClick={() => setActiveView('home')}
          className="font-display text-xl font-bold tracking-tight text-[#291B12] hover:text-[#B45309] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          Sri Kothapalli
        </button>

        {/* Zone 2: Clean single-line navigation links */}
        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-7 text-sm font-medium text-[#6B5344]"
        >
          {navItems.map((item) => {
            const active = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveView(item.id)}
                className={`relative py-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'text-[#291B12] font-semibold'
                    : 'hover:text-[#291B12]'
                }`}
              >
                {item.label}
                {active && (
                  <span className="absolute right-0 -bottom-[1px] left-0 h-[2px] bg-[#D97706]" />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Single primary action */}
        <button
          type="button"
          onClick={() => setCartOpen(true)}
          className="inline-flex items-center gap-2 rounded-lg bg-[#D97706] px-4 py-2 text-sm font-semibold text-white hover:bg-[#B45309] active:scale-[0.98] transition-all whitespace-nowrap shrink-0 cursor-pointer min-h-[40px]"
        >
          <ShoppingBag className="h-4 w-4" />
          <span>Cart</span>
          {itemCount > 0 && (
            <span className="tabular-nums opacity-95">
              · {itemCount} ({formatINR(subtotal)})
            </span>
          )}
        </button>
      </div>
    </header>
  );
};
