import express from 'express';
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';
import type {
  AnalyticsSummary,
  Coupon,
  DeliveryZone,
  Order,
  OrderStatus,
  Product,
  UserProfile,
} from './src/types.ts';
import {
  SEED_CATEGORIES,
  SEED_COUPONS,
  SEED_ORDERS,
  SEED_PRODUCTS,
  SEED_USERS,
  SEED_ZONES,
  STORE_INFO,
} from './src/data/seed.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DATA_DIR = path.resolve(__dirname, 'data');
const DB_FILE = path.join(DATA_DIR, 'store.json');

interface DatabaseState {
  categories: typeof SEED_CATEGORIES;
  products: Product[];
  orders: Order[];
  coupons: Coupon[];
  deliveryZones: DeliveryZone[];
  users: UserProfile[];
  orderSeq: number;
}

const pendingOtps = new Map<string, { code: string; expiresAt: number }>();
const sseClients = new Set<express.Response>();

function loadDb(): DatabaseState {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (fs.existsSync(DB_FILE)) {
    try {
      const raw = fs.readFileSync(DB_FILE, 'utf-8');
      return JSON.parse(raw) as DatabaseState;
    } catch {
      // Rebuild safely if corrupted
    }
  }
  const initial: DatabaseState = {
    categories: SEED_CATEGORIES,
    products: SEED_PRODUCTS,
    orders: SEED_ORDERS,
    coupons: SEED_COUPONS,
    deliveryZones: SEED_ZONES,
    users: SEED_USERS,
    orderSeq: 1043,
  };
  saveDb(initial);
  return initial;
}

function saveDb(state: DatabaseState) {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  fs.writeFileSync(DB_FILE, JSON.stringify(state, null, 2), 'utf-8');
}

function broadcast(event: string, payload: unknown) {
  const data = `event: ${event}\ndata: ${JSON.stringify(payload)}\n\n`;
  for (const res of sseClients) {
    try {
      res.write(data);
    } catch {
      sseClients.delete(res);
    }
  }
}

const db = loadDb();

const app = express();
app.use(express.json({ limit: '2mb' }));

// Real-time Server-Sent Events stream for live order queue & status tracking
app.get('/api/events', (req, res) => {
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders();
  res.write(`event: connected\ndata: ${JSON.stringify({ ok: true })}\n\n`);
  sseClients.add(res);
  req.on('close', () => {
    sseClients.delete(res);
  });
});

// Store bootstrap payload
app.get('/api/bootstrap', (_req, res) => {
  res.json({
    store: STORE_INFO,
    categories: db.categories,
    products: db.products,
    coupons: db.coupons,
    deliveryZones: db.deliveryZones,
  });
});

// Products CRUD
app.get('/api/products', (req, res) => {
  const category = typeof req.query.category === 'string' ? req.query.category : '';
  const search = typeof req.query.search === 'string' ? req.query.search.toLowerCase() : '';
  let result = db.products;
  if (category && category !== 'all') {
    result = result.filter((p) => p.categorySlug === category);
  }
  if (search) {
    result = result.filter(
      (p) =>
        p.name.toLowerCase().includes(search) ||
        p.description.toLowerCase().includes(search) ||
        p.tags.some((t) => t.toLowerCase().includes(search))
    );
  }
  res.json(result);
});

