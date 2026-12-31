// Data produk (array PRODUK, fungsi slugify, cariProdukById) sekarang
// ada di data.js supaya bisa dipakai bareng sama produk.html. Pastikan
// data.js sudah di-include di index.html SEBELUM script.js ini.

// Nomor WhatsApp admin (dipakai semua fungsi order & tombol mengambang). Ganti nomor di sini saja.
const nomorWA = "6285119516679";

// Aman untuk dipakai di dalam atribut HTML (nama produk yang memuat tanda kutip tidak merusak tag)
function esc(s) {
  return String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
}

// Satu kartu produk (dipakai grid beranda, strip pinned, dan halaman kategori)
function kartuHtml(p) {
  const kelas = ["card", p.kategori, p.owner];
  if (p.sold) kelas.push("sold");
  if (p.hotItem) kelas.push("hot-item");
  if (p.limited) kelas.push("limited");
  if (p.new) kelas.push("new");

  const badges = [];
  if (p.badge) badges.push(`<span class="badge ${p.badge.class}">${p.badge.text}</span>`);
  if (p.limited && !p.badge) badges.push(`<span class="badge badge-limited">⭐ Limited</span>`);
  if (p.new) badges.push(`<span class="badge badge-new">NEW</span>`);
  const badgeHtml = badges.length ? `<div class="badge-stack">${badges.join('')}</div>` : "";

  return `
    <div class="${kelas.join(' ')}">
      <a class="img-container" href="produk.html?id=${encodeURIComponent(p.id)}">
        ${badgeHtml}
        <img src="${p.gambar}" alt="${esc(p.nama)}" loading="lazy" decoding="async">
      </a>
      <div class="card-body">
        <div class="title-wrap"><h4 onclick="this.classList.toggle('expanded')">${p.nama}</h4></div>
        <div class="card-footer">
          <div class="price-section">
            <span class="new-price">${p.harga}</span>
          </div>
          <a class="btn-detail" href="produk.html?id=${encodeURIComponent(p.id)}">Selengkapnya..</a>
        </div>
      </div>
    </div>`;
}

function isiGrid(list, pesanKosong) {
  const grid = document.getElementById('produkGrid');
  if (!grid) return;
  grid.innerHTML = list.length
    ? list.map(kartuHtml).join('')
    : `<p class="grid-kosong">${pesanKosong || 'Produk tidak ditemukan.'}</p>`;
  animasiKartu(grid);
}

