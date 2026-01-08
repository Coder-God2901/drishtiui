/**
 * Crowd Forecasting Service
 * 
 * Simulates a production-grade ML inference pipeline (CNN+LSTM) for crowd density prediction.
 * This implementation mimics real-time ML behavior without external dependencies.
 * 
 * DESIGN PHILOSOPHY:
 * - Deterministic core logic with controlled randomness
 * - Realistic extrapolation based on historical trends
 * - Confidence scoring inversely proportional to variance
 * - Extensible architecture for real ML integration
 * 
 * @module crowdForecastingService
 */

import {
  Zone,
  ZoneHistoricalData,
  ForecastContext,
  ForecastInput,
  ForecastOutput,
  ZoneForecast,
  ForecastPrediction,
  RiskLevel,
  TimeHorizon,
  ForecastWarning,
  DensityThresholds,
  ForecastConfig,
} from '../types/forecast';

// ============================================================================
// CONFIGURATION
// ============================================================================

const DEFAULT_CONFIG: ForecastConfig = {
  timeHorizons: [5, 10, 15, 30],
  updateInterval: 10000, // 10 seconds
  historicalWindowSize: 20, // use last 20 data points
  simulatedInferenceDelay: [300, 600], // 300-600ms
  noiseLevel: 7, // ±7% random noise
  confidenceDecayFactor: 0.95, // confidence decreases with distance
};

const DENSITY_THRESHOLDS: DensityThresholds = {
  low: 2.5, // people per m²
  medium: 3.5,
  high: 4.5,
  // > 4.5 is CRITICAL
};

// Safety thresholds (WHO/ISO standards for crowd safety)
const MAX_SAFE_DENSITY = 5.5; // people per m² (panic threshold)
const COMFORT_DENSITY = 2.0; // people per m² (comfortable)

// ============================================================================
// CORE FORECASTING ENGINE
// ============================================================================

/**
 * Generate crowd density forecasts for all zones
 * 
 * @param zones - Current zone data
 * @param historicalData - Time-series density data
 * @param context - Event and environmental context
 * @returns Complete forecast output with predictions and warnings
 */
export function generateCrowdForecast(
  zones: Zone[],
  historicalData: ZoneHistoricalData[],
  context: ForecastContext
): ForecastOutput {
  const forecasts: ZoneForecast[] = [];
  const warnings: ForecastWarning[] = [];

  for (const zone of zones) {
    const zoneHistory = historicalData.find(h => h.zoneId === zone.id);
    
    if (!zoneHistory || zoneHistory.dataPoints.length < 3) {
      // Insufficient data - generate conservative forecast
      forecasts.push(generateFallbackForecast(zone));
      continue;
    }

    const forecast = generateZoneForecast(zone, zoneHistory, context);
    forecasts.push(forecast);

    // Generate warnings for high-risk predictions
    const highRiskWarnings = extractWarnings(forecast, context);
    warnings.push(...highRiskWarnings);
  }

  // Calculate global metrics
  const globalMetrics = {
    totalHighRiskZones: forecasts.filter(f => 
      f.predictions.some(p => p.riskLevel === 'HIGH')
    ).length,
    totalCriticalRiskZones: forecasts.filter(f => 
      f.predictions.some(p => p.riskLevel === 'CRITICAL')
    ).length,
    averageConfidence: forecasts.reduce((sum, f) => 
      sum + average(f.predictions.map(p => p.confidenceScore)), 0
    ) / forecasts.length,
    overallVenueDensity: average(zones.map(z => z.currentDensity)),
  };

  return {
    forecasts,
    globalMetrics,
    warnings: warnings.sort((a, b) => a.timeToImpact - b.timeToImpact),
    generatedAt: new Date(),
  };
}

/**
 * Generate forecast for a single zone using simulated ML inference
 */
