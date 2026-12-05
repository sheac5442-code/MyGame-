import 'dotenv/config';
import express from 'express';
import type { NextFunction, Request, Response } from 'express';
import fs from 'fs';
import path from 'path';
import Stripe from 'stripe';
import { fileURLToPath } from 'url';

process.on('unhandledRejection', (reason) => {
  console.error('[Baddies Server] Unhandled promise rejection (caught to prevent crash):', reason);
});

process.on('uncaughtException', (err) => {
  console.error('[Baddies Server] Uncaught exception (caught to prevent crash):', err);
});

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;

type VerifiedPaymentTier = 'full' | 'bts';

interface ServerStripeProduct {
  id: 'b2b_full_game_no_ads' | 'b2b_behind_the_scenes';
  tier: VerifiedPaymentTier;
  name: string;
  description: string;
  unitAmountCents: number;
}

const SERVER_STRIPE_PRODUCTS: Record<ServerStripeProduct['id'], ServerStripeProduct> = {
  b2b_full_game_no_ads: {
    id: 'b2b_full_game_no_ads',
    tier: 'full',
    name: 'Baddies to Boardrooms — Full Game Unlock',
    description: 'Unlock Seasons 4–25 (all 300 episodes), Executive Producer VIP badge, and all Designer Outfits.',
    unitAmountCents: 999,
  },
  b2b_behind_the_scenes: {
    id: 'b2b_behind_the_scenes',
    tier: 'bts',
    name: 'Behind The Scenes: The Untold Stories',
    description: 'Unlock all 10 exclusive documentary categories, 23 voiced scenes, and 56 cast dossiers.',
    unitAmountCents: 499,
  },
};

const STRIPE_SESSION_ID_REGEX = /^cs_(test|live)_[A-Za-z0-9]{10,120}$/;

function createStripeClient(secretKey: string | undefined): Stripe | null {
  const trimmed = (secretKey || '').trim();
  if (!trimmed || !trimmed.startsWith('sk_')) return null;
  return new Stripe(trimmed);
}

function resolveTrustedOrigin(req: Request): string {
  const configured = (process.env.APP_URL || '').trim();
  if (configured) {
    try {
      const parsed = new URL(configured);
      if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
        return parsed.origin;
      }
    } catch {
      // fall back to request host
    }
  }
  const forwardedProto = (req.headers['x-forwarded-proto'] as string | undefined)?.split(',')[0]?.trim();
  const proto = forwardedProto === 'https' || req.secure ? 'https' : 'http';
  const rawHost =
    (req.headers['x-forwarded-host'] as string | undefined)?.split(',')[0]?.trim() ||
    req.get('host') ||
    `localhost:${PORT}`;
  const safeHost = /^[A-Za-z0-9.-]+(:\d{1,5})?$/.test(rawHost) ? rawHost : `localhost:${PORT}`;
  return `${proto}://${safeHost}`;
}

function resolveTierFromVerifiedSession(session: Stripe.Checkout.Session): VerifiedPaymentTier | null {
  const metaTier = (session.metadata?.tier || '').trim().toLowerCase();
  if (metaTier === 'full' || metaTier === 'bts') {
    return metaTier;
  }

  const metaProductId = (session.metadata?.productId || '').trim();
  if (metaProductId === 'b2b_full_game_no_ads') return 'full';
  if (metaProductId === 'b2b_behind_the_scenes') return 'bts';

  const btsPriceId = (process.env.STRIPE_PRICE_ID_499 || '').trim();
  const fullPriceId = (process.env.STRIPE_PRICE_ID_FULL || '').trim();
  const lineItems = session.line_items?.data || [];
  for (const item of lineItems) {
    const priceId = typeof item.price === 'string' ? item.price : item.price?.id;
    if (fullPriceId && priceId === fullPriceId) return 'full';
    if (btsPriceId && priceId === btsPriceId) return 'bts';
  }

  if (session.amount_total === 999) return 'full';
  if (session.amount_total === 499) return 'bts';

  return null;
}

