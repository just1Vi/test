const CATEGORIES = ["Все", "Кино", "Музыка", "Мода", "Скандалы", "Прочее"];
const NEWS_PATH = "./news/manifest.json";
const REF_LINK = "https://alfabank.ru/?ref=pop-pulse";

const PLACEHOLDER_PNG =
  "data:image/svg+xml;utf8," +
  encodeURIComponent(
    `<svg xmlns='http://www.w3.org/2000/svg' width='1200' height='675'>` +
      `<defs>` +
      `<linearGradient id='g' x1='0' y1='0' x2='1' y2='1'>` +
      `<stop offset='0%' stop-color='#fde7f5'/>` +
      `<stop offset='100%' stop-color='#ece7ff'/>` +
      `</linearGradient>` +
      `</defs>` +
      `<rect width='100%' height='100%' fill='url(#g)'/>` +
      `<text x='50%' y='50%' text-anchor='middle' dominant-baseline='central'` +
      ` font-family='Manrope, Arial, sans-serif' font-size='28' fill='#8a7fb8'>Изображение будет позже</text>` +
    `</svg>`
  );

const state = {
  allNews: [],
  filteredCategory: "Все",
};

function byDateDesc(a, b) {
  return new Date(b.date).getTime() - new Date(a.date).getTime();
}

function formatDate(iso) {
  try {
    const d = new Date(iso);
    return d.toLocaleDateString("ru-RU", { year: "numeric", month: "long", day: "numeric" });
  } catch {
    return iso;
  }
}

async function loadNews() {
  const res = await fetch(NEWS_PATH);
  if (!res.ok) throw new Error("Не удалось загрузить manifest.json");
  const files = await res.json(); // array of file names
  const promises = files.map((fname) => fetch(`./news/${fname}`).then((r) => r.json()));
  const items = await Promise.all(promises);
  items.sort(byDateDesc);
  state.allNews = items;
}

function createCard(news, index) {
  const card = document.createElement("article");
  card.className = "card";
  card.dataset.category = news.category;

  const media = document.createElement("div");
  media.className = "card-media";
  const firstImg = (news.images && news.images[0]) ? `./images/${news.images[0]}` : PLACEHOLDER_PNG;
  const img = document.createElement("img");
  img.alt = news.title;
  img.src = firstImg;
  img.onerror = () => { img.src = PLACEHOLDER_PNG; };
  img.decoding = "async";
  img.loading = "lazy";
  img.addEventListener("click", () => openLightbox(news.images?.map((n) => `./images/${n}`) || [PLACEHOLDER_PNG], 0));
  media.appendChild(img);

  const body = document.createElement("div");
  body.className = "card-body";

  const title = document.createElement("h3");
  title.className = "card-title";
  title.textContent = news.title;

  const subtitle = document.createElement("p");
  subtitle.className = "card-subtitle";
  subtitle.textContent = news.subtitle;

  const meta = document.createElement("div");
  meta.className = "card-meta";
  const badge = document.createElement("span");
  badge.className = "badge";
  badge.textContent = news.category;
  const date = document.createElement("span");
  date.textContent = formatDate(news.date);
  meta.append(badge, date);

  body.append(title, subtitle, meta);
  card.append(media, body);

  // Expandable content paragraphs
  if (Array.isArray(news.content) && news.content.length) {
    const contentFrag = document.createDocumentFragment();
    news.content.forEach((paragraph) => {
      const p = document.createElement("p");
      p.textContent = paragraph;
      p.style.margin = "0 0 8px 0";
      p.style.color = "#3a3a44";
      contentFrag.appendChild(p);
    });
    body.appendChild(contentFrag);
  }

  return card;
}

function render() {
  const root = document.getElementById("news-grid");
  root.innerHTML = "";
  const items = state.filteredCategory === "Все"
    ? state.allNews
    : state.allNews.filter((n) => n.category === state.filteredCategory);

  items.forEach((item, idx) => {
    // Insert inline ad after the 4th news item
    if (idx === 4) {
      const ad = document.createElement("a");
      ad.href = REF_LINK;
      ad.target = "_blank";
      ad.rel = "noopener noreferrer";
      ad.className = "ad-inline";
      const adImg = document.createElement("img");
      adImg.src = "./images/ads/alpha-inline.png";
      adImg.alt = "Реклама Альфа-Банка";
      adImg.onerror = () => { adImg.src = PLACEHOLDER_PNG; };
      ad.appendChild(adImg);
      root.appendChild(ad);
    }
    root.appendChild(createCard(item, idx));
  });
}

function setupFilters() {
  const container = document.querySelector(".filters");
  container.addEventListener("click", (e) => {
    const btn = e.target.closest(".chip");
    if (!btn) return;
    const cat = btn.dataset.category;
    if (!CATEGORIES.includes(cat)) return;
    state.filteredCategory = cat;
    document.querySelectorAll(".chip").forEach((c) => c.classList.toggle("is-active", c === btn));
    render();
  });
}

// Lightbox
let lightboxState = { images: [], index: 0 };

function openLightbox(images, startIndex) {
  const lb = document.getElementById("lightbox");
  const img = lb.querySelector(".lightbox-image");
  lightboxState.images = images.length ? images : [PLACEHOLDER_PNG];
  lightboxState.index = Math.max(0, Math.min(startIndex || 0, lightboxState.images.length - 1));
  const src = lightboxState.images[lightboxState.index];
  img.src = src;
  img.onerror = () => { img.src = PLACEHOLDER_PNG; };
  lb.classList.add("open");
  lb.setAttribute("aria-hidden", "false");
}

function closeLightbox() {
  const lb = document.getElementById("lightbox");
  lb.classList.remove("open");
  lb.setAttribute("aria-hidden", "true");
}

function nextImage(delta) {
  if (!lightboxState.images.length) return;
  lightboxState.index = (lightboxState.index + delta + lightboxState.images.length) % lightboxState.images.length;
  const lb = document.getElementById("lightbox");
  const img = lb.querySelector(".lightbox-image");
  img.src = lightboxState.images[lightboxState.index];
}

function setupLightbox() {
  const lb = document.getElementById("lightbox");
  lb.addEventListener("click", (e) => {
    if (e.target === lb) closeLightbox();
  });
  lb.querySelector(".lightbox-close").addEventListener("click", closeLightbox);
  lb.querySelector(".prev").addEventListener("click", () => nextImage(-1));
  lb.querySelector(".next").addEventListener("click", () => nextImage(1));
  document.addEventListener("keydown", (e) => {
    if (!lb.classList.contains("open")) return;
    if (e.key === "Escape") closeLightbox();
    if (e.key === "ArrowRight") nextImage(1);
    if (e.key === "ArrowLeft") nextImage(-1);
  });
}

function setupAdsFallback() {
  const vertical = document.getElementById("ad-vertical-img");
  if (vertical) {
    vertical.onerror = () => { vertical.src = PLACEHOLDER_PNG; };
  }
}

function setYear() {
  const y = document.getElementById("year");
  if (y) y.textContent = String(new Date().getFullYear());
}

(async function init() {
  setYear();
  setupFilters();
  setupLightbox();
  setupAdsFallback();
  try {
    await loadNews();
    render();
  } catch (err) {
    console.error(err);
    const root = document.getElementById("news-grid");
    root.innerHTML = `<div class="card" style="padding:20px">Не удалось загрузить новости. Проверьте файлы в папке <code>news</code>.</div>`;
  }
})();