/**
 * Gate Recommendation Types
 * 
 * Type definitions for AI-powered gate control recommendations
 * that suggest proactive actions to reduce forecasted congestion.
 * 
 * @module types/gateRecommendation
 */

export type GateAction = 'OPEN' | 'CLOSE' | 'RESTRICT' | 'MAINTAIN';

export type RecommendationStatus = 'active' | 'acknowledged' | 'applied' | 'dismissed' | 'scheduled' | 'expired';

export type RecommendationTiming = 'NOW' | 'AFTER_DELAY';

export interface GateState {
  gateId: string;
  gateName: string;
  zoneId: string;
  zoneName: string;
  status: 'open' | 'closed' | 'restricted';
  capacity: number; // people per minute
  currentFlow: number; // current throughput
  utilization: number; // percentage
}

export interface ZoneConnection {
  fromZoneId: string;
  toZoneId: string;
  gateId: string;
  bidirectional: boolean;
}

export interface ExpectedImpact {
  densityReduction: number; // expected % reduction
  timeToEffect: number; // minutes until impact
  affectedZones: string[]; // zone IDs that will be affected
  riskMitigation: number; // % reduction in risk level
}

export interface GateRecommendation {
  id: string;
  gateId: string;
  gateName: string;
  action: GateAction;
  targetZoneId: string;
  targetZoneName: string;
  reason: string;
  rationale: string; // detailed explanation
  expectedImpact: ExpectedImpact;
  confidenceScore: number; // 0-100
  priority: 'low' | 'medium' | 'high' | 'critical';
  status: RecommendationStatus;
  createdAt: Date;
  acknowledgedAt?: Date;
  appliedAt?: Date;
  dismissedAt?: Date;
  actionedBy?: string;
  // Timing & Scheduling
  timing: RecommendationTiming;
  delayMinutes?: number; // for AFTER_DELAY timing
  scheduledAt?: Date; // when the action is scheduled to execute
  scheduledExecutionTime?: Date; // calculated execution time
  // Context
  sourceAlertId?: string; // if triggered by predictive alert
  sourceForecastRisk?: string; // forecast risk level
  alternativeGates?: string[]; // other gates that could help
}

export interface RecommendationContext {
  forecasts: any[]; // ZoneForecast from forecast types
  predictiveAlerts: any[]; // PredictiveAlert from alert types
  gateStates: GateState[];
  zoneConnections: ZoneConnection[];
  currentTime: Date;
}

export interface RecommendationConfig {
  minConfidence: number; // minimum confidence to generate recommendation
  evaluationInterval: number; // milliseconds
  maxActiveRecommendations: number;
  riskThresholds: {
    low: number;
    medium: number;
    high: number;
    critical: number;
  };
}
