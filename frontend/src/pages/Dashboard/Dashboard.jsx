import { useState, useEffect } from 'react';
import {
  PieChart, Pie, Cell, ResponsiveContainer, Tooltip, Legend,
  BarChart, Bar, XAxis, YAxis, CartesianGrid,
  AreaChart, Area,
} from 'recharts';
import { api } from '@/utils/api';
import { authFetch } from '@/utils/authFetch';
import { resourceAllocationApi } from '@/utils/resourceAllocationApi';
import {
  Users, Briefcase, UserCheck, TrendingUp, GitPullRequest,
  RefreshCw, AlertCircle, FolderKanban, Workflow, Activity,
  Gauge, ShieldCheck, DollarSign, AlertTriangle, Globe, Zap,
} from 'lucide-react';

// ─── Color constants ───────────────────────────────────────────────
const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899', '#14b8a6', '#f97316', '#06b6d4'];

const STATUS_COLORS = {
  'In-Progress': '#3b82f6',
  'Completed': '#10b981',
  'Yet-to-Start': '#f59e0b',
  'On-Hold': '#ef4444',
};

const WF_COMPLETION_COLORS = { Active: '#3b82f6', Completed: '#10b981', Rejected: '#ef4444' };

const ACTION_COLORS = { CREATE: '#10b981', UPDATE: '#3b82f6', DELETE: '#ef4444', LOGIN: '#8b5cf6', LOGOUT: '#6b7280' };

// ─── Helpers ───────────────────────────────────────────────────────
const formatTimeAgo = (timestamp) => {
  const now = new Date();
  const date = new Date(timestamp);
  const diffMs = now - date;
  const diffMins = Math.floor(diffMs / 60000);
  const diffHrs = Math.floor(diffMs / 3600000);
  const diffDays = Math.floor(diffMs / 86400000);

  if (diffMins < 1) return 'just now';
  if (diffMins < 60) return `${diffMins}m ago`;
  if (diffHrs < 24) return `${diffHrs}h ago`;
  if (diffDays < 7) return `${diffDays}d ago`;
  return date.toLocaleDateString();
};

const groupAndCount = (items, keyFn, fallback = 'Unknown') =>
  Object.entries(
    items.reduce((acc, item) => {
      const key = keyFn(item) || fallback;
      acc[key] = (acc[key] || 0) + 1;
      return acc;
    }, {})
  )
    .map(([name, value]) => ({ name, value }))
    .sort((a, b) => b.value - a.value);

// ─── Shared components ─────────────────────────────────────────────

const SectionHeader = ({ icon: Icon, title }) => (
  <div className="flex items-center gap-2 mb-4 mt-2">
    <Icon className="w-4 h-4 text-gray-400 dark:text-gray-500" />
    <h3 className="text-xs font-semibold text-gray-400 dark:text-gray-500 uppercase tracking-wider">{title}</h3>
    <div className="flex-1 border-t border-gray-200 dark:border-gray-700" />
  </div>
);

const KpiCard = ({ icon: Icon, label, value, subtitle, loading, iconColor }) => (
  <div className="bg-white dark:bg-gray-800 rounded-xl border dark:border-gray-700 p-4">
    <div className="flex items-start justify-between mb-2">
      <p className="text-xs font-medium text-gray-500 dark:text-gray-400">{label}</p>
      <div className={`p-1.5 rounded-lg ${iconColor}`}>
        <Icon className="w-3.5 h-3.5" />
      </div>
    </div>
    {loading ? (
      <div className="h-8 w-16 bg-gray-200 dark:bg-gray-700 rounded animate-pulse" />
    ) : (
      <p className="text-2xl font-bold text-gray-900 dark:text-white">{value}</p>
    )}
    {subtitle && (
      <p className="text-xs text-gray-400 dark:text-gray-500 mt-1">{subtitle}</p>
    )}
  </div>
);

