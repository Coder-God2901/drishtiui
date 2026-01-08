/**
 * Safety-Aware Routing Service
 * 
 * Computes optimal routes considering real-time safety signals.
 * Routes attendees away from congested/risky areas without alarming language.
 */

export interface VenueNode {
  id: string;
  name: string;
  type: 'entrance' | 'exit' | 'restroom' | 'food' | 'stage' | 'seating' | 'corridor' | 'junction';
  coordinates: [number, number];
  zoneId?: string;
  hasStairs?: boolean;
  isNarrow?: boolean;
}

export interface VenueEdge {
  from: string;
  to: string;
  distance: number; // meters
  baseTime: number; // seconds
  hasStairs?: boolean;
  isNarrow?: boolean;
}

export interface VenueGraph {
  nodes: VenueNode[];
  edges: VenueEdge[];
}

export interface SafetySignals {
  forecastedRisks?: Array<{
    zoneId: string;
    severity: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
    confidenceScore: number;
  }>;
  predictiveAlerts?: Array<{
    zoneId: string;
    type: string;
    severity: 'LOW' | 'MEDIUM' | 'HIGH';
  }>;
  queueSpillovers?: Array<{
    queueId: string;
    zoneId: string;
    spilloverRisk: 'LOW' | 'MEDIUM' | 'HIGH';
  }>;
  gateStates?: Array<{
    gateId: string;
    status: 'open' | 'closed' | 'restricted';
    linkedNodes?: string[];
  }>;
  accessibilityMode?: boolean;
}

export interface SafeRoute {
  path: string[];
  estimatedTime: number; // seconds
  estimatedDistance: number; // meters
  safetyScore: number; // 0-100, higher is safer
  avoidedZones: string[];
  reasonSummary: string;
  alternativeRoutes?: SafeRoute[];
}

interface PathNode {
  nodeId: string;
  gScore: number;
  fScore: number;
  parent: string | null;
}

/**
 * Compute a safe route between two venue nodes
 */
export function computeSafeRoute(
  startNodeId: string,
  endNodeId: string,
  venueGraph: VenueGraph,
  safetySignals: SafetySignals = {}
): SafeRoute | null {
  const { nodes, edges } = venueGraph;
  
  // Validate nodes exist
  const startNode = nodes.find(n => n.id === startNodeId);
  const endNode = nodes.find(n => n.id === endNodeId);
  
  if (!startNode || !endNode) {
    console.error('[SafetyRouting] Invalid start or end node', { startNodeId, endNodeId });
    console.error('[SafetyRouting] Available nodes:', nodes.map(n => n.id));
    return null;
  }

  // Build adjacency map
  const adjacencyMap = buildAdjacencyMap(edges);
  
  // Get zone risk scores
  const zoneRisks = computeZoneRisks(safetySignals);
  
  // Find blocked nodes (closed gates, critical zones)
  const blockedNodes = findBlockedNodes(nodes, safetySignals);
  
  // Run A* pathfinding with safety-weighted costs
  const path = findSafestPath(
    startNodeId,
    endNodeId,
    nodes,
    adjacencyMap,
    zoneRisks,
    blockedNodes,
    safetySignals
  );

  if (!path || path.length === 0) {
    console.warn('[SafetyRouting] No valid path found');
    return null;
  }

  // Calculate route metrics
  const { estimatedTime, estimatedDistance } = calculateRouteMetrics(path, edges);
  const safetyScore = calculateSafetyScore(path, nodes, zoneRisks);
  const avoidedZones = identifyAvoidedZones(path, nodes, zoneRisks, safetySignals);
  const reasonSummary = generateReasonSummary(avoidedZones, safetySignals);

  return {
    path,
    estimatedTime,
    estimatedDistance,
    safetyScore,
    avoidedZones,
    reasonSummary,
  };
}

/**
 * Build adjacency map for graph traversal
 */
function buildAdjacencyMap(edges: VenueEdge[]): Map<string, Array<{ nodeId: string; edge: VenueEdge }>> {
  const map = new Map<string, Array<{ nodeId: string; edge: VenueEdge }>>();
  
  edges.forEach(edge => {
    // Add forward edge
    if (!map.has(edge.from)) {
      map.set(edge.from, []);
    }
    map.get(edge.from)!.push({ nodeId: edge.to, edge });
    
    // Add reverse edge (bidirectional)
    if (!map.has(edge.to)) {
      map.set(edge.to, []);
    }
    map.get(edge.to)!.push({ nodeId: edge.from, edge: { ...edge, from: edge.to, to: edge.from } });
  });
  
  return map;
}

