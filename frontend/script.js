/**
 * Coffee Rating App — Frontend Logic
 * Handles: API communication, rendering, search, sort, voting, animations, toasts
 */

const API_BASE = 'http://127.0.0.1:5000/api';

// ===================== STATE =====================
let coffees = [];        // Local cache of all coffees
let searchQuery = '';
let sortMode = 'most-voted';

// ===================== DOM REFERENCES =====================
const coffeeGrid     = document.getElementById('coffee-grid');
const loadingState   = document.getElementById('loading-state');
const noResults      = document.getElementById('no-results');
const searchInput    = document.getElementById('search-input');
const sortSelect     = document.getElementById('sort-select');

// Stats
const totalCoffeesEl = document.getElementById('total-coffees-count');
const totalVotesEl   = document.getElementById('total-votes-count');
const topCoffeeEl    = document.getElementById('top-coffee-name');

// Sidebar
const showcaseBody    = document.getElementById('showcase-body');
const leaderboardList = document.getElementById('leaderboard-list');

// Footer
const footerCoffees = document.getElementById('footer-coffees');
const footerVotes   = document.getElementById('footer-votes');

// Toast
const toastContainer = document.getElementById('toast-container');

// ===================== INIT =====================
document.addEventListener('DOMContentLoaded', () => {
  fetchAndRender();

  searchInput.addEventListener('input', () => {
    searchQuery = searchInput.value.trim().toLowerCase();
    renderGrid();
  });

  sortSelect.addEventListener('change', () => {
    sortMode = sortSelect.value;
    renderGrid();
  });
});

// ===================== API CALLS =====================

/** Fetch all coffees from the backend */
async function fetchCoffees() {
  const res = await fetch(`${API_BASE}/coffees`);
  if (!res.ok) throw new Error(`Failed to fetch coffees (${res.status})`);
  return res.json();
}

/** Post a vote for the given coffee ID */
async function postVote(coffeeId) {
  const res = await fetch(`${API_BASE}/vote`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ coffee_id: coffeeId })
  });
  if (!res.ok) throw new Error(`Vote failed (${res.status})`);
  return res.json();
}

// ===================== MAIN FETCH + RENDER =====================

async function fetchAndRender() {
  showLoading(true);
  try {
    coffees = await fetchCoffees();
    renderGrid();
    updateStats();
    updateSidebar();
  } catch (err) {
    console.error(err);
    showToast('Could not load coffees. Is the server running?', 'error');
  } finally {
    showLoading(false);
  }
}

// ===================== RENDER COFFEE GRID =====================

/** Sort + filter, then re-render the coffee grid */
function renderGrid() {
  let list = [...coffees];

  // Filter
  if (searchQuery) {
    list = list.filter(c =>
      c.name.toLowerCase().includes(searchQuery) ||
      (c.description || '').toLowerCase().includes(searchQuery)
    );
  }

  // Sort
  switch (sortMode) {
    case 'most-voted':
      list.sort((a, b) => b.votes - a.votes || a.name.localeCompare(b.name));
      break;
    case 'least-voted':
      list.sort((a, b) => a.votes - b.votes || a.name.localeCompare(b.name));
      break;
    case 'alphabetical':
      list.sort((a, b) => a.name.localeCompare(b.name));
      break;
  }

  // Clear grid (except loading)
  const existingCards = coffeeGrid.querySelectorAll('.coffee-card');
  existingCards.forEach(c => c.remove());

  // No results message
  if (list.length === 0) {
    noResults.classList.remove('hidden');
    return;
  }
  noResults.classList.add('hidden');

  // Render cards with staggered animation delay
  list.forEach((coffee, i) => {
    const card = buildCard(coffee, i);
    coffeeGrid.appendChild(card);
  });
}

/** Builds a coffee card DOM element */
function buildCard(coffee, index) {
  const card = document.createElement('article');
  card.className = 'coffee-card';
  card.setAttribute('role', 'listitem');
  card.setAttribute('data-id', coffee.id);
  card.style.animationDelay = `${index * 0.06}s`;

  const imgSrc = `assets/${coffee.image}`;
  const voteWord = coffee.votes === 1 ? 'vote' : 'votes';

  card.innerHTML = `
    <div class="card-image-wrap">
      <img
        class="card-img"
        src="${imgSrc}"
        alt="A cup of ${escHtml(coffee.name)}"
        loading="lazy"
        onerror="this.src='assets/espresso.png'"
      />
      <div class="vote-badge" id="badge-${coffee.id}">
        ☕ <span class="badge-count">${coffee.votes}</span>
      </div>
    </div>
    <div class="card-body">
      <h3 class="card-name">${escHtml(coffee.name)}</h3>
      <p class="card-desc">${escHtml(coffee.description || '')}</p>
      <button
        class="vote-btn"
        id="vote-btn-${coffee.id}"
        aria-label="Vote for ${escHtml(coffee.name)}"
        onclick="handleVote(${coffee.id}, this)"
      >
        ☕ Vote for ${escHtml(coffee.name)}
      </button>
    </div>
  `;

  return card;
}

// ===================== VOTING =====================

