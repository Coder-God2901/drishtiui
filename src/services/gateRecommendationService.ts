/**
 * Gate Recommendation Service
 * 
 * Intelligent decision-support system that analyzes crowd forecasts and predictive alerts
 * to suggest proactive gate control actions. Acts as an advisory system that recommends
 * opening, closing, or restricting gates to reduce forecasted congestion.
 * 
 * IMPORTANT: This is an ADVISORY system only. All recommendations require human approval.
 * No automatic gate actions are performed.
 * 
 * @module services/gateRecommendationService
 */

import {
  GateRecommendation,
  GateState,
  ZoneConnection,
  RecommendationContext,
  GateAction,
  ExpectedImpact,
} from '../types/gateRecommendation';

/**
 * Generate gate control recommendations based on forecasts and alerts
 * 
 * @param context - Recommendation context with forecasts, alerts, gates, and connections
 * @returns Array of prioritized gate recommendations
 */
export function generateGateRecommendations(
  context: RecommendationContext
): GateRecommendation[] {
  const { forecasts, predictiveAlerts, gateStates, zoneConnections, currentTime } = context;

  console.log('[generateGateRecommendations] Starting with:', {
    forecastCount: forecasts?.length || 0,
    alertCount: predictiveAlerts?.length || 0,
    gateCount: gateStates?.length || 0,
    connectionCount: zoneConnections?.length || 0,
    alerts: predictiveAlerts
  });

  // Can generate recommendations from alerts alone, forecasts are optional
  if ((!forecasts || forecasts.length === 0) && (!predictiveAlerts || predictiveAlerts.length === 0)) {
    console.log('[generateGateRecommendations] No forecasts or alerts, returning empty');
    return [];
  }

  const recommendations: GateRecommendation[] = [];

  // 1. Analyze zones with high-risk forecasts or active alerts
  const riskZones = identifyRiskZones(forecasts || [], predictiveAlerts);

  console.log('[generateGateRecommendations] Risk zones:', riskZones);

  // 2. For each risk zone, evaluate gate options
  for (const riskZone of riskZones) {
    const zoneRecommendations = evaluateGateOptions(
      riskZone,
      gateStates,
      zoneConnections,
      forecasts,
      currentTime
    );
    console.log('[generateGateRecommendations] Recommendations for zone', riskZone.zoneId, ':', zoneRecommendations.length);
    recommendations.push(...zoneRecommendations);
  }

  console.log('[generateGateRecommendations] Total recommendations before conflict resolution:', recommendations.length);

  // 3. Remove conflicting recommendations
  const resolvedRecommendations = resolveConflicts(recommendations);

  // 4. Prioritize by urgency and confidence
  const prioritized = prioritizeRecommendations(resolvedRecommendations);

  // 5. Limit to top recommendations
  return prioritized.slice(0, 5);
}

/**
 * Identify zones with elevated risk levels
 */
function identifyRiskZones(forecasts: any[], predictiveAlerts: any[]): any[] {
  const riskZones: any[] = [];
  const processedZones = new Set<string>();

  // Check forecasts
  forecasts.forEach(forecast => {
    if (!forecast.zoneForecast) return;

    forecast.zoneForecast.forEach((zf: any) => {
      const riskLevel = zf.predictions?.[0]?.riskLevel || 'LOW';
      const confidence = zf.predictions?.[0]?.confidence || 0;

      if ((riskLevel === 'HIGH' || riskLevel === 'CRITICAL') && confidence >= 60) {
        if (!processedZones.has(zf.zoneId)) {
          riskZones.push({
            zoneId: zf.zoneId,
            zoneName: zf.zoneName,
            riskLevel,
            confidence,
            predictedDensity: zf.predictions?.[0]?.predictedDensity || 0,
            source: 'forecast',
          });
          processedZones.add(zf.zoneId);
        }
      }
    });
  });

  // Check predictive alerts
  predictiveAlerts.forEach(alert => {
    console.log('[identifyRiskZones] Checking alert:', {
      zoneId: alert.zoneId,
      confidenceScore: alert.confidenceScore,
      severity: alert.severity,
      passesConfidence: alert.confidenceScore >= 60,
      alreadyProcessed: processedZones.has(alert.zoneId)
    });
    
    if (alert.confidenceScore >= 60 && !processedZones.has(alert.zoneId)) {
      riskZones.push({
        zoneId: alert.zoneId,
        zoneName: alert.zoneName,
        riskLevel: alert.severity,
        confidence: alert.confidenceScore,
        predictedDensity: alert.predictedDensity,
        alertId: alert.id,
        source: 'alert',
      });
      processedZones.add(alert.zoneId);
      console.log('[identifyRiskZones] Added risk zone:', alert.zoneId);
    }
  });

  console.log('[identifyRiskZones] Total risk zones identified:', riskZones.length);
  return riskZones;
}

