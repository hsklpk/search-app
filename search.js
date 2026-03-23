// Debounce helper – aby se API nevolalo při každém znaku
function debounce(fn, delay) {
  let timeout;
  return function(...args) {
    clearTimeout(timeout);
    timeout = setTimeout(() => fn.apply(this, args), delay);
  };
}

// ------------------------------
// 1) NAČTENÍ A INICIALIZACE LUNR
// ------------------------------

let lunrIndex = null;
let lunrDocuments = [];

// Sem doplníme JSON index stránek – může být hostovaný klidně v GitHub Pages
const PAGES_INDEX_URL = "pages-index.json";

fetch(PAGES_INDEX_URL)
  .then(r => r.json())
  .then(data => {
    lunrDocuments = data;

    lunrIndex = lunr(function () {
      this.ref("id");
      this.field("title");
      this.field("content");

      data.forEach(doc => this.add(doc));
    });
  });


// ------------------------------
// 2) HUB API – DATASET SEARCH
// ------------------------------

async function searchDatasets(query) {
  const url = `https://hub.arcgis.com/api/v3/datasets?q=${encodeURIComponent(query)}`;
  const r = await fetch(url);
  const json = await r.json();

  return json.data?.map(ds => ({
    title: ds.attributes?.title || "Bez názvu",
    snippet: ds.attributes?.description?.slice(0, 160) || "",
    url: ds.links?.self || "#"
  })) || [];
}


// ------------------------------
// 3) VYKRESLENÍ VÝSLEDKŮ
// ------------------------------

function renderPages(results) {
  const list = document.getElementById("kic-results-pages");
  list.innerHTML = "";

  results.forEach(r => {
    const doc = lunrDocuments.find(d => d.id === r.ref);

    const li = document.createElement("li");
    li.className = "kic-result-item";
    li.innerHTML = `
      <div class="kic-result-title">${doc.title}</div>
      <div class="kic-result-snippet">${doc.content.slice(0, 160)}…</div>
    `;
    li.onclick = () => window.location.href = doc.url;

    list.appendChild(li);
  });
}

function renderDatasets(results) {
  const list = document.getElementById("kic-results-datasets");
  list.innerHTML = "";

  results.forEach(ds => {
    const li = document.createElement("li");
    li.className = "kic-result-item";
    li.innerHTML = `
      <div class="kic-result-title">${ds.title}</div>
      <div class="kic-result-snippet">${ds.snippet}</div>
    `;
    li.onclick = () => window.location.href = ds.url;

    list.appendChild(li);
  });
}


// ------------------------------
// 4) HLAVNÍ SEARCH LOGIKA
// ------------------------------

async function handleSearch(event) {
  const q = event.target.value.trim();

  if (q.length < 2) {
    renderPages([]);
    renderDatasets([]);
    return;
  }

  // LUNR search
  let lunrResults = [];
  if (lunrIndex) {
    lunrResults = lunrIndex.search(q);
  }

  // HUB API search
  const datasets = await searchDatasets(q);

  renderPages(lunrResults);
  renderDatasets(datasets);
}

document.getElementById("kic-search-input")
  .addEventListener("input", debounce(handleSearch, 250));