async function handleVote(coffeeId, btn) {
  // Ripple effect
  createRipple(btn, event);

  // Disable button while request is in flight
  btn.classList.add('loading');
  btn.textContent = 'Voting…';

  try {
    const result = await postVote(coffeeId);

    if (result.success) {
      // Update local cache
      const coffee = coffees.find(c => c.id === coffeeId);
      if (coffee) coffee.votes = result.new_votes;

      // Update the badge on the card
      updateBadge(coffeeId, result.new_votes);

      // Refresh stats and sidebar
      updateStats();
      updateSidebar();

      showToast(`Voted for ${coffee ? coffee.name : 'coffee'}! ☕`, 'success');
    } else {
      showToast(result.error || 'Vote failed. Try again.', 'error');
    }
  } catch (err) {
    console.error(err);
    showToast('Network error. Is the backend running?', 'error');
  } finally {
    btn.classList.remove('loading');
    const coffee = coffees.find(c => c.id === coffeeId);
    btn.textContent = `☕ Vote for ${coffee ? coffee.name : 'this coffee'}`;
  }
}

/** Animates and updates the vote badge on a card */
function updateBadge(coffeeId, newVotes) {
  const badge = document.getElementById(`badge-${coffeeId}`);
  if (!badge) return;
  const countEl = badge.querySelector('.badge-count');
  if (countEl) countEl.textContent = newVotes;
  badge.classList.remove('pulse');
  void badge.offsetWidth; // Force reflow to restart animation
  badge.classList.add('pulse');
  badge.addEventListener('animationend', () => badge.classList.remove('pulse'), { once: true });
}

// ===================== STATS DASHBOARD =====================

function updateStats() {
  const total = coffees.reduce((sum, c) => sum + c.votes, 0);
  const top   = coffees.reduce((best, c) => c.votes > (best?.votes ?? -1) ? c : best, null);

  animateNumber(totalCoffeesEl, coffees.length);
  animateNumber(totalVotesEl, total);
  topCoffeeEl.textContent = top ? top.name : '—';

  // Footer
  footerCoffees.textContent = coffees.length;
  footerVotes.textContent   = total;
}

/** Animates a counter element from its current value to a new target */
function animateNumber(el, target) {
  const current = parseInt(el.textContent) || 0;
  if (current === target) return;

  el.classList.remove('pop');
  void el.offsetWidth;
  el.classList.add('pop');
  el.addEventListener('animationend', () => el.classList.remove('pop'), { once: true });

  el.textContent = target;
}

// ===================== SIDEBAR (SHOWCASE + LEADERBOARD) =====================

function updateSidebar() {
  updateShowcase();
  updateLeaderboard();
}

function updateShowcase() {
  const sorted = [...coffees].sort((a, b) => b.votes - a.votes);
  const top = sorted[0];

  if (!top || top.votes === 0) {
    showcaseBody.innerHTML = `<div class="showcase-placeholder">Cast the first vote!</div>`;
    return;
  }

  showcaseBody.innerHTML = `
    <div class="showcase-img-wrap">
      <img
        class="showcase-img"
        src="assets/${top.image}"
        alt="${escHtml(top.name)}"
        onerror="this.src='assets/espresso.png'"
      />
    </div>
    <p class="showcase-name">${escHtml(top.name)}</p>
    <p class="showcase-votes">🏆 ${top.votes} ${top.votes === 1 ? 'vote' : 'votes'}</p>
  `;
}

function updateLeaderboard() {
  const sorted = [...coffees].sort((a, b) => b.votes - a.votes || a.name.localeCompare(b.name));
  const maxVotes = sorted[0]?.votes || 1;
  const medals = ['🥇', '🥈', '🥉'];

  leaderboardList.innerHTML = '';
  sorted.forEach((coffee, i) => {
    const pct = maxVotes > 0 ? Math.max(4, Math.round((coffee.votes / maxVotes) * 100)) : 4;
    const rankDisplay = medals[i] || `${i + 1}`;
    const li = document.createElement('li');
    li.className = 'leaderboard-item';
    li.style.animationDelay = `${i * 0.05}s`;
    li.innerHTML = `
      <span class="lb-rank">${rankDisplay}</span>
      <div class="lb-info">
        <div class="lb-name">${escHtml(coffee.name)}</div>
        <div class="lb-bar-wrap">
          <div class="lb-bar" style="width: ${pct}%"></div>
        </div>
      </div>
      <span class="lb-votes">${coffee.votes}</span>
    `;
    leaderboardList.appendChild(li);
  });
}

// ===================== UTILITIES =====================

/** Show or hide the loading spinner */
function showLoading(show) {
  if (show) {
    loadingState.style.display = 'flex';
  } else {
    loadingState.style.display = 'none';
  }
}

/** Create a ripple effect at the click position inside a button */
function createRipple(btn, evt) {
  const rect   = btn.getBoundingClientRect();
  const size   = Math.max(btn.offsetWidth, btn.offsetHeight);
  const x      = (evt?.clientX ?? rect.left + rect.width / 2) - rect.left - size / 2;
  const y      = (evt?.clientY ?? rect.top + rect.height / 2) - rect.top - size / 2;
  const ripple = document.createElement('span');
  ripple.className = 'ripple';
  ripple.style.cssText = `width:${size}px;height:${size}px;left:${x}px;top:${y}px;`;
  btn.appendChild(ripple);
  ripple.addEventListener('animationend', () => ripple.remove());
}

/** Show a toast notification */
function showToast(msg, type = 'success') {
  const icon  = type === 'success' ? '✅' : '❌';
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  toast.innerHTML = `<span class="toast-icon">${icon}</span><span class="toast-msg">${escHtml(msg)}</span>`;
  toastContainer.appendChild(toast);

  setTimeout(() => {
    toast.style.animation = 'toast-out 0.3s ease forwards';
    toast.addEventListener('animationend', () => toast.remove());
  }, 3200);
}

/** Escape HTML special characters to prevent XSS */
function escHtml(str) {
  if (!str) return '';
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}
