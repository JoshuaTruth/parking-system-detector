-- ============================================================
-- Smart Campus Parking Space Finder System
-- Database Schema
-- ============================================================

CREATE DATABASE IF NOT EXISTS campus_parking
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE campus_parking;

-- ------------------------------------------------------------
-- 1. Buildings
-- ------------------------------------------------------------
CREATE TABLE buildings (
  building_id   INT AUTO_INCREMENT PRIMARY KEY,
  building_name VARCHAR(100) NOT NULL UNIQUE,
  building_code VARCHAR(10)  NOT NULL UNIQUE,
  total_spaces  INT          NOT NULL DEFAULT 15,
  created_at    TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- ------------------------------------------------------------
-- 2. Parking Spaces
-- ------------------------------------------------------------
CREATE TABLE parking_spaces (
  space_id    INT AUTO_INCREMENT PRIMARY KEY,
  building_id INT         NOT NULL,
  space_code  VARCHAR(10) NOT NULL UNIQUE,
  status      ENUM('AVAILABLE','OCCUPIED') NOT NULL DEFAULT 'AVAILABLE',
  updated_at  TIMESTAMP   NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

  CONSTRAINT fk_space_building
    FOREIGN KEY (building_id) REFERENCES buildings(building_id)
    ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE INDEX idx_space_building ON parking_spaces(building_id);
CREATE INDEX idx_space_status   ON parking_spaces(status);

-- ------------------------------------------------------------
-- 3. Users
-- ------------------------------------------------------------
CREATE TABLE users (
  user_id      INT AUTO_INCREMENT PRIMARY KEY,
  full_name    VARCHAR(150)              NOT NULL,
  role         ENUM('STUDENT','STAFF')   NOT NULL,
  plate_number VARCHAR(20)               NOT NULL UNIQUE,
  email        VARCHAR(200)              DEFAULT NULL,
  created_at   TIMESTAMP                 NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE INDEX idx_user_plate ON users(plate_number);

-- ------------------------------------------------------------
-- 4. Parking Activity
-- ------------------------------------------------------------
CREATE TABLE parking_activity (
  activity_id INT AUTO_INCREMENT PRIMARY KEY,
  user_id     INT       NOT NULL,
  space_id    INT       NOT NULL,
  entry_time  DATETIME  NOT NULL DEFAULT CURRENT_TIMESTAMP,
  exit_time   DATETIME  DEFAULT NULL,

  CONSTRAINT fk_activity_user
    FOREIGN KEY (user_id) REFERENCES users(user_id)
    ON DELETE CASCADE,

  CONSTRAINT fk_activity_space
    FOREIGN KEY (space_id) REFERENCES parking_spaces(space_id)
    ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE INDEX idx_activity_entry ON parking_activity(entry_time);
CREATE INDEX idx_activity_exit  ON parking_activity(exit_time);
CREATE INDEX idx_activity_user  ON parking_activity(user_id);
CREATE INDEX idx_activity_space ON parking_activity(space_id);

-- ------------------------------------------------------------
-- 5. Parking Analytics (daily snapshots)
-- ------------------------------------------------------------
CREATE TABLE parking_analytics (
  id                  INT AUTO_INCREMENT PRIMARY KEY,
  building_id         INT          NOT NULL,
  snapshot_date       DATE         NOT NULL,
  avg_occupancy_rate  DECIMAL(5,2) NOT NULL DEFAULT 0.00,
  peak_hour           TINYINT      DEFAULT NULL,   -- 0-23
  total_entries       INT          NOT NULL DEFAULT 0,

  CONSTRAINT fk_analytics_building
    FOREIGN KEY (building_id) REFERENCES buildings(building_id)
    ON DELETE CASCADE,

  UNIQUE KEY uq_analytics_building_date (building_id, snapshot_date)
) ENGINE=InnoDB;