function generateZoneForecast(
  zone: Zone,
  history: ZoneHistoricalData,
  context: ForecastContext
): ZoneForecast {
  const startTime = performance.now();

  // Extract density time series
  const densitySeries = history.dataPoints
    .slice(-DEFAULT_CONFIG.historicalWindowSize)
    .map(dp => dp.density);

  // Calculate trend metrics
  const trend = calculateTrend(densitySeries);
  const variance = calculateVariance(densitySeries);
  const momentum = calculateMomentum(densitySeries);

  // Generate predictions for each time horizon
  const predictions: ForecastPrediction[] = DEFAULT_CONFIG.timeHorizons.map(horizon => 
    generatePrediction(zone, trend, variance, momentum, horizon, context)
  );

  const inferenceTime = performance.now() - startTime;

  return {
    zoneId: zone.id,
    zoneName: zone.name,
    currentDensity: zone.currentDensity,
    currentRiskLevel: classifyRisk(zone.currentDensity),
    predictions,
    metadata: {
      modelVersion: 'v2.4.1-sim', // Simulated version
      generatedAt: new Date(),
      inferenceTime,
      dataQuality: calculateDataQuality(history.dataPoints),
    },
  };
}

/**
 * Generate prediction for specific time horizon
 */
function generatePrediction(
  zone: Zone,
  trend: number,
  variance: number,
  momentum: number,
  horizon: TimeHorizon,
  context: ForecastContext
): ForecastPrediction {
  // Base prediction: extrapolate current trend
  let predictedDensity = zone.currentDensity + (trend * horizon);

  // Apply momentum effect (acceleration/deceleration)
  predictedDensity += momentum * (horizon / 10) * 0.5;

  // Apply contextual factors
  predictedDensity *= calculateContextMultiplier(context, horizon);

  // Add realistic noise (simulates stochastic behavior)
  const noise = (Math.random() - 0.5) * 2 * (DEFAULT_CONFIG.noiseLevel / 100);
  predictedDensity *= (1 + noise);

  // Clamp to realistic bounds
  predictedDensity = Math.max(0, Math.min(predictedDensity, MAX_SAFE_DENSITY * 1.2));

  // Calculate confidence score
  const confidenceScore = calculateConfidence(variance, horizon, context);

  // Classify risk
  const riskLevel = classifyRisk(predictedDensity);

  // Estimate occupancy
  const areaEstimate = zone.area || (zone.capacity / 4); // assume 4 ppl/m² max
  const predictedOccupancy = Math.round(predictedDensity * areaEstimate);

  // Detect threshold crossing
  const thresholdCrossing = detectThresholdCrossing(
    zone.currentDensity,
    predictedDensity,
    horizon
  );

  return {
    timeHorizon: horizon,
    predictedDensity: Math.round(predictedDensity * 100) / 100,
    predictedOccupancy,
    confidenceScore: Math.round(confidenceScore),
    riskLevel,
    trendDirection: predictedDensity > zone.currentDensity 
      ? 'increasing' 
      : predictedDensity < zone.currentDensity 
      ? 'decreasing' 
      : 'stable',
    thresholdCrossing,
  };
}

// ============================================================================
// TREND ANALYSIS (Simulates LSTM pattern recognition)
// ============================================================================

/**
 * Calculate linear trend (slope) from time series
 * Uses least squares regression
 */
function calculateTrend(series: number[]): number {
  if (series.length < 2) return 0;

  const n = series.length;
  const indices = Array.from({ length: n }, (_, i) => i);
  
  const sumX = sum(indices);
  const sumY = sum(series);
  const sumXY = sum(indices.map((x, i) => x * series[i]));
  const sumX2 = sum(indices.map(x => x * x));

  const slope = (n * sumXY - sumX * sumY) / (n * sumX2 - sumX * sumX);
  
  return isNaN(slope) ? 0 : slope;
}

/**
 * Calculate variance (measure of stability)
 */
function calculateVariance(series: number[]): number {
  if (series.length < 2) return 0;
  
  const mean = average(series);
  const squaredDiffs = series.map(x => Math.pow(x - mean, 2));
  
  return average(squaredDiffs);
}

/**
 * Calculate momentum (rate of change of trend)
 * Simulates LSTM's ability to detect acceleration
 */