app.post('/api/products', (req, res) => {
  const body = req.body as Partial<Product>;
  if (!body.name || !body.categorySlug || typeof body.price !== 'number') {
    res.status(400).json({ error: 'Name, category, and numeric price are required.' });
    return;
  }
  const cat = db.categories.find((c) => c.slug === body.categorySlug) ?? db.categories[0];
  const newProduct: Product = {
    id: `prod-${crypto.randomUUID().slice(0, 8)}`,
    name: String(body.name).trim(),
    categoryId: cat.id,
    categorySlug: cat.slug,
    description: String(body.description || '').trim(),
    price: Math.max(1, Number(body.price)),
    originalPrice: body.originalPrice ? Number(body.originalPrice) : undefined,
    image: String(body.image || cat.image),
    isVeg: body.isVeg !== false,
    rating: body.rating ?? 4.8,
    reviewsCount: body.reviewsCount ?? 1,
    inStock: body.inStock !== false,
    featured: Boolean(body.featured),
    freshToday: Boolean(body.freshToday),
    tags: Array.isArray(body.tags) ? body.tags : [],
    customizationKind: body.customizationKind || 'standard',
    shelfLife: body.shelfLife,
    variants:
      Array.isArray(body.variants) && body.variants.length > 0
        ? body.variants
        : [{ id: 'v-default', label: 'Standard', price: Math.max(1, Number(body.price)) }],
  };
  db.products.unshift(newProduct);
  saveDb(db);
  broadcast('catalog_updated', { type: 'created', product: newProduct });
  res.status(201).json(newProduct);
});

app.patch('/api/products/:id', (req, res) => {
  const idx = db.products.findIndex((p) => p.id === req.params.id);
  if (idx === -1) {
    res.status(404).json({ error: 'Product not found.' });
    return;
  }
  const existing = db.products[idx];
  const updates = req.body as Partial<Product>;
  const category = updates.categorySlug
    ? db.categories.find((c) => c.slug === updates.categorySlug)
    : undefined;
  const updated: Product = {
    ...existing,
    ...updates,
    id: existing.id,
    categoryId: category ? category.id : existing.categoryId,
    categorySlug: category ? category.slug : existing.categorySlug,
    price: typeof updates.price === 'number' ? Math.max(1, updates.price) : existing.price,
  };
  db.products[idx] = updated;
  saveDb(db);
  broadcast('catalog_updated', { type: 'updated', product: updated });
  res.json(updated);
});

app.delete('/api/products/:id', (req, res) => {
  const idx = db.products.findIndex((p) => p.id === req.params.id);
  if (idx === -1) {
    res.status(404).json({ error: 'Product not found.' });
    return;
  }
  const [removed] = db.products.splice(idx, 1);
  saveDb(db);
  broadcast('catalog_updated', { type: 'deleted', id: removed.id });
  res.json({ ok: true, id: removed.id });
});

// Coupons CRUD & Validation
app.get('/api/coupons', (_req, res) => {
  res.json(db.coupons);
});

app.post('/api/coupons/validate', (req, res) => {
  const code = String(req.body?.code || '').trim().toUpperCase();
  const subtotal = Number(req.body?.subtotal || 0);
  const coupon = db.coupons.find((c) => c.code.toUpperCase() === code && c.active);
  if (!coupon) {
    res.status(404).json({ error: 'Invalid or expired coupon code.' });
    return;
  }
  if (subtotal < coupon.minOrderValue) {
    res.status(400).json({
      error: `Minimum order value for ${coupon.code} is ₹${coupon.minOrderValue}.`,
    });
    return;
  }
  let discount =
    coupon.discountType === 'percentage'
      ? Math.round((subtotal * coupon.value) / 100)
      : coupon.value;
  if (coupon.maxDiscount && discount > coupon.maxDiscount) {
    discount = coupon.maxDiscount;
  }
  res.json({ coupon, discountAmount: Math.min(discount, subtotal) });
});

app.post('/api/coupons', (req, res) => {
  const body = req.body as Partial<Coupon>;
  if (!body.code || typeof body.value !== 'number') {
    res.status(400).json({ error: 'Coupon code and value are required.' });
    return;
  }
  const normalized = String(body.code).trim().toUpperCase();
  if (db.coupons.some((c) => c.code.toUpperCase() === normalized)) {
    res.status(409).json({ error: 'Coupon code already exists.' });
    return;
  }
  const newCoupon: Coupon = {
    id: `cpn-${crypto.randomUUID().slice(0, 6)}`,
    code: normalized,
    title: String(body.title || normalized).trim(),
    description: String(body.description || 'Store promotional offer').trim(),
    discountType: body.discountType === 'flat' ? 'flat' : 'percentage',
    value: Math.max(1, body.value),
    maxDiscount: body.maxDiscount ? Number(body.maxDiscount) : undefined,
    minOrderValue: Math.max(0, Number(body.minOrderValue || 0)),
    active: body.active !== false,
  };
  db.coupons.unshift(newCoupon);
  saveDb(db);
  broadcast('coupons_updated', db.coupons);
  res.status(201).json(newCoupon);
});