/**
 * Compute risk scores for each zone
 */
function computeZoneRisks(signals: SafetySignals): Map<string, number> {
  const riskMap = new Map<string, number>();
  
  // Process forecasted risks (0-100 scale)
  signals.forecastedRisks?.forEach(risk => {
    const riskValue = 
      risk.severity === 'CRITICAL' ? 100 :
      risk.severity === 'HIGH' ? 75 :
      risk.severity === 'MEDIUM' ? 50 : 25;
    riskMap.set(risk.zoneId, Math.max(riskMap.get(risk.zoneId) || 0, riskValue));
  });
  
  // Process predictive alerts
  signals.predictiveAlerts?.forEach(alert => {
    const alertValue = 
      alert.severity === 'HIGH' ? 70 :
      alert.severity === 'MEDIUM' ? 45 : 20;
    const current = riskMap.get(alert.zoneId) || 0;
    riskMap.set(alert.zoneId, Math.max(current, alertValue));
  });
  
  // Process queue spillovers
  signals.queueSpillovers?.forEach(queue => {
    const spilloverValue = 
      queue.spilloverRisk === 'HIGH' ? 60 :
      queue.spilloverRisk === 'MEDIUM' ? 35 : 10;
    const current = riskMap.get(queue.zoneId) || 0;
    riskMap.set(queue.zoneId, Math.max(current, spilloverValue));
  });
  
  return riskMap;
}

/**
 * Find nodes that should be completely blocked
 */
function findBlockedNodes(nodes: VenueNode[], signals: SafetySignals): Set<string> {
  const blocked = new Set<string>();
  
  // Block nodes linked to closed gates
  signals.gateStates?.forEach(gate => {
    if (gate.status === 'closed' && gate.linkedNodes) {
      gate.linkedNodes.forEach(nodeId => blocked.add(nodeId));
    }
  });
  
  // Block critical zones
  signals.forecastedRisks?.forEach(risk => {
    if (risk.severity === 'CRITICAL') {
      nodes.forEach(node => {
        if (node.zoneId === risk.zoneId) {
          blocked.add(node.id);
        }
      });
    }
  });
  
  return blocked;
}

/**
 * A* pathfinding with safety-weighted costs
 */
function findSafestPath(
  startId: string,
  endId: string,
  nodes: VenueNode[],
  adjacencyMap: Map<string, Array<{ nodeId: string; edge: VenueEdge }>>,
  zoneRisks: Map<string, number>,
  blockedNodes: Set<string>,
  signals: SafetySignals
): string[] {
  const openSet = new Set<string>([startId]);
  const closedSet = new Set<string>();
  
  const gScore = new Map<string, number>([[startId, 0]]);
  const fScore = new Map<string, number>([[startId, heuristic(startId, endId, nodes)]]);
  const cameFrom = new Map<string, string>();

  let iterations = 0;
  while (openSet.size > 0) {
    iterations++;
    if (iterations > 100) {
      console.warn('[A*] Max iterations reached');
      break;
    }
    
    // Find node with lowest fScore
    let current: string | null = null;
    let lowestF = Infinity;
    openSet.forEach(nodeId => {
      const f = fScore.get(nodeId) || Infinity;
      if (f < lowestF) {
        lowestF = f;
        current = nodeId;
      }
    });

    // Type guard: current must be string at this point
    if (!current) break;
    const currentNode = current; // Type-safe reference
    
    // Reached destination
    if (currentNode === endId) {
      return reconstructPath(cameFrom, currentNode);
    }

    openSet.delete(currentNode);
    closedSet.add(currentNode);

    // Explore neighbors
    const neighbors = adjacencyMap.get(currentNode) || [];
    
    neighbors.forEach(({ nodeId: neighbor, edge }) => {
      if (closedSet.has(neighbor) || blockedNodes.has(neighbor)) {
        return;
      }
      
      // Skip if accessibility constraints violated
      if (signals.accessibilityMode && (edge.hasStairs || edge.isNarrow)) {
        return;
      }

      // Calculate cost with safety weighting
      const baseCost = edge.baseTime;
      const safetyPenalty = calculateSafetyPenalty(neighbor, nodes, zoneRisks);
      const currentNodeG = gScore.get(currentNode);
      const tentativeG = (currentNodeG ?? Infinity) + baseCost + safetyPenalty;

      // Check if this path to neighbor is better than any previous one
      const currentGScore = gScore.get(neighbor) || Infinity;
      if (tentativeG >= currentGScore) {
        return; // This path is not better, skip it
      }

      // This path is the best so far, record it
      if (!openSet.has(neighbor)) {
        openSet.add(neighbor);
      }

      cameFrom.set(neighbor, currentNode);
      gScore.set(neighbor, tentativeG);
      fScore.set(neighbor, tentativeG + heuristic(neighbor, endId, nodes));
    });
  }

  return []; // No path found
}

