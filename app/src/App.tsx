import React, { useEffect, useMemo, useRef, useState } from "react";
import { Activity, ArrowDownLeft, ArrowUpRight, Bell, Boxes, Check, ChevronDown, CircleDollarSign, ClipboardList, CreditCard, Filter, LayoutDashboard, LifeBuoy, MessageCircle, MoreHorizontal, Package, Plus, Printer, Search, Send, Settings, ShoppingBag, Sparkles, Users, Wallet, X } from "lucide-react";
import styles from "./_index.module.css";
import WhatsAppTestCard from "./WhatsAppTest";
import { BrandIcon, ChannelIcon, ChannelTag } from "./BrandIcons";
import { ORDER_STATUSES, SHOPS, seedShop, orderSubtotal, orderTotal, type Channel, type Conversation, type Customer, type Order, type OrderStatus, type Payment, type Product, type ShopData, type ShopId } from "./data";

const DAY = 86_400_000;
type Page = "Overview" | "Unified Inbox" | "Orders" | "Payments" | "Print Centre" | "Products" | "Customers" | "Automations" | "Integrations" | "Settings";
const CHANNELS: Channel[] = ["WhatsApp", "Instagram", "Facebook"];

export default function App() {
  const [shopId, setShopId] = useState<ShopId>("sg");
  const [all, setAll] = useState<Record<ShopId, ShopData>>(() => ({ sg: seedShop("sg"), in: seedShop("in") }));
  const shop = SHOPS[shopId];
  const data = all[shopId];
  const update = (fn: (d: ShopData) => ShopData) => setAll(a => ({ ...a, [shopId]: fn(a[shopId]) }));

  const [page, setPage] = useState<Page>("Overview");
  const [notice, setNotice] = useState("");
  const [orderId, setOrderId] = useState<string | null>(null);
  const [payFor, setPayFor] = useState<string | null>(null);
  const [newOrderFor, setNewOrderFor] = useState<string | null>(null);
  const [guide, setGuide] = useState<string | null>(null);
  const [addProduct, setAddProduct] = useState(false);
  const [bellOpen, setBellOpen] = useState(false);
  const [printJob, setPrintJob] = useState<{ kind: "slips" | "pick"; ids: string[] } | null>(null);
  const [retention, setRetention] = useState("30 days");
  const [aiMode, setAiMode] = useState("Approval required");
  const [automation, setAutomation] = useState([true, true, false, true, false, false]);

  const money = useMemo(() => new Intl.NumberFormat(shop.locale, { style: "currency", currency: shop.currency, maximumFractionDigits: shop.currency === "INR" ? 0 : 2, minimumFractionDigits: shop.currency === "INR" ? 0 : 2 }), [shop]);
  const fmt = (v: number) => shop.currency === "SGD" ? (v < 0 ? "-" : "") + "S$" + money.format(Math.abs(v)).replace(/^[^\d]+/, "") : money.format(v);
  const when = (t: number) => {
    const d = new Date(t), now = new Date();
    const opts: Intl.DateTimeFormatOptions = { timeZone: shop.timeZone };
    const sameDay = (a: Date, b: Date) => a.toLocaleDateString("en-CA", opts) === b.toLocaleDateString("en-CA", opts);
    const time = d.toLocaleTimeString(shop.locale, { ...opts, hour: "numeric", minute: "2-digit" });
    if (sameDay(d, now)) return `Today, ${time}`;
    if (sameDay(d, new Date(now.getTime() - DAY))) return `Yesterday, ${time}`;
    return d.toLocaleDateString(shop.locale, { ...opts, day: "numeric", month: "short" });
  };
  const announce = (s: string) => { setNotice(s); window.setTimeout(() => setNotice(""), 3000); };
  const customer = (id: string) => data.customers.find(c => c.id === id)!;
  const product = (id: string) => data.products.find(p => p.id === id)!;
  const itemLabel = (o: Order) => o.items.map(i => `${product(i.productId).name}${i.qty > 1 ? ` × ${i.qty}` : ""}`).join(", ");

  const markSynced = (sid: ShopId, ids: string[]) => setAll(a => ({ ...a, [sid]: { ...a[sid], products: a[sid].products.map(p => ids.includes(p.id) && p.sync === "Waiting for Meta" ? { ...p, sync: "Synced", syncNote: undefined, syncedAt: Date.now() } : p) } }));
  // Order actions
  const setStatus = (id: string, status: OrderStatus, by = "Store Admin") => {
    update(d => ({ ...d, orders: d.orders.map(o => o.id === id ? { ...o, status, payment: status === "Refunded" ? "Refunded" : o.payment, history: [...o.history, { at: Date.now(), status, by }] } : o) }));
    announce(`${id} moved to ${status}`);
  };
  const requestPayment = (id: string) => {
    const o = data.orders.find(x => x.id === id)!;
    const now = Date.now();
    const pay: Payment = { id: `pay_${now.toString(36)}`, orderId: id, provider: shop.provider, amount: orderTotal(o), status: "Pending", createdAt: now, expiresAt: now + DAY, verified: false };
    update(d => ({ ...d, payments: [pay, ...d.payments], orders: d.orders.map(x => x.id === id ? { ...x, payment: "Pending", status: "Awaiting Payment", history: [...x.history, { at: now, status: "Awaiting Payment", by: "Store Admin" }] } : x) }));
    setPayFor(null);
    announce(`Demo ${shop.provider} link created for ${id}. No money is collected in demo mode.`);
  };
  const simulateWebhook = (id: string) => {
    const now = Date.now();
    update(d => ({
      ...d,
      payments: d.payments.map(p => p.orderId === id && p.status === "Pending" ? { ...p, status: "Paid", verified: true } : p),
      orders: d.orders.map(o => o.id === id ? { ...o, payment: "Paid", status: "Ready to Pack", printed: false, history: [...o.history, { at: now, status: "Paid", by: "Payment webhook (demo)" }, { at: now + 1, status: "Ready to Pack", by: "Automation" }] } : o),
    }));
    announce(`Verified payment simulated: ${id} is Paid and Ready to Pack`);
  };
  const createOrder = (customerId: string, productId: string, qty: number, variant: string) => {
    const c = customer(customerId), p = product(productId);
    const max = Math.max(...data.orders.map(o => +o.id.slice(3)));
    const id = `TS-${max + 1}`, now = Date.now();
    const o: Order = { id, customerId, channel: c.channel, items: [{ productId, qty, variant, price: p.price }], shipping: shop.shippingFee, status: "New Order", payment: "Not requested", createdAt: now, printed: false, history: [{ at: now, status: "New Order", by: "Store Admin" }] };
    update(d => ({ ...d, orders: [...d.orders, o], products: d.products.map(x => x.id === productId ? { ...x, stock: Math.max(0, x.stock - qty), sync: x.sync === "Rejected" ? x.sync : "Waiting for Meta", syncNote: x.sync === "Rejected" ? x.syncNote : "Stock change sent to Meta" } : x) }));
    const sid = shopId; window.setTimeout(() => markSynced(sid, [productId]), 4000);
    setNewOrderFor(null);
    setOrderId(id);
    announce(`${id} created and ${qty} × ${p.name} reserved`);
  };
  const startPrint = (kind: "slips" | "pick", ids: string[]) => {
    if (!ids.length) return announce("Select at least one order to print");
    setPrintJob({ kind, ids });
  };
  useEffect(() => {
    if (!printJob) return;
    const done = () => {
      if (printJob.kind === "slips") update(d => ({ ...d, orders: d.orders.map(o => printJob.ids.includes(o.id) ? { ...o, printed: true } : o) }));
      setPrintJob(null);
    };
    window.addEventListener("afterprint", done, { once: true });
    const t = window.setTimeout(() => window.print(), 50);
    return () => { window.clearTimeout(t); window.removeEventListener("afterprint", done); };
  }, [printJob]);

  const unread = data.conversations.reduce((s, c) => s + c.unread, 0);
  const attention = useMemo(() => {
    const list: string[] = [];
    data.orders.filter(o => o.status === "Awaiting Payment").forEach(o => list.push(`${o.id} is waiting for payment`));
    data.products.filter(p => p.stock <= 5).forEach(p => list.push(p.stock === 0 ? `${p.name} is out of stock` : `${p.name} is low on stock (${p.stock} left)`));
    if (unread) list.push(`${unread} unread customer message${unread > 1 ? "s" : ""}`);
    return list;
  }, [data, unread]);

  const nav: { label: string; items: { name: Page; icon: any; count?: number }[] }[] = [
    { label: "Workspace", items: [{ name: "Overview", icon: LayoutDashboard }, { name: "Unified Inbox", icon: MessageCircle, count: unread }, { name: "Orders", icon: ClipboardList, count: data.orders.filter(o => ["New Order", "Awaiting Payment", "Paid", "Processing", "Ready to Pack"].includes(o.status)).length }, { name: "Payments", icon: Wallet }, { name: "Print Centre", icon: Printer, count: data.orders.filter(o => o.status === "Ready to Pack" && !o.printed).length }] },
    { label: "Manage", items: [{ name: "Products", icon: Boxes }, { name: "Customers", icon: Users }, { name: "Automations", icon: Sparkles }] },
    { label: "Configure", items: [{ name: "Integrations", icon: Activity }, { name: "Settings", icon: Settings }] },
  ];

  const now = new Date();
  const hour = +now.toLocaleString("en-GB", { hour: "numeric", hour12: false, timeZone: shop.timeZone });
  const greeting = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
  const today = now.toLocaleDateString(shop.locale, { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: shop.timeZone }).toUpperCase();
  const ctx = { data, shop, fmt, when, customer, product, itemLabel, openOrder: setOrderId, announce };

  return <>
    <div className={styles.shell}>
      <aside className={styles.sidebar}>
        <div className={styles.brand}><div className={styles.brandMark}>T</div><div><b>TapSell</b><small>COMMERCE OS</small></div></div>
        <label className={styles.store}><div className={styles.storeIcon}>{shop.name[0]}</div><div><b>{shop.name}</b><small>{shop.city} · {shop.currency}</small></div><ChevronDown size={15} aria-hidden/>
          <select aria-label="Switch shop" value={shopId} onChange={e => { setShopId(e.target.value as ShopId); announce(`Switched to ${SHOPS[e.target.value as ShopId].name}`); }}>
            {Object.values(SHOPS).map(s => <option key={s.id} value={s.id}>{s.name} ({s.country})</option>)}
          </select>
        </label>
        <nav aria-label="Main">{nav.map(group => <div className={styles.navGroup} key={group.label}><span className={styles.navLabel}>{group.label}</span>{group.items.map(item => <button key={item.name} title={item.name} aria-label={item.name} aria-current={page === item.name ? "page" : undefined} className={`${styles.navItem} ${page === item.name ? styles.navActive : ""}`} onClick={() => setPage(item.name)}><item.icon size={17} aria-hidden /><span>{item.name}</span>{!!item.count && <em>{item.count}</em>}</button>)}</div>)}</nav>
        <div className={styles.sidebarBottom}><a className={styles.help} href="../#faq"><LifeBuoy size={17} aria-hidden/><span><b>Need a hand?</b><small>Read the FAQ</small></span></a><div className={styles.profile}><div className={styles.profileAvatar}>SA</div><div><b>Store Admin</b><small>admin@example.com</small></div></div></div>
      </aside>
      <main className={styles.main}>
        <header className={styles.topbar}>
          <div className={styles.crumb}>{shop.name} <span>/</span> <b>{page}</b></div>
          <div className={styles.topActions}>
            <div className={styles.live}><i/> <span className={styles.liveLong}>Demo data · nothing is sent or charged</span><span className={styles.liveShort}>Demo</span></div>
            <div className={styles.bellWrap}>
              <button className={styles.iconBtn} aria-label={`Notifications, ${attention.length} items`} aria-expanded={bellOpen} onClick={() => setBellOpen(v => !v)}><Bell size={18}/>{attention.length > 0 && <i/>}</button>
              {bellOpen && <div className={styles.bellMenu} role="menu"><b>Needs attention</b>{attention.length ? attention.map(a => <span key={a}>{a}</span>) : <span>You're all caught up.</span>}</div>}
            </div>
            <div className={styles.topAvatar} aria-hidden>SA</div>
          </div>
        </header>
        <div className={styles.content}>
          <div className={styles.pageHead}>
            <div><div className={styles.eyebrow}>{today}</div><h1>{page === "Overview" ? `${greeting}, Admin` : page}</h1><p>{page === "Overview" ? "Here's what's happening across your store today." : pageDescription(page)}</p></div>
            <div className={styles.headActions}>
              {page === "Orders" && <button className={styles.secondaryBtn} onClick={() => setPage("Print Centre")}><Printer size={15}/> Print Centre</button>}
              {page !== "Products" && <button className={styles.primaryBtn} onClick={() => setNewOrderFor(data.customers[0].id)}><Plus size={16}/> Create order</button>}
            </div>
          </div>

          {page === "Overview" && <Overview {...ctx} go={setPage}/>}
          {page === "Unified Inbox" && <Inbox {...ctx} update={update} aiMode={aiMode} onNewOrder={setNewOrderFor} onPay={setPayFor}/>}
          {page === "Orders" && <OrdersPage {...ctx} onPrint={ids => startPrint("slips", ids)}/>}
          {page === "Payments" && <PaymentsPage {...ctx} onGuide={setGuide} onSimulate={simulateWebhook}/>}
          {page === "Print Centre" && <PrintCentre {...ctx} onPrint={startPrint} onMark={ids => update(d => ({ ...d, orders: d.orders.map(o => ids.includes(o.id) ? { ...o, printed: true } : o) }))}/>}
          {page === "Products" && <ProductsPage {...ctx} update={update} onAdd={() => setAddProduct(true)} onSynced={ids => markSynced(shopId, ids)}/>}
          {page === "Customers" && <CustomersPage {...ctx} onNewOrder={setNewOrderFor}/>}
          {page === "Automations" && <section className={styles.panel}><div className={styles.panelHead}><div><h3>Sales automations</h3><p>Draft-first keeps you in control. These switches are saved for this demo session only.</p></div><Status status="Draft-first"/></div><div className={styles.automationList}>{AUTOMATIONS.map(([t, d], i) => <div className={styles.automationRow} key={t}><div className={styles.autoIcon}><Sparkles size={17}/></div><div><b>{t}</b><small>{d}</small></div><label className={styles.switch}><input type="checkbox" aria-label={t} checked={automation[i]} onChange={e => { setAutomation(a => a.map((v, j) => j === i ? e.target.checked : v)); announce(`${t} ${e.target.checked ? "on" : "off"}`); }}/><span/></label></div>)}</div></section>}
          {page === "Integrations" && <div className={styles.integrationGrid}>
            <WhatsAppTestCard/>
            <Integration name="Instagram Messaging" detail="Instagram professional account inbox" mark={<BrandIcon brand="Instagram" size={22}/>} status="Awaiting Meta review" onGuide={() => setGuide("Instagram")}/>
            <Integration name="Facebook Messenger" detail="Facebook Page conversations" mark={<BrandIcon brand="Messenger" size={22}/>} status="Awaiting Meta review" onGuide={() => setGuide("Messenger")}/>
            <Integration name={shop.provider} detail={`${shop.providerMethods} for ${shop.country}`} mark={shop.provider[0]} status="Not connected" onGuide={() => setGuide(shop.provider)}/>
            <Integration name="Anthropic Claude" detail="Drafts customer replies from your catalogue" mark="✳" status="Not connected" onGuide={() => setGuide("Claude")}/>
          </div>}
          {page === "Settings" && <section className={styles.panel}><div className={styles.panelHead}><div><h3>Store settings</h3><p>Business profile and workspace preferences</p></div></div><div className={styles.settingsRows}>
            <Detail label="Store name" value={shop.name}/><Detail label="Business location" value={`${shop.city}, ${shop.country}`}/><Detail label="Currency" value={shop.currency}/><Detail label="Payment provider" value={shop.provider}/><Detail label="Order prefix" value="TS"/><Detail label="Time zone" value={shop.timeZone}/>
            <label className={styles.settingRow}><span>Keep customer chats for</span><select value={retention} onChange={e => { setRetention(e.target.value); announce(`Chats will be kept for ${e.target.value}`); }}>{["24 hours", "30 days", "90 days"].map(v => <option key={v}>{v}</option>)}</select></label>
            <label className={styles.settingRow}><span>AI reply mode</span><select value={aiMode} onChange={e => { setAiMode(e.target.value); announce(`AI reply mode: ${e.target.value}`); }}>{["Manual", "Approval required", "Automatic"].map(v => <option key={v}>{v}</option>)}</select></label>
            <p className={styles.mutedText}>Refunds, discounts, complaints, cancellations and payment disputes always need a person to approve them, whatever the AI mode.</p>
          </div></section>}
        </div>
      </main>
      {notice && <div className={styles.toast} role="status"><Check size={16}/>{notice}</div>}

      {orderId && <OrderModal {...ctx} order={data.orders.find(o => o.id === orderId)!} payments={data.payments.filter(p => p.orderId === orderId)} onClose={() => setOrderId(null)} onStatus={setStatus} onPay={id => setPayFor(id)} onSimulate={simulateWebhook} onPrint={id => startPrint("slips", [id])} onChat={() => { setOrderId(null); setPage("Unified Inbox"); }}/>}
      {payFor && <PayModal {...ctx} order={data.orders.find(o => o.id === payFor)!} onClose={() => setPayFor(null)} onCreate={requestPayment}/>}
      {newOrderFor && <NewOrderModal {...ctx} customerId={newOrderFor} onClose={() => setNewOrderFor(null)} onCreate={createOrder}/>}
      {addProduct && <AddProductModal {...ctx} onClose={() => setAddProduct(false)} onAdd={p => { const sid = shopId; update(d => ({ ...d, products: [...d.products, p] })); setAddProduct(false); announce(`${p.name} added and sent to your Meta catalogue`); window.setTimeout(() => markSynced(sid, [p.id]), 3500); }}/>}
      {guide && <GuideModal name={guide} shop={shop} onClose={() => setGuide(null)}/>}
    </div>
    {printJob && <PrintArea {...ctx} job={printJob}/>}
  </>;
}

type Ctx = { data: ShopData; shop: typeof SHOPS.sg; fmt: (v: number) => string; when: (t: number) => string; customer: (id: string) => Customer; product: (id: string) => Product; itemLabel: (o: Order) => string; openOrder: (id: string) => void; announce: (s: string) => void };

const AUTOMATIONS: [string, string][] = [
  ["Welcome new enquiries", "Send a warm greeting when a new conversation starts"],
  ["Answer common product questions", "Suggest answers using your product catalogue"],
  ["Send payment reminders", "Remind customers with unpaid orders after 12 hours"],
  ["Confirm successful payments", "Send an order confirmation after a verified payment"],
  ["Share shipping updates", "Notify customers when a parcel is dispatched"],
  ["Follow up on quiet conversations", "Re-engage customers who have not replied in 2 days"],
];

/* ---------------- Overview ---------------- */
function Overview({ data, fmt, when, customer, itemLabel, openOrder, go }: Ctx & { go: (p: Page) => void }) {
  const [range, setRange] = useState(30);
  const now = Date.now();
  const inRange = (o: Order, from: number, to: number) => o.createdAt >= from && o.createdAt < to;
  const cur = data.orders.filter(o => inRange(o, now - range * DAY, now + DAY));
  const prev = data.orders.filter(o => inRange(o, now - 2 * range * DAY, now - range * DAY));
  const paidSum = (os: Order[]) => os.filter(o => o.payment === "Paid").reduce((s, o) => s + orderTotal(o), 0);
  const pct = (a: number, b: number) => b ? `${(((a - b) / b) * 100).toFixed(1)}%` : undefined;
  const awaiting = data.orders.filter(o => o.status === "Awaiting Payment");
  const ready = data.orders.filter(o => o.status === "Ready to Pack");
  const todayStart = new Date(); todayStart.setHours(0, 0, 0, 0);
  const todays = data.orders.filter(o => o.createdAt >= todayStart.getTime());
  const days = Array.from({ length: range }, (_, i) => { const start = now - (range - i) * DAY; return data.orders.filter(o => o.payment === "Paid" && o.createdAt >= start && o.createdAt < start + DAY).reduce((s, o) => s + orderTotal(o), 0); });
  const pipeline: [string, string, OrderStatus[]][] = [["blue", "New & processing", ["New Order", "Paid", "Processing"]], ["gold", "Awaiting payment", ["Awaiting Payment"]], ["green", "Ready to pack & packed", ["Ready to Pack", "Packed"]], ["grey", "Shipped", ["Shipped"]]];
  const open = pipeline.map(([, , st]) => data.orders.filter(o => st.includes(o.status)).length);
  const openTotal = open.reduce((a, b) => a + b, 0);
  const recent = [...data.orders].sort((a, b) => b.createdAt - a.createdAt);
  const byChannel = CHANNELS.map(ch => ({ ch, orders: cur.filter(o => o.channel === ch).length, convos: data.conversations.filter(c => c.channel === ch).length }));
  return <>
    <div className={styles.metrics}>
      <Metric icon={CircleDollarSign} label="Paid sales" value={fmt(paidSum(cur))} change={pct(paidSum(cur), paidSum(prev))} sub={`last ${range} days vs previous`}/>
      <Metric icon={ShoppingBag} label="Orders" value={String(cur.length)} change={pct(cur.length, prev.length)} sub={`${todays.length} today`}/>
      <Metric icon={CreditCard} label="Awaiting payment" value={fmt(awaiting.reduce((s, o) => s + orderTotal(o), 0))} sub={`${awaiting.length} order${awaiting.length === 1 ? "" : "s"} pending`}/>
      <Metric icon={Package} label="Ready to pack" value={String(ready.length)} sub={`${ready.filter(o => !o.printed).length} not printed yet`}/>
    </div>
    <div className={styles.overviewGrid}>
      <section className={styles.panel}><div className={styles.panelHead}><div><h3>Sales performance</h3><p>Paid revenue per day</p></div><select className={styles.selectBtn} aria-label="Date range" value={range} onChange={e => setRange(+e.target.value)}><option value={7}>Last 7 days</option><option value={30}>Last 30 days</option></select></div><div className={styles.chartLegend}><span><i/> Revenue</span><strong>{fmt(paidSum(cur))} {pct(paidSum(cur), paidSum(prev)) && <small className={pct(paidSum(cur), paidSum(prev))!.startsWith("-") ? styles.negative : styles.positive}>{pct(paidSum(cur), paidSum(prev))}</small>}</strong></div><SalesChart values={days} fmt={fmt} range={range}/></section>
      <section className={styles.panel}><div className={styles.panelHead}><div><h3>Order fulfilment</h3><p>Open orders right now</p></div></div><div className={styles.fulfilment}><div><span className={styles.fulfilNum}>{openTotal}</span><span>Open orders</span></div><div className={styles.fulfilBar}>{open.map((v, i) => <i key={i} style={{ width: `${openTotal ? (v / openTotal) * 100 : 0}%` }}/>)}</div><div className={styles.fulfilList}>{pipeline.map(([c, l], i) => <StatusLine key={l} color={c} label={l} value={String(open[i])}/>)}</div></div></section>
    </div>
    <section className={styles.panel}><div className={styles.panelHead}><div><h3>Recent orders</h3><p>Your latest customer purchases</p></div><button className={styles.textBtn} onClick={() => go("Orders")}>View all orders <ArrowUpRight size={15}/></button></div><OrdersTable orders={recent.slice(0, 6)} {...{ fmt, when, customer, itemLabel, openOrder }}/></section>
    <div className={styles.bottomGrid}>
      <section className={styles.panel}><div className={styles.panelHead}><div><h3>Channel performance</h3><p>Orders in the last {range} days, and open conversations</p></div><button className={styles.textBtn} onClick={() => go("Unified Inbox")}>Open inbox <ArrowUpRight size={15}/></button></div><div className={styles.channelRows}>{byChannel.map(b => <Channel key={b.ch} icon={<ChannelIcon channel={b.ch} size={18}/>} name={b.ch} count={`${b.orders} orders · ${b.convos} conversations`} percent={`${cur.length ? Math.round((b.orders / cur.length) * 100) : 0}%`}/>)}</div></section>
      <section className={styles.panel}><div className={styles.panelHead}><div><h3>Quick actions</h3><p>Get things done faster</p></div></div><div className={styles.quickGrid}><Quick icon={MessageCircle} label="Reply to customers" onClick={() => go("Unified Inbox")}/><Quick icon={Printer} label="Print packing slips" onClick={() => go("Print Centre")}/><Quick icon={CreditCard} label="Payments" onClick={() => go("Payments")}/><Quick icon={Package} label="Manage orders" onClick={() => go("Orders")}/></div></section>
    </div>
  </>;
}

/* ---------------- Inbox ---------------- */
function draftReply(c: Conversation, cust: Customer, products: Product[], orders: Order[], fmt: (v: number) => string, variant: number) {
  const last = [...c.messages].reverse().find(m => m.from === "customer")?.text.toLowerCase() ?? "";
  const first = cust.name.split(" ")[0];
  const theirs = orders.filter(o => o.customerId === cust.id).sort((a, b) => b.createdAt - a.createdAt);
  const latest = theirs[0];
  const hello = variant % 2 ? `Hello ${first},` : `Hi ${first}!`;
  if (/pay|link|upi|paynow/.test(last)) {
    if (latest?.payment === "Paid") return `${hello} we can see your payment for ${latest.id} has been confirmed. We'll start packing it today.`;
    if (latest) return `${hello} your order ${latest.id} comes to ${fmt(orderTotal(latest))}. I'll send you a secure payment link right now.`;
  }
  if (/arrive|parcel|deliver|track|when/.test(last) && latest) {
    return latest.status === "Shipped" ? `${hello} your order ${latest.id} has been shipped and should arrive within 2–3 working days.` : `${hello} your order ${latest.id} is currently "${latest.status}". We'll message you as soon as it ships.`;
  }
  const p = products.find(p => p.keywords.some(k => last.includes(k)) || last.includes(p.name.toLowerCase()));
  if (/gift|wrap|note/.test(last)) return `${hello} yes, we can gift wrap it and add a handwritten note at no extra cost. What would you like the note to say?`;
  if (p) {
    if (p.stock === 0) return `${hello} sorry, the ${p.name} is out of stock at the moment. Shall I let you know as soon as it's back?`;
    return variant % 2
      ? `${hello} good news, the ${p.name} is available (${p.variants.join(", ")}) at ${fmt(p.price)}. Shall I create the order for you?`
      : `${hello} yes, the ${p.name} is in stock at ${fmt(p.price)}. Would you like me to reserve one for you?`;
  }
  return `${hello} thanks for your message! How can I help you today?`;
}

function Inbox({ data, shop, fmt, when, customer, update, announce, openOrder, aiMode, onNewOrder, onPay }: Ctx & { update: (fn: (d: ShopData) => ShopData) => void; aiMode: string; onNewOrder: (cid: string) => void; onPay: (oid: string) => void }) {
  const [sel, setSel] = useState(data.conversations[0]?.id);
  const [q, setQ] = useState("");
  const [ch, setCh] = useState<Channel | "All">("All");
  const [unreadOnly, setUnreadOnly] = useState(false);
  const [variant, setVariant] = useState(0);
  const convo = data.conversations.find(c => c.id === sel) ?? data.conversations[0];
  const cust = customer(convo.customerId);
  const [reply, setReply] = useState("");
  useEffect(() => { setReply(draftReply(convo, cust, data.products, data.orders, fmt, variant)); }, [convo.id, variant, data.orders, shop.id]);
  useEffect(() => { if (!data.conversations.some(c => c.id === sel)) setSel(data.conversations[0]?.id); }, [shop.id]);
  const list = data.conversations.filter(c => (ch === "All" || c.channel === ch) && (!unreadOnly || c.unread > 0) && `${customer(c.customerId).name} ${c.messages.map(m => m.text).join(" ")}`.toLowerCase().includes(q.toLowerCase()));
  const theirOrders = data.orders.filter(o => o.customerId === cust.id).sort((a, b) => b.createdAt - a.createdAt);
  const spent = theirOrders.filter(o => o.payment === "Paid").reduce((s, o) => s + orderTotal(o), 0);
  const pending = theirOrders.filter(o => o.payment === "Pending").reduce((s, o) => s + orderTotal(o), 0);
  const open = (id: string) => { setSel(id); update(d => ({ ...d, conversations: d.conversations.map(c => c.id === id ? { ...c, unread: 0 } : c) })); };
  const needsApproval = aiMode !== "Automatic";
  const send = () => {
    if (!reply.trim()) return;
    const msg = { id: Date.now().toString(36), from: "store" as const, text: reply.trim(), at: Date.now(), state: needsApproval ? "awaiting approval" as const : "sent (demo)" as const };
    update(d => ({ ...d, conversations: d.conversations.map(c => c.id === convo.id ? { ...c, messages: [...c.messages, msg] } : c) }));
    setReply("");
    announce(needsApproval ? "Reply saved for approval. Nothing was sent." : "Reply added to the chat. Demo mode, so nothing was sent.");
  };
  const approve = (mid: string) => { update(d => ({ ...d, conversations: d.conversations.map(c => c.id === convo.id ? { ...c, messages: c.messages.map(m => m.id === mid ? { ...m, state: "sent (demo)" } : m) } : c) })); announce("Approved. In demo mode nothing is sent to the customer."); };
  return <div className={styles.inboxLayout}>
    <section className={styles.panel + " " + styles.inboxList} aria-label="Conversations">
      <div className={styles.inboxTop}><div className={styles.searchBox}><Search size={16} aria-hidden/><input aria-label="Search conversations" placeholder="Search conversations" value={q} onChange={e => setQ(e.target.value)}/></div><button className={`${styles.iconBtn} ${unreadOnly ? styles.iconOn : ""}`} aria-pressed={unreadOnly} aria-label="Show unread only" title="Show unread only" onClick={() => setUnreadOnly(v => !v)}><Filter size={16}/></button></div>
      <div className={styles.channelFilters}>{(["All", ...CHANNELS] as const).map(c => <button key={c} aria-pressed={ch === c} className={ch === c ? styles.filterOn : ""} onClick={() => setCh(c)}>{c === "All" ? "All channels" : <ChannelTag channel={c} chat/>}</button>)}</div>
      {list.map(c => { const cu = customer(c.customerId); const last = c.messages[c.messages.length - 1]; return <button key={c.id} className={convo.id === c.id ? styles.conversation + " " + styles.conversationActive : styles.conversation} onClick={() => open(c.id)}><div className={styles.avatarWrap}><div className={styles.chatAvatar}>{initials(cu.name)}</div><span className={styles.avatarBadge}><ChannelIcon channel={c.channel} size={13} chat/></span></div><div className={styles.chatText}><div><b>{cu.name}</b><time>{when(last.at)}</time></div><small>{last.text}</small><label><ChannelTag channel={c.channel} chat/></label></div>{c.unread > 0 && <em aria-label={`${c.unread} unread`}>{c.unread}</em>}</button>; })}
      {!list.length && <div className={styles.empty}>No conversations match.</div>}
    </section>
    <section className={styles.panel + " " + styles.chatPanel} aria-label={`Chat with ${cust.name}`}>
      <div className={styles.chatHeader}><div className={styles.chatAvatar}>{initials(cust.name)}</div><div><b>{cust.name}</b><small><ChannelTag channel={convo.channel} chat/> · {cust.handle}</small></div></div>
      <div className={styles.chatBody}>{convo.messages.map(m => <div key={m.id} className={styles.message + " " + (m.from === "customer" ? styles.customerMsg : styles.storeMsg)}>{m.text}<small>{when(m.at)}{m.state ? ` · ${m.state}` : ""}</small>{m.state === "awaiting approval" && <button className={styles.approveBtn} onClick={() => approve(m.id)}>Approve & send</button>}</div>)}</div>
      <div className={styles.replyArea}>
        <div className={styles.replyTools}><span><Sparkles size={14}/> Suggested reply from your catalogue (demo, Claude not connected yet)</span><button onClick={() => setVariant(v => v + 1)}>Regenerate</button></div>
        <textarea aria-label="Reply" value={reply} onChange={e => setReply(e.target.value)}/>
        <div className={styles.replyFoot}><span className={styles.modeNote}>AI mode: {aiMode}</span><button className={styles.primaryBtn} onClick={send} disabled={!reply.trim()}><Send size={14}/>{needsApproval ? "Save for approval" : "Send reply"}</button></div>
      </div>
    </section>
    <aside className={styles.panel + " " + styles.customerPanel} aria-label="Customer profile">
      <h3>Customer profile</h3>
      <div className={styles.customerHero}><div className={styles.chatAvatar + " " + styles.bigAvatar}>{initials(cust.name)}</div><b>{cust.name}</b><small>{theirOrders.length > 1 ? "Returning customer" : theirOrders.length ? "First-time customer" : "No orders yet"}</small></div>
      <div className={styles.detailRows}><Detail label="Phone" value={cust.phone}/><Detail label="Email" value={cust.email}/><Detail label="Total spent" value={fmt(spent)}/><Detail label="Orders" value={String(theirOrders.length)}/><Detail label="Pending payment" value={fmt(pending)}/></div>
      {theirOrders[0] && <div className={styles.relatedOrder}><span>LATEST ORDER</span><b>{theirOrders[0].id} · {fmt(orderTotal(theirOrders[0]))}</b><Status status={theirOrders[0].status}/><button onClick={() => openOrder(theirOrders[0].id)}>View order details <ArrowUpRight size={13}/></button></div>}
      <button className={styles.primaryBtn + " " + styles.fullBtn} onClick={() => onNewOrder(cust.id)}><Plus size={15}/> Create order</button>
      {theirOrders[0] && ["New Order", "Awaiting Payment"].includes(theirOrders[0].status) && <button className={styles.secondaryBtn + " " + styles.fullBtn} onClick={() => onPay(theirOrders[0].id)}><CreditCard size={15}/> Payment link for {theirOrders[0].id}</button>}
    </aside>
  </div>;
}

/* ---------------- Orders ---------------- */
function OrdersPage({ data, fmt, when, customer, itemLabel, openOrder, onPrint }: Ctx & { onPrint: (ids: string[]) => void }) {
  const [q, setQ] = useState("");
  const [status, setStatus] = useState<OrderStatus | "All orders">("All orders");
  const [picked, setPicked] = useState<string[]>([]);
  const rows = [...data.orders].sort((a, b) => b.createdAt - a.createdAt).filter(o => (status === "All orders" || o.status === status) && `${o.id} ${customer(o.customerId).name} ${itemLabel(o)}`.toLowerCase().includes(q.toLowerCase()));
  return <section className={styles.panel}>
    <div className={styles.tableToolbar}>
      <div className={styles.searchBox}><Search size={16} aria-hidden/><input aria-label="Search orders" placeholder="Search order, customer or product" value={q} onChange={e => setQ(e.target.value)}/></div>
      <select aria-label="Filter by status" value={status} onChange={e => setStatus(e.target.value as any)}><option>All orders</option>{ORDER_STATUSES.map(s => <option key={s} value={s}>{s} ({data.orders.filter(o => o.status === s).length})</option>)}</select>
      <button className={styles.secondaryBtn} onClick={() => onPrint(picked)} disabled={!picked.length}><Printer size={15}/> Print {picked.length || ""} packing slip{picked.length === 1 ? "" : "s"}</button>
    </div>
    <OrdersTable orders={rows} {...{ fmt, when, customer, itemLabel, openOrder }} picked={picked} onPick={setPicked}/>
  </section>;
}

/* ---------------- Payments ---------------- */
function PaymentsPage({ data, shop, fmt, when, openOrder, onGuide, onSimulate }: Ctx & { onGuide: (n: string) => void; onSimulate: (id: string) => void }) {
  const sum = (s: string) => data.payments.filter(p => p.status === s).reduce((a, p) => a + p.amount, 0);
  const rows = [...data.payments].sort((a, b) => b.createdAt - a.createdAt).slice(0, 12);
  return <div className={styles.twoCol}>
    <section className={styles.panel}><div className={styles.panelHead}><div><h3>Payment overview</h3><p>All payment requests in this shop</p></div></div>
      <div className={styles.metricsInline}><Metric icon={Wallet} label="Collected" value={fmt(sum("Paid"))}/><Metric icon={CreditCard} label="Pending" value={fmt(sum("Pending"))}/><Metric icon={ArrowDownLeft} label="Refunded" value={fmt(sum("Refunded"))}/></div>
      <h3 className={styles.subHeading}>Recent payment requests</h3>
      <div className={styles.tableWrap}><table className={styles.ordersTable}><thead><tr><th>PAYMENT</th><th>ORDER</th><th>AMOUNT</th><th>STATUS</th><th>VERIFIED</th><th/></tr></thead><tbody>{rows.map(p => <tr key={p.id} tabIndex={0} onClick={() => openOrder(p.orderId)} onKeyDown={e => e.key === "Enter" && openOrder(p.orderId)}><td><b>{p.id}</b><small>{when(p.createdAt)}</small></td><td>{p.orderId}</td><td><b>{fmt(p.amount)}</b></td><td><Status status={p.status === "Pending" && p.expiresAt < Date.now() ? "Expired" : p.status}/></td><td>{p.verified ? "Webhook ✓" : "Not yet"}</td><td>{p.status === "Pending" && <button className={styles.textBtn} onClick={e => { e.stopPropagation(); onSimulate(p.orderId); }}>Simulate payment</button>}</td></tr>)}</tbody></table></div>
    </section>
    <section className={styles.panel}><div className={styles.panelHead}><div><h3>Accept payments</h3><p>{shop.country} shops use {shop.provider}</p></div></div>
      <div className={styles.providerCard}><div className={styles.providerLogo}>{shop.provider[0]}</div><div><b>{shop.provider}</b><small>{shop.providerMethods}</small></div><Status status="Not connected"/></div>
      <p className={styles.mutedText}>Once connected, TapSell creates real payment links on the server and only marks an order Paid after {shop.provider} sends a signed webhook. Screenshots and redirect pages never count as proof of payment.</p>
      <button className={styles.primaryBtn} onClick={() => onGuide(shop.provider)}>How to connect {shop.provider}</button>
    </section>
  </div>;
}

/* ---------------- Print Centre ---------------- */
function PrintCentre({ data, fmt, when, customer, itemLabel, openOrder, onPrint, onMark }: Ctx & { onPrint: (k: "slips" | "pick", ids: string[]) => void; onMark: (ids: string[]) => void }) {
  const FILTERS = ["Ready to Pack", "Paid", "Not yet printed", "Printed", "Shipped"] as const;
  const [f, setF] = useState<typeof FILTERS[number]>("Ready to Pack");
  const [picked, setPicked] = useState<string[]>([]);
  const rows = data.orders.filter(o => f === "Not yet printed" ? !o.printed && ["Paid", "Ready to Pack", "Packed"].includes(o.status) : f === "Printed" ? o.printed && ["Paid", "Ready to Pack", "Packed"].includes(o.status) : o.status === f).sort((a, b) => b.createdAt - a.createdAt);
  return <section className={styles.panel}>
    <div className={styles.panelHead}><div><h3>Fulfilment print queue</h3><p>Pick orders, then print packing slips or a pick list on A4</p></div>
      <div className={styles.headActions}><button className={styles.secondaryBtn} disabled={!picked.length} onClick={() => onPrint("pick", picked)}><ClipboardList size={15}/> Pick list</button><button className={styles.primaryBtn} disabled={!picked.length} onClick={() => onPrint("slips", picked)}><Printer size={15}/> Print {picked.length || ""} slip{picked.length === 1 ? "" : "s"}</button></div></div>
    <div className={styles.channelFilters + " " + styles.printFilters}>{FILTERS.map(x => <button key={x} aria-pressed={f === x} className={f === x ? styles.filterOn : ""} onClick={() => { setF(x); setPicked([]); }}>{x} ({data.orders.filter(o => x === "Not yet printed" ? !o.printed && ["Paid", "Ready to Pack", "Packed"].includes(o.status) : x === "Printed" ? o.printed && ["Paid", "Ready to Pack", "Packed"].includes(o.status) : o.status === x).length})</button>)}</div>
    <OrdersTable orders={rows} {...{ fmt, when, customer, itemLabel, openOrder }} picked={picked} onPick={setPicked} showPrinted/>
    {!!picked.length && <button className={styles.textBtn} onClick={() => { onMark(picked); setPicked([]); }}>Mark {picked.length} as printed</button>}
  </section>;
}

function PrintArea({ data, shop, fmt, customer, product, job }: Ctx & { job: { kind: "slips" | "pick"; ids: string[] } }) {
  const orders = data.orders.filter(o => job.ids.includes(o.id));
  if (job.kind === "pick") {
    const lines = new Map<string, { name: string; sku: string; variant: string; qty: number }>();
    orders.forEach(o => o.items.forEach(i => { const p = product(i.productId); const k = p.sku + i.variant; const l = lines.get(k) ?? { name: p.name, sku: p.sku, variant: i.variant, qty: 0 }; l.qty += i.qty; lines.set(k, l); }));
    return <div className={styles.printArea}><div className={styles.slip}><h2>Pick list · {shop.name}</h2><p>{orders.length} orders: {orders.map(o => o.id).join(", ")}</p><table><thead><tr><th>Product</th><th>SKU</th><th>Variant</th><th>Qty</th><th>✓</th></tr></thead><tbody>{[...lines.values()].map(l => <tr key={l.sku + l.variant}><td>{l.name}</td><td>{l.sku}</td><td>{l.variant}</td><td>{l.qty}</td><td>☐</td></tr>)}</tbody></table></div></div>;
  }
  return <div className={styles.printArea}>{orders.map(o => { const c = customer(o.customerId); return <div className={styles.slip} key={o.id}>
    <div className={styles.slipHead}><div><h2>{shop.name}</h2><small>{shop.city}, {shop.country}</small></div><div className={styles.slipRef}><b>{o.id}</b><small>{new Date(o.createdAt).toLocaleDateString(shop.locale, { timeZone: shop.timeZone })}</small></div></div>
    <div className={styles.slipTo}><span>SHIP TO</span><b>{c.name}</b><p>{c.address}</p><p>{c.phone}</p></div>
    <table><thead><tr><th>Product</th><th>SKU</th><th>Variant</th><th>Qty</th><th>Price</th></tr></thead><tbody>{o.items.map(i => { const p = product(i.productId); return <tr key={i.productId}><td>{p.name}</td><td>{p.sku}</td><td>{i.variant}</td><td>{i.qty}</td><td>{fmt(i.price * i.qty)}</td></tr>; })}</tbody></table>
    <div className={styles.slipTotals}><span>Subtotal {fmt(orderSubtotal(o))}</span><span>Shipping {fmt(o.shipping)}</span><b>Total {fmt(orderTotal(o))} · {o.payment}</b></div>
    {o.note && <p><b>Note:</b> {o.note}</p>}
    <small className={styles.slipFoot}>Packed by ______ · Checked ☐ · Ordered via {o.channel}</small>
  </div>; })}</div>;
}

/* ---------------- Products & Customers ---------------- */
type Draft = { row: number; name: string; sku: string; price: number; stock: number; variants: string[]; category: string; image: string; description: string; errors: string[]; action: "Add" | "Update" | "Skip" };
const TEMPLATE_HEADERS = ["Name", "SKU", "Price", "Stock", "Variants", "Category", "Image URL", "Description"];

function parseCsv(text: string): string[][] {
  const rows: string[][] = []; let row: string[] = [], cell = "", q = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (q) { if (ch === '"' && text[i + 1] === '"') { cell += '"'; i++; } else if (ch === '"') q = false; else cell += ch; }
    else if (ch === '"') q = true;
    else if (ch === ",") { row.push(cell); cell = ""; }
    else if (ch === "\n" || ch === "\r") { if (ch === "\r" && text[i + 1] === "\n") i++; row.push(cell); rows.push(row); row = []; cell = ""; }
    else cell += ch;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  return rows.filter(r => r.some(c => c.trim()));
}

function ProductsPage({ data, shop, fmt, when, update, announce, onAdd, onSynced }: Ctx & { update: (fn: (d: ShopData) => ShopData) => void; onAdd: () => void; onSynced: (ids: string[]) => void }) {
  const [uploading, setUploading] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const counts = { synced: data.products.filter(p => p.sync === "Synced").length, waiting: data.products.filter(p => p.sync === "Waiting for Meta").length, rejected: data.products.filter(p => p.sync === "Rejected").length };
  const last = Math.max(0, ...data.products.map(p => p.syncedAt ?? 0));
  const syncNow = () => {
    setSyncing(true);
    const ids = data.products.filter(p => p.sync === "Waiting for Meta").map(p => p.id);
    window.setTimeout(() => { onSynced(ids); setSyncing(false); announce(ids.length ? `${ids.length} product${ids.length > 1 ? "s" : ""} synced with your Meta catalogue (demo)` : "Everything is already in sync (demo)"); }, 1200);
  };
  const downloadTemplate = async () => {
    const { default: writeXlsx } = await import("write-excel-file/browser");
    const sample = data.products.slice(0, 2).map(p => [p.name, p.sku, p.price, p.stock, p.variants.join(", "), p.category ?? "", p.image ?? "", p.description ?? ""]);
    await writeXlsx([TEMPLATE_HEADERS.map(h => ({ value: h, fontWeight: "bold" as const })), ...sample]).toFile(`tapsell-products-template-${shop.id}.xlsx`);
    announce("Template downloaded. The two sample rows can be replaced.");
  };
  return <>
    <section className={styles.panel}>
      <div className={styles.panelHead}><div><h3>Catalogue source</h3><p>Your Meta catalogue powers your WhatsApp catalogue, Instagram product tags and Facebook Shop</p></div><Status status="Demo mode"/></div>
      <div className={styles.catalogSource}>
        <div className={styles.providerCard}><div className={styles.providerLogo}>∞</div><div><b>Meta catalogue · default</b><small>{shop.name} catalogue · last synced {last ? when(last) : "never"}</small></div></div>
        <div className={styles.syncCounts}><span><i className={styles.dotGreen}/>{counts.synced} synced</span><span><i className={styles.dotGold}/>{counts.waiting} waiting for Meta</span><span><i className={styles.dotRed}/>{counts.rejected} rejected</span></div>
        <div className={styles.headActions}><button className={styles.secondaryBtn} onClick={syncNow} disabled={syncing}>{syncing ? "Syncing…" : "Sync now"}</button></div>
      </div>
      <p className={styles.mutedText}>TapSell keeps the stock count. Every order and cancellation updates Meta, so a product that sells out on WhatsApp shows as out of stock on Instagram too. Meta can take up to 24 hours to show changes.</p>
    </section>
    <section className={styles.panel}>
      <div className={styles.panelHead}><div><h3>Product catalogue</h3><p>{data.products.length} products · stock drops when an order is created</p></div>
        <div className={styles.headActions}><button className={styles.secondaryBtn} onClick={downloadTemplate}>Download Excel template</button><button className={styles.secondaryBtn} onClick={() => setUploading(true)}>Upload Excel or CSV</button><button className={styles.primaryBtn} onClick={onAdd}><Plus size={16}/> Add product</button></div></div>
      <div className={styles.tableWrap}><table className={styles.ordersTable}><thead><tr><th>PRODUCT</th><th>PRICE</th><th>STOCK</th><th>STOCK STATUS</th><th>META SYNC</th></tr></thead><tbody>{data.products.map(p => <tr key={p.id}>
        <td><b>{p.name}</b><small>{p.sku} · {p.variants.join(", ")}</small></td><td><b>{fmt(p.price)}</b></td><td>{p.stock}</td>
        <td><Status status={p.stock === 0 ? "Out of stock" : p.stock <= 5 ? "Low stock" : "In stock"}/></td>
        <td><Status status={p.sync}/><small>{p.sync === "Synced" && p.syncedAt ? when(p.syncedAt) : p.syncNote ?? ""}</small></td>
      </tr>)}</tbody></table></div>
    </section>
    {uploading && <UploadModal data={data} shop={shop} fmt={fmt} onClose={() => setUploading(false)} onImport={drafts => {
      const now = Date.now();
      const touched: string[] = [];
      update(d => {
        let products = [...d.products];
        drafts.forEach((r, i) => {
          const base = { name: r.name, sku: r.sku, price: r.price, stock: r.stock, variants: r.variants.length ? r.variants : ["Standard"], category: r.category || undefined, image: r.image || undefined, description: r.description || undefined, keywords: r.name.toLowerCase().split(/\s+/).filter(w => w.length > 3), sync: "Waiting for Meta" as const, syncNote: "Uploaded from spreadsheet, sending to Meta", syncedAt: undefined };
          const at = products.findIndex(p => p.sku.toLowerCase() === r.sku.toLowerCase());
          if (at >= 0) { products[at] = { ...products[at], ...base }; touched.push(products[at].id); }
          else { const id = `p${now}${i}`; products.push({ id, ...base }); touched.push(id); }
        });
        return { ...d, products };
      });
      setUploading(false);
      announce(`${drafts.length} product${drafts.length > 1 ? "s" : ""} imported and queued for your Meta catalogue`);
      window.setTimeout(() => onSynced(touched), 3500);
    }}/>}
  </>;
}

function UploadModal({ data, shop, fmt, onClose, onImport }: { data: ShopData; shop: typeof SHOPS.sg; fmt: (v: number) => string; onClose: () => void; onImport: (rows: Draft[]) => void }) {
  const [drafts, setDrafts] = useState<Draft[] | null>(null);
  const [fileError, setFileError] = useState("");
  const [fileName, setFileName] = useState("");
  const read = async (file: File) => {
    setFileError(""); setDrafts(null); setFileName(file.name);
    try {
      let rows: string[][];
      if (/\.csv$/i.test(file.name)) rows = parseCsv(await file.text());
      else if (/\.xlsx$/i.test(file.name)) { const { readSheet } = await import("read-excel-file/browser"); rows = (await readSheet(file)).map(r => r.map(c => c == null ? "" : c instanceof Date ? c.toISOString().slice(0, 10) : String(c))); }
      else { setFileError("Please choose an .xlsx or .csv file. Older .xls files need to be saved as .xlsx first."); return; }
      if (rows.length < 2) { setFileError("The file has no product rows under the header."); return; }
      const head = rows[0].map(h => h.trim().toLowerCase());
      const col = (n: string) => head.indexOf(n.toLowerCase());
      const missing = ["Name", "SKU", "Price", "Stock"].filter(h => col(h) < 0);
      if (missing.length) { setFileError(`Missing column${missing.length > 1 ? "s" : ""}: ${missing.join(", ")}. Download the template to see the expected headers.`); return; }
      if (rows.length > 1001) { setFileError("Upload up to 1,000 products at a time."); return; }
      const seen = new Map<string, number>();
      const get = (r: string[], n: string) => (col(n) >= 0 ? (r[col(n)] ?? "") : "").trim();
      const out: Draft[] = rows.slice(1).map((r, i) => {
        const name = get(r, "Name"), sku = get(r, "SKU"), priceRaw = get(r, "Price").replace(/[^0-9.]/g, ""), stockRaw = get(r, "Stock"), image = get(r, "Image URL");
        const price = Number(priceRaw), stock = Number(stockRaw), errors: string[] = [];
        if (!name) errors.push("Name is empty");
        if (!sku) errors.push("SKU is empty");
        else if (seen.has(sku.toLowerCase())) errors.push(`SKU repeats row ${seen.get(sku.toLowerCase())}`);
        if (!priceRaw || !(price > 0)) errors.push(`Price must be a number above 0 (${shop.currency})`);
        if (stockRaw === "" || !Number.isInteger(stock) || stock < 0) errors.push("Stock must be a whole number, 0 or more");
        if (image && !/^https:\/\//i.test(image)) errors.push("Image URL must start with https://");
        if (sku) seen.set(sku.toLowerCase(), i + 2);
        const exists = !!sku && data.products.some(p => p.sku.toLowerCase() === sku.toLowerCase());
        return { row: i + 2, name, sku, price, stock, variants: get(r, "Variants").split(",").map(v => v.trim()).filter(Boolean), category: get(r, "Category"), image, description: get(r, "Description"), errors, action: errors.length ? "Skip" : exists ? "Update" : "Add" };
      });
      setDrafts(out);
    } catch {
      setFileError("We couldn't read that file. Check it opens in Excel, then try again.");
    }
  };
  const ok = drafts?.filter(d => !d.errors.length) ?? [];
  return <Modal title="Upload products" onClose={onClose} wide>
    <div className={styles.modalIcon}><Boxes/></div><h2>Upload products from Excel</h2>
    <p>Use the template's columns: Name, SKU, Price and Stock are required. Rows with a SKU that already exists update that product. Nothing changes until you confirm.</p>
    <label htmlFor="up-f">Spreadsheet (.xlsx or .csv)</label>
    <input id="up-f" className={styles.field} type="file" accept=".xlsx,.csv" onChange={e => e.target.files?.[0] && read(e.target.files[0])}/>
    {fileError && <p className={styles.formError} role="alert">{fileError}</p>}
    {drafts && <>
      <p className={styles.mutedText}>{fileName}: {ok.filter(d => d.action === "Add").length} new, {ok.filter(d => d.action === "Update").length} updates, {drafts.length - ok.length} with problems (skipped).</p>
      <div className={styles.tableWrap + " " + styles.previewWrap}><table className={styles.ordersTable}><thead><tr><th>ROW</th><th>PRODUCT</th><th>PRICE</th><th>STOCK</th><th>RESULT</th></tr></thead><tbody>{drafts.map(d => <tr key={d.row}>
        <td>{d.row}</td><td><b>{d.name || "—"}</b><small>{d.sku || "no SKU"}</small></td><td>{d.price > 0 ? fmt(d.price) : "—"}</td><td>{Number.isInteger(d.stock) ? d.stock : "—"}</td>
        <td>{d.errors.length ? <span className={styles.formError}>{d.errors.join(" · ")}</span> : <Status status={d.action === "Add" ? "New product" : "Update"}/>}</td>
      </tr>)}</tbody></table></div>
      <button className={styles.primaryBtn + " " + styles.fullBtn} disabled={!ok.length} onClick={() => onImport(ok)}>Import {ok.length} product{ok.length === 1 ? "" : "s"}</button>
    </>}
  </Modal>;
}

function CustomersPage({ data, fmt, when, openOrder, onNewOrder }: Ctx & { onNewOrder: (id: string) => void }) {
  const [seg, setSeg] = useState("All");
  const rows = data.customers.map(c => {
    const os = data.orders.filter(o => o.customerId === c.id).sort((a, b) => b.createdAt - a.createdAt);
    const spent = os.filter(o => o.payment === "Paid").reduce((s, o) => s + orderTotal(o), 0);
    const pending = os.filter(o => o.payment === "Pending").reduce((s, o) => s + orderTotal(o), 0);
    return { c, os, spent, pending };
  });
  const vip = [...rows].sort((a, b) => b.spent - a.spent).slice(0, 2).map(r => r.c.id);
  const segs: Record<string, (r: typeof rows[number]) => boolean> = { All: () => true, New: r => r.os.length <= 1, Returning: r => r.os.length > 1, VIP: r => vip.includes(r.c.id), "Pending payment": r => r.pending > 0, Inactive: r => !r.os[0] || Date.now() - r.os[0].createdAt > 30 * DAY };
  return <section className={styles.panel}><div className={styles.panelHead}><div><h3>Customer directory</h3><p>One profile per customer across channels</p></div></div>
    <div className={styles.channelFilters + " " + styles.printFilters}>{Object.keys(segs).map(s => <button key={s} aria-pressed={seg === s} className={seg === s ? styles.filterOn : ""} onClick={() => setSeg(s)}>{s} ({rows.filter(segs[s]).length})</button>)}</div>
    <div className={styles.tableWrap}><table className={styles.ordersTable}><thead><tr><th>CUSTOMER</th><th>CHANNEL</th><th>ORDERS</th><th>SPENT</th><th>PENDING</th><th>LAST ORDER</th><th/></tr></thead><tbody>{rows.filter(segs[seg]).map(({ c, os, spent, pending }) => <tr key={c.id} tabIndex={0} onClick={() => os[0] && openOrder(os[0].id)} onKeyDown={e => e.key === "Enter" && os[0] && openOrder(os[0].id)}><td><b>{c.name}</b><small>{c.phone}</small></td><td><ChannelTag channel={c.channel}/></td><td>{os.length}</td><td><b>{fmt(spent)}</b></td><td>{pending ? fmt(pending) : "—"}</td><td>{os[0] ? when(os[0].createdAt) : "—"}</td><td><button className={styles.textBtn} onClick={e => { e.stopPropagation(); onNewOrder(c.id); }}>New order</button></td></tr>)}</tbody></table></div>
  </section>;
}

/* ---------------- Modals ---------------- */
function Modal({ title, onClose, children, wide }: { title: string; onClose: () => void; children: React.ReactNode; wide?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const prev = document.activeElement as HTMLElement | null;
    const first = ref.current?.querySelector<HTMLElement>("input, select, textarea, button:not([data-close])");
    first?.focus();
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "Tab" && ref.current) {
        const f = [...ref.current.querySelectorAll<HTMLElement>("button, input, select, textarea, a[href]")].filter(x => !x.hasAttribute("disabled"));
        if (!f.length) return;
        if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); }
        else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
      }
    };
    document.addEventListener("keydown", key);
    return () => { document.removeEventListener("keydown", key); prev?.focus(); };
  }, []);
  return <div className={styles.modalBackdrop} onClick={onClose}><div ref={ref} role="dialog" aria-modal="true" aria-label={title} className={styles.modal + (wide ? " " + styles.orderModal : "")} onClick={e => e.stopPropagation()}><button data-close className={styles.closeBtn} aria-label="Close" onClick={onClose}><X/></button>{children}</div></div>;
}

