import { useState } from 'react';
import {
  ArrowLeft,
  Calendar,
  Clock,
  Users,
  Plus,
  Edit2,
  Trash2,
  UserPlus,
  MapPin,
  ChevronDown,
  CheckCircle,
  AlertCircle,
  Save,
  Download,
  Upload
} from 'lucide-react';

interface ScheduleTeamsViewProps {
  onBack: () => void;
}

interface ScheduleItem {
  id: string;
  title: string;
  startTime: string;
  endTime: string;
  location: string;
  team: string;
  status: 'scheduled' | 'in-progress' | 'completed';
  assignedStaff: number;
  requiredStaff: number;
}

interface Team {
  id: string;
  name: string;
  members: number;
  role: string;
  status: 'active' | 'inactive';
  color: string;
}

export function ScheduleTeamsView({ onBack }: ScheduleTeamsViewProps) {
  const [activeView, setActiveView] = useState<'schedule' | 'teams'>('schedule');
  const [showAddSchedule, setShowAddSchedule] = useState(false);
  const [showAddTeam, setShowAddTeam] = useState(false);

  const [schedules, setSchedules] = useState<ScheduleItem[]>([
    {
      id: '1',
      title: 'Setup & Registration',
      startTime: '08:00',
      endTime: '10:00',
      location: 'Main Entrance',
      team: 'Registration Team',
      status: 'scheduled',
      assignedStaff: 8,
      requiredStaff: 10
    },
    {
      id: '2',
      title: 'Opening Ceremony',
      startTime: '10:00',
      endTime: '11:00',
      location: 'Main Stage',
      team: 'Event Coordination',
      status: 'scheduled',
      assignedStaff: 5,
      requiredStaff: 5
    },
    {
      id: '3',
      title: 'Main Concert Performance',
      startTime: '15:00',
      endTime: '18:00',
      location: 'Main Stage',
      team: 'Stage Management',
      status: 'scheduled',
      assignedStaff: 12,
      requiredStaff: 15
    },
    {
      id: '4',
      title: 'Food & Beverage Service',
      startTime: '12:00',
      endTime: '20:00',
      location: 'Food Court',
      team: 'Hospitality Team',
      status: 'in-progress',
      assignedStaff: 20,
      requiredStaff: 20
    }
  ]);

  const [teams, setTeams] = useState<Team[]>([
    { id: '1', name: 'Registration Team', members: 10, role: 'Guest Services', status: 'active', color: 'blue' },
    { id: '2', name: 'Event Coordination', members: 5, role: 'Management', status: 'active', color: 'purple' },
    { id: '3', name: 'Stage Management', members: 15, role: 'Production', status: 'active', color: 'indigo' },
    { id: '4', name: 'Hospitality Team', members: 20, role: 'F&B Services', status: 'active', color: 'emerald' },
    { id: '5', name: 'Security Team', members: 25, role: 'Safety & Security', status: 'active', color: 'red' },
    { id: '6', name: 'Medical Response', members: 8, role: 'Health Services', status: 'active', color: 'rose' }
  ]);

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'scheduled':
        return 'bg-blue-100 text-blue-700';
      case 'in-progress':
        return 'bg-green-100 text-green-700';
      case 'completed':
        return 'bg-slate-100 text-slate-700';
      default:
        return 'bg-slate-100 text-slate-700';
    }
  };

  const getTeamColor = (color: string) => {
    const colors: Record<string, string> = {
      blue: 'from-blue-500 to-blue-600',
      purple: 'from-purple-500 to-purple-600',
      indigo: 'from-indigo-500 to-indigo-600',
      emerald: 'from-emerald-500 to-emerald-600',
      red: 'from-red-500 to-red-600',
      rose: 'from-rose-500 to-rose-600'
    };
    return colors[color] || colors.blue;
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50/30 to-indigo-50/20">
      {/* Header */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-50 shadow-sm">
        <div className="max-w-7xl mx-auto px-6 py-4">
          <div className="flex items-center gap-4">
            <button
              onClick={onBack}
              className="p-2 hover:bg-slate-100 rounded-lg transition-all"
            >
              <ArrowLeft className="w-6 h-6 text-slate-700" />
            </button>
            <div className="flex-1">
              <h1 className="text-slate-900 flex items-center gap-2">
                <Calendar className="w-6 h-6 text-indigo-600" />
                Schedule & Teams
              </h1>
              <p className="text-slate-600 text-sm">Manage event schedules and team assignments</p>
            </div>
            <div className="flex items-center gap-3">
              <button className="px-4 py-2 text-slate-700 hover:bg-slate-100 rounded-lg transition-all flex items-center gap-2">
                <Upload className="w-4 h-4" />
                Import
              </button>
              <button className="px-4 py-2 text-slate-700 hover:bg-slate-100 rounded-lg transition-all flex items-center gap-2">
                <Download className="w-4 h-4" />
                Export
              </button>
              <button className="px-4 py-2 bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-lg hover:shadow-lg transition-all flex items-center gap-2">
                <Save className="w-4 h-4" />
                Save Changes
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-6 py-8">
        {/* View Toggle */}
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-2 mb-6 inline-flex">
          <button
            onClick={() => setActiveView('schedule')}
            className={`px-6 py-3 rounded-lg transition-all flex items-center gap-2 ${
              activeView === 'schedule'
                ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-md'
                : 'text-slate-600 hover:bg-slate-50'
            }`}
          >
            <Calendar className="w-5 h-5" />
            Schedule
          </button>
          <button
            onClick={() => setActiveView('teams')}
            className={`px-6 py-3 rounded-lg transition-all flex items-center gap-2 ${
              activeView === 'teams'
                ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-md'
                : 'text-slate-600 hover:bg-slate-50'
            }`}
          >
            <Users className="w-5 h-5" />
            Teams
          </button>
        </div>

        {/* Schedule View */}
        {activeView === 'schedule' && (
          <div className="space-y-6">
            {/* Stats */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
              <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
                <div className="flex items-center justify-between mb-2">
                  <Calendar className="w-8 h-8 text-blue-600" />
                  <span className="text-2xl text-slate-900">{schedules.length}</span>
                </div>
                <p className="text-slate-600 text-sm">Total Events</p>
              </div>
              <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
                <div className="flex items-center justify-between mb-2">
                  <Clock className="w-8 h-8 text-green-600" />
                  <span className="text-2xl text-slate-900">
                    {schedules.filter(s => s.status === 'in-progress').length}
                  </span>
                </div>
                <p className="text-slate-600 text-sm">In Progress</p>
              </div>
              <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
                <div className="flex items-center justify-between mb-2">
                  <Users className="w-8 h-8 text-purple-600" />
                  <span className="text-2xl text-slate-900">
                    {schedules.reduce((sum, s) => sum + s.assignedStaff, 0)}
                  </span>
                </div>
                <p className="text-slate-600 text-sm">Assigned Staff</p>
              </div>
              <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
                <div className="flex items-center justify-between mb-2">
                  <AlertCircle className="w-8 h-8 text-amber-600" />
                  <span className="text-2xl text-slate-900">
                    {schedules.filter(s => s.assignedStaff < s.requiredStaff).length}
                  </span>
                </div>
                <p className="text-slate-600 text-sm">Needs Staff</p>
              </div>
            </div>

            {/* Add Schedule Button */}
            <div className="flex justify-between items-center">
              <h2 className="text-slate-900 text-xl">Event Schedule</h2>
              <button
                onClick={() => setShowAddSchedule(!showAddSchedule)}
                className="px-4 py-2 bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-lg hover:shadow-lg transition-all flex items-center gap-2"
              >
                <Plus className="w-5 h-5" />
                Add Schedule Item
              </button>
            </div>

            {/* Add Schedule Form */}
            {showAddSchedule && (
              <div className="bg-white rounded-xl shadow-lg border-2 border-blue-200 p-6 animate-in fade-in slide-in-from-top duration-300">
                <h3 className="text-slate-900 mb-4">Create New Schedule Item</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <input
                    type="text"
                    placeholder="Event Title"
                    className="px-4 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                  <select className="px-4 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500">
                    <option>Select Team</option>
                    {teams.map(team => (
                      <option key={team.id}>{team.name}</option>
                    ))}
                  </select>
                  <input
                    type="time"
                    placeholder="Start Time"
                    className="px-4 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                  <input
                    type="time"
                    placeholder="End Time"
                    className="px-4 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                  <input
                    type="text"
                    placeholder="Location"
                    className="px-4 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                  <input
                    type="number"
                    placeholder="Required Staff"
                    className="px-4 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div className="flex justify-end gap-3 mt-4">
                  <button
                    onClick={() => setShowAddSchedule(false)}
                    className="px-4 py-2 text-slate-600 hover:bg-slate-100 rounded-lg transition-all"
                  >
                    Cancel
                  </button>
                  <button className="px-4 py-2 bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-lg hover:shadow-lg transition-all">
                    Create Schedule
                  </button>
                </div>
              </div>
            )}

            {/* Schedule List */}
            <div className="space-y-4">
              {schedules.map(schedule => (
                <div
                  key={schedule.id}
                  className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 hover:shadow-md transition-all"
                >
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-2">
                        <h3 className="text-slate-900 text-lg">{schedule.title}</h3>
                        <span className={`px-3 py-1 rounded-full text-xs ${getStatusColor(schedule.status)}`}>
                          {schedule.status.replace('-', ' ').toUpperCase()}
                        </span>
                      </div>
                      <div className="flex items-center gap-6 text-sm text-slate-600">
                        <div className="flex items-center gap-2">
                          <Clock className="w-4 h-4" />
                          {schedule.startTime} - {schedule.endTime}
                        </div>
                        <div className="flex items-center gap-2">
                          <MapPin className="w-4 h-4" />
                          {schedule.location}
                        </div>
                        <div className="flex items-center gap-2">
                          <Users className="w-4 h-4" />
                          {schedule.team}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <button className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition-all">
                        <Edit2 className="w-4 h-4" />
                      </button>
                      <button className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-all">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                  
                  {/* Staff Assignment */}
                  <div className="bg-slate-50 rounded-lg p-4">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-sm text-slate-600">Staff Assignment</span>
                      <span className="text-sm text-slate-900">
                        {schedule.assignedStaff} / {schedule.requiredStaff} assigned
                      </span>
                    </div>
                    <div className="w-full bg-slate-200 rounded-full h-2 mb-2">
                      <div
                        className={`h-2 rounded-full transition-all ${
                          schedule.assignedStaff >= schedule.requiredStaff
                            ? 'bg-gradient-to-r from-green-500 to-emerald-600'
                            : 'bg-gradient-to-r from-amber-500 to-orange-600'
                        }`}
                        style={{ width: `${(schedule.assignedStaff / schedule.requiredStaff) * 100}%` }}
                      />
                    </div>
                    {schedule.assignedStaff < schedule.requiredStaff && (
                      <div className="flex items-center gap-2 text-amber-600 text-sm">
                        <AlertCircle className="w-4 h-4" />
                        Need {schedule.requiredStaff - schedule.assignedStaff} more staff members
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Teams View */}
        {activeView === 'teams' && (
          <div className="space-y-6">
            {/* Stats */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
              <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
                <div className="flex items-center justify-between mb-2">
                  <Users className="w-8 h-8 text-blue-600" />
                  <span className="text-2xl text-slate-900">{teams.length}</span>
                </div>
                <p className="text-slate-600 text-sm">Total Teams</p>
              </div>
              <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
                <div className="flex items-center justify-between mb-2">
                  <UserPlus className="w-8 h-8 text-green-600" />
                  <span className="text-2xl text-slate-900">
                    {teams.reduce((sum, t) => sum + t.members, 0)}
                  </span>
                </div>
                <p className="text-slate-600 text-sm">Total Members</p>
              </div>
              <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
                <div className="flex items-center justify-between mb-2">
                  <CheckCircle className="w-8 h-8 text-emerald-600" />
                  <span className="text-2xl text-slate-900">
                    {teams.filter(t => t.status === 'active').length}
                  </span>
                </div>
                <p className="text-slate-600 text-sm">Active Teams</p>
              </div>
              <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
                <div className="flex items-center justify-between mb-2">
                  <Calendar className="w-8 h-8 text-purple-600" />
                  <span className="text-2xl text-slate-900">
                    {Math.round(teams.reduce((sum, t) => sum + t.members, 0) / teams.length)}
                  </span>
                </div>
                <p className="text-slate-600 text-sm">Avg Team Size</p>
              </div>
            </div>

            {/* Add Team Button */}
            <div className="flex justify-between items-center">
              <h2 className="text-slate-900 text-xl">Event Teams</h2>
              <button
                onClick={() => setShowAddTeam(!showAddTeam)}
                className="px-4 py-2 bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-lg hover:shadow-lg transition-all flex items-center gap-2"
              >
                <Plus className="w-5 h-5" />
                Create Team
              </button>
            </div>

            {/* Add Team Form */}
            {showAddTeam && (
              <div className="bg-white rounded-xl shadow-lg border-2 border-blue-200 p-6 animate-in fade-in slide-in-from-top duration-300">
                <h3 className="text-slate-900 mb-4">Create New Team</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <input
                    type="text"
                    placeholder="Team Name"
                    className="px-4 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                  <input
                    type="text"
                    placeholder="Role/Department"
                    className="px-4 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                  <input
                    type="number"
                    placeholder="Number of Members"
                    className="px-4 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                  <select className="px-4 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500">
                    <option>Select Color</option>
                    <option value="blue">Blue</option>
                    <option value="purple">Purple</option>
                    <option value="indigo">Indigo</option>
                    <option value="emerald">Emerald</option>
                    <option value="red">Red</option>
                    <option value="rose">Rose</option>
                  </select>
                </div>
                <div className="flex justify-end gap-3 mt-4">
                  <button
                    onClick={() => setShowAddTeam(false)}
                    className="px-4 py-2 text-slate-600 hover:bg-slate-100 rounded-lg transition-all"
                  >
                    Cancel
                  </button>
                  <button className="px-4 py-2 bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-lg hover:shadow-lg transition-all">
                    Create Team
                  </button>
                </div>
              </div>
            )}

            {/* Teams Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {teams.map(team => (
                <div
                  key={team.id}
                  className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 hover:shadow-md transition-all"
                >
                  <div className="flex items-start justify-between mb-4">
                    <div className={`w-12 h-12 bg-gradient-to-br ${getTeamColor(team.color)} rounded-xl flex items-center justify-center`}>
                      <Users className="w-6 h-6 text-white" />
                    </div>
                    <span className={`px-3 py-1 rounded-full text-xs ${
                      team.status === 'active' ? 'bg-green-100 text-green-700' : 'bg-slate-100 text-slate-700'
                    }`}>
                      {team.status.toUpperCase()}
                    </span>
                  </div>
                  <h3 className="text-slate-900 mb-1">{team.name}</h3>
                  <p className="text-slate-600 text-sm mb-4">{team.role}</p>
                  <div className="flex items-center justify-between pt-4 border-t border-slate-200">
                    <div className="flex items-center gap-2 text-slate-600">
                      <Users className="w-4 h-4" />
                      <span className="text-sm">{team.members} members</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <button className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition-all">
                        <Edit2 className="w-4 h-4" />
                      </button>
                      <button className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-all">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
