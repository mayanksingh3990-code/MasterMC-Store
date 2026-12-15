'use strict';

const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

// Load .env if present (zero external dependencies)
const envPath = path.join(__dirname, '.env');
if (fs.existsSync(envPath)) {
  for (const line of fs.readFileSync(envPath, 'utf8').split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eqIdx = trimmed.indexOf('=');
    if (eqIdx === -1) continue;
    const key = trimmed.slice(0, eqIdx).trim();
    const val = trimmed.slice(eqIdx + 1).trim();
    if (!(key in process.env)) process.env[key] = val;
  }
}

const PORT = Number(process.env.PORT || 3001);
const ALLOWED_ORIGIN = process.env.ALLOWED_ORIGIN || '*';
const RAZORPAY_KEY_ID = process.env.RAZORPAY_KEY_ID || '';
const RAZORPAY_KEY_SECRET = process.env.RAZORPAY_KEY_SECRET || '';
const RAZORPAY_WEBHOOK_SECRET = process.env.RAZORPAY_WEBHOOK_SECRET || '';
const PLUGIN_API_SECRET = process.env.PLUGIN_API_SECRET || '';
const FALLBACK_USD_TO_INR = Number(process.env.USD_TO_INR_RATE || 92.1392);

// Authoritative server-side catalog prices in USD (never trust client-sent prices)
const PACKAGE_PRICES_USD = {
  'vip-rank': 0.99,
  'legend-rank': 1.99,
  'master-rank': 3.99,
  'boss-rank': 6.99,
  'king-rank': 10.99,
  'vote-crate': 0.49,
  'king-crate': 2.99,
  'master-crate': 5.99,
  'god-crate': 14.99,
  'points-100': 3.19,
  'points-500': 13.49,
  'points-1000': 24.99,
  'points-2500': 54.99,
};

const DATA_DIR = path.join(__dirname, 'data');
const ORDERS_FILE = path.join(DATA_DIR, 'orders.json');
fs.mkdirSync(DATA_DIR, { recursive: true });

function loadOrders() {
  try {
    if (!fs.existsSync(ORDERS_FILE)) return [];
    return JSON.parse(fs.readFileSync(ORDERS_FILE, 'utf8'));
  } catch {
    return [];
  }
}

