import React, { useState, useEffect } from 'react';
import { Zap, Plus, Pencil, Trash2, X, Save, AlertCircle } from 'lucide-react';
import { myProfileApi } from '@/utils/myProfileApi';
import { useMasterData } from '@/hooks/useMasterData';
import { PROFICIENCY_COLORS, SKILLS_MASTER_CATEGORIES } from '@/constants/mySpaceConfig';
import EntityAuditTrail from '@/components/EntityAuditTrail';
import ErrorDisplay from '@/components/common/Loading/ErrorDisplay';

const emptySkill = { skillName: '', category: '', proficiencyLevel: 'Intermediate', yearsOfExperience: 0, lastUsedDate: '' };

const MySkills = () => {
  const [skills, setSkills] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [formData, setFormData] = useState(emptySkill);
  const [saving, setSaving] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState(null);
  const { data: masterData } = useMasterData(SKILLS_MASTER_CATEGORIES);

  useEffect(() => { loadSkills(); }, []);

  const loadSkills = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await myProfileApi.getSkills();
      setSkills(data);
    } catch (err) {
      setError(err.message || 'Failed to load skills');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async () => {
    if (!formData.skillName.trim() || !formData.category || !formData.proficiencyLevel) {
      setError('Please fill in skill name, category, and proficiency level');
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const payload = {
        ...formData,
        yearsOfExperience: parseInt(formData.yearsOfExperience) || 0,
        lastUsedDate: formData.lastUsedDate || undefined,
      };
      if (editingId) {
        await myProfileApi.updateSkill(editingId, payload);
      } else {
        await myProfileApi.createSkill(payload);
      }
      setShowForm(false);
      setEditingId(null);
      setFormData(emptySkill);
      await loadSkills();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleEdit = (skill) => {
    setFormData({
      skillName: skill.skillName,
      category: skill.category,
      proficiencyLevel: skill.proficiencyLevel,
      yearsOfExperience: skill.yearsOfExperience,
      lastUsedDate: skill.lastUsedDate ? skill.lastUsedDate.split('T')[0] : '',
    });
    setEditingId(skill.id);
    setShowForm(true);
  };

  const handleDelete = async (id) => {
    try {
      await myProfileApi.deleteSkill(id);
      setDeleteConfirm(null);
      await loadSkills();
    } catch (err) {
      setError(err.message);
    }
  };

  const openAddForm = () => {
    setFormData(emptySkill);
    setEditingId(null);
    setShowForm(true);
  };

  // Group skills by category
  const grouped = skills.reduce((acc, skill) => {
    const cat = skill.category || 'Other';
    if (!acc[cat]) acc[cat] = [];
    acc[cat].push(skill);
    return acc;
  }, {});

  if (error && skills.length === 0 && !showForm) return <ErrorDisplay error={error} onRetry={loadSkills} />;

  if (loading) {
    return (
      <div className="space-y-6 max-w-5xl">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-semibold text-gray-900 dark:text-gray-100">My Skills</h2>
            <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">Manage your technical and professional skills</p>
          </div>
          <div className="h-9 w-24 bg-gray-200 dark:bg-gray-700 rounded-lg animate-pulse" />
        </div>
        {[...Array(2)].map((_, idx) => (
          <div key={idx} className="bg-white dark:bg-gray-800 rounded-xl border dark:border-gray-700 p-6 animate-pulse">
            <div className="h-4 w-24 bg-gray-200 dark:bg-gray-700 rounded mb-4" />
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {[...Array(3)].map((_, i) => (
                <div key={i} className="border dark:border-gray-700 rounded-lg p-4">
                  <div className="h-4 w-24 bg-gray-200 dark:bg-gray-700 rounded mb-2" />
                  <div className="h-5 w-20 bg-gray-200 dark:bg-gray-700 rounded-full mb-2" />
                  <div className="h-3 w-32 bg-gray-200 dark:bg-gray-700 rounded" />
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-5xl">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-semibold text-gray-900 dark:text-gray-100">My Skills</h2>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">Manage your technical and professional skills</p>
        </div>
        <button onClick={openAddForm} className="flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors text-sm font-medium">
          <Plus className="w-4 h-4" /> Add Skill
        </button>
      </div>

      {error && <div className="p-3 bg-red-50 dark:bg-red-900/20 text-red-700 dark:text-red-400 rounded-lg text-sm flex items-center gap-2"><AlertCircle className="w-4 h-4" />{error}</div>}

      {/* Add/Edit Form */}
      {showForm && (
        <div className="bg-white dark:bg-gray-800 rounded-xl border dark:border-gray-700 p-6">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-4">
            {editingId ? 'Edit Skill' : 'Add New Skill'}
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 uppercase mb-1">Skill Name *</label>
              <input type="text" value={formData.skillName} onChange={(e) => setFormData({ ...formData, skillName: e.target.value })} placeholder="e.g. React, Python, AWS" className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 focus:ring-2 focus:ring-indigo-500 focus:border-transparent" />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 uppercase mb-1">Category *</label>
              <select value={formData.category} onChange={(e) => setFormData({ ...formData, category: e.target.value })} className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 focus:ring-2 focus:ring-indigo-500 focus:border-transparent">
                <option value="">Select category...</option>
                {(masterData?.SKILL_CATEGORY || []).map((opt) => (
                  <option key={opt} value={opt}>{opt}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 uppercase mb-1">Proficiency *</label>
              <select value={formData.proficiencyLevel} onChange={(e) => setFormData({ ...formData, proficiencyLevel: e.target.value })} className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 focus:ring-2 focus:ring-indigo-500 focus:border-transparent">
                <option value="">Select proficiency...</option>
                {(masterData?.SKILL_PROFICIENCY || []).map((level) => (
                  <option key={level} value={level}>{level}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 uppercase mb-1">Years of Experience</label>
              <input type="number" min="0" max="50" value={formData.yearsOfExperience} onChange={(e) => setFormData({ ...formData, yearsOfExperience: e.target.value })} className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 focus:ring-2 focus:ring-indigo-500 focus:border-transparent" />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 uppercase mb-1">Last Used</label>
              <input type="date" value={formData.lastUsedDate} onChange={(e) => setFormData({ ...formData, lastUsedDate: e.target.value })} className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 focus:ring-2 focus:ring-indigo-500 focus:border-transparent" />
            </div>
          </div>
          <div className="flex gap-2 mt-4">
            <button onClick={handleSubmit} disabled={saving} className="flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors text-sm font-medium disabled:opacity-50">
              <Save className="w-4 h-4" /> {saving ? 'Saving...' : editingId ? 'Update' : 'Add Skill'}
            </button>
            <button onClick={() => { setShowForm(false); setEditingId(null); }} className="flex items-center gap-2 px-4 py-2 bg-gray-100 text-gray-700 dark:bg-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors text-sm font-medium">
              <X className="w-4 h-4" /> Cancel
            </button>
          </div>
        </div>
      )}

      {/* Skills Grid (grouped by category) */}
      {Object.keys(grouped).length === 0 ? (
        <div className="bg-white dark:bg-gray-800 rounded-xl border dark:border-gray-700 p-12 text-center">
          <Zap className="w-12 h-12 text-gray-300 dark:text-gray-600 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100 mb-2">No Skills Added</h3>
          <p className="text-gray-500 dark:text-gray-400">Add your technical and professional skills to help resource managers find you for the right projects.</p>
        </div>
      ) : (
        Object.entries(grouped).map(([category, categorySkills]) => (
          <div key={category} className="bg-white dark:bg-gray-800 rounded-xl border dark:border-gray-700 p-6">
            <h3 className="text-sm font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide mb-4">{category}</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {categorySkills.map((skill) => (
                <div key={skill.id} className="border dark:border-gray-700 rounded-lg p-4 hover:shadow-md transition-shadow relative group">
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="font-medium text-gray-900 dark:text-gray-100">{skill.skillName}</div>
                      <span className={`inline-block mt-1 px-2 py-0.5 rounded-full text-xs font-medium ${PROFICIENCY_COLORS[skill.proficiencyLevel] || PROFICIENCY_COLORS.Beginner}`}>
                        {skill.proficiencyLevel}
                      </span>
                      <div className="text-xs text-gray-500 dark:text-gray-400 mt-2">
                        {skill.yearsOfExperience > 0 && <span>{skill.yearsOfExperience} yr{skill.yearsOfExperience !== 1 ? 's' : ''} exp</span>}
                        {skill.lastUsedDate && <span className="ml-2">Last used: {new Date(skill.lastUsedDate).toLocaleDateString('en-US', { year: 'numeric', month: 'short' })}</span>}
                      </div>
                    </div>
                    <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button onClick={() => handleEdit(skill)} className="p-1.5 text-indigo-600 dark:text-indigo-400 hover:text-indigo-700 dark:hover:text-indigo-300 rounded" title="Edit">
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button onClick={() => setDeleteConfirm(skill.id)} className="p-1.5 text-red-600 dark:text-red-400 hover:text-red-700 dark:hover:text-red-300 rounded" title="Delete">
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Delete confirmation */}
                  {deleteConfirm === skill.id && (
                    <div className="absolute inset-0 bg-white dark:bg-gray-800 rounded-lg flex items-center justify-center gap-2 border dark:border-gray-700 z-10">
                      <span className="text-sm text-gray-600 dark:text-gray-300">Delete?</span>
                      <button onClick={() => handleDelete(skill.id)} className="px-3 py-1 bg-red-600 text-white text-xs rounded-lg hover:bg-red-700">Yes</button>
                      <button onClick={() => setDeleteConfirm(null)} className="px-3 py-1 bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300 text-xs rounded-lg hover:bg-gray-300">No</button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        ))
      )}

      {/* Summary */}
      {skills.length > 0 && (
        <div className="text-sm text-gray-500 dark:text-gray-400">
          {skills.length} skill{skills.length !== 1 ? 's' : ''} across {Object.keys(grouped).length} categor{Object.keys(grouped).length !== 1 ? 'ies' : 'y'}
        </div>
      )}

      <EntityAuditTrail entityType="MyProfile" title="Skills Activity Log" />
    </div>
  );
};

export default MySkills;
