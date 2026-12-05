/* =========================================================
   FIREBASE BAĞLANTI AYARLARI
   Firebase konsolundaki "Web uygulaması" ayarlarından kopyalanır.
   Bu bilgiler gizli değildir (her Firebase web sitesinde açıktır);
   asıl koruma, Firebase'deki güvenlik kuralları ve yönetici şifresidir.
   Boş bırakılırsa site, js/menu.js'teki menüyle çalışmaya devam eder.
   ========================================================= */
window.FIREBASE_AYAR = {
  apiKey: "AIzaSyC5EzQOLiqk7N0FVjeEEnV2e5EGe-GctP4",
  authDomain: "lavia-chocolate-9512.firebaseapp.com",
  projectId: "lavia-chocolate-9512",
  storageBucket: "lavia-chocolate-9512.firebasestorage.app",
  messagingSenderId: "644086080932",
  appId: "1:644086080932:web:7efc802e809ff1ae39cd31",
};
window.FIREBASE_HAZIR = Boolean(window.FIREBASE_AYAR.apiKey && window.FIREBASE_AYAR.projectId);
