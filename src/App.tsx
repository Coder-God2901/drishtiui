import { useState } from "react";
import {
  Calendar,
  CheckCircle2,
  DollarSign,
  Shield,
  Users,
  GitBranch,
  HelpCircle,
} from "lucide-react";
import { MetricCard } from "./components/MetricCard";
import { MapSection } from "./components/MapSection";
import { AchievementSection } from "./components/AchievementSection";
import { FeatureCard } from "./components/FeatureCard";
import { ModuleCard } from "./components/ModuleCard";
import { EventHub } from "./components/EventHub";
import { OperationsCommandCenter } from "./components/OperationsCommandCenter";
import { AttendeeDashboard } from "./components/AttendeeDashboard";
import { FAQChatbot } from "./components/FAQChatbot";
import { VolunteerManagement } from "./components/VolunteerManagement";
import LandingPage from "./components/LandingPage";
import { Login } from "./components/Login";

type AppState = "landing" | "login" | "dashboard";

export default function App() {
  const [appState, setAppState] = useState<AppState>("landing");
  const [selectedUserType, setSelectedUserType] = useState<
    "organizer" | "attendee"
  >("organizer");
  const [isEventHubOpen, setIsEventHubOpen] = useState(false);
  const [isOperationsOpen, setIsOperationsOpen] = useState(false);
  const [viewMode, setViewMode] = useState<"organizer" | "attendee">(
    "organizer"
  );
  const [isFAQOpen, setIsFAQOpen] = useState(false);
  const [isVolunteerOpen, setIsVolunteerOpen] = useState(false);

  // Handle login navigation from landing page
  const handleLoginClick = (userType: "organizer" | "attendee") => {
    setSelectedUserType(userType);
    setAppState("login");
  };

  // Handle successful login
  const handleLoginSuccess = (userType: "organizer" | "attendee") => {
    setViewMode(userType);
    setAppState("dashboard");
  };

  // Show landing page
  if (appState === "landing") {
    return <LandingPage onLogin={handleLoginClick} />;
  }

  // Show login page
  if (appState === "login") {
    return (
      <Login
        userType={selectedUserType}
        onBack={() => setAppState("landing")}
        onLoginSuccess={handleLoginSuccess}
      />
    );
  }

  // Show dashboard (existing code)
  if (viewMode === "attendee") {
    return (
      <>
        <AttendeeDashboard
          onSwitchToOrganizer={() => setViewMode("organizer")}
          onLogout={() => {
            setAppState("landing");
            setViewMode("organizer");
          }}
        />

        {/* FAQ Floating Button */}
        <button
          onClick={() => setIsFAQOpen(true)}
          className="fixed bottom-6 right-6 w-14 h-14 bg-gradient-to-br from-blue-600 to-indigo-600 text-white rounded-full shadow-2xl hover:shadow-blue-500/50 transition-all duration-200 flex items-center justify-center z-30 hover:scale-110"
          title="Help & Support"
        >
          <HelpCircle className="w-6 h-6" />
        </button>

        {/* FAQ Chatbot */}
        <FAQChatbot
          isOpen={isFAQOpen}
          onClose={() => setIsFAQOpen(false)}
          currentPage="attendee-dashboard"
        />
      </>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50/30 to-indigo-50/20">
      {/* Header */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-50 shadow-sm">
        <div className="max-w-7xl mx-auto px-6 py-4">
          <div className="flex justify-between items-center">
            <div>
              <h1 className="text-slate-900 flex items-center gap-2">
                <div className="w-10 h-10 bg-gradient-to-br from-blue-600 to-indigo-600 rounded-lg flex items-center justify-center">
                  <Calendar className="w-6 h-6 text-white" />
                </div>
                Dashboard
              </h1>
              <p className="text-slate-600 text-sm mt-1">
                Event Management Platform - Organizer View
              </p>
            </div>
            <div className="flex items-center gap-3">
              <div className="px-4 py-2 bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-200 rounded-lg">
                <p className="text-sm text-slate-600">Logged in as</p>
                <p className="text-sm font-semibold text-blue-700">
                  Event Organizer
                </p>
              </div>
              <button
                className="ml-4 px-4 py-2 bg-red-100 text-red-700 rounded-lg border border-red-200 hover:bg-red-200 transition-all"
                onClick={() => {
                  setAppState("landing");
                  setViewMode("organizer");
                }}
              >
                Logout
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-6 py-8">
        <DashboardView
          onOpenEventHub={() => setIsEventHubOpen(true)}
          onOpenOperations={() => setIsOperationsOpen(true)}
          onOpenVolunteer={() => setIsVolunteerOpen(true)}
        />
      </main>

      {/* Event Hub Modal */}
      {isEventHubOpen && <EventHub onClose={() => setIsEventHubOpen(false)} />}

      {/* Operations Command Center Modal */}
      {isOperationsOpen && (
        <OperationsCommandCenter onClose={() => setIsOperationsOpen(false)} />
      )}

      {/* Volunteer Management Modal */}
      {isVolunteerOpen && (
        <VolunteerManagement onClose={() => setIsVolunteerOpen(false)} />
      )}

      {/* FAQ Floating Button */}
      <button
        onClick={() => setIsFAQOpen(true)}
        className="fixed bottom-6 right-6 w-14 h-14 bg-gradient-to-br from-blue-600 to-indigo-600 text-white rounded-full shadow-2xl hover:shadow-blue-500/50 transition-all duration-200 flex items-center justify-center z-30 hover:scale-110"
        title="Help & Support"
      >
        <HelpCircle className="w-6 h-6" />
      </button>

      {/* FAQ Chatbot */}
      <FAQChatbot
        isOpen={isFAQOpen}
        onClose={() => setIsFAQOpen(false)}
        currentPage="organizer-dashboard"
      />
    </div>
  );
}

function DashboardView({
  onOpenEventHub,
  onOpenOperations,
  onOpenVolunteer,
}: {
  onOpenEventHub: () => void;
  onOpenOperations: () => void;
  onOpenVolunteer: () => void;
}) {
  return (
    <div className="space-y-8">
      {/* Metrics Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <MetricCard
          icon={<Calendar className="w-6 h-6" />}
          title="Available Events"
          value="120"
          subtitle="Ready to start"
          color="blue"
        />
        <MetricCard
          icon={<CheckCircle2 className="w-6 h-6" />}
          title="Completed Events"
          value="865"
          subtitle="All time success"
          color="green"
        />
        <MetricCard
          icon={<DollarSign className="w-6 h-6" />}
          title="Revenue Generated"
          value="$146.4K"
          subtitle="This quarter"
          color="purple"
        />
        <MetricCard
          icon={<Shield className="w-6 h-6" />}
          title="Safety Score"
          value="99.8%"
          subtitle="+2.3%"
          trend="up"
          color="emerald"
        />
      </div>

      {/* Map and Achievements Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <MapSection />
        </div>
        <div>
          <AchievementSection />
        </div>
      </div>

      {/* Event Management Hub */}
      <FeatureCard onLaunch={onOpenEventHub} />

      {/* Bottom Modules */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <ModuleCard
          icon={<GitBranch className="w-6 h-6" />}
          title="Operations Command Center"
          description="Live monitoring with GPS tracking and team deployment"
          buttonText="Open Module"
          color="blue"
          onClick={onOpenOperations}
        />
        <ModuleCard
          icon={<Users className="w-6 h-6" />}
          title="Volunteer Management"
          description="Manage volunteer applications and assignments"
          buttonText="Open Module"
          color="indigo"
          onClick={onOpenVolunteer}
        />
      </div>
    </div>
  );
}
