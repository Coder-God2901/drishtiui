import { useState } from 'react';
import { X, Calendar, GitBranch, Settings, ArrowLeft } from 'lucide-react';
import { MyEventsView } from './MyEventsView';
import { EventWorkflowView } from './EventWorkflowView';
import { ManagementToolsView } from './ManagementToolsView';
import { EventTypeSelection } from './EventTypeSelection';
import { VenueMapperView } from './VenueMapperView';
import { LiveHeatmapView } from './LiveHeatmapView';
import { VolunteerRequestBuilder } from './VolunteerRequestBuilder';
import { ScheduleTeamsView } from './ScheduleTeamsView';
import { AnalyticsSetupView } from './AnalyticsSetupView';
import { GoLiveView } from './GoLiveView';
import { EventCRUDManager } from './EventCRUDManager';
import { VenueDataPipeline } from './VenueDataPipeline';
import { MasterDataHub } from './MasterDataHub';
import { DrishtiXAIPlatform } from './DrishtiXAIPlatform';

interface EventHubProps {
  onClose: () => void;
}

type TabView = 'myevents' | 'workflow' | 'tools';
type DetailView = 
  | 'none'
  | 'create-event'
  | 'venue-mapper'
  | 'schedule-teams'
  | 'analytics-setup'
  | 'go-live'
  | 'live-heatmap'
  | 'event-crud'
  | 'venue-pipeline'
  | 'master-data'
  | 'drishti-ai';

export function EventHub({ onClose }: EventHubProps) {
  const [activeTab, setActiveTab] = useState<TabView>('myevents');
  const [detailView, setDetailView] = useState<DetailView>('none');

  const tabs = [
    { id: 'myevents', label: 'My Events', icon: Calendar },
    { id: 'workflow', label: 'Event Workflow', icon: GitBranch },
    { id: 'tools', label: 'Management Tools', icon: Settings },
  ];

  // Handler for workflow navigation
  const handleWorkflowNavigation = (step: number) => {
    switch (step) {
      case 1:
        setDetailView('create-event');
        break;
      case 2:
        setDetailView('venue-mapper');
        break;
      case 3:
        setDetailView('schedule-teams');
        break;
      case 4:
        setDetailView('analytics-setup');
        break;
      case 5:
        setDetailView('go-live');
        break;
    }
  };

  // Handler for management tools navigation
  const handleToolsNavigation = (toolName: string) => {
    switch (toolName) {
      case 'Event CRUD Manager':
        setDetailView('event-crud');
        break;
      case 'Venue Data Pipeline':
        setDetailView('venue-pipeline');
        break;
      case 'Master Data Hub':
        setDetailView('master-data');
        break;
      case 'DrishtiX AI Platform':
        setDetailView('drishti-ai');
        break;
      case 'Live Heatmap':
        setDetailView('live-heatmap');
        break;
    }
  };

  // Handler to go back to main view
  const handleBackToMain = () => {
    setDetailView('none');
  };

  // Render detail views
  const renderDetailView = () => {
    switch (detailView) {
      case 'create-event':
        return <EventTypeSelection onSelectType={() => {}} onBack={handleBackToMain} />;
      case 'venue-mapper':
        return <VenueMapperView onBack={handleBackToMain} />;
      case 'schedule-teams':
        return <ScheduleTeamsView onBack={handleBackToMain} />;
      case 'analytics-setup':
        return <AnalyticsSetupView onBack={handleBackToMain} />;
      case 'go-live':
        return <GoLiveView onBack={handleBackToMain} />;
      case 'live-heatmap':
        return <LiveHeatmapView onBack={handleBackToMain} />;
      case 'event-crud':
        return <EventCRUDManager onBack={handleBackToMain} />;
      case 'venue-pipeline':
        return <VenueDataPipeline onBack={handleBackToMain} />;
      case 'master-data':
        return <MasterDataHub onBack={handleBackToMain} />;
      case 'drishti-ai':
        return <DrishtiXAIPlatform onBack={handleBackToMain} />;
      default:
        return null;
    }
  };

  // If showing a detail view, render it
  if (detailView !== 'none') {
    return (
      <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 animate-in fade-in duration-300">
        <div className="absolute inset-0 overflow-auto">
          <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50/30 to-indigo-50/20 p-6">
            <div className="max-w-7xl mx-auto">
              {/* Header */}
              <div className="bg-white rounded-2xl shadow-xl border-2 border-slate-200 mb-6 sticky top-6 z-10">
                <div className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <h2 className="text-slate-900 text-2xl mb-2">Event Management Hub</h2>
                      <p className="text-slate-600">Create, manage, and monitor your events</p>
                    </div>
                    <button
                      onClick={onClose}
                      className="p-3 hover:bg-slate-100 rounded-xl transition-all"
                    >
                      <X className="w-6 h-6 text-slate-700" />
                    </button>
                  </div>
                </div>
              </div>

              {/* Detail View Content */}
              <div className="bg-white rounded-2xl shadow-xl border-2 border-slate-200 overflow-hidden">
                {renderDetailView()}
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Main view with tabs
  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 animate-in fade-in duration-300">
      <div className="absolute inset-0 overflow-auto">
        <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50/30 to-indigo-50/20 p-6">
          <div className="max-w-7xl mx-auto">
            {/* Header */}
            <div className="bg-white rounded-2xl shadow-xl border-2 border-slate-200 mb-6 sticky top-6 z-10">
              <div className="p-6">
                <div className="flex items-center justify-between mb-6">
                  <div>
                    <h2 className="text-slate-900 text-2xl mb-2">Event Management Hub</h2>
                    <p className="text-slate-600">Create, manage, and monitor your events</p>
                  </div>
                  <button
                    onClick={onClose}
                    className="p-3 hover:bg-slate-100 rounded-xl transition-all"
                  >
                    <X className="w-6 h-6 text-slate-700" />
                  </button>
                </div>

                {/* Tabs */}
                <div className="flex gap-2 border-b border-slate-200">
                  {tabs.map((tab) => {
                    const Icon = tab.icon;
                    return (
                      <button
                        key={tab.id}
                        onClick={() => setActiveTab(tab.id as TabView)}
                        className={`flex items-center gap-2 px-4 py-3 border-b-2 transition-all ${
                          activeTab === tab.id
                            ? 'border-blue-600 text-blue-600'
                            : 'border-transparent text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        <Icon className="w-5 h-5" />
                        <span>{tab.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Content */}
            <div className="bg-white rounded-2xl shadow-xl border-2 border-slate-200 overflow-hidden">
              {activeTab === 'myevents' && <MyEventsView />}
              {activeTab === 'workflow' && (
                <EventWorkflowView onNavigate={handleWorkflowNavigation} />
              )}
              {activeTab === 'tools' && (
                <ManagementToolsView onNavigate={handleToolsNavigation} />
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}