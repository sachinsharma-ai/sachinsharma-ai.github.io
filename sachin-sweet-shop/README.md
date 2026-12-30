# Jodhpur Misthan Bhandar

A sweet shop website by **Sachin Sharma**, Jaipur, India.
Fresh laddu, barfi, rasgulla, gulab jamun and more — see the menu, add sweets
to your cart, and send an order enquiry or order on WhatsApp.

**Live demo:** https://sachinsharma-ai.github.io/sachin-sweet-shop/

> Prices on the website are sample prices for this demo. Final price is
> confirmed on the order enquiry.

## Tech stack

- **HTML** — `index.html` (page structure)
- **CSS3** — `style.css` (grid, flexbox, gradients, transitions, animations, responsive design)
- **JavaScript** — `script.js` (menu, search, filter, cart, order form, animations)
- **Node.js + Express** — `server.js` (backend API + serves the frontend)

## Features

- Menu of 28 sweets with categories (Desi Ghee, Milk Sweets, Dry Fruit, Bengali)
- Search and category filter
- Cart with quantity control and sample total (500 g boxes)
- Order on WhatsApp — cart message is ready to send
- Order enquiry form connected to the backend API
- Fully responsive, works well on mobile

## How to run

You need [Node.js](https://nodejs.org) installed.

```bash
npm install
npm start
```

Then open http://localhost:3000 in your browser.

The live demo link above hosts only the frontend (static hosting), so there
the enquiry reply is simulated in the browser. When you run `server.js`
locally, the same form talks to the real Node.js backend.

## API

| Method | Route | What it does |
| --- | --- | --- |
| GET | `/api/v1/health` | Health check |
| GET | `/api/v1/sweets` | Menu with sample prices |
| POST | `/api/v1/enquiries` | Save an order enquiry |

Example enquiry body:

```json
{
  "name": "Rahul Verma",
  "email": "rahul@example.com",
  "message": "1 kg Motichoor Laddu for tomorrow evening",
  "cart": [{ "id": "motichoor-laddu", "qty": 2 }]
}
```

## Security

- Server-side validation on every input, with length caps
- Rate limiting on the API (30 calls per minute per IP)
- Security headers: Content-Security-Policy, X-Content-Type-Options, X-Frame-Options
- User text is rendered with `textContent` only — script injection does not run
- Generic error messages, no internal details leaked
- No secrets or API keys in the code; `.env` and `node_modules` are git-ignored
- Breach-tested with script injection, oversized input and bad cart data

## Contact

- Owner: Sachin Sharma
- City: Jaipur, India
- Email: sachinsharma3723@gmail.com
## Dedicated pages + exact return

- `index.html` home, `menu.html`, `about.html`, `order.html`, `contact.html`
- `sweets/<sweet>.html` — one dedicated page for each of the 28 sweets
- Internal clicks save exact scroll place, clicked card, menu search/filter and cart in `sessionStorage`; browser Back and the on-page Back button return to the exact previous place.
- Real sweet photos are stored locally in `images/` (SVG files with the JPEG photo embedded), so the live site does not depend on an external photo host.
- Fast repeat visits: lazy-loaded local photos, page prefetch on hover/touch, versioned CSS/JS, and a service worker that fetches fresh pages/design online and caches the local photos.
