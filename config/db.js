// ============================================================
// Smart Campus Parking — Database Connection Pool
// ============================================================

const mysql = require('mysql2/promise');

const pool = mysql.createPool({
  host:     process.env.DB_HOST || 'localhost',
  port:     parseInt(process.env.DB_PORT, 10) || 3306,
  user:     process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'campus_parking',

  // Pool settings
  waitForConnections: true,
  connectionLimit:    10,
  queueLimit:         0,

  // Timezone
  timezone: '+00:00',

  // Return rows as plain objects
  typeCast: true,
});

module.exports = pool;
