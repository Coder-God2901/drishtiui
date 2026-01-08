/**
 * Gate Control Page - Live Operations
 *
 * Allows organizers to:
 * - View all venue gates with real-time status
 * - Open/Close gates with visual feedback
 * - See zone accessibility impact
 * - Monitor crowd levels at each gate
 * - Visualize changes on interactive map
 */

import { useState, useEffect, useMemo } from "react";
import {
  ArrowLeft,
  DoorOpen,
  DoorClosed,
  AlertTriangle,
  Users,
  Clock,
  MapPin,
  CheckCircle2,
  XCircle,
  AlertCircle,
  Edit,
  Trash2,
  TrendingUp,
  TrendingDown,
  Minus,
  Shield,
  Navigation,
  Filter,
  Search,
  Layers,
  Info,
  Lightbulb,
  ThumbsUp,
  ThumbsDown,
  Eye,
  Sparkles,
  Timer,
  X,
} from "lucide-react";
import { useGateRecommendations } from "../hooks/useGateRecommendations";
import { useCrowdForecast } from "../hooks/useCrowdForecast";
import { usePredictiveAlerts } from "../hooks/usePredictiveAlerts";
import { CountdownTimer } from "./CountdownTimer";
import type { GateState, ZoneConnection } from "../types/gateRecommendation";

interface GateControlPageProps {
  onBack: () => void;
}

type GateStatus = "open" | "closed" | "congested";

interface Gate {
  id: string;
  name: string;
  status: GateStatus;
  connectedZones: string[];
  throughput: number; // people per hour
  currentCrowd: number; // current people count
  maxCapacity: number;
  position: { x: number; y: number }; // for map display
  lastUpdated: Date;
}

interface Zone {
  id: string;
  name: string;
  gates: string[]; // gate IDs
  isAccessible: boolean;
  color: string;
  position: { x: number; y: number; width: number; height: number };
}

interface ToastMessage {
  id: string;
  message: string;
  type: "success" | "warning" | "error" | "info";
}

