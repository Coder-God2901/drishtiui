import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  ArrowLeft,
  Activity,
  TrendingUp,
  TrendingDown,
  Minus,
  Users,
  BarChart3,
  Clock,
  Radio,
  Eye,
  EyeOff,
  Grid3x3,
  AlertTriangle,
  CheckCircle2,
  AlertCircle,
  Lightbulb,
  ArrowRight,
  Layers,
  Timer,
  Zap,
  ClipboardList
} from 'lucide-react';
import { LeafletMap } from './LeafletMap';
import { useCrowdForecast } from '../hooks/useCrowdForecast';
import { Zone } from '../types/forecast';
import { usePredictiveQueues, formatWaitTime } from '../hooks/usePredictiveQueues';
import { QueueConfig, ZoneContext, getRiskColor } from '../services/queuePredictionService';

interface HeatmapCrowdDensityProps {
  onBack: () => void;
}

interface ZoneDensity {
  id: string;
  name: string;
  density: 'high' | 'medium' | 'low';
  occupancy: number;
  capacity: number;
  trend: 'rising' | 'falling' | 'stable';
  coordinates: [number, number];
  timeToThreshold?: number;
  entryRate: number;
  exitRate: number;
  avgDwellTime: number;
}

interface HeatmapKPI {
  highDensityZones: number;
  mediumDensityZones: number;
  lowDensityZones: number;
  totalAttendees: number;
  avgCrowdFlowRate: number;
}

interface CrowdInsight {
  id: string;
  message: string;
  severity: 'info' | 'warning' | 'critical';
  icon: React.ElementType;
}

