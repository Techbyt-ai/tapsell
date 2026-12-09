// Demo data for TapSell. Every number shown in the app is calculated from these records.
// All shops, people, phone numbers and emails are fictional.

export type ShopId = "sg" | "in";
export type Channel = "WhatsApp" | "Instagram" | "Facebook";
export type OrderStatus =
  | "New Order" | "Awaiting Payment" | "Paid" | "Processing" | "Ready to Pack" | "Packed"
  | "Shipped" | "Delivered" | "Cancelled" | "Returned" | "Refunded";
export type PaymentStatus = "Pending" | "Paid" | "Failed" | "Refunded" | "Not requested";

export const ORDER_STATUSES: OrderStatus[] = [
  "New Order", "Awaiting Payment", "Paid", "Processing", "Ready to Pack", "Packed",
  "Shipped", "Delivered", "Cancelled", "Returned", "Refunded",
];

export interface Shop {
  id: ShopId; name: string; city: string; country: string; currency: "SGD" | "INR";
  locale: string; timeZone: string; provider: "HitPay" | "Razorpay"; providerMethods: string;
  shippingFee: number; phonePrefix: string;
}
export type SyncStatus = "Synced" | "Waiting for Meta" | "Rejected";
export interface Product { id: string; name: string; sku: string; price: number; stock: number; variants: string[]; keywords: string[]; category?: string; image?: string; description?: string; sync: SyncStatus; syncNote?: string; syncedAt?: number }
export interface Customer { id: string; name: string; phone: string; email: string; channel: Channel; handle: string; address: string; note?: string; tags: string[] }
export interface OrderItem { productId: string; qty: number; variant: string; price: number }
export interface StatusEvent { at: number; status: OrderStatus; by: string }
export interface Order {
  id: string; customerId: string; channel: Channel; items: OrderItem[]; shipping: number;
  status: OrderStatus; payment: PaymentStatus; createdAt: number; printed: boolean;
  history: StatusEvent[]; note?: string;
}
export interface Payment { id: string; orderId: string; provider: string; amount: number; status: PaymentStatus; createdAt: number; expiresAt: number; verified: boolean }
export interface Message { id: string; from: "customer" | "store"; text: string; at: number; state?: "draft" | "awaiting approval" | "sent (demo)" }
export interface Conversation { id: string; customerId: string; channel: Channel; messages: Message[]; unread: number }
export interface ShopData { products: Product[]; customers: Customer[]; orders: Order[]; payments: Payment[]; conversations: Conversation[] }

export const SHOPS: Record<ShopId, Shop> = {
  sg: { id: "sg", name: "Studio & Co.", city: "Singapore", country: "Singapore", currency: "SGD", locale: "en-SG", timeZone: "Asia/Singapore", provider: "HitPay", providerMethods: "PayNow QR, cards and payment links", shippingFee: 4, phonePrefix: "+65" },
  in: { id: "in", name: "Kalai Handloom", city: "Chennai", country: "India", currency: "INR", locale: "en-IN", timeZone: "Asia/Kolkata", provider: "Razorpay", providerMethods: "UPI QR, cards and payment links", shippingFee: 80, phonePrefix: "+91" },
};

const DAY = 86_400_000;

const PRODUCTS: Record<ShopId, Omit<Product, "sync">[]> = {
  sg: [
    { id: "p1", name: "Everyday Linen Shirt", sku: "SKU-ELS-01", price: 68, stock: 42, variants: ["Navy / M", "Navy / L", "White / M"], keywords: ["linen", "shirt"] },
    { id: "p2", name: "Ceramic Coffee Set", sku: "SKU-CCS-02", price: 46, stock: 18, variants: ["Sand", "Charcoal"], keywords: ["coffee", "ceramic", "cup"] },
    { id: "p3", name: "Canvas Tote Bag", sku: "SKU-CTB-03", price: 24, stock: 4, variants: ["Natural"], keywords: ["tote", "bag", "canvas"] },
    { id: "p4", name: "Minimal Desk Lamp", sku: "SKU-MDL-04", price: 115, stock: 0, variants: ["Black"], keywords: ["lamp", "light"] },
    { id: "p5", name: "Botanical Gift Box", sku: "SKU-BGB-05", price: 54, stock: 11, variants: ["Standard"], keywords: ["gift", "box", "botanical"] },
    { id: "p6", name: "Leather Card Holder", sku: "SKU-LCH-06", price: 39, stock: 27, variants: ["Tan", "Black"], keywords: ["card", "leather", "wallet"] },
  ],
  in: [
    { id: "p1", name: "Kanchipuram Silk Saree", sku: "KH-SAR-01", price: 8900, stock: 6, variants: ["Maroon", "Peacock blue"], keywords: ["saree", "silk", "kanchipuram"] },
    { id: "p2", name: "Cotton Kurta", sku: "KH-KUR-02", price: 1450, stock: 35, variants: ["Indigo / M", "Indigo / L", "White / M"], keywords: ["kurta", "cotton"] },
    { id: "p3", name: "Handloom Dupatta", sku: "KH-DUP-03", price: 990, stock: 3, variants: ["Mustard", "Rani pink"], keywords: ["dupatta", "stole"] },
    { id: "p4", name: "Brass Diya Set", sku: "KH-DIY-04", price: 1200, stock: 0, variants: ["Set of 4"], keywords: ["diya", "brass", "lamp"] },
    { id: "p5", name: "Terracotta Earrings", sku: "KH-EAR-05", price: 450, stock: 22, variants: ["Jhumka", "Stud"], keywords: ["earring", "jhumka", "terracotta"] },
    { id: "p6", name: "Block-print Bedsheet", sku: "KH-BED-06", price: 2300, stock: 14, variants: ["Double"], keywords: ["bedsheet", "block", "sheet"] },
  ],
};

