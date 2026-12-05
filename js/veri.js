/* =========================================================
   Müşteri sitesi: yönetici panelinde yapılan değişiklikleri
   (fiyat, isim, açıklama, fotoğraf, stok) Firebase'den okur.
   Firebase'e ulaşılamazsa site js/menu.js ile çalışmaya devam eder.
   ========================================================= */
const SDK = "https://www.gstatic.com/firebasejs/10.12.2";

async function baslat() {
  if (!window.FIREBASE_HAZIR || !window.LaviaMenu) return;
  const { initializeApp } = await import(`${SDK}/firebase-app.js`);
  const { getFirestore, doc, getDoc, onSnapshot } = await import(`${SDK}/firebase-firestore.js`);

  const db = getFirestore(initializeApp(window.FIREBASE_AYAR));
  const fotolar = {}; // "id_sürüm" → resim verisi (bir kez indirilir)

  const anahtar = (u) => `${u.id}_${u.fotoSurum}`;
  const birlestir = (liste) =>
    liste.map((u) => ({ ...u, foto: u.fotoSurum ? fotolar[anahtar(u)] || u.foto || "" : u.foto }));

  // Menü belgesini canlı dinle: yönetici bir ürünü kapatınca açık sayfalarda da anında görünür
  onSnapshot(doc(db, "menu", "veri"), async (snap) => {
    if (!snap.exists()) return;
    const liste = snap.data().urunler || [];
    window.LaviaMenu.uygula(birlestir(liste));

    // Yöneticinin yüklediği fotoğrafları indir (sadece değişenler)
    const eksik = liste.filter((u) => u.fotoSurum && !fotolar[anahtar(u)]);
    if (!eksik.length) return;
    await Promise.all(eksik.map(async (u) => {
      try {
        const f = await getDoc(doc(db, "foto", String(u.id)));
        if (f.exists()) fotolar[anahtar(u)] = f.data().veri;
      } catch (e) { /* fotoğraf yüklenemezse eski görsel kalır */ }
    }));
    window.LaviaMenu.uygula(birlestir(liste));
  }, () => { /* bağlantı hatası: menu.js ile devam */ });
}

baslat().catch(() => {});
