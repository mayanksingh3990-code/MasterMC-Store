'use strict';

/* ==========================================================================
   1. Store Configuration (Replace placeholders with your official details)
   ========================================================================== */
const STORE_CONFIG = {
  serverName: 'MasterMC',
  // Official MasterMC server IP
  serverIp: 'play.mastermc.in',
  // Official MasterMC Discord invite URL
  discordUrl: 'https://discord.gg/vuUEFKjKG',
  // Fallback USD -> INR conversion rate (automatically updated from live FX API on load)
  usdToInrRate: 92.1392,
  // Backend URL for Razorpay + MasterMCDelivery plugin (defaults to same origin when served by backend/server.js)
  backendUrl: '',
};

/* ==========================================================================
   2. Product Catalog (Replace placeholders with your exact items & prices)
   ========================================================================== */
const CATALOG = {
  ranks: [
    {
      id: 'master-rank',
      name: 'Master Rank',
      priceUsd: 3.99,
      priceInr: null,
      image: 'assets/ranks/master.png',
      description: 'Unlimited time access.',
      features: [
        '1x Master kit',
        '24 hr kit claim cooldown',
        'MASTER prefix in scoreboard, tab, chat and above head',
        'Set 5 homes in Lifesteal',
        'Put 5 items on auction',
        'Previous ranks kit access',
      ],
    },
    {
      id: 'legend-rank',
      name: 'Legend Rank',
      priceUsd: 1.99,
      priceInr: null,
      image: 'assets/ranks/legend.png',
      description: 'Unlimited time access.',
      features: [
        '1x Legend kit',
        '24 hr kit claim cooldown',
        'LEGEND prefix in scoreboard, tab, chat and above head',
        'Set 4 homes in Lifesteal',
        'Put 4 items on auction',
        'Previous rank kit access',
      ],
    },
    {
      id: 'king-rank',
      name: 'King Rank',
      priceUsd: 10.99,
      priceInr: null,
      image: 'assets/ranks/op.png',
      description: 'Unlimited time access.',
      features: [
        '1x King kit (More than Minecraft default max enchantment)',
        '24 hr kit claim cooldown',
        'KING prefix in scoreboard, tab, chat and above head',
        'Set 8 homes in Lifesteal',
        'Put 8 items on auction',
        'Previous ranks kit access',
      ],
    },
    {
      id: 'vip-rank',
      name: 'VIP Rank',
      priceUsd: 0.99,
      priceInr: null,
      image: 'assets/ranks/vip.png',
      description: 'Unlimited time access.',
      features: [
        '1x VIP kit',
        '24 hr kit claim cooldown',
        'VIP prefix in scoreboard, tab, chat and above head',
        'Set 3 homes in Lifesteal',
        'Put 3 items on auction',
      ],
    },
    {
      id: 'boss-rank',
      name: 'Boss Rank',
      priceUsd: 6.99,
      priceInr: null,
      image: 'assets/ranks/boss.png',
      description: 'Unlimited time access.',
      features: [
        '1x Boss kit',
        '24 hr kit claim cooldown',
        'BOSS prefix in scoreboard, tab, chat and above head',
        'Set 5 homes in Lifesteal',
        'Put 5 items on auction',
        'Previous ranks kit access',
      ],
    },
  ],
  crates: [
    {
      id: 'vote-crate',
      name: 'Vote Crate',
      priceUsd: 0.49,
      priceInr: null,
      image: 'assets/crates/master.png',
      description: 'Starter crate key packed with essential Lifesteal & PvP supplies, XP, and starter gear.',
    },
    {
      id: 'king-crate',
      name: 'King Crate',
      priceUsd: 2.99,
      priceInr: null,
      image: 'assets/crates/owner.png',
      description: 'Royal crate key featuring enchanted diamond/netherite gear, golden apples, and rare perks.',
    },
    {
      id: 'master-crate',
      name: 'Master Crate',
      priceUsd: 5.99,
      priceInr: null,
      image: 'assets/crates/limited.png',
      description: 'High-stakes crate containing full max Netherite armor sets, totems, and PvP consumables.',
    },
    {
      id: 'god-crate',
      name: 'God Crate',
      priceUsd: 14.99,
      priceInr: null,
      image: 'assets/crates/god.png',
      description: 'Ultra-rare crate forged for champions — contains OP custom weapons and god-tier artifacts.',
    },
  ],
  points: [
    {
      id: 'points-100',
      name: '100 Points',
      priceUsd: 3.19,
      priceInr: null,
      image: 'assets/points/coins-1.png',
      description: '100 MasterMC points — enough for 1 King Key (100 pts) or 2 Vote Keys (40 pts each).',
    },
    {
      id: 'points-500',
      name: '500 Points',
      priceUsd: 13.49,
      priceInr: null,
      image: 'assets/points/coins-2.svg',
      description: '500 MasterMC points — redeem for 1 Lifesteal Heart (500 pts) or 2 Master Keys (200 pts each).',
    },
    {
      id: 'points-1000',
      name: '1,000 Points',
      priceUsd: 24.99,
      priceInr: null,
      image: 'assets/points/coins-3.svg',
      description: '1,000 MasterMC points — enough for 2 Lifesteal Hearts or 5 Master Crate Keys.',
    },
    {
      id: 'points-2500',
      name: '2,500 Points',
      priceUsd: 54.99,
      priceInr: null,
      image: 'assets/points/coins-4.svg',
      description: '2,500 MasterMC points — ultimate hoard for 5 Lifesteal Hearts or 12+ Master Keys.',
    },
  ],
};

