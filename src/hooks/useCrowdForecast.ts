/**
 * useCrowdForecast Hook
 * 
 * React hook that manages real-time crowd forecasting with periodic updates.
 * Simulates continuous ML inference pipeline with realistic async behavior.
 * 
 * Features:
 * - Automatic forecast updates every 10 seconds
 * - Simulated inference latency (300-600ms)
 * - Historical data accumulation
 * - Graceful error handling
 * 
 * @module useCrowdForecast
 */

import { useState, useEffect, useCallback, useRef } from 'react';
import {
  Zone,
  ZoneHistoricalData,
  ForecastContext,
  ForecastOutput,
  HistoricalDataPoint,
} from '../types/forecast';
import {
  generateCrowdForecast,
  simulateInferenceDelay,
  getForecastConfig,
} from '../services/crowdForecastingService';

interface UseCrowdForecastOptions {
  zones: Zone[];
  context: ForecastContext;
  enabled?: boolean;
  updateInterval?: number; // milliseconds
}

interface UseCrowdForecastReturn {
  forecasts: ForecastOutput | null;
  lastUpdated: Date | null;
  isForecasting: boolean;
  error: Error | null;
  triggerForecast: () => Promise<void>;
}

/**
 * Hook for real-time crowd density forecasting
 * 
 * @example
 * ```tsx
 * const { forecasts, lastUpdated, isForecasting } = useCrowdForecast({
 *   zones: currentZones,
 *   context: {
 *     timeToEventPeak: 45,
 *     gateStates: { open: 5, closed: 1, congested: 2 },
 *     weatherFactor: 0.8,
 *   },
 * });
 * ```
 */
export function useCrowdForecast({
  zones,
  context,
  enabled = true,
  updateInterval,
}: UseCrowdForecastOptions): UseCrowdForecastReturn {
  const [forecasts, setForecasts] = useState<ForecastOutput | null>(null);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  const [isForecasting, setIsForecasting] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  // Store historical data for each zone
  const historicalDataRef = useRef<Map<string, HistoricalDataPoint[]>>(new Map());

  // Interval reference for cleanup
  const intervalRef = useRef<NodeJS.Timeout | null>(null);

  // Use config value if custom interval not provided
  const effectiveInterval = updateInterval || getForecastConfig().updateInterval;

  /**
   * Accumulate historical data point for a zone
   */
  const addHistoricalPoint = useCallback((zone: Zone) => {
    const currentData = historicalDataRef.current.get(zone.id) || [];
    
    const newPoint: HistoricalDataPoint = {
      timestamp: new Date(),
      density: zone.currentDensity,
      occupancy: zone.occupancy || Math.round(zone.currentDensity * (zone.area || 100)),
    };

    // Keep last 30 data points (configurable window)
    const maxHistorySize = 30;
    const updatedData = [...currentData, newPoint].slice(-maxHistorySize);
    
    historicalDataRef.current.set(zone.id, updatedData);
  }, []);

  /**
   * Get historical data for all zones
   */
  const getHistoricalData = useCallback((): ZoneHistoricalData[] => {
    return Array.from(historicalDataRef.current.entries()).map(([zoneId, dataPoints]) => ({
      zoneId,
      dataPoints,
    }));
  }, []);

  /**
   * Execute forecast generation with simulated async inference
   */
  const triggerForecast = useCallback(async () => {
    if (!enabled || zones.length === 0) return;

    try {
      setIsForecasting(true);
      setError(null);

      // Accumulate current data points into history
      zones.forEach(zone => addHistoricalPoint(zone));

      // Get historical data
      const historicalData = getHistoricalData();

      // Check if we have enough data (minimum 3 points)
      const sufficientData = historicalData.every(h => h.dataPoints.length >= 3);

      if (!sufficientData && historicalData.length > 0) {
        console.log('[useCrowdForecast] Accumulating initial data...', {
          zones: historicalData.length,
          minPoints: Math.min(...historicalData.map(h => h.dataPoints.length)),
        });
      }

      // Simulate async ML inference delay
      await simulateInferenceDelay();

      // Generate forecasts
      const forecastOutput = generateCrowdForecast(zones, historicalData, context);

      setForecasts(forecastOutput);
      setLastUpdated(new Date());

      // Commented out to reduce console spam
      // console.log('[useCrowdForecast] Forecast generated:', {
      //   zones: forecastOutput.forecasts.length,
      //   highRisk: forecastOutput.globalMetrics.totalHighRiskZones,
      //   critical: forecastOutput.globalMetrics.totalCriticalRiskZones,
      //   warnings: forecastOutput.warnings.length,
      //   avgConfidence: forecastOutput.globalMetrics.averageConfidence.toFixed(1),
      // });
    } catch (err) {
      const error = err instanceof Error ? err : new Error('Forecast generation failed');
      setError(error);
      console.error('[useCrowdForecast] Error:', error);
    } finally {
      setIsForecasting(false);
    }
  }, [enabled, zones, context, addHistoricalPoint, getHistoricalData]);

  /**
   * Set up periodic forecast updates
   */
  useEffect(() => {
    if (!enabled) {
      // Clear forecasts when disabled
      setForecasts(null);
      setLastUpdated(null);
      historicalDataRef.current.clear();
      return;
    }

    // Initial forecast (slight delay to allow component mounting)
    const initialTimeout = setTimeout(() => {
      triggerForecast();
    }, 500);

    // Set up periodic updates
    intervalRef.current = setInterval(() => {
      triggerForecast();
    }, effectiveInterval);

    // Cleanup
    return () => {
      clearTimeout(initialTimeout);
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
    };
  }, [enabled, effectiveInterval, triggerForecast]);

  /**
   * Reset historical data when zones change significantly
   */
  useEffect(() => {
    const currentZoneIds = new Set(zones.map(z => z.id));
    const historicalZoneIds = new Set(historicalDataRef.current.keys());

    // Remove historical data for zones that no longer exist
    historicalZoneIds.forEach(id => {
      if (!currentZoneIds.has(id)) {
        historicalDataRef.current.delete(id);
      }
    });
  }, [zones]);

  return {
    forecasts,
    lastUpdated,
    isForecasting,
    error,
    triggerForecast,
  };
}

/**
 * Helper hook to extract high-priority warnings
 */
export function useHighPriorityWarnings(forecasts: ForecastOutput | null) {
  return useState(() => {
    if (!forecasts) return [];
    
    return forecasts.warnings
      .filter(w => w.severity === 'critical' || (w.severity === 'warning' && w.timeToImpact <= 10))
      .slice(0, 5); // Top 5 most urgent
  })[0];
}

/**
 * Helper hook to get zones with critical predictions
 */
export function useCriticalZones(forecasts: ForecastOutput | null) {
  return useState(() => {
    if (!forecasts) return [];
    
    return forecasts.forecasts
      .filter(f => f.predictions.some(p => p.riskLevel === 'CRITICAL' || p.riskLevel === 'HIGH'))
      .map(f => ({
        zoneId: f.zoneId,
        zoneName: f.zoneName,
        currentRiskLevel: f.currentRiskLevel,
        maxPredictedRisk: f.predictions.reduce((max, p) => 
          p.riskLevel === 'CRITICAL' ? 'CRITICAL' : 
          p.riskLevel === 'HIGH' && max !== 'CRITICAL' ? 'HIGH' : max, 
          f.currentRiskLevel
        ),
        nearestCriticalTime: f.predictions.find(p => 
          p.riskLevel === 'CRITICAL' || p.riskLevel === 'HIGH'
        )?.timeHorizon || 0,
      }));
  })[0];
}
