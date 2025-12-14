import { useState } from 'react';
import {
  Users,
  Search,
  CheckCircle,
  XCircle,
  Clock,
  AlertCircle,
  FileText,
  Award,
  Download,
  Eye,
  TrendingUp,
  BarChart3,
  ArrowLeft,
  Filter,
  UserPlus,
  Phone,
  Mail,
  Calendar,
  Shield,
  Activity,
  Plus,
  Edit2,
  Trash2,
  Settings,
  Save,
  X
} from 'lucide-react';

interface VolunteerManagementProps {
  onClose: () => void;
}

interface VolunteerRole {
  id: string;
  name: string;
  description: string;
  requiredSkills: string[];
  capacity: number;
  filled: number;
  status: 'active' | 'closed' | 'paused';
  shiftTimes: string;
  specialRequirements: string;
  createdAt: string;
  updatedAt: string;
}

interface VolunteerStats {
  totalApplications: number;
  pending: number;
  underReview: number;
  approved: number;
  rejected: number;
  waitlisted: number;
  fulfillmentRate: number;
  byRole: Record<string, number>;
}

interface VolunteerApplication {
  id: string;
  attendeeName: string;
  attendeeEmail: string;
  attendeePhone: string;
  appliedRole: string;
  customRoleName?: string;
  status: 'pending' | 'under-review' | 'approved' | 'rejected' | 'waitlisted';
  appliedAt: string;
  personalStatement: string;
  skills: Array<{ id: string; name: string; level: string; yearsOfExperience?: number }>;
  documents: Array<{ id: string; name: string; type: string; size: number; verified: boolean }>;
  recognitions: Array<{ id: string; title: string; organization: string; date: string; description?: string }>;
  previousVolunteerExperience?: string;
  emergencyContact: {
    name: string;
    relationship: string;
    phone: string;
    email: string;
  };
}