export function GateControlPage({ onBack }: GateControlPageProps) {
  // Gate data (mock)
  const [gates, setGates] = useState<Gate[]>([
    {
      id: "G1",
      name: "Gate A - Main Entrance",
      status: "open",
      connectedZones: ["Zone A", "Zone B"],
      throughput: 1200,
      currentCrowd: 450,
      maxCapacity: 800,
      position: { x: 20, y: 50 },
      lastUpdated: new Date(),
    },
    {
      id: "G2",
      name: "Gate B - North Entrance",
      status: "open",
      connectedZones: ["Zone B", "Zone C"],
      throughput: 800,
      currentCrowd: 320,
      maxCapacity: 600,
      position: { x: 50, y: 20 },
      lastUpdated: new Date(),
    },
    {
      id: "G3",
      name: "Gate C - VIP Entrance",
      status: "congested",
      connectedZones: ["Zone A", "Zone D"],
      throughput: 600,
      currentCrowd: 580,
      maxCapacity: 600,
      position: { x: 80, y: 40 },
      lastUpdated: new Date(),
    },
    {
      id: "G4",
      name: "Gate D - East Side",
      status: "open",
      connectedZones: ["Zone D", "Zone E"],
      throughput: 900,
      currentCrowd: 280,
      maxCapacity: 700,
      position: { x: 90, y: 70 },
      lastUpdated: new Date(),
    },
    {
      id: "G5",
      name: "Gate E - South Exit",
      status: "closed",
      connectedZones: ["Zone E"],
      throughput: 500,
      currentCrowd: 0,
      maxCapacity: 500,
      position: { x: 60, y: 90 },
      lastUpdated: new Date(),
    },
  ]);

  // Zone data (mock)
  const [zones, setZones] = useState<Zone[]>([
    {
      id: "Z1",
      name: "Zone A",
      gates: ["G1", "G3"],
      isAccessible: true,
      color: "#10b981",
      position: { x: 15, y: 30, width: 30, height: 35 },
    },
    {
      id: "Z2",
      name: "Zone B",
      gates: ["G1", "G2"],
      isAccessible: true,
      color: "#3b82f6",
      position: { x: 35, y: 15, width: 25, height: 30 },
    },
    {
      id: "Z3",
      name: "Zone C",
      gates: ["G2"],
      isAccessible: true,
      color: "#8b5cf6",
      position: { x: 55, y: 10, width: 20, height: 25 },
    },
    {
      id: "Z4",
      name: "Zone D",
      gates: ["G3", "G4"],
      isAccessible: true,
      color: "#f59e0b",
      position: { x: 75, y: 45, width: 20, height: 30 },
    },
    {
      id: "Z5",
      name: "Zone E",
      gates: ["G4", "G5"],
      isAccessible: true,
      color: "#ec4899",
      position: { x: 55, y: 70, width: 25, height: 25 },
    },
  ]);

  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  // Real-time simulation - Update gate data periodically to simulate backend updates
  useEffect(() => {
    const interval = setInterval(() => {
      setGates((prevGates) =>
        prevGates.map((gate) => {
          // Simulate realistic crowd flow changes
          const flowChange = Math.floor(Math.random() * 100) - 50; // -50 to +50
          const newCrowd = Math.max(
            0,
            Math.min(gate.maxCapacity, gate.currentCrowd + flowChange)
          );

          // Occasionally update throughput
          const throughputChange = Math.random() > 0.7 ? Math.floor(Math.random() * 200) - 100 : 0;
          const newThroughput = Math.max(800, Math.min(1500, gate.throughput + throughputChange));

          return {
            ...gate,
            currentCrowd: newCrowd,
            throughput: newThroughput,
            lastUpdated: new Date(),
          };
        })
      );
    }, 3000); // Update every 3 seconds

    return () => clearInterval(interval);
  }, []);
  const [selectedGate, setSelectedGate] = useState<Gate | null>(null);
  const [hoveredGate, setHoveredGate] = useState<string | null>(null);
  const [filterStatus, setFilterStatus] = useState<"all" | GateStatus>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [gateToDelete, setGateToDelete] = useState<Gate | null>(null);
  const [impactedZones, setImpactedZones] = useState<string[]>([]);

  // Initialize AI recommendation hooks
  // Convert zones to Zone[] format for useCrowdForecast
  const crowdZones = zones.map(z => ({
    id: z.id,
    name: z.name,
    currentDensity: 3.5,
    capacity: 5000,
    area: 1000,
    occupancy: 3500
  }));

  const { forecasts } = useCrowdForecast({ 
    enabled: true,
    zones: crowdZones,
    context: {
      timeToEventPeak: 45,
      gateStates: { 
        open: gates.filter(g => g.status === "open").length, 
        closed: gates.filter(g => g.status === "closed").length, 
        congested: gates.filter(g => g.status === "congested").length 
      },
      weatherFactor: 0.9
    }
  });
  const { activeAlerts } = usePredictiveAlerts({
    enabled: true,
    forecasts,
  });

  // Demo: Add simulated high-risk alerts for testing
  const [simulatedAlerts, setSimulatedAlerts] = useState<any[]>([]);
  
  const triggerSimulatedRisk = () => {
    const mockAlerts = [
      {
        id: 'sim-alert-1',
        type: 'density',
        severity: 'CRITICAL',
        title: 'Critical Density in Zone B',
        description: 'Zone B approaching stampede risk threshold',
        timestamp: new Date(),
        zoneId: 'Z2',
        zoneName: 'Zone B',
        predictedDensity: 4.8,
        threshold: 4.0,
        confidenceScore: 89,
        confidence: 0.89,
        timeToThreshold: 3,
        recommendedActions: ['restrict_gate', 'open_alternate'],
        riskLevel: 'CRITICAL' as const,
      },
      {
        id: 'sim-alert-2',
        type: 'density',
        severity: 'HIGH',
        title: 'High Density Building in Zone D',
        description: 'Zone D showing increasing crowd pressure',
        timestamp: new Date(),
        zoneId: 'Z4',
        zoneName: 'Zone D',
        predictedDensity: 3.6,
        threshold: 3.0,
        confidenceScore: 72,
        confidence: 0.72,
        timeToThreshold: 8,
        recommendedActions: ['reduce_entry_rate', 'activate_overflow'],
        riskLevel: 'HIGH' as const,
      },
    ];
    
    setSimulatedAlerts(mockAlerts);
    showToast('Simulated high-risk conditions activated', 'info');
    console.log('[GateControlPage] Simulation triggered with alerts:', mockAlerts);
  };

  const clearSimulation = () => {
    setSimulatedAlerts([]);
    showToast('Simulation cleared', 'info');
  };

  // Combine real and simulated alerts (with safety check, memoized to prevent infinite loops)
  const allAlerts = useMemo(() => {
    return [...(activeAlerts || []), ...simulatedAlerts];
  }, [activeAlerts, simulatedAlerts]);

  // Convert gate data to GateState format for recommendations
  const gateStates: GateState[] = gates.map((gate) => {
    const utilization = gate.maxCapacity > 0 
      ? Math.round((gate.currentCrowd / gate.maxCapacity) * 100) 
      : 0;
    
    // Find primary zone for this gate
    const primaryZone = zones.find(z => z.gates.includes(gate.id));
    
    return {
      gateId: gate.id,
      gateName: gate.name,
      zoneId: primaryZone?.id || 'unknown',
      zoneName: primaryZone?.name || 'Unknown Zone',
      status: gate.status === "open" ? "open" : gate.status === "closed" ? "closed" : "restricted",
      currentFlow: gate.currentCrowd,
      capacity: gate.maxCapacity,
      utilization,
    };
  });

  // Define zone connections for recommendation algorithm
  const zoneConnections: ZoneConnection[] = [
    { fromZoneId: "Z1", toZoneId: "Z2", gateId: "G1", bidirectional: true },
    { fromZoneId: "Z2", toZoneId: "Z3", gateId: "G2", bidirectional: true },
    { fromZoneId: "Z1", toZoneId: "Z4", gateId: "G3", bidirectional: false },
    { fromZoneId: "Z4", toZoneId: "Z5", gateId: "G4", bidirectional: true },
    { fromZoneId: "Z5", toZoneId: "Z1", gateId: "G5", bidirectional: false },
  ];

  const {
    activeRecommendations,
    historicalRecommendations,
    recommendationStatistics,
    isEvaluating,
    lastEvaluated,
    acknowledgeRecommendation,
    applyRecommendation,
    dismissRecommendation,
    cancelScheduledRecommendation,
    modifyScheduledDelay,
  } = useGateRecommendations({
    enabled: true,
    gateStates,
    zoneConnections,
    forecasts,
    predictiveAlerts: allAlerts, // Use combined alerts
  });

  // Calculate acceptance rate for display
  const acceptanceRate = recommendationStatistics.total > 0
    ? (recommendationStatistics.applied / recommendationStatistics.total) * 100
    : 0;

  // Calculate zone accessibility whenever gates change
  useEffect(() => {
    const updatedZones = zones.map((zone) => {
      const openGates = zone.gates.filter((gateId) => {
        const gate = gates.find((g) => g.id === gateId);
        return gate && gate.status === "open";
      });

      return {
        ...zone,
        isAccessible: openGates.length > 0,
      };
    });

    setZones(updatedZones);
  }, [gates]);

  // Show toast notification
  const showToast = (
    message: string,
    type: ToastMessage["type"] = "success"
  ) => {
    const id = `toast-${Date.now()}`;
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3000);
  };

  // Toggle gate status
  const toggleGateStatus = (gateId: string) => {
    setGates((prev) =>
      prev.map((gate) => {
        if (gate.id === gateId) {
          const newStatus = gate.status === "open" ? "closed" : "open";
          const updatedGate = {
            ...gate,
            status: newStatus as GateStatus,
            currentCrowd: newStatus === "closed" ? 0 : gate.currentCrowd,
            lastUpdated: new Date(),
          };

          // Check impacted zones
          const affected = zones.filter((z) => z.gates.includes(gateId));
          setImpactedZones(affected.map((z) => z.name));

          // Show toast
          showToast(
            `${gate.name} ${
              newStatus === "open" ? "opened" : "closed"
            } successfully`,
            newStatus === "closed" ? "warning" : "success"
          );

          return updatedGate;
        }
        return gate;
      })
    );
  };

  // Delete gate (with confirmation)
  const confirmDeleteGate = (gate: Gate) => {
    setGateToDelete(gate);
    setShowDeleteModal(true);
  };

  const deleteGate = () => {
    if (gateToDelete) {
      setGates((prev) => prev.filter((g) => g.id !== gateToDelete.id));
      showToast(`${gateToDelete.name} deleted`, "error");
      setShowDeleteModal(false);
      setGateToDelete(null);
    }
  };

  // Filter gates
  const filteredGates = gates.filter((gate) => {
    const matchesFilter =
      filterStatus === "all" || gate.status === filterStatus;
    const matchesSearch =
      gate.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      gate.connectedZones.some((z) =>
        z.toLowerCase().includes(searchQuery.toLowerCase())
      );
    return matchesFilter && matchesSearch;
  });

  // Get gate status color
  const getGateStatusColor = (status: GateStatus) => {
    switch (status) {
      case "open":
        return "green";
      case "closed":
        return "red";
      case "congested":
        return "orange";
    }
  };

  // Get gate status icon
  const getGateStatusIcon = (status: GateStatus) => {
    switch (status) {
      case "open":
        return <DoorOpen className="w-5 h-5" />;
      case "closed":
        return <DoorClosed className="w-5 h-5" />;
      case "congested":
        return <AlertTriangle className="w-5 h-5" />;
    }
  };

  // Get crowd level indicator
  const getCrowdLevel = (
    current: number,
    max: number
  ): { level: string; color: string; icon: React.ReactNode } => {
    const percentage = (current / max) * 100;
    if (percentage >= 90)
      return {
        level: "Critical",
        color: "red",
        icon: <TrendingUp className="w-4 h-4" />,
      };
    if (percentage >= 70)
      return {
        level: "High",
        color: "orange",
        icon: <TrendingUp className="w-4 h-4" />,
      };
    if (percentage >= 40)
      return {
        level: "Moderate",
        color: "amber",
        icon: <Minus className="w-4 h-4" />,
      };
    return {
      level: "Low",
      color: "green",
      icon: <TrendingDown className="w-4 h-4" />,
    };
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50/30 to-indigo-50/20">
      {/* Header */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-50 shadow-sm">
        <div className="max-w-7xl mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <button
                onClick={onBack}
                className="p-2 hover:bg-slate-100 rounded-lg transition-all"
              >
                <ArrowLeft className="w-6 h-6 text-slate-700" />
              </button>
              <div>
                <h1 className="text-slate-900 flex items-center gap-2">
                  <DoorOpen className="w-6 h-6 text-blue-600" />
                  Gate Control Center
                </h1>
                <p className="text-slate-600 text-sm mt-0.5">
                  Manage venue access points and monitor crowd flow
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-2 px-3 py-2 bg-green-100 text-green-700 rounded-lg text-sm">
                <CheckCircle2 className="w-4 h-4" />
                {gates.filter((g) => g.status === "open").length} Gates Open
              </div>
              <div className="flex items-center gap-2 px-3 py-2 bg-red-100 text-red-700 rounded-lg text-sm">
                <XCircle className="w-4 h-4" />
                {gates.filter((g) => g.status === "closed").length} Gates Closed
              </div>
              
              {/* Demo Controls */}
              {simulatedAlerts.length === 0 ? (
                <button
                  onClick={triggerSimulatedRisk}
                  className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-orange-500 to-red-500 text-white rounded-lg hover:from-orange-600 hover:to-red-600 transition-all shadow-md text-sm font-medium"
                >
                  <AlertTriangle className="w-4 h-4" />
                  Simulate High Risk (Demo)
                </button>
              ) : (
                <button
                  onClick={clearSimulation}
                  className="flex items-center gap-2 px-4 py-2 bg-slate-600 text-white rounded-lg hover:bg-slate-700 transition-all shadow-md text-sm font-medium"
                >
                  <XCircle className="w-4 h-4" />
                  Clear Simulation
                </button>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* AI Gate Recommendations Section */}
      <section className="max-w-7xl mx-auto px-6 py-6">
          <div className="bg-gradient-to-r from-blue-50 to-indigo-50 rounded-xl border-2 border-blue-200 shadow-lg overflow-hidden">
            <div className="px-6 py-4 bg-white/80 backdrop-blur-sm border-b border-blue-200 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-blue-100 rounded-lg">
                  <Sparkles className="w-5 h-5 text-blue-600" />
                </div>
                <div>
                  <h3 className="text-lg font-semibold text-slate-900 flex items-center gap-2">
                    AI Gate Recommendations
                    {isEvaluating && (
                      <span className="text-xs text-blue-600 animate-pulse">
                        Analyzing...
                      </span>
                    )}
                  </h3>
                  <p className="text-sm text-slate-600">
                    Smart suggestions based on crowd forecasts and safety alerts
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-4">
                <div className="text-right">
                  <p className="text-xs text-slate-500">Acceptance Rate</p>
                  <p className="text-lg font-semibold text-green-600">
                    {acceptanceRate.toFixed(0)}%
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-xs text-slate-500">Active</p>
                  <p className="text-lg font-semibold text-blue-600">
                    {activeRecommendations.length}
                  </p>
                </div>
              </div>
            </div>

            <div className="p-6 space-y-4">
              {activeRecommendations.length === 0 ? (
                <div className="text-center py-12">
                  <Lightbulb className="w-12 h-12 text-slate-300 mx-auto mb-4" />
                  <h4 className="text-lg font-semibold text-slate-600 mb-2">
                    No Active Recommendations
                  </h4>
                  <p className="text-sm text-slate-500 mb-4">
                    {isEvaluating
                      ? 'AI is analyzing crowd data and gate status...'
                      : 'All gates are operating normally. AI will suggest actions if risks are detected.'}
                  </p>
                  <div className="text-xs text-slate-400">
                    Last evaluated: {lastEvaluated ? new Date(lastEvaluated).toLocaleTimeString() : 'Never'}
                  </div>
                </div>
              ) : (
                activeRecommendations.map((recommendation) => {
                const gate = gates.find((g) => g.id === recommendation.gateId);
                if (!gate) return null;

                const actionColors = {
                  OPEN: "bg-green-100 text-green-700 border-green-300",
                  CLOSE: "bg-red-100 text-red-700 border-red-300",
                  RESTRICT: "bg-orange-100 text-orange-700 border-orange-300",
                  MAINTAIN: "bg-slate-100 text-slate-700 border-slate-300",
                };

                const priorityColors = {
                  critical: "border-red-500 bg-red-50",
                  high: "border-orange-500 bg-orange-50",
                  medium: "border-yellow-500 bg-yellow-50",
                  low: "border-blue-500 bg-blue-50",
                };

                // Timing info
                const isScheduled = recommendation.status === 'scheduled';
                const isDelayed = recommendation.timing === 'AFTER_DELAY' && !isScheduled;

                return (
                  <div
                    key={recommendation.id}
                    className={`bg-white rounded-lg border-2 ${
                      priorityColors[recommendation.priority]
                    } p-5 shadow-md hover:shadow-lg transition-all`}
                  >
                    {/* AI Suggestion Badge - Compact Top Row */}
                    <div className="flex items-center justify-between mb-3 pb-3 border-b border-slate-200">
                      <div className="flex items-center gap-2">
                        <Sparkles className="w-4 h-4 text-purple-600" />
                        <span className="text-sm font-semibold text-slate-700">
                          AI Suggestion
                        </span>
                        {isScheduled && (
                          <span className="px-2 py-0.5 bg-amber-100 text-amber-700 rounded-full text-xs font-medium">
                            Scheduled
                          </span>
                        )}
                        {isDelayed && !isScheduled && (
                          <span className="px-2 py-0.5 bg-blue-100 text-blue-700 rounded-full text-xs font-medium">
                            Delayed Action
                          </span>
                        )}
                      </div>
                      
                      {isScheduled && recommendation.scheduledExecutionTime && (
                        <CountdownTimer 
                          targetTime={recommendation.scheduledExecutionTime}
                          compact={true}
                        />
                      )}
                    </div>

                    <div className="flex items-start justify-between gap-4">
                      <div className="flex-1">
                        <div className="flex items-center gap-3 mb-3">
                          <span
                            className={`px-3 py-1 rounded-full text-sm font-semibold border ${
                              actionColors[recommendation.action]
                            }`}
                          >
                            {recommendation.action}
                          </span>
                          <h4 className="font-semibold text-slate-900">
                            {gate.name}
                          </h4>
                          <span className="text-xs text-slate-500 px-2 py-1 bg-slate-100 rounded">
                            {recommendation.priority.toUpperCase()}
                          </span>
                        </div>

                        <div className="space-y-2 mb-4">
                          <div className="flex items-start gap-2">
                            <Lightbulb className="w-4 h-4 text-amber-600 mt-0.5 flex-shrink-0" />
                            <p className="text-sm text-slate-700">
                              <span className="font-medium">Reason:</span>{" "}
                              {recommendation.reason}
                            </p>
                          </div>

                          <div className="flex items-start gap-2">
                            <TrendingDown className="w-4 h-4 text-blue-600 mt-0.5 flex-shrink-0" />
                            <p className="text-sm text-slate-700">
                              <span className="font-medium">Expected Impact:</span> Density reduction {recommendation.expectedImpact.densityReduction.toFixed(0)}%, affects {recommendation.expectedImpact.affectedZones.length} zones
                            </p>
                          </div>

                          {/* Timing info */}
                          {recommendation.timing === 'AFTER_DELAY' && recommendation.delayMinutes && !isScheduled && (
                            <div className="flex items-start gap-2">
                              <Timer className="w-4 h-4 text-purple-600 mt-0.5 flex-shrink-0" />
                              <p className="text-sm text-purple-700">
                                <span className="font-medium">Timing:</span> Recommended to execute in {recommendation.delayMinutes} minutes
                              </p>
                            </div>
                          )}

                          <div className="flex items-center gap-4 mt-3">
                            <div className="flex items-center gap-2">
                              <div className="flex-1 bg-slate-200 rounded-full h-2 w-24">
                                <div
                                  className="bg-green-500 h-2 rounded-full transition-all"
                                  style={{
                                    width: `${recommendation.confidenceScore}%`,
                                  }}
                                />
                              </div>
                              <span className="text-xs font-medium text-slate-600">
                                {recommendation.confidenceScore}% confidence
                              </span>
                            </div>

                            <div className="text-xs text-slate-500">
                              Affects: {recommendation.targetZoneName}
                            </div>
                          </div>
                        </div>

                        {recommendation.status === "acknowledged" && (
                          <div className="flex items-center gap-2 text-xs text-blue-600 mb-3 bg-blue-50 px-3 py-2 rounded">
                            <CheckCircle2 className="w-4 h-4" />
                            Acknowledged - Awaiting action
                          </div>
                        )}
                      </div>

                      <div className="flex flex-col gap-2">
                        {recommendation.status === "active" && (
                          <>
                            <button
                              onClick={() => {
                                applyRecommendation(recommendation.id);
                                // Update gate status based on recommendation
                                setGates((prev) =>
                                  prev.map((g) =>
                                    g.id === recommendation.gateId
                                      ? {
                                          ...g,
                                          status:
                                            recommendation.action === "OPEN"
                                              ? "open"
                                              : recommendation.action === "CLOSE"
                                              ? "closed"
                                              : recommendation.action === "RESTRICT"
                                              ? "congested"
                                              : g.status,
                                        }
                                      : g
                                  )
                                );
                                showToast(
                                  recommendation.timing === 'NOW' 
                                    ? `Applied: ${recommendation.action} ${gate.name}`
                                    : `Scheduled: ${recommendation.action} ${gate.name} in ${recommendation.delayMinutes}min`,
                                  "success"
                                );
                              }}
                              className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors text-sm font-medium shadow-md"
                            >
                              <ThumbsUp className="w-4 h-4" />
                              {recommendation.timing === 'NOW' ? 'Apply Now' : 'Schedule'}
                            </button>
                            
                            {/* Modify Delay Dropdown */}
                            {recommendation.timing === 'AFTER_DELAY' && (
                              <select
                                onChange={(e) => {
                                  const newDelay = parseInt(e.target.value);
                                  modifyScheduledDelay(recommendation.id, newDelay);
                                  showToast(
                                    `Updated delay to ${newDelay} minutes`,
                                    "info"
                                  );
                                }}
                                value={recommendation.delayMinutes || 3}
                                className="px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white hover:bg-slate-50 transition-colors"
                              >
                                <option value={3}>3 minutes</option>
                                <option value={5}>5 minutes</option>
                                <option value={10}>10 minutes</option>
                              </select>
                            )}
                            
                            <button
                              onClick={() => {
                                acknowledgeRecommendation(recommendation.id);
                                showToast(
                                  `Acknowledged recommendation for ${gate.name}`,
                                  "info"
                                );
                              }}
                              className="flex items-center gap-2 px-4 py-2 bg-blue-100 text-blue-700 rounded-lg hover:bg-blue-200 transition-colors text-sm"
                            >
                              <Eye className="w-4 h-4" />
                              Review
                            </button>
                          </>
                        )}
                        
                        {isScheduled && (
                          <>
                            <div className="px-3 py-2 bg-amber-50 border border-amber-200 rounded-lg text-xs text-amber-700">
                              <p className="font-medium mb-1">Executing in:</p>
                              {recommendation.scheduledExecutionTime && (
                                <CountdownTimer 
                                  targetTime={recommendation.scheduledExecutionTime}
                                  className="text-amber-700"
                                />
                              )}
                            </div>
                            
                            <button
                              onClick={() => {
                                cancelScheduledRecommendation(recommendation.id);
                                showToast(
                                  `Cancelled scheduled action for ${gate.name}`,
                                  "info"
                                );
                              }}
                              className="flex items-center gap-2 px-4 py-2 bg-red-100 text-red-700 rounded-lg hover:bg-red-200 transition-colors text-sm font-medium"
                            >
                              <X className="w-4 h-4" />
                              Cancel
                            </button>
                            
                            {/* Modify scheduled delay */}
                            <select
                              onChange={(e) => {
                                const newDelay = parseInt(e.target.value);
                                modifyScheduledDelay(recommendation.id, newDelay);
                                showToast(
                                  `Rescheduled to ${newDelay} minutes`,
                                  "info"
                                );
                              }}
                              className="px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white hover:bg-slate-50 transition-colors"
                            >
                              <option value={3}>3 minutes</option>
                              <option value={5}>5 minutes</option>
                              <option value={10}>10 minutes</option>
                            </select>
                          </>
                        )}
                        
                        {recommendation.status === "acknowledged" && (
                          <button
                            onClick={() => {
                              applyRecommendation(recommendation.id);
                              setGates((prev) =>
                                prev.map((g) =>
                                  g.id === recommendation.gateId
                                    ? {
                                        ...g,
                                        status:
                                          recommendation.action === "OPEN"
                                            ? "open"
                                            : recommendation.action === "CLOSE"
                                            ? "closed"
                                            : recommendation.action === "RESTRICT"
                                            ? "congested"
                                            : g.status,
                                      }
                                    : g
                                )
                              );
                              showToast(
                                `Applied: ${recommendation.action} ${gate.name}`,
                                "success"
                              );
                            }}
                            className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors text-sm font-medium shadow-md"
                          >
                            <ThumbsUp className="w-4 h-4" />
                            Apply Now
                          </button>
                        )}
                        
                        {!isScheduled && (
                          <button
                            onClick={() => {
                              dismissRecommendation(recommendation.id);
                              showToast(
                                `Dismissed recommendation for ${gate.name}`,
                                "info"
                              );
                            }}
                            className="flex items-center gap-2 px-4 py-2 bg-slate-100 text-slate-700 rounded-lg hover:bg-slate-200 transition-colors text-sm"
                          >
                            <ThumbsDown className="w-4 h-4" />
                            Dismiss
                          </button>
                        )}
                        
                        <button
                          onClick={() => {
                            setSelectedGate(gate);
                            // Scroll to map
                            document.querySelector(".relative.bg-gradient-to-br.from-slate-100")?.scrollIntoView({ behavior: "smooth" });
                          }}
                          className="flex items-center gap-2 px-4 py-2 bg-slate-100 text-slate-700 rounded-lg hover:bg-slate-200 transition-colors text-sm"
                        >
                          <MapPin className="w-4 h-4" />
                          View
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })
              )}
            </div>

            {historicalRecommendations.length > 0 && (
              <div className="px-6 pb-4">
                <details className="group">
                  <summary className="cursor-pointer text-sm text-slate-600 hover:text-slate-900 flex items-center gap-2">
                    <span>View History ({historicalRecommendations.length} past recommendations)</span>
                  </summary>
                  <div className="mt-3 space-y-2">
                    {historicalRecommendations.slice(0, 5).map((rec) => (
                      <div
                        key={rec.id}
                        className="flex items-center justify-between text-xs text-slate-600 bg-slate-50 px-3 py-2 rounded"
                      >
                        <span>
                          {rec.action} - {gates.find((g) => g.id === rec.gateId)?.name || rec.gateId}
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded ${
                            rec.status === "applied"
                              ? "bg-green-100 text-green-700"
                              : "bg-slate-200 text-slate-700"
                          }`}
                        >
                          {rec.status}
                        </span>
                      </div>
                    ))}
                  </div>
                </details>
              </div>
            )}
          </div>
      </section>

      {/* Main Content - Split Layout */}
      <main className="max-w-7xl mx-auto px-6 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* LEFT: Interactive Map */}
          <div className="space-y-6">
            <div className="bg-white rounded-xl shadow-lg border border-slate-200 overflow-hidden">
              <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
                <h3 className="text-slate-900 flex items-center gap-2">
                  <Layers className="w-5 h-5 text-blue-600" />
                  Venue Map - Gate Status
                </h3>
                <div className="flex items-center gap-2">
                  <div className="flex items-center gap-2 text-xs">
                    <div className="flex items-center gap-1">
                      <div className="w-3 h-3 rounded-full bg-green-500" />
                      <span className="text-slate-600">Open</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <div className="w-3 h-3 rounded-full bg-red-500" />
                      <span className="text-slate-600">Closed</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <div className="w-3 h-3 rounded-full bg-orange-500" />
                      <span className="text-slate-600">Congested</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Map Canvas */}
              <div
                className="relative bg-gradient-to-br from-slate-100 to-slate-200"
                style={{ height: "500px" }}
              >
                {/* Zones */}
                {zones.map((zone) => (
                  <div
                    key={zone.id}
                    className={`absolute border-2 rounded-lg transition-all duration-300 ${
                      zone.isAccessible
                        ? "border-slate-300 bg-white/40 backdrop-blur-sm"
                        : "border-red-300 bg-red-100/60 backdrop-blur-sm"
                    }`}
                    style={{
                      left: `${zone.position.x}%`,
                      top: `${zone.position.y}%`,
                      width: `${zone.position.width}%`,
                      height: `${zone.position.height}%`,
                    }}
                  >
                    <div className="p-3">
                      <p
                        className={`text-sm font-medium ${
                          zone.isAccessible ? "text-slate-700" : "text-red-700"
                        }`}
                      >
                        {zone.name}
                      </p>
                      {!zone.isAccessible && (
                        <div className="flex items-center gap-1 mt-1">
                          <XCircle className="w-3 h-3 text-red-600" />
                          <span className="text-xs text-red-600">
                            Inaccessible
                          </span>
                        </div>
                      )}
                    </div>
                  </div>
                ))}

                {/* Gates */}
                {gates.map((gate) => {
                  const statusColor = getGateStatusColor(gate.status);
                  return (
                    <button
                      key={gate.id}
                      className={`absolute w-10 h-10 rounded-full border-4 border-white shadow-xl transition-all duration-300 hover:scale-125 flex items-center justify-center ${
                        hoveredGate === gate.id ? "scale-125 z-20" : "z-10"
                      } ${
                        statusColor === "green"
                          ? "bg-green-500"
                          : statusColor === "red"
                          ? "bg-red-500"
                          : "bg-orange-500"
                      }`}
                      style={{
                        left: `${gate.position.x}%`,
                        top: `${gate.position.y}%`,
                        transform: "translate(-50%, -50%)",
                      }}
                      onMouseEnter={() => setHoveredGate(gate.id)}
                      onMouseLeave={() => setHoveredGate(null)}
                      onClick={() => setSelectedGate(gate)}
                    >
                      {gate.status === "open" ? (
                        <DoorOpen className="w-5 h-5 text-white" />
                      ) : gate.status === "closed" ? (
                        <DoorClosed className="w-5 h-5 text-white" />
                      ) : (
                        <AlertTriangle className="w-5 h-5 text-white" />
                      )}
                    </button>
                  );
                })}

                {/* Tooltip on hover */}
                {hoveredGate &&
                  (() => {
                    const gate = gates.find((g) => g.id === hoveredGate);
                    if (!gate) return null;

                    return (
                      <div
                        className="absolute z-30 bg-white rounded-lg shadow-2xl border-2 border-slate-200 p-4 pointer-events-none"
                        style={{
                          left: `${gate.position.x}%`,
                          top: `${gate.position.y - 10}%`,
                          transform: "translate(-50%, -100%)",
                          minWidth: "200px",
                        }}
                      >
                        <p className="font-semibold text-slate-900 mb-2">
                          {gate.name}
                        </p>
                        <div className="space-y-1 text-sm">
                          <div className="flex items-center gap-2">
                            <span
                              className={`px-2 py-0.5 rounded text-xs text-white ${
                                gate.status === "open"
                                  ? "bg-green-500"
                                  : gate.status === "closed"
                                  ? "bg-red-500"
                                  : "bg-orange-500"
                              }`}
                            >
                              {gate.status.toUpperCase()}
                            </span>
                          </div>
                          <div className="flex items-center gap-2 text-slate-600">
                            <MapPin className="w-3 h-3" />
                            {gate.connectedZones.join(", ")}
                          </div>
                          <div className="flex items-center gap-2 text-slate-600">
                            <Users className="w-3 h-3" />
                            {gate.currentCrowd} / {gate.maxCapacity}
                          </div>
                        </div>
                      </div>
                    );
                  })()}
              </div>
            </div>

            {/* Zone Impact Summary */}
            {impactedZones.length > 0 && (
              <div className="bg-gradient-to-r from-amber-50 to-orange-50 rounded-xl shadow-lg border-2 border-amber-200 p-6 animate-in fade-in slide-in-from-bottom duration-300">
                <div className="flex items-start gap-3">
                  <AlertCircle className="w-6 h-6 text-amber-600 flex-shrink-0 mt-0.5" />
                  <div>
                    <h4 className="text-amber-900 font-semibold mb-2">
                      Zone Impact Summary
                    </h4>
                    <div className="space-y-2">
                      {zones
                        .filter((z) => impactedZones.includes(z.name))
                        .map((zone) => (
                          <div
                            key={zone.id}
                            className="flex items-center gap-2"
                          >
                            {zone.isAccessible ? (
                              <>
                                <CheckCircle2 className="w-4 h-4 text-green-600" />
                                <span className="text-sm text-slate-700">
                                  <strong>{zone.name}</strong> remains
                                  accessible via other gates
                                </span>
                              </>
                            ) : (
                              <>
                                <XCircle className="w-4 h-4 text-red-600" />
                                <span className="text-sm text-slate-700">
                                  <strong>{zone.name}</strong> is now
                                  inaccessible
                                </span>
                              </>
                            )}
                          </div>
                        ))}
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* RIGHT: Gate Control Panel */}
          <div className="space-y-6">
            {/* Search and Filter */}
            <div className="bg-white rounded-xl shadow-lg border border-slate-200 p-4">
              <div className="flex gap-3">
                <div className="flex-1 relative">
                  <Search className="w-5 h-5 text-slate-400 absolute left-3 top-1/2 transform -translate-y-1/2" />
                  <input
                    type="text"
                    placeholder="Search gates or zones..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full pl-10 pr-4 py-2 border-2 border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  />
                </div>
                <select
                  value={filterStatus}
                  onChange={(e) => setFilterStatus(e.target.value as any)}
                  className="px-4 py-2 border-2 border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                >
                  <option value="all">All Status</option>
                  <option value="open">Open Only</option>
                  <option value="closed">Closed Only</option>
                  <option value="congested">Congested Only</option>
                </select>
              </div>
            </div>

            {/* Gate Cards */}
            <div className="space-y-4 max-h-[600px] overflow-y-auto pr-2">
              {filteredGates.map((gate) => {
                const crowdInfo = getCrowdLevel(
                  gate.currentCrowd,
                  gate.maxCapacity
                );
                const statusColor = getGateStatusColor(gate.status);

                return (
                  <div
                    key={gate.id}
                    className={`bg-white rounded-xl shadow-lg border-2 transition-all duration-300 hover:shadow-xl ${
                      selectedGate?.id === gate.id
                        ? "border-blue-500 ring-4 ring-blue-100"
                        : "border-slate-200 hover:border-blue-300"
                    }`}
                  >
                    <div className="p-6">
                      {/* Header */}
                      <div className="flex items-start justify-between mb-4">
                        <div className="flex-1">
                          <h4 className="text-slate-900 font-semibold mb-1 flex items-center gap-2">
                            {getGateStatusIcon(gate.status)}
                            {gate.name}
                          </h4>
                          <span
                            className={`inline-block px-3 py-1 rounded-full text-sm font-medium ${
                              statusColor === "green"
                                ? "bg-green-100 text-green-700"
                                : statusColor === "red"
                                ? "bg-red-100 text-red-700"
                                : "bg-orange-100 text-orange-700"
                            }`}
                          >
                            {gate.status.charAt(0).toUpperCase() +
                              gate.status.slice(1)}
                          </span>
                        </div>

                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => setSelectedGate(gate)}
                            className="p-2 hover:bg-slate-100 rounded-lg transition-all"
                            title="View details"
                          >
                            <Info className="w-4 h-4 text-slate-600" />
                          </button>
                          <button
                            onClick={() => confirmDeleteGate(gate)}
                            className="p-2 hover:bg-red-100 rounded-lg transition-all"
                            title="Delete gate"
                          >
                            <Trash2 className="w-4 h-4 text-red-600" />
                          </button>
                        </div>
                      </div>

                      {/* Stats */}
                      <div className="grid grid-cols-2 gap-4 mb-4">
                        <div className="bg-slate-50 rounded-lg p-3">
                          <div className="flex items-center gap-2 mb-1">
                            <MapPin className="w-4 h-4 text-slate-600" />
                            <span className="text-xs text-slate-600">
                              Connected Zones
                            </span>
                          </div>
                          <p className="text-sm font-medium text-slate-900">
                            {gate.connectedZones.join(", ")}
                          </p>
                        </div>

                        <div className="bg-slate-50 rounded-lg p-3">
                          <div className="flex items-center gap-2 mb-1">
                            <Users className="w-4 h-4 text-slate-600" />
                            <span className="text-xs text-slate-600">
                              Crowd Level
                            </span>
                          </div>
                          <div className="flex items-center gap-2">
                            <span
                              className={`text-sm font-medium ${
                                crowdInfo.color === "red"
                                  ? "text-red-700"
                                  : crowdInfo.color === "orange"
                                  ? "text-orange-700"
                                  : crowdInfo.color === "amber"
                                  ? "text-amber-700"
                                  : "text-green-700"
                              }`}
                            >
                              {crowdInfo.level}
                            </span>
                            {crowdInfo.icon}
                          </div>
                        </div>
                      </div>

                      {/* Progress Bar */}
                      {gate.status !== "closed" && (
                        <div className="mb-4">
                          <div className="flex justify-between text-xs text-slate-600 mb-1">
                            <span>Current Occupancy</span>
                            <span>
                              {gate.currentCrowd} / {gate.maxCapacity}
                            </span>
                          </div>
                          <div className="w-full h-2 bg-slate-200 rounded-full overflow-hidden">
                            <div
                              className={`h-full transition-all duration-500 ${
                                crowdInfo.color === "red"
                                  ? "bg-red-500"
                                  : crowdInfo.color === "orange"
                                  ? "bg-orange-500"
                                  : crowdInfo.color === "amber"
                                  ? "bg-amber-500"
                                  : "bg-green-500"
                              }`}
                              style={{
                                width: `${
                                  (gate.currentCrowd / gate.maxCapacity) * 100
                                }%`,
                              }}
                            />
                          </div>
                        </div>
                      )}

                      {/* Throughput */}
                      <div className="flex items-center gap-2 text-sm text-slate-600 mb-4">
                        <Clock className="w-4 h-4" />
                        <span>Throughput: {gate.throughput} people/hour</span>
                      </div>

                      {/* Actions */}
                      <div className="flex gap-2">
                        {gate.status === "closed" ? (
                          <button
                            onClick={() => toggleGateStatus(gate.id)}
                            className="flex-1 px-4 py-2.5 bg-gradient-to-r from-green-600 to-emerald-600 text-white rounded-lg hover:from-green-700 hover:to-emerald-700 transition-all duration-200 flex items-center justify-center gap-2 shadow-md hover:shadow-lg"
                          >
                            <DoorOpen className="w-4 h-4" />
                            Open Gate
                          </button>
                        ) : (
                          <button
                            onClick={() => toggleGateStatus(gate.id)}
                            className="flex-1 px-4 py-2.5 bg-gradient-to-r from-red-600 to-rose-600 text-white rounded-lg hover:from-red-700 hover:to-rose-700 transition-all duration-200 flex items-center justify-center gap-2 shadow-md hover:shadow-lg"
                          >
                            <DoorClosed className="w-4 h-4" />
                            Close Gate
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}

              {filteredGates.length === 0 && (
                <div className="text-center py-12">
                  <Shield className="w-12 h-12 text-slate-300 mx-auto mb-3" />
                  <p className="text-slate-500">No gates match your filters</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </main>

      {/* Toast Notifications */}
      <div className="fixed bottom-6 right-6 space-y-2 z-50">
        {toasts.map((toast) => (
          <div
            key={toast.id}
            className={`px-6 py-4 rounded-xl shadow-2xl border-2 flex items-center gap-3 animate-in slide-in-from-right duration-300 ${
              toast.type === "success"
                ? "bg-green-50 border-green-200"
                : toast.type === "warning"
                ? "bg-amber-50 border-amber-200"
                : toast.type === "error"
                ? "bg-red-50 border-red-200"
                : "bg-blue-50 border-blue-200"
            }`}
          >
            {toast.type === "success" && (
              <CheckCircle2 className="w-5 h-5 text-green-600" />
            )}
            {toast.type === "warning" && (
              <AlertTriangle className="w-5 h-5 text-amber-600" />
            )}
            {toast.type === "error" && (
              <XCircle className="w-5 h-5 text-red-600" />
            )}
            {toast.type === "info" && (
              <Info className="w-5 h-5 text-blue-600" />
            )}
            <span
              className={`font-medium ${
                toast.type === "success"
                  ? "text-green-900"
                  : toast.type === "warning"
                  ? "text-amber-900"
                  : toast.type === "error"
                  ? "text-red-900"
                  : "text-blue-900"
              }`}
            >
              {toast.message}
            </span>
          </div>
        ))}
      </div>

      {/* Delete Confirmation Modal */}
      {showDeleteModal && gateToDelete && (
        <>
          <div
            className="fixed inset-0 bg-black/40 backdrop-blur-sm z-40"
            onClick={() => setShowDeleteModal(false)}
          />
          <div className="fixed inset-0 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full p-6 animate-in zoom-in duration-200">
              <div className="flex items-start gap-4 mb-6">
                <div className="w-12 h-12 bg-red-100 rounded-full flex items-center justify-center flex-shrink-0">
                  <AlertTriangle className="w-6 h-6 text-red-600" />
                </div>
                <div>
                  <h3 className="text-slate-900 text-lg font-semibold mb-2">
                    Delete Gate?
                  </h3>
                  <p className="text-slate-600 text-sm">
                    Are you sure you want to delete{" "}
                    <strong>{gateToDelete.name}</strong>? This will affect{" "}
                    {gateToDelete.connectedZones.length} zone(s).
                  </p>
                </div>
              </div>

              <div className="flex gap-3">
                <button
                  onClick={() => setShowDeleteModal(false)}
                  className="flex-1 px-4 py-2.5 bg-slate-100 text-slate-700 rounded-lg hover:bg-slate-200 transition-all"
                >
                  Cancel
                </button>
                <button
                  onClick={deleteGate}
                  className="flex-1 px-4 py-2.5 bg-gradient-to-r from-red-600 to-rose-600 text-white rounded-lg hover:from-red-700 hover:to-rose-700 transition-all"
                >
                  Delete Gate
                </button>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