const ChartCard = ({ title, actions, children }) => (
  <div className="bg-white dark:bg-gray-800 rounded-xl border dark:border-gray-700 p-4">
    <div className="flex items-center justify-between mb-2">
      <h3 className="text-sm font-medium text-gray-700 dark:text-gray-300">{title}</h3>
      {actions}
    </div>
    {children}
  </div>
);

const ActionBadge = ({ action }) => {
  const styles = {
    CREATE: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400',
    UPDATE: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400',
    DELETE: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400',
    LOGIN: 'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400',
    LOGOUT: 'bg-gray-100 text-gray-700 dark:bg-gray-700/50 dark:text-gray-400',
  };
  return (
    <span className={`px-2 py-0.5 rounded text-xs font-medium ${styles[action] || styles.UPDATE}`}>
      {action}
    </span>
  );
};

const CustomPieTooltip = ({ active, payload }) => {
  if (!active || !payload?.length) return null;
  const { name, value } = payload[0];
  return (
    <div className="bg-white dark:bg-gray-800 border dark:border-gray-700 rounded-lg shadow-lg px-3 py-2 text-sm">
      <p className="font-medium text-gray-900 dark:text-white">{name}</p>
      <p className="text-gray-500 dark:text-gray-400">{value}</p>
    </div>
  );
};

const CustomBarTooltip = ({ active, payload, label, suffix = '' }) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-white dark:bg-gray-800 border dark:border-gray-700 rounded-lg shadow-lg px-3 py-2 text-sm">
      <p className="font-medium text-gray-900 dark:text-white">{label}</p>
      <p className="text-gray-500 dark:text-gray-400">{payload[0].value}{suffix}</p>
    </div>
  );
};

const CustomAreaTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-white dark:bg-gray-800 border dark:border-gray-700 rounded-lg shadow-lg px-3 py-2 text-sm">
      <p className="font-medium text-gray-900 dark:text-white mb-1">{label}</p>
      {payload.map((entry, i) => (
        <div key={i} className="flex items-center gap-2">
          <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: entry.color }} />
          <span className="text-gray-500 dark:text-gray-400">{entry.name}: {entry.value}</span>
        </div>
      ))}
    </div>
  );
};

const ChartSkeleton = () => (
  <div className="flex items-center justify-center h-[250px]">
    <div className="w-[180px] h-[180px] rounded-full border-8 border-gray-200 dark:border-gray-700 animate-pulse" />
  </div>
);

const AreaChartSkeleton = () => (
  <div className="flex items-end justify-between h-[280px] px-4 pb-8 gap-1">
    {[40, 55, 45, 70, 60, 80, 65].map((h, i) => (
      <div
        key={i}
        className="flex-1 bg-gray-200 dark:bg-gray-700 rounded-t animate-pulse"
        style={{ height: `${h}%` }}
      />
    ))}
  </div>
);

const BarSkeleton = () => (
  <div className="space-y-3 py-4">
    {[1, 2, 3, 4].map((i) => (
      <div key={i} className="h-5 bg-gray-200 dark:bg-gray-700 rounded animate-pulse" style={{ width: `${90 - i * 15}%` }} />
    ))}
  </div>
);

const EmptyState = ({ message = 'No data available' }) => (
  <div className="flex items-center justify-center h-[250px] text-sm text-gray-400 dark:text-gray-500">{message}</div>
);

// ─── Executive Health Indicators ──────────────────────────────────

const getHealthLevel = (value, thresholds) => {
  // thresholds: { green: [min, max], amber: [min, max] } — anything else is red
  if (value >= thresholds.green[0] && value <= thresholds.green[1]) return 'green';
  if (value >= thresholds.amber[0] && value <= thresholds.amber[1]) return 'amber';
  return 'red';
};