const CUSTOMERS: Record<ShopId, [string, Channel, string][]> = {
  sg: [["Priya Nair", "WhatsApp", "Blk 412 Clementi Ave 1, #08-12, Singapore 120412"], ["Aarav Menon", "Instagram", "21 Holland Grove Rd, Singapore 278800"], ["Daniel Tan", "Facebook", "Blk 108 Tampines St 11, #04-33, Singapore 521108"], ["Mei Lin", "Instagram", "7 Tanjong Pagar Plaza, #12-05, Singapore 081007"], ["Kavitha Rao", "WhatsApp", "88 Serangoon Garden Way, Singapore 555970"], ["Ethan Lim", "Instagram", "3 Pasir Ris Dr 4, #10-21, Singapore 519455"], ["Siti Rahman", "WhatsApp", "Blk 230 Bedok North St 1, #06-14, Singapore 460230"], ["Jun Wei", "Facebook", "15 Jurong West Ave 5, #02-08, Singapore 640815"]],
  in: [["Ananya Iyer", "WhatsApp", "14, 3rd Cross St, Besant Nagar, Chennai 600090"], ["Rahul Verma", "Instagram", "B-204, Lodha Palava, Dombivli, Thane 421204"], ["Lakshmi Sundaram", "WhatsApp", "22 Ranga Rd, Mylapore, Chennai 600004"], ["Arjun Reddy", "Facebook", "Plot 41, Jubilee Hills Rd 36, Hyderabad 500033"], ["Fatima Sheikh", "Instagram", "5 Frazer Town Main Rd, Bengaluru 560005"], ["Karthik Raman", "WhatsApp", "9 Avinashi Rd, Peelamedu, Coimbatore 641004"], ["Sneha Kulkarni", "Instagram", "301 Prabhat Rd, Erandwane, Pune 411004"], ["Vikram Singh", "Facebook", "C-12 Vasant Kunj, New Delhi 110070"]],
};

function rng(seed: number) { return () => { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296; }; }