// Mock data hook - simulates real-time updates
function useHeatmapData() {
  const [lastUpdated, setLastUpdated] = useState<Date>(new Date());
  const [isLive, setIsLive] = useState(true);
  
  const [kpis, setKpis] = useState<HeatmapKPI>({
    highDensityZones: 3,
    mediumDensityZones: 5,
    lowDensityZones: 7,
    totalAttendees: 12847,
    avgCrowdFlowRate: 142
  });

  const [zones, setZones] = useState<ZoneDensity[]>([
    {
      id: 'z1',
      name: 'Main Stage',
      density: 'high',
      occupancy: 4250,
      capacity: 5000,
      trend: 'rising',
      coordinates: [28.6139, 77.2090],
      timeToThreshold: 7,
      entryRate: 85,
      exitRate: 42,
      avgDwellTime: 45
    },
    {
      id: 'z2',
      name: 'Food Court',
      density: 'high',
      occupancy: 1820,
      capacity: 2000,
      trend: 'falling',
      coordinates: [28.6149, 77.2100],
      entryRate: 32,
      exitRate: 58,
      avgDwellTime: 22
    },
    {
      id: 'z3',
      name: 'Entrance Gate A',
      density: 'high',
      occupancy: 980,
      capacity: 1200,
      trend: 'stable',
      coordinates: [28.6159, 77.2080],
      entryRate: 45,
      exitRate: 44,
      avgDwellTime: 8
    },
    {
      id: 'z4',
      name: 'Exhibition Hall',
      density: 'medium',
      occupancy: 650,
      capacity: 1500,
      trend: 'rising',
      coordinates: [28.6129, 77.2110],
      timeToThreshold: 18,
      entryRate: 28,
      exitRate: 18,
      avgDwellTime: 32
    },
    {
      id: 'z5',
      name: 'Parking Zone B',
      density: 'medium',
      occupancy: 420,
      capacity: 800,
      trend: 'stable',
      coordinates: [28.6169, 77.2070],
      entryRate: 12,
      exitRate: 13,
      avgDwellTime: 15
    },
    {
      id: 'z6',
      name: 'Open Lawn',
      density: 'medium',
      occupancy: 780,
      capacity: 2000,
      trend: 'rising',
      coordinates: [28.6119, 77.2095],
      timeToThreshold: 25,
      entryRate: 22,
      exitRate: 15,
      avgDwellTime: 38
    },
    {
      id: 'z7',
      name: 'Side Stage',
      density: 'medium',
      occupancy: 890,
      capacity: 2000,
      trend: 'falling',
      coordinates: [28.6139, 77.2120],
      entryRate: 18,
      exitRate: 28,
      avgDwellTime: 28
    },
    {
      id: 'z8',
      name: 'Merchandise Area',
      density: 'medium',
      occupancy: 320,
      capacity: 800,
      trend: 'stable',
      coordinates: [28.6109, 77.2085],
      entryRate: 15,
      exitRate: 15,
      avgDwellTime: 18
    },
    {
      id: 'z9',
      name: 'Restrooms Zone C',
      density: 'low',
      occupancy: 140,
      capacity: 500,
      trend: 'stable',
      coordinates: [28.6149, 77.2075],
      entryRate: 8,
      exitRate: 8,
      avgDwellTime: 5
    },
    {
      id: 'z10',
      name: 'VIP Lounge',
      density: 'low',
      occupancy: 85,
      capacity: 300,
      trend: 'rising',
      coordinates: [28.6129, 77.2130],
      entryRate: 3,
      exitRate: 1,
      avgDwellTime: 65
    },
    {
      id: 'z11',
      name: 'Kids Play Area',
      density: 'low',
      occupancy: 95,
      capacity: 400,
      trend: 'falling',
      coordinates: [28.6099, 77.2105],
      entryRate: 2,
      exitRate: 5,
      avgDwellTime: 42
    },
    {
      id: 'z12',
      name: 'Info Desk',
      density: 'low',
      occupancy: 45,
      capacity: 200,
      trend: 'stable',
      coordinates: [28.6159, 77.2110],
      entryRate: 4,
      exitRate: 4,
      avgDwellTime: 3
    },
    {
      id: 'z13',
      name: 'Quiet Zone',
      density: 'low',
      occupancy: 32,
      capacity: 150,
      trend: 'stable',
      coordinates: [28.6089, 77.2090],
      entryRate: 1,
      exitRate: 1,
      avgDwellTime: 28
    },
    {
      id: 'z14',
      name: 'Photography Zone',
      density: 'low',
      occupancy: 68,
      capacity: 250,
      trend: 'rising',
      coordinates: [28.6169, 77.2120],
      entryRate: 5,
      exitRate: 3,
      avgDwellTime: 12
    },
    {
      id: 'z15',
      name: 'Emergency Exit D',
      density: 'low',
      occupancy: 12,
      capacity: 300,
      trend: 'stable',
      coordinates: [28.6179, 77.2095],
      entryRate: 1,
      exitRate: 1,
      avgDwellTime: 2
    }
  ]);

  const [insights, setInsights] = useState<CrowdInsight[]>([
    {
      id: 'i1',
      message: 'Main Stage density rising rapidly - approaching capacity',
      severity: 'warning',
      icon: AlertTriangle
    },
    {
      id: 'i2',
      message: 'Food Court congestion easing as crowd shifts to Main Stage',
      severity: 'info',
      icon: TrendingDown
    },
    {
      id: 'i3',
      message: 'Main Stage likely to reach threshold in ~7 minutes',
      severity: 'critical',
      icon: Timer
    },
    {
      id: 'i4',
      message: 'VIP Lounge flow is normal, no congestion detected',
      severity: 'info',
      icon: CheckCircle2
    }
  ]);

  // Simulate real-time updates every 10 seconds
  useEffect(() => {
    if (!isLive) return;

    const interval = setInterval(() => {
      // Batch state updates to minimize re-renders
      setLastUpdated(new Date());
      
      // Update KPIs with slight variations
      setKpis(prev => ({
        ...prev,
        totalAttendees: prev.totalAttendees + Math.floor(Math.random() * 20 - 5),
        avgCrowdFlowRate: Math.max(100, prev.avgCrowdFlowRate + Math.floor(Math.random() * 10 - 5))
      }));

      // Update some zone densities randomly
      setZones(prev => prev.map(zone => {
        if (Math.random() > 0.7) {
          const change = Math.floor(Math.random() * 40 - 20);
          const newOccupancy = Math.max(0, Math.min(zone.capacity, zone.occupancy + change));
          const occupancyPercent = (newOccupancy / zone.capacity) * 100;
          
          let newDensity: 'high' | 'medium' | 'low' = 'low';
          if (occupancyPercent >= 75) newDensity = 'high';
          else if (occupancyPercent >= 40) newDensity = 'medium';

          let newTrend: 'rising' | 'falling' | 'stable' = 'stable';
          if (change > 5) newTrend = 'rising';
          else if (change < -5) newTrend = 'falling';

          return {
            ...zone,
            occupancy: newOccupancy,
            density: newDensity,
            trend: newTrend
          };
        }
        return zone;
      }));
    }, 10000);

    return () => clearInterval(interval);
  }, [isLive]);

  return { kpis, zones, insights, lastUpdated, isLive, setIsLive };
}

