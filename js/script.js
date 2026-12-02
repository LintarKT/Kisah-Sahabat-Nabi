feather.replace();

/* =========================================================
   TEMA & PENCARIAN
   ========================================================= */
const searchForm = document.querySelector(".search-form");
const searchInput = document.querySelector("#search-input");
const searchBtn = document.querySelector("#search");
const themeBtn = document.querySelector("#sun");

function setTema(gelap) {
  document.body.classList.toggle("dark-mode", gelap);

  if (themeBtn) {
    themeBtn.innerHTML = `<i data-feather="${gelap ? "sun" : "moon"}"></i>`;
    themeBtn.title = gelap ? "Ganti ke mode terang" : "Ganti ke mode gelap";
    feather.replace();
  }

  try {
    localStorage.setItem("tema", gelap ? "gelap" : "terang");
  } catch (e) {}
}

let temaTersimpan = null;
try {
  temaTersimpan = localStorage.getItem("tema");
} catch (e) {}

const awalGelap =
  temaTersimpan !== null
    ? temaTersimpan === "gelap"
    : window.matchMedia("(prefers-color-scheme: dark)").matches;

setTema(awalGelap);

if (themeBtn) {
  themeBtn.addEventListener("click", (e) => {
    e.preventDefault();
    setTema(!document.body.classList.contains("dark-mode"));
  });
}

const KARTU = ".kisahfavorit-card, .daftarkisah-item";

function saring(kata) {
  const value = kata.toLowerCase().trim();
  const cards = document.querySelectorAll(KARTU);
  let ada = 0;

  cards.forEach((card) => {
    const title = card.querySelector("h3").innerText.toLowerCase();
    const desc = card.querySelector("p").innerText.toLowerCase();
    const cocok = title.includes(value) || desc.includes(value);
    card.style.display = cocok ? "" : "none";
    if (cocok) ada++;
  });

  const pesan = document.querySelector("#pesan-kosong");
  if (pesan) pesan.style.display = cards.length && !ada ? "block" : "none";
}

if (searchBtn && searchForm && searchInput) {
  searchBtn.addEventListener("click", (e) => {
    e.preventDefault();
    searchForm.classList.toggle("active");
    if (searchForm.classList.contains("active")) searchInput.focus();
  });

  document.addEventListener("click", (e) => {
    if (!searchBtn.contains(e.target) && !searchForm.contains(e.target)) {
      searchForm.classList.remove("active");
    }
  });

  searchInput.addEventListener("input", () => saring(searchInput.value));

  searchInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && !document.querySelector(KARTU)) {
      location.href =
        "daftarkisah.html?cari=" + encodeURIComponent(searchInput.value);
    }
  });

  const cari = new URLSearchParams(location.search).get("cari");
  if (cari) {
    searchInput.value = cari;
    searchForm.classList.add("active");
    saring(cari);
  }
}

/* =========================================================
   FAVORIT
   ========================================================= */

/* Jendela favorit dibuat otomatis kalau belum ada di halaman.
   Dulu jendela ini hanya ada di index.html, sehingga ikon bintang
   di halaman lain tidak melakukan apa-apa. */
function pastikanModalFavorit() {
  if (document.querySelector("#favorit-modal")) return;

  const modal = document.createElement("div");
  modal.className = "favorit-modal";
  modal.id = "favorit-modal";
  modal.innerHTML = `
    <div class="favorit-modal-content">
      <div class="favorit-modal-header">
        <h3>Kisah Favorit Saya</h3>
        <button id="close-favorit" type="button" aria-label="Tutup">
          <i data-feather="x"></i>
        </button>
      </div>
      <div id="favorit-list"></div>
    </div>
  `;
  document.body.appendChild(modal);
  feather.replace();
}
pastikanModalFavorit();

const starBtn = document.querySelector("#star");
const favoritModal = document.querySelector("#favorit-modal");
const closeFavoritBtn = document.querySelector("#close-favorit");
const favoritList = document.querySelector("#favorit-list");

