/**
 * usePredictiveAlerts Hook
 * 
 * Manages the lifecycle of predictive safety alerts generated from crowd forecasts.
 * Provides alert management actions and maintains alert state with periodic evaluation.
 * 
 * @module hooks/usePredictiveAlerts
 */

import { useState, useEffect, useCallback, useRef } from 'react';
import {
  PredictiveAlert,
  AlertEvaluationResult,
} from '../types/alerts';
import { ForecastOutput } from '../types/forecast';
import {
  evaluatePredictiveAlerts,
  acknowledgeAlert as acknowledgeAlertService,
  escalateAlert as escalateAlertService,
  downgradeAlert as downgradeAlertService,
  resolveAlert as resolveAlertService,
  markAsConverted,
  simulateOperationDelay,
} from '../services/predictiveAlertService';

interface UsePredictiveAlertsOptions {
  forecasts: ForecastOutput | null;
  enabled?: boolean;
  evaluationInterval?: number; // milliseconds
  onIncidentCreated?: (incidentId: string, alert: PredictiveAlert) => void;
}

interface UsePredictiveAlertsReturn {
  // Alert state
  activePredictiveAlerts: PredictiveAlert[];
  historicalAlerts: PredictiveAlert[];
  alertStatistics: {
    total: number;
    active: number;
    acknowledged: number;
    escalated: number;
    resolved: number;
    converted: number;
  };
  
  // Loading state
  isEvaluating: boolean;
  lastEvaluated: Date | null;
  
  // Actions
  acknowledgeAlert: (alertId: string, acknowledgedBy?: string) => Promise<void>;
  escalateAlert: (alertId: string, reason: string) => Promise<void>;
  downgradeAlert: (alertId: string, reason: string) => Promise<void>;
  resolveAlert: (alertId: string, reason: string) => Promise<void>;
  convertToIncident: (alertId: string) => Promise<string>;
  
  // Utilities
  getAlertById: (alertId: string) => PredictiveAlert | undefined;
  getAlertsByZone: (zoneId: string) => PredictiveAlert[];
  clearResolvedAlerts: () => void;
}

/**
 * Hook for managing predictive safety alerts
 * 
 * @example
 * ```tsx
 * const { 
 *   activePredictiveAlerts, 
 *   acknowledgeAlert, 
 *   convertToIncident 
 * } = usePredictiveAlerts({
 *   forecasts: crowdForecasts,
 *   enabled: true,
 * });
 * ```
 */