/**
 * Evaluate gate options for a specific risk zone
 */
function evaluateGateOptions(
  riskZone: any,
  gateStates: GateState[],
  zoneConnections: ZoneConnection[],
  forecasts: any[],
  currentTime: Date
): GateRecommendation[] {
  const recommendations: GateRecommendation[] = [];

  console.log('[evaluateGateOptions] Evaluating zone:', riskZone.zoneId, 'with', gateStates.length, 'gates and', zoneConnections.length, 'connections');

  // Find gates connected to this zone
  const connectedGates = findConnectedGates(riskZone.zoneId, gateStates, zoneConnections);
  
  console.log('[evaluateGateOptions] Connected gates for zone', riskZone.zoneId, ':', connectedGates.length, connectedGates.map(g => g.state.gateId));

  // Strategy 1: Restrict inflow to congested zone
  const inflowGates = connectedGates.filter(g => g.flowDirection === 'inbound');
  console.log('[evaluateGateOptions] Inflow gates for', riskZone.zoneId, ':', inflowGates.length, inflowGates.map(g => `${g.state.gateId}(status:${g.state.status},util:${g.state.utilization})`));
  
  inflowGates.forEach(gate => {
    if (gate.state.status === 'open' && gate.state.utilization > 70) {
      const rec = createRestrictionRecommendation(riskZone, gate, currentTime);
      if (rec) {
        console.log('[evaluateGateOptions] Created restriction rec for gate', gate.state.gateId);
        recommendations.push(rec);
      }
    }
  });

  // Strategy 2: Open alternative routes to disperse crowd
  const adjacentZones = findAdjacentZones(riskZone.zoneId, zoneConnections);
  adjacentZones.forEach(adjZone => {
    const gateToAdjZone = findGateBetween(riskZone.zoneId, adjZone.id, gateStates, zoneConnections);
    
    if (gateToAdjZone && gateToAdjZone.status === 'closed') {
      // Check if adjacent zone has capacity
      const adjZoneCapacity = estimateZoneCapacity(adjZone.id, forecasts);
      
      if (adjZoneCapacity > 0.5) { // More than 50% spare capacity
        const rec = createOpeningRecommendation(riskZone, gateToAdjZone, adjZone, currentTime);
        if (rec) recommendations.push(rec);
      }
    }
  });

  // Strategy 3: Close gates to prevent additional inflow
  inflowGates.forEach(gate => {
    if (gate.state.status === 'open' && riskZone.riskLevel === 'CRITICAL') {
      const rec = createClosureRecommendation(riskZone, gate, currentTime);
      if (rec) recommendations.push(rec);
    }
  });

  return recommendations;
}

/**
 * Find gates connected to a zone
 */
function findConnectedGates(
  zoneId: string,
  gateStates: GateState[],
  zoneConnections: ZoneConnection[]
): any[] {
  const connected: any[] = [];

  zoneConnections.forEach(conn => {
    if (conn.fromZoneId === zoneId || conn.toZoneId === zoneId) {
      const gate = gateStates.find(g => g.gateId === conn.gateId);
      if (gate) {
        connected.push({
          state: gate,
          connection: conn,
          flowDirection: conn.fromZoneId === zoneId ? 'outbound' : 'inbound',
        });
      }
    }
  });

  return connected;
}

/**
 * Find adjacent zones
 */