// Animasi kartu: muncul pelan (naik + memudar masuk) sekali saja saat pertama
// terlihat di layar. Mati otomatis kalau HP memakai mode "kurangi animasi".
function animasiKartu(root) {
  if (!('IntersectionObserver' in window)) return;
  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const kartu = (root || document).querySelectorAll('.card:not(.reveal-done)');
  if (!kartu.length) return;

  if (!animasiKartu.io) {
    animasiKartu.io = new IntersectionObserver(entries => {
      let urutan = 0;
      entries.forEach(en => {
        if (!en.isIntersecting) return;
        const el = en.target;
        animasiKartu.io.unobserve(el);
        el.style.setProperty('--d', Math.min(urutan++, 8) * 60 + 'ms'); // muncul bergelombang
        el.classList.add('reveal-in');
        el.addEventListener('animationend', e => {
          if (e.target !== el) return;
          el.classList.remove('reveal', 'reveal-in'); // balik normal supaya efek hover tetap jalan
          el.style.removeProperty('--d');
        }, { once: true });
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -30px 0px' });
  }
  kartu.forEach(el => {
    el.classList.add('reveal', 'reveal-done');
    animasiKartu.io.observe(el);
  });
}

// ==========================================================
// BERANDA (index.html): Hot Items + Game/Kategori
// ==========================================================

// Hot Items: pakai produkId (slug nama produk di data.js) supaya gambar & link
// diambil otomatis dari produknya, atau isi gambar + href sendiri.
const HOT_ITEMS = [
  { nama: 'MC/Rekber', produkId: 'mc-rekber' },
  { nama: 'Akun FF', gambar: 'img/kategori/ff.webp', href: 'kategori.html?game=ff' },
  { nama: 'Req Livery', produkId: 'custom-design-livery' },
];

// Game/Kategori di beranda (urutan = urutan tampil)
const KATEGORI_BERANDA = [
  { game: 'ff',   nama: 'Free Fire',               gambar: 'img/kategori/ff.webp' },
  { game: 'cpm1', nama: 'Car Parking Multiplayer', gambar: 'img/kategori/cpm1.webp' },
  { game: 'jasa', nama: 'Jasa Lainnya',            gambar: 'img/kategori/jasa.webp' },
];

function hotItemHtml(h) {
  const p = h.produkId ? cariProdukById(h.produkId) : null;
  const href = h.href || (p ? `produk.html?id=${encodeURIComponent(p.id)}` : '#');
  const gambar = h.gambar || (p ? p.gambar : '');
  return `
    <a class="card hot-tile" href="${href}">
      <div class="img-container"><img src="${gambar}" alt="${esc(h.nama)}" loading="lazy" decoding="async" onerror="this.style.display='none'"></div>
      <div class="card-body"><h4>${esc(h.nama)}</h4></div>
    </a>`;
}

function kategoriHtml(k) {
  // Sisa = jumlah produk kategori ini yang belum sold
  const sisa = PRODUK.filter(p => gameOf(p) === k.game && !p.sold).length;
  return `
    <a class="card kat-card" href="kategori.html?game=${k.game}">
      <div class="img-container" data-game="${k.game}"><img src="${k.gambar}" alt="${esc(k.nama)}" loading="lazy" decoding="async" onerror="this.style.display='none'"></div>
      <div class="card-body">
        <h4>${esc(k.nama)}</h4>
        <span class="kat-sisa">Sisa: ${sisa}</span>
      </div>
    </a>`;
}

function renderBeranda() {
  const hot = document.getElementById('hotGrid');
  if (!hot) return; // bukan halaman beranda
  hot.innerHTML = HOT_ITEMS.map(hotItemHtml).join('');
  const kat = document.getElementById('kategoriGrid');
  if (kat) kat.innerHTML = KATEGORI_BERANDA.map(kategoriHtml).join('');
  const hasil = document.getElementById('produkGrid');
  if (hasil) hasil.innerHTML = ''; // grid ini cuma dipakai untuk hasil pencarian
  animasiKartu(hot);
  animasiKartu(kat);
}

// ==========================================================
// HALAMAN KATEGORI (kategori.html): semua produk sesuai kategori
// ==========================================================
function renderKategori() {
  const judul = document.getElementById('kategoriJudul');
  if (!judul) return; // bukan halaman kategori
  const game = new URLSearchParams(window.location.search).get('game');

  if (!GAME_LABEL[game]) {
    judul.textContent = 'Kategori Tidak Ditemukan';
    isiGrid([], 'Kategori yang kamu cari tidak ada.');
    return;
  }
  judul.textContent = GAME_LABEL[game];
  document.title = `${GAME_LABEL[game]} - ZIMM STORE`;
  const semua = PRODUK.filter(p => gameOf(p) === game);
  if (game === 'cpm1') {
    renderCpm1(semua);
    return;
  }
  isiGrid(
    semua.filter(p => !p.sold),
    'Produk segera hadir. Hubungi admin untuk info lebih lanjut.'
  );
  renderTerjualKategori(semua.filter(p => p.sold));
}

// Khusus CPM 1: kotak filter Jasa / Livery di bagian atas
function renderCpm1(semua) {
  const grid = document.getElementById('produkGrid');
  const pilihan = [['jasa', 'Jasa'], ['livery', 'Livery']];
  // Produk dengan kategori lain tetap bisa dibuka, tidak hilang
  const utama = p => p.kategori === 'jasa' || p.kategori === 'livery';
  if (semua.some(p => !utama(p))) pilihan.push(['lainnya', 'Lainnya']);

  const bar = document.createElement('div');
  bar.style.cssText = 'display:flex;justify-content:center;gap:10px;margin:0 0 16px;';
  bar.innerHTML = pilihan.map(([k, nama]) =>
    `<button type="button" class="filter-btn" data-filter="${k}">${nama}</button>`).join('');
  grid.insertAdjacentElement('beforebegin', bar);

  function pilih(k) {
    bar.querySelectorAll('button').forEach(btn => {
      const aktif = btn.dataset.filter === k;
      btn.classList.toggle('active', aktif);
      btn.setAttribute('aria-pressed', aktif);
    });
    const list = semua.filter(p => k === 'lainnya' ? !utama(p) : p.kategori === k);
    isiGrid(list.filter(p => !p.sold), 'Produk segera hadir. Hubungi admin untuk info lebih lanjut.');
    renderTerjualKategori(list.filter(p => p.sold));
    // Ingat pilihan di alamat halaman, supaya tombol Kembali membuka filter yang sama
    const url = new URL(window.location.href);
    url.searchParams.set('filter', k);
    window.history.replaceState(window.history.state, '', url);
  }
  bar.addEventListener('click', e => {
    const btn = e.target.closest('button');
    if (btn) pilih(btn.dataset.filter);
  });

  const awal = new URLSearchParams(window.location.search).get('filter');
  pilih(pilihan.some(([k]) => k === awal) ? awal : 'jasa');
}

// Bagian "Produk Terjual" (judul di tengah) di bawah produk tersedia.
// Dibuat otomatis oleh JS, jadi kategori.html tidak perlu diubah.
function renderTerjualKategori(list) {
  const grid = document.getElementById('produkGrid');
  if (!grid) return;
  let wrap = document.getElementById('soldWrap');
  if (!list.length) { if (wrap) wrap.style.display = 'none'; return; }
  if (!wrap) {
    wrap = document.createElement('section');
    wrap.id = 'soldWrap';
    wrap.className = 'sold-wrap';
    grid.insertAdjacentElement('afterend', wrap);
  }
  wrap.innerHTML = '<h3 class="pinned-title">Produk Terjual</h3><div class="produk-grid" id="soldGrid"></div>';
  wrap.style.display = '';
  const soldGrid = document.getElementById('soldGrid');
  soldGrid.innerHTML = list.map(kartuHtml).join('');
  animasiKartu(soldGrid);
}

// ==========================================================
// HALAMAN DETAIL PRODUK (produk.html)
// ==========================================================

const LABEL_KATEGORI = { livery: "Livery", jasa: "Jasa" };
const URL_ATURAN = "https://zimmstores.my.id/aturan.html";

function renderProdukDetail() {
  const root = document.getElementById('produkDetailRoot');
  if (!root) return; // bukan halaman produk.html

  const params = new URLSearchParams(window.location.search);
  const id = params.get('id');
  const p = id ? cariProdukById(id) : null;

  if (!p) {
    root.innerHTML = `
      <div class="produk-detail-deskripsi" style="text-align:center;">
        <h3>Produk Tidak Ditemukan</h3>
        <p>Produk yang kamu cari mungkin sudah tidak tersedia atau link-nya salah.</p>
      </div>`;
    return;
  }

  document.title = `${p.nama} - ZIMM STORE`;

  // Kumpulkan foto: gambar utama + galeri tambahan (kalau ada)
  const fotoList = [p.gambar, ...(p.galeri || [])];
  const slidesHtml = fotoList.map((src, i) => `
    <div class="swiper-slide${p.sold ? ' sold-slide' : ''}"><img src="${src}" alt="${esc(p.nama)}"${i === 0 ? ' fetchpriority="high"' : ' loading="lazy"'}${p.sold ? '' : ' class="clickable-img"'}></div>
  `).join('');

  const kategoriBadge = LABEL_KATEGORI[p.kategori]
    ? `<span class="badge badge-kategori">${LABEL_KATEGORI[p.kategori]}</span>` : "";
  const extraBadges = [];
  if (p.badge) extraBadges.push(`<span class="badge ${p.badge.class}">${p.badge.text}</span>`);
  if (p.limited && !p.badge) extraBadges.push(`<span class="badge badge-limited">⭐ Limited</span>`);
  if (p.new) extraBadges.push(`<span class="badge badge-new">NEW</span>`);

  const status = p.status || "⚡ PROSES SATSET";
  const oldPriceHtml = p.hargaLama ? `<span class="old-price">${p.hargaLama}</span>` : "";
  const deskripsi = p.deskripsi || deskripsiDefault(p);

  // Jasa otomatis pakai orderJasa, stock akun FF pakai orderAkunFF, livery pakai order
  const akunFF = p.kategori === "akun" && gameOf(p) === "ff";
  const orderFn = p.orderFn || (p.kategori === "jasa" ? "orderJasa" : akunFF ? "orderAkunFF" : "order");
  // ID produk = nama file gambar tanpa folder & ekstensi (contoh: img/produk/FF003.jpg -> FF003)
  const idProduk = (p.gambar || "").split("/").pop().replace(/\.[^.]+$/, "");
  const orderNama = esc((p.orderNama || p.nama).replace(/'/g, "\\'"));
  const btnOrderText = p.sold ? "SOLD OUT"
    : p.closed ? "Antrian Full"
    : (p.btnText || "Order Sekarang");
  const btnOrderHtml = (p.sold || p.closed)
    ? `<button class="btn-order ${p.sold ? 'sold-btn' : 'closed-btn'}" disabled>${btnOrderText}</button>`
    : `<button class="btn-order" onclick="${orderFn}('${orderNama}', this, '${idProduk}')">${btnOrderText}</button>`;

  // Pengingat zoom (hanya kalau produk belum sold, karena sold tidak bisa di-zoom)
  const zoomHintHtml = p.sold ? "" : `
        <div class="zoom-hint" aria-hidden="true">
          <div class="zoom-hint-layar"></div>
          <span class="zoom-hint-teks">Tekan Gambar Untuk Zoom</span>
        </div>`;

  root.innerHTML = `
    <div class="produk-galeri ${fotoList.length <= 1 ? 'satu-foto' : ''}">
      <div class="swiper produkSwiper">
        <div class="swiper-wrapper">${slidesHtml}</div>
        <div class="swiper-pagination"></div>
      </div>${zoomHintHtml}
    </div>

    <div class="produk-detail-badge">${kategoriBadge}${extraBadges.join('')}</div>

    <h1 class="produk-detail-nama">${p.nama}</h1>
    <p class="produk-detail-status">${status}</p>

    <div class="produk-detail-harga">
      ${oldPriceHtml}
      <span class="new-price">${p.harga}</span>
    </div>

    <div class="produk-detail-deskripsi">
      <h3>Deskripsi</h3>
      <p>${deskripsi}</p>
    </div>

    <div class="produk-detail-actions">
      ${btnOrderHtml}
      <div class="produk-detail-row">
        <a class="btn-aturan" href="${URL_ATURAN}" target="_blank" rel="noopener">📋 Peraturan Order!</a>
        <button class="btn-share" onclick="shareProduk('${esc(p.nama.replace(/'/g, "\\'"))}')">🔗 Share</button>
      </div>
    </div>
  `;

  // Inisialisasi galeri swiper (kalau foto cuma 1, tetap aman, cuma gak ada dot aktif ganda)
  if (typeof Swiper !== 'undefined') {
    new Swiper(".produkSwiper", {
      slidesPerView: 1,
      loop: fotoList.length > 1,
      pagination: { el: ".swiper-pagination", clickable: true },
    });
  }

  // Pengingat "Tekan Gambar Untuk Zoom": muncul saat area gambar disentuh / digeser.
  // Kalau animasinya masih jalan, sentuhan berikutnya tidak mengulang dari awal.
  const galeri = root.querySelector('.produk-galeri');
  const hint = galeri && galeri.querySelector('.zoom-hint');
  if (hint) {
    const teks = hint.querySelector('.zoom-hint-teks');
    galeri.addEventListener('pointerdown', () => {
      if (hint.classList.contains('tampil')) return;
      hint.classList.add('tampil');
    });
    teks.addEventListener('animationend', () => hint.classList.remove('tampil'));
  }

  renderProdukRelated(p);
}

// Acak urutan array pakai algoritma Fisher-Yates (gak ngubah array aslinya)
function acakArray(arr) {
  const hasil = [...arr];
  for (let i = hasil.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [hasil[i], hasil[j]] = [hasil[j], hasil[i]];
  }
  return hasil;
}

// Render produk lain dengan kategori sama (kecuali produk ini sendiri & yang sold out)
function renderProdukRelated(produkSekarang) {
  const wrap = document.getElementById('produkRelatedWrap');
  const grid = document.getElementById('produkRelatedGrid');
  if (!wrap || !grid) return;

  const kandidat = PRODUK.filter(p =>
    gameOf(p) === gameOf(produkSekarang) &&
    p.id !== produkSekarang.id &&
    !p.sold
  );
  const related = acakArray(kandidat).slice(0, 6);

  if (related.length === 0) return;

  grid.innerHTML = related.map(p => {
    return `
    <div class="card ${p.kategori} ${p.owner}">
      <a class="img-container" href="produk.html?id=${encodeURIComponent(p.id)}">
        <img src="${p.gambar}" alt="${esc(p.nama)}" loading="lazy" decoding="async">
      </a>
      <div class="card-body">
        <div class="title-wrap"><h4>${p.nama}</h4></div>
        <div class="card-footer">
          <div class="price-section">
            <span class="new-price">${p.harga}</span>
          </div>
          <a class="btn-detail" href="produk.html?id=${encodeURIComponent(p.id)}">Selengkapnya..</a>
        </div>
      </div>
    </div>`;
  }).join('');

  wrap.style.display = "";
  animasiKartu(grid);
}

// Fungsi Share: pakai Web Share API kalau didukung (HP), fallback copy link
function shareProduk(namaProduk) {
  const url = window.location.href;
  if (navigator.share) {
    navigator.share({ title: `${namaProduk} - ZIMM STORE`, url }).catch(() => {});
    return;
  }
  if (!navigator.clipboard) return;
  navigator.clipboard.writeText(url).then(() => {
    const toast = document.getElementById('toastShare');
    if (!toast) return;
    toast.classList.add('show');
    setTimeout(() => toast.classList.remove('show'), 2000);
  });
}

// Tampilan skeleton sementara sebelum renderProduk() selesai jalan
function renderSkeleton(jumlah = 6) {
  const grid = document.getElementById('produkGrid');
  if (!grid || document.getElementById('hotGrid')) return; // beranda tidak punya grid produk
  grid.innerHTML = Array.from({ length: jumlah }).map(() => `
    <div class="skeleton-card">
      <div class="skeleton-img"></div>
      <div class="skeleton-body">
        <div class="skeleton-line w-70"></div>
        <div class="skeleton-line w-40"></div>
        <div class="skeleton-line w-40"></div>
        <div class="skeleton-line h-btn"></div>
      </div>
    </div>
  `).join('');
}

// Tampilkan skeleton dulu begitu script ini dieksekusi (DOM .produk-grid
// sudah ada di HTML pada titik ini), biar tidak blank sebelum produk dirender.
renderSkeleton();

// Dijalankan begitu HTML siap (DOMContentLoaded), BUKAN window.onload: onload baru jalan
// setelah SEMUA gambar selesai diunduh, jadi produk & slider baru muncul belakangan.
function mulaiHalaman() {
  let swiperUtama = null; // slider utama (dipakai juga buat tap slide samar)

  // -1. Render produk dari data PRODUK di atas (harus paling awal,
  // biar fitur zoom & filter di bawah ini kebagian elemen yang baru dibuat)
  renderBeranda();
  renderKategori();

  // -1b. Kalau ini halaman produk.html, render detail produknya
  renderProdukDetail();

  // 1. Inisialisasi Swiper Slider
  // Slider utama cuma ada di beranda; di halaman lain (produk, kategori, dll) dilewati
  if (typeof Swiper !== 'undefined' && document.querySelector('.mySwiper .swiper-wrapper')) {
    const wrapperUtama = document.querySelector('.mySwiper .swiper-wrapper');
    const dotsUtama = document.querySelector('.mySwiper .swiper-pagination');
    const slideAsli = Array.from(wrapperUtama.children);
    const jumlahAsli = slideAsli.length;

    // Swiper mode loop + slidesPerView:'auto' butuh slide yang cukup banyak
    // (kalau cuma 3 loop-nya rusak). Jadi slide digandakan sampai minimal 6,
    // sama seperti slider kategori. Salinan ditandai .slide-klon supaya
    // tidak ikut dihitung di zoom ("1 dari 3").
    while (wrapperUtama.children.length < 6 && jumlahAsli > 1) {
      slideAsli.forEach(s => {
        const c = s.cloneNode(true);
        c.classList.add('slide-klon');
        wrapperUtama.appendChild(c);
      });
    }

    const totalSlide = wrapperUtama.children.length; // sudah termasuk salinan, belum termasuk duplikat internal Swiper

    swiperUtama = new Swiper(".mySwiper", {
      slidesPerView: 'auto',
      centeredSlides: true,
      spaceBetween: -6,         // rapat ke slide tengah (negatif = makin menempel)
      loop: true,
      speed: 600,
      autoplay: {
        delay: 4000,
        disableOnInteraction: false,
      },
    });

    // Titik pagination dibuat manual: tetap sebanyak slide asli (3), bukan 6
    if (dotsUtama) {
      // Kelas bawaan Swiper yang memosisikan titik di tengah bawah (biasanya ditambah
      // otomatis oleh modul pagination, tapi sekarang titiknya dibuat manual)
      dotsUtama.classList.add('swiper-pagination-bullets', 'swiper-pagination-horizontal');
      dotsUtama.innerHTML = slideAsli.map(() => '<span class="swiper-pagination-bullet"></span>').join('');
      const dots = Array.from(dotsUtama.children);
      const updateDots = () => {
        const aktif = swiperUtama.realIndex % jumlahAsli;
        dots.forEach((d, i) => d.classList.toggle('swiper-pagination-bullet-active', i === aktif));
      };
      swiperUtama.on('slideChange', updateDots);
      updateDots();
      dots.forEach((d, i) => d.addEventListener('click', () => {
        let selisih = ((i - swiperUtama.realIndex) % jumlahAsli + jumlahAsli) % jumlahAsli;
        if (selisih > jumlahAsli / 2) selisih -= jumlahAsli;
        swiperUtama.slideToLoop((swiperUtama.realIndex + selisih + totalSlide) % totalSlide);
      }));
    }
  }

  // 2. Fitur Zoom Gambar (Lightbox) ala Facebook — full screen, tombol X,
  // keterangan "1 dari 2", swipe antar gambar, pinch-zoom + pan
  const overlay = document.getElementById('imageOverlay');
  const zoomedImg = document.getElementById('zoomedImage');
  const overlayCloseBtn = document.getElementById('overlayCloseBtn');
  const overlayCounter = document.getElementById('overlayCounter');
  const clickableImgs = document.querySelectorAll('.clickable-img');

  if (overlay && zoomedImg) {
    let scale = 1, panX = 0, panY = 0;
    let startDistance = 0, startScale = 1;
    let panStartX = 0, panStartY = 0;
    let lastTapTime = 0;
    let mode = null; // null | 'pinch' | 'pan' | 'swipe' | 'none' — cuma 1 mode aktif per gesture
    let swipeStartX = 0, swipeCurrentX = 0;
    let sedangGesture = false; // true saat/baru selesai gesture, cegah overlay ke-anggap "tap nutup"
    let rafPending = false;
    let isAnimating = false; // true selagi animasi pindah gambar jalan, biar gak nyerempet gesture lain
    let paksaSelesaikanAnimasi = null; // fungsi buat langsung "loncat" ke hasil akhir animasi yang lagi jalan (dipanggil kalau gesture baru masuk sebelum animasi kelar sendiri)

    let zoomGroup = [];  // daftar src gambar dalam 1 galeri/slider yang sama
    let zoomIndex = 0;   // index gambar yang lagi dibuka
    let baseW = 0, baseH = 0; // ukuran gambar asli (sebelum di-scale), buat hitung batas geser

    // Lapisan preview gambar tetangga (sebelum/sesudah) yang ngikutin jari real-time
    // pas swipe, biar keliatan 2 gambar geser bareng kayak Facebook Marketplace.
    let previewWrap = null, previewImg = null, previewArah = null, previewIndex = null;

    function buatOrUpdatePreview(arah) {
      if (zoomGroup.length <= 1) return;
      let idx = arah === 'left' ? zoomIndex + 1 : zoomIndex - 1;
      if (idx < 0) idx = zoomGroup.length - 1;
      if (idx >= zoomGroup.length) idx = 0;

      if (previewWrap && previewArah === arah) return; // udah ada & arah sama

      if (previewWrap) previewWrap.remove(); // arah ganti di tengah drag, buang yang lama

      previewArah = arah;
      previewIndex = idx;
      previewWrap = document.createElement('div');
      previewWrap.style.cssText = 'position:fixed; top:0; left:0; right:0; bottom:0; width:100%; height:100%; display:flex; align-items:center; justify-content:center; pointer-events:none; z-index:1;';
      previewImg = document.createElement('img');
      previewImg.src = zoomGroup[idx];
      previewImg.style.cssText = 'max-width:100%; max-height:100%;';
      previewWrap.style.transition = 'none';
      previewWrap.appendChild(previewImg);
      overlay.appendChild(previewWrap);
    }

    function updatePreviewPosisi(swipeX) {
      if (!previewWrap) return;
      const offset = previewArah === 'left' ? window.innerWidth : -window.innerWidth;
      previewWrap.style.transform = `translateX(${offset + swipeX}px)`;
    }

    function buangPreview() {
      if (previewWrap) previewWrap.remove();
      previewWrap = null; previewImg = null; previewArah = null; previewIndex = null;
    }

    function updateBaseSize() {
      baseW = zoomedImg.offsetWidth;
      baseH = zoomedImg.offsetHeight;
    }
    zoomedImg.addEventListener('load', updateBaseSize);
    window.addEventListener('resize', updateBaseSize);

    // Cegah gambar ditarik ngelewatin batas layar (nyisain area kosong item di pinggir)
    function batasiPan() {
      const maxPanX = Math.max(0, (baseW * scale - window.innerWidth) / 2);
      const maxPanY = Math.max(0, (baseH * scale - window.innerHeight) / 2);
      panX = Math.min(maxPanX, Math.max(-maxPanX, panX));
      panY = Math.min(maxPanY, Math.max(-maxPanY, panY));
    }

    function terapkanTransform(halus) {
      batasiPan();
      zoomedImg.style.transition = halus ? 'transform 0.25s ease' : 'none';
      zoomedImg.style.transform = `translate(${panX}px, ${panY}px) scale(${scale})`;
    }

    // Batasi update transform maksimal 1x per frame biar gesture gak "stuck"/patah-patah
    function terapkanTransformHalus() {
      if (rafPending) return;
      rafPending = true;
      requestAnimationFrame(() => {
        terapkanTransform(false);
        rafPending = false;
      });
    }

    function resetZoom() {
      scale = 1; panX = 0; panY = 0;
      terapkanTransform(false);
    }

    function updateCounter() {
      if (!overlayCounter) return;
      overlayCounter.textContent = zoomGroup.length > 0 ? `${zoomIndex + 1} dari ${zoomGroup.length}` : '';
    }

    // Ambil semua gambar "clickable-img" yang satu slider/galeri sama kayak gambar yang diklik
    // (skip slide duplikat yang dibuat Swiper buat loop, biar hitungan "1 dari 2" gak kacau)
    function ambilGrupGambar(img) {
      const container = img.closest('.swiper') || img.parentElement;
      if (!container) return [img.src];
      const slides = container.querySelectorAll('.swiper-slide:not(.swiper-slide-duplicate):not(.slide-klon) .clickable-img');
      const imgs = slides.length ? Array.from(slides) : Array.from(container.querySelectorAll('.clickable-img'));
      return imgs.length ? imgs.map(i => i.src) : [img.src];
    }

    function bukaZoom(group, index) {
      zoomGroup = group;
      zoomIndex = index;
      mode = null;
      isAnimating = false;
      buangPreview();
      overlay.style.display = 'flex';
      zoomedImg.style.transition = 'none';
      zoomedImg.style.opacity = '1';
      zoomedImg.src = zoomGroup[zoomIndex];
      updateBaseSize();
      resetZoom();
      updateCounter();
      document.body.classList.add('zoom-lock'); // kunci scroll halaman biar gesture jari gak direbut browser
      // Tambah history dummy agar tombol back HP bisa digunakan untuk menutup
      window.history.pushState({ viewing: true }, "Viewing Image", "#viewing-image");
    }

    function tutupZoom() {
      overlay.style.display = 'none';
      resetZoom();
      buangPreview();
      document.body.classList.remove('zoom-lock');
      if (window.location.hash === "#viewing-image") {
        window.history.back();
      }
    }

    // Pindah ke gambar berikutnya/sebelumnya dalam galeri yang sama, dengan animasi slide.
    // Kalau dipanggil pas lagi drag (preview udah ada & posisinya lagi ngikutin jari),
    // animasi ini nerusin dari situ. Kalau dipanggil dari keyboard (belum ada drag
    // sama sekali), preview dibikin dulu dari posisi diam di luar layar.
    function pindahGambar(arah) { // arah: 'left' (next) atau 'right' (prev)
      if (isAnimating) return;

      if (zoomGroup.length <= 1) {
        // Cuma 1 foto: gak ada tempat dituju, balikin posisi aja
        zoomedImg.style.transition = 'transform 0.2s ease';
        zoomedImg.style.transform = 'translateX(0px)';
        return;
      }

      isAnimating = true;
      const durasi = 220; // ms

      if (!previewWrap || previewArah !== arah) {
        buatOrUpdatePreview(arah);
        const jarakAwalMasuk = arah === 'left' ? window.innerWidth : -window.innerWidth;
        previewWrap.style.transform = `translateX(${jarakAwalMasuk}px)`;
        void previewWrap.offsetWidth; // paksa reflow biar transisi berikut beneran jalan
      }

      // Keduanya digeser BERBARENGAN dalam 1 gerakan yang sama (nerusin dari posisi
      // sekarang kalau ini kelanjutan drag): gambar lama keluar, gambar baru masuk.
      const jarakKeluar = arah === 'left' ? -window.innerWidth : window.innerWidth;
      zoomedImg.style.transition = `transform ${durasi}ms ease`;
      previewWrap.style.transition = `transform ${durasi}ms ease`;
      zoomedImg.style.transform = `translateX(${jarakKeluar}px)`;
      previewWrap.style.transform = 'translateX(0px)';

      const newIndex = previewIndex;
      function selesaikan() {
        zoomIndex = newIndex;
        zoomedImg.src = zoomGroup[zoomIndex];
        updateBaseSize();
        updateCounter();
        scale = 1; panX = 0; panY = 0;

        // Tuker: gambar utama balik ke tengah (posisinya udah sama persis
        // dengan lapisan preview yang barusan selesai geser), lalu preview
        // dihapus — perpindahannya gak kelihatan sama sekali.
        zoomedImg.style.transition = 'none';
        zoomedImg.style.transform = 'translateX(0px)';
        buangPreview();
        isAnimating = false;
        paksaSelesaikanAnimasi = null;
      }

      const timeoutId = setTimeout(selesaikan, durasi);
      // Kalau ada gesture baru masuk sebelum durasi ini kelar (geser cepat
      // beruntun), animasi ini langsung "diloncatin" ke hasil akhir alih-alih
      // gesture barunya diabaikan/nunggu — biar swipe cepat gak kerasa macet.
      paksaSelesaikanAnimasi = function() {
        clearTimeout(timeoutId);
        selesaikan();
      };
    }

    // Batal geser (jari dilepas tapi belum lewat ambang batas): gambar utama &
    // preview sama-sama balik ke posisi istirahat masing-masing, lalu preview dibuang.
    function batalkanSwipe() {
      if (!previewWrap) {
        zoomedImg.style.transition = 'transform 0.2s ease';
        zoomedImg.style.transform = 'translateX(0px)';
        return;
      }
      isAnimating = true;
      const durasi = 200;
      const offsetIstirahat = previewArah === 'left' ? window.innerWidth : -window.innerWidth;
      zoomedImg.style.transition = `transform ${durasi}ms ease`;
      previewWrap.style.transition = `transform ${durasi}ms ease`;
      zoomedImg.style.transform = 'translateX(0px)';
      previewWrap.style.transform = `translateX(${offsetIstirahat}px)`;

      function selesaikan() {
        buangPreview();
        isAnimating = false;
        paksaSelesaikanAnimasi = null;
      }

      const timeoutId = setTimeout(selesaikan, durasi);
      paksaSelesaikanAnimasi = function() {
        clearTimeout(timeoutId);
        selesaikan();
      };
    }

    function toggleDoubleTapZoom() {
      if (scale === 1) {
        scale = 2.5;
      } else {
        scale = 1; panX = 0; panY = 0;
      }
      terapkanTransform(true); // animasi halus khusus double-tap
    }

    function jarakDuaJari(t1, t2) {
      const dx = t1.clientX - t2.clientX;
      const dy = t1.clientY - t2.clientY;
      return Math.sqrt(dx * dx + dy * dy);
    }

    // Buka zoom saat gambar (produk/slider/apapun) diklik
    clickableImgs.forEach(img => {
      img.addEventListener('click', () => {
        // Tap slide samar di slider utama = geser ke tengah dulu, bukan buka zoom
        const slideEl = img.closest('.mySwiper .swiper-slide');
        if (slideEl && swiperUtama && !slideEl.classList.contains('swiper-slide-active')) {
          swiperUtama.slideTo(Array.from(swiperUtama.slides).indexOf(slideEl));
          return;
        }
        const group = ambilGrupGambar(img);
        const idx = group.indexOf(img.src);
        bukaZoom(group, idx === -1 ? 0 : idx);
      });
    });

    // Tombol X buat nutup
    if (overlayCloseBtn) {
      overlayCloseBtn.addEventListener('click', tutupZoom);
    }

    // Menutup HANYA kalau menyentuh area luar gambar (backdrop), bukan gambarnya, dan bukan abis gesture
    overlay.addEventListener('click', (e) => {
      if (sedangGesture) return;
      if (e.target === overlay) {
        tutupZoom();
      }
    });

    // Menangani tombol "Kembali" di HP/Browser untuk menutup zoom
    window.onpopstate = function() {
      overlay.style.display = 'none';
      resetZoom();
      document.body.classList.remove('zoom-lock');
    };

    // Double-click (desktop) untuk toggle zoom
    zoomedImg.addEventListener('dblclick', (e) => {
      e.preventDefault();
      toggleDoubleTapZoom();
    });

    // Double-tap (HP) untuk toggle zoom — cukup kena gambarnya biar akurat.
    // Dicek belum ada gerakan jari (mode masih null) biar gak ketuker sama swipe/pan.
    zoomedImg.addEventListener('touchend', (e) => {
      if (mode !== null) return;
      const sekarang = Date.now();
      if (sekarang - lastTapTime < 300 && e.touches.length === 0) {
        e.preventDefault();
        toggleDoubleTapZoom();
      }
      lastTapTime = sekarang;
    });

    // Gesture jari: pinch-zoom (2 jari), pan saat sudah zoom (1 jari),
    // atau swipe ganti gambar (1 jari, saat belum di-zoom & galeri > 1 foto).
    // Mode BARU ditentukan pas ada gerakan beneran (di touchmove), bukan
    // langsung pas jari nyentuh layar — biar tap/double-tap gak ketuker jadi swipe.
    // Dipasang di OVERLAY (bukan cuma gambar) karena saat pinch, jari sering
    // jatuh di luar batas gambar (area backdrop hitam)
    overlay.addEventListener('touchstart', (e) => {
      if (isAnimating && paksaSelesaikanAnimasi) {
        // Jari nyentuh layar lagi pas animasi pindah gambar sebelumnya masih
        // jalan (geser cepat beruntun). Daripada gesture baru ini diabaikan
        // sampai animasi lama kelar sendiri (kerasa "macet"/gak kegeser),
        // animasi lama langsung diselesaikan SEKARANG (loncat ke hasil akhir),
        // baru gesture baru ini diproses seperti biasa di bawah — mode dan
        // titik awal selalu diset ulang bersih, gak ada state basi kebawa.
        paksaSelesaikanAnimasi();
      }
      if (e.touches.length === 2) {
        e.preventDefault();
        mode = 'pinch';
        sedangGesture = true;
        startDistance = jarakDuaJari(e.touches[0], e.touches[1]);
        startScale = scale;
      } else if (e.touches.length === 1) {
        // Belum tentuin mode dulu — cuma nyimpen titik awal.
        // Mode baru di-set di touchmove kalau jarinya beneran gerak.
        mode = null;
        panStartX = e.touches[0].clientX - panX;
        panStartY = e.touches[0].clientY - panY;
        swipeStartX = e.touches[0].clientX;
        swipeCurrentX = 0;
      }
    }, { passive: false });

    overlay.addEventListener('touchmove', (e) => {
      if (mode === 'pinch' && e.touches.length === 2) {
        e.preventDefault();
        const jarakSekarang = jarakDuaJari(e.touches[0], e.touches[1]);
        scale = Math.min(Math.max(startScale * (jarakSekarang / startDistance), 1), 4);
        terapkanTransformHalus();
        return;
      }

      if (e.touches.length !== 1) return;

      // Baru putuskan mode di sini, begitu ada gerakan pertama
      if (mode === null) {
        if (scale > 1) {
          mode = 'pan';
        } else if (zoomGroup.length > 1) {
          mode = 'swipe';
          zoomedImg.style.transition = 'none';
        } else {
          mode = 'none'; // gak ada apa-apa buat digeser, diemin aja
        }
        sedangGesture = true;
      }

      if (mode === 'pan') {
        e.preventDefault();
        panX = e.touches[0].clientX - panStartX;
        panY = e.touches[0].clientY - panStartY;
        terapkanTransformHalus();
      } else if (mode === 'swipe') {
        e.preventDefault();
        swipeCurrentX = e.touches[0].clientX - swipeStartX;
        if (!rafPending) {
          rafPending = true;
          requestAnimationFrame(() => {
            rafPending = false;
            // Kalau pas frame ini kesampaian jalan, jarinya udah keburu diangkat
            // dan touchend sudah mulai animasi/reset duluan (mode udah bukan
            // 'swipe' lagi) — update basi ini harus dibuang, jangan dipakai,
            // soalnya bisa nimpa transform yang lagi dianimasikan touchend
            // (efeknya: gambar keliatan ketarik balik/geser sendiri tiba-tiba).
            if (mode !== 'swipe') return;
            zoomedImg.style.transform = `translateX(${swipeCurrentX}px)`;
            if (swipeCurrentX !== 0) {
              const arahSekarang = swipeCurrentX < 0 ? 'left' : 'right';
              buatOrUpdatePreview(arahSekarang);
              updatePreviewPosisi(swipeCurrentX);
            }
          });
        }
      }
    }, { passive: false });

    overlay.addEventListener('touchend', (e) => {
      if (mode === 'swipe' && e.touches.length === 0) {
        const ambangBatas = 60; // jarak minimal (px) biar dianggap swipe, bukan tap
        if (swipeCurrentX <= -ambangBatas) {
          pindahGambar('left');
        } else if (swipeCurrentX >= ambangBatas) {
          pindahGambar('right');
        } else {
          batalkanSwipe();
        }
        swipeCurrentX = 0;
      }

      if (e.touches.length === 0) {
        mode = null;
        if (scale < 1) { scale = 1; panX = 0; panY = 0; terapkanTransform(true); }
        // Jeda dikit sebelum overlay bisa di-tap nutup lagi,
        // biar ujung gesture barusan gak ke-anggap tap nutup
        setTimeout(() => { sedangGesture = false; }, 200);
      } else if (e.touches.length < 2) {
        // Salah satu dari 2 jari pinch diangkat duluan
        mode = null;
      }
    });

    // Zoom manual pakai scroll wheel (desktop)
    zoomedImg.addEventListener('wheel', (e) => {
      e.preventDefault();
      scale = Math.min(Math.max(scale + (e.deltaY > 0 ? -0.2 : 0.2), 1), 4);
      if (scale === 1) { panX = 0; panY = 0; }
      terapkanTransformHalus();
    });

    // Panah kiri/kanan (desktop) buat pindah gambar dalam galeri
    document.addEventListener('keydown', (e) => {
      if (overlay.style.display !== 'flex') return;
      if (e.key === 'Escape') tutupZoom();
      if (scale > 1) return; // lagi di-zoom, panah dipakai browser default aja
      if (e.key === 'ArrowRight') pindahGambar('left');
      if (e.key === 'ArrowLeft') pindahGambar('right');
    });
  }
} // <-- Penutup mulaiHalaman sekarang di sini, semua variabel aman.

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', mulaiHalaman);
} else {
  mulaiHalaman();
}

// 3. Fungsi Order via WhatsApp
function order(nama, element) {
  if (element && element.closest('.card.sold')) {
    return; // Produk sold out, order dibatalkan
  }
  const pesan = `*Halo Zimm Store Aku Ingin Memesan Stock Livery*\n*Nama (In-Game):*\n*UID CPM 1:*\n*Pesanan: ${nama}*`;

  window.open(`https://wa.me/${nomorWA}?text=${encodeURIComponent(pesan)}`, '_blank');
}

// 3a. Order khusus Stock Akun Free Fire
function orderAkunFF(nama, element, idProduk) {
  if (element && element.closest('.card.sold')) {
    return; // Produk sold out, order dibatalkan
  }
  // idProduk = kode produk dari nama file gambar (misal FF001 / FF012)
  const pesan = `Halo min.. aku mau angkut ${idProduk || nama}`;

  window.open(`https://wa.me/${nomorWA}?text=${encodeURIComponent(pesan)}`, '_blank');
}

// 3b. Fungsi Order khusus Custom Design Livery (dengan referensi desain)
function orderCustomDesign(nama, element) {
  if (element && element.closest('.card.sold')) {
    return; // Produk sold out, order dibatalkan
  }
  const pesan = `*Halo Zimm Store Aku Ingin Membuat Design Livery*\n*Nama (In-game):*\n*UID CPM 1:*\n*Pesanan: ${nama}*\n\n*Berikan Contoh/Referensi Desain Livery Yang Diinginkan Serta Kirimkan Juga Screenshot Pada Bagian Multiplayer CPM 1`;

  window.open(`https://wa.me/${nomorWA}?text=${encodeURIComponent(pesan)}`, '_blank');
}

// 3c. Order untuk jasa umum (MC/Rekber, Jasa W16, dll)
function orderJasa(nama, element) {
  const pesan = `*Halo Min Aku Ingin Memesan ${nama}*\n*Nama (In-Game):*\n*UID CPM 1:*`;

  window.open(`https://wa.me/${nomorWA}?text=${encodeURIComponent(pesan)}`, '_blank');
}

// 3d. Order khusus MC/Rekber
function orderMc(nama, element) {
  const pesan = [
    "*Halo Min Aku Ingin Pakai Jasa MC/Rekber*",
    "",
    "_*BACA PERATURAN‼️:*_",
    "✅️ Pastikan tunggu admin merespon (bukan bot yang merespon) sebelum diculik ke grup.",
    "✅️ Jasa open pada 15.00-21.00 WIB.",
    "✅️ Pastikan barang legal.",
    "✅️ Terdapat FEE (Biaya Admin) dalam jasa ini.",
    "✅️ FEE Tetap terpotong saat transaksi gagal."
  ].join("\n");

  window.open(`https://wa.me/${nomorWA}?text=${encodeURIComponent(pesan)}`, '_blank');
}

// 5. Fungsi Search Produk (cari di semua produk, bukan cuma yang tampil)
// Teks yang dicari untuk 1 produk: nama + deskripsi (tag HTML seperti <br> dibuang).
// Hasilnya disimpan di produk supaya tidak dihitung ulang tiap ketikan.
function teksCariProduk(p) {
  if (!p._cari) {
    const desk = String(p.deskripsi || (typeof deskripsiDefault === 'function' ? deskripsiDefault(p) : ''))
      .replace(/<[^>]*>/g, ' ');
    p._cari = `${p.nama} ${desk}`.toLowerCase().replace(/\s+/g, ' ');
  }
  return p._cari;
}

function searchProduk() {
  const q = document.getElementById('searchInput').value.trim().toLowerCase();
  const hotWrap = document.getElementById('hotWrap');
  const kategoriWrap = document.getElementById('kategoriWrap');
  if (!q) {
    // Tidak mencari: tampilkan lagi Hot Items & Game/Kategori, kosongkan hasil
    if (hotWrap) hotWrap.style.display = "";
    if (kategoriWrap) kategoriWrap.style.display = "";
    const grid = document.getElementById('produkGrid');
    if (grid) grid.innerHTML = '';
    return;
  }
  if (hotWrap) hotWrap.style.display = "none";
  if (kategoriWrap) kategoriWrap.style.display = "none";
  // Cocok kalau FRASA yang diketik (urutan kata persis, misal "sg meteor") ada
  // di nama atau deskripsi produk. Spasi ganda dirapikan jadi satu.
  const frasa = q.replace(/\s+/g, ' ');
  isiGrid(PRODUK.filter(p => teksCariProduk(p).includes(frasa)));
}

// 6. Fungsi Dropdown Menu Titik Tiga
function toggleMenu(event) {
    event.stopPropagation(); // Biar gak ketutup pas diklik
    const menu = document.getElementById("dropdownMenu");
    const icon = document.querySelector(".kebab-icon");
    const terbuka = menu.classList.toggle("show-menu");
    // Titik tiga berubah jadi silang pas menu kebuka, balik lagi pas ketutup
    if (icon) icon.classList.toggle("active", terbuka);
}

// Menutup menu otomatis jika klik di luar area
window.addEventListener('click', function(event) {
    const menu = document.getElementById("dropdownMenu");
    if (menu && menu.classList.contains('show-menu')) {
        if (!event.target.closest('.menu-wrapper')) {
            menu.classList.remove('show-menu');
            const icon = document.querySelector(".kebab-icon");
            if (icon) icon.classList.remove("active");
        }
    }
});

// 7. Fungsi Filter Kategori Aturan (khusus halaman aturan.html)
function filterAturan(kategori, element) {
  document.querySelectorAll('.filter-btn').forEach(btn => btn.classList.remove('active'));
  element.classList.add('active');

  document.querySelectorAll('.aturan-card').forEach(card => {
    card.style.display = card.classList.contains(kategori) ? 'block' : 'none';
  });
}

// 8. Tombol mengambang: "Hubungi Admin" (WhatsApp) di kanan bawah
//    + tombol kembali ke atas di tengah bawah (muncul setelah scroll)
function initTombolMengambang() {
  const pesan = "Halo Zimm Store, aku mau tanya";

  const wa = document.createElement('a');
  wa.className = 'wa-float';
  wa.href = `https://wa.me/${nomorWA}?text=${encodeURIComponent(pesan)}`;
  wa.target = '_blank';
  wa.rel = 'noopener';
  wa.setAttribute('aria-label', 'Hubungi Admin lewat WhatsApp');
  wa.innerHTML = `
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/></svg>
    <span>Hubungi Admin</span>`;
  document.body.appendChild(wa);

  const atas = document.createElement('button');
  atas.type = 'button';
  atas.className = 'btn-top';
  atas.setAttribute('aria-label', 'Kembali ke atas');
  atas.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="6 15 12 9 18 15"/></svg>`;
  atas.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));
  document.body.appendChild(atas);

  const cek = () => atas.classList.toggle('show', window.scrollY > 400);
  window.addEventListener('scroll', cek, { passive: true });
  cek();
}
initTombolMengambang();


// 9. Mode gelap: tombol bulan/matahari di navbar (kiri titik tiga).
//    Pilihan disimpan; kalau belum pernah memilih, ikut pengaturan HP.
//    (tema awal dipasang oleh script kecil di <head> tiap halaman)
function initTema() {
  const kanan = document.querySelector('.header-right');
  if (!kanan) return;
  const root = document.documentElement;

  const BULAN = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/></svg>';
  const MATAHARI = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4.5"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>';

  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'theme-toggle';

  const gelap = () => root.getAttribute('data-theme') === 'dark';
  const tampil = () => {
    btn.innerHTML = gelap() ? MATAHARI : BULAN;
    btn.setAttribute('aria-label', gelap() ? 'Ganti ke mode terang' : 'Ganti ke mode gelap');
  };

  btn.addEventListener('click', () => {
    if (gelap()) root.removeAttribute('data-theme'); else root.setAttribute('data-theme', 'dark');
    try { localStorage.setItem('zimmTema', gelap() ? 'dark' : 'light'); } catch (e) {}
    tampil();
  });

  tampil();
  kanan.insertBefore(btn, kanan.firstChild);
}
initTema();


// Tombol "Kembali": balik ke halaman sebelumnya kalau sebelumnya memang sedang di
// situs ini. Kalau halaman ini dibuka langsung (tanpa halaman sebelumnya di situs),
// pergi ke beranda.
//
// Penghitung kunjungan per tab: dipakai kalau browser tidak mengirim "referrer"
// (misalnya diatur situs/hosting), supaya tombol tetap tahu ada halaman sebelumnya.
(function hitungKunjungan() {
  try {
    const nav = performance.getEntriesByType('navigation')[0];
    // reload & tombol back/forward browser tidak dihitung sebagai kunjungan baru
    if (!nav || nav.type === 'navigate') {
      sessionStorage.setItem('zimmHal', String((parseInt(sessionStorage.getItem('zimmHal'), 10) || 0) + 1));
    }
  } catch (e) {}
})();

function kembaliHalaman() {
  let dariSitus = false;
  try {
    if (document.referrer) {
      dariSitus = new URL(document.referrer).host === window.location.host;
    } else {
      dariSitus = (parseInt(sessionStorage.getItem('zimmHal'), 10) || 0) > 1;
    }
  } catch (e) {}
  if (dariSitus && window.history.length > 1) {
    window.history.back();
    return false; // jangan ikuti href beranda
  }
  return true;    // tidak ada halaman sebelumnya: ikuti href="index.html"
}


// ==========================================================
// KEMBANG API 2027 (semua halaman). Ringan: 1 canvas, berulang tiap 9 detik, transparan agar tidak mengganggu.
// ==========================================================
function kembangApi2027() {
  if (document.hidden || document.getElementById('kembangApi')) return;
  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const c = document.createElement('canvas');
  c.id = 'kembangApi';
  const x = c.getContext && c.getContext('2d');
  if (!x) return;
  const W = window.innerWidth, H = window.innerHeight;
  const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
  c.width = W * dpr; c.height = H * dpr;
  c.setAttribute('aria-hidden', 'true');
  // Tanpa latar gelap, dan klik tetap tembus ke halaman
  c.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;z-index:99999;pointer-events:none;opacity:0;' +
    'filter:drop-shadow(1px 3px 2px rgba(0,0,0,.5))'; // bayangan
  x.scale(dpr, dpr);

  // Titik cahaya digambar sekali lalu dipakai ulang (jauh lebih ringan dari shadowBlur)
  const warna = ['#ffc233', '#2fc8ff', '#ff3f93', '#4dff7c'];
  const sprite = warna.map(w => {
    const s = document.createElement('canvas');
    s.width = s.height = 32;
    const g = s.getContext('2d');
    const r = g.createRadialGradient(16, 16, 0, 16, 16, 16);
    r.addColorStop(0, '#fff');
    r.addColorStop(0.08, w);
    r.addColorStop(0.18, w);
    r.addColorStop(0.4, w + '55');
    r.addColorStop(1, w + '00');
    g.fillStyle = r;
    g.fillRect(0, 0, 32, 32);
    return s;
  });
  function titikCahaya(px, py, ukuran, i, alfa) {
    if (alfa <= 0) return;
    x.globalAlpha = Math.min(1, alfa);
    x.drawImage(sprite[i], px - ukuran / 2, py - ukuran / 2, ukuran, ukuran);
  }

  // Titik-titik bentuk "2027" dari canvas bantu
  const t = document.createElement('canvas');
  const tw = t.width = 320, th = t.height = 120;
  const tx = t.getContext('2d', { willReadFrequently: true });
  tx.font = '800 110px Arial, sans-serif';
  tx.textAlign = 'center'; tx.textBaseline = 'middle';
  tx.fillText('2027', tw / 2, th / 2, tw - 10);
  const data = tx.getImageData(0, 0, tw, th).data;
  const skala = Math.min(W * 0.72, 440) / tw;
  const Y = H * 0.3;
  const titik = [];
  for (let py = 0; py < th; py += 6) {
    for (let px = 0; px < tw; px += 6) {
      if (data[(py * tw + px) * 4 + 3] < 128) continue;
      titik.push({ grup: Math.min(3, Math.floor(px / (tw / 4))), x: W / 2 + (px - tw / 2) * skala, y: Y + (py - th / 2) * skala });
    }
  }
  const pusat = warna.map((_, i) => ({ x: W / 2 + (i - 1.5) * (tw / 4) * skala, y: Y }));

  // Ledakan bulat: 4 saat angka terbentuk, 5 susulan di sekeliling
  const ledakan = pusat.map((p, i) => ({ x: p.x, y: p.y, i, waktu: 900 + i * 250 }));
  [[.14, .16, 2], [.86, .18, 0]].forEach((a, n) => {
    ledakan.push({ x: W * a[0], y: H * a[1], i: a[2], waktu: 2200 + n * 700 });
  });
  // Titik-titik "HAPPY NEW YEAR": 2 baris di layar sempit agar hurufnya terbaca
  const baris = W < 600 ? [['HAPPY'], ['NEW', 'YEAR']] : [['HAPPY', 'NEW', 'YEAR']];
  const ukuran = Math.min(W * 0.14, 58);
  const jarak = Math.max(3.5, ukuran / 12);
  const h = document.createElement('canvas');
  h.width = Math.ceil(W);
  h.height = Math.ceil(ukuran * 1.4);
  const hx = h.getContext('2d', { willReadFrequently: true });
  hx.font = '800 ' + ukuran + 'px Arial, sans-serif';
  hx.textBaseline = 'middle';
  const huruf = [];
  let kata = 0;
  baris.forEach((isi, b) => {
    const spasi = ukuran * 0.45;
    const lebar = isi.map(k => hx.measureText(k).width);
    let kiri = (W - lebar.reduce((n, l) => n + l, 0) - spasi * (isi.length - 1)) / 2;
    const atas = Y + (th / 2) * skala + 12 + b * ukuran * 1.15;
    isi.forEach((teks, i) => {
      hx.clearRect(0, 0, h.width, h.height);
      hx.fillText(teks, kiri, h.height / 2);
      const d = hx.getImageData(0, 0, h.width, h.height).data;
      const grup = [0, 2, 1][kata];
      const pusatKata = { x: kiri + lebar[i] / 2, y: atas + h.height / 2 };
      const waktu = 2000 + kata * 350;
      for (let py = 0; py < h.height; py += jarak) {
        for (let px = kiri; px < kiri + lebar[i]; px += jarak) {
          if (d[(Math.floor(py) * h.width + Math.floor(px)) * 4 + 3] < 128) continue;
          huruf.push({ x: px, y: atas + py, asal: pusatKata, grup, waktu });
        }
      }
      ledakan.push({ x: pusatKata.x, y: pusatKata.y, i: grup, waktu });
      kiri += lebar[i] + spasi;
      kata++;
    });
  });

  const jangkauan = Math.min(W, H) * 0.18;
  ledakan.forEach(l => {
    l.percik = Array.from({ length: 32 }, () => {
      const sudut = Math.random() * Math.PI * 2;
      const v = jangkauan * (0.35 + Math.random() * 0.65);
      return { dx: Math.cos(sudut) * v, dy: Math.sin(sudut) * v, umur: 900 + Math.random() * 700 };
    });
  });

  document.body.appendChild(c);
  let mulai = null;
  const LAMA = 6000;
  function gambar(now) {
    if (mulai === null) mulai = now;
    const ms = now - mulai;
    if (ms > LAMA) { c.remove(); return; }
    const pudar = Math.min(1, ms / 300, (LAMA - ms) / 1200);
    c.style.opacity = pudar * 0.85;

    // Hapus sebagian frame lama: menyisakan ekor cahaya
    x.globalCompositeOperation = 'destination-out';
    x.globalAlpha = 0.28;
    x.fillRect(0, 0, W, H);
    x.globalCompositeOperation = 'lighter'; // cahaya yang bertumpuk jadi makin terang

    ledakan.forEach(l => {
      // Roket naik dengan percikan di ekornya
      const u = (ms - l.waktu + 800) / 800;
      if (u >= 0 && u < 1) {
        if (!l.luncur) { l.luncur = true; if (u < 0.25) bunyiLuncur(); }
        const y = H - (H - l.y) * (1 - (1 - u) * (1 - u));
        titikCahaya(l.x, y, 16, 0, 1);
        titikCahaya(l.x + (Math.random() - 0.5) * 8, y + 10 + Math.random() * 14, 8, 0, 0.6);
      }
      const umur = ms - l.waktu;
      if (umur < 0) return;
      if (!l.bunyi) { l.bunyi = true; if (umur < 200) bunyiLetusan(); }
      // Kilatan sesaat saat meletus
      if (umur < 220) titikCahaya(l.x, l.y, jangkauan * 1.8, l.i, 0.7 * (1 - umur / 220));
      l.percik.forEach((s, n) => {
        const k = umur / s.umur;
        if (k >= 1) return;
        const e = 1 - Math.pow(1 - k, 3); // melesat lalu melambat karena hambatan udara
        const detik = umur / 1000;
        const kedip = k > 0.6 && (n + Math.floor(ms / 60)) % 3 === 0 ? 0.25 : 1;
        titikCahaya(l.x + s.dx * e, l.y + s.dy * e + 28 * detik * detik, 11 * (1 - k * 0.6), l.i, (1 - k * k) * kedip);
      });
    });

    // Partikel membentuk "2027", lalu berguguran
    const jatuh = Math.max(0, ms - 4600) / 1400;
    titik.forEach((d, n) => {
      const umur = ms - 900 - d.grup * 250;
      if (umur < 0) return;
      const e = 1 - Math.pow(1 - Math.min(1, umur / 900), 3);
      const p = pusat[d.grup];
      const kedip = (n * 7 + Math.floor(ms / 90)) % 11 === 0 ? 1.6 : 1;
      titikCahaya(
        p.x + (d.x - p.x) * e,
        p.y + (d.y - p.y) * e + jatuh * jatuh * (60 + n % 7 * 14),
        Math.max(7, skala * 7) * kedip, d.grup, 0.55 * (1 - jatuh * 0.7));
    });

    // Partikel membentuk "HAPPY NEW YEAR"
    huruf.forEach((d, n) => {
      const umur = ms - d.waktu;
      if (umur < 0) return;
      const e = 1 - Math.pow(1 - Math.min(1, umur / 800), 3);
      const kedip = (n * 7 + Math.floor(ms / 90)) % 13 === 0 ? 1.5 : 1;
      titikCahaya(
        d.asal.x + (d.x - d.asal.x) * e,
        d.asal.y + (d.y - d.asal.y) * e + jatuh * jatuh * (60 + n % 7 * 14),
        jarak * 2 * kedip, d.grup, 0.7 * (1 - jatuh * 0.7));
    });

    requestAnimationFrame(gambar);
  }
  requestAnimationFrame(gambar);
}

// Jalan di semua halaman yang memuat script.js
kembangApi2027();
setInterval(kembangApi2027, 9000);

// ---------- Suara kembang api (dibuat langsung di browser, tanpa file audio) ----------
let suaraAktif = true, audio = null, desis = null;
try { suaraAktif = localStorage.getItem('suaraKembangApi') !== '0'; } catch (e) {}

function siapkanAudio() {
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return;
  if (!audio) {
    audio = new Ctx();
    desis = audio.createBuffer(1, audio.sampleRate, audio.sampleRate);
    const d = desis.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  if (audio.state === 'suspended') audio.resume();
}

function potonganSuara(mulai, lama, jenis, frekuensi, keras) {
  const sumber = audio.createBufferSource();
  const saring = audio.createBiquadFilter();
  const volume = audio.createGain();
  sumber.buffer = desis;
  saring.type = jenis;
  saring.frequency.value = frekuensi;
  volume.gain.setValueAtTime(keras, mulai);
  volume.gain.exponentialRampToValueAtTime(0.001, mulai + lama);
  sumber.connect(saring).connect(volume).connect(audio.destination);
  sumber.start(mulai, Math.random() * 0.3, lama);
}

function bisaBunyi() {
  return suaraAktif && audio && audio.state === 'running';
}

// Siulan roket naik
function bunyiLuncur() {
  if (!bisaBunyi()) return;
  const t = audio.currentTime;
  const siul = audio.createOscillator();
  const volume = audio.createGain();
  siul.frequency.setValueAtTime(500, t);
  siul.frequency.exponentialRampToValueAtTime(1800, t + 0.75);
  volume.gain.setValueAtTime(0.001, t);
  volume.gain.exponentialRampToValueAtTime(0.06, t + 0.15);
  volume.gain.exponentialRampToValueAtTime(0.001, t + 0.78);
  siul.connect(volume).connect(audio.destination);
  siul.start(t);
  siul.stop(t + 0.8);
  potonganSuara(t, 0.7, 'bandpass', 1200, 0.06); // desis
}

// Ledakan, lalu percikan gemeretak
function bunyiLetusan() {
  if (!bisaBunyi()) return;
  const t = audio.currentTime;
  potonganSuara(t, 0.12, 'highpass', 900, 0.25); // hentakan awal
  potonganSuara(t, 0.9, 'lowpass', 350, 0.5);    // dentuman
  for (let i = 0; i < 18; i++) {
    potonganSuara(t + 0.2 + Math.random() * 0.9, 0.03, 'highpass', 3500, 0.03 + Math.random() * 0.08);
  }
}

(function tombolSuara() {
  const b = document.createElement('button');
  b.type = 'button';
  b.style.cssText = 'position:fixed;left:14px;bottom:calc(84px + env(safe-area-inset-bottom,0px));z-index:100000;width:42px;height:42px;border:none;border-radius:50%;background:rgba(20,28,70,.85);color:#fff;font-size:18px;cursor:pointer';
  function tampil() {
    b.textContent = suaraAktif ? '🔊' : '🔇';
    b.setAttribute('aria-label', suaraAktif ? 'Matikan suara kembang api' : 'Nyalakan suara kembang api');
  }
  b.addEventListener('click', () => {
    // Kalau suara aktif tapi masih ditahan browser, ketukan ini hanya membukanya
    if (suaraAktif && !bisaBunyi()) { siapkanAudio(); return; }
    suaraAktif = !suaraAktif;
    if (suaraAktif) siapkanAudio();
    try { localStorage.setItem('suaraKembangApi', suaraAktif ? '1' : '0'); } catch (e) {}
    tampil();
  });
  // Coba bunyi langsung; kalau browser menahan, menyala pada sentuhan pertama
  if (suaraAktif) siapkanAudio();
  ['pointerdown', 'touchend', 'click', 'keydown'].forEach(jenis =>
    document.addEventListener(jenis, e => { if (suaraAktif && e.target !== b) siapkanAudio(); }, { passive: true }));
  tampil();
  document.body.appendChild(b);
})();
