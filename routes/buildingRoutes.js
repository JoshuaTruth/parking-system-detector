// ============================================================
// Smart Campus Parking — Building Routes
// ============================================================

const express = require('express');
const router = express.Router();
const db = require('../config/db');

/**
 * GET /api/buildings
 * Returns all buildings with live occupancy counts.
 */
router.get('/', async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT
        b.building_id,
        b.building_name,
        b.building_code,
        b.total_spaces,
        COUNT(CASE WHEN ps.status = 'OCCUPIED' THEN 1 END) AS occupied,
        COUNT(CASE WHEN ps.status = 'AVAILABLE' THEN 1 END) AS available
      FROM buildings b
      LEFT JOIN parking_spaces ps ON ps.building_id = b.building_id
      GROUP BY b.building_id
      ORDER BY b.building_id
    `);

    res.json({ success: true, data: rows });
  } catch (err) {
    console.error('GET /api/buildings error:', err);
    res.status(500).json({ success: false, error: 'Failed to fetch buildings.' });
  }
});

/**
 * GET /api/buildings/:id/spaces
 * Returns all parking spaces for a specific building.
 */
router.get('/:id/spaces', async (req, res) => {
  try {
    const [rows] = await db.query(
      `SELECT space_id, space_code, status, updated_at
       FROM parking_spaces
       WHERE building_id = ?
       ORDER BY space_code`,
      [req.params.id]
    );

    res.json({ success: true, data: rows });
  } catch (err) {
    console.error('GET /api/buildings/:id/spaces error:', err);
    res.status(500).json({ success: false, error: 'Failed to fetch spaces.' });
  }
});

module.exports = router;