function OrderModal({ order: o, payments, shop, fmt, when, customer, product, onClose, onStatus, onPay, onSimulate, onPrint, onChat }: Ctx & { order: Order; payments: Payment[]; onClose: () => void; onStatus: (id: string, s: OrderStatus) => void; onPay: (id: string) => void; onSimulate: (id: string) => void; onPrint: (id: string) => void; onChat: () => void }) {
  const c = customer(o.customerId);
  const pending = payments.find(p => p.status === "Pending");
  const manual = ORDER_STATUSES.filter(s => s !== "Paid" && s !== "Awaiting Payment");
  return <Modal title={`Order ${o.id}`} onClose={onClose} wide>
    <div className={styles.eyebrow}>ORDER DETAILS · <ChannelIcon channel={o.channel} size={13}/> {o.channel.toUpperCase()}</div>
    <h2>{o.id}</h2>
    <div className={styles.orderSummary}><b>{c.name}</b><span>{when(o.createdAt)}</span></div>
    {o.items.map(i => { const p = product(i.productId); return <div className={styles.orderItem} key={i.productId}><div className={styles.productThumb}><Package/></div><div><b>{p.name}</b><small>{i.variant} · Qty {i.qty} · {fmt(i.price)} each</small></div><strong>{fmt(i.price * i.qty)}</strong></div>; })}
    <div className={styles.detailRows}><Detail label="Subtotal" value={fmt(orderSubtotal(o))}/><Detail label="Shipping" value={fmt(o.shipping)}/><Detail label="Total" value={fmt(orderTotal(o))}/><Detail label="Payment" value={o.payment}/><Detail label="Ship to" value={c.address}/></div>
    <div className={styles.payRow}>
      {(o.payment === "Not requested" || o.payment === "Failed") && o.status !== "Cancelled" && <button className={styles.primaryBtn} onClick={() => onPay(o.id)}><CreditCard size={15}/> Create {shop.provider} link</button>}
      {pending && <><span className={styles.mutedText}>Link sent {when(pending.createdAt)}, waiting for {shop.provider}'s webhook.</span><button className={styles.secondaryBtn} onClick={() => onSimulate(o.id)}>Simulate verified payment (demo)</button></>}
    </div>
    <label className={styles.statusLabel}>Update order status</label>
    <div className={styles.statusActions}>{manual.map(s => <button key={s} aria-pressed={o.status === s} className={o.status === s ? styles.statusSelected : ""} onClick={() => onStatus(o.id, s)}>{s}</button>)}</div>
    <p className={styles.mutedText}>Paid is only set by a verified payment webhook, never by hand.</p>
    <label className={styles.statusLabel}>Activity</label>
    <ol className={styles.timeline}>{[...o.history].reverse().map((h, i) => <li key={i}><b>{h.status}</b><span>{when(h.at)} · {h.by}</span></li>)}</ol>
    <div className={styles.modalBtns}><button className={styles.secondaryBtn} onClick={() => onPrint(o.id)}><Printer size={15}/> Print packing slip</button><button className={styles.secondaryBtn} onClick={onChat}><MessageCircle size={15}/> Open inbox</button></div>
  </Modal>;
}

function PayModal({ order, shop, fmt, customer, onClose, onCreate }: Ctx & { order: Order; onClose: () => void; onCreate: (id: string) => void }) {
  return <Modal title="Create payment request" onClose={onClose}>
    <div className={styles.modalIcon}><CreditCard/></div><h2>Payment request</h2>
    <p>{shop.provider} isn't connected yet, so this creates a demo request only. No link is sent and no money is collected.</p>
    <div className={styles.detailRows}><Detail label="Order" value={order.id}/><Detail label="Customer" value={customer(order.customerId).name}/><Detail label="Send via" value={order.channel}/><Detail label="Methods" value={shop.providerMethods}/><Detail label="Expires" value="24 hours after sending"/></div>
    <div className={styles.qrPreview}><div className={styles.fakeQr} aria-hidden>QR</div><div><b>{shop.provider} (demo)</b><small>Amount is calculated from the order</small><strong>{fmt(orderTotal(order))}</strong></div></div>
    <button className={styles.primaryBtn + " " + styles.fullBtn} onClick={() => onCreate(order.id)}>Create demo payment request</button>
  </Modal>;
}

function NewOrderModal({ data, fmt, customerId, onClose, onCreate }: Ctx & { customerId: string; onClose: () => void; onCreate: (c: string, p: string, q: number, v: string) => void }) {
  const [cid, setCid] = useState(customerId);
  const [pid, setPid] = useState(data.products.find(p => p.stock > 0)?.id ?? data.products[0].id);
  const p = data.products.find(x => x.id === pid)!;
  const [variant, setVariant] = useState(p.variants[0]);
  const [qty, setQty] = useState(1);
  useEffect(() => setVariant(p.variants[0]), [pid]);
  const err = p.stock === 0 ? "This product is out of stock." : qty < 1 || !Number.isInteger(qty) ? "Quantity must be a whole number of 1 or more." : qty > p.stock ? `Only ${p.stock} in stock.` : "";
  return <Modal title="Create order" onClose={onClose}>
    <div className={styles.modalIcon}><ShoppingBag/></div><h2>Create order</h2><p>Stock is reserved as soon as the order is created.</p>
    <label htmlFor="no-c">Customer</label><select id="no-c" className={styles.field} value={cid} onChange={e => setCid(e.target.value)}>{data.customers.map(c => <option key={c.id} value={c.id}>{c.name} · {c.channel}</option>)}</select>
    <label htmlFor="no-p">Product</label><select id="no-p" className={styles.field} value={pid} onChange={e => setPid(e.target.value)}>{data.products.map(x => <option key={x.id} value={x.id}>{x.name} · {fmt(x.price)} · {x.stock} left</option>)}</select>
    <label htmlFor="no-v">Variant</label><select id="no-v" className={styles.field} value={variant} onChange={e => setVariant(e.target.value)}>{p.variants.map(v => <option key={v}>{v}</option>)}</select>
    <label htmlFor="no-q">Quantity</label><input id="no-q" className={styles.field} type="number" min={1} value={qty} onChange={e => setQty(+e.target.value)}/>
    {err && <p className={styles.formError} role="alert">{err}</p>}
    <button className={styles.primaryBtn + " " + styles.fullBtn} disabled={!!err} onClick={() => onCreate(cid, pid, qty, variant)}>Create order · {fmt(p.price * qty)}</button>
  </Modal>;
}

function AddProductModal({ shop, data, onClose, onAdd }: Ctx & { onClose: () => void; onAdd: (p: Product) => void }) {
  const [f, setF] = useState({ name: "", sku: "", price: "", stock: "", variants: "" });
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement>) => setF({ ...f, [k]: e.target.value });
  const err = !f.name.trim() ? "Enter a product name." : !f.sku.trim() ? "Enter a SKU." : data.products.some(p => p.sku.toLowerCase() === f.sku.trim().toLowerCase()) ? "That SKU is already used." : !(+f.price > 0) ? `Enter a price above 0 (${shop.currency}).` : !(Number.isInteger(+f.stock) && +f.stock >= 0) || f.stock === "" ? "Stock must be a whole number." : "";
  return <Modal title="Add product" onClose={onClose}>
    <div className={styles.modalIcon}><Boxes/></div><h2>Add product</h2><p>Saved for this demo session only.</p>
    <label htmlFor="ap-n">Name</label><input id="ap-n" className={styles.field} value={f.name} onChange={set("name")}/>
    <label htmlFor="ap-s">SKU</label><input id="ap-s" className={styles.field} value={f.sku} onChange={set("sku")}/>
    <label htmlFor="ap-p">Price ({shop.currency})</label><input id="ap-p" className={styles.field} type="number" min={0} value={f.price} onChange={set("price")}/>
    <label htmlFor="ap-q">Stock</label><input id="ap-q" className={styles.field} type="number" min={0} value={f.stock} onChange={set("stock")}/>
    <label htmlFor="ap-v">Variants (comma separated, optional)</label><input id="ap-v" className={styles.field} value={f.variants} onChange={set("variants")}/>
    {err && <p className={styles.formError}>{err}</p>}
    <button className={styles.primaryBtn + " " + styles.fullBtn} disabled={!!err} onClick={() => onAdd({ id: `p${Date.now()}`, name: f.name.trim(), sku: f.sku.trim(), price: +f.price, stock: +f.stock, variants: f.variants.split(",").map(v => v.trim()).filter(Boolean).concat(f.variants.trim() ? [] : ["Standard"]), keywords: f.name.toLowerCase().split(/\s+/).filter(w => w.length > 3), sync: "Waiting for Meta", syncNote: "Sending to Meta" })}>Add product</button>
  </Modal>;
}