export function HeatmapCrowdDensity({ onBack }: HeatmapCrowdDensityProps) {
  const { kpis, zones, insights, lastUpdated, isLive, setIsLive } = useHeatmapData();
  const [selectedZone, setSelectedZone] = useState<string | null>(null);
  const [showLabels, setShowLabels] = useState(true);
  const [showBoundaries, setShowBoundaries] = useState(true);
  const [viewMode, setViewMode] = useState<'live' | 'historical'>('live');
  const [showForecast, setShowForecast] = useState(false);
  const [showQueuePressure, setShowQueuePressure] = useState(false);

  // Queue configurations for prediction
  const queueConfigs: QueueConfig[] = [
    { id: 'RR-A', type: 'restroom', zoneId: 'Z1', serviceRate: 2.5, maxQueueLength: 20 },
    { id: 'RR-B', type: 'restroom', zoneId: 'Z2', serviceRate: 2.5, maxQueueLength: 20 },
    { id: 'RR-C', type: 'restroom', zoneId: 'Z5', serviceRate: 3.0, maxQueueLength: 15 },
    { id: 'FS-1', type: 'foodstall', zoneId: 'Z2', serviceRate: 1.5, maxQueueLength: 30 },
    { id: 'FS-2', type: 'foodstall', zoneId: 'Z3', serviceRate: 1.8, maxQueueLength: 25 },
    { id: 'MER-1', type: 'merchandise', zoneId: 'Z4', serviceRate: 1.0, maxQueueLength: 40 },
  ];

  const zoneContext: ZoneContext = {
    adjacency: [
      { fromZone: 'Z1', toZone: 'Z2', distance: 50 },
      { fromZone: 'Z2', toZone: 'Z3', distance: 75 },
      { fromZone: 'Z3', toZone: 'Z4', distance: 60 },
      { fromZone: 'Z4', toZone: 'Z5', distance: 80 },
      { fromZone: 'Z1', toZone: 'Z5', distance: 120 },
    ]
  };

  // Convert zone data to forecast-compatible format
  const forecastZones: Zone[] = zones.slice(0, 8).map(zone => ({
    id: zone.id,
    name: zone.name,
    currentDensity: zone.occupancy / (zone.capacity / 4), // Approximate density
    capacity: zone.capacity,
    occupancy: zone.occupancy,
    area: zone.capacity / 4, // Approximate area
    coordinates: zone.coordinates,
    trend: zone.trend,
  }));

  // Initialize crowd forecasting
  const { forecasts, lastUpdated: forecastUpdated, isForecasting } = useCrowdForecast({
    zones: forecastZones,
    context: {
      timeToEventPeak: 30,
      gateStates: { open: 5, closed: 1, congested: 2 },
      weatherFactor: 0.85,
    },
    enabled: showForecast && isLive,
  });

  // Initialize predictive queue system
  const { queuePredictions, highRiskQueues, lastUpdated: queueLastUpdated, isPredicting } = usePredictiveQueues({
    queueConfigs,
    zoneContext,
    enabled: showQueuePressure && isLive,
    updateInterval: 15000
  });

  const getDensityColor = (density: 'high' | 'medium' | 'low') => {
    switch (density) {
      case 'high': return 'text-red-600 bg-red-50 border-red-200';
      case 'medium': return 'text-amber-600 bg-amber-50 border-amber-200';
      case 'low': return 'text-emerald-600 bg-emerald-50 border-emerald-200';
    }
  };

  const getDensityBadgeColor = (density: 'high' | 'medium' | 'low') => {
    switch (density) {
      case 'high': return 'bg-red-500 text-white';
      case 'medium': return 'bg-amber-500 text-white';
      case 'low': return 'bg-emerald-500 text-white';
    }
  };

  const getTrendIcon = (trend: 'rising' | 'falling' | 'stable') => {
    switch (trend) {
      case 'rising': return <TrendingUp className="w-4 h-4 text-red-600" />;
      case 'falling': return <TrendingDown className="w-4 h-4 text-emerald-600" />;
      case 'stable': return <Minus className="w-4 h-4 text-slate-600" />;
    }
  };

  const getInsightColor = (severity: 'info' | 'warning' | 'critical') => {
    switch (severity) {
      case 'critical': return 'border-red-200 bg-red-50';
      case 'warning': return 'border-amber-200 bg-amber-50';
      case 'info': return 'border-blue-200 bg-blue-50';
    }
  };

  const activeZonesCount = zones.length;

  // Calculate aggregate flow metrics - memoized
  const flowMetrics = useMemo(() => {
    const totalEntryRate = zones.reduce((sum, z) => sum + z.entryRate, 0);
    const totalExitRate = zones.reduce((sum, z) => sum + z.exitRate, 0);
    const netFlow = totalEntryRate - totalExitRate;
    const avgDwellTime = Math.round(zones.reduce((sum, z) => sum + z.avgDwellTime, 0) / zones.length);
    return { totalEntryRate, totalExitRate, netFlow, avgDwellTime };
  }, [zones]);

  // Map markers for zones (normal mode) - memoized to prevent unnecessary recalculations
  const zoneMarkers = useMemo(() => zones.map(zone => ({
    id: zone.id,
    position: zone.coordinates as [number, number],
    label: zone.name,
    color: zone.density === 'high' ? 'red' : zone.density === 'medium' ? 'orange' : 'green'
  })), [zones]);

  // Queue markers for queue pressure mode - memoized to prevent unnecessary recalculations
  const queueMarkers = useMemo(() => queuePredictions.map((prediction, index) => {
    // Assign coordinates based on zone (with slight offset for visibility)
    const zoneCoords: Record<string, [number, number]> = {
      'Z1': [28.6139, 77.2090],
      'Z2': [28.6149, 77.2100],
      'Z3': [28.6119, 77.2080],
      'Z4': [28.6129, 77.2110],
      'Z5': [28.6159, 77.2095],
      'z1': [28.6139, 77.2090],
      'z2': [28.6149, 77.2100],
      'z3': [28.6119, 77.2080],
      'z4': [28.6129, 77.2110],
      'z5': [28.6159, 77.2095],
    };

    const baseCoords = zoneCoords[prediction.zoneId] || [28.6139 + (index * 0.001), 77.2090 + (index * 0.001)];
    
    // Get queue type icon
    const queueType = queueConfigs.find(c => c.id === prediction.queueId)?.type || 'queue';
    const typeEmoji: Record<string, string> = {
      restroom: '🚻',
      foodstall: '🍔',
      merchandise: '🛍️',
      entry: '🚪',
      exit: '🚪',
      ticketing: '🎫',
      security: '🛡️'
    };

    return {
      id: prediction.queueId,
      position: baseCoords,
      label: `${typeEmoji[queueType] || '📍'} ${prediction.queueId}`,
      color: prediction.spilloverRisk === 'HIGH' ? 'red' : 
             prediction.spilloverRisk === 'MEDIUM' ? 'orange' : 'green',
      tooltip: `${prediction.queueId}\nWait: ${Math.round(prediction.predictedWaitTime)} min\n${prediction.queueLengthEstimate} people\nRisk: ${prediction.spilloverRisk}`
    };
  }), [queuePredictions, queueConfigs]);

  // Use queue markers when queue pressure mode is active, otherwise use zone markers - memoized
  const activeMarkers = useMemo(() => 
    showQueuePressure ? queueMarkers : zoneMarkers,
    [showQueuePressure, queueMarkers, zoneMarkers]
  );

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-purple-50/30 to-pink-50/20">
      {/* Header */}
      <div className="bg-gradient-to-r from-purple-600 via-pink-600 to-rose-600 text-white px-8 py-6">
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-4">
            <button
              onClick={onBack}
              className="p-2 hover:bg-white/20 rounded-lg transition-colors"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div>
              <h1 className="text-3xl font-bold mb-1 flex items-center gap-3">
                <BarChart3 className="w-8 h-8" />
                Heatmap & Crowd Density
              </h1>
              <p className="text-purple-100 text-sm">
                Real-time crowd distribution and congestion analysis
              </p>
            </div>
          </div>

          {/* Header Badges */}
          <div className="flex items-center gap-3">
            {/* Live Feed Status */}
            <div className="flex items-center gap-2 bg-white/20 backdrop-blur-sm px-4 py-2 rounded-lg">
              <div className={`w-2 h-2 rounded-full ${isLive ? 'bg-emerald-400 animate-pulse' : 'bg-slate-400'}`} />
              <span className="text-sm font-medium">{isLive ? 'LIVE' : 'PAUSED'}</span>
              <button
                onClick={() => setIsLive(!isLive)}
                className="ml-1 p-1 hover:bg-white/20 rounded transition-colors"
              >
                {isLive ? <Radio className="w-4 h-4" /> : <Radio className="w-4 h-4 opacity-50" />}
              </button>
            </div>

            {/* Last Updated */}
            <div className="flex items-center gap-2 bg-white/20 backdrop-blur-sm px-4 py-2 rounded-lg">
              <Clock className="w-4 h-4" />
              <span className="text-sm font-medium">
                {lastUpdated.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
              </span>
            </div>

            {/* Active Zones Count */}
            <div className="flex items-center gap-2 bg-white/20 backdrop-blur-sm px-4 py-2 rounded-lg">
              <Grid3x3 className="w-4 h-4" />
              <span className="text-sm font-medium">{activeZonesCount} Active Zones</span>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-8 py-6 space-y-6">
        {/* KPI Summary Row */}
        <div className="grid grid-cols-5 gap-4">
          {/* High Density Zones */}
          <div className="bg-white rounded-xl shadow-sm border border-red-200 p-4">
            <div className="flex items-center justify-between mb-2">
              <div className="p-2 bg-red-100 rounded-lg">
                <AlertTriangle className="w-5 h-5 text-red-600" />
              </div>
              <span className={`text-xs px-2 py-1 rounded-full font-bold ${getDensityBadgeColor('high')}`}>
                HIGH
              </span>
            </div>
            <div className="mt-3">
              <p className="text-3xl font-bold text-red-600">{kpis.highDensityZones}</p>
              <p className="text-xs text-slate-600 mt-1">High Density Zones</p>
            </div>
          </div>

          {/* Medium Density Zones */}
          <div className="bg-white rounded-xl shadow-sm border border-amber-200 p-4">
            <div className="flex items-center justify-between mb-2">
              <div className="p-2 bg-amber-100 rounded-lg">
                <AlertCircle className="w-5 h-5 text-amber-600" />
              </div>
              <span className={`text-xs px-2 py-1 rounded-full font-bold ${getDensityBadgeColor('medium')}`}>
                MEDIUM
              </span>
            </div>
            <div className="mt-3">
              <p className="text-3xl font-bold text-amber-600">{kpis.mediumDensityZones}</p>
              <p className="text-xs text-slate-600 mt-1">Medium Density Zones</p>
            </div>
          </div>

          {/* Low Density Zones */}
          <div className="bg-white rounded-xl shadow-sm border border-emerald-200 p-4">
            <div className="flex items-center justify-between mb-2">
              <div className="p-2 bg-emerald-100 rounded-lg">
                <CheckCircle2 className="w-5 h-5 text-emerald-600" />
              </div>
              <span className={`text-xs px-2 py-1 rounded-full font-bold ${getDensityBadgeColor('low')}`}>
                LOW
              </span>
            </div>
            <div className="mt-3">
              <p className="text-3xl font-bold text-emerald-600">{kpis.lowDensityZones}</p>
              <p className="text-xs text-slate-600 mt-1">Low Density Zones</p>
            </div>
          </div>

          {/* Total Attendees */}
          <div className="bg-white rounded-xl shadow-sm border border-blue-200 p-4">
            <div className="flex items-center justify-between mb-2">
              <div className="p-2 bg-blue-100 rounded-lg">
                <Users className="w-5 h-5 text-blue-600" />
              </div>
            </div>
            <div className="mt-3">
              <p className="text-3xl font-bold text-blue-600">{kpis.totalAttendees.toLocaleString()}</p>
              <p className="text-xs text-slate-600 mt-1">Total Attendees</p>
            </div>
          </div>

          {/* Avg Crowd Flow Rate */}
          <div className="bg-white rounded-xl shadow-sm border border-purple-200 p-4">
            <div className="flex items-center justify-between mb-2">
              <div className="p-2 bg-purple-100 rounded-lg">
                <Activity className="w-5 h-5 text-purple-600" />
              </div>
            </div>
            <div className="mt-3">
              <p className="text-3xl font-bold text-purple-600">{kpis.avgCrowdFlowRate}</p>
              <p className="text-xs text-slate-600 mt-1">People/min</p>
            </div>
          </div>
        </div>

        {/* Main Heatmap Section */}
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
          {/* Map Controls Bar */}
          <div className="bg-gradient-to-r from-slate-700 to-slate-900 px-6 py-3 flex items-center justify-between">
            <h2 className="text-lg font-bold text-white flex items-center gap-2">
              <Layers className="w-5 h-5" />
              Interactive Heatmap
            </h2>
            
            <div className="flex items-center gap-3">
              {/* View Mode Toggle */}
              <div className="flex items-center gap-2 bg-white/10 rounded-lg p-1">
                <button
                  onClick={() => setViewMode('live')}
                  className={`px-3 py-1 rounded text-xs font-medium transition-colors ${
                    viewMode === 'live' ? 'bg-white text-slate-900' : 'text-white hover:bg-white/20'
                  }`}
                >
                  Live
                </button>
                <button
                  onClick={() => setViewMode('historical')}
                  className={`px-3 py-1 rounded text-xs font-medium transition-colors ${
                    viewMode === 'historical' ? 'bg-white text-slate-900' : 'text-white hover:bg-white/20'
                  }`}
                >
                  Historical
                </button>
              </div>

              {/* Toggle Labels */}
              <button
                onClick={() => setShowLabels(!showLabels)}
                className="flex items-center gap-2 bg-white/10 hover:bg-white/20 px-3 py-1.5 rounded-lg transition-colors"
              >
                {showLabels ? <Eye className="w-4 h-4 text-white" /> : <EyeOff className="w-4 h-4 text-white" />}
                <span className="text-xs font-medium text-white">Labels</span>
              </button>

              {/* Toggle Boundaries */}
              <button
                onClick={() => setShowBoundaries(!showBoundaries)}
                className="flex items-center gap-2 bg-white/10 hover:bg-white/20 px-3 py-1.5 rounded-lg transition-colors"
              >
                <Grid3x3 className="w-4 h-4 text-white" />
                <span className="text-xs font-medium text-white">Boundaries</span>
              </button>

              {/* Toggle Forecast Overlay */}
              <button
                onClick={() => setShowForecast(!showForecast)}
                className={`flex items-center gap-2 px-3 py-1.5 rounded-lg transition-all ${
                  showForecast 
                    ? 'bg-orange-500 hover:bg-orange-600 shadow-lg shadow-orange-500/30' 
                    : 'bg-white/10 hover:bg-white/20'
                }`}
              >
                <Zap className="w-4 h-4 text-white" />
                <span className="text-xs font-medium text-white">AI Forecast</span>
                {isForecasting && showForecast && (
                  <div className="w-1.5 h-1.5 bg-white rounded-full animate-pulse" />
                )}
              </button>

              {/* Toggle Queue Pressure Overlay */}
              <button
                onClick={() => setShowQueuePressure(!showQueuePressure)}
                className={`flex items-center gap-2 px-3 py-1.5 rounded-lg transition-all ${
                  showQueuePressure 
                    ? 'bg-purple-500 hover:bg-purple-600 shadow-lg shadow-purple-500/30' 
                    : 'bg-white/10 hover:bg-white/20'
                }`}
              >
                <ClipboardList className="w-4 h-4 text-white" />
                <span className="text-xs font-medium text-white">Queue Pressure</span>
                {isPredicting && showQueuePressure && (
                  <div className="w-1.5 h-1.5 bg-white rounded-full animate-pulse" />
                )}
              </button>
            </div>
          </div>

          {/* Map Container */}
          <div className="relative h-[500px]">
            <LeafletMap
              center={[28.6139, 77.2090]}
              zoom={15}
              markers={activeMarkers}
              onMarkerClick={(zoneId: string) => setSelectedZone(zoneId)}
              height="500px"
            />
            
            {/* Overlay dimmer when queue mode is active */}
            {showQueuePressure && (
              <div className="absolute inset-0 bg-slate-900/10 pointer-events-none z-[400]" />
            )}
            
            {/* Map Legend - Dynamic based on mode */}
            <div className="absolute bottom-4 left-4 bg-white/95 backdrop-blur-sm rounded-lg shadow-lg border border-slate-200 p-3 z-[1000]">
              {!showQueuePressure ? (
                // Normal density legend
                <>
                  <h3 className="text-xs font-bold text-slate-900 mb-2">Density Legend</h3>
                  <div className="space-y-1.5">
                    <div className="flex items-center gap-2">
                      <div className="w-4 h-4 rounded bg-red-500" />
                      <span className="text-xs text-slate-700">High (≥75%)</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="w-4 h-4 rounded bg-amber-500" />
                      <span className="text-xs text-slate-700">Medium (40-74%)</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="w-4 h-4 rounded bg-emerald-500" />
                      <span className="text-xs text-slate-700">Low (&lt;40%)</span>
                    </div>
                  </div>
                </>
              ) : (
                // Queue pressure legend
                <>
                  <h3 className="text-xs font-bold text-slate-900 mb-2 flex items-center gap-1">
                    <ClipboardList className="w-3 h-3" />
                    Queue Status
                  </h3>
                  <div className="space-y-1.5">
                    <div className="flex items-center gap-2">
                      <div className="w-4 h-4 rounded bg-red-500" />
                      <span className="text-xs text-slate-700">HIGH Risk (≥85%)</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="w-4 h-4 rounded bg-amber-500" />
                      <span className="text-xs text-slate-700">MEDIUM (60-85%)</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="w-4 h-4 rounded bg-emerald-500" />
                      <span className="text-xs text-slate-700">LOW (&lt;60%)</span>
                    </div>
                    <div className="mt-2 pt-2 border-t border-slate-200">
                      <div className="flex items-center gap-1 text-xs text-slate-600">
                        <span>🚻</span> Restroom
                        <span className="mx-1">•</span>
                        <span>🍔</span> Food
                        <span className="mx-1">•</span>
                        <span>🛍️</span> Merch
                      </div>
                    </div>
                  </div>
                </>
              )}
            </div>

            {/* Queue Pressure Info Card - Compact Summary */}
            {showQueuePressure && queuePredictions.length > 0 && (
              <div className="absolute top-4 right-4 bg-white/95 backdrop-blur-sm rounded-lg shadow-lg border border-purple-200 p-3 z-[1000] min-w-[200px]">
                <div className="flex items-center gap-2 mb-2">
                  <ClipboardList className="w-4 h-4 text-purple-600" />
                  <h3 className="text-xs font-bold text-slate-900">Queue Monitor</h3>
                </div>
                
                <div className="space-y-1.5">
                  {/* Summary Stats */}
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-600">Total Queues:</span>
                    <span className="font-semibold text-slate-900">{queuePredictions.length}</span>
                  </div>
                  
                  {highRiskQueues.length > 0 && (
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-slate-600">HIGH Risk:</span>
                      <span className="font-bold text-red-600">{highRiskQueues.filter(q => q.spilloverRisk === 'HIGH').length}</span>
                    </div>
                  )}
                  
                  {queuePredictions.filter(q => q.spilloverRisk === 'MEDIUM').length > 0 && (
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-slate-600">MEDIUM Risk:</span>
                      <span className="font-semibold text-amber-600">{queuePredictions.filter(q => q.spilloverRisk === 'MEDIUM').length}</span>
                    </div>
                  )}
                  
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-600">Normal:</span>
                    <span className="font-semibold text-emerald-600">{queuePredictions.filter(q => q.spilloverRisk === 'LOW').length}</span>
                  </div>
                </div>
                
                {/* Status indicator */}
                <div className="mt-3 pt-2 border-t border-slate-200">
                  {highRiskQueues.length > 0 ? (
                    <div className="flex items-center gap-1.5 text-xs text-red-600">
                      <div className="w-2 h-2 bg-red-600 rounded-full animate-pulse" />
                      <span className="font-medium">Action Required</span>
                    </div>
                  ) : (
                    <div className="flex items-center gap-1.5 text-xs text-emerald-600">
                      <CheckCircle2 className="w-3 h-3" />
                      <span className="font-medium">All Normal</span>
                    </div>
                  )}
                </div>
                
                {/* Help text */}
                <p className="mt-2 text-xs text-slate-500 italic">
                  Hover over markers for details
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Zone Density Panel */}
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
          <div className="bg-gradient-to-r from-indigo-600 to-purple-600 px-6 py-3">
            <h2 className="text-lg font-bold text-white flex items-center gap-2">
              <Grid3x3 className="w-5 h-5" />
              Zone Density Cards
            </h2>
          </div>
          
          <div className="p-6 grid grid-cols-3 gap-4">
            {zones.map(zone => {
              const occupancyPercent = Math.round((zone.occupancy / zone.capacity) * 100);
              const isSelected = selectedZone === zone.id;
              
              return (
                <div
                  key={zone.id}
                  onClick={() => setSelectedZone(zone.id)}
                  className={`bg-white rounded-xl shadow-sm border-2 p-4 cursor-pointer transition-all hover:shadow-md ${
                    isSelected ? 'border-purple-500 ring-2 ring-purple-200' : getDensityColor(zone.density)
                  }`}
                >
                  <div className="flex items-start justify-between mb-3">
                    <div>
                      <h3 className="font-bold text-slate-900 text-sm mb-1">{zone.name}</h3>
                      <span className={`text-xs px-2 py-0.5 rounded-full font-bold ${getDensityBadgeColor(zone.density)}`}>
                        {zone.density.toUpperCase()}
                      </span>
                    </div>
                    {getTrendIcon(zone.trend)}
                  </div>

                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs text-slate-600">Occupancy</span>
                      <span className="text-sm font-bold text-slate-900">
                        {zone.occupancy.toLocaleString()} / {zone.capacity.toLocaleString()}
                      </span>
                    </div>

                    <div className="w-full bg-slate-200 rounded-full h-2 overflow-hidden">
                      <div
                        className={`h-full transition-all ${
                          zone.density === 'high' ? 'bg-red-500' :
                          zone.density === 'medium' ? 'bg-amber-500' :
                          'bg-emerald-500'
                        }`}
                        style={{ width: `${occupancyPercent}%` }}
                      />
                    </div>

                    <div className="flex items-center justify-between">
                      <span className="text-xs text-slate-600">Capacity</span>
                      <span className="text-lg font-bold text-slate-900">{occupancyPercent}%</span>
                    </div>

                    {zone.timeToThreshold && zone.trend === 'rising' && (
                      <div className="flex items-center gap-2 bg-red-50 border border-red-200 rounded-lg px-2 py-1.5 mt-2">
                        <Timer className="w-3 h-3 text-red-600" />
                        <span className="text-xs text-red-700 font-medium">
                          Threshold in ~{zone.timeToThreshold} min
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* AI Forecast Overlay Panel */}
          {showForecast && forecasts && (
            <div className="border-t-2 border-orange-200 bg-gradient-to-br from-orange-50/50 to-red-50/30 p-6">
              <div className="flex items-center gap-2 mb-4">
                <Zap className="w-5 h-5 text-orange-600" />
                <h3 className="text-lg font-bold text-slate-900">AI Crowd Forecasts</h3>
                <span className="bg-orange-100 text-orange-700 text-xs font-bold px-2 py-0.5 rounded-full">
                  PREDICTIVE
                </span>
                {isForecasting && (
                  <div className="w-2 h-2 bg-orange-500 rounded-full animate-pulse ml-auto" />
                )}
              </div>

              <div className="grid grid-cols-3 gap-4">
                {forecasts.forecasts.slice(0, 6).map(zoneForecast => {
                  const next15Min = zoneForecast.predictions.find(p => p.timeHorizon === 15);
                  if (!next15Min) return null;

                  return (
                    <div
                      key={zoneForecast.zoneId}
                      className={`bg-white/80 backdrop-blur-sm rounded-lg border-2 p-3 transition-all ${
                        next15Min.riskLevel === 'CRITICAL' ? 'border-red-500 shadow-lg shadow-red-200' :
                        next15Min.riskLevel === 'HIGH' ? 'border-orange-500' :
                        next15Min.riskLevel === 'MEDIUM' ? 'border-amber-400' :
                        'border-emerald-400'
                      }`}
                    >
                      <div className="flex items-start justify-between mb-2">
                        <div>
                          <h4 className="font-bold text-sm text-slate-900">{zoneForecast.zoneName}</h4>
                          <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold mt-1 inline-block ${
                            next15Min.riskLevel === 'CRITICAL' ? 'bg-red-100 text-red-700' :
                            next15Min.riskLevel === 'HIGH' ? 'bg-orange-100 text-orange-700' :
                            next15Min.riskLevel === 'MEDIUM' ? 'bg-amber-100 text-amber-700' :
                            'bg-emerald-100 text-emerald-700'
                          }`}>
                            {next15Min.riskLevel}
                          </span>
                        </div>
                        <div className="text-right">
                          <div className="text-[10px] text-slate-500">in 15 min</div>
                          <div className="text-lg font-bold text-slate-900">
                            {next15Min.predictedDensity.toFixed(1)}
                            <span className="text-xs text-slate-500 ml-1">ppl/m²</span>
                          </div>
                        </div>
                      </div>

                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between text-xs">
                          <span className="text-slate-600">Current</span>
                          <span className="font-semibold text-slate-900">
                            {zoneForecast.currentDensity.toFixed(1)} ppl/m²
                          </span>
                        </div>

                        <div className="flex items-center justify-between text-xs">
                          <span className="text-slate-600">Trend</span>
                          <span className={`font-semibold ${
                            next15Min.trendDirection === 'increasing' ? 'text-red-600' :
                            next15Min.trendDirection === 'decreasing' ? 'text-emerald-600' :
                            'text-slate-600'
                          }`}>
                            {next15Min.trendDirection === 'increasing' ? '↑' : 
                             next15Min.trendDirection === 'decreasing' ? '↓' : '→'} 
                            {next15Min.trendDirection}
                          </span>
                        </div>

                        <div className="flex items-center justify-between text-xs">
                          <span className="text-slate-600">Confidence</span>
                          <div className="flex items-center gap-1">
                            <div className="w-16 bg-slate-200 rounded-full h-1.5 overflow-hidden">
                              <div
                                className="h-full bg-blue-500"
                                style={{ width: `${next15Min.confidenceScore}%` }}
                              />
                            </div>
                            <span className="font-semibold text-slate-900 text-[10px]">
                              {next15Min.confidenceScore}%
                            </span>
                          </div>
                        </div>

                        {next15Min.thresholdCrossing?.willCross && (
                          <div className="flex items-center gap-1 bg-red-50 border border-red-200 rounded px-2 py-1 mt-2">
                            <AlertTriangle className="w-3 h-3 text-red-600 flex-shrink-0" />
                            <span className="text-[10px] text-red-700 font-medium">
                              Crosses threshold in ~{next15Min.thresholdCrossing.estimatedTime} min
                            </span>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              {forecastUpdated && (
                <p className="text-xs text-slate-500 mt-4 text-right">
                  Forecast updated {forecastUpdated.toLocaleTimeString()}
                </p>
              )}
            </div>
          )}
        </div>

        {/* Crowd Flow Analytics + AI Insights Grid */}
        <div className="grid grid-cols-2 gap-6">
          {/* Crowd Flow Analytics */}
          <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
            <div className="bg-gradient-to-r from-blue-600 to-cyan-600 px-6 py-3">
              <h2 className="text-lg font-bold text-white flex items-center gap-2">
                <Activity className="w-5 h-5" />
                Crowd Flow Analytics
              </h2>
            </div>

            <div className="p-6 space-y-4">
              {/* Entry Rate */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-slate-600 font-medium">Entry Rate</span>
                  <span className="text-lg font-bold text-emerald-600">+{flowMetrics.totalEntryRate} /min</span>
                </div>
                <div className="w-full bg-slate-200 rounded-full h-2 overflow-hidden">
                  <div
                    className="h-full bg-emerald-500 transition-all"
                    style={{ width: `${Math.min(100, (flowMetrics.totalEntryRate / 300) * 100)}%` }}
                  />
                </div>
              </div>

              {/* Exit Rate */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-slate-600 font-medium">Exit Rate</span>
                  <span className="text-lg font-bold text-red-600">-{flowMetrics.totalExitRate} /min</span>
                </div>
                <div className="w-full bg-slate-200 rounded-full h-2 overflow-hidden">
                  <div
                    className="h-full bg-red-500 transition-all"
                    style={{ width: `${Math.min(100, (flowMetrics.totalExitRate / 300) * 100)}%` }}
                  />
                </div>
              </div>

              {/* Net Flow */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-slate-600 font-medium">Net Flow</span>
                  <span className={`text-lg font-bold ${flowMetrics.netFlow > 0 ? 'text-blue-600' : 'text-orange-600'}`}>
                    {flowMetrics.netFlow > 0 ? '+' : ''}{flowMetrics.netFlow} /min
                  </span>
                </div>
                <div className="w-full bg-slate-200 rounded-full h-2 overflow-hidden">
                  <div
                    className={`h-full transition-all ${flowMetrics.netFlow > 0 ? 'bg-blue-500' : 'bg-orange-500'}`}
                    style={{ width: `${Math.min(100, Math.abs((flowMetrics.netFlow / 150) * 100))}%` }}
                  />
                </div>
              </div>

              {/* Avg Dwell Time */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-slate-600 font-medium">Avg Dwell Time</span>
                  <span className="text-lg font-bold text-purple-600">{flowMetrics.avgDwellTime} min</span>
                </div>
                <div className="w-full bg-slate-200 rounded-full h-2 overflow-hidden">
                  <div
                    className="h-full bg-purple-500 transition-all"
                    style={{ width: `${Math.min(100, (flowMetrics.avgDwellTime / 60) * 100)}%` }}
                  />
                </div>
              </div>
            </div>
          </div>

          {/* AI Insights */}
          <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
            <div className="bg-gradient-to-r from-amber-600 to-orange-600 px-6 py-3">
              <h2 className="text-lg font-bold text-white flex items-center gap-2">
                <Lightbulb className="w-5 h-5" />
                Crowd Insights
              </h2>
            </div>

            <div className="p-6 space-y-3">
              <p className="text-xs text-slate-600 italic mb-3">
                AI-generated insights for crowd management (advisory only)
              </p>
              
              {insights.map(insight => {
                const Icon = insight.icon;
                return (
                  <div
                    key={insight.id}
                    className={`border-2 rounded-lg p-3 ${getInsightColor(insight.severity)}`}
                  >
                    <div className="flex items-start gap-3">
                      <div className={`p-1.5 rounded-lg ${
                        insight.severity === 'critical' ? 'bg-red-100' :
                        insight.severity === 'warning' ? 'bg-amber-100' :
                        'bg-blue-100'
                      }`}>
                        <Icon className={`w-4 h-4 ${
                          insight.severity === 'critical' ? 'text-red-600' :
                          insight.severity === 'warning' ? 'text-amber-600' :
                          'text-blue-600'
                        }`} />
                      </div>
                      <div className="flex-1">
                        <p className="text-sm text-slate-900 font-medium">{insight.message}</p>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