/**
 * Heuristic for A* (Euclidean distance)
 */
function heuristic(nodeId: string, targetId: string, nodes: VenueNode[]): number {
  const node = nodes.find(n => n.id === nodeId);
  const target = nodes.find(n => n.id === targetId);
  
  if (!node || !target) return 0;
  
  const [x1, y1] = node.coordinates;
  const [x2, y2] = target.coordinates;
  
  return Math.sqrt((x2 - x1) ** 2 + (y2 - y1) ** 2) * 10; // Multiply for time estimate
}

/**
 * Calculate safety penalty for traversing a node
 */
function calculateSafetyPenalty(nodeId: string, nodes: VenueNode[], zoneRisks: Map<string, number>): number {
  const node = nodes.find(n => n.id === nodeId);
  if (!node || !node.zoneId) return 0;
  
  const riskScore = zoneRisks.get(node.zoneId) || 0;
  
  // Exponential penalty for higher risk zones
  // LOW (25): +30s, MEDIUM (50): +90s, HIGH (75): +180s
  return Math.pow(riskScore / 25, 2) * 30;
}

/**
 * Reconstruct path from A* cameFrom map
 */
function reconstructPath(cameFrom: Map<string, string>, current: string): string[] {
  const path = [current];
  
  while (cameFrom.has(current)) {
    current = cameFrom.get(current)!;
    path.unshift(current);
  }
  
  return path;
}

/**
 * Calculate route metrics
 */
function calculateRouteMetrics(path: string[], edges: VenueEdge[]): { estimatedTime: number; estimatedDistance: number } {
  let totalTime = 0;
  let totalDistance = 0;
  
  for (let i = 0; i < path.length - 1; i++) {
    const edge = edges.find(e => 
      (e.from === path[i] && e.to === path[i + 1]) ||
      (e.to === path[i] && e.from === path[i + 1])
    );
    
    if (edge) {
      totalTime += edge.baseTime;
      totalDistance += edge.distance;
    }
  }
  
  return { estimatedTime: totalTime, estimatedDistance: totalDistance };
}

/**
 * Calculate overall safety score (0-100)
 */
function calculateSafetyScore(path: string[], nodes: VenueNode[], zoneRisks: Map<string, number>): number {
  if (path.length === 0) return 0;
  
  let totalRisk = 0;
  let count = 0;
  
  path.forEach(nodeId => {
    const node = nodes.find(n => n.id === nodeId);
    if (node?.zoneId) {
      totalRisk += zoneRisks.get(node.zoneId) || 0;
      count++;
    }
  });
  
  const avgRisk = count > 0 ? totalRisk / count : 0;
  return Math.max(0, Math.min(100, 100 - avgRisk));
}

/**
 * Identify zones that were avoided
 */
function identifyAvoidedZones(
  path: string[],
  nodes: VenueNode[],
  zoneRisks: Map<string, number>,
  signals: SafetySignals
): string[] {
  const pathZones = new Set(
    path
      .map(nodeId => nodes.find(n => n.id === nodeId)?.zoneId)
      .filter((z): z is string => !!z)
  );
  
  const avoided: string[] = [];
  
  // Check which high-risk zones were avoided
  zoneRisks.forEach((risk, zoneId) => {
    if (risk >= 50 && !pathZones.has(zoneId)) {
      avoided.push(zoneId);
    }
  });
  
  return avoided;
}

/**
 * Generate calm, helpful reason summary
 */
