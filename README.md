# 🅿️ Smart Campus Parking Space Finder System

A full-stack web application for managing university campus parking with **real-time availability tracking**, **rule-based AI recommendations**, and **visual analytics**.

![Node.js](https://img.shields.io/badge/Node.js-18+-green?logo=node.js)
![MySQL](https://img.shields.io/badge/MySQL-8.0+-blue?logo=mysql)
![License](https://img.shields.io/badge/License-MIT-yellow)

---

## ✨ Features

- **Real-time Dashboard** — Live parking availability for 3 campus buildings (45 total spaces)
- **Interactive Parking Map** — Click-to-park and click-to-vacate with visual grid layout
- **AI Recommendation Engine** — Rule-based system that suggests the best parking location
- **Congestion Prediction** — Predicts traffic patterns using historical entry data
- **Analytics & Charts** — Peak hours, occupancy comparison, duration analysis, daily trends
- **Activity Log** — Complete vehicle entry/exit history with duration tracking

## 🏗️ Architecture

```
┌──────────────────────────────────┐
│         Browser (SPA)            │
│  Dashboard │ Map │ Analytics     │
└──────────────┬───────────────────┘
               │ REST API
┌──────────────▼───────────────────┐
│      Express.js Server           │
│  Routes → AI Engine → MySQL      │
└──────────────┬───────────────────┘
               │
┌──────────────▼───────────────────┐
│        MySQL Database            │
│  5 tables, normalized schema     │
└──────────────────────────────────┘
```

## 🚀 Quick Start

### Prerequisites

- **Node.js** 18+ ([download](https://nodejs.org))
- **MySQL** 8.0+ ([download](https://dev.mysql.com/downloads/))

### 1. Clone & Install

```bash
git clone https://github.com/YOUR_USERNAME/smart-campus-parking.git
cd smart-campus-parking
npm install
```

### 2. Setup Database

```bash
# Start MySQL and run the schema + seed scripts:
mysql -u root < database/schema.sql
mysql -u root < database/seed.sql
```

Or run them from the MySQL CLI:

```sql
SOURCE database/schema.sql;
SOURCE database/seed.sql;
```

### 3. Configure Environment

Edit `.env` with your MySQL credentials:

```env
PORT=3000
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=
DB_NAME=campus_parking
```

### 4. Start the Server

```bash
npm run dev
```

Open **http://localhost:3000** in your browser.

## 📡 API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/api/buildings` | All buildings with occupancy stats |
| `GET` | `/api/buildings/:id/spaces` | Parking spaces for a building |
| `POST` | `/api/parking/entry` | Record vehicle entry (`{ user_id, space_id }`) |
| `POST` | `/api/parking/exit` | Record vehicle exit (`{ space_id }` or `{ user_id }`) |
| `GET` | `/api/parking/activity` | Recent activity log |
| `GET` | `/api/parking/users` | Registered users |
| `GET` | `/api/analytics/occupancy` | Current occupancy rates |
| `GET` | `/api/analytics/peak-hours` | Peak hour analysis |
| `GET` | `/api/analytics/duration` | Avg parking duration per building |
| `GET` | `/api/analytics/trends` | Daily usage trends (7 days) |
| `GET` | `/api/ai/recommendation` | AI parking recommendation |
| `GET` | `/api/ai/congestion` | Congestion classification |
| `GET` | `/api/ai/predict` | Congestion prediction |

## 🧠 AI Logic (Rule-Based)

The system uses **rule-based intelligence** — no machine learning frameworks required.

### Occupancy Classification
| Occupancy Rate | Classification |
|---------------|---------------|
| ≥ 80% | 🔴 LIKELY FULL |
| 50–79% | 🟡 MODERATE |
| < 50% | 🟢 AVAILABLE |

### Recommendation Engine
Selects the building with the **highest number of available spaces** and provides a confidence rating.

### Congestion Prediction
Analyzes historical entry patterns to identify **peak hours** and predicts current traffic level based on time-of-day rules.

## 🗄️ Database Schema

| Table | Description |
|-------|-------------|
| `buildings` | 3 campus buildings (Main Hall, Library, Science Block) |
| `parking_spaces` | 45 spaces (15 per building) with AVAILABLE/OCCUPIED status |
| `users` | Registered users (students & staff) with plate numbers |
| `parking_activity` | Entry/exit logs with timestamps |
| `parking_analytics` | Daily occupancy snapshots for historical analysis |

## 📁 Project Structure

```
smart-campus-parking/
├── config/
│   └── db.js                 # MySQL connection pool
├── database/
│   ├── schema.sql            # Database schema
│   └── seed.sql              # Sample data
├── public/
│   ├── css/
│   │   └── styles.css        # Design system
│   ├── js/
│   │   ├── app.js            # Core routing & utilities
│   │   ├── dashboard.js      # Dashboard page
│   │   ├── parkingMap.js     # Parking map page
│   │   └── analytics.js      # Analytics page
│   └── index.html            # SPA shell
├── routes/
│   ├── aiRoutes.js           # AI recommendation endpoints
│   ├── analyticsRoutes.js    # Analytics endpoints
│   ├── buildingRoutes.js     # Building endpoints
│   └── parkingRoutes.js      # Parking entry/exit endpoints
├── services/
│   └── aiEngine.js           # Rule-based AI engine
├── .env                      # Environment config
├── .gitignore
├── package.json
├── README.md
└── server.js                 # Express entry point
```

## 📄 License

MIT License — see [LICENSE](LICENSE) for details.
