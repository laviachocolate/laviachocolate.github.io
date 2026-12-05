(function () {
  "use strict";

  const $ = (sel) => document.querySelector(sel);
  const PB = AYARLAR.paraBirimi;
  const SEPET_KEY = "lavia_sepet_v2";

  const fiyatYaz = (n) => n.toLocaleString("tr-TR") + " " + PB;
  const urunBul = (id) => URUNLER.find((u) => u.id === id);
  // Yönetici panelinden gelen metinler sayfaya güvenli yazılsın
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const stokta = (u) => u.stokta !== false;

  /* ---------- Ürün çeşitleri ----------
     menu.js'te bir ürüne  cesitler: ["Şeftali", "Limon"]  yazılırsa kartta seçim çıkar.
     Farklı fiyatlı çeşit için:  cesitler: [{ ad: "Büyük", fiyat: 120 }, "Küçük"]       */
  const cesitAdi = (c) => (typeof c === "string" ? c : c.ad);
  const cesitBul = (u, ad) => (u.cesitler || []).find((c) => cesitAdi(c) === ad);
  const cesitFiyati = (u, ad) => { const c = cesitBul(u, ad); return c && typeof c === "object" && c.fiyat != null ? c.fiyat : u.fiyat; };

  // Sepetteki her satırın anahtarı: "ürünId" ya da "ürünId|Çeşit"
  const anahtar = (u, cesit) => (cesit ? `${u.id}|${cesit}` : String(u.id));
  function satir(key) {
    const [id, cesit] = String(key).split("|");
    const u = urunBul(+id);
    if (!u || !stokta(u)) return null; // kaldırılmış ya da stokta olmayan ürün
    if (u.cesitler && !cesitBul(u, cesit)) return null; // çeşidi kaldırılmış / seçilmemiş
    if (!u.cesitler && cesit) return null;
    return { u, cesit: cesit || null, ad: cesit ? `${u.ad} (${cesit})` : u.ad, fiyat: cesit ? cesitFiyati(u, cesit) : u.fiyat };
  }

  /* ---------- Sepet (tarayıcıda saklanır) ---------- */
  let sepet = {};
  try { sepet = JSON.parse(localStorage.getItem(SEPET_KEY)) || {}; } catch (e) { sepet = {}; }
  // menüden kaldırılmış / stokta olmayan ürünleri ve çeşitleri sepetten temizle
  function sepetTemizle() {
    let degisti = false;
    Object.keys(sepet).forEach((key) => { if (!satir(key)) { delete sepet[key]; degisti = true; } });
    if (degisti) kaydet();
  }
  sepetTemizle();

  function kaydet() {
    try { localStorage.setItem(SEPET_KEY, JSON.stringify(sepet)); } catch (e) {}
  }
  function adetDegistir(key, fark) {
    const yeni = (sepet[key] || 0) + fark;
    if (yeni <= 0) delete sepet[key]; else sepet[key] = yeni;
    kaydet();
    guncelle();
  }
  const toplamAdet = () => Object.values(sepet).reduce((a, b) => a + b, 0);
  const toplamTutar = () => Object.entries(sepet).reduce((t, [key, n]) => t + (satir(key).fiyat || 0) * n, 0);
  const fiyatsizVar = () => Object.keys(sepet).some((key) => satir(key).fiyat == null);
  const toplamYaz = () => fiyatYaz(toplamTutar()) + (fiyatsizVar() ? " + ?" : "");

  /* ---------- Sabit bilgileri doldur ---------- */
  document.querySelectorAll("[data-kafe-adi]").forEach((el) => (el.textContent = AYARLAR.kafeAdi));
  document.title = AYARLAR.kafeAdi;
  $("#slogan").textContent = AYARLAR.slogan;
  $("#adres").textContent = AYARLAR.adres;
  $("#saatler").textContent = AYARLAR.calismaSaatleri;
  $("#telefon").textContent = AYARLAR.telefon;
  $("#telefon").href = "tel:" + AYARLAR.telefon.replace(/\s/g, "");
  $("#instagram").textContent = "@" + AYARLAR.instagram;
  $("#instagram").href = "https://instagram.com/" + AYARLAR.instagram;
  $("#yil").textContent = new Date().getFullYear();

  /* ---------- Kategoriler ---------- */
  let aktifKategori = "hepsi";
  const tabs = $("#kategoriler");
  [{ id: "hepsi", ad: "Tümü" }, ...KATEGORILER].forEach((k) => {
    const b = document.createElement("button");
    b.className = "tab" + (k.id === aktifKategori ? " active" : "");
    b.textContent = k.ad;
    b.dataset.id = k.id;
    b.setAttribute("role", "tab");
    tabs.appendChild(b);
  });
  tabs.addEventListener("click", (e) => {
    const b = e.target.closest(".tab");
    if (!b) return;
    aktifKategori = b.dataset.id;
    tabs.querySelectorAll(".tab").forEach((t) => t.classList.toggle("active", t === b));
    urunleriCiz();
  });

  /* ---------- Ürünler ---------- */
  function adetKontrol(key, n) {
    return `<div class="qty"><button data-azalt="${key}" aria-label="Azalt">−</button><span>${n}</span><button data-arttir="${key}" aria-label="Arttır">+</button></div>`;
  }

  // Kartlarda o an seçili çeşit (ürün id → çeşit adı); varsayılan ilk çeşit
  const secimler = {};
  const seciliCesit = (u) => (u.cesitler ? secimler[u.id] || cesitAdi(u.cesitler[0]) : null);

  function urunleriCiz() {
    const liste = URUNLER.filter((u) => aktifKategori === "hepsi" || u.kategori === aktifKategori);
    $("#urunler").innerHTML = liste.map((u) => {
      const cesit = seciliCesit(u);
      const key = anahtar(u, cesit);
      const n = sepet[key] || 0;
      const fiyat = cesit ? cesitFiyati(u, cesit) : u.fiyat;
      const var_ = stokta(u);
      const gorsel = u.foto
        ? `<img src="${esc(u.foto)}" alt="${esc(u.ad)}" loading="lazy">`
        : `<span aria-hidden="true">${esc(u.emoji || "🍽️")}</span>`;
      const cesitHtml = u.cesitler && var_ ? `
            <div class="cesitler" role="radiogroup" aria-label="${esc(u.ad)} çeşidi">
              ${u.cesitler.map((c) => {
                const ad = cesitAdi(c);
                const secili = ad === cesit;
                const adetBuCesit = sepet[anahtar(u, ad)] || 0;
                return `<button class="cesit${secili ? " secili" : ""}" role="radio" aria-checked="${secili}" data-cesit="${u.id}|${esc(ad)}">${esc(ad)}${adetBuCesit ? `<span class="cesit-adet">${adetBuCesit}</span>` : ""}</button>`;
              }).join("")}
            </div>` : "";
      const sagTaraf = !var_
        ? `<span class="stok-yok">Stokta yok</span>`
        : n ? adetKontrol(esc(key), n) : `<button class="add-btn" data-arttir="${esc(key)}">+ Ekle</button>`;
      return `
        <article class="card${var_ ? "" : " tukendi"}">
          <div class="card-img">${gorsel}${var_ ? "" : `<span class="tukendi-rozet">Tükendi</span>`}</div>
          <div class="card-body">
            <h3>${esc(u.ad)}</h3>
            <p>${esc(u.aciklama)}</p>${cesitHtml}
            <div class="card-foot">
              ${fiyat == null ? `<span class="price price-sor">Fiyat sorunuz</span>` : `<span class="price">${fiyatYaz(fiyat)}</span>`}
              ${sagTaraf}
            </div>
          </div>
        </article>`;
    }).join("") + `
      <div class="kedi-kose" aria-hidden="true">
        <img src="img/kediler.png" alt="" width="411" height="359" loading="lazy">
      </div>`;
    kediYerlestir();
  }

  // Kediler son satırdaki boşluğu doldursun (sağ alt köşe)
  function kediYerlestir() {
    const grid = $("#urunler");
    const kedi = grid.querySelector(".kedi-kose");
    if (!kedi) return;
    const sutun = getComputedStyle(grid).gridTemplateColumns.split(" ").filter(Boolean).length || 1;
    const adet = grid.querySelectorAll(".card").length;
    const kalan = adet % sutun;
    const bosluk = kalan ? sutun - kalan : sutun;
    kedi.style.gridColumn = `span ${bosluk}`;
    kedi.classList.toggle("tam-satir", !kalan);
  }
  window.addEventListener("resize", kediYerlestir);

  // Ürün kartı ve sepetteki +/− butonları
  document.addEventListener("click", (e) => {
    const art = e.target.closest("[data-arttir]");
    const az = e.target.closest("[data-azalt]");
    const ces = e.target.closest("[data-cesit]");
    if (ces) {
      const [id, ad] = ces.dataset.cesit.split("|");
      secimler[id] = ad;
      urunleriCiz();
    } else if (art) {
      const key = art.dataset.arttir;
      const ilk = !sepet[key];
      adetDegistir(key, 1);
      if (ilk) bildir(satir(key).ad + " sepete eklendi");
      const badge = $("#sepetAdet");
      badge.classList.remove("bump"); void badge.offsetWidth; badge.classList.add("bump");
    } else if (az) {
      adetDegistir(az.dataset.azalt, -1);
    }
  });

  /* ---------- Sepet görünümü ---------- */
  function sepetiCiz() {
    const ogeler = Object.entries(sepet);
    $("#sepetBos").hidden = ogeler.length > 0;
    $("#siparisForm").hidden = ogeler.length === 0;
    $("#sepetListe").innerHTML = ogeler.map(([key, n]) => {
      const s = satir(key);
      return `
        <li class="cart-item">
          <span class="name">${s.ad}</span>
          ${adetKontrol(key, n)}
          <span class="sub">${s.fiyat == null
            ? `${n} adet · <strong>fiyat sorulacak</strong>`
            : `${n} × ${fiyatYaz(s.fiyat)} = <strong>${fiyatYaz(s.fiyat * n)}</strong>`}</span>
        </li>`;
    }).join("");
  }

  function guncelle() {
    const adet = toplamAdet();
    $("#sepetAdet").textContent = adet;
    $("#toplam").textContent = toplamYaz();
    $("#mobilAdet").textContent = adet;
    $("#mobilToplam").textContent = toplamYaz();
    $("#mobilSepet").hidden = adet === 0 || $("#drawer").classList.contains("open");
    $("#siparisWhatsapp").disabled = adet === 0;
    $("#siparisSms").disabled = adet === 0;
    urunleriCiz();
    sepetiCiz();
  }

  /* ---------- Panel aç/kapat ---------- */
  function paneliAc() {
    $("#drawer").classList.add("open");
    $("#drawer").setAttribute("aria-hidden", "false");
    $("#overlay").hidden = false;
    $("#mobilSepet").hidden = true;
    document.body.style.overflow = "hidden";
  }
  function paneliKapat() {
    $("#drawer").classList.remove("open");
    $("#drawer").setAttribute("aria-hidden", "true");
    $("#overlay").hidden = true;
    document.body.style.overflow = "";
    $("#mobilSepet").hidden = toplamAdet() === 0;
  }
  $("#sepetAc").addEventListener("click", paneliAc);
  $("#mobilSepet").addEventListener("click", paneliAc);
  $("#sepetKapat").addEventListener("click", paneliKapat);
  $("#overlay").addEventListener("click", paneliKapat);
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") paneliKapat(); });

  /* ---------- Form ---------- */
  // Telefonu yazarken 0530 000 00 00 biçimine getir
  const telInput = $("#tel");
  telInput.addEventListener("input", () => {
    let d = telInput.value.replace(/\D/g, "");
    if (d.startsWith("90")) d = d.slice(2);
    if (d && d[0] !== "0") d = "0" + d;
    d = d.slice(0, 11);
    const p = [d.slice(0, 4), d.slice(4, 7), d.slice(7, 9), d.slice(9, 11)].filter(Boolean);
    telInput.value = p.join(" ");
    if (telInput.classList.contains("invalid")) telGecerli();
  });

  function telGecerli() {
    const d = telInput.value.replace(/\D/g, "");
    const ok = /^05\d{9}$/.test(d);
    telInput.classList.toggle("invalid", !ok);
    $("#telHata").textContent = ok ? "" : "Lütfen geçerli bir cep telefonu girin (0530 000 00 00).";
    return ok;
  }

  // Ad soyad: en az 2 harf (boşluk ve rakam sayılmaz)
  const adInput = $("#adSoyad");
  function adGecerli() {
    const harf = adInput.value.replace(/[^A-Za-zÇĞİÖŞÜçğıöşü]/g, "");
    const ok = harf.length >= 2;
    adInput.classList.toggle("invalid", !ok);
    $("#adHata").textContent = ok ? "" : "Lütfen adınızı ve soyadınızı yazın.";
    return ok;
  }
  adInput.addEventListener("input", () => { if (adInput.classList.contains("invalid")) adGecerli(); });

  // Teslimat türüne göre adres / masa alanı
  // (seçili kutuya "secili" sınıfı eklenir: eski Safari/Firefox'ta da seçim görünsün)
  function teslimatGuncelle() {
    const t = teslimatTuru();
    $("#adresAlan").hidden = t !== "Adrese Teslim";
    $("#masaAlan").hidden = t !== "Masaya Servis";
    document.querySelectorAll('input[name="teslimat"]').forEach((r) =>
      r.closest("label").classList.toggle("secili", r.checked));
  }
  document.querySelectorAll('input[name="teslimat"]').forEach((r) => r.addEventListener("change", teslimatGuncelle));
  const teslimatTuru = () => document.querySelector('input[name="teslimat"]:checked').value;
  teslimatGuncelle();

  /* ---------- Masa QR'ı: ?masa=3 ile açılınca masa bilgisi otomatik dolsun ---------- */
  const masaParam = (() => {
    try { return new URLSearchParams(location.search).get("masa"); } catch (e) { return null; }
  })();
  const masaNoQr = /^\d{1,3}$/.test(masaParam || "") && +masaParam > 0 ? String(+masaParam) : null;
  function masaUygula() {
    if (!masaNoQr) return;
    const r = document.querySelector('input[name="teslimat"][value="Masaya Servis"]');
    r.checked = true;
    $("#masaNo").value = masaNoQr;
    teslimatGuncelle();
  }
  if (masaNoQr) {
    masaUygula();
    const rozet = $("#masaRozet");
    rozet.textContent = "Masa " + masaNoQr;
    rozet.hidden = false;
    setTimeout(() => bildir(`Hoş geldiniz! Masa ${masaNoQr} · Siparişiniz masanıza gelecek ☕`, 4500), 600);
  }

  function adresGecerli() {
    if (teslimatTuru() !== "Adrese Teslim") return true;
    const el = $("#teslimatAdres");
    const ok = el.value.trim().length >= 10;
    el.classList.toggle("invalid", !ok);
    $("#adresHata").textContent = ok ? "" : "Lütfen açık adresinizi yazın.";
    return ok;
  }

  $("#not").addEventListener("input", (e) => ($("#notSayac").textContent = e.target.value.length));

  /* ---------- Siparişi gönder ---------- */
  // Formu kontrol eder ve sipariş metnini hazırlar; eksik varsa null döner
  function siparisMesaji() {
    if (!toplamAdet()) return null;
    const adOk = adGecerli();
    const telOk = telGecerli();
    const adresOk = adresGecerli();
    if (!adOk) { $("#adSoyad").focus(); return null; }
    if (!telOk) { telInput.focus(); return null; }
    if (!adresOk) { $("#teslimatAdres").focus(); return null; }

    const satirlar = Object.entries(sepet).map(([key, n]) => {
      const s = satir(key);
      return `• ${n} x ${s.ad} — ${s.fiyat == null ? "fiyat sorulacak" : fiyatYaz(s.fiyat * n)}`;
    });

    const ad = $("#adSoyad").value.trim();
    const teslimat = teslimatTuru();
    const not = $("#not").value.trim();

    let mesaj = `YENI SIPARIS - Lavia\n\n`;
    mesaj += `Siparis Listesi:\n${satirlar.join("\n")}\n`;
    mesaj += `Toplam: ${toplamYaz()}\n\n`;
    mesaj += `Ad Soyad: ${ad}\n`;
    mesaj += `Tel: ${telInput.value}\n`;
    mesaj += `Teslimat: ${teslimat}\n`;
    if (teslimat === "Adrese Teslim") mesaj += `Adres: ${$("#teslimatAdres").value.trim()}\n`;
    if (teslimat === "Masaya Servis" && $("#masaNo").value.trim()) mesaj += `Masa: ${$("#masaNo").value.trim()}\n`;
    mesaj += `Not: ${not || "-"}`;
    return mesaj;
  }

  // iPad'ler kendini "Mac" olarak tanıtır; dokunmatik ekranından ayırt edilir
  const mobilCihaz = () => /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent) ||
    (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);

  // Gönderimden sonra sepeti ve formu temizle
  function siparisBitti(metin) {
    sepet = {};
    kaydet();
    $("#siparisForm").reset();
    $("#notSayac").textContent = "0";
    teslimatGuncelle();
    masaUygula(); // masa QR'ından gelindiyse sonraki sipariş için masa bilgisi kalsın
    guncelle();
    paneliKapat();
    bildir(metin, 4000);
  }

  // WhatsApp: telefonda uygulama, bilgisayarda WhatsApp Web açılır
  $("#siparisWhatsapp").addEventListener("click", () => {
    const mesaj = siparisMesaji();
    if (!mesaj) return;
    const url = `https://wa.me/${AYARLAR.whatsapp}?text=${encodeURIComponent(mesaj)}`;
    if (mobilCihaz()) window.location.href = url;
    else window.open(url, "_blank", "noopener");
    siparisBitti("WhatsApp açıldı, göndermeyi unutmayın. Teşekkürler! 🙏");
  });

  // SMS: sadece telefonda çalışır
  $("#siparisSms").addEventListener("click", () => {
    const mesaj = siparisMesaji();
    if (!mesaj) return;
    if (!mobilCihaz()) {
      // Bilgisayarda SMS gönderilemez: metni kopyala, sepeti koru, WhatsApp'ı öner
      const bilgi = `Bilgisayardan SMS gönderilemiyor. Sipariş metniniz kopyalandı. "WhatsApp ile Gönder"i kullanabilir ya da ${AYARLAR.telefon} numarasına telefonunuzdan SMS atabilirsiniz.`;
      (navigator.clipboard ? navigator.clipboard.writeText(mesaj) : Promise.reject())
        .then(() => bildir(bilgi, 7000))
        .catch(() => bildir(`Bilgisayardan SMS gönderilemiyor. "WhatsApp ile Gönder"i kullanabilir ya da ${AYARLAR.telefon} numarasına SMS atabilirsiniz.`, 7000));
      return;
    }
    // "?&body=" hem Android hem iPhone'da çalışır
    window.location.href = `sms:${AYARLAR.smsNumara}?&body=${encodeURIComponent(mesaj)}`;
    siparisBitti("Mesaj uygulamanız açıldı, göndermeyi unutmayın. Teşekkürler! 🙏");
  });

  /* ---------- Bildirim ---------- */
  let toastZaman;
  function bildir(metin, sure = 2200) {
    const t = $("#toast");
    t.textContent = metin;
    t.classList.add("show");
    clearTimeout(toastZaman);
    toastZaman = setTimeout(() => t.classList.remove("show"), sure);
  }

  /* ---------- Uçuşan altın toz ---------- */
  // Her ".particles" alanına (giriş, menü) altın toz ve yıldız pırıltıları ekler.
  // Uzun bölümlerde parçacık sayısı ve süresi bölüm boyuna göre artar, hız aynı kalır.
  function altinToz() {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const rastgele = (min, max) => min + Math.random() * (max - min);
    document.querySelectorAll(".particles").forEach((kap) => {
      const h = kap.offsetHeight || 700;
      const oran = Math.max(1, h / 700);
      const yogunluk = +kap.dataset.yogunluk || 1;
      // Telefonlarda üst sınır düşük: eski/zayıf cihazlarda kasma olmasın
      const ustSinir = window.innerWidth < 760 ? 50 : 120;
      const adet = Math.min(ustSinir, Math.round((window.innerWidth < 760 ? 24 : 48) * oran * yogunluk));
      let html = "";
      for (let i = 0; i < adet; i++) {
        const yildiz = Math.random() < 0.22;
        const boyut = (yildiz ? rastgele(2.5, 4) : rastgele(2, 5.5)).toFixed(1);
        const sure = (rastgele(9, 20) * oran).toFixed(1);
        const sinif = "particle" + (yildiz ? " yildiz" : "") + (yildiz || Math.random() < 0.4 ? " parla" : "");
        html += `<span class="${sinif}" style="
          left:${rastgele(0, 100).toFixed(1)}%;
          width:${boyut}px; height:${boyut}px;
          --sure:${sure}s; --gecikme:-${rastgele(0, sure).toFixed(1)}s;
          --dx:${rastgele(-40, 40).toFixed(0)}px; --op:${rastgele(0.45, 1).toFixed(2)};"></span>`;
      }
      kap.innerHTML = html;
      // Parçacıklar alanın en altından en üstüne kadar yükselsin
      const yukseklikAyarla = () => kap.style.setProperty("--yukseklik", kap.offsetHeight + 24 + "px");
      yukseklikAyarla();
      window.addEventListener("resize", yukseklikAyarla);
    });
  }

  /* ---------- Akan çikolata ayraçları ---------- */
  // Her ayraç kendi "tohum" değeriyle hep aynı damla düzenini üretir
  function tohumluRastgele(t) {
    return function () {
      t |= 0; t = (t + 0x6d2b79f5) | 0;
      let r = Math.imul(t ^ (t >>> 15), 1 | t);
      r = (r + Math.imul(r ^ (r >>> 7), 61 | r)) ^ r;
      return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
    };
  }

  // Üstte düz bir çikolata bandı, altında bazıları uzun bazıları kısa damlalar.
  // "dolgu" yolu katmanı boyar, "kenar" yolu sadece alt kenarı izler (altın toz için)
  function damlaYolu(rnd, W, taban, kisaL, uzunL, mobil) {
    const f = (n) => n.toFixed(1);
    const damlalar = [];
    let kenar = `M${W},${taban}`;
    let x = W;
    while (true) {
      const bosluk = mobil ? 22 + rnd() * 50 : 34 + rnd() * 100;
      const w = 9 + rnd() * 17;
      const c = x - bosluk - w;
      if (c - w < 12) break;
      const r = Math.min(w * 0.55, 4 + rnd() * 6);
      // Her 4 damladan biri kesin uzun (+ arada sürpriz uzunlar), bazıları minik, gerisi kısa-orta
      const z = rnd();
      const uzun = damlalar.length % 4 === 2 || z < 0.1;
      const boy = uzun ? uzunL * (0.65 + rnd() * 0.35)
                : z < 0.3 ? r * 2 + 4 + rnd() * 6
                : kisaL * (0.5 + rnd() * 1.1);
      const L = taban + Math.max(boy, r * 2 + 4);
      kenar += ` Q${f((x + c + w) / 2)},${f(taban + rnd() * 10 - 4)} ${f(c + w)},${taban}`;
      kenar += ` C${f(c + w * 0.35)},${taban} ${f(c + r)},${f(Math.max(taban, L - r * 1.8))} ${f(c + r)},${f(L - r)}`;
      kenar += ` A${f(r)},${f(r)} 0 0 1 ${f(c - r)},${f(L - r)}`;
      kenar += ` C${f(c - r)},${f(Math.max(taban, L - r * 1.8))} ${f(c - w * 0.35)},${taban} ${f(c - w)},${taban}`;
      damlalar.push({ c, r, L, uzun });
      x = c - w;
    }
    kenar += ` Q${f(x / 2)},${taban + 4} 0,${taban}`;
    const dolgu = `M0,0 H${W} V${taban} ` + kenar.replace(/^M[^ ]+/, "") + " Z";
    return { dolgu, kenar, damlalar };
  }

  const CIKOLATA = {
    bitter: { renk: ["#5a3620", "#3a2112", "#25140a"], parlama: ".28", damla: "#3a2112" },
    beyaz:  { renk: ["#fffaf0", "#f1e3c8", "#dcc49c"], parlama: ".75", damla: "#efe0c4" },
  };

  function cikolataAyraclari() {
    const ayraclar = document.querySelectorAll(".cikolata");
    if (!ayraclar.length) return;
    const ciz = () => ayraclar.forEach((el, i) => {
      const W = Math.round(el.clientWidth);
      const H = Math.round(el.clientHeight);
      if (!W || el.dataset.w == W) return;
      el.dataset.w = W;
      const mobil = W < 760;
      const k = el.hasAttribute("data-ince") ? 0.72 : 1;
      const rnd = tohumluRastgele(+el.dataset.tohum || i + 1);

      // Beyaz çikolata üstte (önde), bitter altta (arkada)
      const onTur = "beyaz";
      const arkaTur = onTur === "beyaz" ? "bitter" : "beyaz";
      const on = CIKOLATA[onTur], arka = CIKOLATA[arkaTur];

      // Uzun damlalar ayracın neredeyse dibine kadar iner, kısalar kısa kalır
      const arkaYol = damlaYolu(rnd, W, 34 * k, (mobil ? 22 : 30) * k, H - 34 * k - 14, mobil);
      const onYol = damlaYolu(rnd, W, 22 * k, (mobil ? 18 : 26) * k, H - 22 * k - 38, mobil);

      const gradyan = (id, c) => `
        <linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="${c.renk[0]}"/><stop offset=".55" stop-color="${c.renk[1]}"/><stop offset="1" stop-color="${c.renk[2]}"/>
        </linearGradient>`;

      // Damla uçlarında ışık yansıması
      const parlama = (yol, c) => yol.damlalar.map((p) =>
        `<ellipse cx="${(p.c - p.r * 0.35).toFixed(1)}" cy="${(p.L - p.r * 1.1).toFixed(1)}" rx="${(p.r * 0.22).toFixed(1)}" ry="${(p.r * 0.42).toFixed(1)}" fill="#fff" opacity="${c.parlama}"/>`
      ).join("");

      // Kenarlara serpiştirilmiş altın toz (bazıları pırıldar)
      const tozlar = [];
      const tozEkle = (x, y) => {
        const r = (0.5 + rnd() * 1.4).toFixed(1);
        const pir = rnd() < 0.35 ? ` class="sim" style="--g:-${(rnd() * 3).toFixed(1)}s"` : "";
        tozlar.push(`<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r}" fill="url(#altin${i})"${pir}/>`);
      };
      [onYol, arkaYol].forEach((yol) => {
        yol.damlalar.forEach((p) => {
          const n = p.uzun ? 6 : 3;
          for (let j = 0; j < n; j++) {
            const t = rnd();
            const yan = rnd() < 0.5 ? -1 : 1;
            tozEkle(p.c + yan * (p.r * (0.6 + rnd() * 0.6)), (yol === onYol ? 22 : 34) * k + t * (p.L - (yol === onYol ? 22 : 34) * k));
          }
        });
      });
      for (let x = 6; x < W; x += 9 + rnd() * 18) tozEkle(x, 22 * k + rnd() * 8 - 2);

      // Bazı uzun damlalardan düşen damlacıklar
      const dusenler = onYol.damlalar
        .filter((p, j) => p.uzun || j % 4 === 1)
        .map((p) =>
          `<circle class="damla" cx="${p.c.toFixed(1)}" cy="${(p.L + p.r * 0.6).toFixed(1)}" r="${(p.r * 0.5).toFixed(1)}" fill="${on.damla}" style="--s:${(3.5 + rnd() * 3).toFixed(1)}s;--g:-${(rnd() * 6).toFixed(1)}s"/>`
        ).join("");

      el.innerHTML = `
        <svg width="100%" height="100%" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" focusable="false">
          <defs>
            ${gradyan("arka" + i, arka)}${gradyan("on" + i, on)}
            <radialGradient id="altin${i}"><stop offset="0" stop-color="#fff6d6"/><stop offset=".45" stop-color="#f1d08a"/><stop offset="1" stop-color="#a87a2c"/></radialGradient>
            <linearGradient id="altinCizgi${i}" x1="0" x2="1"><stop offset="0" stop-color="#a87a2c"/><stop offset=".5" stop-color="#f1d08a"/><stop offset="1" stop-color="#a87a2c"/></linearGradient>
          </defs>
          <path d="${arkaYol.dolgu}" fill="url(#arka${i})"/>
          <path d="${arkaYol.kenar}" fill="none" stroke="url(#altinCizgi${i})" stroke-width="1.6" stroke-linecap="round" stroke-dasharray="0.1 5 0.1 9 0.1 4" opacity=".75"/>
          <path d="${onYol.dolgu}" fill="url(#on${i})"/>
          <path d="${onYol.kenar}" fill="none" stroke="url(#altinCizgi${i})" stroke-width="2" stroke-linecap="round" stroke-dasharray="0.1 4 0.1 7 0.1 3" opacity=".9"/>
          <rect x="0" y="0" width="${W}" height="2" fill="url(#altinCizgi${i})" opacity=".6"/>
          ${parlama(arkaYol, arka)}${parlama(onYol, on)}${tozlar.join("")}${dusenler}
        </svg>`;
    });
    ciz();
    let zaman;
    window.addEventListener("resize", () => { clearTimeout(zaman); zaman = setTimeout(ciz, 150); });
  }
  cikolataAyraclari();

  guncelle();
  altinToz(); // ürünler çizildikten sonra: menü yüksekliği doğru ölçülsün

  /* ---------- Yönetici panelinden gelen güncel menü ----------
     js/veri.js (Firebase) güncel ürün listesini buraya verir: fiyat, isim,
     açıklama, fotoğraf ve stok durumu anında sitede görünür. */
  window.LaviaMenu = {
    uygula(liste) {
      if (!Array.isArray(liste) || !liste.length) return;
      URUNLER.splice(0, URUNLER.length, ...liste);
      const onceki = toplamAdet();
      sepetTemizle();
      guncelle();
      if (toplamAdet() < onceki) bildir("Sepetinizdeki bazı ürünler artık stokta değil, sepetten çıkarıldı.", 5000);
    },
  };
})();