export function VolunteerManagement({ onClose }: VolunteerManagementProps) {
  const [view, setView] = useState<'overview' | 'applications' | 'roles'>('overview');
  const [selectedApplication, setSelectedApplication] = useState<VolunteerApplication | null>(null);
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [showRoleModal, setShowRoleModal] = useState(false);
  const [editingRole, setEditingRole] = useState<VolunteerRole | null>(null);

  // Mock volunteer roles data with state management
  const [volunteerRoles, setVolunteerRoles] = useState<VolunteerRole[]>([
    {
      id: '1',
      name: 'Security',
      description: 'Ensure safety and security of attendees throughout the event venue',
      requiredSkills: ['Crowd Management', 'First Aid', 'Communication'],
      capacity: 40,
      filled: 32,
      status: 'active',
      shiftTimes: '8:00 AM - 4:00 PM, 4:00 PM - 12:00 AM',
      specialRequirements: 'Background check required, Physical fitness',
      createdAt: '2024-11-01T10:00:00',
      updatedAt: '2024-12-10T14:30:00'
    },
    {
      id: '2',
      name: 'Medical',
      description: 'Provide first aid and medical assistance to attendees',
      requiredSkills: ['Emergency Medicine', 'CPR', 'First Aid'],
      capacity: 30,
      filled: 24,
      status: 'active',
      shiftTimes: '24/7 Rotating Shifts',
      specialRequirements: 'Valid medical certification, CPR certified',
      createdAt: '2024-11-01T10:00:00',
      updatedAt: '2024-12-08T09:15:00'
    },
    {
      id: '3',
      name: 'Coordination',
      description: 'Coordinate between different teams and manage event logistics',
      requiredSkills: ['Team Leadership', 'Event Planning', 'Problem Solving'],
      capacity: 35,
      filled: 28,
      status: 'active',
      shiftTimes: '7:00 AM - 7:00 PM',
      specialRequirements: 'Leadership experience, Excellent communication skills',
      createdAt: '2024-11-01T10:00:00',
      updatedAt: '2024-12-09T11:20:00'
    },
    {
      id: '4',
      name: 'Technical',
      description: 'Handle audio-visual equipment and technical support',
      requiredSkills: ['Audio Engineering', 'Lighting Design', 'Troubleshooting'],
      capacity: 20,
      filled: 18,
      status: 'active',
      shiftTimes: '6:00 AM - 2:00 AM (Setup to Teardown)',
      specialRequirements: 'Technical certification preferred',
      createdAt: '2024-11-01T10:00:00',
      updatedAt: '2024-12-07T16:45:00'
    },
    {
      id: '5',
      name: 'Registration',
      description: 'Manage attendee check-in and registration processes',
      requiredSkills: ['Customer Service', 'Data Entry', 'Communication'],
      capacity: 25,
      filled: 22,
      status: 'active',
      shiftTimes: '7:00 AM - 11:00 PM',
      specialRequirements: 'Customer service experience',
      createdAt: '2024-11-01T10:00:00',
      updatedAt: '2024-12-11T08:00:00'
    },
    {
      id: '6',
      name: 'Food Service',
      description: 'Assist with food distribution and vendor coordination',
      requiredSkills: ['Food Handling', 'Customer Service'],
      capacity: 18,
      filled: 16,
      status: 'active',
      shiftTimes: '10:00 AM - 10:00 PM',
      specialRequirements: 'Food handler certification preferred',
      createdAt: '2024-11-01T10:00:00',
      updatedAt: '2024-12-06T13:30:00'
    },
    {
      id: '7',
      name: 'Photography',
      description: 'Capture event moments and create visual content',
      requiredSkills: ['Photography', 'Video Editing', 'Social Media'],
      capacity: 12,
      filled: 10,
      status: 'active',
      shiftTimes: 'Flexible (Event Duration)',
      specialRequirements: 'Portfolio required, Own equipment preferred',
      createdAt: '2024-11-01T10:00:00',
      updatedAt: '2024-12-05T10:00:00'
    },
    {
      id: '8',
      name: 'Translation',
      description: 'Provide language translation and interpretation services',
      requiredSkills: ['Multilingual', 'Communication', 'Cultural Awareness'],
      capacity: 8,
      filled: 6,
      status: 'active',
      shiftTimes: '8:00 AM - 8:00 PM',
      specialRequirements: 'Fluency in at least 2 languages',
      createdAt: '2024-11-01T10:00:00',
      updatedAt: '2024-12-04T15:20:00'
    }
  ]);

  // Form state for creating/editing roles
  const [roleForm, setRoleForm] = useState<Partial<VolunteerRole>>({
    name: '',
    description: '',
    requiredSkills: [],
    capacity: 10,
    status: 'active',
    shiftTimes: '',
    specialRequirements: ''
  });

  // Mock data
  const stats: VolunteerStats = {
    totalApplications: 156,
    pending: 42,
    underReview: 18,
    approved: 78,
    rejected: 12,
    waitlisted: 6,
    fulfillmentRate: 87,
    byRole: volunteerRoles.reduce((acc, role) => {
      acc[role.name] = role.filled;
      return acc;
    }, {} as Record<string, number>)
  };

  const applications: VolunteerApplication[] = [
    {
      id: '1',
      attendeeName: 'Sarah Johnson',
      attendeeEmail: 'sarah.j@email.com',
      attendeePhone: '+1-555-0123',
      appliedRole: 'Security',
      status: 'pending',
      appliedAt: '2024-12-05T10:30:00',
      personalStatement: 'I have 5 years of experience in event security and crowd management. I am passionate about ensuring safe experiences for attendees.',
      skills: [
        { id: 's1', name: 'Crowd Management', level: 'expert', yearsOfExperience: 5 },
        { id: 's2', name: 'First Aid', level: 'advanced', yearsOfExperience: 3 }
      ],
      documents: [
        { id: 'd1', name: 'Security Certificate.pdf', type: 'certificate', size: 245000, verified: true },
        { id: 'd2', name: 'Resume.pdf', type: 'resume', size: 189000, verified: false }
      ],
      recognitions: [
        { id: 'r1', title: 'Best Security Volunteer 2023', organization: 'City Events', date: '2023-12-15', description: 'Recognized for exceptional service' }
      ],
      previousVolunteerExperience: 'Worked at Summer Music Festival 2022-2023, City Marathon 2023',
      emergencyContact: {
        name: 'John Johnson',
        relationship: 'Spouse',
        phone: '+1-555-0124',
        email: 'john.j@email.com'
      }
    },
    {
      id: '2',
      attendeeName: 'Michael Chen',
      attendeeEmail: 'michael.c@email.com',
      attendeePhone: '+1-555-0125',
      appliedRole: 'Medical',
      status: 'approved',
      appliedAt: '2024-12-04T14:20:00',
      personalStatement: 'Certified paramedic with experience in large-scale events. Ready to provide immediate medical assistance.',
      skills: [
        { id: 's3', name: 'Emergency Medicine', level: 'expert', yearsOfExperience: 8 },
        { id: 's4', name: 'CPR', level: 'expert', yearsOfExperience: 10 }
      ],
      documents: [
        { id: 'd3', name: 'Medical License.pdf', type: 'certificate', size: 312000, verified: true },
        { id: 'd4', name: 'CPR Certificate.pdf', type: 'certificate', size: 198000, verified: true }
      ],
      recognitions: [],
      emergencyContact: {
        name: 'Lisa Chen',
        relationship: 'Sister',
        phone: '+1-555-0126',
        email: 'lisa.c@email.com'
      }
    },
    {
      id: '3',
      attendeeName: 'Emma Rodriguez',
      attendeeEmail: 'emma.r@email.com',
      attendeePhone: '+1-555-0127',
      appliedRole: 'Coordination',
      status: 'pending',
      appliedAt: '2024-12-06T09:15:00',
      personalStatement: 'Event management professional with strong organizational skills and team leadership experience.',
      skills: [
        { id: 's5', name: 'Team Leadership', level: 'advanced', yearsOfExperience: 4 },
        { id: 's6', name: 'Event Planning', level: 'advanced', yearsOfExperience: 6 }
      ],
      documents: [
        { id: 'd5', name: 'Resume.pdf', type: 'resume', size: 256000, verified: false }
      ],
      recognitions: [
        { id: 'r2', title: 'Outstanding Coordinator Award', organization: 'Tech Conference 2023', date: '2023-10-20' }
      ],
      previousVolunteerExperience: 'Coordinated multiple tech conferences and community events',
      emergencyContact: {
        name: 'Carlos Rodriguez',
        relationship: 'Father',
        phone: '+1-555-0128',
        email: 'carlos.r@email.com'
      }
    },
    {
      id: '4',
      attendeeName: 'David Park',
      attendeeEmail: 'david.p@email.com',
      attendeePhone: '+1-555-0129',
      appliedRole: 'Technical',
      status: 'under-review',
      appliedAt: '2024-12-03T16:45:00',
      personalStatement: 'Audio-visual technician with expertise in live event production and troubleshooting.',
      skills: [
        { id: 's7', name: 'Audio Engineering', level: 'expert', yearsOfExperience: 7 },
        { id: 's8', name: 'Lighting Design', level: 'advanced', yearsOfExperience: 5 }
      ],
      documents: [
        { id: 'd6', name: 'AV Certificate.pdf', type: 'certificate', size: 278000, verified: true }
      ],
      recognitions: [],
      emergencyContact: {
        name: 'Jennifer Park',
        relationship: 'Spouse',
        phone: '+1-555-0130',
        email: 'jennifer.p@email.com'
      }
    },
    {
      id: '5',
      attendeeName: 'Aisha Patel',
      attendeeEmail: 'aisha.p@email.com',
      attendeePhone: '+1-555-0131',
      appliedRole: 'Registration',
      status: 'approved',
      appliedAt: '2024-12-02T11:30:00',
      personalStatement: 'Customer service professional with excellent communication skills and attention to detail.',
      skills: [
        { id: 's9', name: 'Customer Service', level: 'advanced', yearsOfExperience: 4 },
        { id: 's10', name: 'Data Entry', level: 'expert', yearsOfExperience: 5 }
      ],
      documents: [
        { id: 'd7', name: 'Resume.pdf', type: 'resume', size: 223000, verified: false }
      ],
      recognitions: [],
      previousVolunteerExperience: 'Registration desk at multiple community events and conferences',
      emergencyContact: {
        name: 'Raj Patel',
        relationship: 'Brother',
        phone: '+1-555-0132',
        email: 'raj.p@email.com'
      }
    }
  ];

  const statusColors = {
    pending: 'bg-yellow-100 text-yellow-800 border-yellow-300',
    'under-review': 'bg-blue-100 text-blue-800 border-blue-300',
    approved: 'bg-green-100 text-green-800 border-green-300',
    rejected: 'bg-red-100 text-red-800 border-red-300',
    waitlisted: 'bg-purple-100 text-purple-800 border-purple-300'
  };

  const roleStatusColors = {
    active: 'bg-green-100 text-green-800 border-green-300',
    closed: 'bg-red-100 text-red-800 border-red-300',
    paused: 'bg-amber-100 text-amber-800 border-amber-300'
  };

  const statusIcons = {
    pending: Clock,
    'under-review': AlertCircle,
    approved: CheckCircle,
    rejected: XCircle,
    waitlisted: Clock
  };

  const filteredApplications = applications.filter(app => {
    const matchesStatus = filterStatus === 'all' || app.status === filterStatus;
    const matchesSearch = app.attendeeName.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         app.appliedRole.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesStatus && matchesSearch;
  });

  const handleUpdateStatus = (applicationId: string, status: string) => {
    alert(`Application ${status} successfully!`);
    setSelectedApplication(null);
  };

  // Role CRUD operations
  const handleCreateRole = () => {
    setEditingRole(null);
    setRoleForm({
      name: '',
      description: '',
      requiredSkills: [],
      capacity: 10,
      status: 'active',
      shiftTimes: '',
      specialRequirements: ''
    });
    setShowRoleModal(true);
  };

  const handleEditRole = (role: VolunteerRole) => {
    setEditingRole(role);
    setRoleForm({ ...role });
    setShowRoleModal(true);
  };

  const handleSaveRole = () => {
    if (!roleForm.name || !roleForm.description) {
      alert('Please fill in all required fields');
      return;
    }

    if (editingRole) {
      setVolunteerRoles(volunteerRoles.map(role => 
        role.id === editingRole.id 
          ? { 
              ...role, 
              ...roleForm,
              updatedAt: new Date().toISOString(),
              requiredSkills: roleForm.requiredSkills || []
            } as VolunteerRole
          : role
      ));
      alert('Role updated successfully!');
    } else {
      const newRole: VolunteerRole = {
        id: `role-${Date.now()}`,
        name: roleForm.name!,
        description: roleForm.description!,
        requiredSkills: roleForm.requiredSkills || [],
        capacity: roleForm.capacity || 10,
        filled: 0,
        status: roleForm.status as 'active' | 'closed' | 'paused' || 'active',
        shiftTimes: roleForm.shiftTimes || '',
        specialRequirements: roleForm.specialRequirements || '',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };
      setVolunteerRoles([...volunteerRoles, newRole]);
      alert('Role created successfully!');
    }

    setShowRoleModal(false);
    setEditingRole(null);
    setRoleForm({
      name: '',
      description: '',
      requiredSkills: [],
      capacity: 10,
      status: 'active',
      shiftTimes: '',
      specialRequirements: ''
    });
  };

  const handleDeleteRole = (roleId: string) => {
    if (window.confirm('Are you sure you want to delete this role? This action cannot be undone.')) {
      setVolunteerRoles(volunteerRoles.filter(role => role.id !== roleId));
      alert('Role deleted successfully!');
    }
  };

  const handleToggleRoleStatus = (roleId: string, currentStatus: string) => {
    const newStatus = currentStatus === 'active' ? 'paused' : 'active';
    setVolunteerRoles(volunteerRoles.map(role => 
      role.id === roleId 
        ? { ...role, status: newStatus as 'active' | 'closed' | 'paused', updatedAt: new Date().toISOString() }
        : role
    ));
    alert(`Role ${newStatus === 'active' ? 'activated' : 'paused'} successfully!`);
  };

  const handleAddSkill = (skill: string) => {
    if (skill && !roleForm.requiredSkills?.includes(skill)) {
      setRoleForm({
        ...roleForm,
        requiredSkills: [...(roleForm.requiredSkills || []), skill]
      });
    }
  };

  const handleRemoveSkill = (skill: string) => {
    setRoleForm({
      ...roleForm,
      requiredSkills: (roleForm.requiredSkills || []).filter(s => s !== skill)
    });
  };

  // Roles View
  if (view === 'roles') {
    return (
      <div className="w-full h-full flex flex-col">
        {/* Header */}
        <div className="bg-gradient-to-r from-purple-600 to-blue-600 text-white p-6 flex items-center justify-between">
            <div className="flex items-center gap-4">
              <button
                onClick={() => setView('overview')}
                className="p-2 hover:bg-white/20 rounded-lg transition-all duration-200"
              >
                <ArrowLeft className="w-5 h-5" />
              </button>
              <div>
                <h1 className="text-2xl mb-1">Volunteer Roles Management</h1>
                <p className="text-purple-100 text-sm">{volunteerRoles.length} roles configured</p>
              </div>
            </div>
            <button
              onClick={handleCreateRole}
              className="px-4 py-2.5 bg-white text-purple-600 rounded-lg hover:bg-purple-50 transition-all duration-200 flex items-center gap-2"
            >
              <Plus className="w-5 h-5" />
              Create New Role
            </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6 bg-gradient-to-br from-purple-50 via-blue-50 to-pink-50">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {volunteerRoles.map(role => (
                <div key={role.id} className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden hover:shadow-lg transition-all">
                  {/* Role Header */}
                  <div className="bg-gradient-to-r from-blue-50 to-indigo-50 p-6 border-b border-slate-200">
                    <div className="flex items-start justify-between mb-3">
                      <h3 className="text-xl text-slate-900">{role.name}</h3>
                      <span className={`px-3 py-1 rounded-lg text-xs border ${roleStatusColors[role.status]}`}>
                        {role.status}
                      </span>
                    </div>
                    <p className="text-slate-600 text-sm">{role.description}</p>
                  </div>

                  {/* Role Stats */}
                  <div className="p-6 space-y-4">
                    {/* Capacity Progress */}
                    <div>
                      <div className="flex justify-between items-center mb-2">
                        <span className="text-xs text-slate-600">Capacity</span>
                        <span className="text-xs text-slate-900">{role.filled} / {role.capacity}</span>
                      </div>
                      <div className="w-full bg-slate-200 rounded-full h-2">
                        <div 
                          className={`h-2 rounded-full transition-all ${
                            (role.filled / role.capacity) >= 0.9 ? 'bg-green-600' :
                            (role.filled / role.capacity) >= 0.7 ? 'bg-blue-600' :
                            'bg-amber-600'
                          }`}
                          style={{ width: `${Math.min((role.filled / role.capacity) * 100, 100)}%` }}
                        />
                      </div>
                    </div>

                    {/* Required Skills */}
                    <div>
                      <p className="text-xs text-slate-600 mb-2">Required Skills</p>
                      <div className="flex flex-wrap gap-1.5">
                        {role.requiredSkills.slice(0, 3).map((skill, idx) => (
                          <span key={idx} className="px-2 py-1 bg-blue-100 text-blue-700 rounded text-xs">
                            {skill}
                          </span>
                        ))}
                        {role.requiredSkills.length > 3 && (
                          <span className="px-2 py-1 bg-slate-100 text-slate-600 rounded text-xs">
                            +{role.requiredSkills.length - 3} more
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Shift Times */}
                    <div>
                      <p className="text-xs text-slate-600 mb-1">Shift Times</p>
                      <p className="text-sm text-slate-900">{role.shiftTimes}</p>
                    </div>

                    {/* Actions */}
                    <div className="flex gap-2 pt-2">
                      <button
                        onClick={() => handleEditRole(role)}
                        className="flex-1 px-3 py-2 bg-blue-50 text-blue-700 rounded-lg border border-blue-200 hover:bg-blue-100 transition-all flex items-center gap-2 justify-center text-sm"
                      >
                        <Edit2 className="w-4 h-4" />
                        Edit
                      </button>
                      <button
                        onClick={() => handleToggleRoleStatus(role.id, role.status)}
                        className={`flex-1 px-3 py-2 rounded-lg border transition-all flex items-center gap-2 justify-center text-sm ${
                          role.status === 'active' 
                            ? 'bg-amber-50 text-amber-700 border-amber-200 hover:bg-amber-100'
                            : 'bg-green-50 text-green-700 border-green-200 hover:bg-green-100'
                        }`}
                      >
                        <Settings className="w-4 h-4" />
                        {role.status === 'active' ? 'Pause' : 'Activate'}
                      </button>
                      <button
                        onClick={() => handleDeleteRole(role.id)}
                        className="px-3 py-2 bg-red-50 text-red-700 rounded-lg border border-red-200 hover:bg-red-100 transition-all"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Role Creation/Edit Modal */}
          {showRoleModal && (
            <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-6">
              <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
                <div className="bg-gradient-to-r from-blue-600 to-indigo-600 text-white p-6 rounded-t-2xl sticky top-0 z-10">
                  <div className="flex items-center justify-between">
                    <h2 className="text-2xl">{editingRole ? 'Edit Volunteer Role' : 'Create New Volunteer Role'}</h2>
                    <button
                      onClick={() => setShowRoleModal(false)}
                      className="p-2 hover:bg-white/20 rounded-lg transition-all"
                    >
                      <X className="w-6 h-6" />
                    </button>
                  </div>
                </div>

                <div className="p-6 space-y-4">
                  {/* Role Name */}
                  <div>
                    <label className="text-slate-700 mb-2 block">Role Name *</label>
                    <input
                      type="text"
                      value={roleForm.name}
                      onChange={(e) => setRoleForm({ ...roleForm, name: e.target.value })}
                      placeholder="e.g., Event Coordinator"
                      className="w-full px-4 py-3 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>

                  {/* Description */}
                  <div>
                    <label className="text-slate-700 mb-2 block">Description *</label>
                    <textarea
                      value={roleForm.description}
                      onChange={(e) => setRoleForm({ ...roleForm, description: e.target.value })}
                      placeholder="Describe the responsibilities and duties of this role"
                      rows={3}
                      className="w-full px-4 py-3 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>

                  {/* Capacity */}
                  <div>
                    <label className="text-slate-700 mb-2 block">Capacity (Number of Volunteers Needed)</label>
                    <input
                      type="number"
                      value={roleForm.capacity}
                      onChange={(e) => setRoleForm({ ...roleForm, capacity: parseInt(e.target.value) || 10 })}
                      min="1"
                      className="w-full px-4 py-3 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>

                  {/* Required Skills */}
                  <div>
                    <label className="text-slate-700 mb-2 block">Required Skills</label>
                    <div className="flex gap-2 mb-2">
                      <input
                        type="text"
                        id="skillInput"
                        placeholder="Add a skill and press Enter"
                        onKeyPress={(e) => {
                          if (e.key === 'Enter') {
                            const input = e.currentTarget;
                            handleAddSkill(input.value);
                            input.value = '';
                          }
                        }}
                        className="flex-1 px-4 py-3 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
                      />
                      <button
                        onClick={() => {
                          const input = document.getElementById('skillInput') as HTMLInputElement;
                          if (input) {
                            handleAddSkill(input.value);
                            input.value = '';
                          }
                        }}
                        className="px-4 py-3 bg-blue-600 text-white rounded-xl hover:bg-blue-700 transition-all"
                      >
                        <Plus className="w-5 h-5" />
                      </button>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {roleForm.requiredSkills?.map((skill, idx) => (
                        <span key={idx} className="px-3 py-1.5 bg-blue-100 text-blue-700 rounded-lg border border-blue-200 flex items-center gap-2">
                          {skill}
                          <button
                            onClick={() => handleRemoveSkill(skill)}
                            className="hover:bg-blue-200 rounded-full p-0.5"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </span>
                      ))}
                    </div>
                  </div>

                  {/* Shift Times */}
                  <div>
                    <label className="text-slate-700 mb-2 block">Shift Times</label>
                    <input
                      type="text"
                      value={roleForm.shiftTimes}
                      onChange={(e) => setRoleForm({ ...roleForm, shiftTimes: e.target.value })}
                      placeholder="e.g., 8:00 AM - 4:00 PM, 4:00 PM - 12:00 AM"
                      className="w-full px-4 py-3 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>

                  {/* Special Requirements */}
                  <div>
                    <label className="text-slate-700 mb-2 block">Special Requirements</label>
                    <textarea
                      value={roleForm.specialRequirements}
                      onChange={(e) => setRoleForm({ ...roleForm, specialRequirements: e.target.value })}
                      placeholder="List any special requirements, certifications, or qualifications needed"
                      rows={2}
                      className="w-full px-4 py-3 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>

                  {/* Status */}
                  <div>
                    <label className="text-slate-700 mb-2 block">Status</label>
                    <select
                      value={roleForm.status}
                      onChange={(e) => setRoleForm({ ...roleForm, status: e.target.value as 'active' | 'closed' | 'paused' })}
                      className="w-full px-4 py-3 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
                    >
                      <option value="active">Active</option>
                      <option value="paused">Paused</option>
                      <option value="closed">Closed</option>
                    </select>
                  </div>

                  {/* Action Buttons */}
                  <div className="flex gap-3 pt-4">
                    <button
                      onClick={() => setShowRoleModal(false)}
                      className="flex-1 px-6 py-3 bg-slate-100 text-slate-700 rounded-xl hover:bg-slate-200 transition-all"
                    >
                      Cancel
                    </button>
                    <button
                      onClick={handleSaveRole}
                      className="flex-1 px-6 py-3 bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-xl hover:from-blue-700 hover:to-indigo-700 transition-all shadow-lg flex items-center gap-2 justify-center"
                    >
                      <Save className="w-5 h-5" />
                      {editingRole ? 'Update Role' : 'Create Role'}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
    //   </div>
    );
  }

  if (view === 'overview') {
    return (
      <div className="w-full h-full flex flex-col">
        {/* Header */}
        <div className="bg-gradient-to-r from-purple-600 to-blue-600 text-white p-6 flex items-center justify-between">
            <div className="flex items-center gap-4">
              <button
                onClick={onClose}
                className="p-2 hover:bg-white/20 rounded-lg transition-all duration-200"
              >
                <ArrowLeft className="w-5 h-5" />
              </button>
              <div>
                <h1 className="text-2xl mb-1">Volunteer Management</h1>
                <p className="text-purple-100 text-sm">Event: Summer Music Festival 2025</p>
              </div>
            </div>
            
            <div className="flex gap-3">
              <button
                onClick={() => setView('roles')}
                className="px-4 py-2.5 bg-white/10 text-white border border-white/20 rounded-lg hover:bg-white/20 transition-all duration-200 flex items-center gap-2"
              >
                <Settings className="w-5 h-5" />
                Manage Roles
              </button>
              <button
                onClick={() => setView('applications')}
                className="px-4 py-2.5 bg-white text-purple-600 rounded-lg hover:bg-purple-50 transition-all duration-200 flex items-center gap-2"
              >
                <Users className="w-5 h-5" />
                View All Applications
              </button>
            </div>
          </div>

          {/* Content */}
          <div className="flex-1 overflow-y-auto p-6 bg-gradient-to-br from-purple-50 via-blue-50 to-pink-50">
            <div className="space-y-6">
              {/* Stats Cards */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 hover:shadow-md transition-all">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-slate-600 mb-1">Total Applications</p>
                      <p className="text-3xl text-purple-600">{stats.totalApplications}</p>
                    </div>
                    <div className="w-12 h-12 bg-purple-100 rounded-lg flex items-center justify-center">
                      <Users className="w-6 h-6 text-purple-600" />
                    </div>
                  </div>
                </div>

                <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 hover:shadow-md transition-all">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-slate-600 mb-1">Pending Review</p>
                      <p className="text-3xl text-yellow-600">{stats.pending}</p>
                    </div>
                    <div className="w-12 h-12 bg-yellow-100 rounded-lg flex items-center justify-center">
                      <Clock className="w-6 h-6 text-yellow-600" />
                    </div>
                  </div>
                </div>

                <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 hover:shadow-md transition-all">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-slate-600 mb-1">Approved</p>
                      <p className="text-3xl text-green-600">{stats.approved}</p>
                    </div>
                    <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center">
                      <CheckCircle className="w-6 h-6 text-green-600" />
                    </div>
                  </div>
                </div>

                <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 hover:shadow-md transition-all">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-slate-600 mb-1">Fulfillment Rate</p>
                      <p className="text-3xl text-blue-600">{stats.fulfillmentRate}%</p>
                    </div>
                    <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
                      <TrendingUp className="w-6 h-6 text-blue-600" />
                    </div>
                  </div>
                </div>
              </div>

              {/* Applications by Role */}
              <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
                <h3 className="text-slate-900 text-lg mb-4 flex items-center gap-2">
                  <BarChart3 className="w-5 h-5" />
                  Applications by Role
                </h3>
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                  {Object.entries(stats.byRole).map(([role, count]) => (
                    <div key={role} className="bg-gradient-to-br from-slate-50 to-white border border-slate-200 rounded-lg p-4 text-center">
                      <p className="text-2xl text-purple-600 mb-1">{count}</p>
                      <p className="text-sm text-slate-600">{role}</p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Recent Applications */}
              <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-slate-900 text-lg">Recent Applications</h3>
                  <button
                    onClick={() => setView('applications')}
                    className="text-blue-600 hover:text-blue-700 text-sm transition-colors"
                  >
                    View All
                  </button>
                </div>
                <div className="space-y-3">
                  {applications.slice(0, 5).map(app => {
                    const StatusIcon = statusIcons[app.status];
                    return (
                      <div key={app.id} className="bg-gradient-to-r from-slate-50 to-white border border-slate-200 rounded-lg p-4 hover:border-blue-300 hover:shadow-md transition-all">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-4">
                            <div className="w-12 h-12 bg-purple-100 rounded-full flex items-center justify-center">
                              <span className="text-purple-600 text-lg">{app.attendeeName.charAt(0)}</span>
                            </div>
                            <div>
                              <p className="text-slate-900">{app.attendeeName}</p>
                              <p className="text-sm text-slate-600">{app.appliedRole}</p>
                            </div>
                          </div>
                          <div className="flex items-center gap-3">
                            <span className={`px-3 py-1 rounded-full text-xs border ${statusColors[app.status]} flex items-center gap-1`}>
                              <StatusIcon className="w-3 h-3" />
                              {app.status}
                            </span>
                            <button
                              onClick={() => {
                                setSelectedApplication(app);
                                setView('applications');
                              }}
                              className="px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-sm hover:border-blue-300 transition-all"
                            >
                              <Eye className="w-4 h-4" />
                            </button>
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
    //   </div>
    );
  }

  // Applications View
  return (
    <div className="w-full h-full flex flex-col">
      {/* Header */}
      <div className="bg-gradient-to-r from-purple-600 to-blue-600 text-white p-6 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <button
              onClick={() => setView('overview')}
              className="p-2 hover:bg-white/20 rounded-lg transition-all duration-200"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div>
              <h1 className="text-2xl mb-1">Volunteer Applications</h1>
              <p className="text-purple-100 text-sm">{filteredApplications.length} applications</p>
            </div>
          </div>
          <button className="px-4 py-2.5 bg-white text-purple-600 rounded-lg hover:bg-purple-50 transition-all duration-200 flex items-center gap-2">
            <Download className="w-4 h-4" />
            Export
          </button>
        </div>

        {/* Filters */}
        <div className="bg-white border-b border-slate-200 p-4">
          <div className="flex gap-4">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
              <input
                type="text"
                placeholder="Search by name or role..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
              />
            </div>
            <select
              className="px-4 py-2.5 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
            >
              <option value="all">All Status</option>
              <option value="pending">Pending</option>
              <option value="under-review">Under Review</option>
              <option value="approved">Approved</option>
              <option value="rejected">Rejected</option>
              <option value="waitlisted">Waitlisted</option>
            </select>
          </div>
        </div>

        {/* Applications List */}
        <div className="flex-1 overflow-y-auto p-6 bg-gradient-to-br from-purple-50 via-blue-50 to-pink-50">
          <div className="space-y-4">
            {filteredApplications.map(app => {
              const StatusIcon = statusIcons[app.status];
              const isSelected = selectedApplication?.id === app.id;

              return (
                <div
                  key={app.id}
                  className={`bg-white rounded-xl border-2 transition-all ${
                    isSelected ? 'border-purple-400 shadow-lg' : 'border-slate-200 hover:shadow-md'
                  }`}
                >
                  <div className="p-6">
                    <div className="space-y-4">
                      {/* Header */}
                      <div className="flex items-start justify-between">
                        <div className="flex items-center gap-4">
                          <div className="w-16 h-16 bg-gradient-to-br from-purple-500 to-blue-500 rounded-full flex items-center justify-center text-white text-xl">
                            {app.attendeeName.charAt(0)}
                          </div>
                          <div>
                            <h3 className="text-xl text-slate-900">{app.attendeeName}</h3>
                            <p className="text-sm text-slate-600">{app.attendeeEmail}</p>
                            <p className="text-sm text-slate-600">{app.attendeePhone}</p>
                          </div>
                        </div>
                        <span className={`px-4 py-2 rounded-lg text-sm border ${statusColors[app.status]} flex items-center gap-2`}>
                          <StatusIcon className="w-4 h-4" />
                          {app.status}
                        </span>
                      </div>

                      {/* Role & Details */}
                      <div className="grid grid-cols-4 gap-4 py-4 border-y border-slate-200">
                        <div>
                          <p className="text-xs text-slate-600 mb-1">Applied Role</p>
                          <p className="text-slate-900">{app.appliedRole}</p>
                        </div>
                        <div>
                          <p className="text-xs text-slate-600 mb-1">Applied Date</p>
                          <p className="text-slate-900">{new Date(app.appliedAt).toLocaleDateString()}</p>
                        </div>
                        <div>
                          <p className="text-xs text-slate-600 mb-1">Skills</p>
                          <p className="text-slate-900">{app.skills.length} skills listed</p>
                        </div>
                        <div>
                          <p className="text-xs text-slate-600 mb-1">Documents</p>
                          <p className="text-slate-900">{app.documents.length} uploaded</p>
                        </div>
                      </div>

                      {/* Expanded Details */}
                      {isSelected && (
                        <div className="space-y-4 pt-4">
                          {/* Personal Statement */}
                          <div>
                            <p className="text-slate-900 mb-2">Personal Statement</p>
                            <p className="text-sm text-slate-700 bg-slate-50 p-3 rounded-lg">
                              {app.personalStatement}
                            </p>
                          </div>

                          {/* Skills */}
                          <div>
                            <p className="text-slate-900 mb-2">Skills & Expertise</p>
                            <div className="flex flex-wrap gap-2">
                              {app.skills.map(skill => (
                                <span key={skill.id} className="px-3 py-1.5 bg-purple-100 text-purple-700 rounded-lg text-sm border border-purple-300">
                                  {skill.name} ({skill.level})
                                  {skill.yearsOfExperience && ` • ${skill.yearsOfExperience} yrs`}
                                </span>
                              ))}
                            </div>
                          </div>

                          {/* Documents */}
                          <div>
                            <p className="text-slate-900 mb-2">Uploaded Documents</p>
                            <div className="grid grid-cols-2 gap-2">
                              {app.documents.map(doc => (
                                <div key={doc.id} className="bg-slate-50 border border-slate-200 rounded-lg p-3">
                                  <div className="flex items-center gap-2">
                                    <FileText className="w-4 h-4 text-blue-600" />
                                    <div className="flex-1 min-w-0">
                                      <p className="text-sm text-slate-900 truncate">{doc.name}</p>
                                      <p className="text-xs text-slate-600">
                                        {doc.type} • {(doc.size / 1024).toFixed(1)} KB
                                      </p>
                                    </div>
                                    {doc.verified && (
                                      <CheckCircle className="w-4 h-4 text-green-600" />
                                    )}
                                  </div>
                                </div>
                              ))}
                            </div>
                          </div>

                          {/* Recognitions */}
                          {app.recognitions.length > 0 && (
                            <div>
                              <p className="text-slate-900 mb-2">Awards & Recognition</p>
                              <div className="space-y-2">
                                {app.recognitions.map(rec => (
                                  <div key={rec.id} className="bg-yellow-50 border border-yellow-200 rounded-lg p-3">
                                    <div className="flex items-start gap-3">
                                      <Award className="w-5 h-5 text-yellow-600 flex-shrink-0 mt-0.5" />
                                      <div>
                                        <p className="text-slate-900">{rec.title}</p>
                                        <p className="text-sm text-slate-600">
                                          {rec.organization} • {rec.date}
                                        </p>
                                        {rec.description && (
                                          <p className="text-sm text-slate-700 mt-1">{rec.description}</p>
                                        )}
                                      </div>
                                    </div>
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}

                          {/* Previous Experience */}
                          {app.previousVolunteerExperience && (
                            <div>
                              <p className="text-slate-900 mb-2">Previous Volunteer Experience</p>
                              <p className="text-sm text-slate-700 bg-slate-50 p-3 rounded-lg">
                                {app.previousVolunteerExperience}
                              </p>
                            </div>
                          )}
                        </div>
                      )}

                      {/* Actions */}
                      <div className="flex gap-2">
                        <button
                          onClick={() => setSelectedApplication(isSelected ? null : app)}
                          className="px-4 py-2 bg-white border border-slate-200 rounded-lg hover:border-blue-300 transition-all flex items-center gap-2"
                        >
                          <Eye className="w-4 h-4" />
                          {isSelected ? 'Hide Details' : 'View Details'}
                        </button>
                        
                        {app.status === 'pending' && (
                          <>
                            <button
                              onClick={() => handleUpdateStatus(app.id, 'approved')}
                              className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-all flex items-center gap-2"
                            >
                              <CheckCircle className="w-4 h-4" />
                              Approve
                            </button>
                            <button
                              onClick={() => handleUpdateStatus(app.id, 'rejected')}
                              className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-all flex items-center gap-2"
                            >
                              <XCircle className="w-4 h-4" />
                              Reject
                            </button>
                            <button
                              onClick={() => handleUpdateStatus(app.id, 'under-review')}
                              className="px-4 py-2 bg-white border border-slate-200 rounded-lg hover:border-blue-300 transition-all flex items-center gap-2"
                            >
                              <AlertCircle className="w-4 h-4" />
                              Review Later
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {filteredApplications.length === 0 && (
            <div className="bg-white rounded-xl p-12 text-center">
              <Users className="w-16 h-16 mx-auto text-slate-400 mb-4" />
              <h3 className="text-xl text-slate-900 mb-2">No applications found</h3>
              <p className="text-slate-600">Try adjusting your filters</p>
            </div>
          )}
        </div>
      </div>
  );
}

export default VolunteerManagement;
