import { supabase } from '../data/supabase.js';

/* ==================== LOADING SCREEN ==================== */
const LoadingScreen = {
  element: document.getElementById('loadingScreen'),
  progress: document.getElementById('loadingProgress'),
  text: document.querySelector('.loading-text'),

  setProgress(percent, message) {
    if (this.progress) this.progress.style.width = percent + '%';
    if (message && this.text) this.text.textContent = message;
  },

  hide() {
    if (this.element) {
      this.element.classList.add('hidden');
      setTimeout(() => {
        if (this.element) this.element.style.display = 'none';
      }, 600);
    }
  }
};

/* ==================== CART SYSTEM ==================== */
const Cart = {
  items: [],

  init() {
    this.items = JSON.parse(localStorage.getItem('kickora_cart')) || [];
    this.bindEvents();
    this.updateUI();
  },

  _norm(val) {
    return val || null;
  },

  _findItem(id, size, color) {
    const nSize = this._norm(size);
    const nColor = this._norm(color);
    return this.items.find(i => {
      return i.id == id && this._norm(i.size) === nSize && this._norm(i.color) === nColor;
    });
  },

  add(product, size = null, color = null) {
    const nSize = this._norm(size);
    const nColor = this._norm(color);
    const existing = this.items.find(i => 
      i.id == product.id && this._norm(i.size) === nSize && this._norm(i.color) === nColor
    );
    if (existing) {
      existing.qty++;
    } else {
      this.items.push({ ...product, qty: 1, size: nSize, color: nColor });
    }
    this.save();
    this.updateUI();
    this.open();
  },

  remove(id, size, color) {
    const nSize = this._norm(size);
    const nColor = this._norm(color);
    this.items = this.items.filter(i => {
      return !(i.id == id && this._norm(i.size) === nSize && this._norm(i.color) === nColor);
    });
    this.save();
    this.updateUI();
  },

  changeQty(id, size, color, delta) {
    const item = this._findItem(id, size, color);
    if (!item) {
      console.warn('Cart item not found:', { id, size, color });
      return;
    }
    item.qty += delta;
    if (item.qty <= 0) {
      this.remove(id, size, color);
    } else {
      this.save();
      this.updateUI();
    }
  },

  save() {
    localStorage.setItem('kickora_cart', JSON.stringify(this.items));
  },

  count() { return this.items.reduce((s, i) => s + i.qty, 0); },
  total() { return this.items.reduce((s, i) => s + (i.price * i.qty), 0); },

  open() {
    document.getElementById('cartSidebar')?.classList.add('active');
    document.getElementById('cartOverlay')?.classList.add('active');
    document.body.style.overflow = 'hidden';
  },

  close() {
    document.getElementById('cartSidebar')?.classList.remove('active');
    document.getElementById('cartOverlay')?.classList.remove('active');
    document.body.style.overflow = '';
  },

  bindEvents() {
    document.getElementById('closeCart')?.addEventListener('click', () => this.close());
    document.getElementById('cartOverlay')?.addEventListener('click', () => this.close());
    document.getElementById('continueShopping')?.addEventListener('click', () => this.close());

    const cartIcons = document.querySelectorAll('.cart-icon-wrap');
    cartIcons.forEach(icon => {
      icon?.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        this.open();
      });
    });
  },

  updateUI() {
    document.querySelectorAll('.cart-badge').forEach(badge => {
      badge.textContent = this.count();
    });

    const cartItems = document.getElementById('cartItems');
    const cartCount = document.getElementById('cartCount');
    const cartSubtotal = document.getElementById('cartSubtotal');

    if (cartCount) cartCount.textContent = this.count();
    if (cartSubtotal) cartSubtotal.textContent = `$${this.total().toFixed(2)}`;

    if (cartItems) {
      if (this.items.length === 0) {
        cartItems.innerHTML = '<div class="empty-cart">Your cart is empty</div>';
      } else {
        cartItems.innerHTML = this.items.map(item => {
          const sizeArg = item.size ? `\'${item.size}\'` : 'null';
          const colorArg = item.color ? `\'${item.color}\'` : 'null';

          return `
          <div class="cart-item">
            <img src="${item.image}" alt="${item.name}">
            <div class="cart-item-details">
              <h4>${item.name}</h4>
              <p>${item.size ? `Size: ${item.size}` : ''}${item.size && item.color ? ' | ' : ''}${item.color ? `Color: ${item.color}` : ''}</p>
              <div class="cart-item-qty">
                <button onclick="Cart.changeQty(${item.id}, ${sizeArg}, ${colorArg}, -1)">-</button>
                <span>${item.qty}</span>
                <button onclick="Cart.changeQty(${item.id}, ${sizeArg}, ${colorArg}, 1)">+</button>
              </div>
            </div>
            <div class="cart-item-price">
              <span>$${(item.price * item.qty).toFixed(2)}</span>
              <button onclick="Cart.remove(${item.id}, ${sizeArg}, ${colorArg})"><i class="fa-solid fa-xmark"></i></button>
            </div>
          </div>
        `}).join('');
      }
    }

    this.renderCartPage();
  },

  renderCartPage() {
    const page = document.getElementById('cartPageBody');
    if (!page) return;

    if (this.items.length === 0) {
      page.innerHTML = '<div style="text-align:center;padding:80px 20px;color:#888;">Your cart is empty. <a href="shop.html" style="color:#111;text-decoration:underline;">Go shopping</a></div>';
      return;
    }

    page.innerHTML = this.items.map(item => {
      const sizeArg = item.size ? `\'${item.size}\'` : 'null';
      const colorArg = item.color ? `\'${item.color}\'` : 'null';

      return `
      <div class="cart-table-row">
        <div class="cart-product">
          <img src="${item.image}" alt="">
          <div class="cart-product-info">
            <h4>${item.name}</h4>
            <p>${item.size ? `Size: ${item.size}` : ''}${item.size && item.color ? ' | ' : ''}${item.color ? `Color: ${item.color}` : ''}</p>
          </div>
        </div>
        <div class="cart-price">$${item.price.toFixed(2)}</div>
        <div class="cart-qty">
          <button onclick="Cart.changeQty(${item.id}, ${sizeArg}, ${colorArg}, -1)">-</button>
          <span>${item.qty}</span>
          <button onclick="Cart.changeQty(${item.id}, ${sizeArg}, ${colorArg}, 1)">+</button>
        </div>
        <div class="cart-sub">$${(item.price * item.qty).toFixed(2)}</div>
        <button class="cart-remove" onclick="Cart.remove(${item.id}, ${sizeArg}, ${colorArg})"><i class="fa-solid fa-trash"></i></button>
      </div>
    `}).join('');

    const subtotalEl = document.getElementById('pageSubtotal');
    const totalEl = document.getElementById('pageTotal');
    if (subtotalEl) subtotalEl.textContent = `$${this.total().toFixed(2)}`;
    if (totalEl) totalEl.textContent = `$${this.total().toFixed(2)}`;
  }
};

