// TWISTORY storefront. Products load from data/products.json. Cart lives in this browser.
const CART_KEY = 'twistory_cart';
const money = n => '$' + Number(n).toFixed(2);

async function loadData() {
  const res = await fetch('data/products.json', { cache: 'no-store' });
  return res.json();
}
function getCart() { try { return JSON.parse(localStorage.getItem(CART_KEY)) || []; } catch { return []; } }
function saveCart(c) { localStorage.setItem(CART_KEY, JSON.stringify(c)); updateCartCount(); }
function addToCart(id, color, qty) {
  const cart = getCart();
  const line = cart.find(l => l.id === id && l.color === color);
  if (line) line.qty += qty; else cart.push({ id, color, qty });
  saveCart(cart);
}
function updateCartCount() {
  const el = document.getElementById('cart-count');
  if (el) el.textContent = getCart().reduce((n, l) => n + l.qty, 0);
}
function thumbHTML(p) {
  return `<img src="${p.image}" alt="${p.name}" onerror="this.remove();this.parentNode.textContent='${p.name} photo coming soon'">`;
}
function productCard(p, cats) {
  const cat = cats.find(c => c.id === p.category);
  const out = p.in_stock <= 0;
  return `<a class="card" href="product.html?id=${p.id}">
    <div class="thumb">${thumbHTML(p)}</div>
    <h3>${p.name}</h3>
    <div class="price">${money(p.price)}</div>
    <div class="tag">${cat ? cat.name : ''}${out ? ' · Sold out' : ''}</div>
  </a>`;
}

async function initHome() {
  const { categories, products } = await loadData();
  document.getElementById('featured').innerHTML =
    products.filter(p => p.featured).map(p => productCard(p, categories)).join('');
  document.getElementById('categories').innerHTML =
    categories.map(c => `<a href="shop.html?category=${c.id}">${c.name}</a>`).join('');
  document.getElementById('bestsellers').innerHTML =
    products.filter(p => p.bestseller).slice(0, 4).map(p => productCard(p, categories)).join('');
}

async function initShop() {
  const { categories, products } = await loadData();
  const params = new URLSearchParams(location.search);
  const search = document.getElementById('search');
  const catSel = document.getElementById('category');
  const sortSel = document.getElementById('sort');
  catSel.innerHTML = '<option value="">All categories</option>' +
    categories.map(c => `<option value="${c.id}">${c.name}</option>`).join('');
  catSel.value = params.get('category') || '';
  function render() {
    const q = search.value.trim().toLowerCase();
    let list = products.filter(p =>
      (!catSel.value || p.category === catSel.value) &&
      (!q || (p.name + ' ' + p.description).toLowerCase().includes(q)));
    const sort = sortSel.value;
    if (sort === 'price-asc') list.sort((a, b) => a.price - b.price);
    if (sort === 'price-desc') list.sort((a, b) => b.price - a.price);
    if (sort === 'name') list.sort((a, b) => a.name.localeCompare(b.name));
    document.getElementById('results').innerHTML = list.length
      ? list.map(p => productCard(p, categories)).join('')
      : '<p>No products match. Try another search.</p>';
  }
  [search, catSel, sortSel].forEach(el => el.addEventListener('input', render));
  render();
}