const diSubfolderHtml = location.pathname.includes("/html/");

/* ----- Pembantu: id dan alamat yang konsisten di semua halaman ----- */

// "kisahabubakar.html" -> "abubakar" (sama dengan data-id di index.html)
function idDariLink(href) {
  const cocok = decodeURIComponent(href || "").match(/kisah([^/]+?)\.html/i);
  return cocok ? cocok[1].toLowerCase() : null;
}

function normalisasiPath(path) {
  if (!path) return "";
  return path.replace(/^\.\.\//, "");
}

// Jadikan alamat kisah relatif terhadap folder utama situs: "html/kisahumar.html"
function normalisasiLink(href) {
  let link = normalisasiPath(href);
  if (!link || link.startsWith("#") || link.startsWith("http")) return link;
  if (!link.startsWith("html/")) link = "html/" + link;
  return link;
}

function sesuaikanPathTampil(path) {
  if (!path || path.startsWith("#") || path.startsWith("http")) return path;
  return diSubfolderHtml ? "../" + path : path;
}

/* ----- Penyimpanan ----- */

function ambilFavorit() {
  try {
    const mentah = JSON.parse(localStorage.getItem("kisahFavorit")) || [];
    const sudahAda = new Set();
    const hasil = [];

    // Rapikan data lama: samakan id dan alamat, buang duplikat
    mentah.forEach((item) => {
      const link = normalisasiLink(item.link);
      const id = idDariLink(link) || item.id;
      if (sudahAda.has(id)) return;
      sudahAda.add(id);
      hasil.push({ ...item, id, link });
    });
    return hasil;
  } catch (e) {
    return [];
  }
}

function simpanFavorit(data) {
  try {
    localStorage.setItem("kisahFavorit", JSON.stringify(data));
  } catch (e) {}
}

/* ----- Data dari kartu / dari halaman kisah ----- */

function dataDariKartu(card) {
  const judul = card.querySelector("h3")?.innerText || "Tanpa Judul";
  const href = card.querySelector("a.cta")?.getAttribute("href");
  const id =
    idDariLink(href) ||
    card.getAttribute("data-id") ||
    judul.toLowerCase().trim().replace(/\s+/g, "-");

  return {
    id,
    judul,
    deskripsi: card.querySelector("p")?.innerText || "",
    gambar: normalisasiPath(card.querySelector("img")?.getAttribute("src")),
    link: normalisasiLink(href),
  };
}

// Halaman isi kisah (kisahumar.html, dst.): data diambil dari bagian hero
function dataHalamanKisah() {
  const hero = document.querySelector(".kisah-hero");
  if (!hero) return null;

  const berkas = decodeURIComponent(location.pathname.split("/").pop());
  return {
    id: idDariLink(berkas) || berkas,
    judul: hero.querySelector("h1")?.innerText || "Tanpa Judul",
    deskripsi: hero.querySelector("p")?.innerText || "",
    gambar: normalisasiPath(hero.querySelector("img")?.getAttribute("src")),
    link: "html/" + berkas,
  };
}

/* ----- Tombol bintang ----- */

function inisialisasiKartuFavorit() {
  const daftar = ambilFavorit();

  document.querySelectorAll(KARTU).forEach((card) => {
    if (!card.querySelector("h3")) return;

    const data = dataDariKartu(card);
    card.setAttribute("data-id", data.id);

    let btnFav = card.querySelector(".btn-fav");
    if (!btnFav) {
      btnFav = document.createElement("button");
      btnFav.className = "btn-fav";
      btnFav.type = "button";
      btnFav.title = "Simpan ke Favorit";
      btnFav.innerHTML = `<i data-feather="star"></i>`;
      card.appendChild(btnFav);
    }

    btnFav.classList.toggle(
      "aktif",
      daftar.some((item) => item.id === data.id),
    );

    btnFav.onclick = (e) => {
      e.preventDefault();
      e.stopPropagation();
      toggleFavorit(dataDariKartu(card));
    };
  });

  // Halaman isi kisah: tambahkan bintang di pojok kanan atas hero
  const dataKisah = dataHalamanKisah();
  const inner = document.querySelector(".kisah-hero-inner");
  if (dataKisah && inner) {
    inner.style.position = "relative";

    let btnFav = inner.querySelector(".btn-fav");
    if (!btnFav) {
      btnFav = document.createElement("button");
      btnFav.className = "btn-fav";
      btnFav.type = "button";
      btnFav.title = "Simpan ke Favorit";
      btnFav.innerHTML = `<i data-feather="star"></i>`;
      inner.appendChild(btnFav);
    }

    btnFav.classList.toggle(
      "aktif",
      daftar.some((item) => item.id === dataKisah.id),
    );
    btnFav.onclick = (e) => {
      e.preventDefault();
      toggleFavorit(dataKisah);
    };
  }

  feather.replace();
}

function toggleFavorit(data) {
  const daftar = ambilFavorit();
  const index = daftar.findIndex((item) => item.id === data.id);

  if (index === -1) {
    daftar.push(data);
  } else {
    daftar.splice(index, 1);
  }

  simpanFavorit(daftar);
  perbaruiIkonBintang();
  renderModalFavorit();
}

function perbaruiIkonBintang() {
  const daftar = ambilFavorit();
  const adaDiDaftar = (id) => daftar.some((item) => item.id === id);

  document.querySelectorAll(KARTU).forEach((card) => {
    const btnFav = card.querySelector(".btn-fav");
    if (btnFav) btnFav.classList.toggle("aktif", adaDiDaftar(card.dataset.id));
  });

  const dataKisah = dataHalamanKisah();
  const btnKisah = document.querySelector(".kisah-hero .btn-fav");
  if (dataKisah && btnKisah) {
    btnKisah.classList.toggle("aktif", adaDiDaftar(dataKisah.id));
  }
}

/* ----- Jendela daftar favorit ----- */

function renderModalFavorit() {
  if (!favoritList) return;
  const daftar = ambilFavorit();
  favoritList.innerHTML = "";

  if (daftar.length === 0) {
    favoritList.innerHTML =
      '<p class="favorit-kosong">Belum ada kisah favorit. Klik ikon bintang pada kartu kisah untuk menyimpannya.</p>';
    return;
  }

  daftar.forEach((item) => {
    const el = document.createElement("div");
    el.className = "favorit-item";
    el.innerHTML = `
      <img src="${sesuaikanPathTampil(item.gambar)}" alt="${item.judul}" />
      <div class="favorit-item-info">
        <h4>${item.judul}</h4>
        <p>${item.deskripsi}</p>
        <div class="favorit-item-aksi">
          <a href="${sesuaikanPathTampil(item.link)}" class="cta-kecil">Baca Kisah</a>
          <button type="button" class="btn-hapus-fav" data-id="${item.id}">Hapus</button>
        </div>
      </div>
    `;
    favoritList.appendChild(el);
  });

  favoritList.querySelectorAll(".btn-hapus-fav").forEach((btn) => {
    btn.addEventListener("click", () => {
      const idHapus = btn.getAttribute("data-id");
      simpanFavorit(ambilFavorit().filter((item) => item.id !== idHapus));
      perbaruiIkonBintang();
      renderModalFavorit();
    });
  });
}

if (starBtn) {
  starBtn.addEventListener("click", (e) => {
    e.preventDefault();
    if (favoritModal) {
      renderModalFavorit();
      favoritModal.classList.add("active");
    }
  });
}

if (closeFavoritBtn && favoritModal) {
  closeFavoritBtn.addEventListener("click", () => {
    favoritModal.classList.remove("active");
  });
}

window.addEventListener("click", (e) => {
  if (favoritModal && e.target === favoritModal) {
    favoritModal.classList.remove("active");
  }
});

document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && favoritModal) {
    favoritModal.classList.remove("active");
  }
});

inisialisasiKartuFavorit();
