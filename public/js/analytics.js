// ============================================================
// Smart Campus Parking — Analytics Page
// ============================================================

// Track chart instances to destroy before re-creating
const chartInstances = {};

function destroyChart(id) {
  if (chartInstances[id]) {
    chartInstances[id].destroy();
    delete chartInstances[id];
  }
}

// ── Chart.js Global Defaults ─────────────────────────────────
if (typeof Chart !== 'undefined') {
  Chart.defaults.color = '#94a3b8';
  Chart.defaults.borderColor = 'rgba(255,255,255,0.06)';
  Chart.defaults.font.family = "'Inter', sans-serif";
  Chart.defaults.font.size = 12;
  Chart.defaults.plugins.legend.labels.usePointStyle = true;
  Chart.defaults.plugins.legend.labels.padding = 16;
}

// ── Load All Analytics ───────────────────────────────────────
async function loadAnalytics() {
  await Promise.all([
    loadPeakHoursChart(),
    loadOccupancyChart(),
    loadDurationChart(),
    loadTrendsChart(),
  ]);
}

// ── Peak Hours Chart ─────────────────────────────────────────
async function loadPeakHoursChart() {
  const res = await api('/analytics/peak-hours');
  if (!res.success) return;

  const data = res.data.hourlyBreakdown;
  const labels = data.map((d) => formatHour(d.hour));
  const values = data.map((d) => d.entries);
  const peakHour = res.data.peakHour;

  const colors = data.map((d) =>
    d.hour === peakHour
      ? 'rgba(239, 68, 68, 0.85)'
      : 'rgba(59, 130, 246, 0.6)'
  );

  destroyChart('peak-hours');
  const ctx = document.getElementById('chart-peak-hours').getContext('2d');
  chartInstances['peak-hours'] = new Chart(ctx, {
    type: 'bar',
    data: {
      labels,
      datasets: [{
        label: 'Entries',
        data: values,
        backgroundColor: colors,
        borderRadius: 6,
        borderSkipped: false,
        barPercentage: 0.7,
      }],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { display: false },
        tooltip: {
          backgroundColor: 'rgba(26,31,54,0.95)',
          borderColor: 'rgba(255,255,255,0.1)',
          borderWidth: 1,
          cornerRadius: 8,
          padding: 12,
        },
      },
      scales: {
        y: {
          beginAtZero: true,
          ticks: { stepSize: 1 },
          grid: { color: 'rgba(255,255,255,0.04)' },
        },
        x: {
          grid: { display: false },
        },
      },
    },
  });
}

// ── Building Occupancy Comparison ────────────────────────────
async function loadOccupancyChart() {
  const res = await api('/analytics/occupancy');
  if (!res.success) return;

  const labels = res.data.map((d) => d.building_name);
  const rates = res.data.map((d) => parseFloat(d.occupancy_rate));

  const bgColors = rates.map((r) =>
    r >= 80 ? 'rgba(239, 68, 68, 0.7)'
    : r >= 50 ? 'rgba(245, 158, 11, 0.7)'
    : 'rgba(34, 197, 94, 0.7)'
  );

  const borderColors = rates.map((r) =>
    r >= 80 ? '#ef4444'
    : r >= 50 ? '#f59e0b'
    : '#22c55e'
  );

  destroyChart('occupancy');
  const ctx = document.getElementById('chart-occupancy').getContext('2d');
  chartInstances['occupancy'] = new Chart(ctx, {
    type: 'doughnut',
    data: {
      labels,
      datasets: [{
        data: rates,
        backgroundColor: bgColors,
        borderColor: borderColors,
        borderWidth: 2,
        hoverOffset: 8,
      }],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      cutout: '60%',
      plugins: {
        legend: {
          position: 'bottom',
        },
        tooltip: {
          backgroundColor: 'rgba(26,31,54,0.95)',
          borderColor: 'rgba(255,255,255,0.1)',
          borderWidth: 1,
          cornerRadius: 8,
          padding: 12,
          callbacks: {
            label: (ctx) => `${ctx.label}: ${ctx.parsed}% occupied`,
          },
        },
      },
    },
  });
}

