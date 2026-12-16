const products = [
  {
    id: 1,
    title: "Silk Scarf",
    category: "Bags & Cases",
    desc: "Soft silk scarf in muted tones.",
    price: 24.99,
    icon: "palette"
  },
  {
    id: 2,
    title: "Studio Monitor",
    category: "Audio",
    desc: "High fidelity speakers for home studio.",
    price: 149.99,
    icon: "speaker"
  },
  {
    id: 3,
    title: "Desk Organizer",
    category: "Desk Aesthetic",
    desc: "Minimalist wooden organizer.",
    price: 39.99,
    icon: "box"
  },
  {
    id: 4,
    title: "Wireless Earbuds",
    category: "Audio",
    desc: "Compact earbuds with noise cancellation.",
    price: 89.99,
    icon: "headphones"
  }
];

let cart = JSON.parse(localStorage.getItem("cart")) || [];

function saveCart() {
  localStorage.setItem("cart", JSON.stringify(cart));
}

function renderProducts(filter = "All") {
  const grid = document.getElementById("productGrid");
  grid.innerHTML = "";
  const filtered = filter === "All" ? products : products.filter(p => p.category === filter);
  filtered.forEach(p => {
    const card = document.createElement("div");
    card.className = "card";
    card.innerHTML = `
      <div class="icon-wrapper"><i data-lucide="${p.icon}"></i></div>
      <div class="category">${p.category}</div>
      <div class="title">${p.title}</div>
      <div class="desc">${p.desc}</div>
      <div class="price">$${p.price.toFixed(2)}</div>
      <button class="add-btn" data-id="${p.id}">Add to Cart</button>
    `;
    grid.appendChild(card);
  });
  lucide.createIcons();
}

function updateCartCount() {
  const countEl = document.getElementById("cartCount");
  const totalQty = cart.reduce((sum, item) => sum + item.qty, 0);
  countEl.textContent = totalQty;
}

function openCart() {
  document.getElementById("cartDrawer").setAttribute("aria-hidden", "false");
}

function closeCart() {
  document.getElementById("cartDrawer").setAttribute("aria-hidden", "true");
}

function renderCart() {
  const list = document.getElementById("cartItems");
  list.innerHTML = "";
  if (cart.length === 0) {
    list.innerHTML = "<li>Your cart is empty.</li>";
    document.getElementById("subtotalAmount").textContent = "$0.00";
    return;
  }
  let subtotal = 0;
  cart.forEach(item => {
    const prod = products.find(p => p.id === item.id);
    const li = document.createElement("li");
    li.innerHTML = `
      <div class="item-info">
        <div class="item-title">${prod.title}</div>
        <div class="item-price">$${(prod.price * item.qty).toFixed(2)}</div>
      </div>
      <div class="qty-controls">
        <button data-id="${item.id}" data-action="decr">-</button>
        <span>${item.qty}</span>
        <button data-id="${item.id}" data-action="inc">+</button>
      </div>
    `;
    list.appendChild(li);
    subtotal += prod.price * item.qty;
  });
  document.getElementById("subtotalAmount").textContent = "$" + subtotal.toFixed(2);
}

function addToCart(id) {
  const existing = cart.find(c => c.id === id);
  if (existing) existing.qty += 1;
  else cart.push({ id, qty: 1 });
  saveCart();
  updateCartCount();
  renderCart();
}

function changeQty(id, delta) {
  const item = cart.find(c => c.id === id);
  if (!item) return;
  item.qty += delta;
  if (item.qty <= 0) cart = cart.filter(c => c.id !== id);
  saveCart();
  updateCartCount();
  renderCart();
}

function init() {
  renderProducts();
  updateCartCount();
  renderCart();

  document.getElementById("cartBtn").addEventListener("click", openCart);
  document.getElementById("closeCart").addEventListener("click", closeCart);
  document.getElementById("checkoutBtn").addEventListener("click", () => {
    document.getElementById("checkoutModal").setAttribute("aria-hidden", "false");
    closeCart();
  });
  document.getElementById("closeModal").addEventListener("click", () => {
    document.getElementById("checkoutModal").setAttribute("aria-hidden", "true");
  });

  document.getElementById("productGrid").addEventListener("click", e => {
    if (e.target.classList.contains("add-btn")) {
      addToCart(parseInt(e.target.dataset.id));
    }
  });

  document.getElementById("cartItems").addEventListener("click", e => {
    if (e.target.tagName === "BUTTON") {
      const id = parseInt(e.target.dataset.id);
      const action = e.target.dataset.action;
      if (action === "inc") changeQty(id, 1);
      if (action === "decr") changeQty(id, -1);
    }
  });

  document.querySelectorAll(".pill").forEach(btn => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".pill").forEach(b => b.classList.remove("active"));
      btn.classList.add("active");
      renderProducts(btn.dataset.category);
    });
  });

  document.getElementById("searchInput").addEventListener("input", e => {
    const term = e.target.value.toLowerCase();
    const visible = products.filter(p => p.title.toLowerCase().includes(term));
    const grid = document.getElementById("productGrid");
    grid.innerHTML = "";
    visible.forEach(p => {
      const card = document.createElement("div");
      card.className = "card";
      card.innerHTML = `
        <div class="icon-wrapper"><i data-lucide="${p.icon}"></i></div>
        <div class="category">${p.category}</div>
        <div class="title">${p.title}</div>
        <div class="desc">${p.desc}</div>
        <div class="price">$${p.price.toFixed(2)}</div>
        <button class="add-btn" data-id="${p.id}">Add to Cart</button>
      `;
      grid.appendChild(card);
    });
    lucide.createIcons();
  });

  lucide.createIcons();
}

window.addEventListener("DOMContentLoaded", init);