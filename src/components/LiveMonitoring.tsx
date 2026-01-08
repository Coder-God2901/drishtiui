import React, { useState, useEffect, useMemo } from 'react';
import { 
  ArrowLeft, 
  Activity, 
  AlertTriangle, 
  Shield, 
  Users, 
  Ambulance,
  Clock,
  Radio,
  DoorOpen,
  Boxes,
  Flame,
  Bell,
  MapPin,
  TrendingUp,
  CheckCircle2,
  Eye,
  ChevronRight,
  Navigation,
  Cloud,
  CloudRain,
  ArrowUp,
  ArrowDown,
  UserCheck,
  Zap,
  Timer,
  Sparkles
} from 'lucide-react';
import { useIncidents } from '../services/incidentContext';
import { LeafletMap } from './LeafletMap';
import { IncidentDrawer } from './IncidentDrawer';
import { Incident } from '../services/incidentManagementService';
import { useCrowdForecast } from '../hooks/useCrowdForecast';
import { Zone } from '../types/forecast';
import { usePredictiveAlerts } from '../hooks/usePredictiveAlerts';
import { PredictiveAlert } from '../types/alerts';
import { useGateRecommendations } from '../hooks/useGateRecommendations';
import type { GateState, ZoneConnection } from '../types/gateRecommendation';
import { usePredictiveQueues, getQueueAlertMessage } from '../hooks/usePredictiveQueues';
import { QueueConfig, ZoneContext, getQueueDisplayName } from '../services/queuePredictionService';

interface LiveMonitoringProps {
  onBack: () => void;
  setCurrentView?: (view: string) => void;
}

interface LiveKPI {
  criticalIncidents: number;
  warnings: number;
  safeZones: number;
  currentAttendance: number;
  activeTeams: number;
}

interface ActivityLogEntry {
  id: string;
  type: 'incident' | 'team-dispatch' | 'gate' | 'alert';
  message: string;
  timestamp: Date;
  icon: React.ElementType;
}

interface TeamMarker {
  id: string;
  name: string;
  position: [number, number];
  status: 'active' | 'idle';
  type: 'medical' | 'security' | 'operations';
}

// Mock hook for live monitoring data
function useLiveMonitoringMock() {
  const [kpis, setKpis] = useState<LiveKPI>({
    criticalIncidents: 3,
    warnings: 7,
    safeZones: 12,
    currentAttendance: 12847,
    activeTeams: 8
  });

  const [attendanceFlow, setAttendanceFlow] = useState({ inflow: 142, outflow: -87 });
  const [gateStatus] = useState({ closed: 1, congested: 2, normal: 5 });
  const [teamBreakdown] = useState({
    medical: { active: 5, idle: 2 },
    security: { active: 8, idle: 1 },
    volunteers: { active: 12, idle: 0 }
  });
  const [weather] = useState({
    condition: 'Partly cloudy',
    temperature: 72,
    rainProbability: 20
  });

  const [teams, setTeams] = useState<TeamMarker[]>([
    { id: 't1', name: 'Medical Alpha', position: [19.075, 72.876], status: 'active', type: 'medical' },
    { id: 't2', name: 'Security Delta', position: [19.077, 72.875], status: 'active', type: 'security' },
    { id: 't3', name: 'Ops Team 1', position: [19.079, 72.878], status: 'idle', type: 'operations' }
  ]);

  // Simulate KPI updates every 10 seconds
  useEffect(() => {
    const interval = setInterval(() => {
      const inflowChange = Math.floor(Math.random() * 30 + 120);
      const outflowChange = Math.floor(Math.random() * 30 + 70);
      setAttendanceFlow({ inflow: inflowChange, outflow: -outflowChange });
      
      setKpis(prev => ({
        ...prev,
        criticalIncidents: Math.max(0, prev.criticalIncidents + (Math.random() > 0.7 ? 1 : -1)),
        warnings: Math.max(0, prev.warnings + (Math.random() > 0.5 ? 1 : -1)),
        currentAttendance: Math.max(10000, prev.currentAttendance + inflowChange - outflowChange)
      }));
    }, 10000);

    return () => clearInterval(interval);
  }, []);

  // Simulate team movement every 5 seconds
  useEffect(() => {
    const interval = setInterval(() => {
      setTeams(prev => prev.map(team => ({
        ...team,
        position: [
          team.position[0] + (Math.random() - 0.5) * 0.0005,
          team.position[1] + (Math.random() - 0.5) * 0.0005
        ] as [number, number]
      })));
    }, 5000);

    return () => clearInterval(interval);
  }, []);

  return { kpis, teams, attendanceFlow, gateStatus, teamBreakdown, weather };
}

// Helper to convert incident percentage coords to lat/lng
const percentageToLatLng = (x?: number, y?: number): [number, number] => {
  const baseLat = 19.076;
  const baseLng = 72.8777;
  const latRange = 0.009;
  const lngRange = 0.009;
  
  if (x === undefined || y === undefined) {
    return [baseLat, baseLng];
  }
  
  const lat = baseLat + (y / 100) * latRange - (latRange / 2);
  const lng = baseLng + (x / 100) * lngRange - (lngRange / 2);
  
  return [lat, lng];
};

