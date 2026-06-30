/**
 * Team Availability Tracker — Frontend Controller
 * Handles state management, DOM rendering, search, filtering, database syncing, and toast notifications.
 */

// API Base URL (Relative path to work seamlessly on same origin)
const API_BASE = '/members';

// ===================== APPLICATION STATE =====================
let members = [];           // Cache of all team members from the DB
let searchQuery = '';       // Active search term (by Name or Role)
let activeFilter = 'all';   // Active filter option: 'all', 'available', 'unavailable'

// ===================== DOM REFERENCES =====================
const membersGrid      = document.getElementById('members-grid');
const loadingState     = document.getElementById('loading-state');
const noResults        = document.getElementById('no-results');
const searchInput      = document.getElementById('search-input');
const filterButtons    = document.querySelectorAll('.filter-btn');

// Stats Counters
const totalCountEl     = document.getElementById('total-members-count');
const availableCountEl = document.getElementById('available-members-count');
const unavailableCountEl = document.getElementById('unavailable-members-count');

// Toast Container
const toastContainer   = document.getElementById('toast-container');

// ===================== INITIALIZATION =====================
document.addEventListener('DOMContentLoaded', () => {
  // 1. Fetch initial data from backend
  fetchAndRender();

  // 2. Setup Search listener
  searchInput.addEventListener('input', () => {
    searchQuery = searchInput.value.trim().toLowerCase();
    renderGrid();
  });

  // 3. Setup Filter listeners
  filterButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      // Toggle active classes
      filterButtons.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      
      // Update active filter and re-render
      activeFilter = btn.dataset.filter;
      renderGrid();
    });
  });
});

// ===================== API COMMUNICATIONS =====================

/**
 * Fetch all team members.
 */
async function apiGetMembers() {
  const response = await fetch(API_BASE);
  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.error || `Failed to fetch team members (${response.status})`);
  }
  return response.json();
}

/**
 * Update availability status for a member.
 */
