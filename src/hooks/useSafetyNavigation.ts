/**
 * Safety Navigation Hook
 * 
 * Manages real-time safety-aware navigation with automatic rerouting
 */

import { useState, useEffect, useCallback, useRef } from 'react';
import {
  computeSafeRoute,
  SafeRoute,
  SafetySignals,
  VenueGraph,
  getMockVenueGraph,
} from '../services/safetyRoutingService';

export interface NavigationRequest {
  startNodeId: string;
  endNodeId: string;
  accessibilityMode?: boolean;
}

export interface NavigationState {
  currentRoute: SafeRoute | null;
  isRerouting: boolean;
  lastUpdated: Date | null;
  error: string | null;
  rerouteReason: string | null;
}

export function useSafetyNavigation(venueGraph?: VenueGraph) {
  const [state, setState] = useState<NavigationState>({
    currentRoute: null,
    isRerouting: false,
    lastUpdated: null,
    error: null,
    rerouteReason: null,
  });

  const [safetySignals, setSafetySignals] = useState<SafetySignals>({});
  const previousSignalsRef = useRef<string>('');
  const currentRequestRef = useRef<NavigationRequest | null>(null);
  
  // Use mock venue graph if not provided
  const graph = venueGraph || getMockVenueGraph();

  /**
   * Compute a new safe route
   */
  const computeRoute = useCallback(
    async (request: NavigationRequest): Promise<SafeRoute | null> => {
      setState(prev => ({ ...prev, isRerouting: true, error: null }));
      currentRequestRef.current = request;

      // Simulate async backend delay (300-600ms)
      await new Promise(resolve => setTimeout(resolve, 300 + Math.random() * 300));

      try {
        const signals: SafetySignals = {
          ...safetySignals,
          accessibilityMode: request.accessibilityMode,
        };

        const route = computeSafeRoute(
          request.startNodeId,
          request.endNodeId,
          graph,
          signals
        );

        if (!route) {
          setState(prev => ({
            ...prev,
            isRerouting: false,
            error: 'Unable to find a suitable route. Please try a different destination.',
            lastUpdated: new Date(),
          }));
          return null;
        }

        setState(prev => ({
          ...prev,
          currentRoute: route,
          isRerouting: false,
          lastUpdated: new Date(),
          error: null,
        }));

        return route;
      } catch (error) {
        console.error('[SafetyNavigation] Route computation failed:', error);
        setState(prev => ({
          ...prev,
          isRerouting: false,
          error: 'Route calculation encountered an issue. Please try again.',
          lastUpdated: new Date(),
        }));
        return null;
      }
    },
    [graph, safetySignals]
  );

  /**
   * Recompute current route (for manual refresh)
   */
  const recomputeRoute = useCallback(async () => {
    if (!currentRequestRef.current) {
      console.warn('[SafetyNavigation] No active route to recompute');
      return;
    }

    setState(prev => ({ ...prev, rerouteReason: 'Refreshing route...' }));
    await computeRoute(currentRequestRef.current);
    setState(prev => ({ ...prev, rerouteReason: null }));
  }, [computeRoute]);

  /**
   * Update safety signals from external sources
   */
  const updateSafetySignals = useCallback((newSignals: SafetySignals) => {
    setSafetySignals(newSignals);
  }, []);

  /**
   * Clear current navigation
   */
  const clearRoute = useCallback(() => {
    currentRequestRef.current = null;
    setState({
      currentRoute: null,
      isRerouting: false,
      lastUpdated: null,
      error: null,
      rerouteReason: null,
    });
  }, []);

  /**
   * Auto-reroute when safety signals change significantly
   */
  useEffect(() => {
    if (!currentRequestRef.current || !state.currentRoute) return;

    const signalsHash = JSON.stringify(safetySignals);
    
    // Check if signals changed significantly
    if (signalsHash !== previousSignalsRef.current && previousSignalsRef.current !== '') {
      const shouldReroute = checkIfRerouteNeeded(
        state.currentRoute,
        safetySignals,
        graph
      );

      if (shouldReroute) {
        console.log('[SafetyNavigation] Safety conditions changed, rerouting...');
        setState(prev => ({ ...prev, rerouteReason: 'Route updated for current conditions' }));
        
        // Recompute route after a short delay
        setTimeout(() => {
          computeRoute(currentRequestRef.current!);
        }, 500);
      }
    }

    previousSignalsRef.current = signalsHash;
  }, [safetySignals, state.currentRoute, graph, computeRoute]);

  return {
    // State
    currentRoute: state.currentRoute,
    isRerouting: state.isRerouting,
    lastUpdated: state.lastUpdated,
    error: state.error,
    rerouteReason: state.rerouteReason,

    // Actions
    computeRoute,
    recomputeRoute,
    updateSafetySignals,
    clearRoute,

    // Signals
    safetySignals,
  };
}