window.Cart = Cart;

/* ==================== HOME PRODUCTS ==================== */
async function initHome() {
  const arrivals = document.getElementById("arrivals");
  const best_sellers = document.getElementById("best-sellers");

  LoadingScreen.setProgress(20, 'Connecting to database...');

  const { data: products, error } = await supabase.from('products').select('*');

  if (error) {
    console.error('Error fetching products:', error);
    LoadingScreen.setProgress(100, 'Error loading products');
    setTimeout(() => LoadingScreen.hide(), 1000);
    return;
  }

  LoadingScreen.setProgress(60, 'Loading products...');

  window.allProducts = products;

  // New Arrivals
  const arrivalsProducts = products.filter(p => p.old_price).slice(0, 5);

  arrivalsProducts.forEach(product => {
    arrivals.innerHTML += `
      <div class="element">
        <img src="${product.image}" alt="">
        <div class="stars">
          <i class="fa-solid fa-star"></i>
          <i class="fa-solid fa-star"></i>
          <i class="fa-solid fa-star"></i>
          <i class="fa-solid fa-star"></i>
          <i class="fa-solid fa-star-half-stroke"></i>
        </div>
        <p>${product.name}<br>${product.category}</p>
        <div class="price">
          <span class="old-price"><del>${product.old_price}$</del></span>
          <span class="new-price">${product.price}$</span>
        </div>
        <div class="btn-item">
          <button class="add-to-cart" data-id="${product.id}">add cart <i class="fa-solid fa-cart-plus"></i></button>
          <button class="add-to-fav"><i class="fa-regular fa-heart"></i></button>
        </div>
        <span class="offer-tag"><i class="fa-solid fa-tags"></i></span>
      </div>
    `;
  });

  LoadingScreen.setProgress(80, 'Loading best sellers...');

  // Best Sellers
  products.forEach(product => {
    if (product.bestseller) {
      const oldPrice = product.old_price ? `<span class="old-price"><del>${product.old_price}$</del></span>` : '';
      const offer = product.old_price ? `<span class="offer-tag"><i class="fa-solid fa-tags"></i></span>` : '';
      const price = product.old_price 
        ? `<div class="price">${oldPrice}<span class="new-price">${product.price}$</span></div>`
        : `<div class="price"><span class="new-price">${product.price}$</span></div>`;

      best_sellers.innerHTML += `
        <div class="element">
          <img src="${product.image}" alt="">
          <div class="stars">
            <i class="fa-solid fa-star"></i>
            <i class="fa-solid fa-star"></i>
            <i class="fa-solid fa-star"></i>
            <i class="fa-solid fa-star"></i>
            <i class="fa-solid fa-star-half-stroke"></i>
          </div>
          <p>${product.name}<br>${product.category}</p>
          ${price}
          <div class="btn-item">
            <button class="add-to-cart" data-id="${product.id}">add cart <i class="fa-solid fa-cart-plus"></i></button>
            <button class="add-to-fav"><i class="fa-regular fa-heart"></i></button>
          </div>
          ${offer}
        </div>
      `;
    }
  });

  LoadingScreen.setProgress(100, 'Ready!');

  // Bind add-to-cart buttons
  document.querySelectorAll('.add-to-cart').forEach(btn => {
    btn.addEventListener('click', e => {
      const id = +e.currentTarget.dataset.id;
      const prod = window.allProducts.find(x => x.id === id);
      if (prod) Cart.add(prod);
    });
  });

  // Hide loading after a short delay
  setTimeout(() => LoadingScreen.hide(), 500);
}

// Initialize
Cart.init();
initHome();