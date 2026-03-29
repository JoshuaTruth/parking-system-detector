// ============================================================
// Smart Campus Parking — Parking Map Page
// ============================================================

async function loadParkingMap() {
  const res = await api('/buildings');
  if (!res.success) return;

  const grid = document.getElementById('buildings-grid');
  grid.innerHTML = '';

  for (const building of res.data) {
    const spacesRes = await api(`/buildings/${building.building_id}/spaces`);
    if (!spacesRes.success) continue;

    const available = building.available;
    const occupied = building.occupied;
    const rate = ((occupied / building.total_spaces) * 100).toFixed(0);

    let statusText, statusStyle;
    if (rate >= 80) {
      statusText = 'LIKELY FULL';
      statusStyle = 'background: rgba(239,68,68,0.15); color: #ef4444;';
    } else if (rate >= 50) {
      statusText = 'MODERATE';
      statusStyle = 'background: rgba(245,158,11,0.15); color: #f59e0b;';
    } else {
      statusText = 'AVAILABLE';
      statusStyle = 'background: rgba(34,197,94,0.15); color: #22c55e;';
    }

    const section = document.createElement('div');
    section.className = 'building-section';
    section.innerHTML = `
      <div class="building-section-header">
        <div class="building-section-title">${building.building_name}</div>
        <div class="building-section-info">
          <span class="building-section-count">${available} / ${building.total_spaces} available</span>
          <span class="building-section-status" style="${statusStyle}">${statusText}</span>
        </div>
      </div>
      <div class="parking-grid" id="grid-${building.building_id}">
        ${spacesRes.data.map((space) => `
          <div class="parking-spot ${space.status.toLowerCase()}"
               data-space-id="${space.space_id}"
               data-space-code="${space.space_code}"
               data-status="${space.status}"
               title="${space.space_code} — ${space.status}"
               onclick="handleSpotClick(${space.space_id}, '${space.space_code}', '${space.status}')">
            <span class="parking-spot-icon">${space.status === 'AVAILABLE' ? '🟩' : '🟥'}</span>
            <span class="parking-spot-code">${space.space_code}</span>
          </div>
        `).join('')}
      </div>
    `;

    grid.appendChild(section);
  }
}

// ── Handle Spot Click ────────────────────────────────────────
async function handleSpotClick(spaceId, spaceCode, currentStatus) {
  if (currentStatus === 'AVAILABLE') {
    // Park a vehicle
    const usersRes = await api('/parking/users');
    if (!usersRes.success || !usersRes.data.length) {
      showNotification('No registered users found.', 'error');
      return;
    }

    // Find a user without an active session
    const availableUser = usersRes.data.find((u) => u.active_sessions === 0);
    if (!availableUser) {
      showNotification('All users currently have active parking sessions.', 'error');
      return;
    }

    const confirmed = confirm(
      `Park vehicle?\n\nSpace: ${spaceCode}\nUser: ${availableUser.full_name}\nPlate: ${availableUser.plate_number}`
    );
    if (!confirmed) return;

    const res = await apiPost('/parking/entry', {
      user_id: availableUser.user_id,
      space_id: spaceId,
    });

    if (res.success) {
      showNotification(`✅ ${availableUser.plate_number} parked at ${spaceCode}`, 'success');
      loadParkingMap();
      // Also refresh dashboard data in background
      loadBuildingSummary();
      loadAIRecommendation();
    } else {
      showNotification(`❌ ${res.error}`, 'error');
    }
  } else {
    // Vacate the space
    const confirmed = confirm(`Vacate space ${spaceCode}?`);
    if (!confirmed) return;

    const res = await apiPost('/parking/exit', { space_id: spaceId });

    if (res.success) {
      showNotification(`✅ Space ${spaceCode} is now available`, 'success');
      loadParkingMap();
      loadBuildingSummary();
      loadAIRecommendation();
    } else {
      showNotification(`❌ ${res.error}`, 'error');
    }
  }
}

// ── Notification Toast ───────────────────────────────────────
function showNotification(message, type = 'info') {
  // Remove existing notification
  const existing = document.querySelector('.toast-notification');
  if (existing) existing.remove();

  const toast = document.createElement('div');
  toast.className = 'toast-notification';
  toast.style.cssText = `
    position: fixed;
    bottom: 28px;
    right: 28px;
    padding: 14px 24px;
    border-radius: 12px;
    font-size: 0.88rem;
    font-weight: 500;
    color: #fff;
    z-index: 9999;
    animation: slideUp 0.3s ease;
    max-width: 400px;
    box-shadow: 0 8px 32px rgba(0,0,0,0.4);
    font-family: 'Inter', sans-serif;
    backdrop-filter: blur(12px);
    ${type === 'success'
      ? 'background: rgba(34,197,94,0.9); border: 1px solid rgba(34,197,94,0.5);'
      : type === 'error'
      ? 'background: rgba(239,68,68,0.9); border: 1px solid rgba(239,68,68,0.5);'
      : 'background: rgba(59,130,246,0.9); border: 1px solid rgba(59,130,246,0.5);'
    }
  `;
  toast.textContent = message;
  document.body.appendChild(toast);

  // Add slide-up animation
  const style = document.createElement('style');
  style.textContent = `
    @keyframes slideUp {
      from { opacity: 0; transform: translateY(20px); }
      to { opacity: 1; transform: translateY(0); }
    }
  `;
  document.head.appendChild(style);

  setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transform = 'translateY(20px)';
    toast.style.transition = 'all 0.3s ease';
    setTimeout(() => toast.remove(), 300);
  }, 3000);
}
