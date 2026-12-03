/* =========================================================
   KAFE AYARLARI VE MENÜ
   Ürünleri, fiyatları ve fotoğrafları sadece bu dosyadan
   değiştirmen yeterli. Fotoğrafları "img/" klasörüne koyup
   foto alanına "img/dosya-adi.jpg" yazman yeterli.
   ========================================================= */

const AYARLAR = {
  kafeAdi: "Lavia Chocolate & Patisserie",
  slogan: "Çikolata, waffle, pasta ve kahvenin en tatlı hali.",
  // Siparişlerin SMS olarak geleceği numara (başında +90, boşluksuz)
  smsNumara: "+905074863312",
  // Siparişlerin WhatsApp'tan geleceği numara (başında 90, + ve boşluk yok)
  whatsapp: "905074863312",
  telefon: "0507 486 33 12",
  adres: "Eski PTT Caddesi, Solhan / Bingöl",
  calismaSaatleri: "Her gün 12:00 – 22:00",
  instagram: "lavia.chocolate",
  paraBirimi: "₺",
};

const KATEGORILER = [
  { id: "tatli", ad: "Tatlılar" },
  { id: "sicak", ad: "Sıcak İçecekler" },
  { id: "soguk", ad: "Soğuk İçecekler" },
];

// fiyat: null  → sitede "Fiyat sorunuz" yazar (fiyatı belli olunca sayıyı yazman yeterli)
// foto boş bırakılırsa emoji ile şık bir yer tutucu gösterilir
const URUNLER = [
  // ---- TATLILAR ----
  { id: 1,  kategori: "tatli", ad: "Belçika Çikolatalı Waffle",    aciklama: "", fiyat: 280,  foto: "img/urunler/belcika-cikolatali-waffle.jpg", emoji: "🧇" },
  { id: 2,  kategori: "tatli", ad: "Beyaz Çikolatalı Waffle",      aciklama: "", fiyat: 280,  foto: "img/urunler/beyaz-cikolatali-waffle.jpg", emoji: "🧇" },
  { id: 29, kategori: "tatli", ad: "Double Waffle",                aciklama: "", fiyat: 280, foto: "img/urunler/double-waffle.jpg", emoji: "🧇" },
  { id: 3,  kategori: "tatli", ad: "Bardak Waffle",                aciklama: "", fiyat: 180,  foto: "img/urunler/bardak-waffle.jpg", emoji: "🥤" },
  { id: 4,  kategori: "tatli", ad: "Lavia Kasa",                   aciklama: "2-3 kişilik", fiyat: 650, foto: "img/urunler/lavia-kasa.jpg", emoji: "🍓" },
  { id: 6,  kategori: "tatli", ad: "Lotuslu Waffle",               aciklama: "", fiyat: 300,  foto: "img/urunler/lotuslu-waffle.jpg", emoji: "🧇" },
  { id: 7,  kategori: "tatli", ad: "Spoonful",                     aciklama: "", fiyat: 150,  foto: "img/urunler/spoonful.jpg", emoji: "🥄" },
  { id: 8,  kategori: "tatli", ad: "Trileçe",                      aciklama: "", fiyat: 150,  foto: "img/urunler/trilece.jpg", emoji: "🍮" },
  { id: 9,  kategori: "tatli", ad: "Tiramisu",                     aciklama: "", fiyat: 150,  foto: "img/urunler/tiramisu.jpg", emoji: "🍰" },
  { id: 10, kategori: "tatli", ad: "Magnolia",                     aciklama: "", fiyat: 150,  foto: "img/urunler/magnolia.jpg", emoji: "🍨" },
  { id: 13, kategori: "tatli", ad: "Ekler",                        aciklama: "", fiyat: 25,   foto: "img/urunler/ekler.jpg", emoji: "🥖" },

  // ---- SICAK İÇECEKLER ----
  { id: 14, kategori: "sicak", ad: "Çay",                    aciklama: "", fiyat: 15,   foto: "img/urunler/cay.jpg", emoji: "🍵" },
  { id: 15, kategori: "sicak", ad: "Fincan Çay",             aciklama: "", fiyat: 25,   foto: "img/urunler/fincan-cay.jpg", emoji: "🍵" },
  { id: 33, kategori: "sicak", ad: "Bitki Çayı",             aciklama: "", fiyat: 100,  foto: "img/urunler/bitki-cayi.jpg", emoji: "🌿" },
  { id: 16, kategori: "sicak", ad: "Sütlü Dibek Kahvesi",    aciklama: "", fiyat: 100,  foto: "img/urunler/dibek-kahvesi.jpg", emoji: "☕" },
  { id: 17, kategori: "sicak", ad: "Fındıklı Dibek Kahvesi", aciklama: "", fiyat: 100,  foto: "img/urunler/dibek-kahvesi.jpg", emoji: "🌰" },
  { id: 18, kategori: "sicak", ad: "Menengiç Kahvesi",       aciklama: "", fiyat: 100,  foto: "img/urunler/menengic-kahvesi.jpg", emoji: "☕" },
  { id: 19, kategori: "sicak", ad: "Türk Kahvesi",           aciklama: "", fiyat: 90,   foto: "img/urunler/turk-kahvesi.jpg", emoji: "☕" },

  // ---- SOĞUK İÇECEKLER ----
  { id: 23, kategori: "soguk", ad: "Fanta",       aciklama: "", fiyat: 80, foto: "img/urunler/fanta.jpg", emoji: "🍊" },
  { id: 30, kategori: "soguk", ad: "Cola Turka",       aciklama: "", fiyat: 80, foto: "img/urunler/cola-turka.jpg", emoji: "🥤" },
  { id: 31, kategori: "soguk", ad: "Didi Şeftali",     aciklama: "Şeftali aromalı soğuk çay", fiyat: 70, foto: "img/urunler/didi.jpg", emoji: "🍑" },
  { id: 34, kategori: "soguk", ad: "Didi Limon",       aciklama: "Limon aromalı soğuk çay", fiyat: 70, foto: "img/urunler/didi-limon.jpg", emoji: "🍋" },
  { id: 32, kategori: "soguk", ad: "Gazoz",            aciklama: "Freşa limonlu", fiyat: 50, foto: "img/urunler/gazoz.jpg", emoji: "🍋" },
  { id: 25, kategori: "soguk", ad: "Soda",        aciklama: "", fiyat: 40, foto: "img/urunler/soda.jpg", emoji: "🫧" },
  { id: 28, kategori: "soguk", ad: "Limonata",    aciklama: "", fiyat: 50, foto: "img/urunler/limonata.jpg", emoji: "🍋" },
  { id: 27, kategori: "soguk", ad: "Meyve Suyu",  aciklama: "", fiyat: 70, foto: "img/urunler/meyve-suyu.jpg", emoji: "🧃" },
  { id: 26, kategori: "soguk", ad: "Su",          aciklama: "", fiyat: 15, foto: "img/urunler/su.jpg", emoji: "💧" },
];
