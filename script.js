// API Base URL
const API_BASE_URL = 'https://fakestoreapi.com';

// Cart Management (using localStorage)
function getCart() {
    const cart = localStorage.getItem('cart');
    return cart ? JSON.parse(cart) : [];
}

function saveCart(cart) {
    localStorage.setItem('cart', JSON.stringify(cart));
}

function addToCart(product) {
    const cart = getCart();
    const existingItem = cart.find(item => item.id === product.id);
    
    if (existingItem) {
        existingItem.quantity += 1;
    } else {
        cart.push({
            ...product,
            quantity: 1
        });
    }
    
    saveCart(cart);
    updateCartCount();
    
    // Show notification
    showNotification('Product added to cart!');
}

function removeFromCart(productId) {
    const cart = getCart();
    const updatedCart = cart.filter(item => item.id !== productId);
    saveCart(updatedCart);
    updateCartCount();
    
    // Reload cart if on cart page
    if (window.location.pathname.includes('cart.html')) {
        displayCart();
    }
    
    showNotification('Product removed from cart');
}

function updateQuantity(productId, newQuantity) {
    const cart = getCart();
    const item = cart.find(item => item.id === productId);
    
    if (item) {
        if (newQuantity <= 0) {
            removeFromCart(productId);
        } else {
            item.quantity = newQuantity;
            saveCart(cart);
            updateCartCount();
            displayCart();
        }
    }
}

function getCartTotal() {
    const cart = getCart();
    return cart.reduce((total, item) => total + (item.price * item.quantity), 0);
}

function updateCartCount() {
    const cart = getCart();
    const count = cart.reduce((sum, item) => sum + item.quantity, 0);
    const cartCountElements = document.querySelectorAll('#cart-count');
    cartCountElements.forEach(el => {
        el.textContent = count;
    });
}

// Notification function
function showNotification(message) {
    // Create notification element
    const notification = document.createElement('div');
    notification.className = 'notification';
    notification.textContent = message;
    notification.style.cssText = `
        position: fixed;
        top: 80px;
        right: 20px;
        background-color: #27ae60;
        color: white;
        padding: 15px 25px;
        border-radius: 5px;
        box-shadow: 0 4px 6px rgba(0,0,0,0.1);
        z-index: 10000;
        animation: slideIn 0.3s ease;
    `;
    
    document.body.appendChild(notification);
    
    setTimeout(() => {
        notification.style.animation = 'slideOut 0.3s ease';
        setTimeout(() => notification.remove(), 300);
    }, 2000);
}

// Add animation styles for notification
const style = document.createElement('style');
style.textContent = `
    @keyframes slideIn {
        from {
            transform: translateX(400px);
            opacity: 0;
        }
        to {
            transform: translateX(0);
            opacity: 1;
        }
    }
    @keyframes slideOut {
        from {
            transform: translateX(0);
            opacity: 1;
        }
        to {
            transform: translateX(400px);
            opacity: 0;
        }
    }
`;
document.head.appendChild(style);

// Fetch all products
async function fetchAllProducts() {
    try {
        const response = await fetch(`${API_BASE_URL}/products`);
        const products = await response.json();
        return products;
    } catch (error) {
        console.error('Error fetching products:', error);
        return [];
    }
}

// Fetch single product
async function fetchProduct(id) {
    try {
        const response = await fetch(`${API_BASE_URL}/products/${id}`);
        const product = await response.json();
        return product;
    } catch (error) {
        console.error('Error fetching product:', error);
        return null;
    }
}

// Display products in grid
function displayProducts(products, containerId) {
    const container = document.getElementById(containerId);
    if (!container) return;
    
    container.innerHTML = '';
    
    if (products.length === 0) {
        const noResults = document.getElementById('no-results');
        if (noResults) noResults.style.display = 'block';
        return;
    }
    
    const noResults = document.getElementById('no-results');
    if (noResults) noResults.style.display = 'none';
    
    products.forEach(product => {
        const productCard = createProductCard(product);
        container.appendChild(productCard);
    });
}

// Create product card element
function createProductCard(product) {
    const card = document.createElement('div');
    card.className = 'product-card';
    card.innerHTML = `
        <img src="${product.image}" alt="${product.title}" class="product-image" onclick="goToProductDetail(${product.id})">
        <div class="product-info">
            <h3 class="product-title" onclick="goToProductDetail(${product.id})">${product.title}</h3>
            <div class="product-price">$${product.price.toFixed(2)}</div>
            <div class="product-rating">
                <span class="stars">${generateStars(product.rating.rate)}</span>
                <span class="rating-text">(${product.rating.count})</span>
            </div>
            <button class="btn-primary btn-add-cart" data-product-id="${product.id}" onclick="event.stopPropagation(); addToCartFromButton(this)">Add to Cart</button>
        </div>
    `;
    // Store product data
    card.dataset.product = JSON.stringify(product);
    return card;
}

// Helper function to add product to cart from button
function addToCartFromButton(button) {
    const card = button.closest('.product-card');
    const productData = JSON.parse(card.dataset.product);
    addToCart(productData);
}

// Generate star rating display
function generateStars(rating) {
    const fullStars = Math.floor(rating);
    const hasHalfStar = rating % 1 >= 0.5;
    let stars = '★'.repeat(fullStars);
    if (hasHalfStar) stars += '☆';
    stars += '☆'.repeat(5 - fullStars - (hasHalfStar ? 1 : 0));
    return stars;
}

// Load featured products (first 8 products)
async function loadFeaturedProducts() {
    const products = await fetchAllProducts();
    const featured = products.slice(0, 8);
    displayProducts(featured, 'featured-products');
}

// Load all products for products page
let allProducts = [];