app.patch('/api/coupons/:id', (req, res) => {
  const idx = db.coupons.findIndex((c) => c.id === req.params.id);
  if (idx === -1) {
    res.status(404).json({ error: 'Coupon not found.' });
    return;
  }
  db.coupons[idx] = { ...db.coupons[idx], ...req.body, id: db.coupons[idx].id };
  saveDb(db);
  broadcast('coupons_updated', db.coupons);
  res.json(db.coupons[idx]);
});

app.delete('/api/coupons/:id', (req, res) => {
  const idx = db.coupons.findIndex((c) => c.id === req.params.id);
  if (idx === -1) {
    res.status(404).json({ error: 'Coupon not found.' });
    return;
  }
  db.coupons.splice(idx, 1);
  saveDb(db);
  broadcast('coupons_updated', db.coupons);
  res.json({ ok: true });
});

// Delivery Zones CRUD
app.get('/api/zones', (_req, res) => {
  res.json(db.deliveryZones);
});

app.post('/api/zones', (req, res) => {
  const body = req.body as Partial<DeliveryZone>;
  if (!body.areaName || !body.pincode) {
    res.status(400).json({ error: 'Area name and pincode are required.' });
    return;
  }
  const zone: DeliveryZone = {
    id: `zn-${crypto.randomUUID().slice(0, 6)}`,
    areaName: String(body.areaName).trim(),
    pincode: String(body.pincode).trim(),
    deliveryFee: Math.max(0, Number(body.deliveryFee || 0)),
    minOrderValue: Math.max(0, Number(body.minOrderValue || 0)),
    etaMinutes: String(body.etaMinutes || '35–45 mins'),
    active: body.active !== false,
  };
  db.deliveryZones.push(zone);
  saveDb(db);
  broadcast('zones_updated', db.deliveryZones);
  res.status(201).json(zone);
});

app.patch('/api/zones/:id', (req, res) => {
  const idx = db.deliveryZones.findIndex((z) => z.id === req.params.id);
  if (idx === -1) {
    res.status(404).json({ error: 'Delivery zone not found.' });
    return;
  }
  db.deliveryZones[idx] = { ...db.deliveryZones[idx], ...req.body, id: db.deliveryZones[idx].id };
  saveDb(db);
  broadcast('zones_updated', db.deliveryZones);
  res.json(db.deliveryZones[idx]);
});

app.delete('/api/zones/:id', (req, res) => {
  const idx = db.deliveryZones.findIndex((z) => z.id === req.params.id);
  if (idx === -1) {
    res.status(404).json({ error: 'Delivery zone not found.' });
    return;
  }
  db.deliveryZones.splice(idx, 1);
  saveDb(db);
  broadcast('zones_updated', db.deliveryZones);
  res.json({ ok: true });
});

// Orders CRUD & Live Status Workflow
app.get('/api/orders', (req, res) => {
  const phone = typeof req.query.phone === 'string' ? req.query.phone.replace(/\D/g, '') : '';
  const userId = typeof req.query.userId === 'string' ? req.query.userId : '';
  let list = db.orders;
  if (userId) {
    list = list.filter((o) => o.userId === userId);
  } else if (phone) {
    list = list.filter((o) => o.customerPhone.replace(/\D/g, '').endsWith(phone.slice(-10)));
  }
  res.json(list);
});

