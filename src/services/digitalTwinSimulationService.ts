/**
 * Digital Twin Evacuation Simulation Service
 * 
 * Simulates emergency evacuation scenarios using venue graph and real-time safety signals
 */

export interface VenueNode {
  id: string;
  name: string;
  type: 'exit' | 'corridor' | 'zone' | 'junction';
  coordinates: [number, number];
  zoneId?: string;
  capacity?: number;
  isExit?: boolean;
}

export interface VenueEdge {
  from: string;
  to: string;
  distance: number;
  baseTime: number;
  capacity?: number;
  isCritical?: boolean;
}

export interface VenueGraph {
  nodes: VenueNode[];
  edges: VenueEdge[];
}

export interface SafetySignals {
  crowdForecasts?: Array<{
    zoneId: string;
    severity: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
    density: number;
    confidenceScore: number;
  }>;
  predictiveAlerts?: Array<{
    zoneId: string;
    type: string;
    severity: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  }>;
  queuePressures?: Array<{
    queueId: string;
    zoneId: string;
    spilloverRisk: 'LOW' | 'MEDIUM' | 'HIGH';
  }>;
  gateStates?: Array<{
    gateId: string;
    status: 'open' | 'closed';
    linkedNodes?: string[];
  }>;
}

export interface ScenarioConfig {
  blockedGates?: string[];
  blockedZones?: string[];
  evacuationType: 'PARTIAL' | 'FULL';
  startTimeOffset: number; // seconds
}

export interface EvacuationRoute {
  exitId: string;
  exitName: string;
  path: string[];
  estimatedEvacuationTime: number; // seconds
  congestionRisk: 'LOW' | 'MEDIUM' | 'HIGH';
  safetyScore: number; // 0-100
}

export interface SimulationResult {
  evacuationRoutes: EvacuationRoute[];
  bottlenecks: Array<{
    nodeId: string;
    nodeName: string;
    severity: 'MEDIUM' | 'HIGH' | 'CRITICAL';
  }>;
  unsafeZones: string[];
  recommendedExit: string;
  confidenceScore: number; // 0-100
  totalEvacuationTime: number;
  timestamp: Date;
}

/**
 * Main simulation function
 */
export function simulateEvacuationScenario(
  venueGraph: VenueGraph,
  safetySignals: SafetySignals,
  scenarioConfig: ScenarioConfig
): SimulationResult {
  const { nodes, edges } = venueGraph;

  // Build adjacency map for graph traversal
  const adjacencyMap = buildAdjacencyMap(edges);

  // Calculate zone risks from safety signals
  const zoneRisks = calculateZoneRisks(safetySignals);

  // Find blocked nodes based on scenario and signals
  const blockedNodes = findBlockedNodes(nodes, safetySignals, scenarioConfig);

  // Find all exit nodes
  const exitNodes = nodes.filter(n => n.type === 'exit' || n.isExit);

  if (exitNodes.length === 0) {
    console.warn('[DigitalTwin] No exit nodes found in venue graph');
    return getEmptyResult();
  }

  // Simulate evacuation routes for each exit
  const evacuationRoutes: EvacuationRoute[] = [];
  
  // Find typical starting points (high-density zones)
  const startingPoints = findStartingPoints(nodes, safetySignals, scenarioConfig);

  for (const exit of exitNodes) {
    // Calculate best route from various starting points to this exit
    const routeToExit = calculateBestEvacuationRoute(
      startingPoints,
      exit.id,
      nodes,
      adjacencyMap,
      zoneRisks,
      blockedNodes,
      scenarioConfig
    );

    if (routeToExit) {
      evacuationRoutes.push(routeToExit);
    }
  }

  // Sort routes by safety score (descending)
  evacuationRoutes.sort((a, b) => b.safetyScore - a.safetyScore);

  // Identify bottlenecks
  const bottlenecks = identifyBottlenecks(evacuationRoutes, nodes, zoneRisks);

  // Identify unsafe zones
  const unsafeZones = identifyUnsafeZones(nodes, zoneRisks, blockedNodes);

  // Recommend best exit
  const recommendedExit = evacuationRoutes.length > 0 ? evacuationRoutes[0].exitId : '';

  // Calculate confidence score
  const confidenceScore = calculateConfidenceScore(evacuationRoutes, safetySignals);

  // Calculate total evacuation time (worst-case scenario)
  const totalEvacuationTime = Math.max(...evacuationRoutes.map(r => r.estimatedEvacuationTime), 0);

  return {
    evacuationRoutes,
    bottlenecks,
    unsafeZones,
    recommendedExit,
    confidenceScore,
    totalEvacuationTime,
    timestamp: new Date(),
  };
}

