"use strict";
/* Jodhpur Misthan Bhandar — script.js
   Frontend logic: menu, search, filter, cart, order enquiry.
   Talks to the Node.js backend API (POST /api/v1/enquiries) when it is
   running; on the static live page the reply is simulated in-browser.
   Security: all user text is rendered with textContent only (no innerHTML
   with user data), inputs are length-capped and cleaned, enquiry sends are
   rate-limited and duplicate submits are blocked. */

const SWEETS = [
  { id: "motichoor-laddu", name: "Motichoor Laddu", cat: "ghee", price: 480, unit: "kg", desc: "Soft, fine boondi laddu made in pure desi ghee." },
  { id: "besan-laddu", name: "Besan Laddu", cat: "ghee", price: 440, unit: "kg", desc: "Roasted besan, ghee and cardamom. A home-style favourite." },
  { id: "kaju-katli", name: "Kaju Katli", cat: "dry", price: 950, unit: "kg", desc: "Smooth cashew katli with a light silver touch." },
  { id: "milk-barfi", name: "Milk Barfi", cat: "milk", price: 520, unit: "kg", desc: "Classic plain barfi, fresh milk and mild sweetness." },
  { id: "coconut-barfi", name: "Coconut Barfi", cat: "milk", price: 460, unit: "kg", desc: "Fresh coconut and milk, soft and light." },
  { id: "gulab-jamun", name: "Gulab Jamun", cat: "milk", price: 380, unit: "kg", desc: "Warm, soft jamun soaked in rose-cardamom syrup." },
  { id: "rasgulla", name: "Rasgulla", cat: "bengali", price: 360, unit: "kg", desc: "Spongy chhena balls in light sugar syrup." },
  { id: "rasmalai", name: "Rasmalai", cat: "bengali", price: 540, unit: "kg", desc: "Soft discs in chilled saffron milk with pista." },
  { id: "jalebi", name: "Jalebi", cat: "ghee", price: 320, unit: "kg", desc: "Crisp, juicy jalebi, best eaten hot." },
  { id: "imarti", name: "Imarti", cat: "ghee", price: 340, unit: "kg", desc: "Flower-shaped urad dal sweet, crisp outside, juicy inside." },
  { id: "pista-roll", name: "Pista Roll", cat: "dry", price: 1050, unit: "kg", desc: "Pistachio roll with a cashew centre. Rich and festive." },
  { id: "anjeer-roll", name: "Anjeer Roll", cat: "dry", price: 980, unit: "kg", desc: "Fig and dry-fruit roll, no added sugar sweetness." },
  { id: "ghewar", name: "Ghewar", cat: "ghee", price: 560, unit: "kg", desc: "Crisp honeycomb ghewar with rabri, pista and saffron." },
  { id: "balushahi", name: "Balushahi", cat: "ghee", price: 360, unit: "kg", desc: "Flaky, soft balushahi soaked in light sugar syrup." },
  { id: "sandesh", name: "Sandesh", cat: "bengali", price: 480, unit: "kg", desc: "Soft Bengali sandesh made from fresh chhena." },
  { id: "kesar-peda", name: "Kesar Peda", cat: "milk", price: 520, unit: "kg", desc: "Rich milk peda with saffron and pista on top." },
  { id: "doda-barfi", name: "Doda Barfi", cat: "milk", price: 540, unit: "kg", desc: "Slow-cooked grainy barfi with nuts, a Punjabi favourite." },
  { id: "karachi-halwa", name: "Karachi Halwa", cat: "dry", price: 620, unit: "kg", desc: "Glossy, chewy halwa loaded with almonds and pista." },
  { id: "moong-dal-halwa", name: "Moong Dal Halwa", cat: "ghee", price: 520, unit: "kg", desc: "Warm, rich halwa slow-roasted in desi ghee." },
  { id: "gajar-halwa", name: "Gajar Halwa", cat: "milk", price: 440, unit: "kg", desc: "Winter-special carrot halwa with milk, ghee and nuts." },
  { id: "til-laddu", name: "Til Laddu", cat: "dry", price: 420, unit: "kg", desc: "Crunchy sesame laddu with jaggery, a winter favourite." },
  { id: "gond-laddu", name: "Gond Laddu", cat: "ghee", price: 560, unit: "kg", desc: "Healthy gond and dry-fruit laddu in desi ghee." },
  { id: "kalakand", name: "Kalakand", cat: "milk", price: 520, unit: "kg", desc: "Soft, grainy kalakand made from fresh milk." },
  { id: "milk-cake", name: "Milk Cake", cat: "milk", price: 560, unit: "kg", desc: "Famous Alwar-style milk cake, soft centre, caramel top." },
  { id: "mysore-pak", name: "Mysore Pak", cat: "ghee", price: 580, unit: "kg", desc: "Melt-in-mouth besan sweet made with plenty of ghee." },
  { id: "rajbhog", name: "Rajbhog", cat: "bengali", price: 420, unit: "kg", desc: "Big, soft chhena balls with a saffron centre." },
  { id: "feeni", name: "Doodh Feeni", cat: "ghee", price: 380, unit: "kg", desc: "Light, flaky feeni served with warm sweet milk." },
  { id: "kulfi", name: "Kulfi", cat: "milk", price: 400, unit: "kg", desc: "Dense, creamy kulfi with pista and cardamom." }
];
const CAT_LABEL = { ghee: "Desi Ghee", milk: "Milk Sweets", dry: "Dry Fruit", bengali: "Bengali" };

