import React, { useEffect, useState } from 'react';
import { useAppDispatch, useAppSelector } from '../store/hooks.ts';
import {
  getOverallAnalyticsRequest,
  getLeaderboardRequest,
  getTrendsRequest,
  getBillableAnalyticsRequest,
  getProjectAnalyticsRequest,
  getUserAnalyticsRequest,
} from '../store/slices/analyticsSlice.ts';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
  LineChart, Line, PieChart, Pie, Cell, AreaChart, Area, RadarChart, PolarGrid,
  PolarAngleAxis, PolarRadiusAxis, Radar
} from 'recharts';
import {
  ChartBarIcon,
  UsersIcon,
  ClockIcon,
  CurrencyDollarIcon,
  ArrowTrendingUpIcon,
  TrophyIcon,
  DocumentTextIcon,
  CalendarIcon,
} from '@heroicons/react/24/outline';

const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884D8', '#82CA9D'];

const Analytics: React.FC = () => {
  const dispatch = useAppDispatch();
  const { user } = useAppSelector(state => state.auth);
  const { projects } = useAppSelector(state => state.projects);
  const {
    overallAnalytics,
    overallLoading,
    leaderboard,
    leaderboardLoading,
    trends,
    trendsLoading,
    billableAnalytics,
    billableLoading,
    projectAnalytics,
    projectLoading,
    userAnalytics,
    userLoading,
  } = useAppSelector(state => state.analytics);

  const [selectedProject, setSelectedProject] = useState<string>('');
  const [selectedPeriod, setSelectedPeriod] = useState<'week' | 'month' | 'quarter'>('month');

  useEffect(() => {
    // Load overall analytics for admin and manager users
    if (user?.role === 'ADMIN' || user?.role === 'MANAGER') {
      dispatch(getOverallAnalyticsRequest());
      dispatch(getLeaderboardRequest());
      dispatch(getTrendsRequest(selectedPeriod));
      dispatch(getBillableAnalyticsRequest());
    } else {
      // Load user's own analytics
      if (user?.id) {
        dispatch(getUserAnalyticsRequest(user.id));
      }
    }
  }, [dispatch, user, selectedPeriod]);

  useEffect(() => {
    if (selectedProject) {
      dispatch(getProjectAnalyticsRequest(selectedProject));
    }
  }, [dispatch, selectedProject]);

  // Prepare data for charts
  const prepareTasksByStatusData = () => {
    if (!overallAnalytics?.tasksByStatus) return [];
    return Object.entries(overallAnalytics.tasksByStatus).map(([status, count]) => ({
      name: status.replace('_', ' '),
      value: count,
    }));
  };

  const prepareProjectsByStatusData = () => {
    if (!overallAnalytics?.projectsByStatus) return [];
    return Object.entries(overallAnalytics.projectsByStatus).map(([status, count]) => ({
      name: status,
      value: count,
    }));
  };

  const prepareTrendsData = () => {
    return trends.map(trend => ({
      date: new Date(trend.date).toLocaleDateString(),
      hours: trend.totalHours,
      entries: trend.entryCount,
    }));
  };

  const prepareLeaderboardData = () => {
    return leaderboard.slice(0, 10).map(entry => ({
      name: `${entry.user?.firstName || 'Unknown'} ${entry.user?.lastName || 'User'}`,
      hours: entry.totalHours || 0,
      tasks: entry.completedTasks || 0,
      rank: entry.rank || 0,
    }));
  };

  const prepareUserHoursData = () => {
    if (!userAnalytics[user?.id || '']?.hoursByMonth) return [];
    return Object.entries(userAnalytics[user?.id || '']?.hoursByMonth || {}).map(([month, hours]) => ({
      month,
      hours,
    }));
  };

  const prepareProjectProgressData = () => {
    if (!selectedProject || !projectAnalytics[selectedProject]) return [];
    const analytics = projectAnalytics[selectedProject];
    return [
      { name: 'Completed', value: analytics.completedTasks, color: '#00C49F' },
      { name: 'In Progress', value: analytics.inProgressTasks, color: '#FFBB28' },
      { name: 'Pending', value: analytics.pendingTasks, color: '#FF8042' },
    ];
  };

  const StatCard: React.FC<{ title: string; value: string | number; icon: React.ReactNode; color: string }> = ({ title, value, icon, color }) => (
    <div className="bg-white rounded-lg shadow-md p-6 border-l-4" style={{ borderLeftColor: color }}>
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-medium text-gray-600">{title}</p>
          <p className="text-2xl font-bold text-gray-900">{value}</p>
        </div>
        <div className="p-3 rounded-full" style={{ backgroundColor: `${color}20` }}>
          {icon}
        </div>
      </div>
    </div>
  );

  if (user?.role !== 'ADMIN' && user?.role !== 'MANAGER') {
    return (
      <div className="max-w-7xl mx-auto p-6">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">My Analytics</h1>
          <p className="text-gray-600 mt-2">Track your personal performance and time tracking</p>
        </div>

        {userLoading[user?.id || ''] ? (
          <div className="flex justify-center items-center h-64">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {/* Personal Stats */}
            <div className="space-y-6">
              <h2 className="text-xl font-semibold text-gray-900">Personal Statistics</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <StatCard
                  title="Total Hours"
                  value={`${userAnalytics[user?.id || '']?.totalHours || 0}h`}
                  icon={<ClockIcon className="h-6 w-6 text-blue-600" />}
                  color="#3B82F6"
                />
                <StatCard
                  title="Completed Tasks"
                  value={userAnalytics[user?.id || '']?.completedTasks || 0}
                  icon={<DocumentTextIcon className="h-6 w-6 text-green-600" />}
                  color="#10B981"
                />
                <StatCard
                  title="Total Tasks"
                  value={userAnalytics[user?.id || '']?.totalTasks || 0}
                  icon={<DocumentTextIcon className="h-6 w-6 text-purple-600" />}
                  color="#8B5CF6"
                />
                <StatCard
                  title="Completion Rate"
                  value={`${Math.round(userAnalytics[user?.id || '']?.completionRate || 0)}%`}
                  icon={<ArrowTrendingUpIcon className="h-6 w-6 text-orange-600" />}
                  color="#F59E0B"
                />
              </div>
            </div>

            {/* Hours Over Time */}
            <div className="bg-white rounded-lg shadow-md p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Hours Over Time</h3>
              <ResponsiveContainer width="100%" height={300}>
                <AreaChart data={prepareUserHoursData()}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="month" />
                  <YAxis />
                  <Tooltip />
                  <Area type="monotone" dataKey="hours" stroke="#3B82F6" fill="#3B82F6" fillOpacity={0.3} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto p-6">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900">Analytics Dashboard</h1>
        <p className="text-gray-600 mt-2">Comprehensive insights and performance metrics</p>
      </div>

      {/* Period Selector */}
      <div className="mb-6">
        <div className="flex space-x-2">
          {(['week', 'month', 'quarter'] as const).map((period) => (
            <button
              key={period}
              onClick={() => setSelectedPeriod(period)}
              className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                selectedPeriod === period
                  ? 'bg-primary-600 text-white'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              {period.charAt(0).toUpperCase() + period.slice(1)}
            </button>
          ))}
        </div>
      </div>

      {overallLoading ? (
        <div className="flex justify-center items-center h-64">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
        </div>
      ) : (
        <>
          {/* Overall Statistics */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
            <StatCard
              title="Total Projects"
              value={overallAnalytics?.totalProjects || 0}
              icon={<DocumentTextIcon className="h-6 w-6 text-blue-600" />}
              color="#3B82F6"
            />
            <StatCard
              title="Active Projects"
              value={overallAnalytics?.activeProjects || 0}
              icon={<ChartBarIcon className="h-6 w-6 text-green-600" />}
              color="#10B981"
            />
            <StatCard
              title="Total Tasks"
              value={overallAnalytics?.totalTasks || 0}
              icon={<DocumentTextIcon className="h-6 w-6 text-purple-600" />}
              color="#8B5CF6"
            />
            <StatCard
              title="Total Hours"
              value={`${overallAnalytics?.totalHours || 0}h`}
              icon={<ClockIcon className="h-6 w-6 text-orange-600" />}
              color="#F59E0B"
            />
          </div>

          {/* Charts Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-8">
            {/* Tasks by Status */}
            <div className="bg-white rounded-lg shadow-md p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Tasks by Status</h3>
              <ResponsiveContainer width="100%" height={300}>
                <PieChart>
                  <Pie
                    data={prepareTasksByStatusData()}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                    outerRadius={80}
                    fill="#8884d8"
                    dataKey="value"
                  >
                    {prepareTasksByStatusData().map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </div>

            {/* Projects by Status */}
            {/* Projects by Status */}
<div className="bg-white rounded-lg shadow-md p-6">
  <h3 className="text-lg font-semibold text-gray-900 mb-4">Projects by Status</h3>
  <ResponsiveContainer width="100%" height={300}>
    <BarChart data={prepareProjectsByStatusData()}>
      <CartesianGrid strokeDasharray="3 3" />
      <XAxis dataKey="name" />
      <YAxis />
      <Tooltip />
      <Bar dataKey="value">
        {prepareProjectsByStatusData().map((entry, index) => (
          <Cell 
            key={`cell-${index}`} 
            fill={
              entry.name === 'ACTIVE' ? '#10B981' :      // Green
              entry.name === 'COMPLETED' ? '#3B82F6' :   // Blue
              entry.name === 'ON_HOLD' ? '#F59E0B' :     // Yellow/Orange
              entry.name === 'CANCELLED' ? '#EF4444' :   // Red
              '#8884d8' // Default
            } 
          />
        ))}
      </Bar>
    </BarChart>
  </ResponsiveContainer>
</div>
          </div>

          {/* Time Tracking Trends */}
          <div className="bg-white rounded-lg shadow-md p-6 mb-8">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Time Tracking Trends</h3>
            <ResponsiveContainer width="100%" height={400}>
              <LineChart data={prepareTrendsData()}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="date" />
                <YAxis />
                <Tooltip />
                <Legend />
                <Line type="monotone" dataKey="hours" stroke="#3B82F6" strokeWidth={2} />
                <Line type="monotone" dataKey="entries" stroke="#10B981" strokeWidth={2} />
              </LineChart>
            </ResponsiveContainer>
          </div>

          {/* Billable vs Non-Billable */}
          {billableAnalytics && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-8">
              <div className="bg-white rounded-lg shadow-md p-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
                  <CurrencyDollarIcon className="h-5 w-5 text-green-500 mr-2" />
                  Billable Hours
                </h3>
                <div className="text-center">
                  <div className="text-4xl font-bold text-green-600 mb-2">
                    {billableAnalytics.billableHours}h
                  </div>
                  <div className="text-sm text-gray-600">
                    {billableAnalytics.billablePercentage.toFixed(1)}% of total hours
                  </div>
                </div>
              </div>

              <div className="bg-white rounded-lg shadow-md p-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">Billable vs Non-Billable</h3>
                <ResponsiveContainer width="100%" height={200}>
                  <PieChart>
                    <Pie
                      data={[
                        { name: 'Billable', value: billableAnalytics.billableHours },
                        { name: 'Non-Billable', value: billableAnalytics.nonBillableHours },
                      ]}
                      cx="50%"
                      cy="50%"
                      labelLine={false}
                      label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                      outerRadius={60}
                      fill="#8884d8"
                      dataKey="value"
                    >
                      <Cell fill="#10B981" />
                      <Cell fill="#F59E0B" />
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}

          {/* Project-Specific Analytics */}
          <div className="bg-white rounded-lg shadow-md p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Project Analytics</h3>
            <div className="mb-4">
              <select
                value={selectedProject}
                onChange={(e) => setSelectedProject(e.target.value)}
                className="form-select w-full md:w-64"
              >
                <option value="">Select a project</option>
                {projects.map((project) => (
                  <option key={project.id} value={project.id}>
                    {project.name}
                  </option>
                ))}
              </select>
            </div>

            {selectedProject && projectAnalytics[selectedProject] && (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                <div>
                  <h4 className="text-md font-semibold text-gray-900 mb-4">Project Progress</h4>
                  <ResponsiveContainer width="100%" height={300}>
                    <PieChart>
                      <Pie
                        data={prepareProjectProgressData()}
                        cx="50%"
                        cy="50%"
                        labelLine={false}
                        label={({ name, value }) => `${name}: ${value}`}
                        outerRadius={80}
                        fill="#8884d8"
                        dataKey="value"
                      >
                        {prepareProjectProgressData().map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip />
                    </PieChart>
                  </ResponsiveContainer>
                </div>

                <div>
                  <h4 className="text-md font-semibold text-gray-900 mb-4">Project Statistics</h4>
                  <div className="space-y-4">
                    <div className="flex justify-between items-center p-3 bg-gray-50 rounded-lg">
                      <span className="font-medium">Progress</span>
                      <span className="text-lg font-bold text-blue-600">
                        {projectAnalytics[selectedProject].progress}%
                      </span>
                    </div>
                    <div className="flex justify-between items-center p-3 bg-gray-50 rounded-lg">
                      <span className="font-medium">Total Hours</span>
                      <span className="text-lg font-bold text-green-600">
                        {projectAnalytics[selectedProject].totalHours}h
                      </span>
                    </div>
                    <div className="flex justify-between items-center p-3 bg-gray-50 rounded-lg">
                      <span className="font-medium">Estimated Hours</span>
                      <span className="text-lg font-bold text-purple-600">
                        {projectAnalytics[selectedProject].estimatedHours}h
                      </span>
                    </div>
                    <div className="flex justify-between items-center p-3 bg-gray-50 rounded-lg">
                      <span className="font-medium">Variance</span>
                      <span className={`text-lg font-bold ${
                        projectAnalytics[selectedProject].variance > 0 ? 'text-red-600' : 'text-green-600'
                      }`}>
                        {projectAnalytics[selectedProject].variance > 0 ? '+' : ''}
                        {projectAnalytics[selectedProject].variance}%
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
};

export default Analytics; 