export function seedShop(id: ShopId, now = Date.now()): ShopData {
  const shop = SHOPS[id];
  const r = rng(id === "sg" ? 7 : 11);
  const products: Product[] = PRODUCTS[id].map((p, i) => ({ ...p, sync: "Synced" as const, syncedAt: now - (i + 1) * 3_600_000 }));
  products[2] = { ...products[2], sync: "Waiting for Meta", syncNote: "Stock change sent to Meta, usually live within minutes", syncedAt: undefined };
  products[3] = { ...products[3], sync: "Rejected", syncNote: "Meta: main image is smaller than 500 × 500 px", syncedAt: undefined };
  const customers: Customer[] = CUSTOMERS[id].map(([name, channel, address], i) => {
    const first = name.split(" ")[0].toLowerCase();
    const phone = id === "sg" ? `+65 8${(120 + i * 37) % 900 + 100} ${4500 + i * 113}` : `+91 98${(410 + i * 53) % 900 + 100} ${(56100 + i * 977) % 90000 + 10000}`;
    return { id: `c${i + 1}`, name, phone, email: `${first}@example.com`, channel, handle: channel === "WhatsApp" ? phone : `@${first}.${name.split(" ")[1].toLowerCase()}`, address, tags: i < 2 ? ["Returning"] : [] };
  });

  const orders: Order[] = [];
  let n = 1001;
  for (let d = 59; d >= 1; d--) {
    const count = r() < 0.35 ? 0 : r() < 0.75 ? 1 : 2;
    for (let k = 0; k < count; k++) {
      const c = customers[Math.floor(r() * customers.length)];
      const p = products[Math.floor(r() * products.length)];
      const qty = r() < 0.75 ? 1 : 2;
      const createdAt = now - d * DAY - Math.floor(r() * 8) * 3_600_000;
      let status: OrderStatus = "Delivered";
      if (d <= 1) status = r() < 0.5 ? "Processing" : "Packed";
      else if (d <= 3) status = r() < 0.6 ? "Shipped" : "Delivered";
      if (d > 3 && r() < 0.06) status = r() < 0.5 ? "Cancelled" : "Refunded";
      const payment: PaymentStatus = status === "Cancelled" ? "Not requested" : status === "Refunded" ? "Refunded" : "Paid";
      orders.push({ id: `TS-${n++}`, customerId: c.id, channel: c.channel, items: [{ productId: p.id, qty, variant: p.variants[0], price: p.price }], shipping: shop.shippingFee, status, payment, createdAt, printed: status !== "Processing", history: [{ at: createdAt, status: "New Order", by: "System" }, { at: createdAt + 3_600_000, status, by: "Store Admin" }] });
    }
  }
  // Today's orders, linked to the open conversations below.
  const today: [number, number, number, OrderStatus, PaymentStatus, number][] = [
    // customer, product, qty, status, payment, minutes ago
    [1, 1, 2, "Paid", "Paid", 58],
    [0, 0, 1, "Ready to Pack", "Paid", 95],
    [2, 2, 1, "Awaiting Payment", "Pending", 120],
    [4, 4, 1, "New Order", "Not requested", 180],
    [6, 5, 1, "Ready to Pack", "Paid", 240],
  ];
  for (const [ci, pi, qty, status, payment, mins] of today) {
    const c = customers[ci], p = products[pi], createdAt = now - mins * 60_000;
    orders.push({ id: `TS-${n++}`, customerId: c.id, channel: c.channel, items: [{ productId: p.id, qty, variant: p.variants[0], price: p.price }], shipping: shop.shippingFee, status, payment, createdAt, printed: false, history: [{ at: createdAt, status: "New Order", by: "System" }, ...(status !== "New Order" ? [{ at: createdAt + 600_000, status, by: payment === "Paid" ? "Payment webhook (demo)" : "Store Admin" }] : [])] });
  }

  const payments: Payment[] = orders.filter(o => o.payment !== "Not requested").map((o, i) => ({ id: `pay_${1000 + i}`, orderId: o.id, provider: shop.provider, amount: orderTotal(o), status: o.payment, createdAt: o.createdAt + 300_000, expiresAt: o.createdAt + DAY, verified: o.payment === "Paid" || o.payment === "Refunded" }));

  const p = products;
  const m = (from: "customer" | "store", text: string, minsAgo: number): Message => ({ id: Math.random().toString(36).slice(2), from, text, at: now - minsAgo * 60_000 });
  const conversations: Conversation[] = [
    { id: "v1", customerId: "c1", channel: customers[0].channel, unread: 2, messages: [m("customer", `Hi! I'm interested in the ${p[0].name}. Do you have it in ${p[0].variants[0].split(" / ")[0].toLowerCase()}?`, 14), m("store", "Hello! Thanks for reaching out. Let me check the stock for you.", 12), m("customer", `Can I get the ${p[0].keywords[0]} ${p[0].keywords[1] ?? ""} in ${p[0].variants[0].split(" / ")[0].toLowerCase()}?`.replace("  ", " "), 2)] },
    { id: "v2", customerId: "c2", channel: customers[1].channel, unread: 1, messages: [m("customer", `I'd like 2 of the ${p[1].name}.`, 70), m("store", "Lovely choice! I've created your order.", 66), m("customer", "Thanks! I have made the payment.", 14)] },
    { id: "v3", customerId: "c3", channel: customers[2].channel, unread: 1, messages: [m("customer", `Is the ${p[2].name} still available?`, 140), m("store", "Yes it is! I'll send you a payment link.", 130), m("customer", "Could you share the payment link?", 38)] },
    { id: "v4", customerId: "c4", channel: customers[3].channel, unread: 0, messages: [m("customer", "When will my parcel arrive?", 60)] },
    { id: "v5", customerId: "c5", channel: customers[4].channel, unread: 0, messages: [m("customer", `Do you gift wrap the ${p[4].name}? I'd like to add a gift note.`, 190)] },
  ];
  return { products, customers, orders, payments, conversations };
}

export function orderSubtotal(o: Order) { return o.items.reduce((s, i) => s + i.price * i.qty, 0); }
export function orderTotal(o: Order) { return orderSubtotal(o) + o.shipping; }
