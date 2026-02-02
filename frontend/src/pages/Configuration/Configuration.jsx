import React, { useState, useEffect, useCallback } from 'react';
import { Plus, X, Database, ChevronRight, Edit2, Trash2, Search } from 'lucide-react';
import { fetchMasterDataCategories, fetchMasterDataFull } from '@/utils/masterDataApi';
import { authFetch } from '@/utils/authFetch';
import EntityAuditTrail from '@/components/EntityAuditTrail';

const Configuration = () => {
  // ─── State ───
  const [categories, setCategories] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState(null);
  const [values, setValues] = useState([]);
  const [loading, setLoading] = useState(true);
  const [valuesLoading, setValuesLoading] = useState(false);
  const [search, setSearch] = useState('');

  // Modal state
  const [showValueModal, setShowValueModal] = useState(false);
  const [editingValue, setEditingValue] = useState(null);
  const [valueForm, setValueForm] = useState({ code: '', value: '', displayOrder: 0 });

  const [showCategoryModal, setShowCategoryModal] = useState(false);
  const [editingCategory, setEditingCategory] = useState(null);
  const [categoryForm, setCategoryForm] = useState({ code: '', name: '', description: '' });

  // ─── Data Loading ───
  const loadCategories = useCallback(async () => {
    try {
      const data = await fetchMasterDataCategories();
      setCategories(data);
      // Auto-select first category if none selected
      if (data.length > 0 && !selectedCategory) {
        setSelectedCategory(data[0]);
      }
    } catch (err) {
      console.error('Failed to load categories:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  const loadValues = useCallback(async (categoryCode) => {
    setValuesLoading(true);
    try {
      const data = await fetchMasterDataFull(categoryCode);
      setValues(data);
    } catch (err) {
      console.error('Failed to load values:', err);
      setValues([]);
    } finally {
      setValuesLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCategories();
  }, [loadCategories]);

  useEffect(() => {
    if (selectedCategory) {
      loadValues(selectedCategory.code);
      setSearch('');
    }
  }, [selectedCategory, loadValues]);

  // ─── Filtered values ───
  const filteredValues = values.filter(
    (v) =>
      v.value.toLowerCase().includes(search.toLowerCase()) ||
      v.code.toLowerCase().includes(search.toLowerCase()),
  );

  // ─── Category Handlers ───
  const handleOpenAddCategory = () => {
    setEditingCategory(null);
    setCategoryForm({ code: '', name: '', description: '' });
    setShowCategoryModal(true);
  };

  const handleOpenEditCategory = (cat) => {
    setEditingCategory(cat);
    setCategoryForm({ code: cat.code, name: cat.name, description: cat.description || '' });
    setShowCategoryModal(true);
  };

  const handleSaveCategory = async () => {
    if (!categoryForm.code.trim() || !categoryForm.name.trim()) return;
    try {
      const base = '/api/master-data/categories';
      if (editingCategory) {
        await authFetch(`${base}/${editingCategory.code}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name: categoryForm.name, description: categoryForm.description }),
        });
      } else {
        const res = await authFetch(base, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(categoryForm),
        });
        if (!res.ok) {
          const err = await res.json();
          alert(err.message || 'Failed to create category');
          return;
        }
      }
      setShowCategoryModal(false);
      await loadCategories();
      // Select the newly created/updated category
      if (!editingCategory) {
        const updated = await fetchMasterDataCategories();
        const newCat = updated.find((c) => c.code === categoryForm.code);
        if (newCat) setSelectedCategory(newCat);
      }
    } catch (err) {
      alert('Failed to save category');
    }
  };

  const handleDeleteCategory = async (cat) => {
    if (!confirm(`Delete category "${cat.name}" and all its values?`)) return;
    try {
      await authFetch(`/api/master-data/categories/${cat.code}`, { method: 'DELETE' });
      if (selectedCategory?.code === cat.code) {
        setSelectedCategory(null);
        setValues([]);
      }
      await loadCategories();
    } catch (err) {
      alert('Failed to delete category');
    }
  };

  // ─── Value Handlers ───
  const handleOpenAddValue = () => {
    setEditingValue(null);
    const maxOrder = values.length > 0 ? Math.max(...values.map((v) => v.displayOrder || 0)) : 0;
    setValueForm({ code: '', value: '', displayOrder: maxOrder + 10 });
    setShowValueModal(true);
  };

  const handleOpenEditValue = (val) => {
    setEditingValue(val);
    setValueForm({ code: val.code, value: val.value, displayOrder: val.displayOrder || 0 });
    setShowValueModal(true);
  };

  const handleSaveValue = async () => {
    if (!valueForm.code.trim() || !valueForm.value.trim()) return;
    try {
      const base = `/api/master-data/${selectedCategory.code}`;
      if (editingValue) {
        await authFetch(`${base}/${editingValue.code}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            value: valueForm.value,
            displayOrder: parseInt(valueForm.displayOrder, 10) || 0,
          }),
        });
      } else {
        const res = await authFetch(base, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(valueForm),
        });
        if (!res.ok) {
          const err = await res.json();
          alert(err.message || 'Failed to create value');
          return;
        }
      }
      setShowValueModal(false);
      await loadValues(selectedCategory.code);
    } catch (err) {
      alert('Failed to save value');
    }
  };

  const handleDeleteValue = async (val) => {
    if (!confirm(`Delete "${val.value}"?`)) return;
    try {
      await authFetch(`/api/master-data/${selectedCategory.code}/${val.code}`, { method: 'DELETE' });
      await loadValues(selectedCategory.code);
    } catch (err) {
      alert('Failed to delete value');
    }
  };

  const handleToggleValueStatus = async (val) => {
    try {
      await authFetch(`/api/master-data/${selectedCategory.code}/${val.code}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isActive: !val.isActive }),
      });
      await loadValues(selectedCategory.code);
    } catch (err) {
      alert('Failed to update status');
    }
  };

  // ─── Render ───
  return (
    <div>
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-lg font-semibold text-gray-900 dark:text-white">Configuration</h2>
          <p className="text-sm text-gray-500 dark:text-gray-400">
            Manage master data categories and dropdown values used across the application
          </p>
        </div>
        <button
          onClick={handleOpenAddCategory}
          className="flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700"
        >
          <Plus className="w-4 h-4" />
          Add Category
        </button>
      </div>

      {/* Two-panel layout */}
      <div className="flex gap-4" style={{ minHeight: '70vh' }}>
        {/* Left Panel: Category List */}
        <div className="w-72 flex-shrink-0 bg-white dark:bg-gray-800 rounded-xl border dark:border-gray-700 overflow-hidden">
          <div className="px-4 py-3 border-b dark:border-gray-700 bg-gray-50 dark:bg-gray-700/50">
            <h3 className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase">
              Categories ({categories.length})
            </h3>
          </div>
          <div className="overflow-y-auto" style={{ maxHeight: 'calc(70vh - 48px)' }}>
            {loading ? (
              [...Array(6)].map((_, i) => (
                <div key={i} className="flex items-center px-4 py-3 border-b dark:border-gray-700 last:border-b-0 border-l-4 border-l-transparent animate-pulse">
                  <div className="flex-1 min-w-0">
                    <div className="h-4 w-28 bg-gray-200 dark:bg-gray-700 rounded mb-1" />
                    <div className="h-3 w-20 bg-gray-200 dark:bg-gray-700 rounded" />
                  </div>
                </div>
              ))
            ) : categories.map((cat) => (
              <div
                key={cat.code}
                onClick={() => setSelectedCategory(cat)}
                className={`flex items-center justify-between px-4 py-3 cursor-pointer border-b dark:border-gray-700 last:border-b-0 group ${
                  selectedCategory?.code === cat.code
                    ? 'bg-indigo-50 dark:bg-indigo-900/20 border-l-4 border-l-indigo-500'
                    : 'hover:bg-gray-50 dark:hover:bg-gray-700 border-l-4 border-l-transparent'
                }`}
              >
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-medium text-gray-900 dark:text-white truncate">
                    {cat.name}
                  </div>
                  <div className="text-xs text-gray-400 dark:text-gray-500 font-mono">
                    {cat.code}
                  </div>
                </div>
                <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                  <button
                    onClick={(e) => { e.stopPropagation(); handleOpenEditCategory(cat); }}
                    className="p-1 text-indigo-600 dark:text-indigo-400 hover:text-indigo-700 dark:hover:text-indigo-300"
                    title="Edit category"
                  >
                    <Edit2 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={(e) => { e.stopPropagation(); handleDeleteCategory(cat); }}
                    className="p-1 text-red-600 dark:text-red-400 hover:text-red-700 dark:hover:text-red-300"
                    title="Delete category"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
                {selectedCategory?.code === cat.code && (
                  <ChevronRight className="w-4 h-4 text-indigo-500 ml-1 flex-shrink-0" />
                )}
              </div>
            ))}
            {!loading && categories.length === 0 && (
              <div className="px-4 py-8 text-center text-sm text-gray-400 dark:text-gray-500">
                No categories yet. Click "Add Category" to create one.
              </div>
            )}
          </div>
        </div>

        {/* Right Panel: Values Table */}
        <div className="flex-1 bg-white dark:bg-gray-800 rounded-xl border dark:border-gray-700 overflow-hidden flex flex-col">
          {selectedCategory ? (
            <>
              {/* Values Header */}
              <div className="px-4 py-3 border-b dark:border-gray-700 bg-gray-50 dark:bg-gray-700/50 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Database className="w-4 h-4 text-indigo-500" />
                  <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-200">
                    {selectedCategory.name}
                  </h3>
                  <span className="text-xs text-gray-400 dark:text-gray-500">
                    ({values.length} values)
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="relative">
                    <Search className="w-4 h-4 absolute left-2.5 top-2.5 text-gray-400" />
                    <input
                      type="text"
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                      placeholder="Search..."
                      className="pl-8 pr-3 py-2 text-sm border dark:border-gray-600 dark:bg-gray-700 dark:text-white rounded-lg w-48 focus:ring-2 focus:ring-indigo-500 outline-none"
                    />
                  </div>
                  <button
                    onClick={handleOpenAddValue}
                    className="flex items-center gap-1.5 px-3 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 text-sm"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Add Value
                  </button>
                </div>
              </div>

              {/* Values description */}
              {selectedCategory.description && (
                <div className="px-4 py-2 border-b dark:border-gray-700 bg-gray-50/50 dark:bg-gray-700/25">
                  <p className="text-xs text-gray-500 dark:text-gray-400">{selectedCategory.description}</p>
                </div>
              )}

              {/* Values Table */}
              <div className="flex-1 overflow-y-auto">
                {valuesLoading ? (
                  <table className="w-full">
                    <thead>
                      <tr className="border-b dark:border-gray-700 bg-gray-50 dark:bg-gray-700/50">
                        <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase w-12">#</th>
                        <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase">Code</th>
                        <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase">Display Value</th>
                        <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase w-24">Order</th>
                        <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase w-24">Status</th>
                        <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase w-24">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {[...Array(5)].map((_, i) => (
                        <tr key={i} className="border-b dark:border-gray-700 last:border-b-0 animate-pulse">
                          <td className="px-4 py-3"><div className="h-4 w-6 bg-gray-200 dark:bg-gray-700 rounded" /></td>
                          <td className="px-4 py-3"><div className="h-5 w-24 bg-gray-200 dark:bg-gray-700 rounded" /></td>
                          <td className="px-4 py-3"><div className="h-4 w-32 bg-gray-200 dark:bg-gray-700 rounded" /></td>
                          <td className="px-4 py-3"><div className="h-4 w-10 bg-gray-200 dark:bg-gray-700 rounded" /></td>
                          <td className="px-4 py-3"><div className="h-6 w-16 bg-gray-200 dark:bg-gray-700 rounded-full" /></td>
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-1">
                              <div className="h-7 w-7 bg-gray-200 dark:bg-gray-700 rounded" />
                              <div className="h-7 w-7 bg-gray-200 dark:bg-gray-700 rounded" />
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                ) : filteredValues.length > 0 ? (
                  <table className="w-full">
                    <thead>
                      <tr className="border-b dark:border-gray-700 bg-gray-50 dark:bg-gray-700/50">
                        <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase w-12">
                          #
                        </th>
                        <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase">
                          Code
                        </th>
                        <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase">
                          Display Value
                        </th>
                        <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase w-24">
                          Order
                        </th>
                        <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase w-24">
                          Status
                        </th>
                        <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase w-24">
                          Actions
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredValues.map((val, idx) => (
                        <tr
                          key={val.id}
                          className="border-b dark:border-gray-700 last:border-b-0 hover:bg-gray-50 dark:hover:bg-gray-700/50"
                        >
                          <td className="px-4 py-3 text-xs text-gray-400">{idx + 1}</td>
                          <td className="px-4 py-3">
                            <span className="text-xs font-mono text-gray-500 dark:text-gray-400 bg-gray-100 dark:bg-gray-700 px-1.5 py-0.5 rounded">
                              {val.code}
                            </span>
                          </td>
                          <td className="px-4 py-3">
                            <span className="text-sm font-medium text-gray-900 dark:text-white">
                              {val.value}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-sm text-gray-500 dark:text-gray-400">
                            {val.displayOrder}
                          </td>
                          <td className="px-4 py-3">
                            <button
                              onClick={() => handleToggleValueStatus(val)}
                              className={`px-2 py-1 rounded-full text-xs font-medium ${
                                val.isActive
                                  ? 'bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-300'
                                  : 'bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-400'
                              }`}
                            >
                              {val.isActive ? 'Active' : 'Inactive'}
                            </button>
                          </td>
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-1">
                              <button
                                onClick={() => handleOpenEditValue(val)}
                                className="p-1.5 text-indigo-600 dark:text-indigo-400 hover:text-indigo-700 dark:hover:text-indigo-300 rounded"
                                title="Edit"
                              >
                                <Edit2 className="w-4 h-4" />
                              </button>
                              <button
                                onClick={() => handleDeleteValue(val)}
                                className="p-1.5 text-red-600 dark:text-red-400 hover:text-red-700 dark:hover:text-red-300 rounded"
                                title="Delete"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                ) : (
                  <div className="flex flex-col items-center justify-center py-12 text-gray-400 dark:text-gray-500">
                    <Database className="w-8 h-8 mb-2" />
                    <p className="text-sm">
                      {search ? 'No matching values found.' : 'No values yet. Click "Add Value" to create one.'}
                    </p>
                  </div>
                )}
              </div>
            </>
          ) : (
            <div className="flex flex-col items-center justify-center flex-1 text-gray-400 dark:text-gray-500">
              <Database className="w-10 h-10 mb-3" />
              <p className="text-sm">Select a category to view and manage its values</p>
            </div>
          )}
        </div>
      </div>

      {/* ─── Value Modal ─── */}
      {showValueModal && (
        <div className="fixed inset-0 bg-black/50 dark:bg-black/70 flex items-center justify-center z-50">
          <div className="bg-white dark:bg-gray-800 rounded-xl w-full max-w-md mx-4 overflow-hidden">
            <div className="px-6 py-4 border-b dark:border-gray-700 flex items-center justify-between">
              <h3 className="text-lg font-semibold dark:text-white">
                {editingValue ? 'Edit' : 'Add'} Value
              </h3>
              <button
                onClick={() => setShowValueModal(false)}
                className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Code <span className="text-gray-400 font-normal">(unique identifier)</span>
                </label>
                <input
                  type="text"
                  value={valueForm.code}
                  onChange={(e) =>
                    setValueForm((prev) => ({
                      ...prev,
                      code: e.target.value.toUpperCase().replace(/[^A-Z0-9_]/g, '_'),
                    }))
                  }
                  disabled={!!editingValue}
                  placeholder="e.g., SENIOR_ENGINEER"
                  className="w-full px-3 py-2 border dark:border-gray-600 dark:bg-gray-700 dark:text-white rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none disabled:opacity-50"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Display Value
                </label>
                <input
                  type="text"
                  value={valueForm.value}
                  onChange={(e) => setValueForm((prev) => ({ ...prev, value: e.target.value }))}
                  placeholder="e.g., Senior Engineer"
                  className="w-full px-3 py-2 border dark:border-gray-600 dark:bg-gray-700 dark:text-white rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Display Order
                </label>
                <input
                  type="number"
                  value={valueForm.displayOrder}
                  onChange={(e) =>
                    setValueForm((prev) => ({ ...prev, displayOrder: parseInt(e.target.value, 10) || 0 }))
                  }
                  className="w-full px-3 py-2 border dark:border-gray-600 dark:bg-gray-700 dark:text-white rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none"
                />
              </div>
            </div>
            <div className="px-6 py-4 border-t dark:border-gray-700 bg-gray-50 dark:bg-gray-700/50 flex justify-end gap-3">
              <button
                onClick={() => setShowValueModal(false)}
                className="px-4 py-2 text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-600 rounded-lg"
              >
                Cancel
              </button>
              <button
                onClick={handleSaveValue}
                disabled={!valueForm.code.trim() || !valueForm.value.trim()}
                className="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 disabled:opacity-50"
              >
                {editingValue ? 'Save Changes' : 'Add Value'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ─── Category Modal ─── */}
      {showCategoryModal && (
        <div className="fixed inset-0 bg-black/50 dark:bg-black/70 flex items-center justify-center z-50">
          <div className="bg-white dark:bg-gray-800 rounded-xl w-full max-w-md mx-4 overflow-hidden">
            <div className="px-6 py-4 border-b dark:border-gray-700 flex items-center justify-between">
              <h3 className="text-lg font-semibold dark:text-white">
                {editingCategory ? 'Edit' : 'Add'} Category
              </h3>
              <button
                onClick={() => setShowCategoryModal(false)}
                className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Code <span className="text-gray-400 font-normal">(unique, e.g. DEPARTMENT)</span>
                </label>
                <input
                  type="text"
                  value={categoryForm.code}
                  onChange={(e) =>
                    setCategoryForm((prev) => ({
                      ...prev,
                      code: e.target.value.toUpperCase().replace(/[^A-Z0-9_]/g, '_'),
                    }))
                  }
                  disabled={!!editingCategory}
                  placeholder="e.g., DEPARTMENT"
                  className="w-full px-3 py-2 border dark:border-gray-600 dark:bg-gray-700 dark:text-white rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none disabled:opacity-50"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Name
                </label>
                <input
                  type="text"
                  value={categoryForm.name}
                  onChange={(e) => setCategoryForm((prev) => ({ ...prev, name: e.target.value }))}
                  placeholder="e.g., Departments"
                  className="w-full px-3 py-2 border dark:border-gray-600 dark:bg-gray-700 dark:text-white rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Description <span className="text-gray-400 font-normal">(optional)</span>
                </label>
                <textarea
                  value={categoryForm.description}
                  onChange={(e) => setCategoryForm((prev) => ({ ...prev, description: e.target.value }))}
                  placeholder="What is this category used for?"
                  rows="2"
                  className="w-full px-3 py-2 border dark:border-gray-600 dark:bg-gray-700 dark:text-white rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none"
                />
              </div>
            </div>
            <div className="px-6 py-4 border-t dark:border-gray-700 bg-gray-50 dark:bg-gray-700/50 flex justify-end gap-3">
              <button
                onClick={() => setShowCategoryModal(false)}
                className="px-4 py-2 text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-600 rounded-lg"
              >
                Cancel
              </button>
              <button
                onClick={handleSaveCategory}
                disabled={!categoryForm.code.trim() || !categoryForm.name.trim()}
                className="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 disabled:opacity-50"
              >
                {editingCategory ? 'Save Changes' : 'Create Category'}
              </button>
            </div>
          </div>
        </div>
      )}

      <EntityAuditTrail entityType="MasterData" title="Configuration Changes Log" />
    </div>
  );
};

export default Configuration;
