/**
 * Queue Prediction Service
 * 
 * Predicts queue wait times, spillover risks, and suggests alternatives
 * based on crowd forecast data. Uses simplified queueing theory without
 * requiring ML libraries or backend calls.
 */

export interface QueueConfig {
  id: string;
  type: 'restroom' | 'foodstall' | 'merchandise' | 'entry' | 'exit' | 'ticketing' | 'security';
  zoneId: string;
  serviceRate: number; // people per minute
  maxQueueLength: number; // physical capacity
  coordinates?: { x: number; y: number };
}

export interface ZoneContext {
  adjacency: Array<{ fromZone: string; toZone: string; distance: number }>;
  corridorWidths?: Record<string, number>;
  nearbyQueues?: Record<string, string[]>; // zoneId -> [queueIds]
}

export interface QueuePrediction {
  queueId: string;
  zoneId: string;
  predictedWaitTime: number; // minutes
  queueLengthEstimate: number; // number of people
  spilloverRisk: 'LOW' | 'MEDIUM' | 'HIGH';
  confidenceScore: number; // 0-100
  alternativeQueues: Array<{
    queueId: string;
    predictedWaitTime: number;
    distance: number; // meters
  }>;
  lastUpdated: Date;
  trend: 'rising' | 'stable' | 'falling';
}

interface CrowdForecast {
  zoneId: string;
  predictedDensity?: number;
  currentDensity?: number;
  timestamp?: Date;
  trend?: 'increasing' | 'stable' | 'decreasing';
}

/**
 * Main prediction function
 */
export function predictQueues(
  forecasts: CrowdForecast[],
  queueConfigs: QueueConfig[],
  zoneContext: ZoneContext
): QueuePrediction[] {
  const predictions: QueuePrediction[] = [];
  const now = new Date();

  for (const queue of queueConfigs) {
    // Find forecast for this queue's zone
    const zoneForecast = forecasts.find(f => f.zoneId === queue.zoneId);
    
    if (!zoneForecast) {
      // No forecast data - return baseline prediction
      predictions.push(createBaselinePrediction(queue, now));
      continue;
    }

    // Calculate arrival rate from zone density
    const arrivalRate = estimateArrivalRate(zoneForecast, queue);
    
    // Calculate wait time using simplified M/M/1 queue model
    const { waitTime, queueLength } = calculateQueueMetrics(
      arrivalRate,
      queue.serviceRate,
      queue.maxQueueLength
    );

    // Add bounded randomness (±10%)
    const randomFactor = 0.9 + Math.random() * 0.2;
    const predictedWaitTime = Math.max(0, waitTime * randomFactor);
    const queueLengthEstimate = Math.max(0, Math.round(queueLength * randomFactor));

    // Determine spillover risk
    const spilloverRisk = assessSpilloverRisk(
      queueLengthEstimate,
      queue.maxQueueLength,
      zoneForecast.trend,
      arrivalRate,
      queue.serviceRate
    );

    // Calculate confidence based on trend stability
    const confidenceScore = calculateConfidence(zoneForecast, arrivalRate);

    // Find alternative queues
    const alternativeQueues = findAlternativeQueues(
      queue,
      queueConfigs,
      predictions,
      zoneContext
    );

    // Determine trend
    const trend = determineTrend(arrivalRate, queue.serviceRate, zoneForecast.trend);

    predictions.push({
      queueId: queue.id,
      zoneId: queue.zoneId,
      predictedWaitTime: Math.round(predictedWaitTime * 10) / 10, // Round to 1 decimal
      queueLengthEstimate,
      spilloverRisk,
      confidenceScore,
      alternativeQueues,
      lastUpdated: now,
      trend
    });
  }

  return predictions;
}

/**
 * Estimate arrival rate from zone forecast
 */
function estimateArrivalRate(forecast: CrowdForecast, queue: QueueConfig): number {
  const density = forecast.predictedDensity || forecast.currentDensity || 0;
  
  // Base arrival rate is proportional to zone density
  // Different queue types have different attraction rates
  const attractionFactor = getAttractionFactor(queue.type);
  
  // Arrival rate in people per minute
  const baseRate = density * attractionFactor;
  
  // Adjust based on trend
  const trendMultiplier = getTrendMultiplier(forecast.trend);
  
  return baseRate * trendMultiplier;
}