function calculateMomentum(series: number[]): number {
  if (series.length < 4) return 0;

  const midpoint = Math.floor(series.length / 2);
  const firstHalf = series.slice(0, midpoint);
  const secondHalf = series.slice(midpoint);

  const trend1 = calculateTrend(firstHalf);
  const trend2 = calculateTrend(secondHalf);

  return trend2 - trend1; // positive = accelerating
}

// ============================================================================
// CONTEXTUAL MODIFIERS (Simulates CNN spatial feature extraction)
// ============================================================================

/**
 * Calculate context-based density multiplier
 */
function calculateContextMultiplier(
  context: ForecastContext,
  horizon: TimeHorizon
): number {
  let multiplier = 1.0;

  // Time to event peak effect
  if (context.timeToEventPeak < 30 && context.timeToEventPeak > 0) {
    // As event approaches, density increases
    const peakProximity = 1 - (context.timeToEventPeak / 30);
    multiplier *= (1 + peakProximity * 0.3); // up to 30% increase
  } else if (context.timeToEventPeak < 0) {
    // During/after event, density may decrease
    multiplier *= 0.95;
  }

  // Gate congestion effect
  const congestedRatio = context.gateStates.congested / 
    (context.gateStates.open + context.gateStates.congested + 1);
  
  if (congestedRatio > 0.3) {
    // Congested gates slow inflow
    multiplier *= (1 - congestedRatio * 0.2);
  }

  // Weather effect
  if (context.weatherFactor < 0.5) {
    // Bad weather reduces crowd movement
    multiplier *= (0.8 + context.weatherFactor * 0.4);
  }

  // Closed gates reduce inflow for longer horizons
  if (context.gateStates.closed > 0 && horizon > 10) {
    multiplier *= 0.92;
  }

  return multiplier;
}

// ============================================================================
// CONFIDENCE SCORING
// ============================================================================

/**
 * Calculate prediction confidence score (0-100)
 * 
 * Factors:
 * - Data stability (lower variance = higher confidence)
 * - Prediction horizon (nearer = higher confidence)
 * - Data quality
 * - Contextual uncertainty
 */
function calculateConfidence(
  variance: number,
  horizon: TimeHorizon,
  context: ForecastContext
): number {
  // Base confidence starts high
  let confidence = 95;

  // Decrease with variance (instability)
  const variancePenalty = Math.min(variance * 5, 20);
  confidence -= variancePenalty;

  // Decrease with time horizon (uncertainty increases)
  const horizonPenalty = (horizon / 30) * 15;
  confidence -= horizonPenalty;

  // Weather uncertainty
  if (context.weatherFactor < 0.7) {
    confidence -= (1 - context.weatherFactor) * 10;
  }

  // Gate state uncertainty
  const gateUncertainty = context.gateStates.congested > 2 ? 5 : 0;
  confidence -= gateUncertainty;

  return Math.max(55, Math.min(98, confidence));
}

/**
 * Calculate data quality score based on history
 */
function calculateDataQuality(dataPoints: any[]): number {
  if (dataPoints.length < 5) return 60;
  if (dataPoints.length < 10) return 75;
  if (dataPoints.length < 20) return 85;
  return 95;
}

// ============================================================================
// RISK CLASSIFICATION
// ============================================================================

/**
 * Classify risk level based on density thresholds
 */
function classifyRisk(density: number): RiskLevel {
  if (density < DENSITY_THRESHOLDS.low) return 'LOW';
  if (density < DENSITY_THRESHOLDS.medium) return 'MEDIUM';
  if (density < DENSITY_THRESHOLDS.high) return 'HIGH';
  return 'CRITICAL';
}

/**
 * Detect if density will cross critical threshold
 */
function detectThresholdCrossing(
  currentDensity: number,
  predictedDensity: number,
  horizon: TimeHorizon
): { willCross: boolean; threshold: number; estimatedTime: number } | undefined {
  const criticalThreshold = DENSITY_THRESHOLDS.high;

  if (currentDensity < criticalThreshold && predictedDensity >= criticalThreshold) {
    // Estimate when threshold will be crossed
    const densityChange = predictedDensity - currentDensity;
    const thresholdGap = criticalThreshold - currentDensity;
    const estimatedTime = (thresholdGap / densityChange) * horizon;

    return {
      willCross: true,
      threshold: criticalThreshold,
      estimatedTime: Math.round(estimatedTime),
    };
  }

  return undefined;
}

