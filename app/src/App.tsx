import React, { useMemo, useState } from "react";
import {
  Activity, ArrowRight, ArrowUpRight, Bell, Bot, Boxes, Check, CheckCircle2,
  ChevronDown, CircleHelp, Clock3, CreditCard, Facebook, Filter, Globe2,
  Instagram, LayoutDashboard, Link2, Menu, MessageCircle, MessageSquare,
  MoreHorizontal, Package, Plug, Search, Send, Settings, ShieldCheck,
  ShoppingBag, Sparkles, TrendingUp, Truck, Users, Wallet, X, Zap
} from "lucide-react";
import styles from "./_index.module.css";

type Tab = "Overview" | "Unified inbox" | "Orders" | "Connected channels" | "Inventory sources" | "AI workforce" | "Settings";
type Channel = "Instagram" | "WhatsApp" | "Facebook";

const conversations = [
  { id: 1, name: "Priya Nair", handle: "@priya.nair", channel: "WhatsApp" as Channel, time: "2 min", unread: 2, initials: "PN", color: "mint", preview: "Is the linen tote available in natural?", messages: [{ from: "customer", text: "Hi! Is the linen tote available in natural?" }, { from: "ai", text: "I can check the connected catalogue for you. One moment!" }, { from: "customer", text: "Also, can it be delivered this week?" }] },
  { id: 2, name: "Aarav Menon", handle: "@aarav.m", channel: "Instagram" as Channel, time: "14 min", unread: 1, initials: "AM", color: "lilac", preview: "Thanks, I have made the payment.", messages: [{ from: "customer", text: "Do you have the Everyday Linen Shirt in navy?" }, { from: "ai", text: "The connected catalogue shows navy in stock. Would you like me to prepare an order?" }, { from: "customer", text: "Thanks, I have made the payment." }] },
  { id: 3, name: "Daniel Tan", handle: "@dan.tan", channel: "Facebook" as Channel, time: "38 min", unread: 0, initials: "DT", color: "blue", preview: "Could you share the payment link?", messages: [{ from: "customer", text: "I'd like to order two ceramic mugs." }, { from: "customer", text: "Could you share the payment link?" }] },
  { id: 4, name: "Mei Lin", handle: "@meilin", channel: "Instagram" as Channel, time: "1 hr", unread: 0, initials: "ML", color: "peach", preview: "When will my parcel arrive?", messages: [{ from: "customer", text: "When will my parcel arrive?" }] },
  { id: 5, name: "Kavitha Rao", handle: "@kavitha.r", channel: "WhatsApp", time: "3 hr", unread: 0, initials: "KR", color: "rose", preview: "I'd like to add a gift note.", messages: [{ from: "customer", text: "I'd like to add a gift note to my order." }] }
];

const seedOrders = [
  { id: "TP-2048", customer: "Aarav Menon", item: "Everyday Linen Shirt", total: "S$68.00", status: "Ready to pack", channel: "Instagram" as Channel, age: "Today, 10:42" },
  { id: "TP-2047", customer: "Priya Nair", item: "Ceramic Coffee Set × 2", total: "S$92.00", status: "Payment pending", channel: "WhatsApp" as Channel, age: "Today, 10:18" },
  { id: "TP-2046", customer: "Daniel Tan", item: "Canvas Tote Bag", total: "S$24.00", status: "Awaiting approval", channel: "Facebook" as Channel, age: "Today, 09:56" },
  { id: "TP-2045", customer: "Mei Lin", item: "Minimal Desk Lamp", total: "S$115.00", status: "Shipped", channel: "Instagram" as Channel, age: "Yesterday" },
  { id: "TP-2044", customer: "Kavitha Rao", item: "Botanical Gift Box", total: "S$54.00", status: "Processing", channel: "WhatsApp" as Channel, age: "Yesterday" }
];

const products = [
  { name: "Everyday Linen Shirt", sku: "LIN-001", source: "Meta catalogue", stock: "18 available", price: "S$68.00", state: "Synced" },
  { name: "Canvas Tote Bag", sku: "BAG-014", source: "Shopify", stock: "7 available", price: "S$24.00", state: "Synced" },
  { name: "Ceramic Coffee Set", sku: "CER-009", source: "Meta catalogue", stock: "3 available", price: "S$46.00", state: "Synced" },
  { name: "Botanical Gift Box", sku: "GFT-022", source: "Shopify", stock: "Low stock", price: "S$54.00", state: "Review" }
];

