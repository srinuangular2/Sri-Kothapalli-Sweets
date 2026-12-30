import React from 'react';
import { Check, Clock, Package, RotateCcw, Truck } from 'lucide-react';
import type { Order, OrderStatus, Product } from '../types.ts';
import { useStore } from '../store/useStore.ts';
import { formatClockTime, formatINR, formatTimeAgo } from '../lib/format.ts';
import { FoodImage } from './VegMark.tsx';

const STEPS: { status: OrderStatus; label: string; icon: React.ReactNode }[] = [
  { status: 'Order Placed', label: 'Order Placed', icon: <Clock className="h-4 w-4" /> },
  {
    status: 'Preparing Fresh',
    label: 'Preparing Fresh',
    icon: <Package className="h-4 w-4" />,
  },
  {
    status: 'Out for Delivery',
    label: 'Out for Delivery',
    icon: <Truck className="h-4 w-4" />,
  },
  { status: 'Delivered', label: 'Delivered', icon: <Check className="h-4 w-4" /> },
];

interface OrdersViewProps {
  orders: Order[];
  products: Product[];
}

export const OrdersView: React.FC<OrdersViewProps> = ({ orders, products }) => {
  const { user, trackedOrderId, setTrackedOrderId, reorderItems, setActiveView } =
    useStore();

  const relevantOrders = user
    ? orders.filter(
        (o) =>
          o.userId === user.id ||
          o.customerPhone.replace(/\D/g, '').endsWith(user.phone.slice(-10)) ||
          o.id === trackedOrderId
      )
    : orders.filter((o) => o.id === trackedOrderId || o.orderNumber === 'SK-1042');

  const displayOrders = relevantOrders.length > 0 ? relevantOrders : orders.slice(0, 3);
  const activeOrder =
    displayOrders.find((o) => o.id === trackedOrderId) ||
    displayOrders.find((o) => o.status !== 'Delivered' && o.status !== 'Rejected') ||
    displayOrders[0];

  if (!activeOrder) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-16 text-center">
        <h2 className="font-display text-2xl font-semibold text-[#291B12]">
          No orders yet
        </h2>
        <p className="mt-2 text-sm text-[#6B5344]">
          Once you place an order, you can track it live right here.
        </p>
        <button
          type="button"
          onClick={() => setActiveView('menu')}
          className="mt-6 rounded-lg bg-[#D97706] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#B45309] cursor-pointer"
        >
          Browse Menu
        </button>
      </div>
    );
  }

  const currentIdx = STEPS.findIndex((s) => s.status === activeOrder.status);

  return (
    <section className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#291B12]/10 pb-5">
        <div>
          <h1 className="font-display text-3xl font-semibold text-[#291B12]">
            Orders & Live Tracking
          </h1>
          <p className="mt-1 text-sm text-[#6B5344]">
            Real-time kitchen status from 46-14-5C, Gandhi Park Rd, Danavaipeta.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setActiveView('menu')}
          className="text-sm font-semibold text-[#B45309] hover:underline cursor-pointer"
        >
          + Order More Sweets
        </button>
      </div>

      {/* Live tracker card */}
      <div className="mt-6 rounded-2xl border border-[#291B12]/10 bg-white p-5 sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-[#6B5344]">
              Order {activeOrder.orderNumber} · Placed {formatTimeAgo(activeOrder.createdAt)} ·{' '}
              {activeOrder.deliverySlot === 'Scheduled'
                ? activeOrder.scheduledTime || 'Scheduled Slot'
                : 'Express (30–45 mins)'}
            </p>
            <h2 className="mt-1 font-display text-2xl font-semibold text-[#291B12]">
              {activeOrder.status === 'Rejected'
                ? 'Order could not be accepted'
                : activeOrder.status}
            </h2>
          </div>
          <div className="text-right">
            <p className="text-lg font-bold text-[#291B12] tabular-nums">
              {formatINR(activeOrder.totalAmount)}
            </p>
            <p className="text-xs text-[#6B5344]">
              {activeOrder.paymentMethod}
              {activeOrder.upiApp ? ` (${activeOrder.upiApp})` : ''} ·{' '}
              {activeOrder.paymentStatus}
            </p>
          </div>
        </div>

        {/* Stepper */}
        {activeOrder.status !== 'Rejected' && (
          <div className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-4">
            {STEPS.map((step, i) => {
              const reached = i <= currentIdx;
              const event = activeOrder.statusHistory.find(
                (h) => h.status === step.status
              );
              return (
                <div key={step.status} className="relative">
                  <div className="flex items-center gap-2.5">
                    <div
                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full border transition-colors ${
                        reached
                          ? 'border-[#15803D] bg-[#15803D] text-white'
                          : 'border-[#291B12]/15 bg-[#F7EFE2] text-[#6B5344]'
                      }`}
                    >
                      {step.icon}
                    </div>
                    <div className="min-w-0">
                      <p
                        className={`text-sm font-semibold truncate ${
                          reached ? 'text-[#291B12]' : 'text-[#6B5344]'
                        }`}
                      >
                        {step.label}
                      </p>
                      <p className="text-[11px] text-[#6B5344]">
                        {event ? formatClockTime(event.timestamp) : 'Pending'}
                      </p>
                    </div>
                  </div>
                  {event?.note && (
                    <p className="mt-1.5 text-xs text-[#6B5344] pl-11">{event.note}</p>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* Active order items summary */}
        <div className="mt-8 grid gap-6 border-t border-[#291B12]/10 pt-6 md:grid-cols-3">
          <div className="md:col-span-2 space-y-3">
            <h3 className="text-xs font-semibold text-[#291B12]">Items Ordered</h3>
            {activeOrder.items.map((item) => (
              <div key={item.id} className="flex items-center gap-3">
                <div className="h-12 w-12 overflow-hidden rounded-lg bg-[#F7EFE2] shrink-0">
                  <FoodImage
                    src={item.image}
                    alt={item.name}
                    className="h-full w-full object-cover"
                  />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-[#291B12] truncate">
                    {item.quantity} × {item.name}
                  </p>
                  <p className="text-xs text-[#6B5344] truncate">
                    {item.variantLabel}
                    {item.customizationSummary ? ` · ${item.customizationSummary}` : ''}
                  </p>
                </div>
                <span className="text-sm font-semibold text-[#291B12] tabular-nums">
                  {formatINR(item.lineTotal)}
                </span>
              </div>
            ))}
          </div>

          <div className="rounded-xl bg-[#F7EFE2]/60 p-4 text-xs space-y-1.5">
            <p className="font-semibold text-[#291B12]">Delivery Address</p>
            <p className="text-[#291B12]">{activeOrder.address.recipientName}</p>
            <p className="text-[#6B5344] leading-relaxed">
              {activeOrder.address.line1}
              {activeOrder.address.landmark ? `, ${activeOrder.address.landmark}` : ''}
              <br />
              {activeOrder.address.area}, Rajamahendravaram – {activeOrder.address.pincode}
            </p>
            <p className="text-[#6B5344] pt-1">Phone: {activeOrder.customerPhone}</p>
            <button
              type="button"
              onClick={() => reorderItems(activeOrder, products)}
              className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-[#291B12] px-3.5 py-2 text-xs font-semibold text-[#FFFBF5] hover:bg-[#3B281B] cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reorder These Items
            </button>
          </div>
        </div>
      </div>

      {/* History list */}
      <div className="mt-10">
        <h3 className="font-display text-xl font-semibold text-[#291B12] mb-4">
          Order History
        </h3>
        <div className="divide-y divide-[#291B12]/10 rounded-2xl border border-[#291B12]/10 bg-white">
          {displayOrders.map((order) => (
            <div
              key={order.id}
              className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between hover:bg-[#FFFBF5]/70 transition-colors"
            >
              <button
                type="button"
                onClick={() => setTrackedOrderId(order.id)}
                className="text-left min-w-0 cursor-pointer"
              >
                <div className="flex flex-wrap items-center gap-2 text-sm">
                  <span className="font-bold text-[#291B12] tabular-nums">
                    {order.orderNumber}
                  </span>
                  <span aria-hidden="true" className="text-[#6B5344]">·</span>
                  <span className="font-medium text-[#15803D]">{order.status}</span>
                  <span aria-hidden="true" className="text-[#6B5344]">·</span>
                  <span className="text-xs text-[#6B5344]">
                    {formatTimeAgo(order.createdAt)}
                  </span>
                </div>
                <p className="mt-1 text-xs text-[#6B5344] truncate">
                  {order.items.map((i) => `${i.quantity}× ${i.name}`).join(', ')}
                </p>
              </button>

              <div className="flex items-center gap-4 shrink-0">
                <span className="text-sm font-bold text-[#291B12] tabular-nums">
                  {formatINR(order.totalAmount)}
                </span>
                <button
                  type="button"
                  onClick={() => reorderItems(order, products)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#D97706] px-3 py-1.5 text-xs font-semibold text-[#B45309] hover:bg-[#D97706] hover:text-white transition-colors cursor-pointer whitespace-nowrap"
                >
                  <RotateCcw className="h-3 w-3" />
                  Reorder
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};
