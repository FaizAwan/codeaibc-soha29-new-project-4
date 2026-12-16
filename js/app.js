/* app.js – front‑end logic for Velvet & Volt e‑commerce demo */

const products = [
  {
    id: 1,
    category: "Audio",
    title: "Wireless Earbuds",
    desc: "Crystal‑clear sound with noise cancellation.",
    price: 79.99,
    icon: "headphones",
  },
  {
    id: 2,
    category: "Bags & Cases",
    title: "Leather Laptop Sleeve",
    desc: "Sleek protection for 15” laptops.",
    price: 34.99,
    icon: "briefcase",
  },
  {
    id: 3,
    category: "Desk Aesthetic",
    title: "Minimalist Desk Lamp",
    desc: "Elegant LED lighting for focus.",
    price: 49.99,
    icon: "lamp",
  },
  {
    id: 4,
    category: "Audio",
    title: "Studio Monitor Speakers",
    desc: "Accurate sound for audio production.",
    price: 129.99,
    icon: "speaker",
  },
  {
    id: 5,
    category: "Bags & Cases",
    title: "Travel Backpack",
    desc: "Durable, water‑resistant, 20L capacity.",
    price: 59.99,
    icon: "box",
  },
  {
    id: 6,
    category: "Desk Aesthetic",
    title: "Desk Organizer Set",
    desc: "Keep your workspace tidy.",
    price: 24.99,
    icon: "folder",
  },
];

const cartKey = "vv_cart";
const cart = loadCart();

function loadCart() {
  const stored = localStorage.getItem(cartKey);
  return stored ? JSON.parse(stored) : [];
}

function saveCart() {
  localStorage.setItem(cartKey, JSON.stringify(cart));
}

function renderProducts(filter = "All") {
  const grid = document.getElementById("productGrid");
  grid.innerHTML = "";
  const filtered = filter === "All"
    ? products
    : products.filter(p => p.category === filter);
  filtered.forEach(p => {
    const card = document.createElement("div");
    card.className = "card";
    card.innerHTML = `
      <div class="icon-wrapper"><i data-lucide="${p.icon}"></i></div>
      <div class="category">${p.category}</div>
      <div class="title">${p.title}</div>
      <div class="desc">${p.desc}</div>
      <div class="price">$${p.price.toFixed(2)}</div>
      <button class="add-btn" data-id="${p.id}">Add to cart</button>
    `;
    grid.appendChild(card);
  });
  lucide.createIcons();
}

function updateCartUI() {
  document.getElementById("cartCount").textContent = cart.reduce((c, i) => c + i.qty, 0);
  const itemsList = document.getElementById("cartItems");
  itemsList.innerHTML = "";
  let subtotal = 0;
  cart.forEach(item => {
    const prod = products.find(p => p.id === item.id);
    subtotal += prod.price * item.qty;
    const li = document.createElement("li");
    li.innerHTML = `
      <div class="item-info">
        <div class="item-title">${prod.title}</div>
        <div class="item-price">$${(prod.price * item.qty).toFixed(2)}</div>
      </div>
      <div class="qty-controls">
        <button data-id="${item.id}" class="decrement">-</button>
        <span>${item.qty}</span>
        <button data-id="${item.id}" class="increment">+</button>
      </div>
    `;
    itemsList.appendChild(li);
  });
  document.getElementById("subtotalAmount").textContent = "$" + subtotal.toFixed(2);
}

function addToCart(id) {
  const existing = cart.find(i => i.id === id);
  if (existing) existing.qty += 1;
  else cart.push({ id, qty: 1 });
  saveCart();
  updateCartUI();
}

function changeQty(id, delta) {
  const item = cart.find(i => i.id === id);
  if (!item) return;
  item.qty += delta;
  if (item.qty <= 0) {
    const idx = cart.indexOf(item);
    cart.splice(idx, 1);
  }
  saveCart();
  updateCartUI();
}

document.addEventListener("DOMContentLoaded", () => {
  renderProducts();
  updateCartUI();

  // Category pills
  document.querySelectorAll(".pill").forEach(btn => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".pill").forEach(b => b.classList.remove("active"));
      btn.classList.add("active");
      renderProducts(btn.dataset.category);
    });
  });

  // Search
  const search = document.getElementById("searchInput");
  search.addEventListener("input", e => {
    const val = e.target.value.toLowerCase();
    document.querySelectorAll(".card").forEach(card => {
      const text = card.textContent.toLowerCase();
      card.style.display = text.includes(val) ? "" : "none";
    });
  });

  // Cart drawer
  const cartBtn = document.getElementById("cartBtn");
  const cartDrawer = document.getElementById("cartDrawer");
  const closeCart = document.getElementById("closeCart");
  cartBtn.addEventListener("click", () => cartDrawer.setAttribute("aria-hidden", "false"));
  closeCart.addEventListener("click", () => cartDrawer.setAttribute("aria-hidden", "true"));

  // Add to cart
  document.getElementById("productGrid").addEventListener("click", e => {
    if (e.target.classList.contains("add-btn")) {
      addToCart(parseInt(e.target.dataset.id, 10));
    }
  });

  // Quantity controls
  document.getElementById("cartItems").addEventListener("click", e => {
    if (e.target.classList.contains("increment")) {
      changeQty(parseInt(e.target.dataset.id, 10), 1);
    }
    if (e.target.classList.contains("decrement")) {
      changeQty(parseInt(e.target.dataset.id, 10), -1);
    }
  });

  // Checkout
  const checkoutBtn = document.getElementById("checkoutBtn");
  const modal = document.getElementById("checkoutModal");
  const closeModal = document.getElementById("closeModal");
  checkoutBtn.addEventListener("click", () => {
    cart.length = 0;
    saveCart();
    updateCartUI();
    cartDrawer.setAttribute("aria-hidden", "true");
    modal.setAttribute("aria-hidden", "false");
  });
  closeModal.addEventListener("click", () => modal.setAttribute("aria-hidden", "true"));
});