const $ = (s) => document.querySelector(s);
const grid = $("#grid"), emptyMsg = $("#empty"), searchBox = $("#search");
const BASE = document.body.dataset.base || "";
const cart = new Map(); // id -> qty (boxes of 500 g), saved across dedicated pages
try {
  const savedCart = JSON.parse(sessionStorage.getItem("jmb-cart-v1") || "[]");
  if (Array.isArray(savedCart)) savedCart.slice(0, 30).forEach(([id, qty]) => {
    if (SWEETS.some((x) => x.id === id) && Number.isFinite(qty)) cart.set(id, Math.max(1, Math.min(50, Math.floor(qty))));
  });
} catch { /* private mode: cart still works on this page */ }
let activeCat = sessionStorage.getItem("jmb-menu-cat") || "all";
if (!["all", "ghee", "milk", "dry", "bengali"].includes(activeCat)) activeCat = "all";

/* ---------- helpers ---------- */
function cleanText(v, max) {
  return String(v == null ? "" : v).replace(/[\u0000-\u001f\u007f]/g, "").trim().slice(0, max);
}
function money(n) { return "₹" + n.toLocaleString("en-IN"); }
let toastTimer = null;
function toast(msg) {
  const t = $("#toast");
  t.textContent = msg;
  t.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove("show"), 2600);
}

