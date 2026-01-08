/**
 * Safe Route Navigation Component
 * 
 * Provides calm, helpful navigation guidance with safety-aware routing
 */

import { useState, useEffect } from 'react';
import {
  ArrowLeft,
  Route,
  MapPin,
  Clock,
  Navigation as NavigationIcon,
  CheckCircle2,
  RefreshCw,
  Accessibility,
  Shield,
  Info,
  ChevronRight,
} from 'lucide-react';
import { useSafetyNavigation, formatNavigationTime, formatNavigationDistance } from '../hooks/useSafetyNavigation';
import { getMockVenueGraph } from '../services/safetyRoutingService';
import { LeafletMap } from './LeafletMap';

interface SafeRouteNavigationProps {
  onBack: () => void;
}

export function SafeRouteNavigation({ onBack }: SafeRouteNavigationProps) {
  const [startLocation, setStartLocation] = useState('entrance-main');
  const [destination, setDestination] = useState('');
  const [accessibilityMode, setAccessibilityMode] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);

  const {
    currentRoute,
    isRerouting,
    lastUpdated,
    error,
    rerouteReason,
    computeRoute,
    recomputeRoute,
    clearRoute,
  } = useSafetyNavigation(getMockVenueGraph());

  const venueGraph = getMockVenueGraph();

  // Destination options
  const destinations = [
    { id: 'stage-main', name: 'Main Stage', icon: '🎭' },
    { id: 'food-court', name: 'Food Court', icon: '🍔' },
    { id: 'restroom-a', name: 'Restroom A', icon: '🚻' },
    { id: 'seating-area', name: 'Seating Area', icon: '💺' },
  ];

  const handleFindRoute = async () => {
    if (!destination) return;

    setHasSearched(true);
    await computeRoute({
      startNodeId: startLocation,
      endNodeId: destination,
      accessibilityMode,
    });
  };

  const handleClearRoute = () => {
    clearRoute();
    setDestination('');
    setHasSearched(false);
  };

  // Get map markers for route visualization
  const getRouteMarkers = () => {
    if (!currentRoute) return [];

    return currentRoute.path.map((nodeId, index) => {
      const node = venueGraph.nodes.find(n => n.id === nodeId);
      if (!node) return null;

      const isStart = index === 0;
      const isEnd = index === currentRoute.path.length - 1;

      return {
        id: nodeId,
        position: node.coordinates as [number, number],
        label: isStart ? 'Start' : isEnd ? 'Destination' : `${index}`,
        color: isStart ? 'green' : isEnd ? 'blue' : 'purple',
        tooltip: isStart ? 'Your location' : isEnd ? node.name : `Waypoint ${index}`,
      };
    }).filter(Boolean) as any[];
  };

  // Get polyline coordinates for the route
  const getRoutePolyline = () => {
    if (!currentRoute) return [];
    
    return currentRoute.path
      .map(nodeId => {
        const node = venueGraph.nodes.find(n => n.id === nodeId);
        return node ? (node.coordinates as [number, number]) : null;
      })
      .filter(Boolean) as Array<[number, number]>;
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50/30 to-cyan-50/20">
      {/* Header */}
      <div className="bg-gradient-to-r from-blue-600 via-cyan-600 to-blue-600 text-white px-8 py-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <button
              onClick={onBack}
              className="p-2 hover:bg-white/20 rounded-lg transition-colors"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div>
              <h1 className="text-3xl font-bold mb-1 flex items-center gap-3">
                <Route className="w-8 h-8" />
                Safe Route Guidance
              </h1>
              <p className="text-blue-100 text-sm">
                Find the best path to your destination
              </p>
            </div>
          </div>

          {currentRoute && (
            <div className="flex items-center gap-2 bg-white/20 backdrop-blur-sm px-4 py-2 rounded-lg">
              <Shield className="w-4 h-4 text-emerald-300" />
              <span className="text-sm font-medium">Safety Score: {currentRoute.safetyScore}/100</span>
            </div>
          )}
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-8 py-6">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left Column - Route Planning */}
          <div className="lg:col-span-1 space-y-6">
            {/* Route Planner Card */}
            <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
              <h2 className="text-lg font-bold text-slate-900 mb-4 flex items-center gap-2">
                <NavigationIcon className="w-5 h-5 text-blue-600" />
                Plan Your Route
              </h2>

              {/* Starting Point */}
              <div className="mb-4">
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  Starting From
                </label>
                <div className="relative">
                  <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-green-600" />
                  <input
                    type="text"
                    value="Main Entrance (Current Location)"
                    disabled
                    className="w-full pl-10 pr-4 py-3 border border-slate-300 rounded-lg bg-slate-50 text-slate-600"
                  />
                </div>
              </div>

              {/* Destination */}
              <div className="mb-4">
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  Going To
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {destinations.map(dest => (
                    <button
                      key={dest.id}
                      onClick={() => setDestination(dest.id)}
                      className={`p-3 rounded-lg border-2 transition-all ${
                        destination === dest.id
                          ? 'border-blue-500 bg-blue-50 text-blue-900'
                          : 'border-slate-200 bg-white hover:border-blue-300'
                      }`}
                    >
                      <div className="text-2xl mb-1">{dest.icon}</div>
                      <div className="text-xs font-medium">{dest.name}</div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Accessibility Toggle */}
              <div className="mb-6">
                <button
                  onClick={() => setAccessibilityMode(!accessibilityMode)}
                  className={`w-full p-4 rounded-lg border-2 transition-all ${
                    accessibilityMode
                      ? 'border-purple-500 bg-purple-50'
                      : 'border-slate-200 bg-white hover:border-purple-300'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <Accessibility className={`w-5 h-5 ${accessibilityMode ? 'text-purple-600' : 'text-slate-400'}`} />
                      <span className="text-sm font-medium text-slate-900">Accessible Route</span>
                    </div>
                    <div className={`w-5 h-5 rounded border-2 flex items-center justify-center ${
                      accessibilityMode ? 'bg-purple-600 border-purple-600' : 'border-slate-300'
                    }`}>
                      {accessibilityMode && <CheckCircle2 className="w-4 h-4 text-white" />}
                    </div>
                  </div>
                  <p className="text-xs text-slate-600 mt-2 text-left">
                    Avoids stairs and narrow paths
                  </p>
                </button>
              </div>

              {/* Find Route Button */}
              <button
                onClick={handleFindRoute}
                disabled={!destination || isRerouting}
                className="w-full bg-gradient-to-r from-blue-600 to-cyan-600 text-white py-4 rounded-lg font-medium hover:shadow-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
              >
                {isRerouting ? (
                  <>
                    <RefreshCw className="w-5 h-5 animate-spin" />
                    Calculating...
                  </>
                ) : (
                  <>
                    <Route className="w-5 h-5" />
                    Find Best Path
                  </>
                )}
              </button>

              {currentRoute && (
                <button
                  onClick={handleClearRoute}
                  className="w-full mt-3 border-2 border-slate-300 text-slate-700 py-3 rounded-lg font-medium hover:bg-slate-50 transition-all"
                >
                  Clear Route
                </button>
              )}
            </div>

            {/* Route Info Card */}
            {currentRoute && (
              <div className="bg-gradient-to-br from-emerald-50 to-cyan-50 rounded-xl border-2 border-emerald-200 p-6">
                <div className="flex items-center gap-2 mb-4">
                  <CheckCircle2 className="w-6 h-6 text-emerald-600" />
                  <h3 className="font-bold text-slate-900">Route Ready</h3>
                </div>

                <div className="space-y-3 mb-4">
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-slate-600">Distance</span>
                    <span className="text-lg font-bold text-slate-900">
                      {formatNavigationDistance(currentRoute.estimatedDistance)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-slate-600">Est. Time</span>
                    <span className="text-lg font-bold text-slate-900">
                      {formatNavigationTime(currentRoute.estimatedTime)}
                    </span>
                  </div>
                </div>

                {currentRoute.reasonSummary !== 'Direct route chosen' && (
                  <div className="bg-white/80 backdrop-blur-sm rounded-lg p-3 border border-cyan-200">
                    <div className="flex items-start gap-2">
                      <Info className="w-4 h-4 text-cyan-600 flex-shrink-0 mt-0.5" />
                      <p className="text-sm text-slate-700">
                        {currentRoute.reasonSummary}
                      </p>
                    </div>
                  </div>
                )}

                {rerouteReason && (
                  <div className="mt-3 bg-blue-100 rounded-lg p-3 border border-blue-300">
                    <p className="text-xs text-blue-800 flex items-center gap-2">
                      <RefreshCw className="w-3 h-3" />
                      {rerouteReason}
                    </p>
                  </div>
                )}
              </div>
            )}

            {/* Error Card */}
            {error && hasSearched && (
              <div className="bg-amber-50 border-2 border-amber-200 rounded-xl p-4">
                <p className="text-sm text-amber-800">{error}</p>
              </div>
            )}

            {/* Help Info */}
            <div className="bg-slate-50 rounded-lg p-4 border border-slate-200">
              <h4 className="text-sm font-medium text-slate-900 mb-2">How it works</h4>
              <ul className="space-y-2 text-xs text-slate-600">
                <li className="flex items-start gap-2">
                  <ChevronRight className="w-3 h-3 mt-0.5 flex-shrink-0 text-blue-600" />
                  <span>Routes consider current venue conditions</span>
                </li>
                <li className="flex items-start gap-2">
                  <ChevronRight className="w-3 h-3 mt-0.5 flex-shrink-0 text-blue-600" />
                  <span>We suggest less busy paths when available</span>
                </li>
                <li className="flex items-start gap-2">
                  <ChevronRight className="w-3 h-3 mt-0.5 flex-shrink-0 text-blue-600" />
                  <span>Routes update automatically if conditions change</span>
                </li>
              </ul>
            </div>
          </div>

          {/* Right Column - Map Visualization */}
          <div className="lg:col-span-2">
            <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                  <MapPin className="w-5 h-5 text-blue-600" />
                  Venue Map
                </h2>
                {currentRoute && lastUpdated && (
                  <span className="text-xs text-slate-500">
                    Updated: {lastUpdated.toLocaleTimeString()}
                  </span>
                )}
              </div>

              {/* Map Container */}
              <div className="relative bg-slate-100 rounded-lg overflow-hidden" style={{ height: '600px' }}>
                {currentRoute ? (
                  <LeafletMap
                    center={[28.5355, 77.3910]}
                    zoom={17}
                    markers={getRouteMarkers()}
                    polyline={getRoutePolyline()}
                    polylineColor="#3b82f6"
                    polylineWeight={5}
                    height="600px"
                  />
                ) : (
                  <div className="h-full flex items-center justify-center text-slate-500">
                    <div className="text-center">
                      <Route className="w-16 h-16 mx-auto mb-4 opacity-30" />
                      <p className="text-lg font-medium mb-2">Select a destination to begin</p>
                      <p className="text-sm">Your recommended path will appear here</p>
                    </div>
                  </div>
                )}

                {/* Map Legend */}
                {currentRoute && (
                  <div className="absolute bottom-4 right-4 bg-white/95 backdrop-blur-sm rounded-lg shadow-lg border border-slate-200 p-3 z-[1000]">
                    <h3 className="text-xs font-bold text-slate-900 mb-2">Route Legend</h3>
                    <div className="space-y-1.5">
                      <div className="flex items-center gap-2">
                        <div className="w-3 h-3 rounded-full bg-green-500" />
                        <span className="text-xs text-slate-700">Starting point</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <div className="w-3 h-3 rounded-full bg-purple-500" />
                        <span className="text-xs text-slate-700">Waypoint</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <div className="w-3 h-3 rounded-full bg-blue-500" />
                        <span className="text-xs text-slate-700">Destination</span>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