// ============================================================================
// WARNING GENERATION
// ============================================================================

/**
 * Extract actionable warnings from forecast
 */
function extractWarnings(
  forecast: ZoneForecast,
  context: ForecastContext
): ForecastWarning[] {
  const warnings: ForecastWarning[] = [];

  for (const prediction of forecast.predictions) {
    // Critical density warning
    if (prediction.riskLevel === 'CRITICAL') {
      warnings.push({
        id: `${forecast.zoneId}-critical-${prediction.timeHorizon}`,
        severity: 'critical',
        zoneId: forecast.zoneId,
        zoneName: forecast.zoneName,
        message: `Critical density predicted: ${prediction.predictedDensity.toFixed(1)} ppl/m² in ${prediction.timeHorizon} minutes`,
        timeToImpact: prediction.timeHorizon,
        recommendedAction: 'Close entry gates and initiate crowd dispersal protocol',
      });
    }

    // High density warning
    if (prediction.riskLevel === 'HIGH' && prediction.timeHorizon <= 15) {
      warnings.push({
        id: `${forecast.zoneId}-high-${prediction.timeHorizon}`,
        severity: 'warning',
        zoneId: forecast.zoneId,
        zoneName: forecast.zoneName,
        message: `High congestion expected in ${forecast.zoneName} within ${prediction.timeHorizon} minutes`,
        timeToImpact: prediction.timeHorizon,
        recommendedAction: 'Deploy crowd management team and monitor closely',
      });
    }

    // Threshold crossing warning
    if (prediction.thresholdCrossing?.willCross) {
      warnings.push({
        id: `${forecast.zoneId}-threshold-${prediction.timeHorizon}`,
        severity: 'warning',
        zoneId: forecast.zoneId,
        zoneName: forecast.zoneName,
        message: `${forecast.zoneName} will exceed safe density in ~${prediction.thresholdCrossing.estimatedTime} minutes`,
        timeToImpact: prediction.thresholdCrossing.estimatedTime,
        recommendedAction: 'Prepare crowd redirection measures',
      });
    }
  }

  return warnings;
}

// ============================================================================
// FALLBACK & UTILITIES
// ============================================================================

/**
 * Generate conservative forecast when data is insufficient
 */
function generateFallbackForecast(zone: Zone): ZoneForecast {
  const predictions: ForecastPrediction[] = DEFAULT_CONFIG.timeHorizons.map(horizon => ({
    timeHorizon: horizon,
    predictedDensity: zone.currentDensity,
    predictedOccupancy: zone.occupancy || 0,
    confidenceScore: 60,
    riskLevel: classifyRisk(zone.currentDensity),
    trendDirection: 'stable' as const,
  }));

  return {
    zoneId: zone.id,
    zoneName: zone.name,
    currentDensity: zone.currentDensity,
    currentRiskLevel: classifyRisk(zone.currentDensity),
    predictions,
    metadata: {
      modelVersion: 'v2.4.1-sim',
      generatedAt: new Date(),
      inferenceTime: 50,
      dataQuality: 40,
    },
  };
}

// Math utilities
function sum(arr: number[]): number {
  return arr.reduce((a, b) => a + b, 0);
}

function average(arr: number[]): number {
  return arr.length > 0 ? sum(arr) / arr.length : 0;
}

/**
 * Simulate async ML inference delay
 */
export async function simulateInferenceDelay(): Promise<void> {
  const [min, max] = DEFAULT_CONFIG.simulatedInferenceDelay;
  const delay = min + Math.random() * (max - min);
  return new Promise(resolve => setTimeout(resolve, delay));
}

/**
 * Get current forecast configuration
 */
export function getForecastConfig(): ForecastConfig {
  return { ...DEFAULT_CONFIG };
}

/**
 * Get density thresholds
 */
export function getDensityThresholds(): DensityThresholds {
  return { ...DENSITY_THRESHOLDS };
}
