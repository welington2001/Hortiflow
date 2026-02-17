// getStoreFromFirebase is global via firebase-init.js

// Multi-tenant Logic
const DEFAULT_STORE = {
    id: 'loja-modelo',
    name: 'Sacolão Delivery',
    appPhone: '5534999999999',
    colors: { primary: '#FF8C00', secondary: '#2E8B57' },
    coords: { lat: -18.8970, lon: -48.2910 },
    products: [
        { id: 1, name: 'Laranja Pera Rio (Kg)', price: 4.99, category: 'Frutas', image: 'https://placehold.co/400x300/orange/white?text=Laranja' },
        { id: 2, name: 'Banana Prata (Kg)', price: 6.50, category: 'Frutas', image: 'https://placehold.co/400x300/F4D03F/white?text=Banana' },
        { id: 3, name: 'Maçã Fuji (Kg)', price: 8.90, category: 'Frutas', image: 'https://placehold.co/400x300/C0392B/white?text=Maca' },
        { id: 4, name: 'Mamão Formosa (Kg)', price: 5.99, category: 'Frutas', image: 'https://placehold.co/400x300/E67E22/white?text=Mamao' },
        { id: 5, name: 'Alface Crespa (Un)', price: 3.50, category: 'Verduras', image: 'https://placehold.co/400x300/2ecc71/white?text=Alface' },
        { id: 6, name: 'Tomate Italiano (Kg)', price: 7.90, category: 'Verduras', image: 'https://placehold.co/400x300/e74c3c/white?text=Tomate' },
        { id: 7, name: 'Cenoura (Kg)', price: 4.50, category: 'Legumes', image: 'https://placehold.co/400x300/d35400/white?text=Cenoura' },
        { id: 8, name: 'Batata Inglesa (Kg)', price: 5.90, category: 'Legumes', image: 'https://placehold.co/400x300/f1c40f/white?text=Batata' },
    ]
};

let currentStore = DEFAULT_STORE;
let cart = [];
let deliveryFee = 0;
let currentDeliveryAddress = "";
let selectedLat = null;
let selectedLon = null;

// Init
document.addEventListener('DOMContentLoaded', async () => {
    await loadStoreConfig();
    applyStoreTheme();
    renderCatalog();
    setupCartModal();
});

async function loadStoreConfig() {
    const params = new URLSearchParams(window.location.search);
    let storeId = params.get('store');

    // Subdomain Logic (simple check for "loja." or similar)
    const host = window.location.hostname;
    // Example: loja1.meusite.com -> subdomain = loja1
    // Does not work on localhost unless configured in /etc/hosts
    const subdomain = host.split('.')[0];

    if (subdomain && subdomain !== 'www' && subdomain !== 'localhost' && !storeId) {
        storeId = subdomain;
    }

    if (storeId) {
        const store = await getStoreFromFirebase(storeId);
        if (store) {
            currentStore = store;
        } else {
            console.warn('Store not found in Cloud, using default.');
        }
    }
}

function applyStoreTheme() {
    // Update Title & Text
    document.title = `${currentStore.name} - Delivery`;
    document.querySelector('.logo span').innerText = currentStore.name;

    // Update Logo if exists
    if (currentStore.logo) {
        const logoContainer = document.querySelector('.logo');
        logoContainer.innerHTML = `<img src="${currentStore.logo}" alt="${currentStore.name}" style="height:40px; margin-right:10px;"> <span>${currentStore.name}</span>`;
    }

    // Update Hero if exists
    if (currentStore.hero) {
        document.querySelector('.hero').style.backgroundImage = `linear-gradient(rgba(0,0,0,0.5), rgba(0,0,0,0.5)), url('${currentStore.hero}')`;
    }

    // Update Colors via CSS Variables
    const root = document.documentElement;
    root.style.setProperty('--primary', currentStore.colors.primary);
    root.style.setProperty('--secondary', currentStore.colors.secondary);

    // Update Footer
    const footerP = document.querySelector('footer p');
    if (footerP) {
        footerP.innerHTML = `&copy; ${new Date().getFullYear()} ${currentStore.name}. Uberlândia - MG.`;
    }
}