export function usePredictiveAlerts({
  forecasts,
  enabled = true,
  evaluationInterval = 10000, // 10 seconds
  onIncidentCreated,
}: UsePredictiveAlertsOptions): UsePredictiveAlertsReturn {
  // Alert storage
  const [activeAlerts, setActiveAlerts] = useState<PredictiveAlert[]>([]);
  const [historicalAlerts, setHistoricalAlerts] = useState<PredictiveAlert[]>([]);
  
  // State tracking
  const [isEvaluating, setIsEvaluating] = useState(false);
  const [lastEvaluated, setLastEvaluated] = useState<Date | null>(null);
  
  // Interval reference
  const intervalRef = useRef<NodeJS.Timeout | null>(null);
  
  // Track alert modifications to avoid race conditions
  const pendingModifications = useRef<Set<string>>(new Set());
  
  // Use ref to track evaluation state to avoid dependency issues
  const isEvaluatingRef = useRef(false);

  /**
   * Evaluate forecasts and update alerts
   */
  const evaluateAlerts = useCallback(async () => {
    if (!enabled || !forecasts || isEvaluatingRef.current) return;

    try {
      isEvaluatingRef.current = true;
      setIsEvaluating(true);

      // Apply evaluation results
      setActiveAlerts(prevAlerts => {
        // Get alerts that aren't being modified
        const evaluableAlerts = prevAlerts.filter(
          alert => !pendingModifications.current.has(alert.id)
        );

        // Evaluate forecasts
        const result: AlertEvaluationResult = evaluatePredictiveAlerts(
          forecasts,
          evaluableAlerts,
          new Date()
        );

        // Move resolved alerts to history
        if (result.resolvedAlerts.length > 0) {
          const resolvedAlertObjects = prevAlerts.filter(
            alert => result.resolvedAlerts.includes(alert.id)
          );
          setHistoricalAlerts(prev => [...resolvedAlertObjects, ...prev]);
        }

        setLastEvaluated(new Date());

        // Commented out to reduce console spam
        // console.log('[usePredictiveAlerts] Evaluation complete:', {
        //   new: result.newAlerts.length,
        //   updated: result.updatedAlerts.length,
        //   resolved: result.resolvedAlerts.length,
        //   escalated: result.escalatedAlerts.length,
        //   downgraded: result.downgradedAlerts.length,
        // });

        // Start with alerts that weren't evaluated (being modified)
        const lockedAlerts = prevAlerts.filter(
          alert => pendingModifications.current.has(alert.id)
        );

        // Get all alerts that should remain active
        const remainingAlerts = prevAlerts.filter(
          alert => 
            !result.resolvedAlerts.includes(alert.id) &&
            !pendingModifications.current.has(alert.id)
        );

        // Update existing alerts
        const updatedMap = new Map(
          result.updatedAlerts.map(alert => [alert.id, alert])
        );

        const finalAlerts = [
          ...lockedAlerts,
          ...remainingAlerts.map(alert => updatedMap.get(alert.id) || alert),
          ...result.newAlerts,
        ];

        return finalAlerts;
      });

    } catch (error) {
      console.error('[usePredictiveAlerts] Evaluation error:', error);
    } finally {
      isEvaluatingRef.current = false;
      setIsEvaluating(false);
    }
  }, [enabled, forecasts]);

  /**
   * Set up periodic evaluation
   */
  useEffect(() => {
    if (!enabled || !forecasts) {
      setActiveAlerts([]);
      return;
    }

    // Initial evaluation (slight delay)
    const initialTimeout = setTimeout(() => {
      evaluateAlerts();
    }, 1000);

    // Periodic evaluation
    intervalRef.current = setInterval(() => {
      evaluateAlerts();
    }, evaluationInterval);

    return () => {
      clearTimeout(initialTimeout);
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    };
  }, [enabled, forecasts, evaluationInterval, evaluateAlerts]);

  /**
   * Acknowledge an alert
   */
  const acknowledgeAlertAction = useCallback(async (
    alertId: string,
    acknowledgedBy: string = 'Operator'
  ) => {
    pendingModifications.current.add(alertId);
    
    try {
      await simulateOperationDelay();
      
      setActiveAlerts(prev => 
        prev.map(alert => 
          alert.id === alertId 
            ? acknowledgeAlertService(alert, acknowledgedBy)
            : alert
        )
      );
      
      // console.log(`[usePredictiveAlerts] Alert ${alertId} acknowledged by ${acknowledgedBy}`);
    } finally {
      pendingModifications.current.delete(alertId);
    }
  }, []);

  /**
   * Escalate an alert manually
   */
  const escalateAlertAction = useCallback(async (
    alertId: string,
    reason: string
  ) => {
    pendingModifications.current.add(alertId);
    
    try {
      await simulateOperationDelay();
      
      setActiveAlerts(prev => 
        prev.map(alert => 
          alert.id === alertId 
            ? escalateAlertService(alert, reason)
            : alert
        )
      );
      
      console.log(`[usePredictiveAlerts] Alert ${alertId} escalated: ${reason}`);
    } finally {
      pendingModifications.current.delete(alertId);
    }
  }, []);

  /**
   * Downgrade an alert manually
   */
  const downgradeAlertAction = useCallback(async (
    alertId: string,
    reason: string
  ) => {
    pendingModifications.current.add(alertId);
    
    try {
      await simulateOperationDelay();
      
      setActiveAlerts(prev => 
        prev.map(alert => 
          alert.id === alertId 
            ? downgradeAlertService(alert, reason)
            : alert
        )
      );
      
      console.log(`[usePredictiveAlerts] Alert ${alertId} downgraded: ${reason}`);
    } finally {
      pendingModifications.current.delete(alertId);
    }
  }, []);

  /**
   * Resolve an alert manually
   */
  const resolveAlertAction = useCallback(async (
    alertId: string,
    reason: string
  ) => {
    pendingModifications.current.add(alertId);
    
    try {
      await simulateOperationDelay();
      
      const alertToResolve = activeAlerts.find(a => a.id === alertId);
      if (!alertToResolve) return;

      const resolvedAlert = resolveAlertService(alertToResolve, reason);
      
      setActiveAlerts(prev => prev.filter(alert => alert.id !== alertId));
      setHistoricalAlerts(prev => [resolvedAlert, ...prev]);
      
      console.log(`[usePredictiveAlerts] Alert ${alertId} resolved: ${reason}`);
    } finally {
      pendingModifications.current.delete(alertId);
    }
  }, [activeAlerts]);

  /**
   * Convert alert to actual incident
   * This is the human-approved escalation path
   */
  const convertToIncident = useCallback(async (alertId: string): Promise<string> => {
    pendingModifications.current.add(alertId);
    
    try {
      await simulateOperationDelay();
      
      const alert = activeAlerts.find(a => a.id === alertId);
      if (!alert) {
        throw new Error(`Alert ${alertId} not found`);
      }

      // Generate incident ID
      const incidentId = `INC-${Date.now()}-${alert.zoneId}`;
      
      // Mark alert as converted
      const convertedAlert = markAsConverted(alert, incidentId);
      
      // Remove from active, add to historical
      setActiveAlerts(prev => prev.filter(a => a.id !== alertId));
      setHistoricalAlerts(prev => [convertedAlert, ...prev]);
      
      // Notify callback
      if (onIncidentCreated) {
        onIncidentCreated(incidentId, alert);
      }
      
      console.log(`[usePredictiveAlerts] Alert ${alertId} converted to incident ${incidentId}`);
      
      return incidentId;
    } finally {
      pendingModifications.current.delete(alertId);
    }
  }, [activeAlerts, onIncidentCreated]);

  /**
   * Get alert by ID
   */
  const getAlertById = useCallback((alertId: string) => {
    return activeAlerts.find(alert => alert.id === alertId) ||
           historicalAlerts.find(alert => alert.id === alertId);
  }, [activeAlerts, historicalAlerts]);

  /**
   * Get alerts for a specific zone
   */
  const getAlertsByZone = useCallback((zoneId: string) => {
    return activeAlerts.filter(alert => alert.zoneId === zoneId);
  }, [activeAlerts]);

  /**
   * Clear resolved alerts from history
   */
  const clearResolvedAlerts = useCallback(() => {
    setHistoricalAlerts([]);
  }, []);

  // Calculate statistics
  const alertStatistics = {
    total: activeAlerts.length + historicalAlerts.length,
    active: activeAlerts.filter(a => a.status === 'active').length,
    acknowledged: activeAlerts.filter(a => a.status === 'acknowledged').length,
    escalated: activeAlerts.filter(a => a.status === 'escalated').length,
    resolved: historicalAlerts.filter(a => a.status === 'resolved').length,
    converted: historicalAlerts.filter(a => a.status === 'converted').length,
  };

  return {
    activePredictiveAlerts: activeAlerts,
    historicalAlerts,
    alertStatistics,
    isEvaluating,
    lastEvaluated,
    acknowledgeAlert: acknowledgeAlertAction,
    escalateAlert: escalateAlertAction,
    downgradeAlert: downgradeAlertAction,
    resolveAlert: resolveAlertAction,
    convertToIncident,
    getAlertById,
    getAlertsByZone,
    clearResolvedAlerts,
  };
}