/**
 * Get attraction factor based on queue type
 */
function getAttractionFactor(type: QueueConfig['type']): number {
  const factors: Record<QueueConfig['type'], number> = {
    restroom: 0.15,      // ~15% of crowd needs restroom
    foodstall: 0.25,     // ~25% might visit food
    merchandise: 0.10,   // ~10% buy merchandise
    entry: 0.80,         // Most crowd enters
    exit: 0.80,          // Most crowd exits
    ticketing: 0.05,     // Small % need tickets on-site
    security: 0.90       // Nearly all pass through security
  };
  
  return factors[type] || 0.2;
}

/**
 * Get trend multiplier
 */
function getTrendMultiplier(trend?: string): number {
  if (trend === 'increasing') return 1.2;
  if (trend === 'decreasing') return 0.8;
  return 1.0;
}

/**
 * Calculate queue metrics using simplified queueing theory
 * Uses M/M/1 queue approximation
 */
function calculateQueueMetrics(
  arrivalRate: number,
  serviceRate: number,
  maxLength: number
): { waitTime: number; queueLength: number } {
  // Prevent division by zero
  if (serviceRate <= 0) {
    return { waitTime: 0, queueLength: 0 };
  }

  // Calculate utilization (rho)
  const utilization = Math.min(0.99, arrivalRate / serviceRate);
  
  // If arrival rate exceeds service rate, queue grows indefinitely
  // Cap at max length for practical purposes
  if (utilization >= 0.99) {
    return {
      waitTime: (maxLength / serviceRate) * 1.5, // High wait time
      queueLength: maxLength
    };
  }

  // M/M/1 queue formulas
  // Average number in queue: Lq = (rho^2) / (1 - rho)
  const avgQueueLength = (utilization * utilization) / (1 - utilization);
  
  // Average wait time in queue: Wq = Lq / lambda
  const avgWaitTime = arrivalRate > 0 ? avgQueueLength / arrivalRate : 0;
  
  // Cap at physical constraints
  const queueLength = Math.min(avgQueueLength, maxLength);
  
  return {
    waitTime: avgWaitTime,
    queueLength
  };
}

/**
 * Assess spillover risk based on queue state and trends
 */
function assessSpilloverRisk(
  queueLength: number,
  maxLength: number,
  trend?: string,
  arrivalRate?: number,
  serviceRate?: number
): 'LOW' | 'MEDIUM' | 'HIGH' {
  const utilizationPct = (queueLength / maxLength) * 100;
  
  // Base risk on utilization
  let riskScore = utilizationPct;
  
  // Increase risk if trend is rising
  if (trend === 'increasing') {
    riskScore += 15;
  }
  
  // Increase risk if arrival rate exceeds service rate
  if (arrivalRate && serviceRate && arrivalRate > serviceRate * 0.9) {
    riskScore += 20;
  }
  
  // Determine risk level
  if (riskScore < 60) return 'LOW';
  if (riskScore < 85) return 'MEDIUM';
  return 'HIGH';
}

/**
 * Calculate confidence score
 */
function calculateConfidence(forecast: CrowdForecast, arrivalRate: number): number {
  let confidence = 75; // Base confidence
  
  // Higher confidence for stable trends
  if (forecast.trend === 'stable') {
    confidence += 15;
  } else if (forecast.trend === 'increasing' || forecast.trend === 'decreasing') {
    confidence += 5;
  }
  
  // Lower confidence for extreme arrival rates
  if (arrivalRate > 50 || arrivalRate < 0.1) {
    confidence -= 10;
  }
  
  // Ensure within bounds
  return Math.max(50, Math.min(100, confidence));
}

/**
 * Find alternative queues in nearby zones
 */
