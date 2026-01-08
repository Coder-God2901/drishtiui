/**
 * useGateRecommendations Hook
 * 
 * Manages AI-powered gate control recommendations by analyzing crowd forecasts
 * and predictive alerts. Provides recommendation lifecycle management and actions.
 * 
 * IMPORTANT: This is an ADVISORY system. All recommendations require human approval.
 * 
 * @module hooks/useGateRecommendations
 */

import { useState, useEffect, useCallback, useRef } from 'react';
import {
  GateRecommendation,
  GateState,
  ZoneConnection,
  RecommendationContext,
} from '../types/gateRecommendation';
import {
  generateGateRecommendations,
  acknowledgeRecommendation as acknowledgeRecService,
  applyRecommendation as applyRecService,
  dismissRecommendation as dismissRecService,
} from '../services/gateRecommendationService';

interface UseGateRecommendationsOptions {
  forecasts: any; // ForecastOutput
  predictiveAlerts: any[]; // PredictiveAlert[]
  gateStates: GateState[];
  zoneConnections: ZoneConnection[];
  enabled?: boolean;
  evaluationInterval?: number; // milliseconds
  onRecommendationApplied?: (recommendation: GateRecommendation) => void;
}

interface UseGateRecommendationsReturn {
  // Recommendation state
  activeRecommendations: GateRecommendation[];
  historicalRecommendations: GateRecommendation[];
  recommendationStatistics: {
    total: number;
    active: number;
    scheduled: number;
    acknowledged: number;
    applied: number;
    dismissed: number;
  };
  
  // Loading state
  isEvaluating: boolean;
  lastEvaluated: Date | null;
  
  // Actions
  acknowledgeRecommendation: (id: string, acknowledgedBy?: string) => Promise<void>;
  applyRecommendation: (id: string, appliedBy?: string) => Promise<void>;
  dismissRecommendation: (id: string, dismissedBy?: string) => Promise<void>;
  cancelScheduledRecommendation: (id: string) => void;
  modifyScheduledDelay: (id: string, newDelayMinutes: number, appliedBy?: string) => void;
  
  // Utilities
  getRecommendationById: (id: string) => GateRecommendation | undefined;
  getRecommendationsByGate: (gateId: string) => GateRecommendation[];
  clearHistory: () => void;
}

/**
 * Hook for managing gate control recommendations
 * 
 * @example
 * ```tsx
 * const { 
 *   activeRecommendations, 
 *   applyRecommendation 
 * } = useGateRecommendations({
 *   forecasts,
 *   predictiveAlerts,
 *   gateStates,
 *   zoneConnections,
 *   enabled: true,
 * });
 * ```
 */