/* ---------- menu rendering (textContent only) ---------- */
function renderMenu() {
  if (!grid) return;
  const q = cleanText(searchBox ? searchBox.value : "", 60).toLowerCase();
  const limit = Number(grid.dataset.limit) || SWEETS.length;
  grid.replaceChildren();
  let shown = 0;
  SWEETS.forEach((s, i) => {
    if (shown >= limit) return;
    if (searchBox && activeCat !== "all" && s.cat !== activeCat) return;
    if (q && !(s.name + " " + s.desc).toLowerCase().includes(q)) return;
    shown++;
    const card = document.createElement("article");
    card.className = "card";
    card.id = "sweet-" + s.id;
    card.style.animationDelay = (i % 8) * 60 + "ms";

    const link = document.createElement("a");
    link.className = "card-link";
    link.href = BASE + "sweets/" + s.id + ".html";
    link.dataset.returnId = card.id;
    link.setAttribute("aria-label", "Open dedicated page for " + s.name);
    const photo = document.createElement("img");
    photo.className = "card-photo"; photo.src = BASE + "images/" + s.id + ".svg?v=20261230-6";
    photo.alt = s.name; photo.width = 480; photo.height = 360; photo.decoding = "async";
    photo.loading = shown <= 4 ? "eager" : "lazy";
    if (shown <= 2) photo.fetchPriority = "high";
    const glass = document.createElement("span");
    glass.className = "glass"; glass.setAttribute("aria-hidden", "true");
    const tag = document.createElement("span");
    tag.className = "tag"; tag.textContent = CAT_LABEL[s.cat];
    const h = document.createElement("h3"); h.textContent = s.name;
    const d = document.createElement("p"); d.className = "desc"; d.textContent = s.desc;
    const view = document.createElement("span"); view.className = "view-page"; view.textContent = "Open full page →";
    const badge = document.createElement("span"); badge.className = "card-badge";
    badge.textContent = i < 4 ? "Bestseller" : "Fresh Daily";
    const mrp = Math.round(s.price * 1.25 / 10) * 10;
    const off = document.createElement("span"); off.className = "card-off";
    off.textContent = Math.round((1 - s.price / mrp) * 100) + "% OFF*";
    const veg = document.createElement("span"); veg.className = "veg-dot"; veg.title = "Pure veg";
    h.prepend(veg);
    link.append(photo, glass, badge, off, tag, h, d, view);
    const row = document.createElement("div"); row.className = "card-row";
    const price = document.createElement("span"); price.className = "price price-block";
    const mrpEl = document.createElement("span"); mrpEl.className = "mrp";
    mrpEl.textContent = money(Math.round(s.price * 1.25 / 10) * 10);
    const now = document.createElement("span"); now.textContent = money(s.price);
    const small = document.createElement("small"); small.textContent = " / " + s.unit + " (sample)";
    const note = document.createElement("span"); note.className = "box-note";
    note.textContent = "500 g box " + money(Math.round(s.price / 2));
    price.append(mrpEl, now, small, note);
    row.append(price, qtyControl(s));
    card.append(link, row);
    grid.appendChild(card);
  });
  if (emptyMsg) emptyMsg.hidden = shown > 0;
  attachTilt();
}

function qtyControl(s) {
  const qty = cart.get(s.id) || 0;
  if (qty === 0) {
    const b = document.createElement("button");
    b.type = "button"; b.className = "add-btn"; b.textContent = "Add to Cart";
    b.addEventListener("click", () => setQty(s.id, 1));
    return b;
  }
  const wrap = document.createElement("span"); wrap.className = "qty";
  const minus = document.createElement("button");
  minus.type = "button"; minus.textContent = "−"; minus.setAttribute("aria-label", "Remove one " + s.name);
  minus.addEventListener("click", () => setQty(s.id, qty - 1));
  const n = document.createElement("strong"); n.textContent = qty;
  const plus = document.createElement("button");
  plus.type = "button"; plus.textContent = "+"; plus.setAttribute("aria-label", "Add one more " + s.name);
  plus.addEventListener("click", () => setQty(s.id, Math.min(qty + 1, 50)));
  wrap.append(minus, n, plus);
  return wrap;
}

