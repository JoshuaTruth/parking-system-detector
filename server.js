// ============================================================
// Smart Campus Parking — Express Server
// ============================================================

require('dotenv').config();

const express = require('express');
const cors = require('cors');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

// ── Middleware ───────────────────────────────────────────────
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// ── Static files (frontend) ────────────────────────────────
app.use(express.static(path.join(__dirname, 'public')));

// ── API Routes ──────────────────────────────────────────────
app.use('/api/buildings', require('./routes/buildingRoutes'));
app.use('/api/parking',   require('./routes/parkingRoutes'));
app.use('/api/analytics', require('./routes/analyticsRoutes'));
app.use('/api/ai',        require('./routes/aiRoutes'));

// ── Health check ────────────────────────────────────────────
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// ── SPA fallback — serve index.html for all non-API routes ─
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// ── Start server ────────────────────────────────────────────
app.listen(PORT, () => {
  console.log(`\n🚗  Smart Campus Parking System`);
  console.log(`   Server running at http://localhost:${PORT}`);
  console.log(`   API base:  http://localhost:${PORT}/api\n`);
});