function findAdjacentZones(zoneId: string, zoneConnections: ZoneConnection[]): any[] {
  const adjacent: any[] = [];
  const processed = new Set<string>();

  zoneConnections.forEach(conn => {
    if (conn.fromZoneId === zoneId && !processed.has(conn.toZoneId)) {
      adjacent.push({ id: conn.toZoneId, connection: conn });
      processed.add(conn.toZoneId);
    } else if (conn.toZoneId === zoneId && !processed.has(conn.fromZoneId)) {
      adjacent.push({ id: conn.fromZoneId, connection: conn });
      processed.add(conn.fromZoneId);
    }
  });

  return adjacent;
}

/**
 * Find gate between two zones
 */
function findGateBetween(
  zone1: string,
  zone2: string,
  gateStates: GateState[],
  zoneConnections: ZoneConnection[]
): GateState | null {
  const connection = zoneConnections.find(
    conn =>
      (conn.fromZoneId === zone1 && conn.toZoneId === zone2) ||
      (conn.fromZoneId === zone2 && conn.toZoneId === zone1)
  );

  if (!connection) return null;

  return gateStates.find(g => g.gateId === connection.gateId) || null;
}

/**
 * Estimate zone capacity utilization
 */
function estimateZoneCapacity(zoneId: string, forecasts: any[]): number {
  // Find forecast for this zone
  for (const forecast of forecasts) {
    if (!forecast.zoneForecast) continue;
    
    const zf = forecast.zoneForecast.find((z: any) => z.zoneId === zoneId);
    if (zf && zf.predictions?.[0]) {
      const pred = zf.predictions[0];
      const density = pred.predictedDensity || pred.currentDensity || 0;
      
      // Assume capacity threshold is 4.5 ppl/m²
      const utilization = Math.min(density / 4.5, 1.0);
      return 1.0 - utilization; // Return spare capacity
    }
  }

  return 0.7; // Default assumption: 70% spare capacity
}

/**
 * Determine recommendation timing based on risk level and confidence
 */
function determineRecommendationTiming(
  riskLevel: string,
  confidence: number,
  priority: string
): { timing: 'NOW' | 'AFTER_DELAY'; delayMinutes?: number } {
  // CRITICAL situations always require immediate action
  if (riskLevel === 'CRITICAL' || priority === 'critical') {
    return { timing: 'NOW' };
  }

  // HIGH risk with high confidence → immediate
  if (riskLevel === 'HIGH' && confidence >= 75) {
    return { timing: 'NOW' };
  }

  // HIGH risk with moderate confidence → short delay
  if (riskLevel === 'HIGH' && confidence >= 65) {
    return { timing: 'AFTER_DELAY', delayMinutes: 3 };
  }

  // MEDIUM risk → delayed action
  if (riskLevel === 'MEDIUM') {
    return { timing: 'AFTER_DELAY', delayMinutes: 5 + Math.floor(Math.random() * 3) }; // 5-7 min
  }

  // Lower confidence → prefer delayed action to gather more data
  if (confidence < 70) {
    return { timing: 'AFTER_DELAY', delayMinutes: 6 + Math.floor(Math.random() * 5) }; // 6-10 min
  }

  return { timing: 'NOW' };
}

/**
 * Create restriction recommendation
 */
