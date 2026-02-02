import React, { useState, useEffect } from 'react';
import { Users, CheckCircle, Search, X } from 'lucide-react';
import { authFetch } from '@/utils/authFetch';

const InternalAllocation = ({
  requiredSkills = [],
  requiredCount = 1,
  role = null,
  startDate = null,
  endDate = null,
  allocationPercentage = 100,
  primaryTechnology = null,
  onSelect,
  onCancel
}) => {
  const [employees, setEmployees] = useState([]);
  const [filteredEmployees, setFilteredEmployees] = useState([]);
  const [selectedEmployees, setSelectedEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    fetchBenchEmployees();
  }, []);

  useEffect(() => {
    filterEmployees();
  }, [employees, searchTerm, requiredSkills]);

  const fetchBenchEmployees = async () => {
    setLoading(true);
    try {
      let url = '/api/resource-allocations/bench?_t=' + Date.now();
      let data = [];

      // Use advanced search if date range is provided
      if (startDate && endDate) {
        const params = new URLSearchParams();
        if (role) params.append('role', role);
        if (requiredSkills.length > 0) params.append('skills', requiredSkills.join(','));
        if (startDate) params.append('startDate', startDate);
        if (endDate) params.append('endDate', endDate);
        if (allocationPercentage) params.append('allocationPercentage', allocationPercentage);
        if (primaryTechnology) params.append('primaryTechnology', primaryTechnology);

        url = `/api/resource-allocations/bench/search?${params.toString()}&_t=${Date.now()}`;

        const response = await authFetch(url);
        if (response.ok) {
          const benchResources = await response.json();
          // Extract employee data from bench resources
          data = benchResources.map(br => br.employee);
        }
      } else {
        // Simple bench query - get all bench employees
        const response = await authFetch(url);
        if (response.ok) {
          data = await response.json();
        }
      }

      // Transform employee data to match UI expectations
      const transformedData = data.map(emp => ({
        id: emp.id,
        name: `${emp.firstName} ${emp.lastName}`,
        email: emp.companyEmail || emp.personalEmail,
        designation: emp.designation || emp.role,
        skills: emp.coreSkills ? emp.coreSkills.split(',').map(s => s.trim()) : [],
        employeeId: emp.employeeId,
        department: emp.department,
        experienceYears: emp.experienceYears,
        primaryTechnology: emp.primaryTechnology,
      }));

      setEmployees(transformedData);
    } catch (error) {
      console.error('Error fetching bench employees:', error);
    } finally {
      setLoading(false);
    }
  };

  const filterEmployees = () => {
    let filtered = [...employees];

    // Always calculate skill match percentage for all employees
    if (requiredSkills && requiredSkills.length > 0) {
      filtered = filtered.map(emp => {
        const empSkills = (emp.skills || []).map(s => s.toLowerCase());
        const reqSkills = requiredSkills.map(s => s.toLowerCase());
        const matchedSkills = reqSkills.filter(rs => empSkills.includes(rs));
        const matchPercentage = (matchedSkills.length / reqSkills.length) * 100;

        return {
          ...emp,
          matchPercentage,
          matchedSkills: matchedSkills.length,
        };
      });

      // Sort by match percentage (highest first)
      filtered.sort((a, b) => b.matchPercentage - a.matchPercentage);
    }

    // Filter by search term (after calculating match percentages)
    if (searchTerm) {
      filtered = filtered.filter(emp =>
        emp.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        emp.email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        emp.skills?.some(skill => skill.toLowerCase().includes(searchTerm.toLowerCase()))
      );
    }

    setFilteredEmployees(filtered);
  };

  const toggleEmployeeSelection = (employee) => {
    const isSelected = selectedEmployees.some(e => e.id === employee.id);

    if (isSelected) {
      setSelectedEmployees(selectedEmployees.filter(e => e.id !== employee.id));
    } else {
      if (selectedEmployees.length < requiredCount) {
        setSelectedEmployees([...selectedEmployees, employee]);
      } else {
        alert(`You can only select ${requiredCount} employee(s)`);
      }
    }
  };

  const handleConfirm = () => {
    if (selectedEmployees.length === 0) {
      alert('Please select at least one employee');
      return;
    }

    // Check if any selected employee has low match percentage
    const lowMatchEmployees = selectedEmployees.filter(emp =>
      emp.matchPercentage !== undefined && emp.matchPercentage < 50
    );

    if (lowMatchEmployees.length > 0) {
      const employeeNames = lowMatchEmployees.map(e => e.name).join(', ');
      const confirmed = window.confirm(
        `⚠️ Warning: The following employee(s) have less than 50% skill match:\n\n${employeeNames}\n\nAre you sure you want to proceed with this allocation?`
      );
      if (!confirmed) {
        return;
      }
    }

    onSelect(selectedEmployees);
  };

  const getMatchBadgeColor = (percentage) => {
    if (percentage >= 80) return 'bg-green-100 text-green-700';
    if (percentage >= 50) return 'bg-yellow-100 text-yellow-700';
    return 'bg-red-100 text-red-700';
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-8">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
        <span className="ml-2 text-gray-600">Loading available employees...</span>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h5 className="text-sm font-semibold text-gray-900 flex items-center gap-2">
            <Users className="w-4 h-4" />
            Select Employees for Internal Allocation
          </h5>
          <p className="text-xs text-gray-500 mt-1">
            {selectedEmployees.length} of {requiredCount} selected
          </p>
        </div>
        <button
          onClick={onCancel}
          className="text-gray-500 hover:text-gray-700"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Search */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
        <input
          type="text"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          placeholder="Search by name, email, or skills..."
          className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-sm"
        />
      </div>

      {/* Bench Status Summary */}
      {employees.length > 0 && !searchTerm && (
        <div className="bg-gray-50 border border-gray-200 rounded-lg p-3">
          <div className="flex items-center justify-between text-xs">
            <span className="text-gray-700">
              <strong>{employees.length}</strong> resource{employees.length !== 1 ? 's' : ''} available on bench
            </span>
            {requiredSkills && requiredSkills.length > 0 && filteredEmployees.length > 0 && (
              <div className="flex items-center gap-2">
                {filteredEmployees.filter(e => e.matchPercentage >= 80).length > 0 && (
                  <span className="text-green-700">
                    {filteredEmployees.filter(e => e.matchPercentage >= 80).length} high match
                  </span>
                )}
                {filteredEmployees.filter(e => e.matchPercentage >= 50 && e.matchPercentage < 80).length > 0 && (
                  <span className="text-yellow-700">
                    {filteredEmployees.filter(e => e.matchPercentage >= 50 && e.matchPercentage < 80).length} medium match
                  </span>
                )}
                {filteredEmployees.filter(e => e.matchPercentage < 50).length > 0 && (
                  <span className="text-red-700">
                    {filteredEmployees.filter(e => e.matchPercentage < 50).length} low match
                  </span>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Required Skills Info */}
      {requiredSkills && requiredSkills.length > 0 && (
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
          <p className="text-xs font-medium text-blue-900 mb-1">Required Skills:</p>
          <div className="flex flex-wrap gap-1 mb-2">
            {requiredSkills.map((skill, idx) => (
              <span
                key={idx}
                className="px-2 py-0.5 bg-blue-100 text-blue-700 text-xs rounded-full"
              >
                {skill}
              </span>
            ))}
          </div>
          <p className="text-xs text-blue-700">
            💡 All bench resources are shown with match scores. You can select any resource based on your discretion.
          </p>
        </div>
      )}

      {/* Employee List */}
      <div className="max-h-96 overflow-y-auto space-y-2">
        {filteredEmployees.length === 0 ? (
          <div className="text-center py-8">
            <Users className="w-12 h-12 text-gray-300 mx-auto mb-3" />
            <p className="text-sm font-medium text-gray-700 mb-1">
              {searchTerm ? 'No matching employees found' : 'No employees available on bench'}
            </p>
            <p className="text-xs text-gray-500">
              {searchTerm
                ? 'Try adjusting your search terms or clear the search to see all bench resources.'
                : 'All resources are currently allocated. You may need to proceed with external hiring.'}
            </p>
          </div>
        ) : (
          filteredEmployees.map((employee) => {
            const isSelected = selectedEmployees.some(e => e.id === employee.id);

            return (
              <div
                key={employee.id}
                onClick={() => toggleEmployeeSelection(employee)}
                className={`p-3 border rounded-lg cursor-pointer transition-all ${
                  isSelected
                    ? 'border-blue-500 bg-blue-50'
                    : 'border-gray-200 hover:border-gray-300 hover:bg-gray-50'
                }`}
              >
                <div className="flex items-center justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <h6 className="text-sm font-semibold text-gray-900">
                        {employee.name || 'Unknown'}
                      </h6>
                      {isSelected && (
                        <CheckCircle className="w-4 h-4 text-blue-600" />
                      )}
                      {employee.matchPercentage !== undefined && (
                        <span
                          className={`px-2 py-0.5 text-xs font-medium rounded-full ${getMatchBadgeColor(employee.matchPercentage)}`}
                        >
                          {Math.round(employee.matchPercentage)}% Match
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-gray-600 mt-0.5">
                      {employee.email || 'No email'}
                    </p>
                    {employee.designation && (
                      <p className="text-xs text-gray-500 mt-0.5">
                        {employee.designation}
                      </p>
                    )}
                    {employee.skills && employee.skills.length > 0 && (
                      <div className="flex flex-wrap gap-1 mt-2">
                        {employee.skills.slice(0, 5).map((skill, idx) => (
                          <span
                            key={idx}
                            className={`px-2 py-0.5 text-xs rounded-full ${
                              requiredSkills.some(rs => rs.toLowerCase() === skill.toLowerCase())
                                ? 'bg-green-100 text-green-700 font-medium'
                                : 'bg-gray-100 text-gray-600'
                            }`}
                          >
                            {skill}
                          </span>
                        ))}
                        {employee.skills.length > 5 && (
                          <span className="text-xs text-gray-500">
                            +{employee.skills.length - 5} more
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Actions */}
      <div className="flex justify-end gap-3 pt-4 border-t border-gray-200">
        <button
          onClick={onCancel}
          className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg text-sm font-medium hover:bg-gray-50 transition-colors"
        >
          Cancel
        </button>
        <button
          onClick={handleConfirm}
          disabled={selectedEmployees.length === 0}
          className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
        >
          Confirm Allocation ({selectedEmployees.length})
        </button>
      </div>
    </div>
  );
};

export default InternalAllocation;
