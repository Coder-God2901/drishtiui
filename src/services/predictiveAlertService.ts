/**
 * Predictive Alert Service
 * 
 * Evaluates crowd forecasts and generates predictive safety alerts.
 * Implements escalation, downgrade, and lifecycle management logic.
 * 
 * This service acts as the "safety intelligence layer" that interprets
 * ML predictions and converts them into actionable human warnings.
 * 
 * @module services/predictiveAlertService
 */

import {
  PredictiveAlert,
  AlertSeverity,
  AlertStatus,
  AlertEvaluationResult,
  AlertEvaluationConfig,
} from '../types/alerts';
import { ForecastOutput, ZoneForecast, RiskLevel } from '../types/forecast';

// ============================================================================
// CONFIGURATION
// ============================================================================

const DEFAULT_CONFIG: AlertEvaluationConfig = {
  // Generation thresholds
  minConfidenceScore: 60,
  minRiskLevel: 'MEDIUM',
  
  // Escalation rules
  escalationThresholdSeconds: 180, // 3 minutes
  escalationConfidenceIncrease: 5, // +5% confidence
  
  // Downgrade rules
  downgradeConfidenceThreshold: 50,
  resolveConfidenceThreshold: 40,
  
  // Critical conversion
  criticalAutoConvert: false, // Require human approval
  criticalAutoConvertDelay: 300, // 5 minutes
};

// ============================================================================
// ALERT EVALUATION
// ============================================================================

/**
 * Evaluate forecasts and generate/update predictive alerts
 * 
 * @param forecasts - Current crowd forecast output
 * @param existingAlerts - Currently active alerts
 * @param now - Current timestamp
 * @param config - Evaluation configuration
 * @returns Alert evaluation result with new, updated, and resolved alerts
 */
export function evaluatePredictiveAlerts(
  forecasts: ForecastOutput,
  existingAlerts: PredictiveAlert[],
  now: Date = new Date(),
  config: AlertEvaluationConfig = DEFAULT_CONFIG
): AlertEvaluationResult {
  const result: AlertEvaluationResult = {
    newAlerts: [],
    updatedAlerts: [],
    resolvedAlerts: [],
    escalatedAlerts: [],
    downgradedAlerts: [],
  };

  // Map existing alerts by zone for quick lookup
  const alertsByZone = new Map<string, PredictiveAlert>();
  existingAlerts.forEach(alert => {
    if (alert.status !== 'resolved' && alert.status !== 'converted') {
      alertsByZone.set(alert.zoneId, alert);
    }
  });

  // Evaluate each forecast
  for (const zoneForecast of forecasts.forecasts) {
    const existingAlert = alertsByZone.get(zoneForecast.zoneId);

    // Find the most critical prediction within reasonable horizon
    const criticalPrediction = findMostCriticalPrediction(zoneForecast);

    if (!criticalPrediction) {
      // No significant risk - resolve existing alert if present
      if (existingAlert) {
        result.resolvedAlerts.push(existingAlert.id);
      }
      continue;
    }

    // Check if risk meets alert threshold
    const shouldAlert = shouldGenerateAlert(
      criticalPrediction.riskLevel,
      criticalPrediction.confidenceScore,
      config
    );

    if (existingAlert) {
      // Update existing alert
      const updateResult = updateExistingAlert(
        existingAlert,
        zoneForecast,
        criticalPrediction,
        now,
        config
      );

      if (updateResult.action === 'resolve') {
        result.resolvedAlerts.push(existingAlert.id);
      } else if (updateResult.action === 'escalate') {
        result.escalatedAlerts.push(existingAlert.id);
        result.updatedAlerts.push(updateResult.alert!);
      } else if (updateResult.action === 'downgrade') {
        result.downgradedAlerts.push(existingAlert.id);
        result.updatedAlerts.push(updateResult.alert!);
      } else if (updateResult.action === 'update') {
        result.updatedAlerts.push(updateResult.alert!);
      }
    } else if (shouldAlert) {
      // Create new alert
      const newAlert = createAlert(
        zoneForecast,
        criticalPrediction,
        now
      );
      result.newAlerts.push(newAlert);
    }
  }

  return result;
}

/**
 * Find the most critical prediction from a zone forecast
 */
function findMostCriticalPrediction(zoneForecast: ZoneForecast) {
  // Prioritize predictions in 10-30 minute range (actionable timeframe)
  const actionablePredictions = zoneForecast.predictions.filter(
    p => p.timeHorizon >= 10 && p.timeHorizon <= 30
  );

  if (actionablePredictions.length === 0) {
    return null;
  }

  // Sort by risk level, then confidence
  const riskOrder: Record<RiskLevel, number> = {
    'CRITICAL': 4,
    'HIGH': 3,
    'MEDIUM': 2,
    'LOW': 1,
  };

  actionablePredictions.sort((a, b) => {
    const riskDiff = riskOrder[b.riskLevel] - riskOrder[a.riskLevel];
    if (riskDiff !== 0) return riskDiff;
    return b.confidenceScore - a.confidenceScore;
  });

  return actionablePredictions[0];
}

