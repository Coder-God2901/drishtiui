/**
 * TypeScript type definitions for AI Crowd Forecasting System
 * 
 * This module defines strict types for the simulated CNN+LSTM forecasting engine.
 * These types are designed to be forward-compatible with real ML backend integration.
 */

/**
 * Represents a physical zone within the venue
 */
export interface Zone {
  id: string;
  name: string;
  currentDensity: number; // people per square meter
  capacity: number; // maximum people
  area?: number; // square meters
  occupancy?: number; // current number of people
  coordinates?: [number, number]; // [lat, lng]
  trend?: 'rising' | 'falling' | 'stable';
}

/**
 * Historical time-series data point for a zone
 */
export interface HistoricalDataPoint {
  timestamp: Date;
  density: number; // people per square meter
  occupancy: number; // actual count
}

/**
 * Historical data container for a single zone
 */
export interface ZoneHistoricalData {
  zoneId: string;
  dataPoints: HistoricalDataPoint[];
}

/**
 * Contextual information affecting crowd behavior
 */
export interface ForecastContext {
  timeToEventPeak: number; // minutes until main event starts
  gateStates: {
    open: number;
    closed: number;
    congested: number;
  };
  weatherFactor: number; // 0.0 - 1.0 (1.0 = perfect weather)
  currentTime?: Date;
  eventPhase?: 'pre-event' | 'active' | 'post-event';
}

/**
 * Risk level classification based on crowd density thresholds
 */
export type RiskLevel = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';

/**
 * Time horizon for predictions (in minutes)
 */
export type TimeHorizon = 5 | 10 | 15 | 30;

/**
 * Single forecast prediction for a specific time horizon
 */
export interface ForecastPrediction {
  timeHorizon: TimeHorizon; // minutes into future
  predictedDensity: number; // people per square meter
  predictedOccupancy: number; // estimated people count
  confidenceScore: number; // 0-100
  riskLevel: RiskLevel;
  trendDirection: 'increasing' | 'decreasing' | 'stable';
  thresholdCrossing?: {
    willCross: boolean;
    threshold: number;
    estimatedTime: number; // minutes
  };
}

/**
 * Complete forecast output for a single zone
 */
export interface ZoneForecast {
  zoneId: string;
  zoneName: string;
  currentDensity: number;
  currentRiskLevel: RiskLevel;
  predictions: ForecastPrediction[];
  metadata: {
    modelVersion: string;
    generatedAt: Date;
    inferenceTime: number; // milliseconds
    dataQuality: number; // 0-100
  };
}

/**
 * Input parameters for forecast generation
 */
export interface ForecastInput {
  zones: Zone[];
  historicalData: ZoneHistoricalData[];
  context: ForecastContext;
}

/**
 * Complete forecast output for all zones
 */
export interface ForecastOutput {
  forecasts: ZoneForecast[];
  globalMetrics: {
    totalHighRiskZones: number;
    totalCriticalRiskZones: number;
    averageConfidence: number;
    overallVenueDensity: number;
  };
  warnings: ForecastWarning[];
  generatedAt: Date;
}

/**
 * Warning message generated from forecast analysis
 */
export interface ForecastWarning {
  id: string;
  severity: 'info' | 'warning' | 'critical';
  zoneId: string;
  zoneName: string;
  message: string;
  timeToImpact: number; // minutes
  recommendedAction?: string;
}

/**
 * Configuration for forecast engine
 */
export interface ForecastConfig {
  timeHorizons: TimeHorizon[];
  updateInterval: number; // milliseconds
  historicalWindowSize: number; // number of data points to use
  simulatedInferenceDelay: [number, number]; // [min, max] ms
  noiseLevel: number; // percentage (e.g., 10 = ±10%)
  confidenceDecayFactor: number; // 0-1
}

/**
 * Density thresholds for risk level classification
 */
export interface DensityThresholds {
  low: number; // ppl/m² - below this is LOW risk
  medium: number; // ppl/m² - below this is MEDIUM risk
  high: number; // ppl/m² - below this is HIGH risk
  // above high threshold is CRITICAL
}