// ── Average Duration Chart ───────────────────────────────────
async function loadDurationChart() {
  const res = await api('/analytics/duration');
  if (!res.success) return;

  const labels = res.data.map((d) => d.building_name);
  const minutes = res.data.map((d) => d.avg_duration_minutes);
  const hours = minutes.map((m) => (m / 60).toFixed(1));

  destroyChart('duration');
  const ctx = document.getElementById('chart-duration').getContext('2d');
  chartInstances['duration'] = new Chart(ctx, {
    type: 'bar',
    data: {
      labels,
      datasets: [{
        label: 'Avg Duration (hours)',
        data: hours,
        backgroundColor: [
          'rgba(139, 92, 246, 0.6)',
          'rgba(6, 182, 212, 0.6)',
          'rgba(236, 72, 153, 0.6)',
        ],
        borderColor: ['#8b5cf6', '#06b6d4', '#ec4899'],
        borderWidth: 2,
        borderRadius: 8,
        borderSkipped: false,
        barPercentage: 0.5,
      }],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      indexAxis: 'y',
      plugins: {
        legend: { display: false },
        tooltip: {
          backgroundColor: 'rgba(26,31,54,0.95)',
          borderColor: 'rgba(255,255,255,0.1)',
          borderWidth: 1,
          cornerRadius: 8,
          padding: 12,
          callbacks: {
            label: (ctx) => `${ctx.parsed.x} hours average`,
          },
        },
      },
      scales: {
        x: {
          beginAtZero: true,
          grid: { color: 'rgba(255,255,255,0.04)' },
          title: { display: true, text: 'Hours', color: '#64748b' },
        },
        y: {
          grid: { display: false },
        },
      },
    },
  });
}

// ── Daily Trends Chart ───────────────────────────────────────
async function loadTrendsChart() {
  const res = await api('/analytics/trends');
  if (!res.success || !res.data.length) return;

  // Group by building
  const buildingMap = {};
  res.data.forEach((row) => {
    if (!buildingMap[row.building_name]) {
      buildingMap[row.building_name] = [];
    }
    buildingMap[row.building_name].push(row);
  });

  // Get unique dates
  const dates = [...new Set(res.data.map((r) => r.date))].sort();
  const dateLabels = dates.map((d) => {
    const dt = new Date(d);
    return dt.toLocaleDateString('en-UG', { month: 'short', day: 'numeric' });
  });

  const buildingColors = {
    'Main Hall':     { bg: 'rgba(59, 130, 246, 0.3)',  border: '#3b82f6' },
    'Library':       { bg: 'rgba(245, 158, 11, 0.3)',  border: '#f59e0b' },
    'Science Block': { bg: 'rgba(34, 197, 94, 0.3)',   border: '#22c55e' },
  };

  const datasets = Object.entries(buildingMap).map(([name, rows]) => {
    const color = buildingColors[name] || { bg: 'rgba(139,92,246,0.3)', border: '#8b5cf6' };
    const dataPoints = dates.map((date) => {
      const match = rows.find((r) => r.date === date);
      return match ? match.total_entries : 0;
    });

    return {
      label: name,
      data: dataPoints,
      backgroundColor: color.bg,
      borderColor: color.border,
      borderWidth: 2,
      fill: true,
      tension: 0.4,
      pointRadius: 4,
      pointHoverRadius: 6,
    };
  });

  destroyChart('trends');
  const ctx = document.getElementById('chart-trends').getContext('2d');
  chartInstances['trends'] = new Chart(ctx, {
    type: 'line',
    data: { labels: dateLabels, datasets },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      interaction: { mode: 'index', intersect: false },
      plugins: {
        legend: { position: 'bottom' },
        tooltip: {
          backgroundColor: 'rgba(26,31,54,0.95)',
          borderColor: 'rgba(255,255,255,0.1)',
          borderWidth: 1,
          cornerRadius: 8,
          padding: 12,
        },
      },
      scales: {
        y: {
          beginAtZero: true,
          ticks: { stepSize: 1 },
          grid: { color: 'rgba(255,255,255,0.04)' },
          title: { display: true, text: 'Entries', color: '#64748b' },
        },
        x: {
          grid: { display: false },
        },
      },
    },
  });
}