function generateReasonSummary(avoidedZones: string[], signals: SafetySignals): string {
  if (avoidedZones.length === 0) {
    return 'Direct route chosen';
  }
  
  const reasons: string[] = [];
  
  // Check for crowd-related avoidance
  const crowdedZones = avoidedZones.filter(zoneId => {
    const forecast = signals.forecastedRisks?.find(r => r.zoneId === zoneId);
    return forecast && ['HIGH', 'MEDIUM'].includes(forecast.severity);
  });
  
  if (crowdedZones.length > 0) {
    const zoneName = crowdedZones[0]; // Simplify - just mention first zone
    reasons.push(`Taking a less busy path`);
  }
  
  // Check for queue avoidance
  const queueZones = avoidedZones.filter(zoneId => {
    const queue = signals.queueSpillovers?.find(q => q.zoneId === zoneId && q.spilloverRisk !== 'LOW');
    return !!queue;
  });
  
  if (queueZones.length > 0 && reasons.length === 0) {
    reasons.push('Avoiding congested area');
  }
  
  // Check for closed gates
  const closedGateZones = avoidedZones.filter(zoneId => {
    return signals.gateStates?.some(gate => 
      gate.status === 'closed' && gate.linkedNodes?.some(nodeId => {
        const node = signals.forecastedRisks?.find(r => r.zoneId === zoneId);
        return !!node;
      })
    );
  });
  
  if (closedGateZones.length > 0 && reasons.length === 0) {
    reasons.push('Alternative route recommended');
  }
  
  return reasons.length > 0 ? reasons[0] : 'Optimized route selected';
}

/**
 * Get mock venue graph for testing
 * Using realistic lat/lng coordinates for a venue layout
 */
export function getMockVenueGraph(): VenueGraph {
  // Base coordinates: simulated venue at a park location
  const baseLat = 28.5355;  // Delhi-like location
  const baseLng = 77.3910;
  const scale = 0.0002; // Scale factor for venue (~20m per unit)

  const nodes: VenueNode[] = [
    { id: 'entrance-main', name: 'Main Entrance', type: 'entrance', coordinates: [baseLat, baseLng], zoneId: 'z1' },
    { id: 'junction-1', name: 'Junction 1', type: 'junction', coordinates: [baseLat + 1*scale, baseLng], zoneId: 'z1' },
    { id: 'junction-2', name: 'Junction 2', type: 'junction', coordinates: [baseLat + 2*scale, baseLng], zoneId: 'z2' },
    { id: 'stage-main', name: 'Main Stage', type: 'stage', coordinates: [baseLat + 3*scale, baseLng], zoneId: 'z2' },
    { id: 'junction-3', name: 'Junction 3', type: 'junction', coordinates: [baseLat + 1*scale, baseLng + 1*scale], zoneId: 'z3' },
    { id: 'junction-4', name: 'Junction 4', type: 'junction', coordinates: [baseLat + 2*scale, baseLng + 1*scale], zoneId: 'z4' },
    { id: 'food-court', name: 'Food Court', type: 'food', coordinates: [baseLat + 3*scale, baseLng + 1*scale], zoneId: 'z4' },
    { id: 'restroom-a', name: 'Restroom A', type: 'restroom', coordinates: [baseLat + 1*scale, baseLng + 2*scale], zoneId: 'z5' },
    { id: 'seating-area', name: 'Seating Area', type: 'seating', coordinates: [baseLat + 2*scale, baseLng + 2*scale], zoneId: 'z5' },
  ];

  const edges: VenueEdge[] = [
    { from: 'entrance-main', to: 'junction-1', distance: 50, baseTime: 45 },
    { from: 'junction-1', to: 'junction-2', distance: 50, baseTime: 45 },
    { from: 'junction-2', to: 'stage-main', distance: 50, baseTime: 45 },
    { from: 'junction-1', to: 'junction-3', distance: 50, baseTime: 45 },
    { from: 'junction-2', to: 'junction-4', distance: 50, baseTime: 45 },
    { from: 'junction-3', to: 'junction-4', distance: 50, baseTime: 45 },
    { from: 'junction-4', to: 'food-court', distance: 50, baseTime: 45 },
    { from: 'junction-3', to: 'restroom-a', distance: 50, baseTime: 45 },
    { from: 'junction-4', to: 'seating-area', distance: 50, baseTime: 45 },
    { from: 'restroom-a', to: 'seating-area', distance: 50, baseTime: 45 },
  ];

  return { nodes, edges };
}