const GUIDES: Record<string, (s: typeof SHOPS.sg) => string[]> = {
  Instagram: () => ["Switch your Instagram to a Professional account and link it to a Facebook Page.", "In Meta for Developers, add Instagram messaging to the TapSell app.", "Submit app review for instagram_manage_messages with a screen recording of the inbox.", "After approval, connect your account here with Facebook Login."],
  Messenger: () => ["Make sure you're an admin of the Facebook Page.", "Add Messenger to the TapSell app in Meta for Developers.", "Submit app review for pages_messaging with a screen recording.", "After approval, connect the Page here."],
  Razorpay: () => ["Create or log in to your Razorpay account and complete KYC.", "Create API keys in Test mode first.", "Add the TapSell webhook URL and select payment_link.paid, payment.failed and refund.processed.", "Paste the keys in TapSell. They're stored on the server, never in the browser."],
  HitPay: () => ["Create a HitPay business account and complete verification.", "Turn on PayNow QR and cards.", "Create an API key and salt in sandbox first.", "Add the TapSell webhook URL. TapSell checks the HMAC signature on every payment."],
  Claude: () => ["Create an Anthropic API key for TapSell.", "TapSell sends the customer message plus your product list, never payment details.", "Replies stay drafts until approved, unless you choose Automatic mode for safe categories.", "Every AI and human message is kept in the audit log."],
};
function GuideModal({ name, shop, onClose }: { name: string; shop: typeof SHOPS.sg; onClose: () => void }) {
  return <Modal title={`Connect ${name}`} onClose={onClose}><div className={styles.modalIcon}><Activity/></div><h2>Connect {name}</h2><p>Setup steps. This demo doesn't store credentials.</p><ol className={styles.guideList}>{(GUIDES[name] ?? (() => ["Setup guide coming soon."]))(shop).map(s => <li key={s}>{s}</li>)}</ol><button className={styles.primaryBtn + " " + styles.fullBtn} onClick={onClose}>Got it</button></Modal>;
}