/**
 * Build adjacency map for graph traversal
 */
function buildAdjacencyMap(
  edges: VenueEdge[]
): Map<string, Array<{ nodeId: string; edge: VenueEdge }>> {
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
    map.get(edge.to)!.push({
      nodeId: edge.from,
      edge: { ...edge, from: edge.to, to: edge.from },
    });
  });

  return map;
}

/**
 * Calculate risk scores for each zone
 */
function calculateZoneRisks(signals: SafetySignals): Map<string, number> {
  const riskMap = new Map<string, number>();

  // Process crowd forecasts (0-100 scale)
  signals.crowdForecasts?.forEach(forecast => {
    const riskValue =
      forecast.severity === 'CRITICAL'
        ? 100
        : forecast.severity === 'HIGH'
        ? 75
        : forecast.severity === 'MEDIUM'
        ? 50
        : 25;

    riskMap.set(forecast.zoneId, Math.max(riskMap.get(forecast.zoneId) || 0, riskValue));
  });

  // Process predictive alerts
  signals.predictiveAlerts?.forEach(alert => {
    const alertRisk =
      alert.severity === 'CRITICAL'
        ? 100
        : alert.severity === 'HIGH'
        ? 80
        : alert.severity === 'MEDIUM'
        ? 60
        : 30;

    const currentRisk = riskMap.get(alert.zoneId) || 0;
    riskMap.set(alert.zoneId, Math.max(currentRisk, alertRisk));
  });

  // Process queue spillover risks
  signals.queuePressures?.forEach(queue => {
    const queueRisk = queue.spilloverRisk === 'HIGH' ? 40 : queue.spilloverRisk === 'MEDIUM' ? 20 : 10;
    const currentRisk = riskMap.get(queue.zoneId) || 0;
    riskMap.set(queue.zoneId, currentRisk + queueRisk);
  });

  return riskMap;
}

/**
 * Find blocked nodes based on scenario and safety signals
 */
function findBlockedNodes(
  nodes: VenueNode[],
  signals: SafetySignals,
  scenario: ScenarioConfig
): Set<string> {
  const blocked = new Set<string>();

  // Block gates from scenario
  scenario.blockedGates?.forEach(gateId => {
    const gate = signals.gateStates?.find(g => g.gateId === gateId);
    if (gate?.linkedNodes) {
      gate.linkedNodes.forEach(nodeId => blocked.add(nodeId));
    }
  });

  // Block zones from scenario
  scenario.blockedZones?.forEach(zoneId => {
    nodes.forEach(node => {
      if (node.zoneId === zoneId) {
        blocked.add(node.id);
      }
    });
  });

  // Block nodes linked to closed gates
  signals.gateStates?.forEach(gate => {
    if (gate.status === 'closed' && gate.linkedNodes) {
      gate.linkedNodes.forEach(nodeId => blocked.add(nodeId));
    }
  });

  // Block critical zones
  signals.crowdForecasts?.forEach(forecast => {
    if (forecast.severity === 'CRITICAL') {
      nodes.forEach(node => {
        if (node.zoneId === forecast.zoneId) {
          blocked.add(node.id);
        }
      });
    }
  });

  return blocked;
}

/**
 * Find starting points for evacuation (typically high-density zones)
 */
function findStartingPoints(
  nodes: VenueNode[],
  signals: SafetySignals,
  scenario: ScenarioConfig
): string[] {
  // For FULL evacuation, consider all zones
  // For PARTIAL, focus on high-risk zones
  
  if (scenario.evacuationType === 'FULL') {
    // Return all non-exit, non-blocked zones
    return nodes.filter(n => n.type !== 'exit' && !n.isExit).map(n => n.id);
  }

  // PARTIAL evacuation - focus on high-risk zones
  const highRiskZones = new Set<string>();
  
  signals.crowdForecasts?.forEach(forecast => {
    if (forecast.severity === 'HIGH' || forecast.severity === 'CRITICAL') {
      highRiskZones.add(forecast.zoneId);
    }
  });

  signals.predictiveAlerts?.forEach(alert => {
    if (alert.severity === 'HIGH' || alert.severity === 'CRITICAL') {
      highRiskZones.add(alert.zoneId);
    }
  });

  // Find nodes in high-risk zones
  return nodes
    .filter(n => n.zoneId && highRiskZones.has(n.zoneId))
    .map(n => n.id);
}

/**
 * Calculate best evacuation route from multiple starting points to an exit
 */