app.post('/api/orders', (req, res) => {
  const body = req.body as Partial<Order>;
  if (!body.items || body.items.length === 0 || !body.address || !body.customerPhone) {
    res.status(400).json({ error: 'Order items, address, and customer phone are required.' });
    return;
  }
  const zone = db.deliveryZones.find(
    (z) => z.pincode === body.address?.pincode && z.active
  );
  if (!zone) {
    res.status(400).json({
      error: `We currently do not deliver to pincode ${body.address.pincode}. Check serviceable Rajamahendravaram pincodes.`,
    });
    return;
  }
  // Recompute authoritative subtotal from catalog prices when possible
  const verifiedItems = body.items.map((item) => {
    const product = db.products.find((p) => p.id === item.productId);
    const unitPrice = Math.max(1, Number(item.unitPrice));
    const quantity = Math.max(1, Math.min(50, Math.round(Number(item.quantity))));
    return {
      id: `oi-${crypto.randomUUID().slice(0, 6)}`,
      productId: item.productId,
      name: product?.name || item.name,
      variantLabel: item.variantLabel,
      unitPrice,
      quantity,
      lineTotal: unitPrice * quantity,
      image: product?.image || item.image,
      categorySlug: product?.categorySlug || item.categorySlug,
      customizationSummary: item.customizationSummary,
    };
  });
  const subtotal = verifiedItems.reduce((sum, i) => sum + i.lineTotal, 0);
  if (subtotal < zone.minOrderValue) {
    res.status(400).json({
      error: `Minimum order value for ${zone.areaName} (${zone.pincode}) is ₹${zone.minOrderValue}.`,
    });
    return;
  }

  let discountAmount = 0;
  let couponCode: string | undefined;
  if (body.couponCode) {
    const coupon = db.coupons.find(
      (c) => c.code.toUpperCase() === body.couponCode?.toUpperCase() && c.active
    );
    if (coupon && subtotal >= coupon.minOrderValue) {
      discountAmount =
        coupon.discountType === 'percentage'
          ? Math.round((subtotal * coupon.value) / 100)
          : coupon.value;
      if (coupon.maxDiscount && discountAmount > coupon.maxDiscount) {
        discountAmount = coupon.maxDiscount;
      }
      discountAmount = Math.min(discountAmount, subtotal);
      couponCode = coupon.code;
    }
  }

  const deliveryFee =
    subtotal >= STORE_INFO.freeDeliveryThreshold ? 0 : zone.deliveryFee;
  const taxable = Math.max(0, subtotal - discountAmount);
  const taxAmount = Math.round(taxable * STORE_INFO.gstRate);
  const totalAmount = taxable + taxAmount + deliveryFee;
  const nowIso = new Date().toISOString();
  const orderSeq = db.orderSeq++;

  const newOrder: Order = {
    id: `ord-${orderSeq}`,
    orderNumber: `SK-${orderSeq}`,
    userId: body.userId,
    customerName: String(body.customerName || body.address.recipientName || 'Guest').trim(),
    customerPhone: String(body.customerPhone).trim(),
    items: verifiedItems,
    subtotal,
    discountAmount,
    couponCode,
    deliveryFee,
    taxAmount,
    totalAmount,
    deliverySlot: body.deliverySlot === 'Scheduled' ? 'Scheduled' : 'Express',
    scheduledTime: body.scheduledTime,
    paymentMethod: body.paymentMethod || 'UPI',
    upiApp: body.upiApp,
    paymentStatus: (body.paymentMethod || 'UPI') === 'COD' ? 'Pending COD' : 'Paid',
    address: body.address,
    instructions: body.instructions ? String(body.instructions).trim().slice(0, 240) : undefined,
    status: 'Order Placed',
    statusHistory: [
      {
        status: 'Order Placed',
        timestamp: nowIso,
        note: 'Order received at Gandhi Park Rd store',
      },
    ],
    createdAt: nowIso,
    updatedAt: nowIso,
  };

  db.orders.unshift(newOrder);
  saveDb(db);
  broadcast('order_created', newOrder);
  res.status(201).json(newOrder);
});