async function initProduct() {
  const { categories, products } = await loadData();
  const id = new URLSearchParams(location.search).get('id');
  const p = products.find(x => x.id === id);
  const box = document.getElementById('product');
  if (!p) { box.innerHTML = '<p>Product not found. <a href="shop.html">Back to shop</a></p>'; return; }
  const out = p.in_stock <= 0;
  document.title = p.name + ' | TWISTORY';
  box.innerHTML = `
    <div class="big">${thumbHTML(p)}</div>
    <div>
      <h1>${p.name}</h1>
      <div class="price" style="font-size:22px">${money(p.price)}</div>
      <p>${p.description}</p>
      <div class="stock ${out ? 'out' : ''}">${out ? 'Sold out' : p.in_stock + ' in stock'}</div>
      <div class="qty">
        <label>Color
          <select id="color">${p.colors.map(c => `<option>${c}</option>`).join('')}</select>
        </label>
        <label>Quantity <input id="qty" type="number" min="1" max="${Math.max(p.in_stock, 1)}" value="1"></label>
      </div>
      <button class="btn" id="add" ${out ? 'disabled' : ''}>Add to cart</button>
      <h3>Specifications</h3>
      <ul class="specs">${(p.specs || []).map(s => `<li>${s}</li>`).join('')}</ul>
    </div>`;
  document.getElementById('add').onclick = () => {
    const qty = Math.max(1, parseInt(document.getElementById('qty').value, 10) || 1);
    addToCart(p.id, document.getElementById('color').value, qty);
    document.getElementById('add').textContent = 'Added ✓';
  };
  const related = products.filter(x => x.category === p.category && x.id !== p.id).slice(0, 4);
  document.getElementById('related').innerHTML = related.map(r => productCard(r, categories)).join('');
}

async function initCart() {
  const { products } = await loadData();
  const body = document.getElementById('cart-body');
  const cart = getCart();
  if (!cart.length) { body.innerHTML = '<p>Your cart is empty. <a href="shop.html">Browse the shop</a>.</p>'; return; }
  function render() {
    let subtotal = 0; const rows = [];
    cart.forEach((line, i) => {
      const p = products.find(x => x.id === line.id);
      if (!p) return;
      const lineTotal = p.price * line.qty; subtotal += lineTotal;
      rows.push(`<tr>
        <td>${p.name}<div class="tag">${line.color}</div></td>
        <td>${money(p.price)}</td>
        <td><input type="number" min="1" value="${line.qty}" data-i="${i}" style="width:64px;padding:6px"></td>
        <td>${money(lineTotal)}</td>
        <td><button class="btn ghost" data-remove="${i}">Remove</button></td></tr>`);
    });
    const pay = document.getElementById('checkout');
    const single = cart.length === 1 ? products.find(x => x.id === cart[0].id) : null;
    body.innerHTML = `<table class="cart"><thead><tr><th>Item</th><th>Price</th><th>Qty</th><th>Total</th><th></th></tr></thead><tbody>${rows.join('')}</tbody></table>
      <div class="summary">
        <div><span>Subtotal</span><span>${money(subtotal)}</span></div>
        <div><span>Shipping</span><span>Calculated at checkout</span></div>
        <div class="total"><span>Total</span><span>${money(subtotal)}</span></div>
      </div>`;
    body.querySelectorAll('input[data-i]').forEach(inp => inp.onchange = () => {
      cart[inp.dataset.i].qty = Math.max(1, parseInt(inp.value, 10) || 1); saveCart(cart); render();
    });
    body.querySelectorAll('button[data-remove]').forEach(b => b.onclick = () => {
      cart.splice(b.dataset.remove, 1); saveCart(cart); render();
    });
    const note = document.getElementById('checkout-note');
    if (single && single.stripe_link) {
      pay.disabled = false; pay.onclick = () => { location.href = single.stripe_link; };
      note.textContent = '';
    } else {
      pay.disabled = true;
      note.textContent = cart.length > 1
        ? 'Checkout for multiple items needs the store backend (Stripe Checkout on a server). Check out one product at a time for now.'
        : 'Checkout for this product is not set up yet. Add its Stripe Payment Link in data/products.json.';
    }
  }
  render();
}

document.addEventListener('DOMContentLoaded', () => {
  updateCartCount();
  const page = document.body.dataset.page;
  const inits = { home: initHome, shop: initShop, product: initProduct, cart: initCart };
  if (inits[page]) inits[page]().catch(err => console.error(err));
  const nl = document.getElementById('newsletter');
  if (nl) nl.onsubmit = e => { e.preventDefault(); document.getElementById('newsletter-msg').textContent = 'Thanks! Newsletter sign-up needs an email service connected (see setup notes).'; };
});
