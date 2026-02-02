import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Save, Edit, Trash2, GitBranch } from 'lucide-react';
import { projectsApi } from '@/utils/projectsApi';
import LoadingSpinner from '@/components/common/Loading/LoadingSpinner';
import ErrorDisplay from '@/components/common/Loading/ErrorDisplay';
import SearchableMultiSelect from '@/components/common/Input/SearchableMultiSelect';
import EntityAuditTrail from '@/components/EntityAuditTrail';

const ProjectDetails = () => {
  const navigate = useNavigate();
  const { id, mode } = useParams();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const isEditMode = mode === 'edit';
  const [technologies, setTechnologies] = useState([]);
  const [categories, setCategories] = useState([]);
  const [regions, setRegions] = useState([]);

  const [formData, setFormData] = useState({
    projectId: '',
    projectTitle: '',
    projectDescription: '',
    technologies: [],
    appUrl: '',
    clientName: '',
    clientManager: '',
    projectCategory: '',
    projectStatus: 'Yet-to-Start',
    projectStartDate: '',
    projectEndDate: '',
    region: '',
    jiraUrl: '',
  });

  const [errors, setErrors] = useState({});

  useEffect(() => {
    loadData();
  }, [id]);

  const loadData = async () => {
    try {
      setLoading(true);
      setError(null);

      const [projectData, techData, catData, regData] = await Promise.all([
        projectsApi.getById(id),
        projectsApi.getTechnologies().catch(() => []),
        projectsApi.getCategories().catch(() => []),
        projectsApi.getRegions().catch(() => []),
      ]);

      // Parse technologies if they are JSON strings
      if (projectData.technologies && typeof projectData.technologies === 'string') {
        try {
          projectData.technologies = JSON.parse(projectData.technologies);
        } catch (e) {
          projectData.technologies = [];
        }
      }

      // Ensure arrays are initialized
      projectData.technologies = projectData.technologies || [];

      // Normalize null values to empty strings to avoid React warning:
      // "value prop on input should not be null"
      const defaults = {
        projectId: '',
        projectTitle: '',
        projectDescription: '',
        technologies: [],
        appUrl: '',
        clientName: '',
        clientManager: '',
        projectCategory: '',
        projectStatus: 'Yet-to-Start',
        projectStartDate: '',
        projectEndDate: '',
        region: '',
        jiraUrl: '',
      };
      setFormData({ ...defaults, ...Object.fromEntries(
        Object.entries(projectData).map(([k, v]) => [k, v === null ? (defaults[k] ?? '') : v])
      ) });
      setTechnologies(techData);
      setCategories(catData);
      setRegions(regData);
    } catch (err) {
      setError('Failed to load project details. Please try again.');
      console.error('Error loading project:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors(prev => ({ ...prev, [field]: null }));
    }
  };

  const validateForm = () => {
    const newErrors = {};

    // Required field validations
    if (!formData.projectId.trim()) {
      newErrors.projectId = 'Project ID is required';
    }

    if (!formData.projectTitle.trim()) {
      newErrors.projectTitle = 'Project Title is required';
    } else if (formData.projectTitle.trim().length < 3) {
      newErrors.projectTitle = 'Project Title must be at least 3 characters';
    }

    if (!formData.projectDescription.trim()) {
      newErrors.projectDescription = 'Project Description is required';
    } else if (formData.projectDescription.trim().length < 10) {
      newErrors.projectDescription = 'Project Description must be at least 10 characters';
    }

    if (formData.technologies.length === 0) {
      newErrors.technologies = 'At least one technology is required';
    }

    if (!formData.clientName.trim()) {
      newErrors.clientName = 'Client Name is required';
    }

    if (!formData.projectCategory) {
      newErrors.projectCategory = 'Project Category is required';
    }

    if (!formData.projectStartDate) {
      newErrors.projectStartDate = 'Project Start Date is required';
    }

    if (!formData.region) {
      newErrors.region = 'Region is required';
    }

    // URL validations (optional fields, but must be valid if provided)
    const urlPattern = /^(https?:\/\/)?([\da-z.-]+)\.([a-z.]{2,6})([/\w .-]*)*\/?$/i;

    if (formData.appUrl && formData.appUrl.trim() && !urlPattern.test(formData.appUrl)) {
      newErrors.appUrl = 'Please enter a valid URL';
    }

    if (formData.jiraUrl && formData.jiraUrl.trim() && !urlPattern.test(formData.jiraUrl)) {
      newErrors.jiraUrl = 'Please enter a valid URL';
    }

    // Date validations
    if (formData.projectStartDate && formData.projectEndDate) {
      const startDate = new Date(formData.projectStartDate);
      const endDate = new Date(formData.projectEndDate);

      if (endDate < startDate) {
        newErrors.projectEndDate = 'End date must be after start date';
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!validateForm()) {
      alert('Please fill in all required fields');
      return;
    }

    try {
      setSaving(true);

      // Convert arrays to JSON strings for backend storage
      const dataToSave = {
        ...formData,
        technologies: JSON.stringify(formData.technologies),
      };

      await projectsApi.update(id, dataToSave);
      navigate(`/projects/${id}/view`);
    } catch (err) {
      alert('Failed to update project. Please try again.');
      console.error('Error updating project:', err);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!confirm('Are you sure you want to delete this project?')) return;

    try {
      await projectsApi.delete(id);
      navigate('/projects');
    } catch (err) {
      alert('Failed to delete project. Please try again.');
      console.error('Error deleting project:', err);
    }
  };

  if (loading) {
    return (
      <div className="p-6">
        <div className="mb-6">
          <button
            onClick={() => navigate('/projects')}
            className="flex items-center gap-2 text-gray-600 hover:text-gray-900 mb-4"
          >
            <ArrowLeft size={20} />
            <span className="text-sm font-medium">Back to Projects</span>
          </button>
          <div className="flex items-center justify-between">
            <div>
              <div className="h-7 w-48 bg-gray-200 dark:bg-gray-700 rounded animate-pulse" />
              <div className="h-4 w-36 bg-gray-200 dark:bg-gray-700 rounded mt-2 animate-pulse" />
            </div>
            <div className="flex items-center gap-3 animate-pulse">
              <div className="h-9 w-36 bg-gray-200 dark:bg-gray-700 rounded-lg" />
              <div className="h-9 w-20 bg-gray-200 dark:bg-gray-700 rounded-lg" />
              <div className="h-9 w-24 bg-gray-200 dark:bg-gray-700 rounded-lg" />
            </div>
          </div>
        </div>
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 animate-pulse">
          <div className="grid grid-cols-2 gap-6">
            {[...Array(12)].map((_, i) => (
              <div key={i} className={i === 2 || i === 11 ? 'col-span-2' : ''}>
                <div className="h-4 w-28 bg-gray-200 dark:bg-gray-700 rounded mb-2" />
                <div className={`h-9 ${i === 2 || i === 11 ? 'w-full' : 'w-full'} bg-gray-200 dark:bg-gray-700 rounded-lg`} />
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-6">
        <ErrorDisplay message={error} onRetry={loadData} />
      </div>
    );
  }

  return (
    <div className="p-6">
      {/* Header */}
      <div className="mb-6">
        <button
          onClick={() => navigate('/projects')}
          className="flex items-center gap-2 text-gray-600 hover:text-gray-900 mb-4"
        >
          <ArrowLeft size={20} />
          <span className="text-sm font-medium">Back to Projects</span>
        </button>
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">
              {isEditMode ? 'Edit Project' : 'Project Details'}
            </h1>
            <p className="text-sm text-gray-500 mt-1">
              {isEditMode ? 'Update project information' : 'View project information'}
            </p>
          </div>
          {!isEditMode && (
            <div className="flex items-center gap-3">
              <button
                onClick={() => navigate(`/projects/${id}/workflow`)}
                className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
              >
                <GitBranch size={18} />
                Manage Workflow
              </button>
              <button
                onClick={() => navigate(`/projects/${id}/edit`)}
                className="flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors"
              >
                <Edit size={18} />
                Edit
              </button>
              <button
                onClick={handleDelete}
                className="flex items-center gap-2 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors"
              >
                <Trash2 size={18} />
                Delete
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Form */}
      <form onSubmit={handleSubmit} className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
        <div className="grid grid-cols-2 gap-6">
          {/* Project ID */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Project Id <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              placeholder="Enter Project Id"
              value={formData.projectId}
              onChange={(e) => handleChange('projectId', e.target.value)}
              disabled={!isEditMode}
              className={`w-full px-3 py-2 border ${errors.projectId ? 'border-red-500' : 'border-gray-300'} rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none ${!isEditMode ? 'bg-gray-50 text-gray-600' : ''}`}
            />
            {errors.projectId && <p className="text-xs text-red-500 mt-1">{errors.projectId}</p>}
          </div>

          {/* Project Title */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Project Title <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              placeholder="Enter project Title"
              value={formData.projectTitle}
              onChange={(e) => handleChange('projectTitle', e.target.value)}
              disabled={!isEditMode}
              className={`w-full px-3 py-2 border ${errors.projectTitle ? 'border-red-500' : 'border-gray-300'} rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none ${!isEditMode ? 'bg-gray-50 text-gray-600' : ''}`}
            />
            {errors.projectTitle && <p className="text-xs text-red-500 mt-1">{errors.projectTitle}</p>}
          </div>

          {/* Project Description */}
          <div className="col-span-2">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Project Description <span className="text-red-500">*</span>
            </label>
            <textarea
              placeholder="Enter Project Desc"
              value={formData.projectDescription}
              onChange={(e) => handleChange('projectDescription', e.target.value)}
              disabled={!isEditMode}
              rows={3}
              className={`w-full px-3 py-2 border ${errors.projectDescription ? 'border-red-500' : 'border-gray-300'} rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none ${!isEditMode ? 'bg-gray-50 text-gray-600' : ''}`}
            />
            {errors.projectDescription && <p className="text-xs text-red-500 mt-1">{errors.projectDescription}</p>}
          </div>

          {/* Technologies */}
          <div>
            <SearchableMultiSelect
              label="Technologies"
              options={technologies}
              selectedValues={formData.technologies}
              onChange={(values) => handleChange('technologies', values)}
              placeholder="Search and select technologies..."
              disabled={!isEditMode}
              error={errors.technologies}
              required={true}
            />
          </div>

          {/* Client Name */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Client Name <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              placeholder="Enter Vendor Name"
              value={formData.clientName}
              onChange={(e) => handleChange('clientName', e.target.value)}
              disabled={!isEditMode}
              className={`w-full px-3 py-2 border ${errors.clientName ? 'border-red-500' : 'border-gray-300'} rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none ${!isEditMode ? 'bg-gray-50 text-gray-600' : ''}`}
            />
            {errors.clientName && <p className="text-xs text-red-500 mt-1">{errors.clientName}</p>}
          </div>

          {/* App URL */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">App URL</label>
            <input
              type="url"
              placeholder="Enter App Url"
              value={formData.appUrl}
              onChange={(e) => handleChange('appUrl', e.target.value)}
              disabled={!isEditMode}
              className={`w-full px-3 py-2 border ${errors.appUrl ? 'border-red-500' : 'border-gray-300'} rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none ${!isEditMode ? 'bg-gray-50 text-gray-600' : ''}`}
            />
            {errors.appUrl && <p className="text-xs text-red-500 mt-1">{errors.appUrl}</p>}
          </div>

          {/* Client Manager */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Client Manager</label>
            <input
              type="text"
              placeholder="Enter Client Manager"
              value={formData.clientManager}
              onChange={(e) => handleChange('clientManager', e.target.value)}
              disabled={!isEditMode}
              className={`w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none ${!isEditMode ? 'bg-gray-50 text-gray-600' : ''}`}
            />
          </div>

          {/* Project Category */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Project Category <span className="text-red-500">*</span>
            </label>
            <select
              value={formData.projectCategory}
              onChange={(e) => handleChange('projectCategory', e.target.value)}
              disabled={!isEditMode}
              className={`w-full px-3 py-2 border ${errors.projectCategory ? 'border-red-500' : 'border-gray-300'} rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none ${!isEditMode ? 'bg-gray-50 text-gray-600' : ''}`}
            >
              <option value="">Select</option>
              {categories.map((cat) => (
                <option key={cat.id || cat} value={cat.name || cat}>{cat.name || cat}</option>
              ))}
            </select>
            {errors.projectCategory && <p className="text-xs text-red-500 mt-1">{errors.projectCategory}</p>}
          </div>

          {/* Project Status */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Project Status <span className="text-red-500">*</span>
            </label>
            <div className="flex items-center gap-4 mt-2">
              <label className="flex items-center gap-2">
                <input
                  type="radio"
                  name="projectStatus"
                  value="Completed"
                  checked={formData.projectStatus === 'Completed'}
                  onChange={(e) => handleChange('projectStatus', e.target.value)}
                  disabled={!isEditMode}
                  className="text-indigo-600 focus:ring-indigo-500"
                />
                <span className="text-sm text-gray-700">Completed</span>
              </label>
              <label className="flex items-center gap-2">
                <input
                  type="radio"
                  name="projectStatus"
                  value="Yet-to-Start"
                  checked={formData.projectStatus === 'Yet-to-Start'}
                  onChange={(e) => handleChange('projectStatus', e.target.value)}
                  disabled={!isEditMode}
                  className="text-indigo-600 focus:ring-indigo-500"
                />
                <span className="text-sm text-gray-700">Yet-to-Start</span>
              </label>
              <label className="flex items-center gap-2">
                <input
                  type="radio"
                  name="projectStatus"
                  value="In-Progress"
                  checked={formData.projectStatus === 'In-Progress'}
                  onChange={(e) => handleChange('projectStatus', e.target.value)}
                  disabled={!isEditMode}
                  className="text-indigo-600 focus:ring-indigo-500"
                />
                <span className="text-sm text-gray-700">In-Progress</span>
              </label>
              <label className="flex items-center gap-2">
                <input
                  type="radio"
                  name="projectStatus"
                  value="On-Hold"
                  checked={formData.projectStatus === 'On-Hold'}
                  onChange={(e) => handleChange('projectStatus', e.target.value)}
                  disabled={!isEditMode}
                  className="text-indigo-600 focus:ring-indigo-500"
                />
                <span className="text-sm text-gray-700">On-Hold</span>
              </label>
            </div>
          </div>

          {/* Project Start Date */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Project Start Date (dd-mm-yyyy) <span className="text-red-500">*</span>
            </label>
            <input
              type="date"
              value={formData.projectStartDate}
              onChange={(e) => handleChange('projectStartDate', e.target.value)}
              disabled={!isEditMode}
              className={`w-full px-3 py-2 border ${errors.projectStartDate ? 'border-red-500' : 'border-gray-300'} rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none ${!isEditMode ? 'bg-gray-50 text-gray-600' : ''}`}
            />
            {errors.projectStartDate && <p className="text-xs text-red-500 mt-1">{errors.projectStartDate}</p>}
          </div>

          {/* Project End Date */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Project End Date (dd-mm-yyyy)</label>
            <input
              type="date"
              value={formData.projectEndDate}
              onChange={(e) => handleChange('projectEndDate', e.target.value)}
              disabled={!isEditMode}
              className={`w-full px-3 py-2 border ${errors.projectEndDate ? 'border-red-500' : 'border-gray-300'} rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none ${!isEditMode ? 'bg-gray-50 text-gray-600' : ''}`}
            />
            {errors.projectEndDate && <p className="text-xs text-red-500 mt-1">{errors.projectEndDate}</p>}
          </div>

          {/* Region */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Region <span className="text-red-500">*</span>
            </label>
            <select
              value={formData.region}
              onChange={(e) => handleChange('region', e.target.value)}
              disabled={!isEditMode}
              className={`w-full px-3 py-2 border ${errors.region ? 'border-red-500' : 'border-gray-300'} rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none ${!isEditMode ? 'bg-gray-50 text-gray-600' : ''}`}
            >
              <option value="">Select</option>
              {regions.map((region) => (
                <option key={region.id || region} value={region.name || region}>{region.name || region}</option>
              ))}
            </select>
            {errors.region && <p className="text-xs text-red-500 mt-1">{errors.region}</p>}
          </div>

          {/* Jira URL */}
          <div className="col-span-2">
            <label className="block text-sm font-medium text-gray-700 mb-2">Jira URL</label>
            <input
              type="url"
              placeholder="Enter Jira Url"
              value={formData.jiraUrl}
              onChange={(e) => handleChange('jiraUrl', e.target.value)}
              disabled={!isEditMode}
              className={`w-full px-3 py-2 border ${errors.jiraUrl ? 'border-red-500' : 'border-gray-300'} rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none ${!isEditMode ? 'bg-gray-50 text-gray-600' : ''}`}
            />
            {errors.jiraUrl && <p className="text-xs text-red-500 mt-1">{errors.jiraUrl}</p>}
          </div>

        </div>

        {/* Form Actions */}
        {isEditMode && (
          <div className="flex items-center justify-end gap-3 mt-6 pt-6 border-t border-gray-200">
            <button
              type="button"
              onClick={() => navigate(`/projects/${id}/view`)}
              className="px-6 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="flex items-center gap-2 px-6 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {saving ? (
                <>
                  <LoadingSpinner size="sm" />
                  <span>Saving...</span>
                </>
              ) : (
                <>
                  <Save size={18} />
                  <span>Save Changes</span>
                </>
              )}
            </button>
          </div>
        )}
      </form>

      <EntityAuditTrail entityType="Project" entityId={formData.projectId} title="Project Activity Log" />
    </div>
  );
};

export default ProjectDetails;