async function startServer() {
  const app = express();

  app.use(express.json({ limit: '4mb' }));

  // Google AdSense publisher authorization file (/ads.txt)
  app.get('/ads.txt', (_req: Request, res: Response) => {
    res
      .status(200)
      .set('Content-Type', 'text/plain; charset=utf-8')
      .set('Cache-Control', 'public, max-age=3600')
      .send('google.com, pub-6374737843991672, DIRECT, f08c47fec0942fa0\n');
  });

  // Search & AdSense crawler rules (/robots.txt) — explicitly allow Mediapartners-Google & Googlebot
  app.get('/robots.txt', (_req: Request, res: Response) => {
    res
      .status(200)
      .set('Content-Type', 'text/plain; charset=utf-8')
      .set('Cache-Control', 'public, max-age=3600')
      .send(
        'User-agent: Mediapartners-Google\nAllow: /\n\nUser-agent: Googlebot\nAllow: /\n\nUser-agent: *\nAllow: /\n'
      );
  });

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({
      ok: true,
      mode: 'local-with-stripe-verification',
    });
  });

  // Create a Stripe Checkout Session configured to redirect back with ?session_id={CHECKOUT_SESSION_ID}
  app.post('/api/create-checkout-session', async (req: Request, res: Response) => {
    try {
      const rawProductId: string =
        typeof req.body?.productId === 'string' ? req.body.productId.trim() : '';
      if (rawProductId !== 'b2b_full_game_no_ads' && rawProductId !== 'b2b_behind_the_scenes') {
        res.status(400).json({ error: 'Invalid product selection.' });
        return;
      }

      const product = SERVER_STRIPE_PRODUCTS[rawProductId];
      const useDedicatedBtsKey =
        product.tier === 'bts' && Boolean((process.env.STRIPE_SECRET_KEY_499 || '').trim());
      const stripeClient = createStripeClient(
        useDedicatedBtsKey ? process.env.STRIPE_SECRET_KEY_499 : process.env.STRIPE_SECRET_KEY
      );

      if (!stripeClient) {
        res.status(503).json({
          error: 'Stripe checkout is not configured on the server. Set STRIPE_SECRET_KEY in environment secrets.',
        });
        return;
      }

      const origin = resolveTrustedOrigin(req);
      const configuredPriceId =
        product.tier === 'bts'
          ? (process.env.STRIPE_PRICE_ID_499 || '').trim()
          : (process.env.STRIPE_PRICE_ID_FULL || '').trim();

      const lineItem: Stripe.Checkout.SessionCreateParams.LineItem =
        configuredPriceId && configuredPriceId.startsWith('price_')
          ? { price: configuredPriceId, quantity: 1 }
          : {
              price_data: {
                currency: 'usd',
                unit_amount: product.unitAmountCents,
                product_data: {
                  name: product.name,
                  description: product.description,
                },
              },
              quantity: 1,
            };

      const session = await stripeClient.checkout.sessions.create({
        mode: 'payment',
        line_items: [lineItem],
        success_url: `${origin}/?session_id={CHECKOUT_SESSION_ID}`,
        cancel_url: `${origin}/?stripe_status=cancelled`,
        metadata: {
          tier: product.tier,
          productId: product.id,
        },
      });

      if (!session.url || !session.url.startsWith('https://checkout.stripe.com/')) {
        res.status(502).json({ error: 'Unable to initialize Stripe Checkout URL.' });
        return;
      }

      res.status(200).json({ url: session.url, sessionId: session.id });
    } catch {
      res.status(502).json({ error: 'Could not start Stripe Checkout session. Please try again.' });
    }
  });

  // Server-side Stripe Checkout payment verification endpoint
  app.post('/api/verify-payment', async (req: Request, res: Response) => {
    try {
      const rawSessionId = typeof req.body?.session_id === 'string' ? req.body.session_id.trim() : '';
      if (!STRIPE_SESSION_ID_REGEX.test(rawSessionId)) {
        res.status(400).json({ verified: false, error: 'Invalid checkout session ID.' });
        return;
      }

      const primaryStripe = createStripeClient(process.env.STRIPE_SECRET_KEY);
      const btsStripe = createStripeClient(process.env.STRIPE_SECRET_KEY_499);
      const clients = [primaryStripe, btsStripe].filter((c): c is Stripe => c !== null);

      if (clients.length === 0) {
        res.status(503).json({ verified: false, error: 'Stripe verification is not configured on the server.' });
        return;
      }

      let verifiedSession: Stripe.Checkout.Session | null = null;
      for (const client of clients) {
        try {
          const retrieved = await client.checkout.sessions.retrieve(rawSessionId, {
            expand: ['line_items.data.price'],
          });
          if (retrieved && retrieved.id === rawSessionId) {
            verifiedSession = retrieved;
            break;
          }
        } catch {
          // Try next configured Stripe client if multiple keys are configured
        }
      }

      if (!verifiedSession) {
        res.status(404).json({ verified: false, error: 'Checkout session not found.' });
        return;
      }

      const isPaid =
        verifiedSession.payment_status === 'paid' && verifiedSession.status === 'complete';
      if (!isPaid) {
        res.status(402).json({ verified: false, error: 'Payment has not been completed.' });
        return;
      }

      const tier = resolveTierFromVerifiedSession(verifiedSession);
      if (!tier) {
        res.status(400).json({ verified: false, error: 'Unable to match verified purchase tier.' });
        return;
      }

      res.status(200).json({ verified: true, tier });
    } catch {
      res.status(500).json({ verified: false, error: 'Payment verification failed.' });
    }
  });

  const isProductionRuntime =
    process.env.NODE_ENV === 'production' ||
    (process.env.npm_lifecycle_event !== 'dev' &&
      fs.existsSync(path.join(__dirname, 'dist', 'index.html')));

  if (!isProductionRuntime) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false, ws: false },
      appType: 'spa',
    });

    // When HMR/WS is disabled in middlewareMode, Vite 8's default /@vite/client still tries
    // to open a WebSocket and logs "WebSocket closed without opened." Serve a compliant
    // no-WebSocket client shim that preserves CSS injection (updateStyle/removeStyle) and module exports.
    app.get('/@vite/client', (_req: Request, res: Response) => {
      res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
      res.setHeader('Cache-Control', 'no-cache');
      res.send(`
const sheetsMap = new Map();
const linkSheetsMap = new Map();
if ("document" in globalThis) {
  document.querySelectorAll("style[data-vite-dev-id]").forEach((el) => {
    sheetsMap.set(el.getAttribute("data-vite-dev-id"), el);
  });
  document.querySelectorAll('link[rel="stylesheet"][data-vite-dev-id]').forEach((el) => {
    linkSheetsMap.set(el.getAttribute("data-vite-dev-id"), el);
  });
}
let lastInsertedStyle;
function updateStyle(id, content) {
  if (linkSheetsMap.has(id)) return;
  let style = sheetsMap.get(id);
  if (!style) {
    style = document.createElement("style");
    style.setAttribute("type", "text/css");
    style.setAttribute("data-vite-dev-id", id);
    style.textContent = content;
    if (!lastInsertedStyle) {
      document.head.appendChild(style);
      setTimeout(() => { lastInsertedStyle = undefined; }, 0);
    } else {
      lastInsertedStyle.insertAdjacentElement("afterend", style);
    }
    lastInsertedStyle = style;
  } else if (style.textContent !== content) {
    style.textContent = content;
  }
  sheetsMap.set(id, style);
}
function removeStyle(id) {
  if (linkSheetsMap.has(id)) {
    document.querySelectorAll('link[rel="stylesheet"][data-vite-dev-id="' + CSS.escape(id) + '"]').forEach((el) => el.remove());
    linkSheetsMap.delete(id);
  }
  const style = sheetsMap.get(id);
  if (style) {
    document.head.removeChild(style);
    sheetsMap.delete(id);
  }
}
function createHotContext() {
  return {
    data: {},
    accept() {},
    acceptExports() {},
    dispose() {},
    prune() {},
    decline() {},
    invalidate() {},
    on() {},
    off() {},
    send() {},
  };
}
function injectQuery(url, queryToInject) {
  if (url[0] !== "." && url[0] !== "/") return url;
  const pathname = url.replace(/[?#].*$/, "");
  const { search, hash } = new URL(url, "http://vite.dev");
  return pathname + "?" + queryToInject + (search ? "&" + search.slice(1) : "") + (hash || "");
}
class ErrorOverlay extends HTMLElement {}
export { ErrorOverlay, createHotContext, injectQuery, removeStyle, updateStyle };
`);
    });

    app.use(vite.middlewares);
  } else {
    const distPath = path.join(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    const errObj = err as { type?: string; status?: number; statusCode?: number } | null;
    if (errObj?.type === 'entity.parse.failed' || errObj?.status === 400 || errObj?.statusCode === 400) {
      if (!res.headersSent) {
        res.status(400).json({ error: 'Invalid JSON request payload' });
      }
      return;
    }
    console.error('[Baddies Server] Express route error:', err);
    if (!res.headersSent) {
      res.status(500).json({ error: 'Internal server error' });
    }
  });

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Baddies to Boardrooms Offline Local Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
