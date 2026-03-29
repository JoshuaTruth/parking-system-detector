// ============================================================
// Smart Campus Parking — AI Routes
// ============================================================

const express = require('express');
const router = express.Router();
const db = require('../config/db');
const ai = require('../services/aiEngine');

/**
 * GET /api/ai/recommendation
 * Returns the AI-recommended best parking location.
 */
router.get('/recommendation', async (req, res) => {
  try {
    const [buildings] = await db.query(`
      SELECT
        b.building_id,
        b.building_name,
        b.building_code,
        b.total_spaces,
        COUNT(CASE WHEN ps.status = 'OCCUPIED' THEN 1 END) AS occupied
      FROM buildings b
      LEFT JOIN parking_spaces ps ON ps.building_id = b.building_id
      GROUP BY b.building_id
    `);

    const recommendation = ai.recommendParking(buildings);

    res.json({ success: true, data: recommendation });
  } catch (err) {
    console.error('GET /api/ai/recommendation error:', err);
    res.status(500).json({ success: false, error: 'Failed to generate recommendation.' });
  }
});

/**
 * GET /api/ai/congestion
 * Returns congestion classification for each building.
 */
router.get('/congestion', async (req, res) => {
  try {
    const [buildings] = await db.query(`
      SELECT
        b.building_id,
        b.building_name,
        b.building_code,
        b.total_spaces,
        COUNT(CASE WHEN ps.status = 'OCCUPIED' THEN 1 END) AS occupied
      FROM buildings b
      LEFT JOIN parking_spaces ps ON ps.building_id = b.building_id
      GROUP BY b.building_id
    `);

    const result = buildings.map((b) => {
      const rate = (b.occupied / b.total_spaces) * 100;
      return {
        building_id: b.building_id,
        building_name: b.building_name,
        building_code: b.building_code,
        total_spaces: b.total_spaces,
        occupied: b.occupied,
        available: b.total_spaces - b.occupied,
        occupancy_rate: Math.round(rate * 100) / 100,
        classification: ai.classifyOccupancy(rate),
      };
    });

    res.json({ success: true, data: result });
  } catch (err) {
    console.error('GET /api/ai/congestion error:', err);
    res.status(500).json({ success: false, error: 'Failed to classify congestion.' });
  }
});

/**
 * GET /api/ai/predict
 * Predict congestion based on historical patterns.
 */
router.get('/predict', async (req, res) => {
  try {
    const [hourlyData] = await db.query(`
      SELECT
        HOUR(entry_time) AS hour,
        COUNT(*) AS count
      FROM parking_activity
      GROUP BY HOUR(entry_time)
      ORDER BY hour
    `);

    const currentHour = new Date().getHours();
    const prediction = ai.predictCongestion(hourlyData, currentHour);

    // Also get average duration for analysis
    const [durationData] = await db.query(`
      SELECT ROUND(AVG(TIMESTAMPDIFF(MINUTE, entry_time, exit_time)), 0) AS avg_minutes
      FROM parking_activity
      WHERE exit_time IS NOT NULL
    `);

    const durationAnalysis = ai.analyzeDuration(durationData[0]?.avg_minutes || 0);

    res.json({
      success: true,
      data: {
        congestion: prediction,
        duration: durationAnalysis,
      },
    });
  } catch (err) {
    console.error('GET /api/ai/predict error:', err);
    res.status(500).json({ success: false, error: 'Failed to predict congestion.' });
  }
});

module.exports = router;