const HEALTH_STYLES = {
  green: {
    label: 'Healthy',
    bar: 'bg-emerald-500',
    bg: 'bg-emerald-50 dark:bg-emerald-900/20',
    border: 'border-emerald-200 dark:border-emerald-800',
    dot: 'bg-emerald-500',
    text: 'text-emerald-700 dark:text-emerald-400',
  },
  amber: {
    label: 'Needs Attention',
    bar: 'bg-amber-500',
    bg: 'bg-amber-50 dark:bg-amber-900/20',
    border: 'border-amber-200 dark:border-amber-800',
    dot: 'bg-amber-500',
    text: 'text-amber-700 dark:text-amber-400',
  },
  red: {
    label: 'Critical',
    bar: 'bg-red-500',
    bg: 'bg-red-50 dark:bg-red-900/20',
    border: 'border-red-200 dark:border-red-800',
    dot: 'bg-red-500',
    text: 'text-red-700 dark:text-red-400',
  },
};

const HealthGauge = ({ icon: Icon, label, value, displayValue, unit = '', health, description, loading }) => {
  const style = HEALTH_STYLES[health] || HEALTH_STYLES.green;
  const barWidth = Math.min(100, Math.max(0, value));

  if (loading) {
    return (
      <div className="bg-white dark:bg-gray-800 rounded-xl border dark:border-gray-700 p-4">
        <div className="h-4 w-24 bg-gray-200 dark:bg-gray-700 rounded animate-pulse mb-3" />
        <div className="h-8 w-16 bg-gray-200 dark:bg-gray-700 rounded animate-pulse mb-2" />
        <div className="h-2 bg-gray-200 dark:bg-gray-700 rounded-full animate-pulse" />
      </div>
    );
  }

  return (
    <div className={`rounded-xl border p-4 ${style.bg} ${style.border}`}>
      <div className="flex items-center justify-between mb-1">
        <div className="flex items-center gap-2">
          <Icon className={`w-4 h-4 ${style.text}`} />
          <p className="text-xs font-medium text-gray-600 dark:text-gray-400">{label}</p>
        </div>
        <div className="flex items-center gap-1.5">
          <span className={`w-2 h-2 rounded-full ${style.dot}`} />
          <span className={`text-xs font-medium ${style.text}`}>{style.label}</span>
        </div>
      </div>
      <p className="text-2xl font-bold text-gray-900 dark:text-white mb-1">
        {displayValue ?? value}{unit}
      </p>
      <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-1.5 mb-2">
        <div
          className={`h-1.5 rounded-full transition-all duration-700 ${style.bar}`}
          style={{ width: `${barWidth}%` }}
        />
      </div>
      <p className="text-xs text-gray-500 dark:text-gray-400">{description}</p>
    </div>
  );
};

const ExecutiveMetric = ({ icon: Icon, label, value, description, loading, accent = 'blue' }) => {
  const accentStyles = {
    blue: 'border-l-blue-500',
    green: 'border-l-emerald-500',
    purple: 'border-l-purple-500',
    amber: 'border-l-amber-500',
  };

  if (loading) {
    return (
      <div className="bg-white dark:bg-gray-800 rounded-xl border dark:border-gray-700 p-4">
        <div className="h-4 w-24 bg-gray-200 dark:bg-gray-700 rounded animate-pulse mb-3" />
        <div className="h-8 w-20 bg-gray-200 dark:bg-gray-700 rounded animate-pulse" />
      </div>
    );
  }

  return (
    <div className={`bg-white dark:bg-gray-800 rounded-xl border dark:border-gray-700 border-l-4 ${accentStyles[accent]} p-4`}>
      <div className="flex items-center gap-2 mb-2">
        <Icon className="w-4 h-4 text-gray-400 dark:text-gray-500" />
        <p className="text-xs font-medium text-gray-500 dark:text-gray-400">{label}</p>
      </div>
      <p className="text-2xl font-bold text-gray-900 dark:text-white">{value}</p>
      {description && (
        <p className="text-xs text-gray-400 dark:text-gray-500 mt-1">{description}</p>
      )}
    </div>
  );
};

// ─── Reusable Chart Wrappers ───────────────────────────────────────

