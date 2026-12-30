"use strict";
/* Jodhpur Misthan Bhandar — server.js (Node.js + Express backend)
   Serves the frontend (index.html, style.css, script.js) and a small API:
     GET  /api/v1/sweets     -> menu with sample prices
     POST /api/v1/enquiries  -> save an order enquiry (in memory for demo)
     GET  /api/v1/health     -> simple health check
   Security: input validation on the server, length caps, rate limiting,
   security headers (CSP etc.), generic error messages, no secrets in code.
   Run: npm install && npm start   (then open http://localhost:3000) */

const express = require("express");
const path = require("path");

const app = express();
const PORT = process.env.PORT || 3000;

const SWEETS = [
  { id: "motichoor-laddu", name: "Motichoor Laddu", pricePerKg: 480 },
  { id: "besan-laddu", name: "Besan Laddu", pricePerKg: 440 },
  { id: "kaju-katli", name: "Kaju Katli", pricePerKg: 950 },
  { id: "milk-barfi", name: "Milk Barfi", pricePerKg: 520 },
  { id: "coconut-barfi", name: "Coconut Barfi", pricePerKg: 460 },
  { id: "gulab-jamun", name: "Gulab Jamun", pricePerKg: 380 },
  { id: "rasgulla", name: "Rasgulla", pricePerKg: 360 },
  { id: "rasmalai", name: "Rasmalai", pricePerKg: 540 },
  { id: "jalebi", name: "Jalebi", pricePerKg: 320 },
  { id: "imarti", name: "Imarti", pricePerKg: 340 },
  { id: "pista-roll", name: "Pista Roll", pricePerKg: 1050 },
  { id: "anjeer-roll", name: "Anjeer Roll", pricePerKg: 980 },
  { id: "ghewar", name: "Ghewar", pricePerKg: 560 },
  { id: "balushahi", name: "Balushahi", pricePerKg: 360 },
  { id: "sandesh", name: "Sandesh", pricePerKg: 480 },
  { id: "kesar-peda", name: "Kesar Peda", pricePerKg: 520 },
  { id: "doda-barfi", name: "Doda Barfi", pricePerKg: 540 },
  { id: "karachi-halwa", name: "Karachi Halwa", pricePerKg: 620 },
  { id: "moong-dal-halwa", name: "Moong Dal Halwa", pricePerKg: 520 },
  { id: "gajar-halwa", name: "Gajar Halwa", pricePerKg: 440 },
  { id: "til-laddu", name: "Til Laddu", pricePerKg: 420 },
  { id: "gond-laddu", name: "Gond Laddu", pricePerKg: 560 },
  { id: "kalakand", name: "Kalakand", pricePerKg: 520 },
  { id: "milk-cake", name: "Milk Cake", pricePerKg: 560 },
  { id: "mysore-pak", name: "Mysore Pak", pricePerKg: 580 },
  { id: "rajbhog", name: "Rajbhog", pricePerKg: 420 },
  { id: "feeni", name: "Doodh Feeni", pricePerKg: 380 },
  { id: "kulfi", name: "Kulfi", pricePerKg: 400 }
];
const SWEET_IDS = new Set(SWEETS.map((s) => s.id));
const enquiries = []; // demo storage; use a real database in production
const auditLog = [];

/* security headers */
app.disable("x-powered-by");
app.use((req, res, next) => {
  res.setHeader("Content-Security-Policy",
    "default-src 'self'; script-src 'self'; style-src 'self' https://fonts.googleapis.com; " +
    "font-src https://fonts.gstatic.com; img-src 'self' data:; connect-src 'self'; worker-src 'self'; " +
    "base-uri 'none'; form-action 'none'; frame-ancestors 'none'");
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Frame-Options", "DENY");
  res.setHeader("Referrer-Policy", "no-referrer");
  next();
});

/* body parsing with a small size limit */
app.use(express.json({ limit: "16kb" }));