function calculateBestEvacuationRoute(
  startingPoints: string[],
  exitId: string,
  nodes: VenueNode[],
  adjacencyMap: Map<string, Array<{ nodeId: string; edge: VenueEdge }>>,
  zoneRisks: Map<string, number>,
  blockedNodes: Set<string>,
  scenario: ScenarioConfig
): EvacuationRoute | null {
  // Try to find route from each starting point, keep the best one
  let bestRoute: EvacuationRoute | null = null;

  for (const startNodeId of startingPoints) {
    if (blockedNodes.has(startNodeId)) continue;

    const path = findSafestPath(startNodeId, exitId, nodes, adjacencyMap, zoneRisks, blockedNodes);

    if (!path || path.length === 0) continue;

    const evacuationTime = calculateEvacuationTime(path, nodes, zoneRisks, scenario);
    const safetyScore = calculateRouteSafetyScore(path, nodes, zoneRisks);
    const congestionRisk = assessCongestionRisk(path, nodes, zoneRisks);

    const route: EvacuationRoute = {
      exitId,
      exitName: nodes.find(n => n.id === exitId)?.name || exitId,
      path,
      estimatedEvacuationTime: evacuationTime,
      congestionRisk,
      safetyScore,
    };

    // Keep the route with the highest safety score
    if (!bestRoute || route.safetyScore > bestRoute.safetyScore) {
      bestRoute = route;
    }
  }

  return bestRoute;
}

/**
 * Find safest path using Dijkstra-like algorithm with risk penalties
 */
function findSafestPath(
  startId: string,
  endId: string,
  nodes: VenueNode[],
  adjacencyMap: Map<string, Array<{ nodeId: string; edge: VenueEdge }>>,
  zoneRisks: Map<string, number>,
  blockedNodes: Set<string>
): string[] {
  const openSet = new Set<string>([startId]);
  const closedSet = new Set<string>();
  const gScore = new Map<string, number>([[startId, 0]]);
  const cameFrom = new Map<string, string>();

  let iterations = 0;
  while (openSet.size > 0) {
    iterations++;
    if (iterations > 200) break;

    // Find node with lowest gScore
    let current: string | null = null;
    let lowestG = Infinity;
    openSet.forEach(nodeId => {
      const g = gScore.get(nodeId) ?? Infinity;
      if (g < lowestG) {
        lowestG = g;
        current = nodeId;
      }
    });

    if (!current) break;

    // Reached destination
    if (current === endId) {
      return reconstructPath(cameFrom, current);
    }

    openSet.delete(current);
    closedSet.add(current);

    // Explore neighbors
    const neighbors = adjacencyMap.get(current) || [];
    neighbors.forEach(({ nodeId: neighbor, edge }) => {
      if (closedSet.has(neighbor) || blockedNodes.has(neighbor)) return;

      const baseCost = edge.baseTime;
      const riskPenalty = calculateRiskPenalty(neighbor, nodes, zoneRisks);
      const tentativeG = (gScore.get(current!) ?? Infinity) + baseCost + riskPenalty;

      const currentGScore = gScore.get(neighbor) ?? Infinity;
      if (tentativeG >= currentGScore) return;

      if (!openSet.has(neighbor)) {
        openSet.add(neighbor);
      }

      cameFrom.set(neighbor, current!);
      gScore.set(neighbor, tentativeG);
    });
  }

  return [];
}

/**
 * Calculate risk penalty for traversing a node during evacuation
 */
function calculateRiskPenalty(nodeId: string, nodes: VenueNode[], zoneRisks: Map<string, number>): number {
  const node = nodes.find(n => n.id === nodeId);
  if (!node || !node.zoneId) return 0;

  const riskScore = zoneRisks.get(node.zoneId) || 0;

  // Exponential penalty for high-risk zones during evacuation
  return Math.pow(riskScore / 20, 2) * 60; // Heavier penalties than normal routing
}

/**
 * Reconstruct path from cameFrom map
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
 * Calculate evacuation time considering crowd density and capacity
 */
function calculateEvacuationTime(
  path: string[],
  nodes: VenueNode[],
  zoneRisks: Map<string, number>,
  scenario: ScenarioConfig
): number {
  let totalTime = scenario.startTimeOffset;

  for (let i = 0; i < path.length - 1; i++) {
    const node = nodes.find(n => n.id === path[i]);
    if (!node) continue;

    // Base time between nodes (assume 50m @ 1m/s = 50s)
    let segmentTime = 50;

    // Apply crowd density penalties
    if (node.zoneId) {
      const risk = zoneRisks.get(node.zoneId) || 0;
      // Higher risk = slower movement
      const densityMultiplier = 1 + (risk / 100) * 2; // Up to 3x slower in critical zones
      segmentTime *= densityMultiplier;
    }

    // Apply capacity constraints
    if (node.capacity && scenario.evacuationType === 'FULL') {
      // If capacity is low, add bottleneck delay
      const capacityPenalty = node.capacity < 50 ? 30 : node.capacity < 100 ? 15 : 0;
      segmentTime += capacityPenalty;
    }

    totalTime += segmentTime;
  }

  return Math.round(totalTime);
}