/**
 * Check if route needs to be recomputed based on signal changes
 */
function checkIfRerouteNeeded(
  currentRoute: SafeRoute,
  newSignals: SafetySignals,
  graph: VenueGraph
): boolean {
  // Check if any nodes in current path are now in high-risk zones
  const pathZones = currentRoute.path
    .map(nodeId => graph.nodes.find(n => n.id === nodeId)?.zoneId)
    .filter((z): z is string => !!z);

  // Check for new critical forecasts
  const criticalZones = newSignals.forecastedRisks?.filter(
    r => r.severity === 'CRITICAL' || r.severity === 'HIGH'
  ).map(r => r.zoneId) || [];

  const pathIntersectsCritical = pathZones.some(z => criticalZones.includes(z));
  if (pathIntersectsCritical) return true;

  // Check for new high spillover risks
  const highSpillovers = newSignals.queueSpillovers?.filter(
    q => q.spilloverRisk === 'HIGH'
  ).map(q => q.zoneId) || [];

  const pathIntersectsSpillover = pathZones.some(z => highSpillovers.includes(z));
  if (pathIntersectsSpillover) return true;

  // Check for closed gates affecting path
  const pathNodes = new Set(currentRoute.path);
  const closedGateNodes = newSignals.gateStates
    ?.filter(g => g.status === 'closed')
    .flatMap(g => g.linkedNodes || []) || [];

  const pathBlockedByGate = closedGateNodes.some(nodeId => pathNodes.has(nodeId));
  if (pathBlockedByGate) return true;

  return false;
}

/**
 * Format time estimate for display
 */
export function formatNavigationTime(seconds: number): string {
  if (seconds < 60) {
    return `${Math.round(seconds)} sec`;
  }
  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = Math.round(seconds % 60);
  
  if (remainingSeconds === 0) {
    return `${minutes} min`;
  }
  return `${minutes}:${remainingSeconds.toString().padStart(2, '0')} min`;
}

/**
 * Format distance for display
 */
export function formatNavigationDistance(meters: number): string {
  if (meters < 1000) {
    return `${Math.round(meters)}m`;
  }
  return `${(meters / 1000).toFixed(1)}km`;
}

/**
 * Get mock safety signals for testing
 */
export function getMockSafetySignals(): SafetySignals {
  return {
    forecastedRisks: [
      { zoneId: 'z2', severity: 'HIGH', confidenceScore: 85 },
      { zoneId: 'z4', severity: 'MEDIUM', confidenceScore: 72 },
    ],
    predictiveAlerts: [
      { zoneId: 'z2', type: 'crowd_buildup', severity: 'HIGH' },
    ],
    queueSpillovers: [
      { queueId: 'FS-1', zoneId: 'z4', spilloverRisk: 'MEDIUM' },
    ],
    gateStates: [
      { gateId: 'G3', status: 'open', linkedNodes: ['junction-2'] },
    ],
    accessibilityMode: false,
  };
}