function findAlternativeQueues(
  currentQueue: QueueConfig,
  allQueues: QueueConfig[],
  existingPredictions: QueuePrediction[],
  zoneContext: ZoneContext
): Array<{ queueId: string; predictedWaitTime: number; distance: number }> {
  const alternatives: Array<{ queueId: string; predictedWaitTime: number; distance: number }> = [];
  
  // Find queues of the same type in nearby zones
  const sameTypeQueues = allQueues.filter(
    q => q.type === currentQueue.type && q.id !== currentQueue.id
  );
  
  for (const altQueue of sameTypeQueues) {
    // Calculate distance using zone adjacency
    const distance = calculateDistance(
      currentQueue.zoneId,
      altQueue.zoneId,
      zoneContext.adjacency
    );
    
    // Only consider reasonably close alternatives (< 200m)
    if (distance > 200) continue;
    
    // Get predicted wait time for alternative
    const altPrediction = existingPredictions.find(p => p.queueId === altQueue.id);
    
    // If no prediction yet, estimate optimistically
    const predictedWaitTime = altPrediction?.predictedWaitTime || 2.0;
    
    alternatives.push({
      queueId: altQueue.id,
      predictedWaitTime,
      distance
    });
  }
  
  // Sort by combination of wait time and distance
  return alternatives
    .sort((a, b) => {
      const scoreA = a.predictedWaitTime + (a.distance / 50); // Distance penalty
      const scoreB = b.predictedWaitTime + (b.distance / 50);
      return scoreA - scoreB;
    })
    .slice(0, 3); // Return top 3 alternatives
}

/**
 * Calculate distance between zones using adjacency graph
 */
function calculateDistance(
  fromZone: string,
  toZone: string,
  adjacency: Array<{ fromZone: string; toZone: string; distance: number }>
): number {
  // Direct connection
  const direct = adjacency.find(
    a => (a.fromZone === fromZone && a.toZone === toZone) ||
         (a.fromZone === toZone && a.toZone === fromZone)
  );
  
  if (direct) return direct.distance;
  
  // Use simple heuristic for non-adjacent zones
  // In real system, would use Dijkstra's algorithm
  return 100; // Default estimated distance
}

/**
 * Determine queue trend
 */
function determineTrend(
  arrivalRate: number,
  serviceRate: number,
  forecastTrend?: string
): 'rising' | 'stable' | 'falling' {
  // If arrival exceeds service, queue is rising
  if (arrivalRate > serviceRate * 0.95) return 'rising';
  
  // If service significantly exceeds arrival, queue is falling
  if (serviceRate > arrivalRate * 1.2) return 'falling';
  
  // Use forecast trend if available
  if (forecastTrend === 'increasing') return 'rising';
  if (forecastTrend === 'decreasing') return 'falling';
  
  return 'stable';
}

/**
 * Create baseline prediction when no forecast available
 */
function createBaselinePrediction(queue: QueueConfig, timestamp: Date): QueuePrediction {
  return {
    queueId: queue.id,
    zoneId: queue.zoneId,
    predictedWaitTime: 2.0, // Optimistic baseline
    queueLengthEstimate: 5,
    spilloverRisk: 'LOW',
    confidenceScore: 50,
    alternativeQueues: [],
    lastUpdated: timestamp,
    trend: 'stable'
  };
}

/**
 * Helper: Get queue name from ID for display
 */
export function getQueueDisplayName(queueId: string, queueType: string): string {
  const typeNames: Record<string, string> = {
    restroom: 'Restroom',
    foodstall: 'Food Stall',
    merchandise: 'Merchandise',
    entry: 'Entry',
    exit: 'Exit',
    ticketing: 'Ticketing',
    security: 'Security'
  };
  
  const typeName = typeNames[queueType] || 'Queue';
  return `${typeName} ${queueId}`;
}

/**
 * Helper: Get risk color for UI
 */
export function getRiskColor(risk: 'LOW' | 'MEDIUM' | 'HIGH'): string {
  switch (risk) {
    case 'LOW': return 'text-green-600 bg-green-50';
    case 'MEDIUM': return 'text-amber-600 bg-amber-50';
    case 'HIGH': return 'text-red-600 bg-red-50';
  }
}
