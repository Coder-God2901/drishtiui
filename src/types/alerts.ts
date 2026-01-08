/**
 * Type definitions for Predictive Safety Alerts
 * 
 * Predictive alerts are generated from crowd forecasting data and represent
 * potential safety concerns that MAY occur in the near future. They are
 * advisory in nature and require human judgment before action.
 * 
 * @module types/alerts
 */

/**
 * Alert severity levels
 * Maps to forecast risk levels but represents uncertainty
 */
export type AlertSeverity = 'MEDIUM' | 'HIGH' | 'CRITICAL';

/**
 * Alert lifecycle status
 */
export type AlertStatus = 
  | 'active'       // Alert is active and requires attention
  | 'acknowledged' // Human has seen the alert
  | 'escalated'    // Alert severity increased due to persistence
  | 'downgraded'   // Confidence dropped, risk decreased
  | 'resolved'     // Risk no longer present
  | 'converted';   // Converted to actual incident

/**
 * Predictive alert object
 * Represents a potential future safety concern
 */
export interface PredictiveAlert {
  id: string;
  zoneId: string;
  zoneName: string;
  severity: AlertSeverity;
  status: AlertStatus;
  
  // Prediction details
  predictedDensity: number; // people per m²
  currentDensity: number;
  predictedTime: number; // minutes until risk materializes
  timeHorizon: number; // forecast horizon used (5, 10, 15, 30)
  
  // Confidence and reliability
  confidenceScore: number; // 0-100
  dataQuality: number; // 0-100
  
  // Temporal tracking
  createdAt: Date;
  lastUpdatedAt: Date;
  acknowledgedAt?: Date;
  acknowledgedBy?: string;
  resolvedAt?: Date;
  
  // Escalation tracking
  escalationLevel: number; // 0 = no escalation, 1+ = escalated N times
  escalationTimer: number; // seconds since creation
  persistenceDuration: number; // how long alert has been active (seconds)
  
  // Context
  trendDirection: 'increasing' | 'decreasing' | 'stable';
  riskLevel: 'MEDIUM' | 'HIGH' | 'CRITICAL';
  thresholdCrossing?: {
    willCross: boolean;
    threshold: number;
    estimatedTime: number;
  };
  
  // Recommended actions
  recommendedAction?: string;
  potentialOutcome?: string; // What could happen if ignored
  
  // Lifecycle metadata
  metadata: {
    forecastModelVersion: string;
    generatedFromForecastId?: string;
    autoEscalated: boolean;
    autoDowngraded: boolean;
  };
}

/**
 * Alert evaluation result
 */
export interface AlertEvaluationResult {
  newAlerts: PredictiveAlert[];
  updatedAlerts: PredictiveAlert[];
  resolvedAlerts: string[]; // IDs
  escalatedAlerts: string[]; // IDs
  downgradedAlerts: string[]; // IDs
}

/**
 * Alert action callbacks
 */
export interface AlertActions {
  onAcknowledge: (alertId: string, acknowledgedBy?: string) => void;
  onEscalate: (alertId: string, reason: string) => void;
  onDowngrade: (alertId: string, reason: string) => void;
  onResolve: (alertId: string, reason: string) => void;
  onConvertToIncident: (alertId: string) => Promise<string>; // Returns incident ID
}

/**
 * Configuration for alert evaluation
 */
export interface AlertEvaluationConfig {
  // Thresholds
  minConfidenceScore: number; // Minimum confidence to generate alert
  minRiskLevel: 'MEDIUM' | 'HIGH'; // Minimum risk level
  
  // Escalation rules
  escalationThresholdSeconds: number; // Time before auto-escalation
  escalationConfidenceIncrease: number; // Required confidence increase for escalation
  
  // Downgrade rules
  downgradeConfidenceThreshold: number; // Below this, downgrade
  resolveConfidenceThreshold: number; // Below this, auto-resolve
  
  // Critical conversion
  criticalAutoConvert: boolean; // Auto-convert CRITICAL alerts to incidents
  criticalAutoConvertDelay: number; // Delay before auto-conversion (seconds)
}

/**
 * Alert statistics for monitoring
 */
export interface AlertStatistics {
  total: number;
  byStatus: Record<AlertStatus, number>;
  bySeverity: Record<AlertSeverity, number>;
  averageConfidence: number;
  averagePredictionTime: number;
  escalationRate: number; // Percentage escalated
  conversionRate: number; // Percentage converted to incidents
  falseAlarmRate: number; // Percentage resolved without incident
}