function createRestrictionRecommendation(
  riskZone: any,
  gate: any,
  currentTime: Date
): GateRecommendation | null {
  const confidence = calculateConfidence(riskZone.confidence, gate.state.utilization);

  if (confidence < 60) return null;

  const priority = riskZone.riskLevel === 'CRITICAL' ? 'critical' : 'high';
  const timingInfo = determineRecommendationTiming(riskZone.riskLevel, confidence, priority);

  const rec: GateRecommendation = {
    id: `rec-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
    gateId: gate.state.gateId,
    gateName: gate.state.gateName,
    action: 'RESTRICT' as any,
    targetZoneId: riskZone.zoneId,
    targetZoneName: riskZone.zoneName,
    reason: timingInfo.timing === 'NOW'
      ? `Restrict inflow to prevent ${riskZone.zoneName} from reaching critical density`
      : `Restrict inflow to ${riskZone.zoneName} in ${timingInfo.delayMinutes} min if density continues rising`,
    rationale: `Current forecast shows ${riskZone.riskLevel} risk with ${riskZone.confidence}% confidence. Gate utilization at ${Math.round(gate.state.utilization)}%. Restricting flow can reduce density by slowing entry rate.`,
    expectedImpact: {
      densityReduction: 15 + Math.random() * 10, // 15-25%
      timeToEffect: 3 + Math.random() * 2, // 3-5 minutes
      affectedZones: [riskZone.zoneId],
      riskMitigation: 20 + Math.random() * 15, // 20-35%
    },
    confidenceScore: Math.round(confidence),
    priority: priority as any,
    status: 'active',
    createdAt: currentTime,
    timing: timingInfo.timing,
    delayMinutes: timingInfo.delayMinutes,
    scheduledExecutionTime: timingInfo.delayMinutes
      ? new Date(currentTime.getTime() + timingInfo.delayMinutes * 60 * 1000)
      : undefined,
    sourceAlertId: riskZone.alertId,
    sourceForecastRisk: riskZone.riskLevel,
  };

  return rec;
}

/**
 * Create opening recommendation
 */
function createOpeningRecommendation(
  riskZone: any,
  gate: GateState,
  adjZone: any,
  currentTime: Date
): GateRecommendation | null {
  const confidence = calculateConfidence(riskZone.confidence, 80); // Higher confidence for opening alternate routes

  if (confidence < 65) return null;

  const priority = riskZone.riskLevel === 'CRITICAL' ? 'critical' : 'high';
  const timingInfo = determineRecommendationTiming(riskZone.riskLevel, confidence, priority);

  return {
    id: `rec-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
    gateId: gate.gateId,
    gateName: gate.gateName,
    action: 'OPEN' as GateAction,
    targetZoneId: riskZone.zoneId,
    targetZoneName: riskZone.zoneName,
    reason: timingInfo.timing === 'NOW'
      ? `Open alternate route to disperse crowd from ${riskZone.zoneName}`
      : `Open ${gate.gateName} in ${timingInfo.delayMinutes} min if ${riskZone.zoneName} density continues rising`,
    rationale: `Opening ${gate.gateName} will provide an alternative path for attendees, reducing pressure on ${riskZone.zoneName}. Adjacent zone has sufficient capacity to absorb diverted flow.`,
    expectedImpact: {
      densityReduction: 20 + Math.random() * 15, // 20-35%
      timeToEffect: 5 + Math.random() * 3, // 5-8 minutes
      affectedZones: [riskZone.zoneId, adjZone.id],
      riskMitigation: 25 + Math.random() * 20, // 25-45%
    },
    confidenceScore: Math.round(confidence),
    priority: priority,
    status: 'active',
    createdAt: currentTime,
    timing: timingInfo.timing,
    delayMinutes: timingInfo.delayMinutes,
    scheduledExecutionTime: timingInfo.delayMinutes
      ? new Date(currentTime.getTime() + timingInfo.delayMinutes * 60 * 1000)
      : undefined,
    sourceAlertId: riskZone.alertId,
    sourceForecastRisk: riskZone.riskLevel,
  };
}

/**
 * Create closure recommendation
 */
