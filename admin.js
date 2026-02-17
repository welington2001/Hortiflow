// Firebase functions are now global via firebase-init.js

let stores = [];
let editingStoreId = null;

// Login Logic
document.addEventListener('DOMContentLoaded', async () => {
    checkLogin();
});

function checkLogin() {
    const isLoggedIn = sessionStorage.getItem('admin_logged_in');
    if (isLoggedIn === 'true') {
        document.getElementById('login-screen').style.display = 'none';
        document.getElementById('admin-sidebar').style.display = 'flex'; // Show Sidebar
        document.querySelector('main').style.display = 'block';
        loadStores();
    } else {
        document.getElementById('login-screen').style.display = 'flex';
        document.getElementById('admin-sidebar').style.display = 'none'; // Hide Sidebar
        document.querySelector('main').style.display = 'none';
    }
}

function adminLogin() {
    const user = document.getElementById('admin-user').value;
    const pass = document.getElementById('admin-pass').value;
    const errorMsg = document.getElementById('login-error');

    if (user === 'admin_hortiflow' && pass === '3uQu3r0C@f3') {
        sessionStorage.setItem('admin_logged_in', 'true');
        checkLogin();
    } else {
        errorMsg.style.display = 'block';
    }
}

function logout() {
    sessionStorage.removeItem('admin_logged_in');
    window.location.reload(true); // Force reload from server
}

async function loadStores() {
    const list = document.getElementById('store-list');
    list.innerHTML = '<p style="text-align:center;">Carregando lojas...</p>';

    // Fetch from Firebase
    stores = await getAllStoresFromFirebase();
    renderStoreList();
}

window.adminLogin = adminLogin; // Global access

function renderStoreList() {
    const list = document.getElementById('store-list');
    list.innerHTML = '';

    if (stores.length === 0) {
        list.innerHTML = '<p style="text-align:center; color:#7f8c8d;">Nenhuma loja criada. Comece agora!</p>';
        return;
    }

    stores.forEach(store => {
        const div = document.createElement('div');
        div.className = 'store-list-item';
        div.innerHTML = `
            <div>
                <strong>${store.name}</strong> <br>
                <small style="color:#7f8c8d;">/${store.id}</small>
            </div>
            <div class="store-actions">
                <a href="loja.html?store=${store.id}" target="_blank" class="btn btn-sm btn-primary">Ver Loja</a>
                <button class="btn btn-sm" onclick="editStore('${store.id}')">Editar</button>
            </div>
        `;
        list.appendChild(div);
    });
}
// Make functions global for HTML onclick access
window.openStoreModal = openStoreModal;
window.editStore = editStore;
window.saveStore = saveStore;
window.deleteStore = deleteStore;
window.showTab = showTab;
window.logout = logout;
window.addProductRow = addProductRow;
window.handleProductImageUpload = handleProductImageUpload;
window.searchStoreAddress = searchStoreAddress;


function openStoreModal() {
    editingStoreId = null;
    document.getElementById('modal-title').innerText = 'Nova Loja';
    document.getElementById('edit-store-id').value = '';

    // Clear inputs
    document.getElementById('store-name').value = '';
    document.getElementById('store-slug').value = '';
    document.getElementById('store-whatsapp').value = '';
    document.getElementById('store-logo').value = '';
    document.getElementById('store-logo-file').value = '';
    document.getElementById('logo-preview-msg').innerText = '';

    document.getElementById('store-hero').value = '';
    document.getElementById('store-hero-file').value = '';
    document.getElementById('hero-preview-msg').innerText = '';

    document.getElementById('store-primary').value = '#FF8C00';
    document.getElementById('store-secondary').value = '#2E8B57';
    document.getElementById('store-lat').value = '-18.8970';
    document.getElementById('store-lon').value = '-48.2910';
    document.getElementById('store-address-search').value = '';
    document.getElementById('addr-msg').innerText = '';
    document.getElementById('btn-delete-store').style.display = 'none';

    // Clear products
    document.getElementById('product-list-body').innerHTML = '';

    // Add default products if new
    addDefaultProducts();

    document.getElementById('dashboard').style.display = 'none';
    document.getElementById('store-modal').style.display = 'block';
}

// File Upload Listeners
document.getElementById('store-logo-file').addEventListener('change', function (e) {
    handleFileUpload(e.target, 'store-logo', 'logo-preview-msg', 500); // 500KB limit
});

