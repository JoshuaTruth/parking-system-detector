// ============================================================
// Smart Campus Parking — Parking Routes
// ============================================================

const express = require('express');
const router = express.Router();
const db = require('../config/db');

/**
 * POST /api/parking/entry
 * Record a vehicle entering a parking space.
 * Body: { user_id, space_id }
 */
router.post('/entry', async (req, res) => {
  const conn = await db.getConnection();
  try {
    const { user_id, space_id } = req.body;
    if (!user_id || !space_id) {
      return res.status(400).json({ success: false, error: 'user_id and space_id are required.' });
    }

    await conn.beginTransaction();

    // Check space availability
    const [spaces] = await conn.query(
      'SELECT status FROM parking_spaces WHERE space_id = ? FOR UPDATE',
      [space_id]
    );

    if (!spaces.length) {
      await conn.rollback();
      return res.status(404).json({ success: false, error: 'Parking space not found.' });
    }
    if (spaces[0].status === 'OCCUPIED') {
      await conn.rollback();
      return res.status(409).json({ success: false, error: 'Parking space is already occupied.' });
    }

    // Check if user already has an active session
    const [active] = await conn.query(
      'SELECT activity_id FROM parking_activity WHERE user_id = ? AND exit_time IS NULL',
      [user_id]
    );
    if (active.length) {
      await conn.rollback();
      return res.status(409).json({ success: false, error: 'User already has an active parking session.' });
    }

    // Update space status
    await conn.query(
      "UPDATE parking_spaces SET status = 'OCCUPIED' WHERE space_id = ?",
      [space_id]
    );

    // Create activity record
    const [result] = await conn.query(
      'INSERT INTO parking_activity (user_id, space_id, entry_time) VALUES (?, ?, NOW())',
      [user_id, space_id]
    );

    await conn.commit();

    res.status(201).json({
      success: true,
      data: { activity_id: result.insertId, message: 'Vehicle entry recorded.' },
    });
  } catch (err) {
    await conn.rollback();
    console.error('POST /api/parking/entry error:', err);
    res.status(500).json({ success: false, error: 'Failed to record entry.' });
  } finally {
    conn.release();
  }
});

/**
 * POST /api/parking/exit
 * Record a vehicle exiting a parking space.
 * Body: { activity_id } OR { user_id } OR { space_id }
 */
router.post('/exit', async (req, res) => {
  const conn = await db.getConnection();
  try {
    const { activity_id, user_id, space_id } = req.body;

    await conn.beginTransaction();

    // Find the active session
    let whereClause, whereParam;
    if (activity_id) {
      whereClause = 'activity_id = ?';
      whereParam = activity_id;
    } else if (user_id) {
      whereClause = 'user_id = ?';
      whereParam = user_id;
    } else if (space_id) {
      whereClause = 'space_id = ?';
      whereParam = space_id;
    } else {
      await conn.rollback();
      return res.status(400).json({
        success: false,
        error: 'Provide activity_id, user_id, or space_id.',
      });
    }

    const [sessions] = await conn.query(
      `SELECT activity_id, space_id FROM parking_activity
       WHERE ${whereClause} AND exit_time IS NULL
       LIMIT 1`,
      [whereParam]
    );

    if (!sessions.length) {
      await conn.rollback();
      return res.status(404).json({ success: false, error: 'No active parking session found.' });
    }

    const session = sessions[0];

    // Update exit time
    await conn.query(
      'UPDATE parking_activity SET exit_time = NOW() WHERE activity_id = ?',
      [session.activity_id]
    );

    // Free the space
    await conn.query(
      "UPDATE parking_spaces SET status = 'AVAILABLE' WHERE space_id = ?",
      [session.space_id]
    );

    await conn.commit();

    res.json({
      success: true,
      data: { activity_id: session.activity_id, message: 'Vehicle exit recorded.' },
    });
  } catch (err) {
    await conn.rollback();
    console.error('POST /api/parking/exit error:', err);
    res.status(500).json({ success: false, error: 'Failed to record exit.' });
  } finally {
    conn.release();
  }
});

/**
 * GET /api/parking/activity
 * Returns recent parking activity (last 50 records).
 */
router.get('/activity', async (req, res) => {
  try {
    const limit = Math.min(parseInt(req.query.limit, 10) || 50, 200);

    const [rows] = await db.query(`
      SELECT
        pa.activity_id,
        u.full_name,
        u.plate_number,
        u.role,
        ps.space_code,
        b.building_name,
        pa.entry_time,
        pa.exit_time,
        CASE WHEN pa.exit_time IS NULL THEN 'ACTIVE' ELSE 'COMPLETED' END AS session_status,
        CASE
          WHEN pa.exit_time IS NOT NULL
          THEN TIMESTAMPDIFF(MINUTE, pa.entry_time, pa.exit_time)
          ELSE TIMESTAMPDIFF(MINUTE, pa.entry_time, NOW())
        END AS duration_minutes
      FROM parking_activity pa
      JOIN users u ON u.user_id = pa.user_id
      JOIN parking_spaces ps ON ps.space_id = pa.space_id
      JOIN buildings b ON b.building_id = ps.building_id
      ORDER BY pa.entry_time DESC
      LIMIT ?
    `, [limit]);

    res.json({ success: true, data: rows });
  } catch (err) {
    console.error('GET /api/parking/activity error:', err);
    res.status(500).json({ success: false, error: 'Failed to fetch activity.' });
  }
});

/**
 * GET /api/parking/users
 * Returns all registered users.
 */
router.get('/users', async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT u.user_id, u.full_name, u.role, u.plate_number,
        (SELECT COUNT(*) FROM parking_activity pa WHERE pa.user_id = u.user_id AND pa.exit_time IS NULL) AS active_sessions
      FROM users u
      ORDER BY u.full_name
    `);
    res.json({ success: true, data: rows });
  } catch (err) {
    console.error('GET /api/parking/users error:', err);
    res.status(500).json({ success: false, error: 'Failed to fetch users.' });
  }
});

module.exports = router;
