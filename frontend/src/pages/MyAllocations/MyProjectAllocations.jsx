import React, { useState, useEffect } from 'react';
import { Calendar, Briefcase, Clock, AlertCircle, TrendingUp } from 'lucide-react';
import { resourceAllocationApi } from '@/utils/resourceAllocationApi';
import { useAuth } from '@/contexts/AuthContext';
import ErrorDisplay from '@/components/common/Loading/ErrorDisplay';

const MyProjectAllocations = () => {
  const { currentUser } = useAuth();
  const employeeId = currentUser?.employeeId;
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [allocationSummary, setAllocationSummary] = useState(null);

  useEffect(() => {
    if (!employeeId) {
      setError('User not authenticated');
      setLoading(false);
      return;
    }
    loadAllocations();
  }, [employeeId]);

  const loadAllocations = async () => {
    setLoading(true);
    setError(null);
    try {
      const summary = await resourceAllocationApi.getEmployeeAllocationSummary(employeeId);
      setAllocationSummary(summary);
    } catch (err) {
      setError(err.message || 'Failed to load your allocations');
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  };

  const getStatusBadge = (allocation) => {
    const today = new Date();
    const startDate = new Date(allocation.allocationStartDate);
    const endDate = new Date(allocation.allocationEndDate);

    if (endDate < today) {
      return <span className="px-2 py-1 bg-gray-100 text-gray-600 dark:bg-gray-700 dark:text-gray-300 rounded-full text-xs font-medium">Completed</span>;
    } else if (startDate > today) {
      return <span className="px-2 py-1 bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400 rounded-full text-xs font-medium">Upcoming</span>;
    } else {
      return <span className="px-2 py-1 bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400 rounded-full text-xs font-medium">Active</span>;
    }
  };

  const getUtilizationColor = (percentage) => {
    if (percentage === 0) return 'bg-gray-400';
    if (percentage < 50) return 'bg-yellow-400';
    if (percentage < 100) return 'bg-blue-400';
    return 'bg-green-500';
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-semibold text-gray-900 dark:text-white">My Project Allocations</h2>
            <div className="h-4 w-40 bg-gray-200 dark:bg-gray-700 rounded mt-1 animate-pulse" />
          </div>
        </div>
        {/* Utilization Skeleton */}
        <div className="bg-white dark:bg-gray-800 rounded-xl border dark:border-gray-700 p-6 animate-pulse">
          <div className="h-5 w-36 bg-gray-200 dark:bg-gray-700 rounded mb-4" />
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[...Array(3)].map((_, i) => (
              <div key={i} className="text-center p-4 bg-gray-50 dark:bg-gray-800 rounded-lg">
                <div className="h-8 w-16 bg-gray-200 dark:bg-gray-700 rounded mx-auto mb-2" />
                <div className="h-4 w-28 bg-gray-200 dark:bg-gray-700 rounded mx-auto" />
                <div className="h-2 w-full bg-gray-200 dark:bg-gray-700 rounded-full mt-3" />
              </div>
            ))}
          </div>
        </div>
        {/* Active Projects Skeleton */}
        <div className="bg-white dark:bg-gray-800 rounded-xl border dark:border-gray-700 p-6 animate-pulse">
          <div className="h-5 w-40 bg-gray-200 dark:bg-gray-700 rounded mb-4" />
          <div className="space-y-4">
            {[...Array(2)].map((_, i) => (
              <div key={i} className="border dark:border-gray-700 rounded-lg p-4">
                <div className="h-5 w-48 bg-gray-200 dark:bg-gray-700 rounded mb-2" />
                <div className="h-4 w-32 bg-gray-200 dark:bg-gray-700 rounded mb-2" />
                <div className="flex gap-4">
                  <div className="h-3 w-40 bg-gray-200 dark:bg-gray-700 rounded" />
                  <div className="h-3 w-24 bg-gray-200 dark:bg-gray-700 rounded" />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return <ErrorDisplay error={error} onRetry={loadAllocations} />;
  }

  if (!allocationSummary) {
    return <div className="text-center text-gray-500 dark:text-gray-400">No allocation data found</div>;
  }

  const {
    employee,
    currentAllocationPercentage,
    availableCapacity,
    isBench,
    isPartiallyAvailable,
    isFullyAllocated,
    currentAllocations,
    allActiveAllocations,
    benchStartDate,
    benchAgeDays,
  } = allocationSummary;

  const formatBenchAge = (days) => {
    if (days == null) return null;
    if (days === 0) return 'Today';
    if (days < 30) return `${days} day${days !== 1 ? 's' : ''}`;
    const months = Math.floor(days / 30);
    const remainingDays = days % 30;
    if (months < 12) {
      return remainingDays > 0 ? `${months} month${months !== 1 ? 's' : ''} ${remainingDays} day${remainingDays !== 1 ? 's' : ''}` : `${months} month${months !== 1 ? 's' : ''}`;
    }
    const years = Math.floor(months / 12);
    const remainingMonths = months % 12;
    return remainingMonths > 0 ? `${years} year${years !== 1 ? 's' : ''} ${remainingMonths} month${remainingMonths !== 1 ? 's' : ''}` : `${years} year${years !== 1 ? 's' : ''}`;
  };

  const getBenchAgeColor = (days) => {
    if (days <= 15) return { text: 'text-green-700 dark:text-green-300', bg: 'bg-green-100 dark:bg-green-900/30', border: 'border-green-200 dark:border-green-800', icon: 'text-green-600 dark:text-green-400' };
    if (days <= 30) return { text: 'text-yellow-700 dark:text-yellow-300', bg: 'bg-yellow-100 dark:bg-yellow-900/30', border: 'border-yellow-200 dark:border-yellow-800', icon: 'text-yellow-600 dark:text-yellow-400' };
    if (days <= 60) return { text: 'text-orange-700 dark:text-orange-300', bg: 'bg-orange-100 dark:bg-orange-900/30', border: 'border-orange-200 dark:border-orange-800', icon: 'text-orange-600 dark:text-orange-400' };
    return { text: 'text-red-700 dark:text-red-300', bg: 'bg-red-100 dark:bg-red-900/30', border: 'border-red-200 dark:border-red-800', icon: 'text-red-600 dark:text-red-400' };
  };

  return (
    <div className="space-y-6">
      {/* Header Section */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-semibold text-gray-900 dark:text-white">My Project Allocations</h2>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
            {employee.firstName} {employee.lastName} ({employee.employeeId})
          </p>
        </div>
      </div>

      {/* Current Status Card */}
      <div className="bg-white dark:bg-gray-800 rounded-xl border dark:border-gray-700 p-6">
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
          <TrendingUp className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
          Current Utilization
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Allocation Percentage */}
          <div className="text-center p-4 bg-gradient-to-br from-indigo-50 to-blue-50 dark:from-indigo-900/20 dark:to-blue-900/20 rounded-lg">
            <div className="text-3xl font-bold text-indigo-600 dark:text-indigo-400">{currentAllocationPercentage}%</div>
            <div className="text-sm text-gray-600 dark:text-gray-300 mt-1">Current Allocation</div>
            <div className="mt-3">
              <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
                <div
                  className={`h-2 rounded-full ${getUtilizationColor(currentAllocationPercentage)}`}
                  style={{ width: `${currentAllocationPercentage}%` }}
                />
              </div>
            </div>
          </div>

          {/* Available Capacity */}
          <div className="text-center p-4 bg-gradient-to-br from-green-50 to-emerald-50 dark:from-green-900/20 dark:to-emerald-900/20 rounded-lg">
            <div className="text-3xl font-bold text-green-600 dark:text-green-400">{availableCapacity}%</div>
            <div className="text-sm text-gray-600 dark:text-gray-300 mt-1">Available Capacity</div>
            <div className="mt-3 text-xs text-gray-500 dark:text-gray-400">
              {isBench && 'Fully available for new projects'}
              {isPartiallyAvailable && 'Partially available'}
              {isFullyAllocated && 'Fully allocated'}
            </div>
          </div>

          {/* Active Projects */}
          <div className="text-center p-4 bg-gradient-to-br from-purple-50 to-pink-50 dark:from-purple-900/20 dark:to-pink-900/20 rounded-lg">
            <div className="text-3xl font-bold text-purple-600 dark:text-purple-400">{currentAllocations.length}</div>
            <div className="text-sm text-gray-600 dark:text-gray-300 mt-1">Active Projects</div>
            <div className="mt-3 text-xs text-gray-500 dark:text-gray-400">
              {currentAllocations.length === 0 && 'No active projects'}
              {currentAllocations.length === 1 && '1 project assigned'}
              {currentAllocations.length > 1 && `${currentAllocations.length} projects assigned`}
            </div>
          </div>
        </div>

        {/* Bench Status Alert */}
        {isBench && (
          <div className="mt-4 p-4 bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-lg flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-yellow-600 dark:text-yellow-400 mt-0.5 flex-shrink-0" />
            <div className="flex-1">
              <div className="flex items-center justify-between">
                <div>
                  <div className="font-medium text-yellow-800 dark:text-yellow-300">You're currently on bench</div>
                  <div className="text-sm text-yellow-700 dark:text-yellow-400 mt-1">
                    You're not allocated to any projects at the moment.
                    {benchStartDate && (
                      <span> On bench since {new Date(benchStartDate).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' })}.</span>
                    )}
                    {' '}Your resource manager will assign you to a project soon.
                  </div>
                </div>
                {benchAgeDays != null && (() => {
                  const colors = getBenchAgeColor(benchAgeDays);
                  return (
                    <div className={`flex flex-col items-center gap-1 px-5 py-3 ${colors.bg} border ${colors.border} rounded-xl ml-4 flex-shrink-0`}>
                      <Clock className={`w-5 h-5 ${colors.icon}`} />
                      <span className={`text-lg font-bold ${colors.text} leading-tight`}>
                        {formatBenchAge(benchAgeDays)}
                      </span>
                      <span className={`text-[10px] font-medium uppercase tracking-wider ${colors.text} opacity-75`}>
                        Bench Age
                      </span>
                    </div>
                  );
                })()}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Current Active Allocations */}
      {currentAllocations.length > 0 && (
        <div className="bg-white dark:bg-gray-800 rounded-xl border dark:border-gray-700 p-6">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
            <Briefcase className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
            Current Active Projects
          </h3>

          <div className="space-y-4">
            {currentAllocations.map((allocation) => (
              <div key={allocation.id} className="border dark:border-gray-700 rounded-lg p-4 hover:shadow-md transition-shadow">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-2">
                      <h4 className="font-semibold text-gray-900 dark:text-white">{allocation.project.projectName}</h4>
                      {getStatusBadge(allocation)}
                    </div>

                    {allocation.role && (
                      <div className="text-sm text-gray-600 dark:text-gray-300 mb-1">
                        <span className="font-medium">Role:</span> {allocation.role}
                      </div>
                    )}

                    <div className="flex items-center gap-4 text-sm text-gray-500 dark:text-gray-400 mt-2">
                      <div className="flex items-center gap-1">
                        <Calendar className="w-4 h-4" />
                        <span>{formatDate(allocation.allocationStartDate)} - {formatDate(allocation.allocationEndDate)}</span>
                      </div>
                      <div className="flex items-center gap-1">
                        <Clock className="w-4 h-4" />
                        <span className="font-medium text-indigo-600 dark:text-indigo-400">{allocation.allocationPercentage}% allocated</span>
                      </div>
                    </div>

                    {allocation.responsibilities && (
                      <div className="mt-3 p-3 bg-gray-50 dark:bg-gray-700 rounded-lg">
                        <div className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase mb-1">Responsibilities</div>
                        <div className="text-sm text-gray-700 dark:text-gray-300 whitespace-pre-wrap">{allocation.responsibilities}</div>
                      </div>
                    )}

                    {allocation.remarks && (
                      <div className="mt-2 text-xs text-gray-500 dark:text-gray-400">
                        <span className="font-medium">Note:</span> {allocation.remarks}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* All Active Allocations (Future + Current) */}
      {allActiveAllocations.length > currentAllocations.length && (
        <div className="bg-white dark:bg-gray-800 rounded-xl border dark:border-gray-700 p-6">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
            <Calendar className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
            Upcoming Allocations
          </h3>

          <div className="space-y-4">
            {allActiveAllocations
              .filter(allocation => {
                const startDate = new Date(allocation.allocationStartDate);
                return startDate > new Date();
              })
              .map((allocation) => (
                <div key={allocation.id} className="border dark:border-gray-700 rounded-lg p-4 hover:shadow-md transition-shadow">
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-2">
                        <h4 className="font-semibold text-gray-900 dark:text-white">{allocation.project.projectName}</h4>
                        {getStatusBadge(allocation)}
                      </div>

                      {allocation.role && (
                        <div className="text-sm text-gray-600 dark:text-gray-300 mb-1">
                          <span className="font-medium">Role:</span> {allocation.role}
                        </div>
                      )}

                      <div className="flex items-center gap-4 text-sm text-gray-500 dark:text-gray-400 mt-2">
                        <div className="flex items-center gap-1">
                          <Calendar className="w-4 h-4" />
                          <span>{formatDate(allocation.allocationStartDate)} - {formatDate(allocation.allocationEndDate)}</span>
                        </div>
                        <div className="flex items-center gap-1">
                          <Clock className="w-4 h-4" />
                          <span className="font-medium text-blue-600 dark:text-blue-400">{allocation.allocationPercentage}% allocated</span>
                        </div>
                      </div>

                      {allocation.responsibilities && (
                        <div className="mt-3 p-3 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
                          <div className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase mb-1">Responsibilities</div>
                          <div className="text-sm text-gray-700 dark:text-gray-300 whitespace-pre-wrap">{allocation.responsibilities}</div>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              ))}
          </div>
        </div>
      )}

      {/* Empty State */}
      {allActiveAllocations.length === 0 && (
        <div className="bg-white dark:bg-gray-800 rounded-xl border dark:border-gray-700 p-12 text-center">
          <Briefcase className="w-12 h-12 text-gray-300 dark:text-gray-600 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">No Project Allocations</h3>
          <p className="text-gray-500 dark:text-gray-400">
            You don't have any project allocations yet. Your resource manager will assign you to a project soon.
          </p>
        </div>
      )}
    </div>
  );
};

export default MyProjectAllocations;