const DonutChartWidget = ({ title, data, loading, colorMap, height = 250 }) => (
  <ChartCard title={title}>
    {loading ? (
      <ChartSkeleton />
    ) : data.length > 0 ? (
      <ResponsiveContainer width="100%" height={height}>
        <PieChart>
          <Pie
            data={data}
            cx="50%"
            cy="50%"
            innerRadius={55}
            outerRadius={85}
            paddingAngle={2}
            dataKey="value"
          >
            {data.map((entry, i) => (
              <Cell key={i} fill={(colorMap && colorMap[entry.name]) || COLORS[i % COLORS.length]} />
            ))}
          </Pie>
          <Tooltip content={<CustomPieTooltip />} />
          <Legend
            formatter={(value) => (
              <span className="text-xs text-gray-600 dark:text-gray-400">{value}</span>
            )}
          />
        </PieChart>
      </ResponsiveContainer>
    ) : (
      <EmptyState />
    )}
  </ChartCard>
);

const HBarChartWidget = ({ title, data, loading, dataKey = 'value', fill = '#3b82f6', tooltipSuffix = '', height }) => {
  const chartHeight = height || Math.max(200, data.length * 40);
  return (
    <ChartCard title={title}>
      {loading ? (
        <BarSkeleton />
      ) : data.length > 0 ? (
        <ResponsiveContainer width="100%" height={chartHeight}>
          <BarChart data={data} layout="vertical" margin={{ left: 10, right: 20 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#374151" opacity={0.3} />
            <XAxis type="number" tick={{ fill: '#9ca3af', fontSize: 12 }} />
            <YAxis
              dataKey="name"
              type="category"
              width={100}
              tick={{ fill: '#9ca3af', fontSize: 12 }}
            />
            <Tooltip content={<CustomBarTooltip suffix={tooltipSuffix} />} />
            <Bar dataKey={dataKey} fill={fill} radius={[0, 4, 4, 0]} />
          </BarChart>
        </ResponsiveContainer>
      ) : (
        <EmptyState />
      )}
    </ChartCard>
  );
};

const StackedAreaChartWidget = ({ title, data, loading, actions, height = 280 }) => (
  <ChartCard title={title} actions={actions}>
    {loading ? (
      <AreaChartSkeleton />
    ) : data.length > 0 ? (
      <ResponsiveContainer width="100%" height={height}>
        <AreaChart data={data} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
          <defs>
            <linearGradient id="gradFully" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3} />
              <stop offset="95%" stopColor="#3b82f6" stopOpacity={0.05} />
            </linearGradient>
            <linearGradient id="gradPartial" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#f59e0b" stopOpacity={0.3} />
              <stop offset="95%" stopColor="#f59e0b" stopOpacity={0.05} />
            </linearGradient>
            <linearGradient id="gradBench" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#ef4444" stopOpacity={0.3} />
              <stop offset="95%" stopColor="#ef4444" stopOpacity={0.05} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="#374151" opacity={0.3} />
          <XAxis dataKey="monthLabel" tick={{ fill: '#9ca3af', fontSize: 12 }} axisLine={{ stroke: '#4b5563' }} />
          <YAxis tick={{ fill: '#9ca3af', fontSize: 12 }} axisLine={{ stroke: '#4b5563' }} />
          <Tooltip content={<CustomAreaTooltip />} />
          <Legend formatter={(value) => <span className="text-xs text-gray-600 dark:text-gray-400">{value}</span>} />
          <Area type="monotone" dataKey="fullyAllocated" name="Fully Allocated" stackId="1" stroke="#3b82f6" fill="url(#gradFully)" strokeWidth={2} />
          <Area type="monotone" dataKey="partiallyAllocated" name="Partially Allocated" stackId="1" stroke="#f59e0b" fill="url(#gradPartial)" strokeWidth={2} />
          <Area type="monotone" dataKey="bench" name="Bench" stroke="#ef4444" fill="url(#gradBench)" strokeWidth={2} />
        </AreaChart>
      </ResponsiveContainer>
    ) : (
      <EmptyState message="No trend data available" />
    )}
  </ChartCard>
);

// ─── Main Dashboard ────────────────────────────────────────────────

const TREND_PERIODS = [
  { key: '1M', label: '1M', months: 1 },
  { key: '3M', label: '3M', months: 3 },
  { key: '6M', label: '6M', months: 6 },
  { key: 'YTD', label: 'YTD', months: () => new Date().getMonth() || 1 },
  { key: '1Y', label: '1Y', months: 12 },
  { key: '2Y', label: '2Y', months: 24 },
];

const getMonthsForPeriod = (key) => {
  const period = TREND_PERIODS.find((p) => p.key === key);
  if (!period) return 6;
  return typeof period.months === 'function' ? period.months() : period.months;
};

const Dashboard = () => {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [employees, setEmployees] = useState([]);
  const [projects, setProjects] = useState([]);
  const [allocationStats, setAllocationStats] = useState(null);
  const [allocationTrend, setAllocationTrend] = useState([]);
  const [trendPeriod, setTrendPeriod] = useState('6M');
  const [trendLoading, setTrendLoading] = useState(false);
  const [workflowStats, setWorkflowStats] = useState(null);
  const [recentLogs, setRecentLogs] = useState([]);
  const [auditStats, setAuditStats] = useState(null);

  const fetchDashboardData = async () => {
    setLoading(true);
    setError(null);
    try {
      const [employeesRes, projectsRes, allocStats, allocTrendRes, wfStatsRes, auditRes, auditStatsRes] =
        await Promise.allSettled([
          authFetch('/api/employees').then((r) => r.ok ? r.json() : []),
          api.get('/projects'),
          resourceAllocationApi.getStatistics(),
          resourceAllocationApi.getStatisticsTrend(6),
          authFetch('/api/workflow/stats/summary').then((r) => r.ok ? r.json() : null),
          authFetch('/api/audit?limit=10').then((r) => r.ok ? r.json().then((res) => res.data || res) : []),
          authFetch('/api/audit/stats').then((r) => r.ok ? r.json() : null),
        ]);

      setEmployees(employeesRes.status === 'fulfilled' ? employeesRes.value : []);
      setProjects(projectsRes.status === 'fulfilled' ? projectsRes.value : []);
      setAllocationStats(allocStats.status === 'fulfilled' ? allocStats.value : null);
      setAllocationTrend(allocTrendRes.status === 'fulfilled' ? allocTrendRes.value : []);
      setWorkflowStats(wfStatsRes.status === 'fulfilled' ? wfStatsRes.value : null);
      setRecentLogs(auditRes.status === 'fulfilled' ? auditRes.value : []);
      setAuditStats(auditStatsRes.status === 'fulfilled' ? auditStatsRes.value : null);
    } catch (err) {
      setError('Failed to load dashboard data');
    } finally {
      setLoading(false);
    }
  };

  const fetchTrendData = async (periodKey) => {
    setTrendLoading(true);
    try {
      const months = getMonthsForPeriod(periodKey);
      const data = await resourceAllocationApi.getStatisticsTrend(months);
      setAllocationTrend(data);
    } catch {
      setAllocationTrend([]);
    } finally {
      setTrendLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, []);

  useEffect(() => {
    if (!loading) {
      fetchTrendData(trendPeriod);
    }
  }, [trendPeriod]);

  // ─── Derived data: People & Resources ────────────────────────────
  const activeEmployees = employees.filter((e) => e.isActive !== false);
  const activeProjects = projects.filter((p) => p.projectStatus === 'In-Progress');

  const departmentData = groupAndCount(activeEmployees, (e) => e.department, 'Unassigned');

  // ─── Derived data: Projects ──────────────────────────────────────
  const projectStatusData = groupAndCount(projects, (p) => p.projectStatus, 'Unknown');
  const projectCategoryData = groupAndCount(projects, (p) => p.projectCategory, 'Uncategorized');
  const projectRegionData = groupAndCount(projects, (p) => p.region, 'Unspecified');

  const budgetData = projects
    .filter((p) => p.budget && p.budget > 0)
    .sort((a, b) => b.budget - a.budget)
    .slice(0, 10)
    .map((p) => ({
      name: p.projectTitle?.length > 20 ? p.projectTitle.substring(0, 20) + '…' : (p.projectTitle || p.projectId),
      value: p.budget,
    }));

  // ─── Derived data: Workflows ─────────────────────────────────────
  const wfCompletionData = workflowStats
    ? [
        { name: 'Active', value: workflowStats.active },
        { name: 'Completed', value: workflowStats.completed },
        { name: 'Rejected', value: workflowStats.rejected },
      ].filter((d) => d.value > 0)
    : [];

  const wfStateData = workflowStats?.stateDistribution
    ? workflowStats.stateDistribution
        .map((s) => ({
          name: s.state.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()),
          value: Number(s.count),
        }))
        .sort((a, b) => b.value - a.value)
    : [];

  // ─── Derived data: Executive Indicators ──────────────────────────
  const utilizationRate = allocationStats ? Math.round(allocationStats.averageUtilization) : 0;
  const benchRate = allocationStats
    ? Math.round((allocationStats.fullBench / (allocationStats.totalEmployees || 1)) * 100)
    : 0;
  const completedProjects = projects.filter((p) => p.projectStatus === 'Completed').length;
  const deliveryRate = projects.length > 0 ? Math.round((completedProjects / projects.length) * 100) : 0;
  const atRiskProjects = projects.filter((p) => p.projectStatus === 'On-Hold').length;
  const totalPortfolioBudget = projects.reduce((sum, p) => sum + (p.budget || 0), 0);
  const offshoreCount = activeEmployees.filter((e) => e.isOffshore).length;
  const onshoreCount = activeEmployees.length - offshoreCount;
  const wfThroughput = workflowStats && workflowStats.total > 0
    ? Math.round((workflowStats.completed / workflowStats.total) * 100)
    : 0;

  const utilizationHealth = getHealthLevel(utilizationRate, { green: [75, 100], amber: [50, 74] });
  const benchHealth = getHealthLevel(100 - benchRate, { green: [80, 100], amber: [60, 79] }); // invert: low bench = healthy
  const deliveryHealth = getHealthLevel(deliveryRate, { green: [60, 100], amber: [30, 59] });
  const atRiskHealth = atRiskProjects === 0 ? 'green' : atRiskProjects <= 2 ? 'amber' : 'red';
  const wfThroughputHealth = getHealthLevel(wfThroughput, { green: [60, 100], amber: [30, 59] });

  // ─── Derived data: Audit ─────────────────────────────────────────
  const actionDistribution = auditStats?.actionStats
    ? auditStats.actionStats.map((s) => ({ name: s.action, value: Number(s.count) }))
    : [];

  return (
    <div>
      {/* Header */}
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">Dashboard</h1>
          <p className="text-sm text-gray-500 dark:text-gray-400">
            Overview of key metrics and activities
          </p>
        </div>
        <button
          onClick={fetchDashboardData}
          disabled={loading}
          className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-gray-600 dark:text-gray-400 bg-white dark:bg-gray-800 border dark:border-gray-700 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors disabled:opacity-50"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </button>
      </div>

      {/* Error banner */}
      {error && (
        <div className="mb-4 flex items-center gap-2 p-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg text-sm text-red-700 dark:text-red-400">
          <AlertCircle className="w-4 h-4 flex-shrink-0" />
          {error}
        </div>
      )}

      {/* ═══════════════════════════════════════════════════════════ */}
      {/* SECTION: Executive Summary                                 */}
      {/* ═══════════════════════════════════════════════════════════ */}
      <SectionHeader icon={Gauge} title="Executive Summary" />

      {/* Health Gauges — traffic-light indicators */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
        <HealthGauge
          icon={TrendingUp}
          label="Resource Utilization"
          value={utilizationRate}
          unit="%"
          health={utilizationHealth}
          description={`${allocationStats?.fullyAllocated ?? 0} fully allocated, ${allocationStats?.partiallyAllocated ?? 0} partial`}
          loading={loading}
        />
        <HealthGauge
          icon={UserCheck}
          label="Bench Rate"
          value={benchRate}
          unit="%"
          health={benchHealth}
          description={`${allocationStats?.fullBench ?? 0} of ${allocationStats?.totalEmployees ?? 0} employees on bench`}
          loading={loading}
        />
        <HealthGauge
          icon={ShieldCheck}
          label="Project Delivery"
          value={deliveryRate}
          unit="%"
          health={deliveryHealth}
          description={`${completedProjects} of ${projects.length} projects completed`}
          loading={loading}
        />
      </div>

      {/* Executive Metrics — key numbers at a glance */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        <ExecutiveMetric
          icon={DollarSign}
          label="Portfolio Value"
          value={totalPortfolioBudget > 0 ? `$${(totalPortfolioBudget / 1000).toFixed(0)}K` : '-'}
          description={`Across ${projects.filter((p) => p.budget > 0).length} projects`}
          loading={loading}
          accent="green"
        />
        <ExecutiveMetric
          icon={AlertTriangle}
          label="At-Risk Projects"
          value={atRiskProjects}
          description={atRiskProjects === 0 ? 'No projects on hold' : `${atRiskProjects} project${atRiskProjects > 1 ? 's' : ''} on hold`}
          loading={loading}
          accent={atRiskHealth === 'green' ? 'green' : atRiskHealth === 'amber' ? 'amber' : 'blue'}
        />
        <ExecutiveMetric
          icon={Globe}
          label="Offshore / Onshore"
          value={`${offshoreCount} / ${onshoreCount}`}
          description={activeEmployees.length > 0 ? `${Math.round((offshoreCount / activeEmployees.length) * 100)}% offshore ratio` : ''}
          loading={loading}
          accent="purple"
        />
        <ExecutiveMetric
          icon={Zap}
          label="Workflow Throughput"
          value={`${wfThroughput}%`}
          description={`${workflowStats?.completed ?? 0} completed of ${workflowStats?.total ?? 0} total`}
          loading={loading}
          accent={wfThroughputHealth === 'green' ? 'green' : wfThroughputHealth === 'amber' ? 'amber' : 'blue'}
        />
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-6">
        <KpiCard
          icon={Users}
          label="Total Employees"
          value={activeEmployees.length}
          subtitle={`${employees.length} total`}
          loading={loading}
          iconColor="bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400"
        />
        <KpiCard
          icon={Briefcase}
          label="Active Projects"
          value={activeProjects.length}
          subtitle={`${projects.length} total`}
          loading={loading}
          iconColor="bg-green-100 dark:bg-green-900/30 text-green-600 dark:text-green-400"
        />
        <KpiCard
          icon={UserCheck}
          label="Bench Resources"
          value={allocationStats?.fullBench ?? '-'}
          subtitle={allocationStats ? `${Math.round((allocationStats.fullBench / (allocationStats.totalEmployees || 1)) * 100)}% of workforce` : ''}
          loading={loading}
          iconColor="bg-amber-100 dark:bg-amber-900/30 text-amber-600 dark:text-amber-400"
        />
        <KpiCard
          icon={TrendingUp}
          label="Avg Utilization"
          value={allocationStats ? `${Math.round(allocationStats.averageUtilization)}%` : '-'}
          subtitle={allocationStats ? `${allocationStats.fullyAllocated} fully allocated` : ''}
          loading={loading}
          iconColor="bg-purple-100 dark:bg-purple-900/30 text-purple-600 dark:text-purple-400"
        />
        <KpiCard
          icon={GitPullRequest}
          label="Active Workflows"
          value={workflowStats?.active ?? '-'}
          subtitle={workflowStats ? `${workflowStats.total} total` : ''}
          loading={loading}
          iconColor="bg-rose-100 dark:bg-rose-900/30 text-rose-600 dark:text-rose-400"
        />
      </div>

      {/* ═══════════════════════════════════════════════════════════ */}
      {/* SECTION: People & Resources                                */}
      {/* ═══════════════════════════════════════════════════════════ */}
      <SectionHeader icon={Users} title="People & Resources" />
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
        <StackedAreaChartWidget
          title="Resource Utilization Trend"
          data={allocationTrend}
          loading={loading || trendLoading}
          actions={
            <div className="flex items-center gap-0.5 bg-gray-100 dark:bg-gray-700 rounded-lg p-0.5">
              {TREND_PERIODS.map((p) => (
                <button
                  key={p.key}
                  onClick={() => setTrendPeriod(p.key)}
                  disabled={trendLoading}
                  className={`px-2 py-0.5 rounded-md text-xs font-medium transition-colors ${
                    trendPeriod === p.key
                      ? 'bg-white dark:bg-gray-600 text-indigo-600 dark:text-indigo-400 shadow-sm'
                      : 'text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300'
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>
          }
        />
        <DonutChartWidget
          title="Employees by Department"
          data={departmentData}
          loading={loading}
        />
      </div>

      {/* ═══════════════════════════════════════════════════════════ */}
      {/* SECTION: Projects                                          */}
      {/* ═══════════════════════════════════════════════════════════ */}
      <SectionHeader icon={FolderKanban} title="Projects" />
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
        <DonutChartWidget
          title="Projects by Status"
          data={projectStatusData}
          loading={loading}
          colorMap={STATUS_COLORS}
        />
        <DonutChartWidget
          title="Projects by Category"
          data={projectCategoryData}
          loading={loading}
        />
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
        <HBarChartWidget
          title="Projects by Region"
          data={projectRegionData}
          loading={loading}
          fill="#8b5cf6"
          tooltipSuffix=" projects"
        />
        <HBarChartWidget
          title="Budget by Project (Top 10)"
          data={budgetData}
          loading={loading}
          fill="#10b981"
          tooltipSuffix=""
        />
      </div>

      {/* ═══════════════════════════════════════════════════════════ */}
      {/* SECTION: Workflows                                         */}
      {/* ═══════════════════════════════════════════════════════════ */}

      {/* ═══════════════════════════════════════════════════════════ */}
      {/* SECTION: Activity & Audit                                  */}
      {/* ═══════════════════════════════════════════════════════════ */}
      <SectionHeader icon={Activity} title="Activity & Audit" />
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-2">
        {/* Recent Activity Table — spans 2 columns */}
        <div className="md:col-span-2 bg-white dark:bg-gray-800 rounded-xl border dark:border-gray-700 p-4">
          <h3 className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-4">Recent Activity</h3>
          {loading ? (
            <div className="space-y-3">
              {[1, 2, 3, 4, 5].map((i) => (
                <div key={i} className="h-8 bg-gray-200 dark:bg-gray-700 rounded animate-pulse" />
              ))}
            </div>
          ) : recentLogs.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-gray-500 dark:text-gray-400 border-b dark:border-gray-700">
                    <th className="pb-2 font-medium">Action</th>
                    <th className="pb-2 font-medium">Entity</th>
                    <th className="pb-2 font-medium">Identifier</th>
                    <th className="pb-2 font-medium">User</th>
                    <th className="pb-2 font-medium text-right">Time</th>
                  </tr>
                </thead>
                <tbody className="text-gray-700 dark:text-gray-300">
                  {recentLogs.map((log) => (
                    <tr key={log.id} className="border-b dark:border-gray-700/50 hover:bg-gray-50 dark:hover:bg-gray-700/30">
                      <td className="py-2.5">
                        <ActionBadge action={log.action} />
                      </td>
                      <td className="py-2.5">{log.entityType}</td>
                      <td className="py-2.5 text-gray-500 dark:text-gray-400 font-mono text-xs">
                        {log.entityIdentifier || '-'}
                      </td>
                      <td className="py-2.5">{log.userName || '-'}</td>
                      <td className="py-2.5 text-right text-gray-400 dark:text-gray-500 text-xs">
                        {formatTimeAgo(log.timestamp)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="text-center py-8 text-sm text-gray-400">No recent activity</div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