function ChannelIcon({ channel, size = 17 }: { channel: Channel; size?: number }) {
  if (channel === "Instagram") return <Instagram size={size} />;
  if (channel === "Facebook") return <Facebook size={size} />;
  return <MessageCircle size={size} />;
}
function Logo({ light = false }: { light?: boolean }) {
  return <div className={light ? styles.logoLight : styles.logo}><span className={styles.logoMark}><Zap size={19} fill="currentColor" /></span><span>tapso<span className={styles.logoDot}>.</span>ai</span></div>;
}
function Pill({ children, tone = "neutral" }: { children: React.ReactNode; tone?: string }) {
  return <span className={styles.pill + " " + (styles[tone] || "")}>{children}</span>;
}
function Button({ children, onClick, kind = "primary", small = false }: { children: React.ReactNode; onClick?: () => void; kind?: "primary" | "secondary" | "ghost"; small?: boolean }) {
  return <button onClick={onClick} className={styles[kind + "Button"] + (small ? " " + styles.smallButton : "")}>{children}</button>;
}

export default function App() {
  const [workspace, setWorkspace] = useState(false);
  const [active, setActive] = useState<Tab>("Overview");
  const [mobileNav, setMobileNav] = useState(false);
  const [selectedChat, setSelectedChat] = useState(0);
  const [query, setQuery] = useState("");
  const [reply, setReply] = useState("The connected catalogue shows this item is available. Would you like me to prepare an order for you?");
  const [orders, setOrders] = useState(seedOrders);
  const [modal, setModal] = useState("");
  const [notice, setNotice] = useState("");
  const [autoApproval, setAutoApproval] = useState(true);
  const [toggles, setToggles] = useState([true, true, false, true]);
  const [channelFilter, setChannelFilter] = useState("All channels");
  const [orderFilter, setOrderFilter] = useState("All");
  const [sent, setSent] = useState(false);
  const selected = conversations[selectedChat];
  const filteredChats = useMemo(() => conversations.filter(c => (channelFilter === "All channels" || c.channel === channelFilter) && (c.name + c.preview).toLowerCase().includes(query.toLowerCase())), [channelFilter, query]);
  const filteredOrders = useMemo(() => orders.filter(o => orderFilter === "All" || o.status === orderFilter), [orders, orderFilter]);
  const announce = (message: string) => { setNotice(message); window.setTimeout(() => setNotice(""), 2800); };
  const openWorkspace = (tab: Tab = "Overview") => { setActive(tab); setWorkspace(true); window.scrollTo(0, 0); };
  const navItems: { name: Tab; icon: React.ElementType; count?: string }[] = [
    { name: "Overview", icon: LayoutDashboard },
    { name: "Unified inbox", icon: MessageSquare, count: "8" },
    { name: "Orders", icon: ShoppingBag, count: "12" },
    { name: "Connected channels", icon: Plug },
    { name: "Inventory sources", icon: Boxes },
    { name: "AI workforce", icon: Bot },
    { name: "Settings", icon: Settings }
  ];

  if (!workspace) return <div className={styles.site}>
    <header className={styles.siteHeader}>
      <a className={styles.brandLink} href="#top"><Logo /></a>
      <nav className={styles.siteNav}><a href="#platform">Platform</a><a href="#how">How it works</a><a href="#integrations">Integrations</a><a href="#trust">Trust & control</a></nav>
      <div className={styles.siteActions}><button className={styles.textLink} onClick={() => openWorkspace()}>Sign in</button><Button onClick={() => openWorkspace()}>Explore workspace <ArrowUpRight size={16}/></Button></div>
      <button className={styles.mobileMenu} onClick={() => setMobileNav(!mobileNav)}><Menu/></button>
    </header>
    {mobileNav && <div className={styles.mobileNav}><a href="#platform" onClick={() => setMobileNav(false)}>Platform</a><a href="#how" onClick={() => setMobileNav(false)}>How it works</a><a href="#integrations" onClick={() => setMobileNav(false)}>Integrations</a><Button onClick={() => openWorkspace()}>Explore workspace</Button></div>}
    <main id="top">
      <section className={styles.hero}>
        <div className={styles.heroGlow}></div>
        <div className={styles.heroCopy}>
          <div className={styles.eyebrow}><span className={styles.liveDot}></span> THE AI WORKFORCE FOR SOCIAL COMMERCE</div>
          <h1>Your business,<br/><span>all connected.</span></h1>
          <p className={styles.heroLead}>One AI layer across WhatsApp, Instagram and Facebook. Keep your tools. Connect your channels. Let AI take care of the busywork — with you in control.</p>
          <div className={styles.heroActions}><Button onClick={() => openWorkspace()}>Explore the platform <ArrowRight size={17}/></Button><a className={styles.secondaryAnchor} href="#how">See how it works <span>↓</span></a></div>
          <div className={styles.heroProof}><div className={styles.avatarStack}><i>W</i><i>S</i><i>+</i></div><span>Built for independent sellers and small teams</span></div>
        </div>
        <div className={styles.heroVisual}>
          <div className={styles.orbit orbitOne}></div><div className={styles.orbit orbitTwo}></div>
          <div className={styles.centralNode}><Logo/><span>AI orchestration</span><div className={styles.nodePulse}></div></div>
          <div className={styles.channelNode nodeInstagram}><Instagram/><b>Instagram</b><small>Messages</small></div>
          <div className={styles.channelNode nodeWhatsapp}><MessageCircle/><b>WhatsApp</b><small>Business</small></div>
          <div className={styles.channelNode nodeFacebook}><Facebook/><b>Facebook</b><small>Messenger</small></div>
          <div className={styles.floatCard floatTop}><span className={styles.floatIcon}><Sparkles size={15}/></span><div><b>AI reply prepared</b><small>Ready for your approval</small></div><CheckCircle2 size={17} className={styles.floatCheck}/></div>
          <div className={styles.floatCard floatBottom}><span className={styles.floatIcon}><Package size={15}/></span><div><b>Stock checked</b><small>From your connected catalogue</small></div><Pill tone="success">Live source</Pill></div>
        </div>
        <div className={styles.heroFoot}><span>CONNECT YOUR EXISTING CHANNELS</span><div><span><Instagram/> Instagram</span><span><MessageCircle/> WhatsApp</span><span><Facebook/> Facebook</span><span><ShoppingBag/> Commerce platforms</span></div></div>
      </section>

      <section className={styles.problemSection} id="platform">
        <div className={styles.sectionIntro}><span className={styles.kicker}>THE PROBLEM</span><h2>Too many tabs.<br/><em>One person doing it all.</em></h2><p>Customer messages arrive everywhere. Stock lives somewhere else. Orders need chasing. tapso.ai connects the systems you already use, so you can focus on the business.</p></div>
        <div className={styles.problemGrid}>
          <article className={styles.problemCard}><span className={styles.problemIcon}><MessageCircle/></span><h3>Scattered conversations</h3><p>Customers message from different channels. Keep the context together without asking them to repeat themselves.</p></article>
          <article className={styles.problemCard}><span className={styles.problemIcon}><Boxes/></span><h3>Disconnected product data</h3><p>Read catalogue and stock information from your existing source instead of maintaining another product database.</p></article>
          <article className={styles.problemCard}><span className={styles.problemIcon}><Clock3/></span><h3>Repetitive admin</h3><p>Let AI prepare replies, organise next steps and draft orders while you stay in charge of important decisions.</p></article>
        </div>
      </section>

      <section className={styles.platformSection}>
        <div className={styles.sectionIntro centered}><span className={styles.kicker}>ONE CONNECTED WORKSPACE</span><h2>Your tools stay yours.<br/><em>AI does the coordination.</em></h2><p>tapso.ai sits between your channels and business tools. It reads permitted information, coordinates workflows and keeps a clear record of actions.</p></div>
        <div className={styles.platformDiagram}>
          <div className={styles.platformSources}><div><Instagram/><b>Instagram</b><small>DMs & catalogue</small></div><div><MessageCircle/><b>WhatsApp</b><small>Business chats</small></div><div><Facebook/><b>Facebook</b><small>Messenger & shop</small></div><div><ShoppingBag/><b>Commerce</b><small>Products & orders</small></div></div>
          <div className={styles.connectorLines}><i></i><i></i><i></i><i></i></div>
          <div className={styles.platformCore}><Logo/><h3>AI integration engine</h3><p>Connect · Understand · Coordinate · Assist</p><div className={styles.coreChips}><span>Unified context</span><span>Permission-aware</span><span>Human approval</span></div></div>
          <div className={styles.connectorLines down}><i></i><i></i><i></i></div>
          <div className={styles.platformOutputs}><span><MessageSquare/> Unified inbox</span><span><Package/> Order workflows</span><span><Sparkles/> AI workforce</span><span><Activity/> Activity & audit</span></div>
        </div>
      </section>

      <section className={styles.featuresSection} id="how">
        <div className={styles.sectionIntro}><span className={styles.kicker}>HOW IT WORKS</span><h2>From first message<br/><em>to fulfilled order.</em></h2><p>One coordinated flow, using the platforms and systems you already have.</p></div>
        <div className={styles.steps}>
          <div className={styles.step}><span>01</span><div className={styles.stepIcon}><Plug/></div><h3>Connect your channels</h3><p>Authorise the accounts and tools you want tapso.ai to work with.</p></div>
          <div className={styles.step}><span>02</span><div className={styles.stepIcon}><Bot/></div><h3>AI understands the enquiry</h3><p>Identify customer intent and check permitted product, policy and order information.</p></div>
          <div className={styles.step}><span>03</span><div className={styles.stepIcon}><ShieldCheck/></div><h3>You approve key actions</h3><p>Review replies, order details and payment requests before they are sent or committed.</p></div>
          <div className={styles.step}><span>04</span><div className={styles.stepIcon}><Truck/></div><h3>Keep the sale moving</h3><p>Coordinate the next steps and reflect updates back to connected systems where supported.</p></div>
        </div>
      </section>

      <section className={styles.integrationsSection} id="integrations">
        <div className={styles.sectionIntro centered}><span className={styles.kicker}>WORKS WITH YOUR STACK</span><h2>Bring your channels.<br/><em>Keep your source of truth.</em></h2><p>Start with social conversations. Connect commerce and payment systems as your workflow grows.</p></div>
        <div className={styles.integrationGrid}>
          <div className={styles.integrationCard}><span className={styles.brandIcon instagram}><Instagram/></span><div><b>Instagram</b><small>Professional account messaging</small></div><Pill tone="planned">Meta API</Pill></div>
          <div className={styles.integrationCard}><span className={styles.brandIcon whatsapp}><MessageCircle/></span><div><b>WhatsApp Business</b><small>Business Platform messaging</small></div><Pill tone="planned">Meta API</Pill></div>
          <div className={styles.integrationCard}><span className={styles.brandIcon facebook}><Facebook/></span><div><b>Facebook Messenger</b><small>Page conversations</small></div><Pill tone="planned">Meta API</Pill></div>
          <div className={styles.integrationCard}><span className={styles.brandIcon commerce}><ShoppingBag/></span><div><b>Shopify</b><small>Products, inventory & orders</small></div><Pill>Planned</Pill></div>
          <div className={styles.integrationCard}><span className={styles.brandIcon commerce}><Globe2/></span><div><b>WooCommerce</b><small>Store catalogue & order data</small></div><Pill>Planned</Pill></div>
          <div className={styles.integrationCard}><span className={styles.brandIcon payments}><CreditCard/></span><div><b>Payment providers</b><small>Payment links & verified status</small></div><Pill>Planned</Pill></div>
        </div>
        <p className={styles.integrationNote}>Availability depends on provider APIs, account eligibility, permissions and approval. Integrations shown here are product roadmap targets, not active connections.</p>
      </section>

      <section className={styles.controlSection} id="trust">
        <div className={styles.controlVisual}><div className={styles.controlWindow}><div className={styles.controlTop}><span></span><span></span><span></span><b>Action approval</b></div><div className={styles.approvalItem}><span className={styles.approvalIcon}><MessageSquare/></span><div><b>Customer reply</b><small>Drafted from connected product details</small></div><Pill tone="success">Review</Pill></div><div className={styles.approvalItem}><span className={styles.approvalIcon}><ShoppingBag/></span><div><b>Order TP-2051</b><small>2 items · S$92.00</small></div><Pill tone="warning">Approval needed</Pill></div><div className={styles.approvalItem}><span className={styles.approvalIcon}><CreditCard/></span><div><b>Payment request</b><small>Not sent to customer</small></div><Pill>Draft</Pill></div><div className={styles.approvalButtons}><button>Make changes</button><button><Check size={14}/> Approve actions</button></div></div></div>
        <div className={styles.controlCopy}><span className={styles.kicker}>AUTONOMY WITH GUARDRAILS</span><h2>AI moves work forward.<br/><em>You stay in control.</em></h2><p>Automation should earn trust. Set what AI can do, what it can prepare and what always needs your approval.</p><ul><li><CheckCircle2/> Approve important customer-facing actions</li><li><CheckCircle2/> Restrict access by connected account and permission</li><li><CheckCircle2/> Keep an audit trail of AI suggestions and actions</li><li><CheckCircle2/> Never treat an unverified payment as paid</li></ul><Button onClick={() => openWorkspace("AI workforce")}>Explore AI controls <ArrowRight size={16}/></Button></div>
      </section>

      <section className={styles.ctaSection}><div><span className={styles.kicker}>BUILT FOR THE WAY YOU SELL</span><h2>Less switching.<br/><em>More selling.</em></h2><p>Help shape a more connected way to run a small business.</p><Button onClick={() => openWorkspace()}>Explore the demo workspace <ArrowUpRight size={16}/></Button></div><div className={styles.ctaOrb}><div><Zap size={38} fill="currentColor"/><b>tapso.ai</b><small>Your AI business layer</small></div></div></section>
    </main>
    <footer className={styles.footer}><Logo/><span>© 2026 tapso.ai. Your channels. Your tools. One AI workforce.</span><div><a href="#platform">Platform</a><a href="#integrations">Integrations</a><a href="#trust">Trust</a></div></footer>
  </div>;

  return <div className={styles.appShell}>
    <aside className={styles.sidebar + (mobileNav ? " " + styles.sidebarOpen : "")}>
      <div className={styles.sideBrand}><Logo/><button className={styles.closeNav} onClick={() => setMobileNav(false)}><X size={18}/></button></div>
      <div className={styles.workspaceSelect}><div className={styles.workspaceAvatar}>S</div><div><b>Studio & Co.</b><small>Demo workspace · Singapore</small></div><ChevronDown size={15}/></div>
      <div className={styles.navLabel}>WORKSPACE</div>
      <nav className={styles.sideNav}>{navItems.map(item => <button key={item.name} onClick={() => { setActive(item.name); setMobileNav(false); }} className={active === item.name ? styles.navActive : ""}><item.icon size={18}/><span>{item.name}</span>{item.count && <em>{item.count}</em>}</button>)}</nav>
      <div className={styles.sideBottom}><div className={styles.helpCard}><CircleHelp size={18}/><div><b>Need a hand?</b><small>Explore the platform guide</small></div><ArrowUpRight size={14}/></div><button className={styles.backToSite} onClick={() => setWorkspace(false)}>← Back to tapso.ai website</button><div className={styles.userCard}><div className={styles.userAvatar}>SA</div><div><b>Store Admin</b><small>Demo account</small></div><MoreHorizontal size={18}/></div></div>
    </aside>
    {mobileNav && <button className={styles.scrim} onClick={() => setMobileNav(false)} aria-label="Close menu"/>}
    <main className={styles.appMain}>
      <header className={styles.appTopbar}><button className={styles.mobileMenu} onClick={() => setMobileNav(true)}><Menu/></button><div className={styles.breadcrumb}>Workspace <span>/</span> <b>{active}</b></div><div className={styles.topbarRight}><Pill tone="demo">DEMO DATA</Pill><button className={styles.topIcon} onClick={() => announce("You're all caught up.")}><Bell size={18}/></button><div className={styles.userAvatar}>SA</div></div></header>
      <div className={styles.appContent}>
        <div className={styles.pageHeader}><div><span className={styles.pageEyebrow}>TAPSO.AI WORKSPACE</span><h1>{active === "Overview" ? "Good afternoon, Admin" : active}</h1><p>{active === "Overview" ? "A connected view of your conversations, orders and business tools." : tabDescription(active)}</p></div><div className={styles.pageActions}>{active === "Orders" && <Button kind="secondary" small onClick={() => announce("Print preview is available when an order source is connected.")}>Print orders</Button>}<Button small onClick={() => setModal("connect")}> <Plus size={15}/> Connect a channel</Button></div></div>
        {active === "Overview" && <Overview orders={orders} onNavigate={openWorkspace} onConnect={() => setModal("connect")}/>}
        {active === "Unified inbox" && <section className={styles.inboxGrid}><div className={styles.panel + " " + styles.inboxList}><div className={styles.panelHeading}><div><h3>Conversations</h3><small>Sample conversations across channels</small></div><button className={styles.iconButton}><Filter size={16}/></button></div><div className={styles.searchField}><Search size={16}/><input value={query} onChange={e => setQuery(e.target.value)} placeholder="Search people or messages"/></div><div className={styles.filterRow}>{["All channels","Instagram","WhatsApp","Facebook"].map(f => <button className={channelFilter === f ? styles.filterActive : ""} key={f} onClick={() => setChannelFilter(f)}>{f}</button>)}</div>{filteredChats.map(c => <button key={c.id} className={selectedChat === conversations.indexOf(c) ? styles.chatRow + " " + styles.chatSelected : styles.chatRow} onClick={() => { setSelectedChat(conversations.indexOf(c)); setReply("Thanks for your message! I'll check the latest details from the connected source and get back to you."); }}><div className={styles.chatAvatar + " " + styles[c.color]}>{c.initials}</div><div className={styles.chatSummary}><div><b>{c.name}</b><time>{c.time}</time></div><p>{c.preview}</p><small><ChannelIcon channel={c.channel} size={12}/> {c.channel}</small></div>{c.unread > 0 && <i className={styles.unreadDot}>{c.unread}</i>}</button>)}</div>
          <div className={styles.panel + " " + styles.chatWindow}><div className={styles.chatWindowHead}><div className={styles.chatAvatar + " " + styles[selected.color]}>{selected.initials}</div><div><b>{selected.name}</b><small>{selected.handle} · <ChannelIcon channel={selected.channel} size={12}/> {selected.channel}</small></div><button className={styles.iconButton}><MoreHorizontal/></button></div><div className={styles.chatMessages}><div className={styles.chatDate}>TODAY</div>{selected.messages.map((m,i) => <div key={i} className={m.from === "customer" ? styles.customerBubble : styles.aiBubble}>{m.text}{m.from === "ai" && <small><Sparkles size={11}/> AI-assisted sample</small>}</div>)}<div className={styles.aiSuggestion}><Sparkles size={14}/> Suggested reply · Check source before sending</div></div><div className={styles.replyComposer}><textarea value={reply} onChange={e => setReply(e.target.value)} rows={3}/><div><span><ShieldCheck size={13}/> Draft only · Not connected to a live channel</span><Button small onClick={() => announce("Demo only: connect a channel to send messages.")}><Send size={14}/> Send reply</Button></div></div></div></section>}
        {active === "Orders" && <section className={styles.panel}><div className={styles.panelHeading}><div><h3>Order activity</h3><small>Illustrative records — not stored or synced</small></div><select className={styles.select} value={orderFilter} onChange={e => setOrderFilter(e.target.value)}><option>All</option>{Array.from(new Set(orders.map(o => o.status))).map(s => <option key={s}>{s}</option>)}</select></div><div className={styles.tableWrap}><table><thead><tr><th>ORDER</th><th>CUSTOMER</th><th>ITEM</th><th>CHANNEL</th><th>TOTAL</th><th>STATUS</th><th></th></tr></thead><tbody>{filteredOrders.map(o => <tr key={o.id}><td><b>{o.id}</b><small>{o.age}</small></td><td>{o.customer}</td><td>{o.item}</td><td><span className={styles.channelText}><ChannelIcon channel={o.channel} size={14}/>{o.channel}</span></td><td><b>{o.total}</b></td><td><Pill tone={o.status === "Ready to pack" || o.status === "Shipped" ? "success" : o.status === "Awaiting approval" ? "warning" : "neutral"}>{o.status}</Pill></td><td><button className={styles.iconButton} onClick={() => announce("Order details are sample data in this demo.")}><MoreHorizontal size={17}/></button></td></tr>)}</tbody></table></div></section>}
        {active === "Connected channels" && <section className={styles.connectionGrid}><ConnectionCard icon={<Instagram/>} name="Instagram" detail="Professional account messaging and permitted account data" tone="instagram" onConnect={() => setModal("Instagram")}/><ConnectionCard icon={<MessageCircle/>} name="WhatsApp Business" detail="Business Platform messaging and supported catalogue access" tone="whatsapp" onConnect={() => setModal("WhatsApp Business")}/><ConnectionCard icon={<Facebook/>} name="Facebook Messenger" detail="Page conversations and connected commerce data" tone="facebook" onConnect={() => setModal("Facebook Messenger")}/><ConnectionCard icon={<ShoppingBag/>} name="Shopify" detail="Products, stock and orders from your store" tone="commerce" onConnect={() => setModal("Shopify")}/><ConnectionCard icon={<Globe2/>} name="WooCommerce" detail="Product and order data from your store" tone="commerce" onConnect={() => setModal("WooCommerce")}/><ConnectionCard icon={<CreditCard/>} name="Payment provider" detail="Payment links and verified payment events" tone="payments" onConnect={() => setModal("Payment provider")}/></section>}
        {active === "Inventory sources" && <><div className={styles.infoBanner}><ShieldCheck size={19}/><div><b>Your inventory stays in its original system.</b><span>tapso.ai is designed to read stock and catalogue details from a connected source. This demo uses sample data only.</span></div></div><section className={styles.panel}><div className={styles.panelHeading}><div><h3>Connected product sources</h3><small>Illustrative catalogue view · no duplicate inventory database</small></div><Button kind="secondary" small onClick={() => setModal("source")}> <Plus size={14}/> Add source</Button></div><div className={styles.tableWrap}><table><thead><tr><th>PRODUCT</th><th>SKU</th><th>SOURCE OF TRUTH</th><th>AVAILABLE STOCK</th><th>PRICE</th><th>SYNC</th></tr></thead><tbody>{products.map(p => <tr key={p.sku}><td><b>{p.name}</b></td><td>{p.sku}</td><td>{p.source}</td><td>{p.stock}</td><td>{p.price}</td><td><Pill tone={p.state === "Synced" ? "success" : "warning"}>{p.state}</Pill></td></tr>)}</tbody></table></div></section><p className={styles.mutedNote}>A live connection must confirm the actual catalogue owner, field permissions, stock update capabilities and sync rules before this view can show real availability.</p></>}
        {active === "AI workforce" && <div className={styles.aiLayout}><section className={styles.panel}><div className={styles.panelHeading}><div><h3>AI operating mode</h3><small>Choose how much autonomy to grant</small></div><Pill tone="success">Supervised mode</Pill></div><div className={styles.modeCard}><div className={styles.modeIcon}><ShieldCheck/></div><div><b>Supervised AI</b><p>AI can classify enquiries, look up permitted information and prepare drafts. Important actions wait for your approval.</p></div><span className={styles.modeOn}>ACTIVE</span></div><div className={styles.settingRow}><div><b>Require approval before sending replies</b><small>Recommended while onboarding and testing</small></div><button className={autoApproval ? styles.toggleOn : styles.toggle} onClick={() => setAutoApproval(!autoApproval)}><i/></button></div><div className={styles.permissionList}><h4>AI permissions</h4>{["Answer common questions using approved business information","Look up product details from connected sources","Prepare draft orders for owner review","Prepare payment requests for owner review"].map((item,i) => <div className={styles.permission} key={item}><CheckCircle2 size={17}/><span>{item}</span><Pill tone="success">Allowed</Pill></div>)}</div></section><section className={styles.panel}><div className={styles.panelHeading}><div><h3>Actions that need approval</h3><small>Financial and customer-impacting actions</small></div></div><div className={styles.approvalRules}>{["Confirm an order","Send a payment request","Apply a non-standard discount","Issue a refund or adjustment","Send a bulk campaign"].map(t => <div key={t}><ShieldCheck size={17}/><span>{t}</span><Pill tone="warning">Approval required</Pill></div>)}</div><div className={styles.noticeBox}><Zap size={17}/><p>AI cannot mark an order as paid without a verified payment-provider event. All connected actions should be permission-scoped and auditable.</p></div></section></div>}
        {active === "Settings" && <section className={styles.panel}><div className={styles.panelHeading}><div><h3>Workspace preferences</h3><small>Demo settings — changes are temporary</small></div></div>{["Daily conversation summary","Notify me when an order needs approval","Flag low-stock products from connected sources","Weekly business activity digest"].map((item,i) => <div className={styles.settingRow} key={item}><div><b>{item}</b><small>{i === 2 ? "Only when the connected source exposes stock data" : "Manage your workspace notifications"}</small></div><button className={toggles[i] ? styles.toggleOn : styles.toggle} onClick={() => setToggles(old => old.map((v,j) => i === j ? !v : v))}><i/></button></div>)}<div className={styles.infoBanner}><ShieldCheck/><div><b>Data minimisation by design</b><span>Business records remain with their original providers. A production integration still needs secure token handling, minimal operational logs, retention controls and audit events.</span></div></div></section>}
      </div>
    </main>
    {notice && <div className={styles.toast}><CheckCircle2 size={17}/>{notice}</div>}
    {modal && <div className={styles.modalBackdrop} onClick={() => setModal("")}><div className={styles.modal} onClick={e => e.stopPropagation()}><button className={styles.modalClose} onClick={() => setModal("")}><X/></button><div className={styles.modalIcon}><Plug/></div><span className={styles.kicker}>INTEGRATION SETUP</span><h2>{modal === "connect" ? "Connect a business channel" : "Connect " + modal}</h2><p>This preview does not yet request account permissions or connect to a live provider. A production setup will use the provider's official authorisation flow, required app review and scoped permissions.</p><div className={styles.modalChecklist}><span><CheckCircle2/> Authorise the business account</span><span><CheckCircle2/> Review requested permissions</span><span><CheckCircle2/> Choose the source of truth</span><span><CheckCircle2/> Test access before enabling automation</span></div><Button onClick={() => setModal("")}>Got it</Button></div></div>}
  </div>;
}

function tabDescription(tab: Tab) {
  const descriptions: Record<Tab,string> = {
    "Overview": "A connected view of your business.",
    "Unified inbox": "Keep customer conversations together across your connected channels.",
    "Orders": "Coordinate order activity without creating another system of record.",
    "Connected channels": "Authorise the channels and tools you already use.",
    "Inventory sources": "Read catalogue and stock from the system that owns your inventory.",
    "AI workforce": "Configure what your AI assistant can do and when you need to approve.",
    "Settings": "Manage workspace preferences and data controls."
  };
  return descriptions[tab];
}

function Overview({ orders, onNavigate, onConnect }: { orders: typeof seedOrders; onNavigate: (tab: Tab) => void; onConnect: () => void }) {
  return <>
    <div className={styles.demoNotice}><span><Activity size={16}/> DEMONSTRATION WORKSPACE</span><p>All figures and records below are illustrative. No live accounts are connected.</p></div>
    <div className={styles.metricGrid}><Metric icon={<MessageSquare/>} label="Open conversations" value="24" delta="+6 today" /><Metric icon={<ShoppingBag/>} label="Orders to review" value="12" delta="Across 3 channels"/><Metric icon={<Wallet/>} label="Payment follow-ups" value="S$486" delta="6 sample orders"/><Metric icon={<Boxes/>} label="Inventory sources" value="2" delta="Meta catalogue + Shopify"/></div>
    <div className={styles.overviewColumns}><section className={styles.panel}><div className={styles.panelHeading}><div><h3>Recent order activity</h3><small>Across connected sales channels</small></div><button className={styles.inlineLink} onClick={() => onNavigate("Orders")}>View orders <ArrowUpRight size={14}/></button></div><div className={styles.orderList}>{orders.slice(0,4).map(o => <div className={styles.orderItem} key={o.id}><div className={styles.orderSymbol}><ShoppingBag size={17}/></div><div className={styles.orderInfo}><b>{o.customer}</b><small>{o.id} · {o.item}</small></div><div className={styles.orderMeta}><b>{o.total}</b><Pill tone={o.status === "Ready to pack" || o.status === "Shipped" ? "success" : "warning"}>{o.status}</Pill></div></div>)}</div></section><section className={styles.panel}><div className={styles.panelHeading}><div><h3>Channel health</h3><small>Connection setup overview</small></div><button className={styles.iconButton} onClick={onConnect}><Plus size={17}/></button></div><div className={styles.channelHealth}><HealthRow icon={<Instagram/>} name="Instagram" state="Not connected"/><HealthRow icon={<MessageCircle/>} name="WhatsApp Business" state="Not connected"/><HealthRow icon={<Facebook/>} name="Facebook Messenger" state="Not connected"/></div><Button kind="secondary" small onClick={() => onNavigate("Connected channels")}>Manage connections <ArrowRight size={14}/></Button></section></div>
    <div className={styles.overviewColumns}><section className={styles.panel}><div className={styles.panelHeading}><div><h3>AI workforce activity</h3><small>Illustrative supervised workflow</small></div><Pill tone="success">Supervised</Pill></div><div className={styles.activityList}><ActivityRow icon={<Sparkles/>} title="Product question classified" desc="Everyday Linen Shirt · Instagram" time="2 min ago"/><ActivityRow icon={<Boxes/>} title="Stock lookup prepared" desc="Source: connected catalogue (demo)" time="8 min ago"/><ActivityRow icon={<ShieldCheck/>} title="Order draft waiting for approval" desc="TP-2046 · Facebook" time="21 min ago"/></div></section><section className={styles.panel}><div className={styles.panelHeading}><div><h3>Quick actions</h3><small>Continue setting up tapso.ai</small></div></div><div className={styles.quickActions}><button onClick={onConnect}><Plug/><span>Connect channels</span><ArrowUpRight/></button><button onClick={() => onNavigate("Inventory sources")}><Boxes/><span>Review inventory sources</span><ArrowUpRight/></button><button onClick={() => onNavigate("AI workforce")}><Bot/><span>Configure AI permissions</span><ArrowUpRight/></button></div></section></div>
  </>;
}
function Metric({ icon, label, value, delta }: { icon: React.ReactNode; label: string; value: string; delta: string }) {
  return <div className={styles.metricCard}><span className={styles.metricIcon}>{icon}</span><small>{label}</small><b>{value}</b><em>{delta}</em></div>;
}
function HealthRow({ icon, name, state }: { icon: React.ReactNode; name: string; state: string }) {
  return <div className={styles.healthRow}><span>{icon}</span><b>{name}</b><small><i/> {state}</small></div>;
}
function ActivityRow({ icon, title, desc, time }: { icon: React.ReactNode; title: string; desc: string; time: string }) {
  return <div className={styles.activityRow}><span>{icon}</span><div><b>{title}</b><small>{desc}</small></div><time>{time}</time></div>;
}
function ConnectionCard({ icon, name, detail, tone, onConnect }: { icon: React.ReactNode; name: string; detail: string; tone: string; onConnect: () => void }) {
  return <div className={styles.connectionCard}><span className={styles.brandIcon + " " + styles[tone]}>{icon}</span><div className={styles.connectionText}><b>{name}</b><small>{detail}</small></div><Pill>Not connected</Pill><Button kind="secondary" small onClick={onConnect}>Connect <ArrowUpRight size={13}/></Button></div>;
}