/* ---------- cart ---------- */
function cartTotals() {
  let count = 0, total = 0;
  cart.forEach((qty, id) => {
    const s = SWEETS.find((x) => x.id === id);
    if (!s) return;
    count += qty;
    total += Math.round(s.price / 2) * qty; // each box = 500 g
  });
  return { count, total };
}
function setQty(id, qty) {
  qty = Math.max(0, Math.min(50, Math.floor(qty) || 0));
  if (qty === 0) cart.delete(id); else cart.set(id, qty);
  try { sessionStorage.setItem("jmb-cart-v1", JSON.stringify([...cart.entries()])); } catch { /* ignore */ }
  renderMenu(); renderCart(); updateDetailNote();
  const s = SWEETS.find((x) => x.id === id);
  if (s && qty > 0) toast(s.name + " added — " + qty + " box (500 g each)");
}
function renderCart() {
  const { count, total } = cartTotals();
  if ($("#cartCount")) $("#cartCount").textContent = count;
  if ($("#cartTotal")) $("#cartTotal").textContent = money(total);
  const box = $("#drawerItems");
  if (!box) return;
  box.replaceChildren();
  if ($("#cartEmpty")) $("#cartEmpty").hidden = count > 0;
  cart.forEach((qty, id) => {
    const s = SWEETS.find((x) => x.id === id);
    if (!s) return;
    const item = document.createElement("div"); item.className = "cart-item";
    const grow = document.createElement("div"); grow.className = "grow";
    const name = document.createElement("p");
    const strong = document.createElement("strong"); strong.textContent = s.name;
    name.appendChild(strong);
    const sub = document.createElement("p"); sub.className = "muted small";
    sub.textContent = qty + " × 500 g · " + money(Math.round(s.price / 2) * qty) + " (sample)";
    grow.append(name, sub);
    item.append(grow, qtyControl(s));
    box.appendChild(item);
  });
}
function cartMessage() {
  const lines = ["Hello Jodhpur Misthan Bhandar, I would like to order:"];
  cart.forEach((qty, id) => {
    const s = SWEETS.find((x) => x.id === id);
    if (s) lines.push("- " + s.name + " × " + qty + " box (500 g)");
  });
  const { total } = cartTotals();
  lines.push("Sample total: " + money(total));
  lines.push("Please confirm price and delivery time. Thank you!");
  return lines.join("\n");
}
function openWhatsApp(text) {
  const url = "https://api.whatsapp.com/send?text=" + encodeURIComponent(text.slice(0, 900));
  window.open(url, "_blank", "noopener,noreferrer");
}

/* drawer */
const drawer = $("#drawer"), scrim = $("#scrim");
function setDrawer(open) {
  drawer.classList.toggle("open", open);
  drawer.setAttribute("aria-hidden", String(!open));
  scrim.hidden = !open;
}
$("#cartBtn")?.addEventListener("click", () => setDrawer(true));
$("#closeDrawer")?.addEventListener("click", () => setDrawer(false));
scrim?.addEventListener("click", () => setDrawer(false));
document.addEventListener("keydown", (e) => { if (e.key === "Escape") setDrawer(false); });
$("#clearCart")?.addEventListener("click", () => { cart.clear(); try { sessionStorage.removeItem("jmb-cart-v1"); } catch { /* ignore */ } renderMenu(); renderCart(); updateDetailNote(); toast("Cart cleared"); });
function whatsappOrder() {
  if (cartTotals().count === 0) { toast("Your cart is empty. Add some sweets first."); return; }
  openWhatsApp(cartMessage());
}
$("#waCartBtn")?.addEventListener("click", whatsappOrder);
$("#waBtn")?.addEventListener("click", whatsappOrder);

/* search + filter */
searchBox?.addEventListener("input", renderMenu);
$("#chips")?.addEventListener("click", (e) => {
  const btn = e.target.closest(".chip");
  if (!btn) return;
  activeCat = btn.dataset.cat;
  try { sessionStorage.setItem("jmb-menu-cat", activeCat); } catch { /* ignore */ }
  document.querySelectorAll(".chip").forEach((c) => c.classList.toggle("active", c === btn));
  renderMenu();
});