function renderCatalog() {
    const container = document.getElementById('catalog-container');

    console.log("Rendering catalog for store:", currentStore.name);
    console.log("Products:", currentStore.products);

    if (!currentStore.products || currentStore.products.length === 0) {
        container.innerHTML = '<p style="text-align:center; padding: 20px;">Nenhum produto cadastrado nesta loja ainda.</p>';
        return;
    }

    const categories = [...new Set(currentStore.products.map(p => p.category))];

    if (categories.length === 0) {
        container.innerHTML = '<p style="text-align:center">Nenhuma categoria encontrada.</p>';
        return;
    }

    container.innerHTML = categories.map(category => `
        <div class="category-section">
            <h3 class="category-title">${category}</h3>
            <div class="product-grid">
                ${currentStore.products.filter(p => p.category === category).map(product => `
                    <div class="product-card">
                        <img src="${product.image || 'https://placehold.co/400?text=' + product.name}" alt="${product.name}" class="product-img">
                        <div class="product-info">
                            <h4>${product.name}</h4>
                            <p class="price">R$ ${product.price.toFixed(2).replace('.', ',')}</p>
                            <div class="card-actions">
                                <button class="qty-btn" onclick="updateCardQty(${product.id}, -1)">-</button>
                                <span id="qty-${product.id}">0</span>
                                <button class="qty-btn" onclick="updateCardQty(${product.id}, 1)">+</button>
                            </div>
                        </div>
                    </div>
                `).join('')}
            </div>
        </div>
    `).join('');
}
window.updateCardQty = updateCardQty; // Global access

function updateCardQty(id, change) {
    const product = currentStore.products.find(p => p.id === id);
    const existingItem = cart.find(item => item.id === id);
    let newQty = existingItem ? existingItem.qty + change : change;

    if (newQty < 0) newQty = 0;

    if (newQty === 0) {
        cart = cart.filter(item => item.id !== id);
    } else {
        if (existingItem) {
            existingItem.qty = newQty;
        } else {
            cart.push({ ...product, qty: newQty });
        }
    }

    // Update specific ID if exists in DOM (might be multiple categories?)
    const qtySpan = document.getElementById(`qty-${id}`);
    if (qtySpan) qtySpan.innerText = newQty;

    updateCartIcon();
    updateCartUI(); // Update modal if open
}

function updateCartIcon() {
    const count = cart.reduce((acc, item) => acc + item.qty, 0);
    document.getElementById('cart-count').innerText = count;
}

function setupCartModal() {
    const modal = document.getElementById('cart-modal');
    const btn = document.getElementById('cart-btn');
    const close = document.querySelector('.close-modal');

    btn.onclick = () => {
        updateCartUI();
        modal.style.display = 'flex';
    }

    close.onclick = () => {
        modal.style.display = 'none';
    }

    window.onclick = (e) => {
        if (e.target == modal) {
            modal.style.display = 'none';
        }
    }
}

function updateCartUI() {
    const container = document.getElementById('cart-items');

    if (cart.length === 0) {
        container.innerHTML = '<p>Seu carrinho está vazio.</p>';
    } else {
        container.innerHTML = cart.map(item => `
            <div class="cart-item">
                <div style="flex:1;">
                    <h4>${item.name}</h4>
                    <small>R$ ${item.price.toFixed(2).replace('.', ',')} x ${item.qty}</small>
                </div>
                <div style="display:flex; align-items:center; gap:10px;">
                    <span style="font-weight:bold;">R$ ${(item.price * item.qty).toFixed(2).replace('.', ',')}</span>
                    <button onclick="updateCardQty(${item.id}, -${item.qty})" style="background:none; border:none; color:red; cursor:pointer;" title="Remover Item">
                        <i class="fas fa-trash"></i>
                    </button>
                </div>
            </div>
        `).join('');
    }

    const subtotal = cart.reduce((acc, item) => acc + (item.price * item.qty), 0);
    const total = subtotal + deliveryFee;

    document.getElementById('cart-subtotal').innerText = `R$ ${subtotal.toFixed(2).replace('.', ',')}`;
    document.getElementById('cart-delivery').innerText = `R$ ${deliveryFee.toFixed(2).replace('.', ',')}`;
    document.getElementById('cart-total').innerText = `R$ ${total.toFixed(2).replace('.', ',')}`;

    // Check if Continue Button exists, if not add it
    let continueBtn = document.getElementById('continue-shopping-btn');
    if (!continueBtn) {
        const summary = document.querySelector('.cart-summary');
        continueBtn = document.createElement('button');
        continueBtn.id = 'continue-shopping-btn';
        continueBtn.className = 'continue-btn';
        continueBtn.innerText = 'Continuar Comprando';
        continueBtn.onclick = () => document.getElementById('cart-modal').style.display = 'none';

        // Insert after checkout button
        const checkoutBtn = document.querySelector('.checkout-btn');
        checkoutBtn.parentNode.insertBefore(continueBtn, checkoutBtn.nextSibling);
    }
}