/**
 * Check if risk level and confidence meet alert generation criteria
 */
function shouldGenerateAlert(
  riskLevel: RiskLevel,
  confidenceScore: number,
  config: AlertEvaluationConfig
): boolean {
  // Must meet minimum confidence
  if (confidenceScore < config.minConfidenceScore) {
    return false;
  }

  // Must meet minimum risk level
  const riskOrder: Record<RiskLevel, number> = {
    'CRITICAL': 4,
    'HIGH': 3,
    'MEDIUM': 2,
    'LOW': 1,
  };

  const minRiskValue = riskOrder[config.minRiskLevel];
  const currentRiskValue = riskOrder[riskLevel];

  return currentRiskValue >= minRiskValue;
}

/**
 * Create a new predictive alert
 */
function createAlert(
  zoneForecast: ZoneForecast,
  prediction: any,
  now: Date
): PredictiveAlert {
  const severity = mapRiskToSeverity(prediction.riskLevel);
  
  return {
    id: `pa-${zoneForecast.zoneId}-${now.getTime()}`,
    zoneId: zoneForecast.zoneId,
    zoneName: zoneForecast.zoneName,
    severity,
    status: 'active',
    
    predictedDensity: prediction.predictedDensity,
    currentDensity: zoneForecast.currentDensity,
    predictedTime: prediction.timeHorizon,
    timeHorizon: prediction.timeHorizon,
    
    confidenceScore: prediction.confidenceScore,
    dataQuality: zoneForecast.metadata.dataQuality,
    
    createdAt: now,
    lastUpdatedAt: now,
    
    escalationLevel: 0,
    escalationTimer: 0,
    persistenceDuration: 0,
    
    trendDirection: prediction.trendDirection,
    riskLevel: prediction.riskLevel,
    thresholdCrossing: prediction.thresholdCrossing,
    
    recommendedAction: generateRecommendedAction(prediction.riskLevel, zoneForecast.zoneName),
    potentialOutcome: generatePotentialOutcome(prediction.riskLevel, zoneForecast.zoneName),
    
    metadata: {
      forecastModelVersion: zoneForecast.metadata.modelVersion,
      generatedFromForecastId: undefined,
      autoEscalated: false,
      autoDowngraded: false,
    },
  };
}

/**
 * Update an existing alert based on new forecast data
 */
function updateExistingAlert(
  existingAlert: PredictiveAlert,
  zoneForecast: ZoneForecast,
  prediction: any,
  now: Date,
  config: AlertEvaluationConfig
): { action: 'update' | 'escalate' | 'downgrade' | 'resolve'; alert?: PredictiveAlert } {
  const timeSinceCreation = (now.getTime() - existingAlert.createdAt.getTime()) / 1000;
  const confidenceChange = prediction.confidenceScore - existingAlert.confidenceScore;

  // Check for resolution (risk dropped significantly)
  if (prediction.confidenceScore < config.resolveConfidenceThreshold) {
    return { action: 'resolve' };
  }

  // Check for downgrade (confidence dropped)
  if (
    prediction.confidenceScore < config.downgradeConfidenceThreshold &&
    confidenceChange < -10
  ) {
    const downgraded: PredictiveAlert = {
      ...existingAlert,
      status: 'downgraded',
      confidenceScore: prediction.confidenceScore,
      predictedDensity: prediction.predictedDensity,
      predictedTime: prediction.timeHorizon,
      lastUpdatedAt: now,
      persistenceDuration: timeSinceCreation,
      metadata: {
        ...existingAlert.metadata,
        autoDowngraded: true,
      },
    };
    return { action: 'downgrade', alert: downgraded };
  }

  // Check for escalation
  const shouldEscalate = 
    timeSinceCreation >= config.escalationThresholdSeconds &&
    (confidenceChange >= config.escalationConfidenceIncrease || 
     mapRiskToSeverity(prediction.riskLevel) > existingAlert.severity);

  if (shouldEscalate && existingAlert.status !== 'escalated') {
    // Determine new severity based on current severity and prediction
    let newSeverity: AlertSeverity = existingAlert.severity;
    if (existingAlert.severity === 'MEDIUM') {
      newSeverity = 'HIGH';
    } else if (existingAlert.severity === 'HIGH' || prediction.riskLevel === 'CRITICAL') {
      newSeverity = 'CRITICAL';
    }

    const escalated: PredictiveAlert = {
      ...existingAlert,
      status: 'escalated',
      severity: newSeverity,
      confidenceScore: prediction.confidenceScore,
      predictedDensity: prediction.predictedDensity,
      predictedTime: prediction.timeHorizon,
      lastUpdatedAt: now,
      escalationLevel: existingAlert.escalationLevel + 1,
      escalationTimer: timeSinceCreation,
      persistenceDuration: timeSinceCreation,
      recommendedAction: generateRecommendedAction(prediction.riskLevel, zoneForecast.zoneName),
      metadata: {
        ...existingAlert.metadata,
        autoEscalated: true,
      },
    };
    return { action: 'escalate', alert: escalated };
  }

  // Regular update
  const updated: PredictiveAlert = {
    ...existingAlert,
    confidenceScore: prediction.confidenceScore,
    predictedDensity: prediction.predictedDensity,
    currentDensity: zoneForecast.currentDensity,
    predictedTime: prediction.timeHorizon,
    lastUpdatedAt: now,
    persistenceDuration: timeSinceCreation,
    trendDirection: prediction.trendDirection,
    thresholdCrossing: prediction.thresholdCrossing,
  };

  return { action: 'update', alert: updated };
}