/* ---------- order enquiry (simulated API with rate limit) ---------- */
const auditLog = [];
let sending = false;
const sendTimes = [];
function rateLimited() {
  const now = Date.now();
  while (sendTimes.length && now - sendTimes[0] > 60000) sendTimes.shift();
  return sendTimes.length >= 5; // max 5 enquiries per minute
}
async function sendEnquiry(payload) {
  // Real backend call when server.js is running; static page falls back to simulation.
  try {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 2500);
    const res = await fetch("/api/v1/enquiries", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      signal: ctrl.signal
    });
    clearTimeout(timer);
    if (res.ok) return { ...(await res.json()), mode: "node-backend" };
    throw new Error("bad status");
  } catch {
    await new Promise((r) => setTimeout(r, 600));
    return {
      ok: true, mode: "simulated-in-browser",
      enquiryId: "ENQ-" + Math.random().toString(36).slice(2, 8).toUpperCase(),
      message: "Enquiry received. We will reply on your email soon."
    };
  }
}
$("#orderForm")?.addEventListener("submit", async (e) => {
  e.preventDefault();
  const msg = $("#formMsg");
  if (sending) return; // duplicate-submit guard
  const name = cleanText($("#fName").value, 60);
  const email = cleanText($("#fEmail").value, 120);
  const text = cleanText($("#fMsg").value, 600);
  const fail = (t) => { msg.textContent = t; msg.className = "form-msg wide err"; };
  if (name.length < 2) return fail("Please write your name.");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return fail("Please write a correct email address.");
  if (text.length < 5) return fail("Please write what you would like to order.");
  if (rateLimited()) return fail("Too many enquiries. Please wait one minute and try again.");
  sending = true;
  sendTimes.push(Date.now());
  const btn = $("#sendBtn");
  btn.disabled = true; btn.textContent = "Sending…";
  const payload = { name, email, message: text, cart: [...cart.entries()].map(([id, qty]) => ({ id, qty })) };
  const reply = await sendEnquiry(payload);
  auditLog.push({ at: new Date().toISOString(), enquiryId: reply.enquiryId, mode: reply.mode });
  $("#apiOut").textContent = JSON.stringify(
    { request: "POST /api/v1/enquiries", sent: payload, reply, auditLog }, null, 2);
  msg.textContent = "Thank you, " + name + "! " + reply.message + " (Ref: " + reply.enquiryId + ")";
  msg.className = "form-msg wide ok";
  toast("Enquiry sent successfully");
  btn.disabled = false; btn.textContent = "Send Enquiry";
  sending = false;
});