export function LiveMonitoring({ onBack, setCurrentView }: LiveMonitoringProps) {
  const { incidents } = useIncidents();
  const { kpis, teams, attendanceFlow, gateStatus, teamBreakdown, weather } = useLiveMonitoringMock();
  
  const [currentTime, setCurrentTime] = useState(new Date());
  const [selectedIncidentId, setSelectedIncidentId] = useState<string | null>(null);
  const [showIncidentDrawer, setShowIncidentDrawer] = useState(false);
  const [mapFilter, setMapFilter] = useState<'all' | 'incidents' | 'teams' | 'density'>('all');
  const [activityLog, setActivityLog] = useState<ActivityLogEntry[]>([
    {
      id: 'log-1',
      type: 'incident',
      message: 'Critical incident reported at Main Stage Area',
      timestamp: new Date(Date.now() - 120000),
      icon: AlertTriangle
    },
    {
      id: 'log-2',
      type: 'team-dispatch',
      message: 'Medical Alpha dispatched to Zone A',
      timestamp: new Date(Date.now() - 60000),
      icon: Ambulance
    }
  ]);

  // Crowd Forecasting Integration
  const mockZones: Zone[] = useMemo(() => [
    { id: 'z1', name: 'Main Stage', currentDensity: 4.2, capacity: 5000, area: 1200, occupancy: 5040 },
    { id: 'z2', name: 'Food Court', currentDensity: 3.8, capacity: 2000, area: 500, occupancy: 1900 },
    { id: 'z3', name: 'Entrance Gate A', currentDensity: 3.2, capacity: 1200, area: 300, occupancy: 960 },
    { id: 'z4', name: 'Exhibition Hall', currentDensity: 2.1, capacity: 1500, area: 700, occupancy: 1470 },
  ], []);

  const { forecasts, lastUpdated, isForecasting } = useCrowdForecast({
    zones: mockZones,
    context: {
      timeToEventPeak: 45, // 45 minutes to main event
      gateStates: { open: gateStatus.normal, closed: gateStatus.closed, congested: gateStatus.congested },
      weatherFactor: weather.rainProbability < 30 ? 0.9 : 0.6,
    },
    enabled: true,
  });

  // Predictive Alerts Integration
  const { 
    activePredictiveAlerts, 
    acknowledgeAlert,
    convertToIncident: convertAlertToIncident,
    alertStatistics,
    isEvaluating 
  } = usePredictiveAlerts({
    forecasts,
    enabled: true,
    onIncidentCreated: (incidentId, alert) => {
      const newEntry: ActivityLogEntry = {
        id: `log-${Date.now()}`,
        type: 'alert',
        message: `Predictive alert converted to incident: ${alert.zoneName}`,
        timestamp: new Date(),
        icon: Zap
      };
      setActivityLog(prev => [newEntry, ...prev].slice(0, 10));
    },
  });

  // Gate Recommendations Integration
  const mockGateStates: GateState[] = useMemo(() => [
    { 
      gateId: 'G1', 
      gateName: 'Gate A - Main', 
      zoneId: 'z1',
      zoneName: 'Main Stage',
      status: 'open', 
      currentFlow: 450, 
      capacity: 500, 
      utilization: 90
    },
    { 
      gateId: 'G2', 
      gateName: 'Gate B - North', 
      zoneId: 'z2',
      zoneName: 'Food Court',
      status: 'open', 
      currentFlow: 380, 
      capacity: 600, 
      utilization: 63
    },
    { 
      gateId: 'G3', 
      gateName: 'Gate C - VIP', 
      zoneId: 'z1',
      zoneName: 'Main Stage',
      status: 'open', 
      currentFlow: 580, 
      capacity: 600, 
      utilization: 97
    },
    { 
      gateId: 'G4', 
      gateName: 'Gate D - East', 
      zoneId: 'z4',
      zoneName: 'Exhibition Hall',
      status: 'open', 
      currentFlow: 280, 
      capacity: 700, 
      utilization: 40
    },
    { 
      gateId: 'G5', 
      gateName: 'Gate E - South', 
      zoneId: 'z3',
      zoneName: 'Entrance Gate A',
      status: 'closed', 
      currentFlow: 0, 
      capacity: 500, 
      utilization: 0
    },
  ], []);

  const mockZoneConnections: ZoneConnection[] = useMemo(() => [
    { fromZoneId: 'z1', toZoneId: 'z2', gateId: 'G1', bidirectional: true },
    { fromZoneId: 'z2', toZoneId: 'z3', gateId: 'G2', bidirectional: true },
    { fromZoneId: 'z1', toZoneId: 'z4', gateId: 'G3', bidirectional: false },
    { fromZoneId: 'z4', toZoneId: 'z3', gateId: 'G4', bidirectional: true },
    { fromZoneId: 'z3', toZoneId: 'z1', gateId: 'G5', bidirectional: false },
  ], []);

  const { activeRecommendations } = useGateRecommendations({
    enabled: true,
    gateStates: mockGateStates,
    zoneConnections: mockZoneConnections,
    forecasts,
    predictiveAlerts: activePredictiveAlerts,
  });

  // Queue Predictions Integration
  const queueConfigs: QueueConfig[] = useMemo(() => [
    { id: 'RR-A', type: 'restroom', zoneId: 'z1', serviceRate: 2.5, maxQueueLength: 20 },
    { id: 'RR-B', type: 'restroom', zoneId: 'z2', serviceRate: 2.5, maxQueueLength: 20 },
    { id: 'FS-1', type: 'foodstall', zoneId: 'z2', serviceRate: 1.5, maxQueueLength: 30 },
    { id: 'FS-2', type: 'foodstall', zoneId: 'z3', serviceRate: 1.8, maxQueueLength: 25 },
  ], []);

  const queueZoneContext: ZoneContext = useMemo(() => ({
    adjacency: [
      { fromZone: 'z1', toZone: 'z2', distance: 50 },
      { fromZone: 'z2', toZone: 'z3', distance: 75 },
      { fromZone: 'z3', toZone: 'z4', distance: 60 },
    ]
  }), []);

  const { queuePredictions, highRiskQueues } = usePredictiveQueues({
    queueConfigs,
    zoneContext: queueZoneContext,
    enabled: true,
    updateInterval: 15000
  });

  // Update time every second
  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentTime(new Date());
    }, 1000);

    return () => clearInterval(interval);
  }, []);

  // Simulate new incidents every 30-60 seconds
  // TODO: Replace with WebSocket subscription to /ws/live-events
  useEffect(() => {
    const interval = setInterval(() => {
      if (Math.random() > 0.5 && incidents.length > 0) {
        const randomIncident = incidents[Math.floor(Math.random() * incidents.length)];
        const newEntry: ActivityLogEntry = {
          id: `log-${Date.now()}`,
          type: 'incident',
          message: `New ${randomIncident.severity} incident: ${randomIncident.type}`,
          timestamp: new Date(),
          icon: AlertTriangle
        };
        setActivityLog(prev => [newEntry, ...prev].slice(0, 10));
      }
    }, 40000);

    return () => clearInterval(interval);
  }, [incidents]);

  const selectedIncident = incidents.find(i => i.id === selectedIncidentId);

  // Sort incidents by severity
  const sortedIncidents = useMemo(() => {
    return [...incidents]
      .filter(i => i.status !== 'resolved')
      .sort((a, b) => {
        const severityOrder = { critical: 0, high: 1, medium: 2, low: 3, info: 4 };
        return severityOrder[a.severity] - severityOrder[b.severity];
      });
  }, [incidents]);

  // Map markers - filtered based on mapFilter
  const mapMarkers = useMemo(() => {
    const incidentMarkers = incidents
      .filter(i => i.status !== 'resolved')
      .map(incident => ({
        id: incident.id,
        position: percentageToLatLng(incident.x, incident.y),
        label: incident.type,
        color: incident.severity === 'critical' ? 'red' :
               incident.severity === 'high' ? 'orange' :
               incident.severity === 'medium' ? 'yellow' : 'blue',
        tooltip: `${incident.type} - ${incident.severity.toUpperCase()}`
      }));

    const teamMarkers = teams.map(team => ({
      id: team.id,
      position: team.position,
      label: team.name,
      color: team.type === 'medical' ? 'pink' :
             team.type === 'security' ? 'blue' : 'green',
      tooltip: `${team.name} - ${team.status.toUpperCase()}`
    }));

    // Filter based on active filter
    if (mapFilter === 'incidents') {
      return incidentMarkers;
    } else if (mapFilter === 'teams') {
      return teamMarkers;
    } else if (mapFilter === 'density') {
      return []; // No markers for density view, only overlays
    }
    
    return [...incidentMarkers, ...teamMarkers]; // 'all' filter
  }, [incidents, teams, mapFilter]);

  const handleIncidentClick = (incidentId: string) => {
    const incident = incidents.find(i => i.id === incidentId);
    if (incident) {
      // Navigate to Alerts Center to view full incident details
      if (setCurrentView) {
        setCurrentView('alerts');
      }
      
      const newEntry: ActivityLogEntry = {
        id: `log-${Date.now()}`,
        type: 'incident',
        message: `Navigated to Alerts: ${incident.type} at ${incident.location}`,
        timestamp: new Date(),
        icon: Navigation
      };
      setActivityLog(prev => [newEntry, ...prev].slice(0, 10));
    }
  };

  const handleQuickAction = (action: string, route: string) => {
    // Navigate to the control module
    if (setCurrentView) {
      setCurrentView(route as any);
    }
    
    const newEntry: ActivityLogEntry = {
      id: `log-${Date.now()}`,
      type: 'alert',
      message: `Navigated to ${action}`,
      timestamp: new Date(),
      icon: Navigation
    };
    setActivityLog(prev => [newEntry, ...prev].slice(0, 10));
  };

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case 'critical': return 'bg-red-100 text-red-700 border-red-200';
      case 'high': return 'bg-orange-100 text-orange-700 border-orange-200';
      case 'medium': return 'bg-yellow-100 text-yellow-700 border-yellow-200';
      case 'low': return 'bg-blue-100 text-blue-700 border-blue-200';
      default: return 'bg-slate-100 text-slate-700 border-slate-200';
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50/20 to-indigo-50/20">
      {/* 1️⃣ Header Section - Sticky */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-20 shadow-sm">
        <div className="px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <button 
                onClick={onBack}
                className="p-2 hover:bg-slate-100 rounded-full transition-colors"
              >
                <ArrowLeft className="w-6 h-6 text-slate-600" />
              </button>
              <div className="flex items-center gap-4">
                <div className="p-2 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-xl">
                  <Activity className="w-6 h-6 text-white" />
                </div>
                <div>
                  <div className="flex items-center gap-3">
                    <h1 className="text-2xl font-bold text-slate-900">Live Monitoring</h1>
                    <span className="bg-red-100 text-red-600 text-xs font-bold px-3 py-1 rounded-full flex items-center gap-1.5 border border-red-200">
                      <span className="w-2 h-2 bg-red-600 rounded-full animate-ping"></span>
                      LIVE
                    </span>
                  </div>
                  <p className="text-sm text-slate-500">Observe live conditions, incidents, and teams. Take action via dedicated control modules.</p>
                </div>
              </div>
            </div>
            <div className="flex items-center gap-4">
              {/* Gate Recommendations Indicator */}
              {activeRecommendations.length > 0 && (
                <button
                  onClick={() => setCurrentView?.('gate-control')}
                  className="flex items-center gap-2 bg-gradient-to-r from-orange-50 to-amber-50 px-4 py-2 rounded-lg border-2 border-orange-300 hover:border-orange-400 transition-all shadow-md hover:shadow-lg group"
                  title="View AI gate recommendations"
                >
                  <div className="relative">
                    <Sparkles className="w-4 h-4 text-orange-600 group-hover:scale-110 transition-transform" />
                    <span className="absolute -top-1 -right-1 w-3 h-3 bg-orange-500 rounded-full animate-ping"></span>
                  </div>
                  <div className="flex flex-col items-start">
                    <span className="text-xs font-semibold text-orange-700">AI Gate Recommendations</span>
                    <span className="text-xs text-orange-600">{activeRecommendations.length} active</span>
                  </div>
                  <ChevronRight className="w-4 h-4 text-orange-600" />
                </button>
              )}
              <div className="flex items-center gap-2 bg-emerald-50 px-4 py-2 rounded-lg border border-emerald-200">
                <div className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse"></div>
                <span className="text-sm font-semibold text-emerald-700">Live Feed Active</span>
              </div>
              <div className="flex items-center gap-2 text-sm text-slate-600 bg-slate-100 px-4 py-2 rounded-lg">
                <Clock className="w-4 h-4" />
                <span className="font-mono font-semibold">
                  {currentTime.toLocaleTimeString()}
                </span>
              </div>
            </div>
          </div>
        </div>
      </header>

      <div className="max-w-[1600px] mx-auto px-6 py-6">
        {/* 2️⃣ Live Status KPI Row */}
        <div className="grid grid-cols-1 md:grid-cols-5 gap-4 mb-6">
          <div className="bg-white rounded-xl border-2 border-red-200 p-4 shadow-sm hover:shadow-md transition-all">
            <div className="flex items-center gap-3 mb-2">
              <div className="p-2 bg-red-100 rounded-lg">
                <AlertTriangle className="w-5 h-5 text-red-600" />
              </div>
              <span className="text-sm text-slate-600 font-semibold">Critical Incidents</span>
            </div>
            <p className="text-4xl font-bold text-red-600">{kpis.criticalIncidents}</p>
          </div>

          <div className="bg-white rounded-xl border-2 border-amber-200 p-4 shadow-sm hover:shadow-md transition-all">
            <div className="flex items-center gap-3 mb-2">
              <div className="p-2 bg-amber-100 rounded-lg">
                <Flame className="w-5 h-5 text-amber-600" />
              </div>
              <span className="text-sm text-slate-600 font-semibold">Warnings</span>
            </div>
            <p className="text-4xl font-bold text-amber-600">{kpis.warnings}</p>
          </div>

          <div className="bg-white rounded-xl border-2 border-emerald-200 p-4 shadow-sm hover:shadow-md transition-all">
            <div className="flex items-center gap-3 mb-2">
              <div className="p-2 bg-emerald-100 rounded-lg">
                <CheckCircle2 className="w-5 h-5 text-emerald-600" />
              </div>
              <span className="text-sm text-slate-600 font-semibold">Safe Zones</span>
            </div>
            <p className="text-4xl font-bold text-emerald-600">{kpis.safeZones}</p>
          </div>

          <div className="bg-white rounded-xl border-2 border-blue-200 p-4 shadow-sm hover:shadow-md transition-all">
            <div className="flex items-center gap-3 mb-2">
              <div className="p-2 bg-blue-100 rounded-lg">
                <Users className="w-5 h-5 text-blue-600" />
              </div>
              <span className="text-sm text-slate-600 font-semibold">Attendance</span>
            </div>
            <p className="text-4xl font-bold text-blue-600">{kpis.currentAttendance.toLocaleString()}</p>
            <p className="text-xs text-slate-500 mt-1">Live count • updates every 5s</p>
          </div>

          <div className="bg-white rounded-xl border-2 border-purple-200 p-4 shadow-sm hover:shadow-md transition-all" title="Teams currently deployed or on standby">
            <div className="flex items-center gap-3 mb-2">
              <div className="p-2 bg-purple-100 rounded-lg">
                <Ambulance className="w-5 h-5 text-purple-600" />
              </div>
              <span className="text-sm text-slate-600 font-semibold">Active Teams</span>
            </div>
            <p className="text-4xl font-bold text-purple-600">{kpis.activeTeams}</p>
            <p className="text-xs text-slate-500 mt-1">Deployed or on standby</p>
          </div>
        </div>

        {/* Queue Pressure Alert Banner */}
        {highRiskQueues.length > 0 && (
          <div className="mb-6">
            {highRiskQueues.map(queue => {
              const queueName = getQueueDisplayName(queue.queueId, queueConfigs.find(c => c.id === queue.queueId)?.type || 'queue');
              const alertMessage = getQueueAlertMessage(queue, queueName);
              
              return (
                <div
                  key={queue.queueId}
                  className="bg-gradient-to-r from-red-50 to-orange-50 border-2 border-red-300 rounded-xl p-4 mb-3 shadow-md"
                >
                  <div className="flex items-start justify-between">
                    <div className="flex items-start gap-3">
                      <div className="p-2 bg-red-100 rounded-lg mt-0.5">
                        <AlertTriangle className="w-5 h-5 text-red-600" />
                      </div>
                      <div>
                        <div className="flex items-center gap-2 mb-1">
                          <h3 className="text-sm font-bold text-red-900">High Queue Pressure Detected</h3>
                          <span className="px-2 py-0.5 bg-red-600 text-white text-xs font-bold rounded-full">
                            URGENT
                          </span>
                        </div>
                        <p className="text-sm text-red-800 mb-2">
                          {alertMessage || `${queueName} experiencing high congestion risk`}
                        </p>
                        <div className="flex items-center gap-4 text-xs text-red-700">
                          <span>Wait Time: ~{Math.round(queue.predictedWaitTime)} min</span>
                          <span>•</span>
                          <span>Queue Length: {queue.queueLengthEstimate} people</span>
                          <span>•</span>
                          <span>Zone: {queue.zoneId}</span>
                        </div>
                        {queue.alternativeQueues.length > 0 && (
                          <div className="mt-2 p-2 bg-white/60 rounded border border-red-200">
                            <p className="text-xs text-red-700">
                              <span className="font-semibold">Suggested Alternative:</span> {queue.alternativeQueues[0].queueId} (~{Math.round(queue.alternativeQueues[0].predictedWaitTime)} min)
                            </p>
                          </div>
                        )}
                      </div>
                    </div>
                    <button
                      onClick={() => handleQuickAction('Queue Management', 'heatmap')}
                      className="flex items-center gap-2 px-3 py-1.5 bg-red-600 hover:bg-red-700 text-white text-xs font-medium rounded-lg transition-colors"
                    >
                      View Details
                      <ChevronRight className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left Column: Map + Quick Actions */}
          <div className="lg:col-span-2 space-y-6">
            {/* 3️⃣ Central Live Map */}
            <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
              <div className="bg-gradient-to-r from-blue-600 to-indigo-600 px-6 py-3 flex justify-between items-center">
                <div className="flex items-center gap-2">
                  <MapPin className="w-5 h-5 text-white" />
                  <div>
                    <h2 className="text-lg font-bold text-white">Live Venue Map</h2>
                    <p className="text-xs text-blue-100">
                      {mapFilter === 'all' && 'Showing all markers - Click to filter'}
                      {mapFilter === 'incidents' && 'Showing incidents colored by severity'}
                      {mapFilter === 'teams' && 'Showing team positions and status'}
                      {mapFilter === 'density' && 'Showing crowd density zones'}
                    </p>
                  </div>
                </div>
                <div className="flex gap-2 text-xs">
                  <button
                    onClick={() => setMapFilter(mapFilter === 'incidents' ? 'all' : 'incidents')}
                    className={`px-3 py-1.5 rounded transition-all ${
                      mapFilter === 'incidents'
                        ? 'bg-red-500 text-white shadow-lg'
                        : 'bg-white/20 text-white hover:bg-white/30'
                    }`}
                  >
                    <span className="flex items-center gap-1.5">
                      <AlertTriangle className="w-3.5 h-3.5" />
                      Incidents
                    </span>
                  </button>
                  <button
                    onClick={() => setMapFilter(mapFilter === 'teams' ? 'all' : 'teams')}
                    className={`px-3 py-1.5 rounded transition-all ${
                      mapFilter === 'teams'
                        ? 'bg-blue-500 text-white shadow-lg'
                        : 'bg-white/20 text-white hover:bg-white/30'
                    }`}
                  >
                    <span className="flex items-center gap-1.5">
                      <Users className="w-3.5 h-3.5" />
                      Teams
                    </span>
                  </button>
                  <button
                    onClick={() => setMapFilter(mapFilter === 'density' ? 'all' : 'density')}
                    className={`px-3 py-1.5 rounded transition-all ${
                      mapFilter === 'density'
                        ? 'bg-amber-500 text-white shadow-lg'
                        : 'bg-white/20 text-white hover:bg-white/30'
                    }`}
                  >
                    <span className="flex items-center gap-1.5">
                      <Activity className="w-3.5 h-3.5" />
                      Density
                    </span>
                  </button>
                </div>
              </div>
              <div className="h-[500px] relative">
                <LeafletMap 
                  markers={mapMarkers}
                  zoom={15}
                  onMarkerClick={handleIncidentClick}
                  height="500px"
                />
                
                {/* Density Overlays - Only shown when density filter is active */}
                {mapFilter === 'density' && (
                  <>
                    {/* Main Stage - HIGH density */}
                    <div
                      style={{
                        position: "absolute",
                        top: "25%",
                        left: "45%",
                        width: "150px",
                        height: "150px",
                        backgroundColor: "rgba(220, 38, 38, 0.5)",
                        borderRadius: "50%",
                        filter: "blur(50px)",
                        zIndex: 1000,
                        pointerEvents: "none",
                      }}
                    />
                    <div
                      style={{
                        position: "absolute",
                        top: "27%",
                        left: "47%",
                        zIndex: 1001,
                        pointerEvents: "none",
                      }}
                      className="bg-white rounded-xl p-3 shadow-xl border-2 border-red-300"
                    >
                      <p className="text-xs text-slate-900 font-bold mb-1">Main Stage</p>
                      <div className="flex items-center gap-2">
                        <div className="w-2 h-2 bg-red-600 rounded-full"></div>
                        <span className="text-xs text-red-700 font-semibold">HIGH: 90%</span>
                      </div>
                      <p className="text-[10px] text-slate-600 mt-1">5040/5000</p>
                    </div>

                    {/* Food Court - MEDIUM density */}
                    <div
                      style={{
                        position: "absolute",
                        top: "55%",
                        left: "25%",
                        width: "120px",
                        height: "120px",
                        backgroundColor: "rgba(245, 158, 11, 0.4)",
                        borderRadius: "50%",
                        filter: "blur(40px)",
                        zIndex: 1000,
                        pointerEvents: "none",
                      }}
                    />
                    <div
                      style={{
                        position: "absolute",
                        top: "57%",
                        left: "26%",
                        zIndex: 1001,
                        pointerEvents: "none",
                      }}
                      className="bg-white rounded-xl p-3 shadow-xl border-2 border-amber-300"
                    >
                      <p className="text-xs text-slate-900 font-bold mb-1">Food Court</p>
                      <div className="flex items-center gap-2">
                        <div className="w-2 h-2 bg-amber-600 rounded-full"></div>
                        <span className="text-xs text-amber-700 font-semibold">MEDIUM: 75%</span>
                      </div>
                      <p className="text-[10px] text-slate-600 mt-1">1900/2000</p>
                    </div>

                    {/* Exhibition Hall - LOW density */}
                    <div
                      style={{
                        position: "absolute",
                        bottom: "25%",
                        right: "30%",
                        width: "100px",
                        height: "100px",
                        backgroundColor: "rgba(34, 197, 94, 0.3)",
                        borderRadius: "50%",
                        filter: "blur(35px)",
                        zIndex: 1000,
                        pointerEvents: "none",
                      }}
                    />
                    <div
                      style={{
                        position: "absolute",
                        bottom: "27%",
                        right: "31%",
                        zIndex: 1001,
                        pointerEvents: "none",
                      }}
                      className="bg-white rounded-xl p-3 shadow-xl border-2 border-green-300"
                    >
                      <p className="text-xs text-slate-900 font-bold mb-1">Exhibition Hall</p>
                      <div className="flex items-center gap-2">
                        <div className="w-2 h-2 bg-green-600 rounded-full"></div>
                        <span className="text-xs text-green-700 font-semibold">LOW: 42%</span>
                      </div>
                      <p className="text-[10px] text-slate-600 mt-1">1470/1500</p>
                    </div>

                    {/* Entrance A - MEDIUM density */}
                    <div
                      style={{
                        position: "absolute",
                        top: "35%",
                        right: "20%",
                        width: "90px",
                        height: "90px",
                        backgroundColor: "rgba(251, 191, 36, 0.35)",
                        borderRadius: "50%",
                        filter: "blur(30px)",
                        zIndex: 1000,
                        pointerEvents: "none",
                      }}
                    />
                    <div
                      style={{
                        position: "absolute",
                        top: "37%",
                        right: "20%",
                        zIndex: 1001,
                        pointerEvents: "none",
                      }}
                      className="bg-white rounded-xl p-3 shadow-xl border-2 border-yellow-300"
                    >
                      <p className="text-xs text-slate-900 font-bold mb-1">Entrance A</p>
                      <div className="flex items-center gap-2">
                        <div className="w-2 h-2 bg-yellow-600 rounded-full"></div>
                        <span className="text-xs text-yellow-700 font-semibold">MEDIUM: 64%</span>
                      </div>
                      <p className="text-[10px] text-slate-600 mt-1">960/1200</p>
                    </div>

                    {/* Legend for density view */}
                    <div
                      style={{
                        position: "absolute",
                        bottom: "16px",
                        left: "16px",
                        zIndex: 1001,
                        pointerEvents: "none",
                      }}
                      className="bg-white rounded-xl p-4 shadow-xl border border-slate-200"
                    >
                      <p className="text-xs text-slate-900 font-bold mb-3">Crowd Density Levels</p>
                      <div className="space-y-2">
                        <div className="flex items-center gap-2">
                          <div className="w-3 h-3 bg-red-500 rounded-full"></div>
                          <span className="text-xs text-slate-700">HIGH (80-100%)</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <div className="w-3 h-3 bg-amber-500 rounded-full"></div>
                          <span className="text-xs text-slate-700">MEDIUM (50-79%)</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <div className="w-3 h-3 bg-green-500 rounded-full"></div>
                          <span className="text-xs text-slate-700">LOW (0-49%)</span>
                        </div>
                      </div>
                    </div>
                  </>
                )}
              </div>
            </div>

            {/* 5️⃣ Quick Live Actions */}
            <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
              <div className="bg-gradient-to-r from-indigo-600 to-purple-600 px-6 py-3">
                <h2 className="text-lg font-bold text-white flex items-center gap-2">
                  <TrendingUp className="w-5 h-5" />
                  Quick Actions
                </h2>
              </div>
              <div className="p-4 grid grid-cols-2 md:grid-cols-3 gap-3">
                <button
                  onClick={() => handleQuickAction('Incident Center', 'alerts')}
                  className="p-4 bg-gradient-to-br from-red-50 to-orange-50 border-2 border-red-200 rounded-xl hover:shadow-lg transition-all group"
                >
                  <Bell className="w-6 h-6 text-red-600 mb-2" />
                  <p className="text-sm font-bold text-slate-900">Incident Center</p>
                  <ChevronRight className="w-4 h-4 text-slate-400 opacity-0 group-hover:opacity-100 transition-opacity" />
                </button>

                <button
                  onClick={() => handleQuickAction('Dispatch Center', 'dispatch-center')}
                  className="p-4 bg-gradient-to-br from-blue-50 to-indigo-50 border-2 border-blue-200 rounded-xl hover:shadow-lg transition-all group"
                >
                  <Radio className="w-6 h-6 text-blue-600 mb-2" />
                  <p className="text-sm font-bold text-slate-900">Dispatch Center</p>
                  <ChevronRight className="w-4 h-4 text-slate-400 opacity-0 group-hover:opacity-100 transition-opacity" />
                </button>

                <button
                  onClick={() => handleQuickAction('Heatmap View', 'live-heatmap')}
                  className="p-4 bg-gradient-to-br from-amber-50 to-yellow-50 border-2 border-amber-200 rounded-xl hover:shadow-lg transition-all group"
                >
                  <Flame className="w-6 h-6 text-amber-600 mb-2" />
                  <p className="text-sm font-bold text-slate-900">Heatmap View</p>
                  <ChevronRight className="w-4 h-4 text-slate-400 opacity-0 group-hover:opacity-100 transition-opacity" />
                </button>

                <button
                  onClick={() => handleQuickAction('Gate Control', 'gate-control')}
                  className="p-4 bg-gradient-to-br from-emerald-50 to-teal-50 border-2 border-emerald-200 rounded-xl hover:shadow-lg transition-all group"
                >
                  <DoorOpen className="w-6 h-6 text-emerald-600 mb-2" />
                  <p className="text-sm font-bold text-slate-900">Gate Control</p>
                  <ChevronRight className="w-4 h-4 text-slate-400 opacity-0 group-hover:opacity-100 transition-opacity" />
                </button>

                <button
                  onClick={() => handleQuickAction('Digital Twin Live', 'digital-twin-live')}
                  className="p-4 bg-gradient-to-br from-purple-50 to-pink-50 border-2 border-purple-200 rounded-xl hover:shadow-lg transition-all group"
                >
                  <Boxes className="w-6 h-6 text-purple-600 mb-2" />
                  <p className="text-sm font-bold text-slate-900">Digital Twin</p>
                  <ChevronRight className="w-4 h-4 text-slate-400 opacity-0 group-hover:opacity-100 transition-opacity" />
                </button>

                <button
                  onClick={() => handleQuickAction('AI Command', 'ai-command')}
                  className="p-4 bg-gradient-to-br from-indigo-50 to-blue-50 border-2 border-indigo-200 rounded-xl hover:shadow-lg transition-all group"
                >
                  <Shield className="w-6 h-6 text-indigo-600 mb-2" />
                  <p className="text-sm font-bold text-slate-900">AI Command</p>
                  <ChevronRight className="w-4 h-4 text-slate-400 opacity-0 group-hover:opacity-100 transition-opacity" />
                </button>
              </div>
            </div>

            {/* Team Status Breakdown */}
            <div className="grid grid-cols-3 gap-4">
              <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-4">
                <div className="flex items-center gap-2 mb-3">
                  <div className="p-2 bg-red-100 rounded-lg">
                    <Ambulance className="w-4 h-4 text-red-600" />
                  </div>
                  <span className="text-sm font-bold text-slate-900">Medical Teams</span>
                </div>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="text-2xl font-bold text-emerald-600">{teamBreakdown.medical.active}</span>
                    <span className="text-xs text-slate-500">Active</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-2xl font-bold text-slate-400">{teamBreakdown.medical.idle}</span>
                    <span className="text-xs text-slate-500">Idle</span>
                  </div>
                </div>
              </div>

              <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-4">
                <div className="flex items-center gap-2 mb-3">
                  <div className="p-2 bg-blue-100 rounded-lg">
                    <Shield className="w-4 h-4 text-blue-600" />
                  </div>
                  <span className="text-sm font-bold text-slate-900">Security Teams</span>
                </div>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="text-2xl font-bold text-emerald-600">{teamBreakdown.security.active}</span>
                    <span className="text-xs text-slate-500">Active</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-2xl font-bold text-slate-400">{teamBreakdown.security.idle}</span>
                    <span className="text-xs text-slate-500">Idle</span>
                  </div>
                </div>
              </div>

              <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-4">
                <div className="flex items-center gap-2 mb-3">
                  <div className="p-2 bg-purple-100 rounded-lg">
                    <UserCheck className="w-4 h-4 text-purple-600" />
                  </div>
                  <span className="text-sm font-bold text-slate-900">Volunteers</span>
                </div>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="text-2xl font-bold text-emerald-600">{teamBreakdown.volunteers.active}</span>
                    <span className="text-xs text-slate-500">Active</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Gate Status & Attendance Analytics */}
            <div className="grid grid-cols-2 gap-4">
              <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-4">
                <div className="flex items-center gap-2 mb-3">
                  <div className="p-2 bg-indigo-100 rounded-lg">
                    <DoorOpen className="w-4 h-4 text-indigo-600" />
                  </div>
                  <span className="text-sm font-bold text-slate-900">Gate Status Overview</span>
                </div>
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-slate-600">🔴 Closed</span>
                    <span className="text-lg font-bold text-red-600">{gateStatus.closed}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-slate-600">🟠 Congested</span>
                    <span className="text-lg font-bold text-amber-600">{gateStatus.congested}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-slate-600">🟢 Normal</span>
                    <span className="text-lg font-bold text-emerald-600">{gateStatus.normal}</span>
                  </div>
                </div>
              </div>

              <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-4">
                <div className="flex items-center gap-2 mb-3">
                  <div className="p-2 bg-blue-100 rounded-lg">
                    <TrendingUp className="w-4 h-4 text-blue-600" />
                  </div>
                  <span className="text-sm font-bold text-slate-900">Attendance Analytics</span>
                </div>
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-slate-600">Current</span>
                    <span className="text-lg font-bold text-blue-600">{kpis.currentAttendance.toLocaleString()}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1">
                      <ArrowUp className="w-3 h-3 text-emerald-600" />
                      <span className="text-xs text-slate-600">Inflow</span>
                    </div>
                    <span className="text-lg font-bold text-emerald-600">+{attendanceFlow.inflow}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1">
                      <ArrowDown className="w-3 h-3 text-red-600" />
                      <span className="text-xs text-slate-600">Outflow</span>
                    </div>
                    <span className="text-lg font-bold text-red-600">{attendanceFlow.outflow}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Right Column: Predictive Alerts + Incident Feed + Weather + Activity Log */}
          <div className="space-y-6">
            {/* 🔮 Predictive Alerts Panel */}
            {activePredictiveAlerts.length > 0 && (
              <div className="bg-white rounded-xl shadow-sm border-2 border-orange-300 overflow-hidden">
                <div className="bg-gradient-to-r from-orange-500 to-amber-500 px-6 py-3 flex justify-between items-center">
                  <div className="flex items-center gap-2">
                    <Zap className="w-5 h-5 text-white" />
                    <h2 className="text-lg font-bold text-white">Predictive Alerts</h2>
                    <span className="bg-white/30 px-2 py-0.5 rounded-full text-xs text-white font-bold">
                      AI-POWERED
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    {isEvaluating && (
                      <div className="w-2 h-2 bg-white rounded-full animate-pulse" />
                    )}
                    <span className="bg-white/20 px-3 py-1 rounded-full text-xs text-white font-bold">
                      {activePredictiveAlerts.length} Active
                    </span>
                  </div>
                </div>
                <div className="max-h-[280px] overflow-y-auto p-4 space-y-3 bg-gradient-to-br from-orange-50/50 to-amber-50/30">
                  {activePredictiveAlerts.slice(0, 4).map((alert) => {
                    const getSeverityStyle = (severity: string) => {
                      switch (severity) {
                        case 'CRITICAL':
                          return 'border-red-500 bg-red-50/80';
                        case 'HIGH':
                          return 'border-orange-500 bg-orange-50/80';
                        default:
                          return 'border-amber-400 bg-amber-50/80';
                      }
                    };

                    const getSeverityBadge = (severity: string) => {
                      switch (severity) {
                        case 'CRITICAL':
                          return 'bg-red-100 text-red-700 border-red-200';
                        case 'HIGH':
                          return 'bg-orange-100 text-orange-700 border-orange-200';
                        default:
                          return 'bg-amber-100 text-amber-700 border-amber-200';
                      }
                    };

                    return (
                      <div
                        key={alert.id}
                        className={`p-3 rounded-lg border-2 border-dashed transition-all hover:shadow-md ${getSeverityStyle(alert.severity)}`}
                      >
                        <div className="flex items-start justify-between gap-2 mb-2">
                          <div className="flex-1">
                            <div className="flex items-center gap-2 mb-1 flex-wrap">
                              <span className={`text-[10px] px-2 py-1 rounded-md border font-bold uppercase ${getSeverityBadge(alert.severity)}`}>
                                {alert.severity}
                              </span>
                              <span className="text-xs text-slate-600 flex items-center gap-1">
                                <Timer className="w-3 h-3" />
                                in {alert.predictedTime} min
                              </span>
                              <span className="text-xs text-slate-600">
                                {alert.confidenceScore}% confidence
                              </span>
                            </div>
                            <h4 className="font-bold text-sm text-slate-900 flex items-center gap-1">
                              <Zap className="w-3 h-3 text-orange-600" />
                              {alert.zoneName}
                            </h4>
                            <p className="text-xs text-slate-600 mt-1">
                              Predicted density: <strong>{alert.predictedDensity.toFixed(1)} ppl/m²</strong>
                            </p>
                          </div>
                        </div>

                        {alert.potentialOutcome && (
                          <div className="bg-white/60 rounded px-2 py-1.5 mb-2">
                            <p className="text-xs text-slate-700 italic">
                              ⚠️ {alert.potentialOutcome}
                            </p>
                          </div>
                        )}

                        <div className="flex items-center gap-2 mt-2">
                          {alert.status === 'active' && (
                            <button
                              onClick={() => acknowledgeAlert(alert.id)}
                              className="text-xs px-3 py-1 bg-blue-500 hover:bg-blue-600 text-white rounded transition-colors font-medium"
                            >
                              Acknowledge
                            </button>
                          )}
                          {alert.status === 'acknowledged' && (
                            <span className="text-xs px-2 py-1 bg-blue-100 text-blue-700 rounded font-medium">
                              ✓ Acknowledged
                            </span>
                          )}
                          <button
                            onClick={() => setCurrentView && setCurrentView('live-heatmap')}
                            className="text-xs px-3 py-1 bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 rounded transition-colors font-medium"
                          >
                            View Zone
                          </button>
                          {alert.severity === 'CRITICAL' && (
                            <button
                              onClick={async () => {
                                if (confirm(`Convert this alert to an incident for ${alert.zoneName}?`)) {
                                  await convertAlertToIncident(alert.id);
                                }
                              }}
                              className="text-xs px-3 py-1 bg-red-500 hover:bg-red-600 text-white rounded transition-colors font-medium ml-auto"
                            >
                              Convert to Incident
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                  {activePredictiveAlerts.length > 4 && (
                    <button
                      onClick={() => setCurrentView && setCurrentView('alerts')}
                      className="w-full text-xs text-orange-700 hover:text-orange-800 font-medium py-2 text-center"
                    >
                      View all {activePredictiveAlerts.length} alerts →
                    </button>
                  )}
                </div>
              </div>
            )}

            {/* 4️⃣ Live Incident Feed */}
            <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
              <div className="bg-gradient-to-r from-red-600 to-orange-600 px-6 py-3 flex justify-between items-center">
                <div className="flex items-center gap-2">
                  <AlertTriangle className="w-5 h-5 text-white" />
                  <h2 className="text-lg font-bold text-white">Live Incidents</h2>
                </div>
                <span className="bg-white/20 px-3 py-1 rounded-full text-xs text-white font-bold">
                  {sortedIncidents.length} Active
                </span>
              </div>
              <div className="h-[400px] overflow-y-auto p-4 space-y-3">
                {sortedIncidents.length === 0 && (
                  <div className="text-center py-8 text-slate-500">
                    <CheckCircle2 className="w-12 h-12 mx-auto mb-2 text-emerald-400" />
                    <p className="text-sm font-semibold">No active incidents</p>
                    <p className="text-xs">All clear at this moment</p>
                  </div>
                )}
                {sortedIncidents.map((incident, idx) => {
                  // Add severity group headers
                  const prevIncident = sortedIncidents[idx - 1];
                  const showGroupHeader = !prevIncident || prevIncident.severity !== incident.severity;
                  const groupLabel = incident.severity === 'critical' ? '🔴 Critical Incidents' :
                                     incident.severity === 'high' ? '🟠 High Priority' :
                                     incident.severity === 'medium' ? '🟡 Medium Priority' : '🟢 Low Priority';
                  
                  return (
                    <React.Fragment key={incident.id}>
                      {showGroupHeader && (
                        <div className="pt-3 pb-2 -mx-4 px-4 border-t border-slate-200 first:border-t-0 first:pt-0">
                          <h4 className="text-xs font-bold text-slate-600 uppercase tracking-wide">{groupLabel}</h4>
                        </div>
                      )}
                      <div 
                        onClick={() => handleIncidentClick(incident.id)}
                    className={`p-3 rounded-lg border transition-all cursor-pointer hover:shadow-md ${
                      selectedIncidentId === incident.id
                        ? 'border-indigo-500 bg-indigo-50 ring-2 ring-indigo-500/30'
                        : 'border-slate-200 hover:border-indigo-300'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2 mb-2">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          <span className={`text-[10px] px-2 py-1 rounded-md border font-bold uppercase ${getSeverityColor(incident.severity)}`}>
                            {incident.severity}
                          </span>
                          <span className="text-xs text-slate-500">
                            {new Date(incident.timestamp).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
                          </span>
                        </div>
                        <h4 className="font-bold text-sm text-slate-900">{incident.type}</h4>
                        <div className="flex items-center gap-1 text-xs text-slate-600 mt-1">
                          <MapPin className="w-3 h-3" />
                          <span>{incident.location}</span>
                        </div>
                      </div>
                      <ChevronRight className="w-4 h-4 text-slate-400" />
                    </div>
                    <span className={`text-xs px-2 py-1 rounded-full ${
                      incident.status === 'active' ? 'bg-red-100 text-red-700' :
                      incident.status === 'in-progress' ? 'bg-blue-100 text-blue-700' :
                      'bg-emerald-100 text-emerald-700'
                    }`}>
                      {incident.status.replace('-', ' ')}
                    </span>
                  </div>
                    </React.Fragment>
                  );
                })}
              </div>
            </div>

            {/* Weather Conditions */}
            <div className="bg-gradient-to-br from-blue-50 to-indigo-50 rounded-xl shadow-sm border border-blue-200 p-4 mb-4">
              <div className="flex items-center gap-3">
                <div className="p-3 bg-white rounded-xl shadow-sm">
                  <Cloud className="w-8 h-8 text-blue-600" />
                </div>
                <div className="flex-1">
                  <h3 className="text-sm font-bold text-slate-900">Weather Conditions</h3>
                  <p className="text-xl font-bold text-blue-900">{weather.condition}</p>
                </div>
                <div className="text-right">
                  <div className="flex items-center gap-2">
                    <span className="text-3xl font-bold text-blue-900">{weather.temperature}°F</span>
                  </div>
                  <div className="flex items-center gap-1 text-sm text-slate-600 mt-1">
                    <CloudRain className="w-4 h-4" />
                    <span>{weather.rainProbability}% rain probability</span>
                  </div>
                </div>
              </div>
            </div>

            {/* AI Crowd Forecast Warnings */}
            {forecasts && forecasts.warnings.length > 0 && (
              <div className="bg-gradient-to-br from-orange-50 to-red-50 rounded-xl shadow-sm border-2 border-orange-300 p-4 mb-4">
                <div className="flex items-center gap-2 mb-3">
                  <div className="p-2 bg-white rounded-lg shadow-sm">
                    <Zap className="w-5 h-5 text-orange-600" />
                  </div>
                  <div className="flex-1">
                    <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                      AI Crowd Forecast
                      <span className="bg-orange-100 text-orange-700 text-[10px] font-bold px-2 py-0.5 rounded-full">
                        PREDICTIVE
                      </span>
                    </h3>
                  </div>
                  {isForecasting && (
                    <div className="w-2 h-2 bg-orange-500 rounded-full animate-pulse"></div>
                  )}
                </div>
                <div className="space-y-2 max-h-[200px] overflow-y-auto">
                  {forecasts.warnings.slice(0, 3).map((warning) => (
                    <div 
                      key={warning.id}
                      className={`p-3 rounded-lg border-l-4 ${
                        warning.severity === 'critical' 
                          ? 'bg-red-50 border-red-500' 
                          : warning.severity === 'warning'
                          ? 'bg-orange-50 border-orange-500'
                          : 'bg-blue-50 border-blue-500'
                      }`}
                    >
                      <div className="flex items-start gap-2">
                        <AlertTriangle className={`w-4 h-4 mt-0.5 flex-shrink-0 ${
                          warning.severity === 'critical' ? 'text-red-600' : 'text-orange-600'
                        }`} />
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-1">
                            <span className={`text-[10px] px-2 py-0.5 rounded-md font-bold uppercase ${
                              warning.severity === 'critical' 
                                ? 'bg-red-100 text-red-700' 
                                : 'bg-orange-100 text-orange-700'
                            }`}>
                              {warning.severity}
                            </span>
                            <div className="flex items-center gap-1 text-[10px] text-slate-600">
                              <Timer className="w-3 h-3" />
                              <span>{warning.timeToImpact} min</span>
                            </div>
                          </div>
                          <p className="text-xs font-semibold text-slate-900 mb-1">
                            {warning.message}
                          </p>
                          {warning.recommendedAction && (
                            <p className="text-[10px] text-slate-600 italic">
                              → {warning.recommendedAction}
                            </p>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
                {lastUpdated && (
                  <p className="text-[10px] text-slate-500 mt-2 text-right">
                    Updated {lastUpdated.toLocaleTimeString()}
                  </p>
                )}
              </div>
            )}

            {/* 6️⃣ Live Activity Log */}
            <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
              <div className="bg-gradient-to-r from-slate-700 to-slate-900 px-6 py-3">
                <h2 className="text-lg font-bold text-white flex items-center gap-2">
                  <Activity className="w-5 h-5" />
                  Activity Log
                </h2>
              </div>
              <div className="h-[300px] overflow-y-auto p-4 space-y-2">
                {activityLog.map(entry => {
                  const Icon = entry.icon;
                  return (
                    <div 
                      key={entry.id}
                      className="flex items-start gap-3 p-2 rounded-lg hover:bg-slate-50 transition-colors"
                    >
                      <div className="p-1.5 bg-slate-100 rounded-lg mt-0.5">
                        <Icon className="w-3.5 h-3.5 text-slate-600" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm text-slate-700">{entry.message}</p>
                        <p className="text-xs text-slate-500">
                          {entry.timestamp.toLocaleTimeString()}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Incident Drawer */}
      {showIncidentDrawer && selectedIncident && (
        <IncidentDrawer 
          incident={{
            ...selectedIncident,
            time: new Date(selectedIncident.timestamp).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'}),
            status: selectedIncident.severity === 'critical' ? 'Critical' : 
                    selectedIncident.severity === 'high' ? 'Critical' :
                    selectedIncident.severity === 'medium' ? 'Warning' : 
                    selectedIncident.status === 'resolved' ? 'Resolved' : 'In Progress'
          }} 
          onClose={() => setShowIncidentDrawer(false)} 
        />
      )}
    </div>
  );
}