async function loadAllProducts() {
    const loading = document.getElementById('loading');
    if (loading) loading.style.display = 'block';
    
    allProducts = await fetchAllProducts();
    
    if (loading) loading.style.display = 'none';
    
    displayProducts(allProducts, 'products-grid');
}

// Filter products based on search, category, price, and sort
function filterProducts() {
    const searchInput = document.getElementById('search-input');
    const categoryFilter = document.getElementById('category-filter');
    const priceFilter = document.getElementById('price-filter');
    const sortFilter = document.getElementById('sort-filter');
    
    const searchTerm = searchInput ? searchInput.value.toLowerCase() : '';
    const selectedCategory = categoryFilter ? categoryFilter.value : '';
    const selectedPrice = priceFilter ? priceFilter.value : '';
    const sortBy = sortFilter ? sortFilter.value : '';
    
    let filtered = allProducts.filter(product => {
        // Search filter
        const matchesSearch = product.title.toLowerCase().includes(searchTerm);
        
        // Category filter
        const matchesCategory = !selectedCategory || product.category === selectedCategory;
        
        // Price filter
        let matchesPrice = true;
        if (selectedPrice) {
            if (selectedPrice === '0-50') {
                matchesPrice = product.price >= 0 && product.price <= 50;
            } else if (selectedPrice === '50-100') {
                matchesPrice = product.price > 50 && product.price <= 100;
            } else if (selectedPrice === '100-200') {
                matchesPrice = product.price > 100 && product.price <= 200;
            } else if (selectedPrice === '200+') {
                matchesPrice = product.price > 200;
            }
        }
        
        return matchesSearch && matchesCategory && matchesPrice;
    });
    
    // Sort products
    if (sortBy) {
        if (sortBy === 'price-low') {
            filtered.sort((a, b) => a.price - b.price);
        } else if (sortBy === 'price-high') {
            filtered.sort((a, b) => b.price - a.price);
        } else if (sortBy === 'rating') {
            filtered.sort((a, b) => b.rating.rate - a.rating.rate);
        }
    }
    
    displayProducts(filtered, 'products-grid');
}

// Navigate to product detail page
function goToProductDetail(productId) {
    window.location.href = `product-detail.html?id=${productId}`;
}

// Load product detail page
async function loadProductDetail() {
    const urlParams = new URLSearchParams(window.location.search);
    const productId = urlParams.get('id');
    
    if (!productId) {
        window.location.href = 'products.html';
        return;
    }
    
    const product = await fetchProduct(productId);
    
    if (!product) {
        window.location.href = 'products.html';
        return;
    }
    
    const container = document.getElementById('product-detail');
    if (!container) return;
    
    container.innerHTML = `
        <img src="${product.image}" alt="${product.title}" class="product-detail-image">
        <div class="product-detail-info">
            <span class="category-badge">${product.category}</span>
            <h1>${product.title}</h1>
            <div class="product-detail-price">$${product.price.toFixed(2)}</div>
            <div class="product-rating">
                <span class="stars">${generateStars(product.rating.rate)}</span>
                <span class="rating-text">${product.rating.rate} (${product.rating.count} reviews)</span>
            </div>
            <p class="product-description">${product.description}</p>
            <button class="btn-primary btn-add-cart" style="width: 100%; padding: 15px; font-size: 1.2rem;" data-product='${JSON.stringify(product)}' onclick="addToCartFromDetail(this)">Add to Cart</button>
        </div>
    `;
}

// Display cart items
function displayCart() {
    const cart = getCart();
    const cartContent = document.getElementById('cart-content');
    const emptyCart = document.getElementById('empty-cart');
    
    if (!cartContent) return;
    
    if (cart.length === 0) {
        cartContent.style.display = 'none';
        if (emptyCart) emptyCart.style.display = 'block';
        return;
    }
    
    cartContent.style.display = 'block';
    if (emptyCart) emptyCart.style.display = 'none';
    
    cartContent.innerHTML = '';
    
    cart.forEach(item => {
        const cartItem = document.createElement('div');
        cartItem.className = 'cart-item';
        cartItem.innerHTML = `
            <img src="${item.image}" alt="${item.title}" class="cart-item-image">
            <div class="cart-item-info">
                <h3>${item.title}</h3>
                <div class="cart-item-price">$${item.price.toFixed(2)}</div>
            </div>
            <div class="cart-item-quantity">
                <div class="quantity-controls">
                    <button class="quantity-btn" onclick="updateQuantity(${item.id}, ${item.quantity - 1})">-</button>
                    <span class="quantity-value">${item.quantity}</span>
                    <button class="quantity-btn" onclick="updateQuantity(${item.id}, ${item.quantity + 1})">+</button>
                </div>
            </div>
            <div>
                <button class="remove-btn" onclick="removeFromCart(${item.id})">Remove</button>
            </div>
        `;
        cartContent.appendChild(cartItem);
    });
    
    // Add total
    const total = document.createElement('div');
    total.className = 'cart-total';
    total.innerHTML = `
        <span class="cart-total-label">Total:</span>
        <span class="cart-total-price">$${getCartTotal().toFixed(2)}</span>
    `;
    cartContent.appendChild(total);
}

// Helper function for product detail page
function addToCartFromDetail(button) {
    const productData = JSON.parse(button.dataset.product);
    addToCart(productData);
}

// Make functions globally available
window.addToCart = addToCart;
window.addToCartFromButton = addToCartFromButton;
window.addToCartFromDetail = addToCartFromDetail;
window.goToProductDetail = goToProductDetail;
window.updateQuantity = updateQuantity;
window.removeFromCart = removeFromCart;
window.filterProducts = filterProducts;