/**
 * Calculate safety score for a route (0-100)
 */
function calculateRouteSafetyScore(
  path: string[],
  nodes: VenueNode[],
  zoneRisks: Map<string, number>
): number {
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
 * Assess congestion risk for a route
 */
function assessCongestionRisk(
  path: string[],
  nodes: VenueNode[],
  zoneRisks: Map<string, number>
): 'LOW' | 'MEDIUM' | 'HIGH' {
  let maxRisk = 0;

  path.forEach(nodeId => {
    const node = nodes.find(n => n.id === nodeId);
    if (node?.zoneId) {
      const risk = zoneRisks.get(node.zoneId) || 0;
      maxRisk = Math.max(maxRisk, risk);
    }
  });

  if (maxRisk >= 70) return 'HIGH';
  if (maxRisk >= 40) return 'MEDIUM';
  return 'LOW';
}

/**
 * Identify bottlenecks across all evacuation routes
 */
function identifyBottlenecks(
  routes: EvacuationRoute[],
  nodes: VenueNode[],
  zoneRisks: Map<string, number>
): Array<{ nodeId: string; nodeName: string; severity: 'MEDIUM' | 'HIGH' | 'CRITICAL' }> {
  const nodeUsageCount = new Map<string, number>();

  // Count how many routes use each node
  routes.forEach(route => {
    route.path.forEach(nodeId => {
      nodeUsageCount.set(nodeId, (nodeUsageCount.get(nodeId) || 0) + 1);
    });
  });

  const bottlenecks: Array<{ nodeId: string; nodeName: string; severity: 'MEDIUM' | 'HIGH' | 'CRITICAL' }> = [];

  nodeUsageCount.forEach((count, nodeId) => {
    // A node is a bottleneck if multiple routes converge there
    if (count >= 3) {
      const node = nodes.find(n => n.id === nodeId);
      const risk = node?.zoneId ? zoneRisks.get(node.zoneId) || 0 : 0;

      const severity: 'MEDIUM' | 'HIGH' | 'CRITICAL' =
        risk >= 70 || count >= 5 ? 'CRITICAL' : risk >= 40 || count >= 4 ? 'HIGH' : 'MEDIUM';

      bottlenecks.push({
        nodeId,
        nodeName: node?.name || nodeId,
        severity,
      });
    }
  });

  return bottlenecks.sort((a, b) => {
    const severityOrder = { CRITICAL: 3, HIGH: 2, MEDIUM: 1 };
    return severityOrder[b.severity] - severityOrder[a.severity];
  });
}

/**
 * Identify unsafe zones that should be avoided
 */
function identifyUnsafeZones(
  nodes: VenueNode[],
  zoneRisks: Map<string, number>,
  blockedNodes: Set<string>
): string[] {
  const unsafeZones = new Set<string>();

  // Add zones with high risk
  zoneRisks.forEach((risk, zoneId) => {
    if (risk >= 70) {
      unsafeZones.add(zoneId);
    }
  });

  // Add zones containing blocked nodes
  blockedNodes.forEach(nodeId => {
    const node = nodes.find(n => n.id === nodeId);
    if (node?.zoneId) {
      unsafeZones.add(node.zoneId);
    }
  });

  return Array.from(unsafeZones);
}

/**
 * Calculate confidence score for the simulation (0-100)
 */
function calculateConfidenceScore(
  routes: EvacuationRoute[],
  signals: SafetySignals
): number {
  if (routes.length === 0) return 0;

  // Base confidence on:
  // 1. Number of viable routes found
  const routeScore = Math.min(100, (routes.length / 3) * 50);

  // 2. Average safety score of routes
  const avgSafety = routes.reduce((sum, r) => sum + r.safetyScore, 0) / routes.length;

  // 3. Data quality from safety signals
  const forecastSum = signals.crowdForecasts?.reduce((sum, f) => sum + f.confidenceScore, 0) || 0;
  const forecastCount = signals.crowdForecasts?.length || 1;
  const avgForecastConfidence = forecastCount > 0 ? forecastSum / forecastCount : 80;

  return Math.round((routeScore * 0.3 + avgSafety * 0.5 + avgForecastConfidence * 0.2));
}

/**
 * Get empty result when simulation fails
 */
function getEmptyResult(): SimulationResult {
  return {
    evacuationRoutes: [],
    bottlenecks: [],
    unsafeZones: [],
    recommendedExit: '',
    confidenceScore: 0,
    totalEvacuationTime: 0,
    timestamp: new Date(),
  };
}

/**
 * Get mock venue graph for testing
 */
export function getMockEvacuationVenueGraph(): VenueGraph {
  const baseLat = 28.5355;
  const baseLng = 77.391;
  const scale = 0.0003;

  const nodes: VenueNode[] = [
    // Exits
    { id: 'exit-north', name: 'North Exit', type: 'exit', coordinates: [baseLat + 3 * scale, baseLng], isExit: true, capacity: 200 },
    { id: 'exit-south', name: 'South Exit', type: 'exit', coordinates: [baseLat - 3 * scale, baseLng], isExit: true, capacity: 180 },
    { id: 'exit-east', name: 'East Exit', type: 'exit', coordinates: [baseLat, baseLng + 3 * scale], isExit: true, capacity: 150 },
    
    // Main zones
    { id: 'main-stage', name: 'Main Stage Area', type: 'zone', coordinates: [baseLat, baseLng], zoneId: 'z-stage', capacity: 500 },
    { id: 'food-zone', name: 'Food Court', type: 'zone', coordinates: [baseLat + 1 * scale, baseLng + 1 * scale], zoneId: 'z-food', capacity: 300 },
    { id: 'seating-zone', name: 'Seating Area', type: 'zone', coordinates: [baseLat - 1 * scale, baseLng + 1 * scale], zoneId: 'z-seating', capacity: 400 },
    
    // Corridors
    { id: 'corridor-n1', name: 'North Corridor 1', type: 'corridor', coordinates: [baseLat + 1.5 * scale, baseLng], zoneId: 'z-corridor-n', capacity: 100 },
    { id: 'corridor-n2', name: 'North Corridor 2', type: 'corridor', coordinates: [baseLat + 2.5 * scale, baseLng], zoneId: 'z-corridor-n', capacity: 100 },
    { id: 'corridor-s1', name: 'South Corridor 1', type: 'corridor', coordinates: [baseLat - 1.5 * scale, baseLng], zoneId: 'z-corridor-s', capacity: 120 },
    { id: 'corridor-s2', name: 'South Corridor 2', type: 'corridor', coordinates: [baseLat - 2.5 * scale, baseLng], zoneId: 'z-corridor-s', capacity: 120 },
    
    // Junctions
    { id: 'junction-central', name: 'Central Junction', type: 'junction', coordinates: [baseLat + 0.5 * scale, baseLng + 0.5 * scale], capacity: 80 },
    { id: 'junction-east', name: 'East Junction', type: 'junction', coordinates: [baseLat, baseLng + 2 * scale], capacity: 70 },
  ];

  const edges: VenueEdge[] = [
    // Main stage connections
    { from: 'main-stage', to: 'food-zone', distance: 100, baseTime: 60 },
    { from: 'main-stage', to: 'seating-zone', distance: 100, baseTime: 60 },
    { from: 'main-stage', to: 'corridor-n1', distance: 80, baseTime: 50, isCritical: true },
    { from: 'main-stage', to: 'corridor-s1', distance: 80, baseTime: 50, isCritical: true },
    { from: 'main-stage', to: 'junction-central', distance: 60, baseTime: 40 },
    
    // Food zone connections
    { from: 'food-zone', to: 'junction-central', distance: 50, baseTime: 35 },
    { from: 'food-zone', to: 'junction-east', distance: 100, baseTime: 60 },
    
    // Seating zone connections
    { from: 'seating-zone', to: 'junction-east', distance: 100, baseTime: 60 },
    { from: 'seating-zone', to: 'corridor-s1', distance: 70, baseTime: 45 },
    
    // North corridor chain to exit
    { from: 'corridor-n1', to: 'corridor-n2', distance: 100, baseTime: 60, capacity: 100 },
    { from: 'corridor-n2', to: 'exit-north', distance: 80, baseTime: 50, capacity: 150 },
    
    // South corridor chain to exit
    { from: 'corridor-s1', to: 'corridor-s2', distance: 100, baseTime: 60, capacity: 120 },
    { from: 'corridor-s2', to: 'exit-south', distance: 80, baseTime: 50, capacity: 150 },
    
    // East exit connections
    { from: 'junction-east', to: 'exit-east', distance: 120, baseTime: 70, capacity: 130 },
    { from: 'junction-central', to: 'junction-east', distance: 90, baseTime: 55 },
  ];

  return { nodes, edges };
}