/* simple in-memory rate limit: 30 API calls per minute per IP */
const hits = new Map();
app.use("/api/", (req, res, next) => {
  const now = Date.now();
  const list = (hits.get(req.ip) || []).filter((t) => now - t < 60000);
  if (list.length >= 30) {
    return res.status(429).json({ ok: false, message: "Too many requests. Please wait a minute." });
  }
  list.push(now);
  hits.set(req.ip, list);
  next();
});

/* frontend files only — backend code and config are never served.
   Dedicated pages: home/menu/about/order/contact + one page per sweet. */
const PUBLIC_PAGES = new Set(["index.html", "menu.html", "about.html", "order.html", "contact.html"]);
const PUBLIC_ASSETS = new Set(["style.css", "script.js", "sw.js"]);
app.get(["/", "/:page.html", "/sweets/:sweet.html", "/images/:image.svg", "/style.css", "/script.js", "/sw.js"], (req, res) => {
  let file = null;
  if (req.path === "/") file = "index.html";
  else if (req.params.sweet && SWEET_IDS.has(req.params.sweet)) file = path.join("sweets", req.params.sweet + ".html");
  else if (req.params.image && SWEET_IDS.has(req.params.image)) file = path.join("images", req.params.image + ".svg");
  else if (req.params.page && PUBLIC_PAGES.has(req.params.page + ".html")) file = req.params.page + ".html";
  else if (PUBLIC_ASSETS.has(req.path.slice(1))) file = req.path.slice(1);
  if (!file) return res.status(404).send("Not found.");
  if (file.endsWith(".html") || file === "sw.js") res.setHeader("Cache-Control", "no-cache");
  else res.setHeader("Cache-Control", "public, max-age=86400, immutable");
  res.sendFile(path.join(__dirname, file));
});

/* ---------- API ---------- */
app.get("/api/v1/health", (req, res) => {
  res.json({ ok: true, shop: "Jodhpur Misthan Bhandar", city: "Jaipur" });
});

app.get("/api/v1/sweets", (req, res) => {
  res.json({ ok: true, note: "Sample prices for demo.", sweets: SWEETS });
});

function cleanText(v, max) {
  return String(v == null ? "" : v).replace(/[\u0000-\u001f\u007f]/g, "").trim().slice(0, max);
}

app.post("/api/v1/enquiries", (req, res) => {
  const body = req.body || {};
  const name = cleanText(body.name, 60);
  const email = cleanText(body.email, 120);
  const message = cleanText(body.message, 600);
  const cart = Array.isArray(body.cart) ? body.cart.slice(0, 30) : [];

  /* server-side validation — never trust the browser */
  if (name.length < 2 || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) || message.length < 5) {
    return res.status(400).json({ ok: false, message: "Please check your details and try again." });
  }
  const safeCart = [];
  for (const item of cart) {
    const id = cleanText(item && item.id, 40);
    const qty = Math.floor(Number(item && item.qty));
    if (!SWEET_IDS.has(id) || !Number.isFinite(qty) || qty < 1 || qty > 50) {
      return res.status(400).json({ ok: false, message: "Please check your cart and try again." });
    }
    safeCart.push({ id, qty });
  }

  const enquiry = {
    enquiryId: "ENQ-" + Math.random().toString(36).slice(2, 8).toUpperCase(),
    name, email, message, cart: safeCart, at: new Date().toISOString()
  };
  enquiries.push(enquiry);
  auditLog.push({ at: enquiry.at, action: "enquiry-created", enquiryId: enquiry.enquiryId });
  res.status(201).json({
    ok: true,
    enquiryId: enquiry.enquiryId,
    message: "Enquiry received. We will reply on your email soon."
  });
});

/* generic errors — never leak internal details */
app.use("/api/", (req, res) => res.status(404).json({ ok: false, message: "Not found." }));
app.use((err, req, res, next) => { // eslint-disable-line no-unused-vars
  res.status(400).json({ ok: false, message: "Something went wrong. Please try again." });
});

app.listen(PORT, () => {
  console.log("Jodhpur Misthan Bhandar running at http://localhost:" + PORT);
});
