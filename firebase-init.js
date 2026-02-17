// Firebase Configuration
// Substitua pelas suas chaves se necessário (mas já estão configuradas)
const firebaseConfig = {
    apiKey: "AIzaSyBWgaqCQMhXRM4TKvk8zvoDG1gz3meQKDU",
    authDomain: "hortiflow-9bc63.firebaseapp.com",
    projectId: "hortiflow-9bc63",
    storageBucket: "hortiflow-9bc63.firebasestorage.app",
    messagingSenderId: "20981383910",
    appId: "1:20981383910:web:5956024a6f44ebfd0f3127"
};

// Initialize Firebase (Global Namespace)
if (typeof firebase !== 'undefined') {
    firebase.initializeApp(firebaseConfig);
    window.db = firebase.firestore();
    console.log("Firebase Initialized (Compat Mode)");
} else {
    console.error("Firebase SDK not loaded!");
    alert("Erro: Firebase não carregou. Verifique sua internet.");
}

// --- Helper Functions in Global Scope ---

// Save Store
window.saveStoreToFirebase = async function (storeData) {
    try {
        await db.collection("stores").doc(storeData.id).set(storeData);
        console.log("Store saved:", storeData.id);
        return true;
    } catch (e) {
        console.error("Error saving:", e);
        alert("Erro ao salvar: " + e.message);
        return false;
    }
}

// Get Store
window.getStoreFromFirebase = async function (storeId) {
    try {
        const doc = await db.collection("stores").doc(storeId).get();
        if (doc.exists) {
            return doc.data();
        } else {
            console.log("No such store!");
            return null;
        }
    } catch (e) {
        console.error("Error getting store:", e);
        return null;
    }
}

// Get All Stores
window.getAllStoresFromFirebase = async function () {
    try {
        const snapshot = await db.collection("stores").get();
        const stores = [];
        snapshot.forEach(doc => {
            stores.push(doc.data());
        });
        return stores;
    } catch (e) {
        console.error("Error getting all stores:", e);
        return [];
    }
}