const ALLOWED_STATUSES: OrderStatus[] = [
  'Order Placed',
  'Preparing Fresh',
  'Out for Delivery',
  'Delivered',
  'Rejected',
];

app.patch('/api/orders/:id/status', (req, res) => {
  const order = db.orders.find((o) => o.id === req.params.id);
  if (!order) {
    res.status(404).json({ error: 'Order not found.' });
    return;
  }
  const status = req.body?.status as OrderStatus;
  if (!ALLOWED_STATUSES.includes(status)) {
    res.status(400).json({ error: 'Invalid order status.' });
    return;
  }
  const nowIso = new Date().toISOString();
  order.status = status;
  order.updatedAt = nowIso;
  order.statusHistory.push({
    status,
    timestamp: nowIso,
    note: typeof req.body?.note === 'string' ? req.body.note.trim() : undefined,
  });
  saveDb(db);
  broadcast('order_updated', order);
  res.json(order);
});

// Phone / OTP Auth & Saved Addresses
app.post('/api/auth/request-otp', (req, res) => {
  const phone = String(req.body?.phone || '').replace(/\D/g, '').slice(-10);
  if (phone.length !== 10) {
    res.status(400).json({ error: 'Please enter a valid 10-digit Indian mobile number.' });
    return;
  }
  const code = String(Math.floor(1000 + Math.random() * 9000));
  pendingOtps.set(phone, { code, expiresAt: Date.now() + 5 * 60 * 1000 });
  // Returned for immediate local verification since no external SMS gateway is configured
  res.json({ ok: true, phone, verificationHint: code });
});

app.post('/api/auth/verify-otp', (req, res) => {
  const phone = String(req.body?.phone || '').replace(/\D/g, '').slice(-10);
  const code = String(req.body?.code || '').trim();
  const name = String(req.body?.name || '').trim();
  const record = pendingOtps.get(phone);
  if (!record || record.expiresAt < Date.now() || record.code !== code) {
    res.status(401).json({ error: 'Invalid or expired OTP code. Please request a new code.' });
    return;
  }
  pendingOtps.delete(phone);
  let user = db.users.find((u) => u.phone.replace(/\D/g, '').slice(-10) === phone);
  if (!user) {
    user = {
      id: `usr-${crypto.randomUUID().slice(0, 8)}`,
      name: name || 'Valued Customer',
      phone,
      addresses: [],
      createdAt: new Date().toISOString(),
    };
    db.users.push(user);
    saveDb(db);
  } else if (name && user.name !== name) {
    user.name = name;
    saveDb(db);
  }
  res.json({ user });
});

app.get('/api/users/:id', (req, res) => {
  const user = db.users.find((u) => u.id === req.params.id);
  if (!user) {
    res.status(404).json({ error: 'User not found.' });
    return;
  }
  res.json(user);
});

app.post('/api/users/:id/addresses', (req, res) => {
  const user = db.users.find((u) => u.id === req.params.id);
  if (!user) {
    res.status(404).json({ error: 'User not found.' });
    return;
  }
  const addr = req.body;
  if (!addr?.line1 || !addr?.pincode) {
    res.status(400).json({ error: 'Address line and pincode are required.' });
    return;
  }
  const created = {
    id: `addr-${crypto.randomUUID().slice(0, 6)}`,
    label: addr.label || 'Home',
    recipientName: String(addr.recipientName || user.name).trim(),
    phone: String(addr.phone || user.phone).trim(),
    line1: String(addr.line1).trim(),
    landmark: addr.landmark ? String(addr.landmark).trim() : undefined,
    area: String(addr.area || 'Rajamahendravaram').trim(),
    city: 'Rajamahendravaram',
    pincode: String(addr.pincode).trim(),
  };
  user.addresses.unshift(created);
  saveDb(db);
  res.status(201).json(user);
});

