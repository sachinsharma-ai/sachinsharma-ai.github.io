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
  { id: "anjeer-roll", name: "Anjeer Roll", cat: "dry", price: 980, unit: "kg", desc: "Fig and dry-fruit roll, no added sugar sweetness." }
];
const PHOTOS = {
  "motichoor-laddu": "Motichur Laddu (2).jpg",
  "besan-laddu": "Besan Laddu.jpg",
  "kaju-katli": "Kaju katli dessert - side view.jpg",
  "milk-barfi": "Barfi.JPG",
  "coconut-barfi": "Barfi Coconut Sweets of India.jpg",
  "gulab-jamun": "Bowl of Gulab Jamuns.jpg",
  "rasgulla": "Rasgulla in Chashni.jpg",
  "rasmalai": "Rasmalai1.jpg",
  "jalebi": "Jalebi 6.jpg",
  "imarti": "Imarti round round.JPG",
  "pista-roll": "Anjal king kaju pista.jpg",
  "anjeer-roll": "Anjeer dry fruit roll.jpg"
};
const CAT_LABEL = { ghee: "Desi Ghee", milk: "Milk Sweets", dry: "Dry Fruit", bengali: "Bengali" };

const $ = (s) => document.querySelector(s);
const grid = $("#grid"), emptyMsg = $("#empty"), searchBox = $("#search");
const cart = new Map(); // id -> qty (boxes of 500 g)
let activeCat = "all";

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
  const q = cleanText(searchBox.value, 60).toLowerCase();
  grid.replaceChildren();
  let shown = 0;
  SWEETS.forEach((s, i) => {
    if (activeCat !== "all" && s.cat !== activeCat) return;
    if (q && !(s.name + " " + s.desc).toLowerCase().includes(q)) return;
    shown++;
    const card = document.createElement("article");
    card.className = "card";
    card.style.animationDelay = (i % 8) * 60 + "ms";

    const photo = document.createElement("img");
    photo.className = "card-photo"; photo.src = "https://commons.wikimedia.org/wiki/Special:FilePath/" + encodeURIComponent(PHOTOS[s.id]) + "?width=640";
    photo.alt = s.name; photo.loading = "lazy";
    const glass = document.createElement("span");
    glass.className = "glass"; glass.setAttribute("aria-hidden", "true");
    const tag = document.createElement("span");
    tag.className = "tag"; tag.textContent = CAT_LABEL[s.cat];
    const h = document.createElement("h3"); h.textContent = s.name;
    const d = document.createElement("p"); d.className = "desc"; d.textContent = s.desc;
    const row = document.createElement("div"); row.className = "card-row";
    const price = document.createElement("span"); price.className = "price";
    price.textContent = money(s.price) + " ";
    const small = document.createElement("small"); small.textContent = "/ " + s.unit + " (sample)";
    price.appendChild(small);
    row.append(price, qtyControl(s));
    card.append(photo, glass, tag, h, d, row);
    grid.appendChild(card);
  });
  emptyMsg.hidden = shown > 0;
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
  renderMenu(); renderCart();
  const s = SWEETS.find((x) => x.id === id);
  if (s && qty > 0) toast(s.name + " added — " + qty + " box (500 g each)");
}
function renderCart() {
  const { count, total } = cartTotals();
  $("#cartCount").textContent = count;
  $("#cartTotal").textContent = money(total);
  const box = $("#drawerItems");
  box.replaceChildren();
  $("#cartEmpty").hidden = count > 0;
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
$("#cartBtn").addEventListener("click", () => setDrawer(true));
$("#closeDrawer").addEventListener("click", () => setDrawer(false));
scrim.addEventListener("click", () => setDrawer(false));
document.addEventListener("keydown", (e) => { if (e.key === "Escape") setDrawer(false); });
$("#clearCart").addEventListener("click", () => { cart.clear(); renderMenu(); renderCart(); toast("Cart cleared"); });
function whatsappOrder() {
  if (cartTotals().count === 0) { toast("Your cart is empty. Add some sweets first."); return; }
  openWhatsApp(cartMessage());
}
$("#waCartBtn").addEventListener("click", whatsappOrder);
$("#waBtn").addEventListener("click", whatsappOrder);

/* search + filter */
searchBox.addEventListener("input", renderMenu);
$("#chips").addEventListener("click", (e) => {
  const btn = e.target.closest(".chip");
  if (!btn) return;
  activeCat = btn.dataset.cat;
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
$("#orderForm").addEventListener("submit", async (e) => {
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
const navIO = new IntersectionObserver((entries) => {
  entries.forEach((en) => {
    if (!en.isIntersecting) return;
    document.querySelectorAll(".nav-links a").forEach((a) =>
      a.classList.toggle("active", a.getAttribute("href") === "#" + en.target.id));
  });
}, { rootMargin: "-40% 0px -55% 0px" });
["menu", "about", "order", "contact"].forEach((id) => {
  const el = document.getElementById(id);
  if (el) navIO.observe(el);
});

renderMenu();
renderCart();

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