/* ---------- JS design: count-up, reveal, tilt, progress, nav highlight ---------- */
function countUp(el) {
  const target = Number(el.dataset.count) || 0;
  const start = performance.now(), dur = 1100;
  const step = (now) => {
    const p = Math.min(1, (now - start) / dur);
    el.textContent = Math.round(target * (1 - Math.pow(1 - p, 3)));
    if (p < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}
const io = new IntersectionObserver((entries) => {
  entries.forEach((en) => {
    if (!en.isIntersecting) return;
    en.target.classList.add("in");
    en.target.querySelectorAll("[data-count]").forEach(countUp);
    io.unobserve(en.target);
  });
}, { threshold: 0.2 });
document.querySelectorAll(".reveal, #stats").forEach((el) => io.observe(el));

function attachTilt() {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  document.querySelectorAll(".card").forEach((card) => {
    card.onpointermove = (e) => {
      const r = card.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - 0.5;
      const y = (e.clientY - r.top) / r.height - 0.5;
      card.style.transform = "perspective(700px) rotateY(" + x * 6 + "deg) rotateX(" + (-y * 6) + "deg) translateY(-4px)";
    };
    card.onpointerleave = () => { card.style.transform = ""; };
  });
}
window.addEventListener("scroll", () => {
  const h = document.documentElement;
  const p = h.scrollTop / Math.max(1, h.scrollHeight - h.clientHeight);
  $("#progress").style.width = (p * 100) + "%";
}, { passive: true });
const pageKey = document.body.dataset.page;
document.querySelectorAll(".nav-links a").forEach((a) => {
  const active = a.dataset.nav === pageKey || (pageKey === "sweet" && a.dataset.nav === "menu");
  a.classList.toggle("active", active);
  if (active) a.setAttribute("aria-current", "page");
});

if (searchBox) {
  searchBox.value = sessionStorage.getItem("jmb-menu-search") || "";
  searchBox.addEventListener("input", () => {
    try { sessionStorage.setItem("jmb-menu-search", cleanText(searchBox.value, 60)); } catch { /* ignore */ }
  });
  document.querySelectorAll(".chip").forEach((c) => c.classList.toggle("active", c.dataset.cat === activeCat));
}
renderMenu();
renderCart();


/* ---------- dedicated sweet page controls ---------- */
let detailQty = 1;
function updateDetailNote() {
  const note = $("#detailCartNote");
  const id = document.body.dataset.sweet;
  if (!note || !id) return;
  const qty = cart.get(id) || 0;
  note.textContent = qty
    ? "This sweet is in your cart: " + qty + " box (500 g each). Cart stays saved across pages."
    : "Your cart stays saved while you move between pages.";
}
(function setupDetailPage() {
  const id = document.body.dataset.sweet;
  if (!id) return;
  const sweet = SWEETS.find((x) => x.id === id);
  const qtyEl = $("#detailQty");
  const showQty = () => { if (qtyEl) qtyEl.textContent = detailQty; };
  $("#detailMinus")?.addEventListener("click", () => { detailQty = Math.max(1, detailQty - 1); showQty(); });
  $("#detailPlus")?.addEventListener("click", () => { detailQty = Math.min(50, detailQty + 1); showQty(); });
  $("#detailAdd")?.addEventListener("click", () => {
    setQty(id, Math.min(50, (cart.get(id) || 0) + detailQty));
    setDrawer(true);
  });
  $("#detailWhatsApp")?.addEventListener("click", () => {
    if (!sweet) return;
    openWhatsApp([
      "Hello Jodhpur Misthan Bhandar, I would like to order:",
      "- " + sweet.name + " × " + detailQty + " box (500 g)",
      "Sample total: " + money(Math.round(sweet.price / 2) * detailQty),
      "Please confirm price and delivery time. Thank you!"
    ].join("\n"));
  });
  showQty();
  updateDetailNote();
})();

/* ---------- exact previous-place return ----------
   Every internal page click saves this page's exact scroll position,
   clicked card/link and the time slot when it was left. Browser Back
   and the on-page Back button return to that same place, not the top. */
(function exactReturn() {
  if ("scrollRestoration" in history) history.scrollRestoration = "manual";
  const pageId = location.pathname + location.search;
  const scrollKey = "jmb-scroll:" + pageId;
  let restoreCancelled = false;
  ["wheel", "touchstart", "keydown"].forEach((eventName) =>
    window.addEventListener(eventName, () => { restoreCancelled = true; }, { once: true, passive: true }));

  function savePlace(clicked) {
    try {
      sessionStorage.setItem(scrollKey, JSON.stringify({
        x: window.scrollX,
        y: window.scrollY,
        returnId: clicked?.dataset?.returnId || clicked?.id || "",
        leftAt: new Date().toISOString(),
        page: pageId
      }));
      sessionStorage.setItem("jmb-last-page", pageId);
    } catch { /* private mode */ }
  }
  function restorePlace() {
    let saved = null;
    try { saved = JSON.parse(sessionStorage.getItem(scrollKey) || "null"); } catch { /* ignore */ }
    if (!saved || !Number.isFinite(saved.y)) return;
    const apply = () => {
      if (restoreCancelled) return;
      window.scrollTo({ left: saved.x || 0, top: saved.y, behavior: "auto" });
      if (saved.returnId) {
        const el = document.getElementById(saved.returnId);
        const focusable = el?.querySelector("a,button") || el;
        focusable?.focus?.({ preventScroll: true });
      }
    };
    requestAnimationFrame(apply);
    setTimeout(apply, 80);
    setTimeout(apply, 350); // after photos/fonts settle, keep exact place
  }

  let ticking = false;
  window.addEventListener("scroll", () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => { savePlace(document.activeElement); ticking = false; });
  }, { passive: true });
  window.addEventListener("pagehide", () => savePlace(document.activeElement));
  window.addEventListener("pageshow", restorePlace);
  window.addEventListener("popstate", restorePlace);

  document.addEventListener("click", (event) => {
    const back = event.target.closest("[data-back]");
    if (back) {
      savePlace(back);
      const cameFromSite = document.referrer && new URL(document.referrer).origin === location.origin;
      if (cameFromSite && history.length > 1) history.back();
      else location.href = back.dataset.fallback || (BASE + "menu.html");
      return;
    }
    const link = event.target.closest("a[href]");
    if (!link || link.target === "_blank") return;
    let url;
    try { url = new URL(link.href, location.href); } catch { return; }
    if (url.origin !== location.origin) return;
    if (url.pathname === location.pathname && url.hash) return;
    savePlace(link);
    try {
      sessionStorage.setItem("jmb-return-to", JSON.stringify({
        from: pageId,
        to: url.pathname + url.search,
        leftAt: new Date().toISOString()
      }));
    } catch { /* ignore */ }
  });

  restorePlace();
})();