document.getElementById('store-hero-file').addEventListener('change', function (e) {
    handleFileUpload(e.target, 'store-hero', 'hero-preview-msg', 1024); // 1MB limit
});

function handleFileUpload(input, hiddenInputId, msgId, maxSizeKB) {
    const file = input.files[0];
    const msg = document.getElementById(msgId);

    if (!file) return;

    if (file.size > maxSizeKB * 1024) {
        msg.innerText = `Arquivo muito grande! Máximo ${maxSizeKB}KB.`;
        msg.style.color = 'red';
        input.value = ''; // Clear
        return;
    }

    const reader = new FileReader();
    reader.onload = function (e) {
        document.getElementById(hiddenInputId).value = e.target.result;
        msg.innerText = 'Imagem carregada!';
        msg.style.color = 'green';
    };
    reader.readAsDataURL(file);
}

function editStore(id) {
    const store = stores.find(s => s.id === id);
    if (!store) return;

    editingStoreId = id;
    document.getElementById('modal-title').innerText = 'Editar Loja';

    document.getElementById('store-name').value = store.name;
    document.getElementById('store-slug').value = store.id;
    document.getElementById('store-slug').disabled = true; // Cannot change ID
    document.getElementById('store-whatsapp').value = store.appPhone || '';

    document.getElementById('store-logo').value = store.logo || '';
    document.getElementById('logo-preview-msg').innerText = store.logo ? 'Imagem atual mantida.' : '';

    document.getElementById('store-hero').value = store.hero || '';
    document.getElementById('hero-preview-msg').innerText = store.hero ? 'Imagem atual mantida.' : '';

    document.getElementById('store-primary').value = store.colors.primary;
    document.getElementById('store-secondary').value = store.colors.secondary;
    document.getElementById('store-lat').value = store.coords.lat;
    document.getElementById('store-lon').value = store.coords.lon;
    document.getElementById('store-address-search').value = store.address || '';
    document.getElementById('btn-delete-store').style.display = 'inline-block';

    renderProductsTable(store.products);

    document.getElementById('dashboard').style.display = 'none';
    document.getElementById('store-modal').style.display = 'block';
}

function showTab(tab) {
    document.querySelectorAll('.tab-content').forEach(el => el.style.display = 'none');
    document.getElementById(tab).style.display = 'block';

    if (tab === 'dashboard') {
        document.getElementById('store-slug').disabled = false;
        loadStores(); // Refresh list on tab switch
    }
}

async function searchStoreAddress() {
    const query = document.getElementById('store-address-search').value;
    const msg = document.getElementById('addr-msg');

    if (query.length < 5) {
        msg.innerText = "Digite um endereço mais completo.";
        msg.style.color = "red";
        return;
    }

    msg.innerText = "Buscando...";
    msg.style.color = "blue";

    try {
        const url = `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(query + ', Uberlândia')}&limit=1`;
        const res = await fetch(url);
        const data = await res.json();

        if (data && data.length > 0) {
            const lat = data[0].lat;
            const lon = data[0].lon;
            const display = data[0].display_name;

            document.getElementById('store-lat').value = lat;
            document.getElementById('store-lon').value = lon;

            msg.innerText = `Encontrado: ${display}`;
            msg.style.color = "green";
        } else {
            msg.innerText = "Endereço não encontrado.";
            msg.style.color = "red";
        }
    } catch (error) {
        console.error(error);
        msg.innerText = "Erro na busca.";
        msg.style.color = "red";
    }
}

function addDefaultProducts() {
    // Default set for new stores
    const defaults = [
        { id: 1, name: 'Laranja (Kg)', price: 4.99, category: 'Frutas' },
        { id: 2, name: 'Banana (Kg)', price: 6.50, category: 'Frutas' },
        { id: 3, name: 'Alface (Un)', price: 3.50, category: 'Verduras' },
        { id: 4, name: 'Tomate (Kg)', price: 7.90, category: 'Verduras' }
    ];
    renderProductsTable(defaults);
}

function renderProductsTable(products) {
    const tbody = document.getElementById('product-list-body');
    tbody.innerHTML = '';
    products.forEach((p, index) => {
        addProductRow(p);
    });
}

