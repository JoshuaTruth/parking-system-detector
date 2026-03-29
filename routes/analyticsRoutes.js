// ============================================================
// Smart Campus Parking — Analytics Routes
// ============================================================

const express = require('express');
const router = express.Router();
const db = require('../config/db');

/**
 * GET /api/analytics/occupancy
 * Current occupancy rate per building.
 */
router.get('/occupancy', async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT
        b.building_id,
        b.building_name,
        b.building_code,
        b.total_spaces,
        COUNT(CASE WHEN ps.status = 'OCCUPIED' THEN 1 END) AS occupied,
        ROUND(
          COUNT(CASE WHEN ps.status = 'OCCUPIED' THEN 1 END) / b.total_spaces * 100, 2
        ) AS occupancy_rate
      FROM buildings b
      LEFT JOIN parking_spaces ps ON ps.building_id = b.building_id
      GROUP BY b.building_id
      ORDER BY occupancy_rate DESC
    `);

    res.json({ success: true, data: rows });
  } catch (err) {
    console.error('GET /api/analytics/occupancy error:', err);
    res.status(500).json({ success: false, error: 'Failed to fetch occupancy.' });
  }
});

/**
 * GET /api/analytics/peak-hours
 * Peak parking hours based on historical entry times.
 */
router.get('/peak-hours', async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT
        HOUR(entry_time) AS hour,
        COUNT(*) AS entries
      FROM parking_activity
      GROUP BY HOUR(entry_time)
      ORDER BY hour
    `);

    // Find the peak hour
    const peak = rows.reduce((max, row) => (row.entries > max.entries ? row : max), rows[0] || { hour: 0, entries: 0 });

    res.json({
      success: true,
      data: {
        hourlyBreakdown: rows,
        peakHour: peak.hour,
        peakEntries: peak.entries,
      },
    });
  } catch (err) {
    console.error('GET /api/analytics/peak-hours error:', err);
    res.status(500).json({ success: false, error: 'Failed to fetch peak hours.' });
  }
});

/**
 * GET /api/analytics/duration
 * Average parking duration per building.
 */
router.get('/duration', async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT
        b.building_name,
        b.building_code,
        ROUND(AVG(TIMESTAMPDIFF(MINUTE, pa.entry_time, pa.exit_time)), 0) AS avg_duration_minutes,
        COUNT(*) AS total_completed_sessions
      FROM parking_activity pa
      JOIN parking_spaces ps ON ps.space_id = pa.space_id
      JOIN buildings b ON b.building_id = ps.building_id
      WHERE pa.exit_time IS NOT NULL
      GROUP BY b.building_id
      ORDER BY avg_duration_minutes DESC
    `);

    res.json({ success: true, data: rows });
  } catch (err) {
    console.error('GET /api/analytics/duration error:', err);
    res.status(500).json({ success: false, error: 'Failed to fetch duration.' });
  }
});

/**
 * GET /api/analytics/trends
 * Daily usage trends over the past 7 days.
 */
router.get('/trends', async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT
        DATE(entry_time) AS date,
        b.building_name,
        b.building_code,
        COUNT(*) AS total_entries
      FROM parking_activity pa
      JOIN parking_spaces ps ON ps.space_id = pa.space_id
      JOIN buildings b ON b.building_id = ps.building_id
      WHERE entry_time >= DATE_SUB(CURDATE(), INTERVAL 7 DAY)
      GROUP BY DATE(entry_time), b.building_id
      ORDER BY date, b.building_id
    `);

    res.json({ success: true, data: rows });
  } catch (err) {
    console.error('GET /api/analytics/trends error:', err);
    res.status(500).json({ success: false, error: 'Failed to fetch trends.' });
  }
});

/**
 * GET /api/analytics/building-history
 * Historical occupancy snapshots from parking_analytics table.
 */
router.get('/building-history', async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT
        pa.snapshot_date,
        b.building_name,
        b.building_code,
        pa.avg_occupancy_rate,
        pa.peak_hour,
        pa.total_entries
      FROM parking_analytics pa
      JOIN buildings b ON b.building_id = pa.building_id
      ORDER BY pa.snapshot_date DESC, b.building_id
    `);

    res.json({ success: true, data: rows });
  } catch (err) {
    console.error('GET /api/analytics/building-history error:', err);
    res.status(500).json({ success: false, error: 'Failed to fetch building history.' });
  }
});

module.exports = router;
