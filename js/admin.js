/* =========================================================
   LAVIA – YÖNETİCİ PANELİ
   Giriş: Firebase Authentication (e-posta + şifre)
   Veri:  Firestore  menu/veri  → { urunler: [...] }
          Firestore  foto/{id}  → { veri: "data:image/jpeg;base64,..." }
   Şifre değiştirme: e-postaya gönderilen doğrulama bağlantısıyla
   ========================================================= */
const SDK = "https://www.gstatic.com/firebasejs/10.12.2";
const $ = (s) => document.querySelector(s);
const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

let toastZaman;
function bildir(metin, sure = 3000) {
  const t = $("#toast");
  t.textContent = metin;
  t.classList.add("show");
  clearTimeout(toastZaman);
  toastZaman = setTimeout(() => t.classList.remove("show"), sure);
}

const goster = (id) => ["#kurulumYok", "#girisEkrani", "#panel"].forEach((s) => ($(s).hidden = s !== id));

if (!window.FIREBASE_HAZIR) {
  goster("#kurulumYok");
} else {
  baslat().catch((e) => { console.error(e); bildir("Bağlantı hatası: " + e.message, 6000); });
}

async function baslat() {
  const { initializeApp } = await import(`${SDK}/firebase-app.js`);
  const auth$ = await import(`${SDK}/firebase-auth.js`);
  const fs = await import(`${SDK}/firebase-firestore.js`);

  const app = initializeApp(window.FIREBASE_AYAR);
  const auth = auth$.getAuth(app);
  auth.languageCode = "tr"; // şifre e-postaları Türkçe gelsin
  const db = fs.getFirestore(app);
  const menuRef = fs.doc(db, "menu", "veri");

  let urunler = [];       // buluttaki güncel liste
  const fotoOnbellek = {}; // "id_sürüm" → resim

  /* ---------- Giriş / çıkış ---------- */
  auth$.onAuthStateChanged(auth, (user) => {
    $("#ustButonlar").hidden = !user;
    if (user) { goster("#panel"); paneliYukle(); }
    else { goster("#girisEkrani"); $("#eposta").focus(); }
  });

  const girisHatasi = (kod) => ({
    "auth/invalid-credential": "E-posta veya şifre hatalı.",
    "auth/wrong-password": "E-posta veya şifre hatalı.",
    "auth/user-not-found": "E-posta veya şifre hatalı.",
    "auth/invalid-email": "Geçerli bir e-posta adresi girin.",
    "auth/too-many-requests": "Çok fazla hatalı deneme yapıldı. Bir süre sonra tekrar deneyin.",
    "auth/network-request-failed": "İnternet bağlantısı yok gibi görünüyor.",
  }[kod] || "Giriş yapılamadı. Lütfen tekrar deneyin.");

  $("#girisForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const eposta = $("#eposta").value.trim(), sifre = $("#sifre").value;
    $("#girisHata").textContent = "";
    if (!eposta || !sifre) { $("#girisHata").textContent = "E-posta ve şifreyi girin."; return; }
    $("#girisBtn").disabled = true;
    try {
      await auth$.signInWithEmailAndPassword(auth, eposta, sifre);
      $("#sifre").value = "";
    } catch (err) {
      $("#girisHata").textContent = girisHatasi(err.code);
    } finally {
      $("#girisBtn").disabled = false;
    }
  });

  $("#cikis").addEventListener("click", () => auth$.signOut(auth));

  /* ---------- Şifre: e-posta doğrulamasıyla değiştirme ---------- */
  async function sifreBaglantisiGonder(eposta) {
    try {
      await auth$.sendPasswordResetEmail(auth, eposta);
      bildir(`Doğrulama bağlantısı ${eposta} adresine gönderildi. E-postadaki bağlantıyla yeni şifrenizi belirleyin (gereksiz/spam klasörüne de bakın).`, 9000);
    } catch (err) {
      bildir(err.code === "auth/invalid-email" ? "Geçerli bir e-posta adresi girin." : "E-posta gönderilemedi, tekrar deneyin.", 5000);
    }
  }
  $("#sifreDegistir").addEventListener("click", () => {
    const eposta = auth.currentUser && auth.currentUser.email;
    if (!eposta) return;
    if (confirm(`Şifre değiştirmek için ${eposta} adresine bir doğrulama bağlantısı gönderilecek. Devam edilsin mi?`)) sifreBaglantisiGonder(eposta);
  });
  $("#sifremiUnuttum").addEventListener("click", () => {
    const eposta = $("#eposta").value.trim();
    if (!eposta) { $("#girisHata").textContent = "Önce e-posta adresinizi yazın, sonra “Şifremi unuttum”a basın."; $("#eposta").focus(); return; }
    // Güvenlik: adres kayıtlı olsun olmasın aynı mesaj gösterilir
    sifreBaglantisiGonder(eposta);
  });

  /* ---------- Ürünleri yükle (ilk girişte menu.js'ten buluta aktarılır) ---------- */
  async function paneliYukle() {
    $("#liste").innerHTML = `<p class="a-yukleniyor">Ürünler yükleniyor…</p>`;
    try {
      const snap = await fs.getDoc(menuRef);
      if (snap.exists() && Array.isArray(snap.data().urunler)) {
        urunler = snap.data().urunler;
      } else {
        urunler = URUNLER.map((u) => ({ ...u, stokta: true }));
        await kaydetHepsi();
        bildir("Menü ilk kez yönetici paneline aktarıldı.", 4000);
      }
      ciz();
    } catch (err) {
      $("#liste").innerHTML = `<p class="a-hata">Ürünler yüklenemedi: ${esc(err.message)}</p>`;
    }
  }

  async function kaydetHepsi() {
    await fs.setDoc(menuRef, { urunler, guncelleme: fs.serverTimestamp() });
  }

  /* ---------- Listeyi çiz ---------- */
  const fiyatYaz = (n) => (n == null ? "" : String(n));
  function kartHtml(u) {
    const var_ = u.stokta !== false;
    return `
      <article class="a-kart${var_ ? "" : " kapali"}" data-id="${u.id}">
        <label class="a-foto" title="Fotoğrafı değiştir">
          ${u.foto || u.fotoSurum ? `<img alt="" data-foto>` : `<span class="a-emoji">${esc(u.emoji || "🍽️")}</span>`}
          <input type="file" accept="image/*" data-alan="foto" aria-label="${esc(u.ad)} fotoğrafını değiştir">
          <span class="a-foto-yazi">📷 Fotoğrafı değiştir</span>
        </label>
        <div class="a-govde">
          <label>Ürün adı <input type="text" data-alan="ad" maxlength="60" value="${esc(u.ad)}"></label>
          <div class="a-satir">
            <label class="a-fiyat">Fiyat <input type="number" data-alan="fiyat" min="0" step="1" inputmode="numeric" value="${fiyatYaz(u.fiyat)}" placeholder="Fiyat sorunuz"><span>₺</span></label>
            <div>
              <button type="button" class="tgl${var_ ? "" : " off"}" data-stok aria-pressed="${var_}" aria-label="Stok durumu">
                <span class="tgl-yazi">${var_ ? "ON" : "OFF"}</span>
              </button>
              <div class="a-stok-yazi ${var_ ? "var" : "yok"}">${var_ ? "Stokta var" : "Stokta yok"}</div>
            </div>
          </div>
          <label>Açıklama <textarea data-alan="aciklama" maxlength="160" rows="2" placeholder="Kısa açıklama (isteğe bağlı)">${esc(u.aciklama)}</textarea></label>
          <span class="a-hata" data-hata></span>
          <button type="button" class="a-btn a-btn-dolu a-kaydet" data-kaydet disabled>Kaydet</button>
        </div>
      </article>`;
  }

  function ciz() {
    // menu.js'teki kategoriler (const olduğu için window'da değil, doğrudan erişilir)
    const tanimli = typeof KATEGORILER !== "undefined" ? KATEGORILER : [];
    const kategoriler = tanimli.concat(
      [...new Set(urunler.map((u) => u.kategori))].filter((k) => !tanimli.some((c) => c.id === k)).map((k) => ({ id: k, ad: k }))
    );
    $("#liste").innerHTML = kategoriler.map((k) => {
      const grup = urunler.filter((u) => u.kategori === k.id);
      return grup.length ? `<h2 class="a-kategori">${esc(k.ad)}</h2><div class="a-grid">${grup.map(kartHtml).join("")}</div>` : "";
    }).join("");
    urunler.forEach(fotoGoster);
  }

  async function fotoGoster(u) {
    const img = document.querySelector(`.a-kart[data-id="${u.id}"] img[data-foto]`);
    if (!img) return;
    if (!u.fotoSurum) { img.src = u.foto; return; }
    const k = `${u.id}_${u.fotoSurum}`;
    if (!fotoOnbellek[k]) {
      try {
        const f = await fs.getDoc(fs.doc(db, "foto", String(u.id)));
        if (f.exists()) fotoOnbellek[k] = f.data().veri;
      } catch (e) { /* yoksa eski görsel */ }
    }
    img.src = fotoOnbellek[k] || u.foto || "";
  }

  const urunBul = (el) => {
    const kart = el.closest(".a-kart");
    return { kart, u: urunler.find((x) => String(x.id) === kart.dataset.id) };
  };

  /* ---------- Düzenleme: değişince "Kaydet" açılır ---------- */
  $("#liste").addEventListener("input", (e) => {
    if (!e.target.matches("[data-alan]:not([type=file])")) return;
    const { kart } = urunBul(e.target);
    kart.classList.add("degisti");
    kart.querySelector("[data-kaydet]").disabled = false;
    kart.querySelector("[data-hata]").textContent = "";
  });

  $("#liste").addEventListener("click", async (e) => {
    /* Kaydet */
    const kaydetBtn = e.target.closest("[data-kaydet]");
    if (kaydetBtn) {
      const { kart, u } = urunBul(kaydetBtn);
      const ad = kart.querySelector('[data-alan="ad"]').value.trim();
      const fiyatStr = kart.querySelector('[data-alan="fiyat"]').value.trim();
      const aciklama = kart.querySelector('[data-alan="aciklama"]').value.trim();
      const hata = kart.querySelector("[data-hata]");
      if (!ad) { hata.textContent = "Ürün adı boş olamaz."; return; }
      const fiyat = fiyatStr === "" ? null : Number(fiyatStr);
      if (fiyat != null && (!Number.isFinite(fiyat) || fiyat < 0)) { hata.textContent = "Geçerli bir fiyat girin."; return; }
      const eski = { ...u };
      Object.assign(u, { ad, fiyat: fiyat == null ? null : Math.round(fiyat * 100) / 100, aciklama });
      kaydetBtn.disabled = true; kaydetBtn.textContent = "Kaydediliyor…";
      try {
        await kaydetHepsi();
        kart.classList.remove("degisti");
        bildir(`“${ad}” kaydedildi. Sitede güncellendi.`);
      } catch (err) {
        Object.assign(u, eski);
        hata.textContent = "Kaydedilemedi: " + (err.code === "permission-denied" ? "Bu hesabın yetkisi yok." : err.message);
        kaydetBtn.disabled = false;
      } finally {
        kaydetBtn.textContent = "Kaydet";
      }
      return;
    }

    /* Stok ON / OFF: anında kaydedilir */
    const tgl = e.target.closest("[data-stok]");
    if (tgl) {
      const { kart, u } = urunBul(tgl);
      const yeni = u.stokta === false; // kapalıysa açılacak
      u.stokta = yeni;
      tgl.disabled = true;
      try {
        await kaydetHepsi();
        tgl.classList.toggle("off", !yeni);
        tgl.setAttribute("aria-pressed", String(yeni));
        tgl.querySelector(".tgl-yazi").textContent = yeni ? "ON" : "OFF";
        const yazi = kart.querySelector(".a-stok-yazi");
        yazi.textContent = yeni ? "Stokta var" : "Stokta yok";
        yazi.className = "a-stok-yazi " + (yeni ? "var" : "yok");
        kart.classList.toggle("kapali", !yeni);
        bildir(`${u.ad}: ${yeni ? "stokta VAR (ON)" : "stokta YOK (OFF)"}`);
      } catch (err) {
        u.stokta = !yeni;
        bildir("Kaydedilemedi: " + (err.code === "permission-denied" ? "Bu hesabın yetkisi yok." : err.message), 5000);
      } finally {
        tgl.disabled = false;
      }
    }
  });

  /* ---------- Fotoğraf yükleme: telefonda bile küçültülür (800x600 JPEG) ---------- */
  $("#liste").addEventListener("change", async (e) => {
    if (!e.target.matches('[data-alan="foto"]')) return;
    const dosya = e.target.files && e.target.files[0];
    e.target.value = "";
    if (!dosya) return;
    if (!dosya.type.startsWith("image/")) { bildir("Lütfen bir fotoğraf seçin."); return; }
    const { kart, u } = urunBul(e.target);
    const alan = kart.querySelector(".a-foto");
    alan.classList.add("yukleniyor");
    try {
      const veri = await fotoKucult(dosya);
      const surum = Date.now();
      await fs.setDoc(fs.doc(db, "foto", String(u.id)), { veri, guncelleme: fs.serverTimestamp() });
      const eskiSurum = u.fotoSurum;
      u.fotoSurum = surum;
      try { await kaydetHepsi(); } catch (err) { u.fotoSurum = eskiSurum; throw err; }
      fotoOnbellek[`${u.id}_${surum}`] = veri;
      if (!alan.querySelector("img")) alan.querySelector(".a-emoji").outerHTML = `<img alt="" data-foto>`;
      alan.querySelector("img").src = veri;
      bildir(`“${u.ad}” fotoğrafı güncellendi.`);
    } catch (err) {
      bildir("Fotoğraf yüklenemedi: " + (err.code === "permission-denied" ? "Bu hesabın yetkisi yok." : err.message), 6000);
    } finally {
      alan.classList.remove("yukleniyor");
    }
  });
}

// Fotoğrafı ortadan 4:3 kırpıp 800x600'e küçültür; ~250 KB altına indirir
async function fotoKucult(dosya) {
  const url = URL.createObjectURL(dosya);
  try {
    const img = await new Promise((ok, hata) => {
      const i = new Image();
      i.onload = () => ok(i);
      i.onerror = () => hata(new Error("Fotoğraf okunamadı"));
      i.src = url;
    });
    const W = 800, H = 600;
    const oran = Math.max(W / img.naturalWidth, H / img.naturalHeight);
    const w = img.naturalWidth * oran, h = img.naturalHeight * oran;
    const c = document.createElement("canvas");
    c.width = W; c.height = H;
    const x = c.getContext("2d");
    x.imageSmoothingQuality = "high";
    x.drawImage(img, (W - w) / 2, (H - h) / 2, w, h);
    let kalite = 0.82, veri = c.toDataURL("image/jpeg", kalite);
    while (veri.length > 340000 && kalite > 0.45) { kalite -= 0.08; veri = c.toDataURL("image/jpeg", kalite); }
    return veri;
  } finally {
    URL.revokeObjectURL(url);
  }
}
