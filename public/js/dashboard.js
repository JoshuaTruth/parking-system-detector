// ============================================================
// Smart Campus Parking — Dashboard Page
// ============================================================

async function loadDashboard() {
  await Promise.all([
    loadBuildingSummary(),
    loadAIRecommendation(),
    loadCongestionPrediction(),
    loadQuickStats(),
  ]);
}

// ── Building Summary Cards ──────────────────────────────────
async function loadBuildingSummary() {
  const res = await api('/buildings');
  if (!res.success) return;

  const grid = document.getElementById('summary-grid');
  grid.innerHTML = res.data.map((b) => {
    const rate = ((b.occupied / b.total_spaces) * 100).toFixed(0);
    let classification, badgeClass, cardClass, fillClass;

    if (rate >= 80) {
      classification = 'Likely Full';
      badgeClass = 'badge-full';
      cardClass = 'full';
      fillClass = 'fill-red';
    } else if (rate >= 50) {
      classification = 'Moderate';
      badgeClass = 'badge-moderate';
      cardClass = 'moderate';
      fillClass = 'fill-amber';
    } else {
      classification = 'Available';
      badgeClass = 'badge-available';
      cardClass = 'available';
      fillClass = 'fill-green';
    }

    return `
      <div class="summary-card ${cardClass}">
        <div class="summary-card-header">
          <div class="summary-card-name">${b.building_name}</div>
          <span class="summary-card-badge ${badgeClass}">${classification}</span>
        </div>
        <div class="summary-card-stats">
          <span class="summary-card-number">${b.available}</span>
          <span class="summary-card-label">/ ${b.total_spaces} available</span>
        </div>
        <div class="summary-card-bar">
          <div class="summary-card-fill ${fillClass}" style="width: ${rate}%"></div>
        </div>
      </div>
    `;
  }).join('');
}

// ── AI Recommendation ────────────────────────────────────────
async function loadAIRecommendation() {
  const res = await api('/ai/recommendation');
  if (!res.success) return;

  const textEl = document.getElementById('ai-recommendation-text');
  const badgeEl = document.getElementById('ai-confidence-badge');

  textEl.textContent = res.data.reason;

  if (res.data.recommended) {
    const rate = res.data.recommended.occupancyRate;
    if (rate < 50) {
      badgeEl.textContent = '✓ High Confidence';
      badgeEl.style.background = 'rgba(34,197,94,0.15)';
      badgeEl.style.color = '#22c55e';
      badgeEl.style.borderColor = 'rgba(34,197,94,0.3)';
    } else {
      badgeEl.textContent = '~ Moderate';
      badgeEl.style.background = 'rgba(245,158,11,0.15)';
      badgeEl.style.color = '#f59e0b';
      badgeEl.style.borderColor = 'rgba(245,158,11,0.3)';
    }
  } else {
    badgeEl.textContent = '⚠ No Options';
    badgeEl.style.background = 'rgba(239,68,68,0.15)';
    badgeEl.style.color = '#ef4444';
    badgeEl.style.borderColor = 'rgba(239,68,68,0.3)';
  }
}

// ── Congestion Prediction ────────────────────────────────────
async function loadCongestionPrediction() {
  const res = await api('/ai/predict');
  if (!res.success) return;

  const body = document.getElementById('congestion-body');
  const c = res.data.congestion;
  const d = res.data.duration;

  body.innerHTML = `
    <div class="congestion-grid">
      <div class="congestion-item">
        <div class="congestion-label">Current Status</div>
        <div class="congestion-value">${c.currentLoad}</div>
      </div>
      <div class="congestion-item">
        <div class="congestion-label">Prediction</div>
        <div class="congestion-value" style="font-size: 0.9rem;">${c.prediction}</div>
      </div>
      <div class="congestion-item">
        <div class="congestion-label">Confidence</div>
        <div class="congestion-value">${c.confidence}</div>
      </div>
      <div class="congestion-item">
        <div class="congestion-label">Peak Hours</div>
        <div class="congestion-value" style="font-size: 0.9rem;">${c.peakHours.map(formatHour).join(', ')}</div>
      </div>
      <div class="congestion-item">
        <div class="congestion-label">Avg Duration</div>
        <div class="congestion-value">${d.category}</div>
      </div>
      <div class="congestion-item">
        <div class="congestion-label">Insight</div>
        <div class="congestion-value" style="font-size: 0.78rem; font-weight: 400; color: var(--text-secondary);">${d.recommendation}</div>
      </div>
    </div>
  `;
}

// ── Quick Stats ──────────────────────────────────────────────
async function loadQuickStats() {
  const [buildingsRes, activityRes] = await Promise.all([
    api('/buildings'),
    api('/parking/activity?limit=200'),
  ]);

  if (!buildingsRes.success || !activityRes.success) return;

  const totalSpaces = buildingsRes.data.reduce((s, b) => s + b.total_spaces, 0);
  const totalOccupied = buildingsRes.data.reduce((s, b) => s + b.occupied, 0);
  const totalAvailable = totalSpaces - totalOccupied;
  const activeNow = activityRes.data.filter((a) => a.session_status === 'ACTIVE').length;
  const todayEntries = activityRes.data.filter((a) => {
    const d = new Date(a.entry_time);
    const today = new Date();
    return d.toDateString() === today.toDateString();
  }).length;

  document.getElementById('quick-stats').innerHTML = `
    <div class="stat-card">
      <div class="stat-icon">🏢</div>
      <div class="stat-value">${totalSpaces}</div>
      <div class="stat-label">Total Spaces</div>
    </div>
    <div class="stat-card">
      <div class="stat-icon">✅</div>
      <div class="stat-value" style="color: var(--accent-green);">${totalAvailable}</div>
      <div class="stat-label">Available Now</div>
    </div>
    <div class="stat-card">
      <div class="stat-icon">🚗</div>
      <div class="stat-value" style="color: var(--accent-amber);">${activeNow}</div>
      <div class="stat-label">Vehicles Parked</div>
    </div>
    <div class="stat-card">
      <div class="stat-icon">📝</div>
      <div class="stat-value" style="color: var(--accent-cyan);">${todayEntries}</div>
      <div class="stat-label">Today's Entries</div>
    </div>
  `;
}

// ── Activity Log ─────────────────────────────────────────────
async function loadActivityLog() {
  const res = await api('/parking/activity?limit=50');
  if (!res.success) return;

  const tbody = document.getElementById('activity-tbody');

  if (!res.data.length) {
    tbody.innerHTML = '<tr><td colspan="9" class="muted">No activity records found.</td></tr>';
    return;
  }

  tbody.innerHTML = res.data.map((a) => {
    const statusClass = a.session_status === 'ACTIVE' ? 'status-active' : 'status-completed';
    return `
      <tr>
        <td>${a.full_name}</td>
        <td><strong>${a.plate_number}</strong></td>
        <td>${a.role}</td>
        <td>${a.space_code}</td>
        <td>${a.building_name}</td>
        <td>${formatDateTime(a.entry_time)}</td>
        <td>${formatDateTime(a.exit_time)}</td>
        <td>${formatDuration(a.duration_minutes)}</td>
        <td><span class="status-badge ${statusClass}">${a.session_status}</span></td>
      </tr>
    `;
  }).join('');
}
