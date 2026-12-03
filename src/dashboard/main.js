import { $ } from '../shared/js/dom.js';
import { getJSON, setJSON } from '../shared/js/storage.js';
import { createToolModal } from './modal.js';

const FAVORITES_KEY = 'utilityToolsFavs';
const LEGACY_FAVORITES_KEY = 'utilityHubFavs';

const state = {
  tools: [],
  favorites: getJSON(FAVORITES_KEY, null) ?? getJSON(LEGACY_FAVORITES_KEY, []),
  showFavoritesOnly: false,
  activeCategory: 'all',
};

const elements = {
  searchInput: $('#searchInput'),
  favFilterBtn: $('#favFilterBtn'),
  tagsContainer: $('#tagsContainer'),
  grid: $('#grid'),
  noResults: $('#noResults'),
};

const modal = createToolModal({
  popup: $('#popup'),
  iframe: $('#toolFrame'),
  spinner: $('#popupSpinner'),
  newTabBtn: $('#newTabBtn'),
  fullscreenBtn: $('#fullscreenBtn'),
  closeBtn: $('#closeBtn'),
});

async function loadTools() {
  try {
    const response = await fetch('tools.json');
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    state.tools = await response.json();
    renderTags();
    filterCards();
  } catch (err) {
    console.error('Error loading tools.json:', err);
    elements.grid.innerHTML = '';
    const banner = document.createElement('p');
    banner.className = 'error-banner';
    banner.innerHTML =
      '<strong>Error: Could not load tools.json</strong><br><br>' +
      'Please ensure the server file structure matches setup requirements and you are running a local web server.';
    elements.grid.appendChild(banner);
  }
}

function renderTags() {
  elements.tagsContainer.innerHTML = '';

  const categories = ['all', ...new Set(state.tools.map((tool) => tool.category))];
  categories.forEach((cat) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'tag-btn';
    if (cat === state.activeCategory) btn.classList.add('active');
    btn.textContent = cat === 'all' ? 'All' : cat.charAt(0).toUpperCase() + cat.slice(1);
    btn.addEventListener('click', () => {
      state.activeCategory = cat;
      elements.tagsContainer.querySelectorAll('.tag-btn').forEach((el) => el.classList.remove('active'));
      btn.classList.add('active');
      filterCards();
    });
    elements.tagsContainer.appendChild(btn);
  });
}

function toggleFavorite(id, btnElement) {
  if (state.favorites.includes(id)) {
    state.favorites = state.favorites.filter((favId) => favId !== id);
    btnElement.classList.remove('active');
    btnElement.setAttribute('aria-pressed', 'false');
  } else {
    state.favorites = [...state.favorites, id];
    btnElement.classList.add('active');
    btnElement.setAttribute('aria-pressed', 'true');
  }

  setJSON(FAVORITES_KEY, state.favorites);

  if (state.showFavoritesOnly) {
    filterCards();
  }
}

function renderCards(filteredTools) {
  elements.grid.innerHTML = '';
  elements.grid.appendChild(elements.noResults);

  if (filteredTools.length === 0) {
    elements.noResults.style.display = 'block';
    return;
  }

  elements.noResults.style.display = 'none';

  filteredTools.forEach((tool) => {
    const card = document.createElement('div');
    card.className = 'card';
    card.dataset.id = tool.id;
    card.setAttribute('role', 'button');
    card.setAttribute('tabindex', '0');

    const image = document.createElement('div');
    image.className = 'card-image';
    image.textContent = tool.imageText || '';

    const header = document.createElement('div');
    header.className = 'card-header';

    const title = document.createElement('div');
    title.className = 'card-title';
    title.textContent = tool.title || '';

    const isFav = state.favorites.includes(tool.id);
    const favBtn = document.createElement('button');
    favBtn.type = 'button';
    favBtn.className = isFav ? 'fav-btn active' : 'fav-btn';
    favBtn.title = isFav ? 'Remove from favorites' : 'Add to favorites';
    favBtn.setAttribute('aria-label', favBtn.title);
    favBtn.setAttribute('aria-pressed', String(isFav));
    favBtn.textContent = '★';

    favBtn.addEventListener('click', (event) => {
      event.stopPropagation();
      toggleFavorite(tool.id, favBtn);
    });

    header.append(title, favBtn);

    const desc = document.createElement('div');
    desc.className = 'card-desc';
    desc.textContent = tool.desc || '';

    card.append(image, header, desc);

    const openThisTool = () => modal.open(tool.url, tool.title || 'Utility tool');
    card.addEventListener('click', (event) => {
      if (!event.target.closest('.fav-btn')) {
        openThisTool();
      }
    });
    card.addEventListener('keydown', (event) => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        openThisTool();
      }
    });

    elements.grid.appendChild(card);
  });
}

function filterCards() {
  const searchTerm = elements.searchInput.value.trim().toLowerCase();

  const filtered = state.tools.filter((tool) => {
    const matchesSearch =
      !searchTerm ||
      (tool.name && tool.name.toLowerCase().includes(searchTerm)) ||
      (tool.title && tool.title.toLowerCase().includes(searchTerm)) ||
      (tool.desc && tool.desc.toLowerCase().includes(searchTerm));
    const matchesFav = !state.showFavoritesOnly || state.favorites.includes(tool.id);
    const matchesCat = state.activeCategory === 'all' || state.activeCategory === tool.category;
    return matchesSearch && matchesFav && matchesCat;
  });

  renderCards(filtered);
}

elements.searchInput.addEventListener('input', filterCards);
elements.favFilterBtn.addEventListener('click', () => {
  state.showFavoritesOnly = !state.showFavoritesOnly;
  elements.favFilterBtn.classList.toggle('active', state.showFavoritesOnly);
  elements.favFilterBtn.setAttribute('aria-pressed', String(state.showFavoritesOnly));
  filterCards();
});

loadTools();
