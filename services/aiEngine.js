// ============================================================
// Smart Campus Parking — AI Engine (Rule-Based)
// ============================================================

/**
 * Classify occupancy level based on occupancy rate percentage.
 * @param {number} rate - Occupancy rate (0–100)
 * @returns {{ level: string, color: string, description: string }}
 */
function classifyOccupancy(rate) {
  if (rate >= 80) {
    return {
      level: 'LIKELY FULL',
      color: '#ef4444',
      description: 'This area is nearly full. Consider alternative locations.',
    };
  }
  if (rate >= 50) {
    return {
      level: 'MODERATE',
      color: '#f59e0b',
      description: 'Moderate availability. Spaces are filling up.',
    };
  }
  return {
    level: 'AVAILABLE',
    color: '#22c55e',
    description: 'Plenty of spaces available.',
  };
}

/**
 * Recommend the best building to park in based on current availability.
 * @param {Array<{ building_id: number, building_name: string, total_spaces: number, occupied: number }>} buildings
 * @returns {{ recommended: object, reason: string, all: Array }}
 */
function recommendParking(buildings) {
  // Calculate availability for each building
  const ranked = buildings
    .map((b) => {
      const available = b.total_spaces - b.occupied;
      const occupancyRate = (b.occupied / b.total_spaces) * 100;
      return {
        ...b,
        available,
        occupancyRate: Math.round(occupancyRate * 100) / 100,
        classification: classifyOccupancy(occupancyRate),
      };
    })
    .sort((a, b) => b.available - a.available); // Most available first

  const best = ranked[0];

  if (best.available === 0) {
    return {
      recommended: null,
      reason: 'All parking locations are currently full. Please try again later.',
      all: ranked,
    };
  }

  return {
    recommended: best,
    reason: `Best parking location: ${best.building_name} — ${best.available} of ${best.total_spaces} spaces available (${best.classification.level})`,
    all: ranked,
  };
}

/**
 * Predict congestion using historical data and time-of-day rules.
 * @param {Array<{ hour: number, count: number }>} hourlyData - entries grouped by hour
 * @param {number} currentHour - current hour (0-23)
 * @returns {{ prediction: string, confidence: string, peakHours: number[], currentLoad: string }}
 */
function predictCongestion(hourlyData, currentHour) {
  // Find peak hours (top 3 hours by entry count)
  const sorted = [...hourlyData].sort((a, b) => b.count - a.count);
  const peakHours = sorted.slice(0, 3).map((d) => d.hour);

  // Determine if current hour is within or near a peak
  const isCurrentPeak = peakHours.includes(currentHour);
  const isNearPeak = peakHours.some((h) => Math.abs(h - currentHour) <= 1);

  let prediction, confidence, currentLoad;

  if (isCurrentPeak) {
    prediction = 'HIGH CONGESTION expected';
    confidence = 'High';
    currentLoad = 'Peak';
  } else if (isNearPeak) {
    prediction = 'MODERATE CONGESTION expected';
    confidence = 'Medium';
    currentLoad = 'Near-Peak';
  } else if (currentHour >= 7 && currentHour <= 17) {
    prediction = 'NORMAL TRAFFIC expected';
    confidence = 'Medium';
    currentLoad = 'Normal';
  } else {
    prediction = 'LOW TRAFFIC expected';
    confidence = 'High';
    currentLoad = 'Off-Peak';
  }

  return {
    prediction,
    confidence,
    peakHours,
    currentLoad,
    currentHour,
  };
}

/**
 * Analyze parking duration trends.
 * @param {number} avgMinutes - Average parking duration in minutes
 * @returns {{ category: string, recommendation: string }}
 */
function analyzeDuration(avgMinutes) {
  if (avgMinutes > 360) {
    return {
      category: 'Long-term',
      recommendation: 'Most users park for extended periods. Consider reserved long-term zones.',
    };
  }
  if (avgMinutes > 120) {
    return {
      category: 'Medium-term',
      recommendation: 'Average parking duration is moderate. Current space allocation is efficient.',
    };
  }
  return {
    category: 'Short-term',
    recommendation: 'High turnover detected. Spaces free up frequently — good for short visits.',
  };
}

module.exports = {
  classifyOccupancy,
  recommendParking,
  predictCongestion,
  analyzeDuration,
};