/* ==========================================================================
   3. State & Persistence
   ========================================================================== */
const CART_STORAGE_KEY = 'mastermc_cart_v1';
const PLAYER_STORAGE_KEY = 'mastermc_player_v1';
const CURRENCY_STORAGE_KEY = 'mastermc_currency_v1';
let cart = loadCart();
let currentPlayer = loadPlayer();
let selectedEdition = currentPlayer?.edition || 'java';
let currentCurrency = loadCurrency();

function loadCurrency() {
  try {
    const saved = localStorage.getItem(CURRENCY_STORAGE_KEY);
    return saved === 'USD' ? 'USD' : 'INR';
  } catch {
    return 'INR';
  }
}

function saveCurrency(currency) {
  currentCurrency = currency === 'USD' ? 'USD' : 'INR';
  try {
    localStorage.setItem(CURRENCY_STORAGE_KEY, currentCurrency);
  } catch {
    // Storage may be unavailable
  }
}

function loadPlayer() {
  try {
    const raw = localStorage.getItem(PLAYER_STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function savePlayer(player) {
  currentPlayer = player;
  try {
    if (player) {
      localStorage.setItem(PLAYER_STORAGE_KEY, JSON.stringify(player));
    } else {
      localStorage.removeItem(PLAYER_STORAGE_KEY);
    }
  } catch {
    // Storage may be unavailable
  }
}

function formatMcUsername(rawName, edition) {
  const cleaned = String(rawName || '').trim().replace(/^\.+/, '');
  if (!cleaned) return '';
  return edition === 'bedrock' ? `.${cleaned}` : cleaned;
}

function loadCart() {
  try {
    const raw = localStorage.getItem(CART_STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function saveCart() {
  try {
    localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
  } catch {
    // Storage may be unavailable in private browsing
  }
}

function getProductUsd(product) {
  if (!product) return null;
  if (typeof product.priceUsd === 'number' && !Number.isNaN(product.priceUsd)) return product.priceUsd;
  if (typeof product.priceInr === 'number' && !Number.isNaN(product.priceInr)) {
    return Number((product.priceInr / (STORE_CONFIG.usdToInrRate || 85)).toFixed(2));
  }
  return null;
}

function getProductInr(product) {
  if (!product) return null;
  if (typeof product.priceInr === 'number' && !Number.isNaN(product.priceInr)) return product.priceInr;
  if (typeof product.priceUsd === 'number' && !Number.isNaN(product.priceUsd)) {
    return Number((product.priceUsd * (STORE_CONFIG.usdToInrRate || 92.1392)).toFixed(2));
  }
  return null;
}

function sortCatalogByPrice() {
  const byPriceAsc = (a, b) => {
    const aVal = getProductUsd(a) ?? getProductInr(a);
    const bVal = getProductUsd(b) ?? getProductInr(b);
    const aHas = typeof aVal === 'number';
    const bHas = typeof bVal === 'number';
    if (aHas && bHas) return aVal - bVal;
    if (aHas) return -1;
    if (bHas) return 1;
    return 0;
  };

  CATALOG.ranks.sort(byPriceAsc);
  CATALOG.crates.sort(byPriceAsc);
  CATALOG.points.sort(byPriceAsc);
}

function getAllProducts() {
  return [...CATALOG.ranks, ...CATALOG.crates, ...CATALOG.points];
}

function findProduct(productId) {
  return getAllProducts().find((item) => item.id === productId);
}

function formatMoney(amount, currency = currentCurrency) {
  if (typeof amount !== 'number' || Number.isNaN(amount)) {
    return currency === 'USD' ? '$[Price]' : '₹[Price]';
  }
  if (currency === 'USD') {
    return `$${amount.toFixed(2)}`;
  }
  const hasDecimals = Math.abs(amount % 1) > 0.001;
  return `₹${amount.toLocaleString('en-IN', {
    minimumFractionDigits: hasDecimals ? 2 : 0,
    maximumFractionDigits: 2,
  })}`;
}

function formatProductPrice(product, quantity = 1) {
  const amount = currentCurrency === 'USD' ? getProductUsd(product) : getProductInr(product);
  if (typeof amount !== 'number') {
    return currentCurrency === 'USD' ? '$[Price]' : '₹[Price]';
  }
  return formatMoney(amount * quantity, currentCurrency);
}

function isPlaceholder(value) {
  return !value || (typeof value === 'string' && value.includes('PLACEHOLDER')) || (typeof value === 'string' && value.startsWith('['));
}

/* ==========================================================================
   4. Toast Feedback
   ========================================================================== */
const toastRegion = document.getElementById('toast-region');

function showToast(message) {
  if (!toastRegion) return;
  const toast = document.createElement('div');
  toast.className = 'toast';
  toast.textContent = message;
  toastRegion.appendChild(toast);
  setTimeout(() => {
    toast.remove();
  }, 3200);
}

/* ==========================================================================
   5. Render Products
   ========================================================================== */
function renderRanks() {
  const container = document.getElementById('ranks-grid');
  if (!container) return;

  container.innerHTML = CATALOG.ranks
    .map(
      (rank) => `
      <article class="product-card rank-card" data-product-id="${rank.id}">
        <div class="product-media">
          <img src="${rank.image}" alt="${rank.name}" class="product-img" loading="lazy">
        </div>
        <div class="product-body">
          <div class="product-header">
            <h3 class="product-name">${rank.name}</h3>
            <span class="product-price">${formatProductPrice(rank)}</span>
          </div>
          <p class="product-desc">${rank.description}</p>
          <ul class="product-features">
            ${rank.features.map((feat) => `<li>${feat}</li>`).join('')}
          </ul>
          <div class="product-actions">
            <button type="button" class="btn btn-primary" data-add-to-cart="${rank.id}" data-qty="1">
              Purchase Rank
            </button>
          </div>
        </div>
      </article>
    `
    )
    .join('');
}

function renderCrates() {
  const container = document.getElementById('crates-grid');
  if (!container) return;

  container.innerHTML = CATALOG.crates
    .map(
      (crate) => `
      <article class="product-card" data-product-id="${crate.id}">
        <div class="product-media">
          <img src="${crate.image}" alt="${crate.name}" class="product-img" loading="lazy">
        </div>
        <div class="product-body">
          <div class="product-header">
            <h3 class="product-name">${crate.name}</h3>
            <span class="product-price">${formatProductPrice(crate)}</span>
          </div>
          <p class="product-desc">${crate.description}</p>
          <div class="product-actions">
            <div class="qty-control" aria-label="Quantity selector for ${crate.name}">
              <button type="button" class="qty-btn" data-qty-step="-1" data-target="${crate.id}" aria-label="Decrease quantity">-</button>
              <input type="number" class="qty-input" id="qty-${crate.id}" value="1" min="1" max="99" aria-label="Quantity">
              <button type="button" class="qty-btn" data-qty-step="1" data-target="${crate.id}" aria-label="Increase quantity">+</button>
            </div>
            <button type="button" class="btn btn-primary" data-add-to-cart="${crate.id}">
              Add to Cart
            </button>
          </div>
        </div>
      </article>
    `
    )
    .join('');
}

function renderPoints() {
  const container = document.getElementById('points-grid');
  if (!container) return;

  container.innerHTML = CATALOG.points
    .map(
      (pack) => `
      <article class="product-card" data-product-id="${pack.id}">
        <div class="product-media">
          <img src="${pack.image}" alt="${pack.name}" class="product-img" loading="lazy">
        </div>
        <div class="product-body">
          <div class="product-header">
            <h3 class="product-name">${pack.name}</h3>
            <span class="product-price">${formatProductPrice(pack)}</span>
          </div>
          <p class="product-desc">${pack.description}</p>
          <div class="product-actions">
            <button type="button" class="btn btn-primary" data-add-to-cart="${pack.id}" data-qty="1">
              Buy ${pack.name}
            </button>
          </div>
        </div>
      </article>
    `
    )
    .join('');
}

/* ==========================================================================
   6. Shopping Cart Logic
   ========================================================================== */
function addToCart(productId, quantity = 1) {
  const product = findProduct(productId);
  if (!product) return;

  const qty = Math.max(1, Math.min(99, Number.parseInt(quantity, 10) || 1));
  const existing = cart.find((item) => item.id === productId);

  if (existing) {
    existing.quantity = Math.min(99, existing.quantity + qty);
  } else {
    cart.push({ id: productId, quantity: qty });
  }

  saveCart();
  updateCartUI();
  showToast(`Added ${qty}× ${product.name} to cart`);
}

function updateCartItemQty(productId, delta) {
  const index = cart.findIndex((item) => item.id === productId);
  if (index === -1) return;

  const nextQty = cart[index].quantity + delta;
  if (nextQty <= 0) {
    cart.splice(index, 1);
  } else {
    cart[index].quantity = Math.min(99, nextQty);
  }

  saveCart();
  updateCartUI();
}

function removeCartItem(productId) {
  cart = cart.filter((item) => item.id !== productId);
  saveCart();
  updateCartUI();
}

function clearCart() {
  cart = [];
  saveCart();
  updateCartUI();
}

function updateCartUI() {
  const countEl = document.getElementById('cart-count');
  const itemsEl = document.getElementById('cart-items-container');
  const subtotalEl = document.getElementById('cart-subtotal');
  const warningEl = document.getElementById('checkout-warning');

  const totalItems = cart.reduce((sum, item) => sum + item.quantity, 0);
  if (countEl) countEl.textContent = String(totalItems);

  if (!itemsEl || !subtotalEl) return;

  if (cart.length === 0) {
    itemsEl.innerHTML = '<p class="cart-empty">Your cart is empty. Browse Ranks or Crate Keys to get started.</p>';
    subtotalEl.textContent = formatMoney(0, currentCurrency);
    if (warningEl) warningEl.hidden = true;
    return;
  }

  let subtotal = 0;
  let hasUnpricedItem = false;

  itemsEl.innerHTML = cart
    .map((entry) => {
      const product = findProduct(entry.id);
      if (!product) return '';
      const unitPrice = currentCurrency === 'USD' ? getProductUsd(product) : getProductInr(product);
      if (typeof unitPrice === 'number') {
        subtotal += unitPrice * entry.quantity;
      } else {
        hasUnpricedItem = true;
      }

      return `
        <div class="cart-item">
          <div>
            <p class="cart-item-title">${product.name}</p>
            <span class="cart-item-meta">${formatProductPrice(product)} each</span>
          </div>
          <div class="cart-item-controls">
            <button type="button" class="btn btn-icon" data-cart-delta="-1" data-id="${product.id}" aria-label="Decrease ${product.name} quantity">-</button>
            <span>${entry.quantity}</span>
            <button type="button" class="btn btn-icon" data-cart-delta="1" data-id="${product.id}" aria-label="Increase ${product.name} quantity">+</button>
            <button type="button" class="btn btn-icon" data-cart-remove="${product.id}" aria-label="Remove ${product.name}">&times;</button>
          </div>
        </div>
      `;
    })
    .join('');

  subtotalEl.textContent = hasUnpricedItem && subtotal === 0
    ? (currentCurrency === 'USD' ? '$[Pending]' : '₹[Pending]')
    : formatMoney(subtotal, currentCurrency);
}

/* ==========================================================================
   7. Live FX Rate (USD -> INR)
   ========================================================================== */
async function fetchLiveUsdInrRate() {
  const endpoints = [
    async () => {
      const res = await fetch('https://open.er-api.com/v6/latest/USD');
      if (!res.ok) return null;
      const data = await res.json();
      return typeof data?.rates?.INR === 'number' ? data.rates.INR : null;
    },
    async () => {
      const res = await fetch('https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@latest/v1/currencies/usd.json');
      if (!res.ok) return null;
      const data = await res.json();
      return typeof data?.usd?.inr === 'number' ? data.usd.inr : null;
    },
  ];

  for (const getRate of endpoints) {
    try {
      const rate = await getRate();
      if (typeof rate === 'number' && rate > 10) {
        STORE_CONFIG.usdToInrRate = rate;
        renderRanks();
        renderCrates();
        renderPoints();
        updateCartUI();
        return;
      }
    } catch {
      // Try next FX endpoint
    }
  }
}

/* ==========================================================================
   8. Real Server Status API (No fake player counts)
   ========================================================================== */
async function fetchServerStatus() {
  const dotEl = document.getElementById('server-status-dot');
  const textEl = document.getElementById('server-status-text');
  const countEl = document.getElementById('server-player-count');
  const ipDisplay = document.getElementById('server-ip-display');
  const footerIpDisplay = document.getElementById('footer-ip-display');

  if (ipDisplay) ipDisplay.textContent = STORE_CONFIG.serverIp;
  if (footerIpDisplay) footerIpDisplay.textContent = STORE_CONFIG.serverIp;

  if (isPlaceholder(STORE_CONFIG.serverIp)) {
    if (dotEl) dotEl.dataset.state = 'pending';
    if (textEl) textEl.textContent = 'Awaiting Server IP';
    if (countEl) countEl.textContent = '-- / --';
    return;
  }

  try {
    const response = await fetch(`https://api.mcsrvstat.us/3/${encodeURIComponent(STORE_CONFIG.serverIp)}`);
    if (!response.ok) throw new Error('Status API error');
    const data = await response.json();

    if (data.online) {
      if (dotEl) dotEl.dataset.state = 'online';
      if (textEl) textEl.textContent = 'Online';
      const online = data.players?.online ?? 0;
      const max = data.players?.max ?? 0;
      if (countEl) countEl.textContent = `${online} / ${max}`;
    } else {
      if (dotEl) dotEl.dataset.state = 'offline';
      if (textEl) textEl.textContent = 'Offline';
      if (countEl) countEl.textContent = '0 / 0';
    }
  } catch {
    if (dotEl) dotEl.dataset.state = 'offline';
    if (textEl) textEl.textContent = 'Unavailable';
    if (countEl) countEl.textContent = '-- / --';
  }
}

async function copyServerIp() {
  if (isPlaceholder(STORE_CONFIG.serverIp)) {
    showToast('Server IP placeholder is not configured yet.');
    return;
  }
  try {
    await navigator.clipboard.writeText(STORE_CONFIG.serverIp);
    showToast(`Copied ${STORE_CONFIG.serverIp} to clipboard`);
  } catch {
    showToast('Unable to copy IP automatically.');
  }
}

/* ==========================================================================
   9. Legal Policies & Dialog Light-Dismiss Fallback
   ========================================================================== */
const POLICIES = {
  terms: {
    title: 'Terms and Conditions',
        html: `
      <p><strong>Last Updated:</strong> December 2026</p>
      <p>Welcome to <strong>MasterMC</strong> (<code>store.mastermc.in</code>). By purchasing virtual ranks, crate keys, or points for our Minecraft server (<code>play.mastermc.in</code>), you agree to these Terms and Conditions.</p>
      <h2>1. Virtual Goods &amp; Delivery</h2>
      <p>All items sold on MasterMC are digital, non-physical virtual goods usable only on the MasterMC Minecraft network. Items are delivered automatically in-game once payment is confirmed by Razorpay and you join the server.</p>
      <h2>2. Account Accuracy</h2>
      <p>You are responsible for entering the correct Minecraft Java or Bedrock (<code>.</code> prefix) username before checkout. Purchases sent to a mistyped username cannot be transferred automatically.</p>
      <h2>3. Server Rules &amp; Compliance</h2>
      <p>Purchasing a rank or item does not exempt any player from MasterMC server rules. Accounts banned for rule violations (cheating, exploiting, chargebacks) forfeit access to purchased perks without refund.</p>
      <h2>4. Contact &amp; Support</h2>
      <p>For billing or delivery questions, contact us on our official <a href="https://discord.gg/vuUEFKjKG" target="_blank" rel="noopener noreferrer">MasterMC Discord</a>.</p>
    `,
  },
  privacy: {
    title: 'Privacy Policy',
    html: `
      <p><strong>Last Updated:</strong> December 2026</p>
      <p>MasterMC respects your privacy. This policy explains what information is collected when you use <code>store.mastermc.in</code>.</p>
      <h2>1. Information We Collect</h2>
      <p>We collect only your Minecraft username (and edition: Java or Bedrock) along with your selected store items to deliver purchases in-game. Your cart and username are saved locally in your browser via <code>localStorage</code>.</p>
      <h2>2. Payment Processing</h2>
      <p>All payments are processed securely by <strong>Razorpay</strong>. MasterMC never sees, collects, or stores your card numbers, UPI PIN, or bank credentials. Payment details are governed by Razorpay&apos;s Privacy Policy.</p>
      <h2>3. Data Usage</h2>
      <p>Order records (order ID, username, purchased packages, and delivery status) are used solely for automated in-game delivery, fraud prevention, and customer support via <a href="https://discord.gg/vuUEFKjKG" target="_blank" rel="noopener noreferrer">MasterMC Discord</a>.</p>
    `,
  },
  refund: {
    title: 'Refund Policy',
    html: `
      <p><strong>Last Updated:</strong> December 2026</p>
      <p>Because all items on <strong>MasterMC</strong> (<code>store.mastermc.in</code>) are digital virtual goods delivered immediately to your Minecraft account, all sales are generally <strong>final and non-refundable</strong> once delivered.</p>
      <h2>1. Failed or Duplicate Payments</h2>
      <p>If your payment was deducted by Razorpay but your items were not delivered in-game, or if you were accidentally charged twice for the same order, contact our staff on <a href="https://discord.gg/vuUEFKjKG" target="_blank" rel="noopener noreferrer">MasterMC Discord</a> with your Razorpay Payment ID and Minecraft username within 7 days.</p>
      <h2>2. Approved Refunds</h2>
      <p>Verified duplicate charges or undeliverable technical errors will be resolved either by manual delivery or a refund to your original payment method via Razorpay within 5–7 business days.</p>
      <h2>3. Chargebacks</h2>
      <p>Opening an unauthorized dispute or chargeback without contacting support first will result in a permanent ban from the MasterMC network and store.</p>
    `,
  },
};

function setupDialogLightDismissFallback() {
  if ('closedBy' in HTMLDialogElement.prototype) return;

  const isOutside = (event, dialog) => {
    const rect = dialog.getBoundingClientRect();
    return (
      event.clientX < rect.left ||
      event.clientX > rect.right ||
      event.clientY < rect.top ||
      event.clientY > rect.bottom
    );
  };

  document.querySelectorAll('dialog[closedby="any"]').forEach((dialog) => {
    let pressedOutside = false;
    dialog.addEventListener('pointerdown', (e) => {
      pressedOutside = isOutside(e, dialog);
    });
    dialog.addEventListener('pointerup', (e) => {
      if (pressedOutside && isOutside(e, dialog)) dialog.close();
    });
  });
}

/* ==========================================================================
   10. Initialization & Event Listeners
   ========================================================================== */
document.addEventListener('DOMContentLoaded', () => {
  // Update Discord links
  document.querySelectorAll('[data-discord-link]').forEach((link) => {
    if (!isPlaceholder(STORE_CONFIG.discordUrl)) {
      link.setAttribute('href', STORE_CONFIG.discordUrl);
    } else {
      link.addEventListener('click', (e) => {
        e.preventDefault();
        showToast('Discord link placeholder — configure STORE_CONFIG.discordUrl in script.js');
      });
    }
  });

  sortCatalogByPrice();
  renderRanks();
  renderCrates();
  renderPoints();
  updateCartUI();
  fetchLiveUsdInrRate();
  fetchServerStatus();
  setupDialogLightDismissFallback();

  const cartDialog = document.getElementById('cart-dialog');
  const mobileDrawer = document.getElementById('mobile-drawer');
  const mobileOpenBtn = document.getElementById('mobile-menu-open');
  const mobileCloseBtn = document.getElementById('mobile-menu-close');
  const policyDialog = document.getElementById('policy-dialog');

  document.getElementById('cart-open-btn')?.addEventListener('click', () => {
    cartDialog?.showModal();
  });

  mobileOpenBtn?.addEventListener('click', () => {
    mobileDrawer?.showModal();
    mobileOpenBtn.setAttribute('aria-expanded', 'true');
  });

  mobileCloseBtn?.addEventListener('click', () => {
    mobileDrawer?.close();
  });

  mobileDrawer?.addEventListener('close', () => {
    mobileOpenBtn?.setAttribute('aria-expanded', 'false');
  });

  mobileDrawer?.querySelectorAll('.mobile-nav-link').forEach((link) => {
    link.addEventListener('click', () => mobileDrawer.close());
  });

  document.getElementById('copy-ip-btn')?.addEventListener('click', copyServerIp);

  document.getElementById('hero-join-btn')?.addEventListener('click', () => {
    document.getElementById('server-status')?.scrollIntoView({ behavior: 'smooth' });
    copyServerIp();
  });

  document.getElementById('clear-cart-btn')?.addEventListener('click', clearCart);
  document.getElementById('checkout-btn')?.addEventListener('click', openCheckoutFlow);

  // Player Login Logic
  const loginDialog = document.getElementById('login-dialog');
  const loginForm = document.getElementById('login-form');
  const loginInput = document.getElementById('login-username-input');
  const loginPreview = document.getElementById('login-preview');
  const loginError = document.getElementById('login-error');
  const logoutBtn = document.getElementById('logout-btn');
  const checkoutDialog = document.getElementById('checkout-dialog');

  function updateLoginPreview() {
    if (!loginPreview || !loginInput) return;
    const formatted = formatMcUsername(loginInput.value, selectedEdition);
    loginPreview.innerHTML = `In-game name: <strong>${formatted || '—'}</strong>`;
  }

  function updatePlayerUI() {
    const btnLabel = document.getElementById('login-btn-label');
    const mcInput = document.getElementById('mc-username');
    const checkoutPlayer = document.getElementById('checkout-player-display');

    if (currentPlayer?.username) {
      if (btnLabel) btnLabel.textContent = currentPlayer.username;
      if (mcInput && !mcInput.value) mcInput.value = currentPlayer.username;
      if (checkoutPlayer) {
        const tag = currentPlayer.edition === 'bedrock' ? 'Bedrock' : 'Java';
        checkoutPlayer.textContent = `${currentPlayer.username} (${tag})`;
      }
      if (logoutBtn) logoutBtn.hidden = false;
    } else {
      if (btnLabel) btnLabel.textContent = 'Login';
      if (checkoutPlayer) checkoutPlayer.textContent = 'Not logged in';
      if (logoutBtn) logoutBtn.hidden = true;
    }
  }

  function setEdition(edition) {
    selectedEdition = edition === 'bedrock' ? 'bedrock' : 'java';
    document.querySelectorAll('.edition-btn').forEach((btn) => {
      btn.setAttribute('aria-pressed', String(btn.dataset.edition === selectedEdition));
    });
    updateLoginPreview();
  }

  document.getElementById('login-open-btn')?.addEventListener('click', () => {
    if (loginInput && currentPlayer?.username) {
      loginInput.value = currentPlayer.username.replace(/^\.+/, '');
      setEdition(currentPlayer.edition);
    }
    if (loginError) loginError.hidden = true;
    updateLoginPreview();
    loginDialog?.showModal();
  });

  document.getElementById('checkout-change-player-btn')?.addEventListener('click', () => {
    checkoutDialog?.close();
    document.getElementById('login-open-btn')?.click();
  });

  document.querySelectorAll('.edition-btn').forEach((btn) => {
    btn.addEventListener('click', () => setEdition(btn.dataset.edition));
  });

  loginInput?.addEventListener('input', updateLoginPreview);

  loginForm?.addEventListener('submit', (e) => {
    e.preventDefault();
    const raw = (loginInput?.value || '').trim().replace(/^\.+/, '');
    if (!/^[A-Za-z0-9_ ]{3,16}$/.test(raw)) {
      if (loginError) {
        loginError.hidden = false;
        loginError.textContent = 'Enter a valid Minecraft username (3–16 characters: letters, numbers, underscores).';
      }
      return;
    }
    const finalName = formatMcUsername(raw, selectedEdition);
    savePlayer({ username: finalName, edition: selectedEdition });
    const mcInput = document.getElementById('mc-username');
    if (mcInput) mcInput.value = finalName;
    if (loginError) loginError.hidden = true;
    updatePlayerUI();
    loginDialog?.close();
    showToast(`Logged in as ${finalName}`);
  });

  logoutBtn?.addEventListener('click', () => {
    savePlayer(null);
    const mcInput = document.getElementById('mc-username');
    if (mcInput) mcInput.value = '';
    if (loginInput) loginInput.value = '';
    updatePlayerUI();
    loginDialog?.close();
    showToast('Logged out');
  });

  // Checkout Modal & UPI QR Logic
  function openCheckoutFlow() {
    if (cart.length === 0) {
      showToast('Your cart is empty.');
      return;
    }

    const mcInputVal = document.getElementById('mc-username')?.value.trim();
    if (!currentPlayer?.username && mcInputVal) {
      const edition = mcInputVal.startsWith('.') ? 'bedrock' : 'java';
      savePlayer({ username: mcInputVal, edition });
      updatePlayerUI();
    }

    if (!currentPlayer?.username) {
      cartDialog?.close();
      showToast('Please log in with your Minecraft username first.');
      document.getElementById('login-open-btn')?.click();
      return;
    }

    renderCheckoutSummary();
    cartDialog?.close();
    checkoutDialog?.showModal();
  }

  function renderCheckoutSummary() {
    const listEl = document.getElementById('checkout-items-summary');
    const totalEl = document.getElementById('checkout-total-display');
    const statusBox = document.getElementById('razorpay-status-box');

    if (statusBox) statusBox.hidden = true;

    let totalDisplay = 0;
    let hasUnpriced = false;

    if (listEl) {
      listEl.innerHTML = cart
        .map((entry) => {
          const p = findProduct(entry.id);
          if (!p) return '';
          const unitDisplay = currentCurrency === 'USD' ? getProductUsd(p) : getProductInr(p);
          if (typeof unitDisplay === 'number') totalDisplay += unitDisplay * entry.quantity;
          else hasUnpriced = true;
          return `<div class="checkout-item-row"><span>${entry.quantity}× ${p.name}</span><span>${formatProductPrice(p, entry.quantity)}</span></div>`;
        })
        .join('');
    }

    if (totalEl) {
      totalEl.textContent = hasUnpriced && totalDisplay === 0
        ? (currentCurrency === 'USD' ? '$[Pending]' : '₹[Pending]')
        : formatMoney(totalDisplay, currentCurrency);
    }
  }

  // Razorpay Instant Checkout (verifies via backend webhook & delivers via MasterMCDelivery plugin)
  function loadRazorpaySdk() {
    if (window.Razorpay) return Promise.resolve(true);
    return new Promise((resolve) => {
      const script = document.createElement('script');
      script.src = 'https://checkout.razorpay.com/v1/checkout.js';
      script.onload = () => resolve(true);
      script.onerror = () => resolve(false);
      document.head.appendChild(script);
    });
  }

  document.getElementById('razorpay-pay-btn')?.addEventListener('click', async () => {
    const statusBox = document.getElementById('razorpay-status-box');
    const configuredBackend = STORE_CONFIG.backendUrl || (window.location.protocol.startsWith('http') ? window.location.origin : '');
    if (!configuredBackend || isPlaceholder(configuredBackend)) {
      if (statusBox) {
        statusBox.hidden = false;
        statusBox.innerHTML = '<strong>Backend Not Configured</strong><p style="margin:0;">Run <code>node backend/server.js</code> or set <code>STORE_CONFIG.backendUrl</code> in <code>script.js</code> to enable instant Razorpay auto-delivery.</p>';
      }
      return;
    }

    const loaded = await loadRazorpaySdk();
    if (!loaded || !window.Razorpay) {
      showToast('Unable to load Razorpay Checkout.');
      return;
    }

    const baseUrl = configuredBackend.replace(/\/+$/, '');
    try {
      const res = await fetch(`${baseUrl}/api/razorpay/create-order`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          player: currentPlayer?.username,
          items: cart.map((entry) => ({ id: entry.id, quantity: entry.quantity })),
        }),
      });
      const order = await res.json();
      if (!res.ok || !order.orderId) {
        showToast(order.error || 'Failed to start Razorpay checkout.');
        return;
      }

      const rzp = new window.Razorpay({
        key: order.keyId,
        amount: order.amountPaise,
        currency: order.currency,
        name: STORE_CONFIG.serverName,
        description: `Delivery to ${currentPlayer?.username}`,
        order_id: order.orderId,
        handler: () => {
          clearCart();
          if (statusBox) {
            statusBox.hidden = false;
            statusBox.innerHTML = `<strong>Payment Submitted!</strong><p style="margin:0;">Razorpay is confirming your payment via webhook. Join <code>${STORE_CONFIG.serverIp}</code> as <strong>${currentPlayer?.username}</strong> and your items will be delivered automatically.</p>`;
          }
        },
        theme: { color: '#e00024' },
      });
      rzp.open();
    } catch {
      showToast('Unable to reach Razorpay backend.');
    }
  });

  updatePlayerUI();

  // Currency switcher (INR / USD)
  function updateCurrencyUI() {
    document.querySelectorAll('.currency-btn').forEach((btn) => {
      btn.setAttribute('aria-pressed', String(btn.dataset.currency === currentCurrency));
    });
    renderRanks();
    renderCrates();
    renderPoints();
    updateCartUI();
    if (checkoutDialog?.open) renderCheckoutSummary();
  }

  document.querySelectorAll('.currency-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      saveCurrency(btn.dataset.currency);
      updateCurrencyUI();
    });
  });

  updateCurrencyUI();

  // Delegated product actions
  document.addEventListener('click', (event) => {
    const stepBtn = event.target.closest('[data-qty-step]');
    if (stepBtn) {
      const targetId = stepBtn.dataset.target;
      const input = document.getElementById(`qty-${targetId}`);
      if (input) {
        const current = Number.parseInt(input.value, 10) || 1;
        const delta = Number.parseInt(stepBtn.dataset.qtyStep, 10);
        input.value = String(Math.max(1, Math.min(99, current + delta)));
      }
      return;
    }

    const addBtn = event.target.closest('[data-add-to-cart]');
    if (addBtn) {
      const productId = addBtn.dataset.addToCart;
      const qtyInput = document.getElementById(`qty-${productId}`);
      const qty = qtyInput ? qtyInput.value : addBtn.dataset.qty || 1;
      addToCart(productId, qty);
      return;
    }

    const cartDeltaBtn = event.target.closest('[data-cart-delta]');
    if (cartDeltaBtn) {
      updateCartItemQty(cartDeltaBtn.dataset.id, Number.parseInt(cartDeltaBtn.dataset.cartDelta, 10));
      return;
    }

    const cartRemoveBtn = event.target.closest('[data-cart-remove]');
    if (cartRemoveBtn) {
      removeCartItem(cartRemoveBtn.dataset.cartRemove);
      return;
    }

    const policyBtn = event.target.closest('[data-policy]');
    if (policyBtn && policyDialog) {
      const policy = POLICIES[policyBtn.dataset.policy];
      if (policy) {
        document.getElementById('policy-dialog-title').textContent = policy.title;
        document.getElementById('policy-dialog-body').innerHTML = policy.html;
        policyDialog.showModal();
      }
    }
  });
});