function addProductRow(product = { name: '', price: 0, category: 'Frutas', image: '' }) {
    const tbody = document.getElementById('product-list-body');
    const tr = document.createElement('tr');

    // Check if image is placeholder/default or custom Base64
    const isCustom = product.image && product.image.startsWith('data:image');
    const imgSrc = product.image || 'https://placehold.co/50?text=Foto';

    tr.innerHTML = `
        <td style="width: 80px; text-align: center;">
            <img src="${imgSrc}" class="prod-img-preview" style="width: 50px; height: 50px; object-fit: cover; border-radius: 5px; display: block; margin: 0 auto 5px;">
            <label class="btn btn-sm btn-primary" style="padding: 2px 5px; font-size: 0.7rem; cursor: pointer;">
                Trocar
                <input type="file" onchange="handleProductImageUpload(this)" accept="image/jpeg, image/png" style="display: none;">
            </label>
            <input type="hidden" class="prod-img-data" value="${isCustom ? product.image : ''}">
        </td>
        <td><input type="text" class="prod-name" value="${product.name}" placeholder="Nome"></td>
        <td><input type="number" class="prod-price" value="${product.price}" step="0.10"></td>
        <td>
            <select class="prod-cat">
                <option value="Frutas" ${product.category === 'Frutas' ? 'selected' : ''}>Frutas</option>
                <option value="Verduras" ${product.category === 'Verduras' ? 'selected' : ''}>Verduras</option>
                <option value="Legumes" ${product.category === 'Legumes' ? 'selected' : ''}>Legumes</option>
                <option value="Diversos" ${product.category === 'Diversos' ? 'selected' : ''}>Diversos</option>
            </select>
        </td>
        <td><button class="btn btn-danger btn-sm" onclick="this.closest('tr').remove()">X</button></td>
    `;
    tbody.appendChild(tr);
}

function handleProductImageUpload(input) {
    const file = input.files[0];
    if (!file) return;

    if (file.size > 500 * 1024) {
        alert('Imagem muito grande! Máximo 500KB.');
        input.value = '';
        return;
    }

    const reader = new FileReader();
    reader.onload = function (e) {
        const tr = input.closest('tr');
        const img = tr.querySelector('.prod-img-preview');
        const hiddenInput = tr.querySelector('.prod-img-data');

        img.src = e.target.result;
        hiddenInput.value = e.target.result;
    };
    reader.readAsDataURL(file);
}

async function saveStore() {
    const idInput = document.getElementById('store-slug');
    const id = idInput.value.trim();
    if (!id) { alert('Precisa de um SLUG (ID da URL)'); return; }

    const name = document.getElementById('store-name').value;
    const whatsapp = document.getElementById('store-whatsapp').value;
    const logo = document.getElementById('store-logo').value;
    const hero = document.getElementById('store-hero').value;
    const primary = document.getElementById('store-primary').value;
    const secondary = document.getElementById('store-secondary').value;
    const lat = parseFloat(document.getElementById('store-lat').value);
    const lon = parseFloat(document.getElementById('store-lon').value);
    const address = document.getElementById('store-address-search').value;

    // Collect products
    const products = [];
    document.querySelectorAll('#product-list-body tr').forEach((tr, idx) => {
        const name = tr.querySelector('.prod-name').value;
        const price = parseFloat(tr.querySelector('.prod-price').value);
        const category = tr.querySelector('.prod-cat').value;
        const customImage = tr.querySelector('.prod-img-data').value;

        if (name) {
            // Use custom image if uploaded, else placeholder
            const image = customImage || ('https://placehold.co/400x300?text=' + name);
            products.push({ id: idx + 1, name, price, category, image });
        }
    });

    const storeData = {
        id,
        name,
        appPhone: whatsapp,
        logo,
        hero,
        address,
        colors: { primary, secondary },
        coords: { lat, lon },
        products
    };

    // Save to Firebase
    document.querySelector('button[onclick="saveStore()"]').innerText = "Salvando...";
    const success = await saveStoreToFirebase(storeData);
    document.querySelector('button[onclick="saveStore()"]').innerText = "Salvar Loja";

    if (success) {
        alert('Loja salva na nuvem com sucesso!');
        loadStores(); // Refresh list
        showTab('dashboard');
    }
}

function deleteStore() {
    alert("Para segurança, exclusão temporariamente desativada no Admin Cloud.");
}



