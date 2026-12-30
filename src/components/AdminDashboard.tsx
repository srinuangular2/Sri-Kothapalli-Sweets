import React, { useEffect, useState } from 'react';
import {
  Check,
  Edit3,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import type {
  AnalyticsSummary,
  Category,
  CategorySlug,
  Coupon,
  CustomizationKind,
  DeliveryZone,
  Order,
  OrderStatus,
  Product,
} from '../types.ts';
import { formatINR, formatTimeAgo } from '../lib/format.ts';

interface AdminDashboardProps {
  categories: Category[];
  products: Product[];
  orders: Order[];
  coupons: Coupon[];
  zones: DeliveryZone[];
  onRefresh: () => Promise<void>;
}

type AdminTab = 'orders' | 'menu' | 'promos' | 'analytics';

export const AdminDashboard: React.FC<AdminDashboardProps> = ({
  categories,
  products,
  orders,
  coupons,
  zones,
  onRefresh,
}) => {
  const [tab, setTab] = useState<AdminTab>('orders');
  const [analytics, setAnalytics] = useState<AnalyticsSummary | null>(null);
  const [statusFilter, setStatusFilter] = useState<'all' | OrderStatus>('all');
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [showProductForm, setShowProductForm] = useState(false);

  // Product form fields
  const [pName, setPName] = useState('');
  const [pCat, setPCat] = useState<CategorySlug>('desserts-sweets');
  const [pPrice, setPPrice] = useState('180');
  const [pDesc, setPDesc] = useState('');
  const [pKind, setPKind] = useState<CustomizationKind>('weight');
  const [pVarLabel, setPVarLabel] = useState('250g');
  const [pTags, setPTags] = useState('Bestseller');

  // Coupon form fields
  const [cCode, setCCode] = useState('');
  const [cTitle, setCTitle] = useState('');
  const [cType, setCType] = useState<'percentage' | 'flat'>('percentage');
  const [cValue, setCValue] = useState('10');
  const [cMin, setCMin] = useState('300');

  // Zone form fields
  const [zArea, setZArea] = useState('');
  const [zPin, setZPin] = useState('');
  const [zFee, setZFee] = useState('30');
  const [zMin, setZMin] = useState('200');
  const [zEta, setZEta] = useState('35–45 mins');

  const fetchAnalytics = async () => {
    try {
      const res = await fetch('/api/analytics');
      if (res.ok) setAnalytics(await res.json());
    } catch {
      // silent
    }
  };

  useEffect(() => {
    fetchAnalytics();
  }, [orders.length, tab]);

  const updateOrderStatus = async (orderId: string, status: OrderStatus) => {
    await fetch(`/api/orders/${orderId}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status }),
    });
    await onRefresh();
    await fetchAnalytics();
  };

  const toggleStock = async (product: Product) => {
    await fetch(`/api/products/${product.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ inStock: !product.inStock }),
    });
    await onRefresh();
  };

  const deleteProduct = async (id: string) => {
    await fetch(`/api/products/${id}`, { method: 'DELETE' });
    await onRefresh();
  };

  const openEditProduct = (p: Product) => {
    setEditingProduct(p);
    setPName(p.name);
    setPCat(p.categorySlug);
    setPPrice(String(p.price));
    setPDesc(p.description);
    setPKind(p.customizationKind);
    setPVarLabel(p.variants[0]?.label || 'Standard');
    setPTags(p.tags.join(', '));
    setShowProductForm(true);
  };

  const openNewProduct = (defaultCategory: CategorySlug = 'desserts-sweets') => {
    setEditingProduct(null);
    setPName('');
    setPCat(defaultCategory);
    setPPrice('220');
    setPDesc('');
    setPKind(defaultCategory === 'combos' ? 'standard' : 'weight');
    setPVarLabel(defaultCategory === 'combos' ? 'Combo Pack' : '250g');
    setPTags(defaultCategory === 'combos' ? 'Festive, Fresh Today' : 'Fresh Today');
    setShowProductForm(true);
  };

  const saveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    const numericPrice = Math.max(1, Number(pPrice) || 100);
    const parsedTags = pTags
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const payload = {
      name: pName.trim(),
      categorySlug: pCat,
      price: numericPrice,
      description: pDesc.trim(),
      customizationKind: pKind,
      tags: parsedTags,
      variants: editingProduct
        ? editingProduct.variants.map((v, i) =>
            i === 0 ? { ...v, label: pVarLabel.trim() || v.label, price: numericPrice } : v
          )
        : pKind === 'weight'
        ? [
            { id: 'v-250', label: pVarLabel || '250g', price: numericPrice, weight: '250g' },
            { id: 'v-500', label: '500g', price: Math.round(numericPrice * 1.9), weight: '500g' },
            { id: 'v-1000', label: '1 kg', price: Math.round(numericPrice * 3.7), weight: '1 kg' },
          ]
        : [{ id: 'v-std', label: pVarLabel || 'Standard', price: numericPrice }],
    };

    const url = editingProduct ? `/api/products/${editingProduct.id}` : '/api/products';
    const method = editingProduct ? 'PATCH' : 'POST';
    await fetch(url, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    setShowProductForm(false);
    setEditingProduct(null);
    await onRefresh();
  };

  const addCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!cCode.trim()) return;
    await fetch('/api/coupons', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        code: cCode.trim().toUpperCase(),
        title: cTitle.trim() || cCode.trim().toUpperCase(),
        description: `Save ${cType === 'percentage' ? `${cValue}%` : `₹${cValue}`} on orders above ₹${cMin}.`,
        discountType: cType,
        value: Number(cValue) || 10,
        minOrderValue: Number(cMin) || 0,
        active: true,
      }),
    });
    setCCode('');
    setCTitle('');
    await onRefresh();
  };

  const toggleCoupon = async (coupon: Coupon) => {
    await fetch(`/api/coupons/${coupon.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ active: !coupon.active }),
    });
    await onRefresh();
  };

  const deleteCoupon = async (id: string) => {
    await fetch(`/api/coupons/${id}`, { method: 'DELETE' });
    await onRefresh();
  };

  const addZone = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!zArea.trim() || !zPin.trim()) return;
    await fetch('/api/zones', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        areaName: zArea.trim(),
        pincode: zPin.trim(),
        deliveryFee: Number(zFee) || 0,
        minOrderValue: Number(zMin) || 0,
        etaMinutes: zEta.trim() || '35–45 mins',
        active: true,
      }),
    });
    setZArea('');
    setZPin('');
    await onRefresh();
  };

  const toggleZone = async (zone: DeliveryZone) => {
    await fetch(`/api/zones/${zone.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ active: !zone.active }),
    });
    await onRefresh();
  };

  const filteredOrders =
    statusFilter === 'all' ? orders : orders.filter((o) => o.status === statusFilter);
  const maxHourOrders = Math.max(
    ...(analytics?.peakHours.map((h) => h.orders) || [1]),
    1
  );

  return (
    <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#291B12]/10 pb-5">
        <div>
          <p className="text-xs font-medium text-[#B45309]">
            Store Operations · Danavaipeta Branch
          </p>
          <h1 className="mt-1 font-display text-3xl font-semibold text-[#291B12]">
            Admin Dashboard
          </h1>
        </div>

        {/* Segmented tabs */}
        <div className="flex items-center gap-1 rounded-lg bg-[#F7EFE2] p-1 overflow-x-auto no-scrollbar">
          {(
            [
              { id: 'orders', label: 'Live Orders' },
              { id: 'menu', label: 'Menu & Stock' },
              { id: 'promos', label: 'Zones & Coupons' },
              { id: 'analytics', label: 'Analytics' },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`rounded-md px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                tab === t.id
                  ? 'bg-white text-[#291B12] shadow-sm'
                  : 'text-[#6B5344] hover:text-[#291B12]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* KPI Strip */}
      <div className="mt-6 grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-xl border border-[#291B12]/10 bg-white p-4">
          <p className="text-xs text-[#6B5344]">Daily Revenue</p>
          <p className="mt-1 font-display text-2xl font-semibold text-[#291B12] tabular-nums">
            {formatINR(analytics?.dailyRevenue ?? 0)}
          </p>
        </div>
        <div className="rounded-xl border border-[#291B12]/10 bg-white p-4">
          <p className="text-xs text-[#6B5344]">Active Orders</p>
          <p className="mt-1 font-display text-2xl font-semibold text-[#D97706] tabular-nums">
            {analytics?.activeOrdersCount ??
              orders.filter((o) => o.status !== 'Delivered' && o.status !== 'Rejected')
                .length}
          </p>
        </div>
        <div className="rounded-xl border border-[#291B12]/10 bg-white p-4">
          <p className="text-xs text-[#6B5344]">Average Order Value</p>
          <p className="mt-1 font-display text-2xl font-semibold text-[#291B12] tabular-nums">
            {formatINR(analytics?.averageOrderValue ?? 0)}
          </p>
        </div>
        <div className="rounded-xl border border-[#291B12]/10 bg-white p-4">
          <p className="text-xs text-[#6B5344]">In-Stock Items</p>
          <p className="mt-1 font-display text-2xl font-semibold text-[#15803D] tabular-nums">
            {products.filter((p) => p.inStock).length} / {products.length}
          </p>
        </div>
      </div>

      {/* Tab: Live Orders */}
      {tab === 'orders' && (
        <div className="mt-6 space-y-4">
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
            {(
              [
                'all',
                'Order Placed',
                'Preparing Fresh',
                'Out for Delivery',
                'Delivered',
                'Rejected',
              ] as const
            ).map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setStatusFilter(s)}
                className={`rounded-md border px-3 py-1.5 text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
                  statusFilter === s
                    ? 'border-[#291B12] bg-[#291B12] text-[#FFFBF5]'
                    : 'border-[#291B12]/15 bg-white text-[#6B5344] hover:text-[#291B12]'
                }`}
              >
                {s === 'all' ? 'All Orders' : s}
              </button>
            ))}
          </div>

          <div className="grid gap-4">
            {filteredOrders.map((order) => (
              <div
                key={order.id}
                className="rounded-xl border border-[#291B12]/10 bg-white p-5 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between"
              >
                <div className="space-y-1.5 min-w-0">
                  <div className="flex flex-wrap items-center gap-2 text-sm">
                    <span className="font-bold text-[#291B12] tabular-nums">
                      {order.orderNumber}
                    </span>
                    <span aria-hidden="true" className="text-[#6B5344]">·</span>
                    <span className="font-semibold text-[#B45309]">{order.status}</span>
                    <span aria-hidden="true" className="text-[#6B5344]">·</span>
                    <span className="text-xs text-[#6B5344]">
                      {formatTimeAgo(order.createdAt)} · {order.deliverySlot}
                    </span>
                  </div>
                  <p className="text-sm font-medium text-[#291B12]">
                    {order.customerName} · {order.customerPhone} ·{' '}
                    <span className="text-[#6B5344]">
                      {order.address.area} ({order.address.pincode})
                    </span>
                  </p>
                  <p className="text-xs text-[#6B5344]">
                    {order.items
                      .map((i) => `${i.quantity}× ${i.name} (${i.variantLabel})`)
                      .join(' · ')}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                  <span className="mr-2 text-base font-bold text-[#291B12] tabular-nums">
                    {formatINR(order.totalAmount)}
                  </span>

                  {order.status === 'Order Placed' && (
                    <>
                      <button
                        type="button"
                        onClick={() => updateOrderStatus(order.id, 'Preparing Fresh')}
                        className="inline-flex items-center gap-1 rounded-lg bg-[#15803D] px-3 py-2 text-xs font-semibold text-white hover:bg-[#166534] cursor-pointer"
                      >
                        <Check className="h-3.5 w-3.5" /> Accept & Prepare
                      </button>
                      <button
                        type="button"
                        onClick={() => updateOrderStatus(order.id, 'Rejected')}
                        className="inline-flex items-center gap-1 rounded-lg border border-red-200 px-3 py-2 text-xs font-semibold text-red-700 hover:bg-red-50 cursor-pointer"
                      >
                        <X className="h-3.5 w-3.5" /> Reject
                      </button>
                    </>
                  )}
                  {order.status === 'Preparing Fresh' && (
                    <button
                      type="button"
                      onClick={() => updateOrderStatus(order.id, 'Out for Delivery')}
                      className="rounded-lg bg-[#D97706] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#B45309] cursor-pointer"
                    >
                      Dispatch Rider
                    </button>
                  )}
                  {order.status === 'Out for Delivery' && (
                    <button
                      type="button"
                      onClick={() => updateOrderStatus(order.id, 'Delivered')}
                      className="rounded-lg bg-[#15803D] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#166534] cursor-pointer"
                    >
                      Mark Delivered
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Tab: Menu & Stock */}
      {tab === 'menu' && (
        <div className="mt-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-display text-xl font-semibold text-[#291B12]">
              Menu Catalog ({products.length} items)
            </h2>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => openNewProduct('combos')}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#D97706] px-3.5 py-2 text-xs font-semibold text-[#B45309] hover:bg-[#D97706]/10 cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" /> Festive Combo
              </button>
              <button
                type="button"
                onClick={() => openNewProduct('desserts-sweets')}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#D97706] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#B45309] cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" /> Add Product
              </button>
            </div>
          </div>

          {showProductForm && (
            <form
              onSubmit={saveProduct}
              className="grid gap-3 rounded-2xl border border-[#D97706]/30 bg-white p-5 sm:grid-cols-2 lg:grid-cols-3"
            >
              <div className="sm:col-span-2 lg:col-span-3 flex items-center justify-between">
                <h3 className="text-sm font-semibold text-[#291B12]">
                  {editingProduct ? `Edit: ${editingProduct.name}` : 'New Menu Item'}
                </h3>
                <button
                  type="button"
                  onClick={() => setShowProductForm(false)}
                  className="text-xs text-[#6B5344] hover:text-[#291B12] cursor-pointer"
                >
                  Cancel
                </button>
              </div>
              <input
                type="text"
                required
                value={pName}
                onChange={(e) => setPName(e.target.value)}
                placeholder="Product Name"
                className="rounded-lg border border-[#291B12]/15 bg-[#FFFBF5] px-3 py-2 text-sm"
              />
              <select
                value={pCat}
                onChange={(e) => setPCat(e.target.value as CategorySlug)}
                className="rounded-lg border border-[#291B12]/15 bg-[#FFFBF5] px-3 py-2 text-sm"
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.slug}>
                    {c.name}
                  </option>
                ))}
              </select>
              <input
                type="number"
                required
                min={1}
                value={pPrice}
                onChange={(e) => setPPrice(e.target.value)}
                placeholder="Base Price (₹)"
                className="rounded-lg border border-[#291B12]/15 bg-[#FFFBF5] px-3 py-2 text-sm tabular-nums"
              />
              <input
                type="text"
                value={pVarLabel}
                onChange={(e) => setPVarLabel(e.target.value)}
                placeholder="Variant label (e.g., 250g)"
                className="rounded-lg border border-[#291B12]/15 bg-[#FFFBF5] px-3 py-2 text-sm"
              />
              <select
                value={pKind}
                onChange={(e) => setPKind(e.target.value as CustomizationKind)}
                className="rounded-lg border border-[#291B12]/15 bg-[#FFFBF5] px-3 py-2 text-sm"
              >
                <option value="weight">Weight options (250g/500g/1kg)</option>
                <option value="juice">Juice options (Ice/Sugar)</option>
                <option value="cake">Cake options (Eggless/Message)</option>
                <option value="standard">Standard pack</option>
              </select>
              <input
                type="text"
                value={pTags}
                onChange={(e) => setPTags(e.target.value)}
                placeholder="Tags (comma-separated)"
                className="rounded-lg border border-[#291B12]/15 bg-[#FFFBF5] px-3 py-2 text-sm"
              />
              <input
                type="text"
                value={pDesc}
                onChange={(e) => setPDesc(e.target.value)}
                placeholder="Short appetizing description"
                className="sm:col-span-2 rounded-lg border border-[#291B12]/15 bg-[#FFFBF5] px-3 py-2 text-sm"
              />
              <button
                type="submit"
                className="rounded-lg bg-[#291B12] py-2 text-sm font-semibold text-[#FFFBF5] hover:bg-[#3B281B] cursor-pointer"
              >
                {editingProduct ? 'Save Changes' : 'Create Item'}
              </button>
            </form>
          )}

          <div className="overflow-x-auto rounded-2xl border border-[#291B12]/10 bg-white">
            <table className="w-full min-w-[680px] text-left text-sm">
              <thead className="border-b border-[#291B12]/10 bg-[#F7EFE2]/60 text-xs font-semibold text-[#6B5344]">
                <tr>
                  <th className="px-4 py-3">Product</th>
                  <th className="px-4 py-3">Category</th>
                  <th className="px-4 py-3">Price</th>
                  <th className="px-4 py-3">Availability</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#291B12]/10">
                {products.map((p) => {
                  const cat = categories.find((c) => c.slug === p.categorySlug);
                  return (
                    <tr key={p.id} className="hover:bg-[#FFFBF5]/70">
                      <td className="px-4 py-3 font-medium text-[#291B12]">
                        {p.name}
                      </td>
                      <td className="px-4 py-3 text-xs text-[#6B5344]">
                        {cat?.shortName || p.categorySlug}
                      </td>
                      <td className="px-4 py-3 font-semibold tabular-nums">
                        {formatINR(p.price)}
                      </td>
                      <td className="px-4 py-3">
                        <button
                          type="button"
                          onClick={() => toggleStock(p)}
                          className={`rounded-md px-2.5 py-1 text-xs font-semibold cursor-pointer ${
                            p.inStock
                              ? 'bg-[#15803D]/12 text-[#15803D]'
                              : 'bg-[#291B12]/10 text-[#6B5344]'
                          }`}
                        >
                          {p.inStock ? 'In Stock' : 'Out of Stock'}
                        </button>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => openEditProduct(p)}
                            aria-label={`Edit ${p.name}`}
                            className="p-1.5 text-[#6B5344] hover:text-[#291B12] cursor-pointer"
                          >
                            <Edit3 className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => deleteProduct(p.id)}
                            aria-label={`Delete ${p.name}`}
                            className="p-1.5 text-[#6B5344] hover:text-red-700 cursor-pointer"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tab: Zones & Coupons */}
      {tab === 'promos' && (
        <div className="mt-6 grid gap-6 lg:grid-cols-2">
          {/* Coupons */}
          <div className="rounded-2xl border border-[#291B12]/10 bg-white p-5 space-y-4">
            <h2 className="font-display text-xl font-semibold text-[#291B12]">
              Discount Coupons
            </h2>
            <form onSubmit={addCoupon} className="grid grid-cols-2 gap-2.5">
              <input
                type="text"
                required
                value={cCode}
                onChange={(e) => setCCode(e.target.value.toUpperCase())}
                placeholder="Code (e.g. UGADI20)"
                className="rounded-lg border border-[#291B12]/15 bg-[#FFFBF5] px-3 py-2 text-xs uppercase font-semibold"
              />
              <input
                type="text"
                value={cTitle}
                onChange={(e) => setCTitle(e.target.value)}
                placeholder="Offer title"
                className="rounded-lg border border-[#291B12]/15 bg-[#FFFBF5] px-3 py-2 text-xs"
              />
              <select
                value={cType}
                onChange={(e) => setCType(e.target.value as 'percentage' | 'flat')}
                className="rounded-lg border border-[#291B12]/15 bg-[#FFFBF5] px-3 py-2 text-xs"
              >
                <option value="percentage">Percentage (%)</option>
                <option value="flat">Flat Amount (₹)</option>
              </select>
              <input
                type="number"
                min={1}
                value={cValue}
                onChange={(e) => setCValue(e.target.value)}
                placeholder="Value"
                className="rounded-lg border border-[#291B12]/15 bg-[#FFFBF5] px-3 py-2 text-xs tabular-nums"
              />
              <input
                type="number"
                min={0}
                value={cMin}
                onChange={(e) => setCMin(e.target.value)}
                placeholder="Min order ₹"
                className="rounded-lg border border-[#291B12]/15 bg-[#FFFBF5] px-3 py-2 text-xs tabular-nums"
              />
              <button
                type="submit"
                className="rounded-lg bg-[#D97706] py-2 text-xs font-semibold text-white hover:bg-[#B45309] cursor-pointer"
              >
                Add Coupon
              </button>
            </form>

            <div className="divide-y divide-[#291B12]/10">
              {coupons.map((c) => (
                <div key={c.id} className="flex items-center justify-between gap-3 py-3">
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-[#291B12]">
                      {c.code}{' '}
                      <span className="font-normal text-xs text-[#6B5344]">
                        · {c.discountType === 'percentage' ? `${c.value}% off` : `₹${c.value} off`} (min ₹{c.minOrderValue})
                      </span>
                    </p>
                    <p className="text-xs text-[#6B5344] truncate">{c.description}</p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => toggleCoupon(c)}
                      className={`text-xs font-semibold px-2.5 py-1 rounded-md cursor-pointer ${
                        c.active
                          ? 'bg-[#15803D]/12 text-[#15803D]'
                          : 'bg-[#291B12]/10 text-[#6B5344]'
                      }`}
                    >
                      {c.active ? 'Active' : 'Paused'}
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteCoupon(c.id)}
                      className="p-1 text-[#6B5344] hover:text-red-700 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Delivery Zones */}
          <div className="rounded-2xl border border-[#291B12]/10 bg-white p-5 space-y-4">
            <h2 className="font-display text-xl font-semibold text-[#291B12]">
              Rajahmundry Delivery Zones
            </h2>
            <form onSubmit={addZone} className="grid grid-cols-2 gap-2.5">
              <input
                type="text"
                required
                value={zArea}
                onChange={(e) => setZArea(e.target.value)}
                placeholder="Area name"
                className="rounded-lg border border-[#291B12]/15 bg-[#FFFBF5] px-3 py-2 text-xs"
              />
              <input
                type="text"
                required
                maxLength={6}
                value={zPin}
                onChange={(e) => setZPin(e.target.value.replace(/\D/g, ''))}
                placeholder="Pincode (5331xx)"
                className="rounded-lg border border-[#291B12]/15 bg-[#FFFBF5] px-3 py-2 text-xs tabular-nums"
              />
              <input
                type="number"
                min={0}
                value={zFee}
                onChange={(e) => setZFee(e.target.value)}
                placeholder="Fee ₹"
                className="rounded-lg border border-[#291B12]/15 bg-[#FFFBF5] px-3 py-2 text-xs tabular-nums"
              />
              <input
                type="number"
                min={0}
                value={zMin}
                onChange={(e) => setZMin(e.target.value)}
                placeholder="Min order ₹"
                className="rounded-lg border border-[#291B12]/15 bg-[#FFFBF5] px-3 py-2 text-xs tabular-nums"
              />
              <input
                type="text"
                value={zEta}
                onChange={(e) => setZEta(e.target.value)}
                placeholder="ETA (e.g. 30–40 mins)"
                className="rounded-lg border border-[#291B12]/15 bg-[#FFFBF5] px-3 py-2 text-xs"
              />
              <button
                type="submit"
                className="rounded-lg bg-[#D97706] py-2 text-xs font-semibold text-white hover:bg-[#B45309] cursor-pointer"
              >
                Add Zone
              </button>
            </form>

            <div className="divide-y divide-[#291B12]/10">
              {zones.map((z) => (
                <div key={z.id} className="flex items-center justify-between gap-3 py-3">
                  <div>
                    <p className="text-sm font-semibold text-[#291B12]">
                      {z.areaName}{' '}
                      <span className="text-xs font-normal text-[#6B5344] tabular-nums">
                        ({z.pincode})
                      </span>
                    </p>
                    <p className="text-xs text-[#6B5344] tabular-nums">
                      Fee {z.deliveryFee === 0 ? 'Free' : `₹${z.deliveryFee}`} · Min ₹
                      {z.minOrderValue} · {z.etaMinutes}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => toggleZone(z)}
                    className={`text-xs font-semibold px-2.5 py-1 rounded-md cursor-pointer ${
                      z.active
                        ? 'bg-[#15803D]/12 text-[#15803D]'
                        : 'bg-[#291B12]/10 text-[#6B5344]'
                    }`}
                  >
                    {z.active ? 'Open' : 'Paused'}
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Tab: Analytics */}
      {tab === 'analytics' && analytics && (
        <div className="mt-6 grid gap-6 lg:grid-cols-2">
          <div className="rounded-2xl border border-[#291B12]/10 bg-white p-6">
            <h2 className="font-display text-xl font-semibold text-[#291B12]">
              Revenue by Category
            </h2>
            <p className="mt-1 text-xs text-[#6B5344]">
              Sweets vs. Juice Bar vs. Bakery vs. Snacks & Namkeens
            </p>
            <div className="mt-5 space-y-4">
              {analytics.categoryBreakdown.map((item) => (
                <div key={item.group}>
                  <div className="flex items-center justify-between text-sm mb-1.5">
                    <span className="font-medium text-[#291B12]">{item.group}</span>
                    <span className="tabular-nums text-[#6B5344]">
                      <strong className="text-[#291B12]">
                        {formatINR(item.revenue)}
                      </strong>{' '}
                      ({item.percentage}%)
                    </span>
                  </div>
                  <div className="h-2.5 w-full rounded-full bg-[#F7EFE2] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[#D97706]"
                      style={{ width: `${Math.max(4, item.percentage)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-[#291B12]/10 bg-white p-6">
            <h2 className="font-display text-xl font-semibold text-[#291B12]">
              Peak Order Hours
            </h2>
            <p className="mt-1 text-xs text-[#6B5344]">
              Evening tea & sweet box rush between 4 PM and 8 PM
            </p>
            <div className="mt-6 grid grid-cols-6 gap-2.5 items-end h-44">
              {analytics.peakHours.map((slot) => {
                const heightPct = Math.max(12, Math.round((slot.orders / maxHourOrders) * 100));
                return (
                  <div key={slot.hourLabel} className="flex flex-col items-center h-full justify-end">
                    <span className="text-[11px] font-semibold text-[#291B12] tabular-nums mb-1">
                      {slot.orders}
                    </span>
                    <div
                      className="w-full rounded-t-md bg-[#D97706]/85 transition-all"
                      style={{ height: `${heightPct}%` }}
                      title={`${slot.hourLabel}: ${slot.orders} orders (${formatINR(slot.revenue)})`}
                    />
                    <span className="mt-2 text-[10px] text-[#6B5344] text-center leading-tight">
                      {slot.hourLabel.split('–')[0].trim()}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="lg:col-span-2 rounded-2xl border border-[#291B12]/10 bg-white p-6">
            <h2 className="font-display text-xl font-semibold text-[#291B12] mb-4">
              Top-Selling Items
            </h2>
            <div className="divide-y divide-[#291B12]/10">
              {analytics.topProducts.map((p, idx) => (
                <div
                  key={p.name}
                  className="flex items-center justify-between py-3 text-sm"
                >
                  <span className="font-medium text-[#291B12]">
                    {idx + 1}. {p.name}
                  </span>
                  <div className="flex items-center gap-6 tabular-nums">
                    <span className="text-xs text-[#6B5344]">{p.quantity} sold</span>
                    <span className="font-bold text-[#291B12]">
                      {formatINR(p.revenue)}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
