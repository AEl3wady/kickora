import { supabase } from '../data/supabase.js';

/* ==================== CART SYSTEM ==================== */
const Cart = {
  items: [],

  init() {
    this.items = JSON.parse(localStorage.getItem('kickora_cart')) || [];
    this.bindEvents();
    this.updateUI();
  },

  // Helper: normalize null/undefined/empty string to null for comparison
  _norm(val) {
    return val || null;
  },

  // Helper: find item by id + size + color (handles null/undefined/'' consistently)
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

    const cartIcon = document.querySelector('.cart-icon-wrap');
    cartIcon?.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      this.open();
    });
  },

  updateUI() {
    // Header badge
    const badge = document.querySelector('.cart-badge');
    if (badge) badge.textContent = this.count();

    // Sidebar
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
          // Pass null (without quotes) when size/color is falsy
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

/* ==================== SHOP ==================== */
async function initShop() {
  const allproducts = document.getElementById("allproducts");
  if (allproducts) allproducts.innerHTML = `<div class="loading" style="text-align:center;padding:50px;">جاري تحميل المنتجات...</div>`;

  const { data: products, error } = await supabase.from('products').select('*');

  if (error) {
    console.error(error);
    if (allproducts) allproducts.innerHTML = `<div style="text-align:center;padding:50px;color:red;">حدث خطأ في تحميل المنتجات</div>`;
    return;
  }
  if (!products || products.length === 0) {
    if (allproducts) allproducts.innerHTML = `<div style="text-align:center;padding:50px;">لا توجد منتجات</div>`;
    return;
  }

  const productsPerPage = 8;
  let currentPage = 1;
  let filtered = [...products];

  function render(list) {
    if (!allproducts) return;
    allproducts.innerHTML = "";
    const start = (currentPage - 1) * productsPerPage;
    const current = list.slice(start, start + productsPerPage);

    current.forEach(p => {
      const oldPrice = p.old_price ? `<span class="old-price"><del>${p.old_price}$</del></span>` : '';
      const offer = p.old_price ? `<span class="offer-tag"><i class="fa-solid fa-tags"></i></span>` : '';

      allproducts.innerHTML += `
        <div class="element">
          <img src="${p.image}" alt="">
          <div class="stars">
            <i class="fa-solid fa-star"></i><i class="fa-solid fa-star"></i>
            <i class="fa-solid fa-star"></i><i class="fa-solid fa-star"></i>
            <i class="fa-solid fa-star-half-stroke"></i>
          </div>
          <p>${p.name}<br>${p.category}</p>
          <div class="price">${oldPrice}<span class="new-price">${p.price}$</span></div>
          <div class="btn-item">
            <button class="add-to-cart" data-id="${p.id}">add cart <i class="fa-solid fa-cart-plus"></i></button>
            <button class="add-to-fav"><i class="fa-regular fa-heart"></i></button>
          </div>
          ${offer}
        </div>`;
    });

    document.querySelectorAll('.add-to-cart').forEach(btn => {
      btn.addEventListener('click', e => {
        const id = +e.currentTarget.dataset.id;
        const prod = products.find(x => x.id === id);
        if (prod) Cart.add(prod);
      });
    });

    createPagination(list.length);
  }

  function createPagination(totalItems) {
    const pagination = document.getElementById("pagination");
    if (!pagination) return;
    const totalPages = Math.ceil(totalItems / productsPerPage);
    pagination.innerHTML = "";

    if (currentPage > 1) pagination.innerHTML += `<button class="previous" onclick="changePage(${currentPage - 1})"><i class="fa-solid fa-angles-left"></i></button>`;
    for (let i = 1; i <= totalPages; i++) {
      pagination.innerHTML += `<button onclick="changePage(${i})" class="btn-pagination ${i === currentPage ? 'active' : ''}">${i}</button>`;
    }
    if (currentPage < totalPages) pagination.innerHTML += `<button class="next" onclick="changePage(${currentPage + 1})"><i class="fa-solid fa-angles-right"></i></button>`;
  }

  window.changePage = function(page) {
    currentPage = page;
    render(filtered);
    allproducts?.scrollIntoView({ behavior: "smooth" });
  };

  window.searchProducts = function() {
    const q = document.getElementById('searchInput').value.toLowerCase().trim();
    filtered = q ? products.filter(p => p.name.toLowerCase().includes(q) || p.category.toLowerCase().includes(q)) : [...products];
    currentPage = 1;
    render(filtered);
  };

  render(filtered);
}

// Initialize
Cart.init();
initShop();