/* ---------- advanced effects: magnetic buttons + hero parallax (desktop, motion-safe) ---------- */
(function () {
  const fine = window.matchMedia("(hover:hover) and (pointer:fine)").matches;
  const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!fine || calm) return;
  document.querySelectorAll(".btn, .cart-btn").forEach((el) => {
    el.addEventListener("pointermove", (e) => {
      const r = el.getBoundingClientRect();
      const x = (e.clientX - r.left - r.width / 2) / r.width;
      const y = (e.clientY - r.top - r.height / 2) / r.height;
      el.style.transform = "translate(" + (x * 8).toFixed(1) + "px," + (y * 6 - 2).toFixed(1) + "px)";
    });
    el.addEventListener("pointerleave", () => { el.style.transform = ""; });
  });
  const hero = document.querySelector(".hero");
  if (hero) {
    let ticking = false;
    window.addEventListener("scroll", () => {
      if (ticking) return; ticking = true;
      requestAnimationFrame(() => {
        hero.style.setProperty("--parallax", Math.min(60, window.scrollY * 0.12).toFixed(1) + "px");
        ticking = false;
      });
    }, { passive: true });
  }
})();


/* ---------- fast repeat visits: prefetch + offline-style cache ---------- */
(function fastNavigation() {
  const prefetched = new Set();
  function prefetch(url) {
    if (prefetched.has(url) || (navigator.connection && navigator.connection.saveData)) return;
    prefetched.add(url);
    const link = document.createElement("link");
    link.rel = "prefetch";
    link.href = url;
    link.as = "document";
    document.head.appendChild(link);
  }
  document.addEventListener("pointerover", (event) => {
    const a = event.target.closest("a[href]");
    if (!a) return;
    const url = new URL(a.href, location.href);
    if (url.origin === location.origin && url.pathname.endsWith(".html")) prefetch(url.href);
  }, { passive: true });
  document.addEventListener("touchstart", (event) => {
    const a = event.target.closest("a[href]");
    if (!a) return;
    const url = new URL(a.href, location.href);
    if (url.origin === location.origin && url.pathname.endsWith(".html")) prefetch(url.href);
  }, { passive: true });
  if ("serviceWorker" in navigator && (location.protocol === "https:" || location.hostname === "localhost")) {
    const hadController = Boolean(navigator.serviceWorker.controller);
    navigator.serviceWorker.addEventListener("controllerchange", () => {
      if (!hadController || sessionStorage.getItem("jmb-sw-reloaded-v3")) return;
      sessionStorage.setItem("jmb-sw-reloaded-v3", "1");
      location.reload();
    });
    window.addEventListener("load", () => {
      navigator.serviceWorker.register(BASE + "sw.js?v=20261230-6", { scope: BASE || "./", updateViaCache: "none" })
        .then((registration) => registration.update())
        .catch(() => {});
    });
  }
})();

/* category tiles: remember chosen collection, then open menu filtered */
document.querySelectorAll("[data-cat-tile]").forEach((tile) => {
  tile.addEventListener("click", () => {
    try { sessionStorage.setItem("jmb-menu-cat", tile.dataset.catTile); } catch { /* ignore */ }
  });
});

const mobileCartBtn = document.getElementById("mobileCartBtn");
if (mobileCartBtn) mobileCartBtn.addEventListener("click", () => { const b = document.getElementById("cartBtn"); if (b) b.click(); });
