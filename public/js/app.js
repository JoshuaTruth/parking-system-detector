// ============================================================
// Smart Campus Parking — App Core (routing, utilities)
// ============================================================

const API_BASE = '/api';

// ── API Helper ──────────────────────────────────────────────
async function api(endpoint) {
  try {
    const res = await fetch(`${API_BASE}${endpoint}`);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } catch (err) {
    console.error(`API error [${endpoint}]:`, err);
    return { success: false, error: err.message };
  }
}

async function apiPost(endpoint, body) {
  try {
    const res = await fetch(`${API_BASE}${endpoint}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    return await res.json();
  } catch (err) {
    console.error(`API POST error [${endpoint}]:`, err);
    return { success: false, error: err.message };
  }
}

// ── Client-Side Routing ─────────────────────────────────────
const pages = ['dashboard', 'parking-map', 'analytics', 'activity'];
const pageTitles = {
  dashboard:      'Dashboard',
  'parking-map':  'Parking Map',
  analytics:      'Analytics & Insights',
  activity:       'Activity Log',
};

function navigateTo(pageId) {
  // Update nav links
  document.querySelectorAll('.nav-link').forEach((link) => {
    link.classList.toggle('active', link.dataset.page === pageId);
  });

  // Update pages
  document.querySelectorAll('.page').forEach((page) => {
    page.classList.toggle('active', page.id === `page-${pageId}`);
  });

  // Update topbar title
  document.getElementById('topbar-title').textContent = pageTitles[pageId] || 'Dashboard';

  // Close mobile sidebar
  document.getElementById('sidebar').classList.remove('open');

  // Load page-specific data
  if (pageId === 'dashboard') loadDashboard();
  if (pageId === 'parking-map') loadParkingMap();
  if (pageId === 'analytics') loadAnalytics();
  if (pageId === 'activity') loadActivityLog();
}

// ── Format Helpers ──────────────────────────────────────────
function formatDateTime(dtString) {
  if (!dtString) return '—';
  const d = new Date(dtString);
  return d.toLocaleDateString('en-UG', {
    month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit',
  });
}

function formatDuration(minutes) {
  if (!minutes && minutes !== 0) return '—';
  const h = Math.floor(minutes / 60);
  const m = Math.round(minutes % 60);
  if (h === 0) return `${m}m`;
  return `${h}h ${m}m`;
}

function formatHour(hour) {
  if (hour === 0) return '12 AM';
  if (hour < 12) return `${hour} AM`;
  if (hour === 12) return '12 PM';
  return `${hour - 12} PM`;
}

// ── Clock ────────────────────────────────────────────────────
function updateClock() {
  const now = new Date();
  document.getElementById('topbar-time').textContent = now.toLocaleTimeString('en-UG', {
    hour: '2-digit', minute: '2-digit', second: '2-digit',
  });
}

// ── Initialize ───────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  // Navigation
  document.querySelectorAll('.nav-link').forEach((link) => {
    link.addEventListener('click', (e) => {
      e.preventDefault();
      navigateTo(link.dataset.page);
    });
  });

  // Mobile menu
  document.getElementById('menu-toggle').addEventListener('click', () => {
    document.getElementById('sidebar').classList.toggle('open');
  });

  // Refresh button
  document.getElementById('refresh-btn').addEventListener('click', () => {
    const activePage = document.querySelector('.nav-link.active')?.dataset.page || 'dashboard';
    navigateTo(activePage);
  });

  // Clock
  updateClock();
  setInterval(updateClock, 1000);

  // Load dashboard
  navigateTo('dashboard');

  // Auto-refresh every 30 seconds
  setInterval(() => {
    const activePage = document.querySelector('.nav-link.active')?.dataset.page || 'dashboard';
    if (activePage === 'dashboard') loadDashboard();
  }, 30000);
});
