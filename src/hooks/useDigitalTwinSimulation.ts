/**
 * Custom hook for managing Digital Twin Evacuation Simulation
 */

import { useState, useCallback } from 'react';
import {
  simulateEvacuationScenario,
  SimulationResult,
  VenueGraph,
  SafetySignals,
  ScenarioConfig,
} from '../services/digitalTwinSimulationService';

interface UseDigitalTwinSimulationReturn {
  simulationResult: SimulationResult | null;
  isSimulating: boolean;
  lastRunAt: Date | null;
  runSimulation: (
    venueGraph: VenueGraph,
    safetySignals: SafetySignals,
    scenarioConfig: ScenarioConfig
  ) => Promise<void>;
  clearSimulation: () => void;
}

export function useDigitalTwinSimulation(): UseDigitalTwinSimulationReturn {
  const [simulationResult, setSimulationResult] = useState<SimulationResult | null>(null);
  const [isSimulating, setIsSimulating] = useState(false);
  const [lastRunAt, setLastRunAt] = useState<Date | null>(null);

  const runSimulation = useCallback(
    async (
      venueGraph: VenueGraph,
      safetySignals: SafetySignals,
      scenarioConfig: ScenarioConfig
    ) => {
      setIsSimulating(true);

      // Simulate backend compute delay (500-900ms)
      const computeDelay = 500 + Math.random() * 400;

      await new Promise(resolve => setTimeout(resolve, computeDelay));

      try {
        console.log('[DigitalTwin] Running evacuation simulation...', scenarioConfig);

        const result = simulateEvacuationScenario(venueGraph, safetySignals, scenarioConfig);

        setSimulationResult(result);
        setLastRunAt(new Date());

        console.log('[DigitalTwin] Simulation complete:', {
          routesFound: result.evacuationRoutes.length,
          recommendedExit: result.recommendedExit,
          confidenceScore: result.confidenceScore,
          totalEvacuationTime: result.totalEvacuationTime,
        });
      } catch (error) {
        console.error('[DigitalTwin] Simulation failed:', error);
        setSimulationResult(null);
      } finally {
        setIsSimulating(false);
      }
    },
    []
  );

  const clearSimulation = useCallback(() => {
    setSimulationResult(null);
    setLastRunAt(null);
  }, []);

  return {
    simulationResult,
    isSimulating,
    lastRunAt,
    runSimulation,
    clearSimulation,
  };
}