// ============================================================================
// MAPPING & HELPERS
// ============================================================================

/**
 * Map forecast risk level to alert severity
 */
function mapRiskToSeverity(riskLevel: RiskLevel): AlertSeverity {
  switch (riskLevel) {
    case 'CRITICAL':
      return 'CRITICAL';
    case 'HIGH':
      return 'HIGH';
    case 'MEDIUM':
      return 'MEDIUM';
    default:
      return 'MEDIUM';
  }
}

/**
 * Generate recommended action based on risk level
 */
function generateRecommendedAction(riskLevel: RiskLevel, zoneName: string): string {
  switch (riskLevel) {
    case 'CRITICAL':
      return `URGENT: Prepare immediate crowd dispersal for ${zoneName}. Close entry gates and deploy all available teams.`;
    case 'HIGH':
      return `Deploy crowd management team to ${zoneName}. Monitor closely and prepare diversion routes.`;
    case 'MEDIUM':
      return `Monitor ${zoneName} density. Consider preemptive crowd flow adjustments.`;
    default:
      return `Continue monitoring ${zoneName}.`;
  }
}

/**
 * Generate potential outcome if alert is ignored
 */
function generatePotentialOutcome(riskLevel: RiskLevel, zoneName: string): string {
  switch (riskLevel) {
    case 'CRITICAL':
      return `High probability of crowd crush incident in ${zoneName}. Immediate safety risk.`;
    case 'HIGH':
      return `${zoneName} may exceed safe capacity, causing discomfort and potential trampling risk.`;
    case 'MEDIUM':
      return `${zoneName} congestion may escalate to unsafe levels if inflow continues.`;
    default:
      return `Manageable situation with continued monitoring.`;
  }
}

// ============================================================================
// ALERT ACTIONS
// ============================================================================

/**
 * Acknowledge an alert
 */
export function acknowledgeAlert(
  alert: PredictiveAlert,
  acknowledgedBy: string = 'Operator',
  now: Date = new Date()
): PredictiveAlert {
  return {
    ...alert,
    status: 'acknowledged',
    acknowledgedAt: now,
    acknowledgedBy,
    lastUpdatedAt: now,
  };
}

/**
 * Manually escalate an alert
 */
export function escalateAlert(
  alert: PredictiveAlert,
  reason: string,
  now: Date = new Date()
): PredictiveAlert {
  const newSeverity: AlertSeverity = 
    alert.severity === 'MEDIUM' ? 'HIGH' : 'CRITICAL';

  return {
    ...alert,
    status: 'escalated',
    severity: newSeverity,
    escalationLevel: alert.escalationLevel + 1,
    lastUpdatedAt: now,
    recommendedAction: `ESCALATED: ${alert.recommendedAction}`,
  };
}

/**
 * Manually downgrade an alert
 */
export function downgradeAlert(
  alert: PredictiveAlert,
  reason: string,
  now: Date = new Date()
): PredictiveAlert {
  const newSeverity: AlertSeverity = 
    alert.severity === 'CRITICAL' ? 'HIGH' : 'MEDIUM';

  return {
    ...alert,
    status: 'downgraded',
    severity: newSeverity,
    lastUpdatedAt: now,
  };
}

/**
 * Resolve an alert
 */
export function resolveAlert(
  alert: PredictiveAlert,
  reason: string,
  now: Date = new Date()
): PredictiveAlert {
  return {
    ...alert,
    status: 'resolved',
    resolvedAt: now,
    lastUpdatedAt: now,
  };
}

/**
 * Mark alert as converted to incident
 */
export function markAsConverted(
  alert: PredictiveAlert,
  incidentId: string,
  now: Date = new Date()
): PredictiveAlert {
  return {
    ...alert,
    status: 'converted',
    lastUpdatedAt: now,
    metadata: {
      ...alert.metadata,
      generatedFromForecastId: incidentId,
    },
  };
}

/**
 * Simulate async delay for operations
 */
export async function simulateOperationDelay(): Promise<void> {
  const delay = 200 + Math.random() * 300; // 200-500ms
  return new Promise(resolve => setTimeout(resolve, delay));
}

/**
 * Get alert configuration
 */
export function getAlertConfig(): AlertEvaluationConfig {
  return { ...DEFAULT_CONFIG };
}