export function useGateRecommendations({
  forecasts,
  predictiveAlerts,
  gateStates,
  zoneConnections,
  enabled = true,
  evaluationInterval = 15000, // 15 seconds
  onRecommendationApplied,
}: UseGateRecommendationsOptions): UseGateRecommendationsReturn {
  // Recommendation storage
  const [activeRecommendations, setActiveRecommendations] = useState<GateRecommendation[]>([]);
  const [historicalRecommendations, setHistoricalRecommendations] = useState<GateRecommendation[]>([]);
  
  // State tracking
  const [isEvaluating, setIsEvaluating] = useState(false);
  const [lastEvaluated, setLastEvaluated] = useState<Date | null>(null);
  
  // Interval reference
  const intervalRef = useRef<NodeJS.Timeout | null>(null);
  
  // Scheduled timers for delayed recommendations
  const scheduledTimers = useRef<Map<string, NodeJS.Timeout>>(new Map());
  
  // Use ref to track evaluation state to avoid dependency issues
  const isEvaluatingRef = useRef(false);
  
  // Track pending modifications to avoid race conditions
  const pendingModifications = useRef<Set<string>>(new Set());

  /**
   * Evaluate recommendations
   */
  const evaluateRecommendations = useCallback(async () => {
    if (!enabled || !forecasts || isEvaluatingRef.current) return;
    
    // Need valid gate states and connections
    if (!gateStates || gateStates.length === 0) return;

    try {
      isEvaluatingRef.current = true;
      setIsEvaluating(true);

      // Build context
      const context: RecommendationContext = {
        forecasts: forecasts.zoneForecast ? [forecasts] : [],
        predictiveAlerts: predictiveAlerts || [],
        gateStates,
        zoneConnections: zoneConnections || [],
        currentTime: new Date(),
      };

      // Generate recommendations
      const newRecommendations = generateGateRecommendations(context);

      console.log('[useGateRecommendations] Evaluation:', {
        alertCount: context.predictiveAlerts.length,
        gateStateCount: context.gateStates.length,
        generatedRecommendations: newRecommendations.length,
        recommendations: newRecommendations.map(r => ({
          id: r.id,
          action: r.action,
          gateName: r.gateName,
          priority: r.priority,
          timing: r.timing
        }))
      });

      // Update active recommendations
      setActiveRecommendations(prev => {
        // Keep existing recommendations that are being modified
        const locked = prev.filter(rec => pendingModifications.current.has(rec.id));
        
        // Keep acknowledged/applied/dismissed recommendations
        const actioned = prev.filter(rec => rec.status !== 'active');
        
        // Merge with new active recommendations
        // Avoid duplicates by checking if similar recommendation already exists
        const existingIds = new Set([...locked, ...actioned].map(r => r.id));
        const fresh = newRecommendations.filter(rec => !existingIds.has(rec.id));
        
        return [...locked, ...actioned, ...fresh];
      });

      setLastEvaluated(new Date());

      // Commented out to reduce console spam
      // console.log('[useGateRecommendations] Evaluation complete:', {
      //   generated: newRecommendations.length,
      //   active: activeRecommendations.length,
      // });

    } catch (error) {
      console.error('[useGateRecommendations] Evaluation error:', error);
    } finally {
      isEvaluatingRef.current = false;
      setIsEvaluating(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled, forecasts, predictiveAlerts]);

  /**
   * Set up periodic evaluation
   */
  useEffect(() => {
    if (!enabled || !forecasts) {
      setActiveRecommendations([]);
      return;
    }

    // Initial evaluation (slight delay)
    const initialTimeout = setTimeout(() => {
      evaluateRecommendations();
    }, 1000);

    // Periodic evaluation
    intervalRef.current = setInterval(() => {
      evaluateRecommendations();
    }, evaluationInterval);

    return () => {
      clearTimeout(initialTimeout);
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
      // Clean up all scheduled timers
      scheduledTimers.current.forEach(timer => clearTimeout(timer));
      scheduledTimers.current.clear();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled, forecasts, evaluationInterval]);

  /**
   * Trigger evaluation when predictive alerts change
   */
  useEffect(() => {
    if (enabled && forecasts && predictiveAlerts && predictiveAlerts.length > 0) {
      evaluateRecommendations();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [predictiveAlerts]);

  /**
   * Acknowledge a recommendation
   */
  const acknowledgeRecommendationAction = useCallback(async (
    id: string,
    acknowledgedBy: string = 'Operator'
  ) => {
    pendingModifications.current.add(id);

    try {
      const recommendation = activeRecommendations.find(r => r.id === id);
      if (!recommendation) {
        throw new Error('Recommendation not found');
      }

      const updated = await acknowledgeRecService(recommendation, acknowledgedBy);

      setActiveRecommendations(prev =>
        prev.map(rec => (rec.id === id ? updated : rec))
      );

      console.log('[useGateRecommendations] Acknowledged:', id);
    } catch (error) {
      console.error('[useGateRecommendations] Acknowledge error:', error);
      throw error;
    } finally {
      pendingModifications.current.delete(id);
    }
  }, [activeRecommendations]);

  /**
   * Apply a recommendation
   */
  const applyRecommendationAction = useCallback(async (
    id: string,
    appliedBy: string = 'Operator'
  ) => {
    pendingModifications.current.add(id);

    try {
      const recommendation = activeRecommendations.find(r => r.id === id);
      if (!recommendation) {
        throw new Error('Recommendation not found');
      }

      // If scheduled, set it to scheduled status and create timer
      if (recommendation.timing === 'AFTER_DELAY' && recommendation.delayMinutes) {
        // Mark as scheduled
        const scheduled: GateRecommendation = {
          ...recommendation,
          status: 'scheduled',
          scheduledAt: new Date(),
        };

        setActiveRecommendations(prev =>
          prev.map(rec => (rec.id === id ? scheduled : rec))
        );

        // Create timer for automatic execution
        const timer = setTimeout(async () => {
          try {
            // Execute the recommendation
            const executed = await applyRecService(scheduled, appliedBy);

            // Move to historical
            setActiveRecommendations(prev => prev.filter(rec => rec.id !== id));
            setHistoricalRecommendations(prev => [executed, ...prev]);

            // Trigger callback
            if (onRecommendationApplied) {
              onRecommendationApplied(executed);
            }

            // Clean up timer
            scheduledTimers.current.delete(id);

            console.log('[useGateRecommendations] Scheduled action executed:', id);
          } catch (error) {
            console.error('[useGateRecommendations] Scheduled execution error:', error);
          }
        }, recommendation.delayMinutes * 60 * 1000);

        // Store timer
        scheduledTimers.current.set(id, timer);

        console.log('[useGateRecommendations] Scheduled for execution:', id, 'in', recommendation.delayMinutes, 'min');
      } else {
        // Immediate execution
        const updated = await applyRecService(recommendation, appliedBy);

        // Move to historical
        setActiveRecommendations(prev => prev.filter(rec => rec.id !== id));
        setHistoricalRecommendations(prev => [updated, ...prev]);

        // Trigger callback
        if (onRecommendationApplied) {
          onRecommendationApplied(updated);
        }

        console.log('[useGateRecommendations] Applied immediately:', id);
      }
    } catch (error) {
      console.error('[useGateRecommendations] Apply error:', error);
      throw error;
    } finally {
      pendingModifications.current.delete(id);
    }
  }, [activeRecommendations, onRecommendationApplied]);

  /**
   * Cancel a scheduled recommendation
   */
  const cancelScheduledRecommendation = useCallback((id: string) => {
    const timer = scheduledTimers.current.get(id);
    if (timer) {
      clearTimeout(timer);
      scheduledTimers.current.delete(id);

      // Reset to active status
      setActiveRecommendations(prev =>
        prev.map(rec =>
          rec.id === id ? { ...rec, status: 'active', scheduledAt: undefined } : rec
        )
      );

      console.log('[useGateRecommendations] Cancelled scheduled action:', id);
    }
  }, []);

  /**
   * Modify delay of a scheduled recommendation
   */
  const modifyScheduledDelay = useCallback(
    (id: string, newDelayMinutes: number, appliedBy: string = 'Operator') => {
      // Cancel existing timer
      const timer = scheduledTimers.current.get(id);
      if (timer) {
        clearTimeout(timer);
        scheduledTimers.current.delete(id);
      }

      // Update recommendation with new delay
      setActiveRecommendations(prev =>
        prev.map(rec => {
          if (rec.id === id) {
            const now = new Date();
            return {
              ...rec,
              delayMinutes: newDelayMinutes,
              scheduledAt: now,
              scheduledExecutionTime: new Date(now.getTime() + newDelayMinutes * 60 * 1000),
            };
          }
          return rec;
        })
      );

      // Create new timer
      const newTimer = setTimeout(async () => {
        try {
          const recommendation = activeRecommendations.find(r => r.id === id);
          if (!recommendation) return;

          const executed = await applyRecService(recommendation, appliedBy);

          setActiveRecommendations(prev => prev.filter(rec => rec.id !== id));
          setHistoricalRecommendations(prev => [executed, ...prev]);

          if (onRecommendationApplied) {
            onRecommendationApplied(executed);
          }

          scheduledTimers.current.delete(id);

          console.log('[useGateRecommendations] Rescheduled action executed:', id);
        } catch (error) {
          console.error('[useGateRecommendations] Rescheduled execution error:', error);
        }
      }, newDelayMinutes * 60 * 1000);

      scheduledTimers.current.set(id, newTimer);

      console.log('[useGateRecommendations] Rescheduled:', id, 'to', newDelayMinutes, 'min');
    },
    [activeRecommendations, onRecommendationApplied]
  );

  /**
   * Dismiss a recommendation
   */
  const dismissRecommendationAction = useCallback(async (
    id: string,
    dismissedBy: string = 'Operator'
  ) => {
    pendingModifications.current.add(id);

    try {
      const recommendation = activeRecommendations.find(r => r.id === id);
      if (!recommendation) {
        throw new Error('Recommendation not found');
      }

      const updated = await dismissRecService(recommendation, dismissedBy);

      // Move to historical
      setActiveRecommendations(prev => prev.filter(rec => rec.id !== id));
      setHistoricalRecommendations(prev => [updated, ...prev]);

      console.log('[useGateRecommendations] Dismissed:', id);
    } catch (error) {
      console.error('[useGateRecommendations] Dismiss error:', error);
      throw error;
    } finally {
      pendingModifications.current.delete(id);
    }
  }, [activeRecommendations]);

  /**
   * Get recommendation by ID
   */
  const getRecommendationById = useCallback((id: string): GateRecommendation | undefined => {
    return activeRecommendations.find(rec => rec.id === id) ||
           historicalRecommendations.find(rec => rec.id === id);
  }, [activeRecommendations, historicalRecommendations]);

  /**
   * Get recommendations by gate
   */
  const getRecommendationsByGate = useCallback((gateId: string): GateRecommendation[] => {
    return activeRecommendations.filter(rec => rec.gateId === gateId);
  }, [activeRecommendations]);

  /**
   * Clear history
   */
  const clearHistory = useCallback(() => {
    setHistoricalRecommendations([]);
  }, []);

  /**
   * Calculate statistics
   */
  const recommendationStatistics = {
    total: activeRecommendations.length + historicalRecommendations.length,
    active: activeRecommendations.filter(r => r.status === 'active').length,
    scheduled: activeRecommendations.filter(r => r.status === 'scheduled').length,
    acknowledged: activeRecommendations.filter(r => r.status === 'acknowledged').length,
    applied: historicalRecommendations.filter(r => r.status === 'applied').length,
    dismissed: historicalRecommendations.filter(r => r.status === 'dismissed').length,
  };

  return {
    activeRecommendations,
    historicalRecommendations,
    recommendationStatistics,
    isEvaluating,
    lastEvaluated,
    acknowledgeRecommendation: acknowledgeRecommendationAction,
    applyRecommendation: applyRecommendationAction,
    dismissRecommendation: dismissRecommendationAction,
    cancelScheduledRecommendation,
    modifyScheduledDelay,
    getRecommendationById,
    getRecommendationsByGate,
    clearHistory,
  };
}