// Autocomplete Logic
let timeoutId;

window.searchAddress = searchAddress; // Global

async function searchAddress(query) {
    if (query.length < 3) {
        document.getElementById('address-results').innerHTML = '';
        return;
    }

    clearTimeout(timeoutId);
    timeoutId = setTimeout(async () => {
        const url = `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(query + ', Uberlândia')}&limit=5&addressdetails=1`;

        try {
            const res = await fetch(url);
            const data = await res.json();
            showSuggestions(data);
        } catch (err) {
            console.error(err);
        }
    }, 500); // Debounce
}

function showSuggestions(data) {
    const resultsDiv = document.getElementById('address-results');
    resultsDiv.innerHTML = '';

    data.forEach(place => {
        const div = document.createElement('div');
        div.className = 'suggestion-item';
        // Display street + suburb
        const street = place.address.road || place.display_name.split(',')[0];
        const suburb = place.address.suburb || place.address.neighbourhood || '';
        div.innerText = `${street} - ${suburb}`;

        div.onclick = () => selectAddress(place, street, suburb);
        resultsDiv.appendChild(div);
    });
}

function selectAddress(place, street, suburb) {
    document.getElementById('address-search').value = `${street} - ${suburb}`;
    document.getElementById('address-results').innerHTML = ''; // Clear suggestions
    document.getElementById('address-details').style.display = 'flex'; // Show details inputs

    currentDeliveryAddress = `${street}, ${suburb}`;
    selectedLat = parseFloat(place.lat);
    selectedLon = parseFloat(place.lon);

    calculateDelivery();
}

function calculateDelivery() {
    if (!selectedLat || !selectedLon) return;

    // Use current store coords logic
    const storeLat = currentStore.coords.lat;
    const storeLon = currentStore.coords.lon;

    const dist = getDistanceFromLatLonInKm(storeLat, storeLon, selectedLat, selectedLon);

    // Fee Calculation
    const steps = Math.ceil(dist / 5);
    const fee = steps * 5;

    deliveryFee = fee;

    document.getElementById('calc-msg').innerHTML = `<i class="fas fa-check-circle"></i> Distância: ${dist.toFixed(1)}km`;
    document.getElementById('calc-msg').style.color = 'green';

    updateCartUI();
}

function getDistanceFromLatLonInKm(lat1, lon1, lat2, lon2) {
    const R = 6371;
    const dLat = deg2rad(lat2 - lat1);
    const dLon = deg2rad(lon2 - lon1);
    const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
        Math.cos(deg2rad(lat1)) * Math.cos(deg2rad(lat2)) *
        Math.sin(dLon / 2) * Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
}

function deg2rad(deg) {
    return deg * (Math.PI / 180);
}

window.checkout = checkout; // Global

function checkout() {
    if (cart.length === 0) {
        alert("Seu carrinho está vazio!");
        return;
    }
    if (!currentDeliveryAddress || deliveryFee === 0) {
        alert("Por favor, selecione um endereço para entrega.");
        return;
    }

    const number = document.getElementById('address-number').value;
    const comp = document.getElementById('address-comp').value;

    if (!number) {
        alert("Por favor, informe o número do endereço.");
        return;
    }

    const fullAddress = `${currentDeliveryAddress}, Nº ${number} ${comp ? '- ' + comp : ''}`;

    const subtotal = cart.reduce((acc, item) => acc + (item.price * item.qty), 0);
    const total = subtotal + deliveryFee;

    let message = `Olá! Gostaria de fazer um pedido no *${currentStore.name}*:%0A%0A`;
    cart.forEach(item => {
        message += `- ${item.qty}x ${item.name} (R$ ${(item.price * item.qty).toFixed(2).replace('.', ',')})%0A`;
    });

    message += `%0A*Subtotal:* R$ ${subtotal.toFixed(2).replace('.', ',')}`;
    message += `%0A*Taxa de Entrega:* R$ ${deliveryFee.toFixed(2).replace('.', ',')}`;
    message += `%0A*Total:* R$ ${total.toFixed(2).replace('.', ',')}`;
    message += `%0A%0A📍 *Entrega:* ${fullAddress}`;

    // Use store's phone number
    const phone = currentStore.appPhone || '5534999999999';
    window.open(`https://wa.me/${phone}?text=${message}`, '_blank');
}