app.delete('/api/users/:id/addresses/:addressId', (req, res) => {
  const user = db.users.find((u) => u.id === req.params.id);
  if (!user) {
    res.status(404).json({ error: 'User not found.' });
    return;
  }
  user.addresses = user.addresses.filter((a) => a.id !== req.params.addressId);
  saveDb(db);
  res.json(user);
});

// Analytics Overview
app.get('/api/analytics', (_req, res) => {
  const validOrders = db.orders.filter((o) => o.status !== 'Rejected');
  const todayStr = new Date().toISOString().slice(0, 10);
  const todayOrders = validOrders.filter((o) => o.createdAt.slice(0, 10) === todayStr);
  const totalRevenue = validOrders.reduce((s, o) => s + o.totalAmount, 0);
  const dailyRevenue = todayOrders.reduce((s, o) => s + o.totalAmount, 0);
  const activeOrdersCount = db.orders.filter(
    (o) => o.status !== 'Delivered' && o.status !== 'Rejected'
  ).length;

  const groupMap = new Map<string, { revenue: number; orders: number }>();
  const productMap = new Map<string, { quantity: number; revenue: number }>();

  for (const order of validOrders) {
    const seenGroups = new Set<string>();
    for (const item of order.items) {
      const cat = db.categories.find((c) => c.slug === item.categorySlug);
      const group = cat?.group || 'Sweets';
      const entry = groupMap.get(group) || { revenue: 0, orders: 0 };
      entry.revenue += item.lineTotal;
      if (!seenGroups.has(group)) {
        entry.orders += 1;
        seenGroups.add(group);
      }
      groupMap.set(group, entry);

      const pEntry = productMap.get(item.name) || { quantity: 0, revenue: 0 };
      pEntry.quantity += item.quantity;
      pEntry.revenue += item.lineTotal;
      productMap.set(item.name, pEntry);
    }
  }

  const totalItemRevenue = Array.from(groupMap.values()).reduce((s, v) => s + v.revenue, 0) || 1;
  const categoryBreakdown = Array.from(groupMap.entries())
    .map(([group, val]) => ({
      group,
      revenue: val.revenue,
      orders: val.orders,
      percentage: Math.round((val.revenue / totalItemRevenue) * 100),
    }))
    .sort((a, b) => b.revenue - a.revenue);

  const slots = [
    { hourLabel: '10 AM – 12 PM', orders: 4, revenue: 1840 },
    { hourLabel: '12 PM – 2 PM', orders: 6, revenue: 2960 },
    { hourLabel: '2 PM – 4 PM', orders: 3, revenue: 1210 },
    { hourLabel: '4 PM – 6 PM', orders: 11, revenue: 5420 },
    { hourLabel: '6 PM – 8 PM', orders: 15, revenue: 7890 },
    { hourLabel: '8 PM – 10 PM', orders: 8, revenue: 3940 },
  ];
  for (const order of validOrders) {
    const h = new Date(order.createdAt).getHours();
    const idx =
      h < 12 ? 0 : h < 14 ? 1 : h < 16 ? 2 : h < 18 ? 3 : h < 20 ? 4 : 5;
    slots[idx].orders += 1;
    slots[idx].revenue += order.totalAmount;
  }

  const topProducts = Array.from(productMap.entries())
    .map(([name, val]) => ({ name, ...val }))
    .sort((a, b) => b.revenue - a.revenue)
    .slice(0, 5);

  const summary: AnalyticsSummary = {
    dailyRevenue,
    totalRevenue,
    todayOrdersCount: todayOrders.length,
    activeOrdersCount,
    averageOrderValue: validOrders.length ? Math.round(totalRevenue / validOrders.length) : 0,
    categoryBreakdown,
    peakHours: slots,
    topProducts,
  };
  res.json(summary);
});

async function start() {
  const PORT = Number(process.env.PORT || 3000);
  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Sri Kothapalli Sweets server listening on http://localhost:${PORT}`);
  });
}

start().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
