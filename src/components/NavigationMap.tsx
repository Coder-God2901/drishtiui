import {
  ArrowLeft,
  Navigation,
  ChevronRight,
  MapPin,
  Locate,
  Volume2,
  VolumeX,
  Zap,
  Clock,
  TrendingUp,
} from "lucide-react";
import { useState } from "react";
import { IndianMap, INDIAN_VENUES } from "./IndianMap";

interface NavigationMapProps {
  gate: {
    id: string;
    name: string;
    distance: string;
    eta: string;
  };
  onBack: () => void;
}

export function NavigationMap({ gate, onBack }: NavigationMapProps) {
  const [voiceEnabled, setVoiceEnabled] = useState(true);

  return (
    <div className="min-h-screen bg-slate-900 flex flex-col">
      {/* Header */}
      <header className="bg-slate-800 border-b border-slate-700 sticky top-0 z-50 shadow-lg">
        <div className="max-w-7xl mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <button
                onClick={onBack}
                className="p-2 hover:bg-slate-700 rounded-lg transition-all duration-200 text-white"
              >
                <ArrowLeft className="w-5 h-5" />
              </button>
              <div>
                <p className="text-slate-400 text-sm">Navigation Active</p>
                <p className="text-white">{gate.name}</p>
              </div>
            </div>
            <div className="flex items-center gap-2 px-3 py-1.5 bg-purple-900/50 text-purple-200 rounded-full text-sm border border-purple-700">
              <span className="w-2 h-2 bg-purple-400 rounded-full animate-pulse" />
              Live Navigation
            </div>
          </div>
        </div>
      </header>

      {/* Navigation Info Bar */}
      <div className="bg-gradient-to-r from-orange-500 to-orange-600 text-white shadow-lg">
        <div className="max-w-7xl mx-auto px-6 py-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-6">
              <div className="w-14 h-14 bg-white/20 backdrop-blur-sm rounded-xl flex items-center justify-center">
                <Navigation className="w-7 h-7" />
              </div>
              <div>
                <p className="text-sm text-orange-100 mb-1">
                  Currently navigating to
                </p>
                <p className="text-2xl">Gate {gate.id}</p>
              </div>
            </div>
            <div className="flex items-center gap-8">
              <div className="text-center">
                <div className="flex items-center gap-2 text-orange-100 text-sm mb-1">
                  <MapPin className="w-4 h-4" />
                  <span>Distance</span>
                </div>
                <p className="text-2xl">{gate.distance}</p>
              </div>
              <div className="text-center">
                <div className="flex items-center gap-2 text-orange-100 text-sm mb-1">
                  <Clock className="w-4 h-4" />
                  <span>ETA</span>
                </div>
                <p className="text-2xl">{gate.eta}</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Map Container */}
      <div className="relative flex-1">
        <IndianMap
          location={INDIAN_VENUES.pune}
          height="100%"
          showControls={true}
          markers={[
            {
              lat: INDIAN_VENUES.pune.lat + 0.002,
              lng: INDIAN_VENUES.pune.lng + 0.002,
              label: gate.name,
              color: "green",
            },
            {
              lat: INDIAN_VENUES.pune.lat,
              lng: INDIAN_VENUES.pune.lng,
              label: "Your Location",
              color: "blue",
            },
            {
              lat: INDIAN_VENUES.pune.lat + 0.001,
              lng: INDIAN_VENUES.pune.lng + 0.003,
              label: "Main Entrance",
              color: "purple",
            },
          ]}
        />

        {/* Floating Controls */}
        <div className="absolute top-6 right-6 flex flex-col gap-3">
          <button className="w-14 h-14 bg-white rounded-full shadow-xl flex items-center justify-center hover:bg-slate-50 transition-all duration-200 group">
            <Locate className="w-6 h-6 text-slate-700 group-hover:text-blue-600" />
          </button>
          <button
            onClick={() => setVoiceEnabled(!voiceEnabled)}
            className="w-14 h-14 bg-white rounded-full shadow-xl flex items-center justify-center hover:bg-slate-50 transition-all duration-200 group"
          >
            {voiceEnabled ? (
              <Volume2 className="w-6 h-6 text-slate-700 group-hover:text-blue-600" />
            ) : (
              <VolumeX className="w-6 h-6 text-slate-700 group-hover:text-red-600" />
            )}
          </button>
        </div>

        {/* Bottom Navigation Card */}
        <div className="absolute bottom-6 left-6 right-6">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 p-6 max-w-2xl mx-auto">
            <div className="flex items-start gap-4 mb-4">
              <div className="w-16 h-16 bg-gradient-to-br from-blue-100 to-indigo-100 rounded-xl flex items-center justify-center flex-shrink-0">
                <TrendingUp className="w-8 h-8 text-blue-600" />
              </div>
              <div className="flex-1">
                <p className="text-slate-600 text-sm mb-1">In {gate.eta}</p>
                <p className="text-slate-900 text-xl mb-2">
                  Continue straight on Beach Road
                </p>
                <div className="flex items-center gap-2 text-sm text-slate-600">
                  <MapPin className="w-4 h-4" />
                  <span>Then turn right at the main junction</span>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4 pt-4 border-t border-slate-200">
              <div>
                <p className="text-slate-600 text-xs mb-1">Next Turn</p>
                <div className="flex items-center gap-2">
                  <Navigation className="w-4 h-4 text-slate-400" />
                  <span className="text-slate-900">450m</span>
                </div>
              </div>
              <div>
                <p className="text-slate-600 text-xs mb-1">Traffic</p>
                <div className="flex items-center gap-2">
                  <Zap className="w-4 h-4 text-green-500" />
                  <span className="text-slate-900">Light</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Action Bar */}
      <div className="bg-slate-800 border-t border-slate-700">
        <div className="max-w-7xl mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <button
              onClick={onBack}
              className="px-6 py-3 text-white hover:bg-slate-700 rounded-lg transition-all duration-200 flex items-center gap-2"
            >
              <ArrowLeft className="w-4 h-4" />
              End Navigation
            </button>
            <div className="flex items-center gap-3">
              <div
                className={`flex items-center gap-2 px-4 py-2 rounded-lg ${
                  voiceEnabled
                    ? "bg-green-900/30 text-green-400 border border-green-700"
                    : "bg-slate-700 text-slate-400 border border-slate-600"
                }`}
              >
                {voiceEnabled ? (
                  <Volume2 className="w-4 h-4" />
                ) : (
                  <VolumeX className="w-4 h-4" />
                )}
                <span className="text-sm">
                  {voiceEnabled ? "Voice guidance ON" : "Voice guidance OFF"}
                </span>
              </div>
              <div className="flex items-center gap-2 px-4 py-2 bg-blue-900/30 text-blue-400 rounded-lg border border-blue-700">
                <div className="w-2 h-2 bg-blue-400 rounded-full animate-pulse" />
                <span className="text-sm">GPS Active</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
