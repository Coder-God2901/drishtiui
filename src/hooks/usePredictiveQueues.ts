/**
 * usePredictiveQueues Hook
 * 
 * Subscribes to crowd forecast updates and computes queue predictions
 * in real-time. Recomputes every 15 seconds to stay current.
 */

import { useState, useEffect, useRef, useCallback } from 'react';
import {
  predictQueues,
  QueueConfig,
  QueuePrediction,
  ZoneContext
} from '../services/queuePredictionService';

interface UsePredictiveQueuesOptions {
  queueConfigs: QueueConfig[];
  zoneContext: ZoneContext;
  enabled?: boolean;
  updateInterval?: number; // milliseconds, default 15000
}

interface UsePredictiveQueuesResult {
  queuePredictions: QueuePrediction[];
  lastUpdated: Date | null;
  isPredicting: boolean;
  highRiskQueues: QueuePrediction[];
  refreshPredictions: () => void;
}

/**
 * Mock crowd forecast provider
 * In production, this would come from useCrowdForecast or similar
 */
function useMockForecasts() {
  const [forecasts, setForecasts] = useState<any[]>([]);
  
  useEffect(() => {
    // Generate initial mock forecasts
    const zones = ['Z1', 'Z2', 'Z3', 'Z4', 'Z5'];
    const initialForecasts = zones.map(zoneId => ({
      zoneId,
      predictedDensity: 1.5 + Math.random() * 2.5, // 1.5-4.0 people/sqm
      currentDensity: 1.0 + Math.random() * 2.0,
      timestamp: new Date(),
      trend: ['increasing', 'stable', 'decreasing'][Math.floor(Math.random() * 3)] as 'increasing' | 'stable' | 'decreasing'
    }));
    
    setForecasts(initialForecasts);
    
    // Update forecasts periodically with small variations
    const interval = setInterval(() => {
      setForecasts(prev => prev.map(f => ({
        ...f,
        predictedDensity: Math.max(0.5, f.predictedDensity + (Math.random() - 0.5) * 0.3),
        currentDensity: Math.max(0.5, f.currentDensity + (Math.random() - 0.5) * 0.2),
        timestamp: new Date(),
        trend: Math.random() > 0.7 
          ? (['increasing', 'stable', 'decreasing'][Math.floor(Math.random() * 3)] as any)
          : f.trend
      })));
    }, 10000); // Update every 10 seconds
    
    return () => clearInterval(interval);
  }, []);
  
  return forecasts;
}

/**
 * Main hook for predictive queue management
 */
export function usePredictiveQueues({
  queueConfigs,
  zoneContext,
  enabled = true,
  updateInterval = 15000
}: UsePredictiveQueuesOptions): UsePredictiveQueuesResult {
  const [queuePredictions, setQueuePredictions] = useState<QueuePrediction[]>([]);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  const [isPredicting, setIsPredicting] = useState(false);
  
  // Use mock forecasts (in production, use actual forecast hook)
  const forecasts = useMockForecasts();
  
  const isEnabledRef = useRef(enabled);
  const lastComputeRef = useRef<Date | null>(null);
  
  useEffect(() => {
    isEnabledRef.current = enabled;
  }, [enabled]);
  
  /**
   * Compute predictions with simulated async delay
   */
  const computePredictions = useCallback(async () => {
    if (!isEnabledRef.current || queueConfigs.length === 0) return;
    
    setIsPredicting(true);
    
    // Simulate backend processing delay (200-500ms)
    const delay = 200 + Math.random() * 300;
    await new Promise(resolve => setTimeout(resolve, delay));
    
    try {
      const predictions = predictQueues(forecasts, queueConfigs, zoneContext);
      
      setQueuePredictions(predictions);
      setLastUpdated(new Date());
      lastComputeRef.current = new Date();
    } catch (error) {
      console.error('[usePredictiveQueues] Prediction error:', error);
    } finally {
      setIsPredicting(false);
    }
  }, [forecasts, queueConfigs, zoneContext]);
  
  /**
   * Initial computation and periodic updates
   */
  useEffect(() => {
    if (!enabled) return;
    
    // Compute immediately on mount or when inputs change
    computePredictions();
    
    // Set up periodic updates
    const interval = setInterval(() => {
      if (isEnabledRef.current) {
        computePredictions();
      }
    }, updateInterval);
    
    return () => clearInterval(interval);
  }, [enabled, computePredictions, updateInterval]);
  
  /**
   * Filter high-risk queues
   */
  const highRiskQueues = queuePredictions.filter(
    q => q.spilloverRisk === 'HIGH' || q.spilloverRisk === 'MEDIUM'
  );
  
  /**
   * Manual refresh function
   */
  const refreshPredictions = useCallback(() => {
    computePredictions();
  }, [computePredictions]);
  
  return {
    queuePredictions,
    lastUpdated,
    isPredicting,
    highRiskQueues,
    refreshPredictions
  };
}

/**
 * Helper hook to get predictions for a specific zone
 */
export function useZoneQueuePredictions(
  zoneId: string,
  predictions: QueuePrediction[]
): QueuePrediction[] {
  return predictions.filter(p => p.zoneId === zoneId);
}

/**
 * Helper hook to get prediction for a specific queue
 */
export function useQueuePrediction(
  queueId: string,
  predictions: QueuePrediction[]
): QueuePrediction | undefined {
  return predictions.find(p => p.queueId === queueId);
}

/**
 * Helper hook to check if any queue has high spillover risk
 */
export function useHasHighRiskQueues(predictions: QueuePrediction[]): boolean {
  return predictions.some(p => p.spilloverRisk === 'HIGH');
}

/**
 * Format wait time for display
 */
export function formatWaitTime(minutes: number): string {
  if (minutes < 1) return '< 1 min';
  if (minutes < 60) return `${Math.round(minutes)} min`;
  const hours = Math.floor(minutes / 60);
  const mins = Math.round(minutes % 60);
  return `${hours}h ${mins}min`;
}

/**
 * Get alert message for high-risk queue
 */
export function getQueueAlertMessage(prediction: QueuePrediction, queueName: string): string {
  if (prediction.spilloverRisk !== 'HIGH') return '';
  
  const timeToOverflow = prediction.trend === 'rising' 
    ? Math.max(1, Math.round((prediction.predictedWaitTime * 0.4)))
    : 5;
  
  return `${queueName} queue may cause corridor congestion in ${timeToOverflow} min`;
}

/**
 * Get alternative suggestion message for attendees
 */
export function getAlternativeSuggestion(
  currentQueue: QueuePrediction,
  currentQueueName: string,
  alternativeQueueName: string
): string {
  if (currentQueue.alternativeQueues.length === 0) return '';
  
  const bestAlt = currentQueue.alternativeQueues[0];
  const timeSaved = currentQueue.predictedWaitTime - bestAlt.predictedWaitTime;
  
  if (timeSaved < 2) return ''; // Not worth suggesting if < 2 min difference
  
  return `${currentQueueName}: ${Math.round(currentQueue.predictedWaitTime)} min → ${alternativeQueueName}: ${Math.round(bestAlt.predictedWaitTime)} min`;
}