async function apiUpdateAvailability(memberId, available) {
  const response = await fetch(`${API_BASE}/${memberId}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ available })
  });
  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.error || `Failed to update status (${response.status})`);
  }
  return response.json();
}

// ===================== CORE WORKFLOWS =====================

/**
 * Initial load. Fetches members and draws the view.
 */
async function fetchAndRender() {
  showLoading(true);
  try {
    members = await apiGetMembers();
    renderGrid();
    updateStats();
  } catch (err) {
    console.error(err);
    showToast(err.message || 'Could not connect to the server.', 'error');
    // Ensure numbers stay clear
    totalCountEl.textContent = '—';
    availableCountEl.textContent = '—';
    unavailableCountEl.textContent = '—';
  } finally {
    showLoading(false);
  }
}

/**
 * Filters the member list by search input and status, then updates the DOM.
 */
function renderGrid() {
  // Clear list
  membersGrid.innerHTML = '';

  // 1. Filter
  let filtered = [...members];

  // Search Filter (Name or Role)
  if (searchQuery) {
    filtered = filtered.filter(m =>
      m.name.toLowerCase().includes(searchQuery) ||
      m.role.toLowerCase().includes(searchQuery)
    );
  }

  // Status Filter
  if (activeFilter === 'available') {
    filtered = filtered.filter(m => m.available === true);
  } else if (activeFilter === 'unavailable') {
    filtered = filtered.filter(m => m.available === false);
  }

  // 2. Empty States
  if (filtered.length === 0) {
    noResults.classList.remove('hidden');
    membersGrid.classList.add('hidden');
    return;
  }

  noResults.classList.add('hidden');
  membersGrid.classList.remove('hidden');

  // 3. Render cards with a staggered entrance delay
  filtered.forEach((member, index) => {
    const card = buildMemberCard(member, index);
    membersGrid.appendChild(card);
  });
}

/**
 * Constructs a member card element.
 */
function buildMemberCard(member, index) {
  const card = document.createElement('article');
  card.className = `member-card ${member.available ? 'available-state' : 'unavailable-state'}`;
  card.setAttribute('role', 'listitem');
  card.setAttribute('data-id', member.id);
  card.style.animationDelay = `${index * 0.05}s`;

  const initials = getInitials(member.name);
  const statusText = member.available ? 'Available' : 'Unavailable';
  const isChecked = member.available ? 'checked' : '';

  card.innerHTML = `
    <div class="card-header">
      <div class="avatar-wrapper">
        <div class="avatar-circle" aria-label="${escHtml(member.name)} avatar">${initials}</div>
        <span class="status-dot" aria-hidden="true"></span>
      </div>
      <span class="availability-badge" id="badge-${member.id}">${statusText}</span>
    </div>
    <div class="card-info">
      <h3 class="member-name">${escHtml(member.name)}</h3>
      <p class="member-role">${escHtml(member.role)}</p>
    </div>
    <div class="card-action">
      <span class="toggle-label-text">Availability</span>
      <label class="switch-container">
        <input 
          type="checkbox" 
          id="toggle-${member.id}" 
          ${isChecked} 
          aria-label="Toggle availability for ${escHtml(member.name)}"
          onchange="handleToggle(${member.id}, this)"
        />
        <span class="slider-knob"></span>
      </label>
    </div>
  `;

  return card;
}

// ===================== EVENT HANDLERS =====================

/**
 * Handles the change event from the availability checkbox.
 * Implements Optimistic UI Updates for maximum responsiveness.
 */
async function handleToggle(memberId, checkbox) {
  const newStatus = checkbox.checked;
  const card = checkbox.closest('.member-card');
  const badge = document.getElementById(`badge-${memberId}`);

  // Cache previous state in case we need to roll back
  const originalStatus = !newStatus;

  // OPTIMISTIC UPDATE: Update visual styles immediately
  updateCardAppearance(card, badge, newStatus);
  
  // Locally update cache for real-time stats updates
  const member = members.find(m => m.id === memberId);
  if (member) member.available = newStatus;
  updateStats();

  try {
    // Send API call to database
    await apiUpdateAvailability(memberId, newStatus);
    showToast(`${member ? member.name : 'Team member'} status updated successfully!`, 'success');
  } catch (err) {
    console.error(err);
    showToast(err.message || 'Failed to update database. Reverting...', 'error');

    // ROLLBACK: Revert styles and checkbox state
    checkbox.checked = originalStatus;
    updateCardAppearance(card, badge, originalStatus);
    
    // Revert local cache state and re-compute stats
    if (member) member.available = originalStatus;
    updateStats();
  }
}

// ===================== HELPER FUNCTIONS =====================

/**
 * Updates card classes and badge text immediately on action.
 */
function updateCardAppearance(card, badge, isAvailable) {
  if (isAvailable) {
    card.classList.remove('unavailable-state');
    card.classList.add('available-state');
    if (badge) badge.textContent = 'Available';
  } else {
    card.classList.remove('available-state');
    card.classList.add('unavailable-state');
    if (badge) badge.textContent = 'Unavailable';
  }
}

/**
 * Recalculates stats from the local cache and updates the UI counters.
 */
function updateStats() {
  const total = members.length;
  const available = members.filter(m => m.available).length;
  const unavailable = total - available;

  totalCountEl.textContent = total;
  availableCountEl.textContent = available;
  unavailableCountEl.textContent = unavailable;
}

/**
 * Generates initials from a full name.
 * e.g., "John Doe" -> "JD", "Emily" -> "E", "Chris Wilson" -> "CW"
 */
function getInitials(name) {
  if (!name) return '?';
  const parts = name.split(' ').filter(part => part.trim().length > 0);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].charAt(0).toUpperCase();
  return (parts[0].charAt(0) + parts[parts.length - 1].charAt(0)).toUpperCase();
}

/**
 * Toggles the visibility of the loading spinner.
 */
function showLoading(show) {
  if (show) {
    loadingState.classList.remove('hidden');
    membersGrid.classList.add('hidden');
    noResults.classList.add('hidden');
  } else {
    loadingState.classList.add('hidden');
  }
}

/**
 * Creates and animatedly pushes a toast notification to the user.
 */
function showToast(message, type = 'success') {
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  
  const icon = type === 'success' ? '⚡' : '⚠️';
  toast.innerHTML = `
    <span class="toast-icon" aria-hidden="true">${icon}</span>
    <span class="toast-message">${escHtml(message)}</span>
  `;

  toastContainer.appendChild(toast);

  // Staggered remove
  setTimeout(() => {
    toast.classList.add('fadeOut');
    toast.addEventListener('transitionend', () => {
      toast.remove();
    });
  }, 3500);
}

/**
 * Quick helper to escape HTML and prevent potential XSS injection vectors.
 */
function escHtml(str) {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}