function saveOrders(orders) {
  const tmpFile = `${ORDERS_FILE}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(orders, null, 2), 'utf8');
  fs.renameSync(tmpFile, ORDERS_FILE);
}

async function getUsdToInrRate() {
  try {
    const res = await fetch('https://open.er-api.com/v6/latest/USD');
    if (res.ok) {
      const data = await res.json();
      if (typeof data?.rates?.INR === 'number' && data.rates.INR > 10) {
        return data.rates.INR;
      }
    }
  } catch {
    // Fallback below
  }
  return FALLBACK_USD_TO_INR;
}

function sendJson(res, status, data) {
  res.writeHead(status, {
    'Content-Type': 'application/json',
    'Access-Control-Allow-Origin': ALLOWED_ORIGIN,
    'Access-Control-Allow-Methods': 'GET,POST,OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type,Authorization,X-Razorpay-Signature',
  });
  res.end(JSON.stringify(data));
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > 1_000_000) {
        reject(new Error('Payload too large'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
    req.on('error', reject);
  });
}

function isAuthorizedPlugin(req) {
  if (!PLUGIN_API_SECRET) return false;
  const auth = req.headers.authorization || '';
  if (!auth.startsWith('Bearer ')) return false;
  const token = auth.slice(7);
  const a = Buffer.from(token);
  const b = Buffer.from(PLUGIN_API_SECRET);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

const server = http.createServer(async (req, res) => {
  if (req.method === 'OPTIONS') {
    res.writeHead(204, {
      'Access-Control-Allow-Origin': ALLOWED_ORIGIN,
      'Access-Control-Allow-Methods': 'GET,POST,OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type,Authorization,X-Razorpay-Signature',
    });
    res.end();
    return;
  }

  const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);

  // 1. Health check
  if (req.method === 'GET' && url.pathname === '/health') {
    return sendJson(res, 200, { ok: true, service: 'mastermc-delivery-backend' });
  }

  // 2. Create Razorpay Order (called by frontend)
  if (req.method === 'POST' && url.pathname === '/api/razorpay/create-order') {
    if (!RAZORPAY_KEY_ID || !RAZORPAY_KEY_SECRET) {
      return sendJson(res, 500, { error: 'Razorpay credentials not configured on server.' });
    }

    let body;
    try {
      body = JSON.parse(await readBody(req));
    } catch {
      return sendJson(res, 400, { error: 'Invalid JSON body' });
    }

    const player = String(body.player || '').trim();
    const items = Array.isArray(body.items) ? body.items : [];

    if (!/^\.?[A-Za-z0-9_ ]{3,16}$/.test(player)) {
      return sendJson(res, 400, { error: 'Invalid Minecraft username' });
    }
    if (items.length === 0) {
      return sendJson(res, 400, { error: 'Cart is empty' });
    }

    const validatedItems = [];
    let totalUsd = 0;
    for (const entry of items) {
      const id = String(entry.id || '');
      const qty = Math.max(1, Math.min(99, Number.parseInt(entry.quantity, 10) || 1));
      const priceUsd = PACKAGE_PRICES_USD[id];
      if (typeof priceUsd !== 'number') {
        return sendJson(res, 400, { error: `Unknown package: ${id}` });
      }
      validatedItems.push({ id, quantity: qty });
      totalUsd += priceUsd * qty;
    }

    const rate = await getUsdToInrRate();
    const amountPaise = Math.max(100, Math.round(totalUsd * rate * 100));
    const receipt = `mmc_${Date.now()}`;

    const authHeader = Buffer.from(`${RAZORPAY_KEY_ID}:${RAZORPAY_KEY_SECRET}`).toString('base64');
    const rzpRes = await fetch('https://api.razorpay.com/v1/orders', {
      method: 'POST',
      headers: {
        Authorization: `Basic ${authHeader}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        amount: amountPaise,
        currency: 'INR',
        receipt,
        notes: {
          player,
          items: JSON.stringify(validatedItems),
        },
      }),
    });

    const rzpOrder = await rzpRes.json();
    if (!rzpRes.ok || !rzpOrder.id) {
      return sendJson(res, 502, { error: 'Failed to create Razorpay order', details: rzpOrder });
    }

    const orders = loadOrders();
    orders.push({
      orderId: rzpOrder.id,
      player,
      items: validatedItems,
      amountPaise,
      status: 'created',
      claimedServers: [],
      createdAt: new Date().toISOString(),
    });
    saveOrders(orders);

    return sendJson(res, 200, {
      orderId: rzpOrder.id,
      amountPaise,
      currency: 'INR',
      keyId: RAZORPAY_KEY_ID,
    });
  }

  // 3. Razorpay Webhook (cryptographically verifies payment)
  if (req.method === 'POST' && url.pathname === '/api/razorpay/webhook') {
    const rawBody = await readBody(req);
    const signature = req.headers['x-razorpay-signature'];

    if (!RAZORPAY_WEBHOOK_SECRET || typeof signature !== 'string') {
      return sendJson(res, 401, { error: 'Missing webhook secret or signature' });
    }

    const expected = crypto
      .createHmac('sha256', RAZORPAY_WEBHOOK_SECRET)
      .update(rawBody)
      .digest('hex');

    const sigBuf = Buffer.from(signature);
    const expBuf = Buffer.from(expected);
    if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
      return sendJson(res, 401, { error: 'Invalid webhook signature' });
    }

    const event = JSON.parse(rawBody);
    if (event.event === 'payment.captured' || event.event === 'order.paid') {
      const paymentEntity = event.payload?.payment?.entity;
      const orderId = paymentEntity?.order_id || event.payload?.order?.entity?.id;

      if (orderId) {
        const orders = loadOrders();
        const order = orders.find((o) => o.orderId === orderId);
        if (order && order.status !== 'paid') {
          order.status = 'paid';
          order.paidAt = new Date().toISOString();
          order.paymentId = paymentEntity?.id || null;
          saveOrders(orders);
        }
      }
    }

    return sendJson(res, 200, { received: true });
  }

  // 4. Plugin polls pending deliveries for a player on a specific server-id
  if (req.method === 'GET' && url.pathname === '/api/deliveries/pending') {
    if (!isAuthorizedPlugin(req)) {
      return sendJson(res, 401, { error: 'Unauthorized' });
    }

    const serverId = (url.searchParams.get('server') || '').trim().toLowerCase();
    const player = (url.searchParams.get('player') || '').trim().toLowerCase();
    if (!serverId || !player) {
      return sendJson(res, 400, { error: 'Missing server or player parameter' });
    }

    const orders = loadOrders();
    const pending = orders
      .filter(
        (o) =>
          o.status === 'paid' &&
          o.player.toLowerCase() === player &&
          !o.claimedServers.includes(serverId)
      )
      .map((o) => ({
        orderId: o.orderId,
        player: o.player,
        items: o.items,
      }));

    return sendJson(res, 200, { deliveries: pending });
  }

  // 5. Plugin acknowledges delivery on its server-id (runs once per server)
  if (req.method === 'POST' && url.pathname === '/api/deliveries/ack') {
    if (!isAuthorizedPlugin(req)) {
      return sendJson(res, 401, { error: 'Unauthorized' });
    }

    let body;
    try {
      body = JSON.parse(await readBody(req));
    } catch {
      return sendJson(res, 400, { error: 'Invalid JSON body' });
    }

    const orderId = String(body.orderId || '').trim();
    const serverId = String(body.serverId || '').trim().toLowerCase();
    if (!orderId || !serverId) {
      return sendJson(res, 400, { error: 'Missing orderId or serverId' });
    }

    const orders = loadOrders();
    const order = orders.find((o) => o.orderId === orderId);
    if (!order) {
      return sendJson(res, 404, { error: 'Order not found' });
    }

    if (!order.claimedServers.includes(serverId)) {
      order.claimedServers.push(serverId);
      saveOrders(orders);
    }

    return sendJson(res, 200, { ok: true });
  }

  // 6. Serve static storefront files (index.html, style.css, script.js, assets/)
  if (req.method === 'GET' && !url.pathname.startsWith('/api/')) {
    const publicRoot = fs.existsSync(path.join(__dirname, 'index.html'))
      ? __dirname
      : path.resolve(__dirname, '..');

    const reqPath = url.pathname === '/' ? 'index.html' : decodeURIComponent(url.pathname).replace(/^\/+/, '');
    const resolved = path.resolve(publicRoot, reqPath);
    const allowedPrefixes = ['index.html', 'style.css', 'script.js', `assets${path.sep}`];
    const rel = path.relative(publicRoot, resolved);

    const isAllowed =
      !rel.startsWith('..') &&
      !path.isAbsolute(rel) &&
      allowedPrefixes.some((p) => rel === p || rel.startsWith(p));

    if (isAllowed && fs.existsSync(resolved) && fs.statSync(resolved).isFile()) {
      const ext = path.extname(resolved).toLowerCase();
      const mimeTypes = {
        '.html': 'text/html; charset=utf-8',
        '.css': 'text/css; charset=utf-8',
        '.js': 'application/javascript; charset=utf-8',
        '.png': 'image/png',
        '.jpg': 'image/jpeg',
        '.jpeg': 'image/jpeg',
        '.svg': 'image/svg+xml',
        '.json': 'application/json',
      };
      res.writeHead(200, { 'Content-Type': mimeTypes[ext] || 'application/octet-stream' });
      fs.createReadStream(resolved).pipe(res);
      return;
    }
  }

  sendJson(res, 404, { error: 'Not found' });
});

server.listen(PORT, () => {
  console.log(`MasterMC Delivery Backend running on port ${PORT}`);
});
