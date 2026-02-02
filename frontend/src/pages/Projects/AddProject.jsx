import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Save, Plus } from 'lucide-react';
import { projectsApi } from '@/utils/projectsApi';
import LoadingSpinner from '@/components/common/Loading/LoadingSpinner';
import SearchableMultiSelect from '@/components/common/Input/SearchableMultiSelect';

const AddProject = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [technologies, setTechnologies] = useState([]);
  const [categories, setCategories] = useState([]);
  const [regions, setRegions] = useState([]);
  const [projectIdPrefix, setProjectIdPrefix] = useState('');
  const [projectIdSeq, setProjectIdSeq] = useState('');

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
    loadFormData();
  }, []);

  const loadFormData = async () => {
    try {
      setLoading(true);
      const [techData, catData, regData, nextId] = await Promise.all([
        projectsApi.getTechnologies().catch(() => []),
        projectsApi.getCategories().catch(() => []),
        projectsApi.getRegions().catch(() => []),
        projectsApi.getNextId().catch(() => null),
      ]);
      setTechnologies(techData);
      setCategories(catData);
      setRegions(regData);
      if (nextId?.projectId) {
        const lastDash = nextId.projectId.lastIndexOf('-');
        const prefix = nextId.projectId.substring(0, lastDash + 1);
        const seq = nextId.projectId.substring(lastDash + 1);
        setProjectIdPrefix(prefix);
        setProjectIdSeq(seq);
        setFormData(prev => ({ ...prev, projectId: nextId.projectId }));
      }
    } catch (err) {
      console.error('Error loading form data:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleSeqChange = (value) => {
    // Allow only digits, max 3 characters
    const cleaned = value.replace(/\D/g, '').slice(0, 3);
    setProjectIdSeq(cleaned);
    setFormData(prev => ({ ...prev, projectId: projectIdPrefix + cleaned }));
    if (errors.projectId) {
      setErrors(prev => ({ ...prev, projectId: null }));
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
    if (!projectIdSeq.trim()) {
      newErrors.projectId = 'Project sequence number is required';
    } else if (!/^\d{1,3}$/.test(projectIdSeq)) {
      newErrors.projectId = 'Sequence must be 1-3 digits';
    } else if (!projectIdPrefix) {
      newErrors.projectId = 'Project ID prefix could not be generated';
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

      // Pad sequence to 3 digits and combine with prefix
      const paddedSeq = projectIdSeq.padStart(3, '0');
      const fullProjectId = projectIdPrefix + paddedSeq;

      // Convert arrays to JSON strings for backend storage
      // Convert empty strings to null for date fields (PostgreSQL requires null, not "")
      const dataToSave = {
        ...formData,
        projectId: fullProjectId,
        technologies: JSON.stringify(formData.technologies),
        projectStartDate: formData.projectStartDate || null,
        projectEndDate: formData.projectEndDate || null,
      };

      await projectsApi.create(dataToSave);
      navigate('/projects');
    } catch (err) {
      alert('Failed to create project. Please try again.');
      console.error('Error creating project:', err);
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <LoadingSpinner size="lg" />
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
        <h1 className="text-2xl font-bold text-gray-900">Add New Project</h1>
        <p className="text-sm text-gray-500 mt-1">Fill in the project details below</p>
      </div>

      {/* Form */}
      <form onSubmit={handleSubmit} className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
        <div className="grid grid-cols-2 gap-6">
          {/* Project ID */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Project Id <span className="text-red-500">*</span>
            </label>
            <div className={`flex items-center border ${errors.projectId ? 'border-red-500' : 'border-gray-300'} rounded-lg overflow-hidden focus-within:ring-2 focus-within:ring-indigo-500 focus-within:border-indigo-500`}>
              <span className="px-3 py-2 bg-gray-100 text-gray-600 text-sm font-medium border-r border-gray-300 select-none whitespace-nowrap">
                {projectIdPrefix || 'ALP-YYYYMM-'}
              </span>
              <input
                type="text"
                placeholder="001"
                value={projectIdSeq}
                onChange={(e) => handleSeqChange(e.target.value)}
                maxLength={3}
                className="flex-1 px-3 py-2 outline-none text-sm"
              />
            </div>
            <p className="text-xs text-gray-400 mt-1">Only the sequence number is editable.</p>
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
              className={`w-full px-3 py-2 border ${errors.projectTitle ? 'border-red-500' : 'border-gray-300'} rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none`}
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
              rows={3}
              className={`w-full px-3 py-2 border ${errors.projectDescription ? 'border-red-500' : 'border-gray-300'} rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none`}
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
              className={`w-full px-3 py-2 border ${errors.clientName ? 'border-red-500' : 'border-gray-300'} rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none`}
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
              className={`w-full px-3 py-2 border ${errors.appUrl ? 'border-red-500' : 'border-gray-300'} rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none`}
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
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none"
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
              className={`w-full px-3 py-2 border ${errors.projectCategory ? 'border-red-500' : 'border-gray-300'} rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none`}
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
              className={`w-full px-3 py-2 border ${errors.projectStartDate ? 'border-red-500' : 'border-gray-300'} rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none`}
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
              className={`w-full px-3 py-2 border ${errors.projectEndDate ? 'border-red-500' : 'border-gray-300'} rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none`}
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
              className={`w-full px-3 py-2 border ${errors.region ? 'border-red-500' : 'border-gray-300'} rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none`}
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
              className={`w-full px-3 py-2 border ${errors.jiraUrl ? 'border-red-500' : 'border-gray-300'} rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none`}
            />
            {errors.jiraUrl && <p className="text-xs text-red-500 mt-1">{errors.jiraUrl}</p>}
          </div>

        </div>

        {/* Form Actions */}
        <div className="flex items-center justify-end gap-3 mt-6 pt-6 border-t border-gray-200">
          <button
            type="button"
            onClick={() => navigate('/projects')}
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
                <span>Save Project</span>
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
};

export default AddProject;