/* ---------------- Small pieces ---------------- */
function initials(n: string) { return n.split(" ").map(w => w[0]).join("").slice(0, 2).toUpperCase(); }
function Metric({ icon: Icon, label, value, change, sub }: any) { const neg = change?.startsWith("-"); return <div className={styles.metric}><div className={styles.metricTop}><span>{label}</span><div className={styles.metricIcon} aria-hidden><Icon size={17}/></div></div><strong>{value}</strong><div className={styles.metricFoot}>{change && <b className={neg ? styles.negative : ""}>{neg ? "↘" : "↗"} {change.replace("-", "")}</b>}<span>{sub || ""}</span></div></div>; }
function Status({ status }: { status: string }) { const cls = status.toLowerCase().replace(/[^a-z]/g, ""); return <span className={`${styles.status} ${styles[cls] || ""}`}>{status}</span>; }
function OrdersTable({ orders, fmt, when, customer, itemLabel, openOrder, picked, onPick, showPrinted }: { orders: Order[]; fmt: Ctx["fmt"]; when: Ctx["when"]; customer: Ctx["customer"]; itemLabel: Ctx["itemLabel"]; openOrder: Ctx["openOrder"]; picked?: string[]; onPick?: (ids: string[]) => void; showPrinted?: boolean }) {
  const all = !!orders.length && orders.every(o => picked?.includes(o.id));
  return <div className={styles.tableWrap}><table className={styles.ordersTable}><thead><tr>{onPick && <th><input type="checkbox" aria-label="Select all" checked={all} onChange={() => onPick(all ? [] : orders.map(o => o.id))}/></th>}<th>ORDER</th><th>CUSTOMER</th><th>ITEMS</th><th>TOTAL</th><th>STATUS</th><th>PAYMENT</th><th>CHANNEL</th>{showPrinted && <th>PRINTED</th>}</tr></thead>
    <tbody>{orders.map(o => <tr key={o.id} tabIndex={0} aria-label={`Open order ${o.id}`} onClick={() => openOrder(o.id)} onKeyDown={e => e.key === "Enter" && openOrder(o.id)}>
      {onPick && <td onClick={e => e.stopPropagation()}><input type="checkbox" aria-label={`Select ${o.id}`} checked={!!picked?.includes(o.id)} onChange={e => onPick(e.target.checked ? [...(picked ?? []), o.id] : (picked ?? []).filter(x => x !== o.id))}/></td>}
      <td><b>{o.id}</b><small>{when(o.createdAt)}</small></td><td>{customer(o.customerId).name}</td><td>{itemLabel(o)}</td><td><b>{fmt(orderTotal(o))}</b></td><td><Status status={o.status}/></td><td><Status status={o.payment}/></td><td><span className={styles.channelText}><ChannelTag channel={o.channel}/></span></td>{showPrinted && <td>{o.printed ? "Yes" : "No"}</td>}
    </tr>)}</tbody></table>{orders.length === 0 && <div className={styles.empty}>No orders here yet.</div>}</div>;
}
function StatusLine({ color, label, value }: any) { return <div className={styles.statusLine}><span><i className={styles[color]}/>{label}</span><b>{value}</b></div>; }
function Channel({ icon, name, count, percent }: any) { return <div className={styles.channelRow}><div className={styles.channelMark} aria-hidden>{icon}</div><div><b>{name}</b><small>{count}</small></div><div className={styles.channelProgress}><i style={{ width: percent }}/></div><strong>{percent}</strong></div>; }
function Quick({ icon: Icon, label, onClick }: any) { return <button className={styles.quickAction} onClick={onClick}><Icon size={17} aria-hidden/><span>{label}</span><ArrowUpRight size={14} aria-hidden/></button>; }
function Detail({ label, value }: { label: string; value: string }) { return <div className={styles.detailRow}><span>{label}</span><b>{value}</b></div>; }
function Integration({ name, detail, mark, status, onGuide }: { name: string; detail: string; mark: React.ReactNode; status: string; onGuide: () => void }) { return <section className={styles.panel + " " + styles.integrationCard}><div className={styles.integrationMark} aria-hidden>{mark}</div><div><h3>{name}</h3><p>{detail}</p></div><Status status={status}/><button className={styles.secondaryBtn} onClick={onGuide}>View setup guide <ArrowUpRight size={14}/></button></section>; }
function SalesChart({ values, fmt, range }: { values: number[]; fmt: (v: number) => string; range: number }) {
  const max = Math.max(1, ...values);
  const pts = values.map((v, i) => [values.length > 1 ? (i / (values.length - 1)) * 620 : 0, 160 - (v / max) * 140]);
  const line = pts.map((p, i) => `${i ? "L" : "M"}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(" ");
  const labels = Array.from({ length: 5 }, (_, i) => { const d = new Date(Date.now() - (range - 1 - Math.round((i / 4) * (range - 1))) * DAY); return d.toLocaleDateString(undefined, { day: "numeric", month: "short" }); });
  return <div className={styles.chart} role="img" aria-label={`Paid revenue per day for the last ${range} days, peak ${fmt(max)}`}><div className={styles.yLabels}><span>{fmt(max)}</span><span>{fmt(max / 2)}</span><span>0</span></div><svg viewBox="0 0 620 170" preserveAspectRatio="none"><defs><linearGradient id="fill" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#2864c5" stopOpacity=".18"/><stop offset="1" stopColor="#2864c5" stopOpacity="0"/></linearGradient></defs><path d={`${line} L620 170 L0 170Z`} fill="url(#fill)"/><path d={line} fill="none" stroke="#2864c5" strokeWidth="2.5" vectorEffect="non-scaling-stroke"/></svg><div className={styles.xLabels}>{labels.map((l, i) => <span key={i}>{l}</span>)}</div></div>;
}
function pageDescription(s: Page) { return ({ "Unified Inbox": "Every customer conversation, organised in one place.", Orders: "Manage, track and fulfil every customer order.", Payments: "Payment requests and verified payments.", "Print Centre": "Packing slips and pick lists for dispatch.", Products: "Your catalogue and stock levels.", Customers: "A single view of your customers and purchase history.", Automations: "Automate repetitive conversations while keeping control.", Integrations: "Connect your sales channels, payments and AI.", Settings: "Store profile and workspace preferences." } as Record<string, string>)[s] || ""; }