function createClosureRecommendation(
  riskZone: any,
  gate: any,
  currentTime: Date
): GateRecommendation | null {
  // Only recommend closure for CRITICAL situations
  if (riskZone.riskLevel !== 'CRITICAL') return null;

  const confidence = calculateConfidence(riskZone.confidence, 90);

  if (confidence < 70) return null;

  const priority = 'critical';
  const timingInfo = determineRecommendationTiming(riskZone.riskLevel, confidence, priority);

  return {
    id: `rec-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
    gateId: gate.state.gateId,
    gateName: gate.state.gateName,
    action: 'CLOSE' as GateAction,
    targetZoneId: riskZone.zoneId,
    targetZoneName: riskZone.zoneName,
    reason: timingInfo.timing === 'NOW'
      ? `CRITICAL: Close gate to prevent stampede risk in ${riskZone.zoneName}`
      : `Close ${gate.state.gateName} in ${timingInfo.delayMinutes} min if critical density persists in ${riskZone.zoneName}`,
    rationale: `Zone has reached CRITICAL density threshold (${riskZone.confidence}% confidence). ${timingInfo.timing === 'NOW' ? 'Immediate' : 'Scheduled'} closure required to prevent additional inflow and reduce stampede risk.`,
    expectedImpact: {
      densityReduction: 30 + Math.random() * 20, // 30-50%
      timeToEffect: 2 + Math.random() * 1, // 2-3 minutes
      affectedZones: [riskZone.zoneId],
      riskMitigation: 40 + Math.random() * 30, // 40-70%
    },
    confidenceScore: Math.round(confidence),
    priority: priority,
    status: 'active',
    createdAt: currentTime,
    timing: timingInfo.timing,
    delayMinutes: timingInfo.delayMinutes,
    scheduledExecutionTime: timingInfo.delayMinutes
      ? new Date(currentTime.getTime() + timingInfo.delayMinutes * 60 * 1000)
      : undefined,
    sourceAlertId: riskZone.alertId,
    sourceForecastRisk: riskZone.riskLevel,
  };
}

/**
 * Calculate recommendation confidence
 */
function calculateConfidence(baseConfidence: number, additionalFactor: number): number {
  // Combine base confidence with additional factors
  const weighted = baseConfidence * 0.7 + additionalFactor * 0.3;
  
  // Add slight randomness for realism
  const noise = (Math.random() - 0.5) * 5;
  
  return Math.max(55, Math.min(98, weighted + noise));
}

/**
 * Resolve conflicting recommendations
 */
function resolveConflicts(recommendations: GateRecommendation[]): GateRecommendation[] {
  // Group by gate
  const byGate = new Map<string, GateRecommendation[]>();
  
  recommendations.forEach(rec => {
    if (!byGate.has(rec.gateId)) {
      byGate.set(rec.gateId, []);
    }
    byGate.get(rec.gateId)!.push(rec);
  });

  // For each gate, keep only the highest priority/confidence recommendation
  const resolved: GateRecommendation[] = [];
  
  byGate.forEach(recs => {
    if (recs.length === 1) {
      resolved.push(recs[0]);
    } else {
      // Sort by priority then confidence
      const sorted = recs.sort((a, b) => {
        const priorityOrder = { critical: 0, high: 1, medium: 2, low: 3 };
        const priorityDiff = priorityOrder[a.priority] - priorityOrder[b.priority];
        
        if (priorityDiff !== 0) return priorityDiff;
        return b.confidenceScore - a.confidenceScore;
      });
      
      resolved.push(sorted[0]);
    }
  });

  return resolved;
}

/**
 * Prioritize recommendations by urgency and confidence
 */
function prioritizeRecommendations(recommendations: GateRecommendation[]): GateRecommendation[] {
  return recommendations.sort((a, b) => {
    // Sort by priority first
    const priorityOrder = { critical: 0, high: 1, medium: 2, low: 3 };
    const priorityDiff = priorityOrder[a.priority] - priorityOrder[b.priority];
    
    if (priorityDiff !== 0) return priorityDiff;
    
    // Then by confidence
    return b.confidenceScore - a.confidenceScore;
  });
}

/**
 * Simulate async operation delay (for realism)
 */
export async function simulateRecommendationDelay(): Promise<void> {
  const delay = 300 + Math.random() * 400; // 300-700ms
  return new Promise(resolve => setTimeout(resolve, delay));
}

/**
 * Acknowledge a recommendation (mark as seen by operator)
 */
export async function acknowledgeRecommendation(
  recommendation: GateRecommendation,
  acknowledgedBy: string
): Promise<GateRecommendation> {
  await simulateRecommendationDelay();

  return {
    ...recommendation,
    status: 'acknowledged',
    acknowledgedAt: new Date(),
    actionedBy: acknowledgedBy,
  };
}

/**
 * Apply a recommendation (execute the gate action)
 */
export async function applyRecommendation(
  recommendation: GateRecommendation,
  appliedBy: string
): Promise<GateRecommendation> {
  await simulateRecommendationDelay();

  return {
    ...recommendation,
    status: 'applied',
    appliedAt: new Date(),
    actionedBy: appliedBy,
  };
}

/**
 * Dismiss a recommendation (operator decides not to follow)
 */
export async function dismissRecommendation(
  recommendation: GateRecommendation,
  dismissedBy: string
): Promise<GateRecommendation> {
  await simulateRecommendationDelay();

  return {
    ...recommendation,
    status: 'dismissed',
    dismissedAt: new Date(),
    actionedBy: dismissedBy,
  };
}
