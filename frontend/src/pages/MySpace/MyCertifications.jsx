import React, { useState, useEffect } from 'react';
import { Award, Plus, Pencil, Trash2, X, Save, ExternalLink, AlertCircle, Clock, CheckCircle, AlertTriangle, XCircle } from 'lucide-react';
import { myProfileApi } from '@/utils/myProfileApi';
import ErrorDisplay from '@/components/common/Loading/ErrorDisplay';
import EntityAuditTrail from '@/components/EntityAuditTrail';

const emptyCert = {
  certificationName: '', issuingOrganization: '', dateObtained: '',
  expiryDate: '', credentialId: '', credentialUrl: '',
};

const getExpiryStatus = (expiryDate) => {
  if (!expiryDate) return { label: 'No Expiry', color: 'bg-gray-100 text-gray-600 dark:bg-gray-700 dark:text-gray-400', icon: Clock };
  const now = new Date();
  const expiry = new Date(expiryDate);
  const daysUntil = Math.ceil((expiry - now) / (1000 * 60 * 60 * 24));
  if (daysUntil < 0) return { label: 'Expired', color: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400', icon: XCircle };
  if (daysUntil <= 90) return { label: `Expires in ${daysUntil}d`, color: 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400', icon: AlertTriangle };
  return { label: 'Valid', color: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400', icon: CheckCircle };
};

const MyCertifications = () => {
  const [certs, setCerts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [formData, setFormData] = useState(emptyCert);
  const [saving, setSaving] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState(null);

  useEffect(() => { loadCerts(); }, []);

  const loadCerts = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await myProfileApi.getCertifications();
      setCerts(data);
    } catch (err) {
      setError(err.message || 'Failed to load certifications');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async () => {
    if (!formData.certificationName.trim() || !formData.issuingOrganization.trim() || !formData.dateObtained) {
      setError('Certification name, issuing organization, and date obtained are required');
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const payload = {
        ...formData,
        expiryDate: formData.expiryDate || undefined,
        credentialId: formData.credentialId || undefined,
        credentialUrl: formData.credentialUrl || undefined,
      };
      if (editingId) {
        await myProfileApi.updateCertification(editingId, payload);
      } else {
        await myProfileApi.createCertification(payload);
      }
      setShowForm(false);
      setEditingId(null);
      setFormData(emptyCert);
      await loadCerts();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleEdit = (cert) => {
    setFormData({
      certificationName: cert.certificationName,
      issuingOrganization: cert.issuingOrganization,
      dateObtained: cert.dateObtained ? cert.dateObtained.split('T')[0] : '',
      expiryDate: cert.expiryDate ? cert.expiryDate.split('T')[0] : '',
      credentialId: cert.credentialId || '',
      credentialUrl: cert.credentialUrl || '',
    });
    setEditingId(cert.id);
    setShowForm(true);
  };

  const handleDelete = async (id) => {
    try {
      await myProfileApi.deleteCertification(id);
      setDeleteConfirm(null);
      await loadCerts();
    } catch (err) {
      setError(err.message);
    }
  };

  const openAddForm = () => {
    setFormData(emptyCert);
    setEditingId(null);
    setShowForm(true);
  };

  const formatDate = (d) => d ? new Date(d).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' }) : '—';

  if (error && certs.length === 0 && !showForm) return <ErrorDisplay error={error} onRetry={loadCerts} />;

  if (loading) {
    return (
      <div className="space-y-6 max-w-5xl">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-semibold text-gray-900 dark:text-gray-100">My Certifications</h2>
            <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">Track your professional certifications and credentials</p>
          </div>
          <div className="h-9 w-36 bg-gray-200 dark:bg-gray-700 rounded-lg animate-pulse" />
        </div>
        <div className="space-y-3">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="bg-white dark:bg-gray-800 rounded-xl border dark:border-gray-700 p-5 animate-pulse">
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="flex items-center gap-3 mb-1">
                    <div className="h-5 w-48 bg-gray-200 dark:bg-gray-700 rounded" />
                    <div className="h-5 w-16 bg-gray-200 dark:bg-gray-700 rounded-full" />
                  </div>
                  <div className="h-4 w-36 bg-gray-200 dark:bg-gray-700 rounded mt-2" />
                  <div className="flex gap-4 mt-2">
                    <div className="h-3 w-28 bg-gray-200 dark:bg-gray-700 rounded" />
                    <div className="h-3 w-28 bg-gray-200 dark:bg-gray-700 rounded" />
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-5xl">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-semibold text-gray-900 dark:text-gray-100">My Certifications</h2>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">Track your professional certifications and credentials</p>
        </div>
        <button onClick={openAddForm} className="flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors text-sm font-medium">
          <Plus className="w-4 h-4" /> Add Certification
        </button>
      </div>

      {error && <div className="p-3 bg-red-50 dark:bg-red-900/20 text-red-700 dark:text-red-400 rounded-lg text-sm flex items-center gap-2"><AlertCircle className="w-4 h-4" />{error}</div>}

      {/* Add/Edit Form */}
      {showForm && (
        <div className="bg-white dark:bg-gray-800 rounded-xl border dark:border-gray-700 p-6">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-4">
            {editingId ? 'Edit Certification' : 'Add New Certification'}
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 uppercase mb-1">Certification Name *</label>
              <input type="text" value={formData.certificationName} onChange={(e) => setFormData({ ...formData, certificationName: e.target.value })} placeholder="e.g. AWS Solutions Architect" className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 focus:ring-2 focus:ring-indigo-500 focus:border-transparent" />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 uppercase mb-1">Issuing Organization *</label>
              <input type="text" value={formData.issuingOrganization} onChange={(e) => setFormData({ ...formData, issuingOrganization: e.target.value })} placeholder="e.g. Amazon Web Services" className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 focus:ring-2 focus:ring-indigo-500 focus:border-transparent" />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 uppercase mb-1">Date Obtained *</label>
              <input type="date" value={formData.dateObtained} onChange={(e) => setFormData({ ...formData, dateObtained: e.target.value })} className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 focus:ring-2 focus:ring-indigo-500 focus:border-transparent" />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 uppercase mb-1">Expiry Date</label>
              <input type="date" value={formData.expiryDate} onChange={(e) => setFormData({ ...formData, expiryDate: e.target.value })} className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 focus:ring-2 focus:ring-indigo-500 focus:border-transparent" />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 uppercase mb-1">Credential ID</label>
              <input type="text" value={formData.credentialId} onChange={(e) => setFormData({ ...formData, credentialId: e.target.value })} placeholder="e.g. ABC-123-DEF" className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 focus:ring-2 focus:ring-indigo-500 focus:border-transparent" />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 uppercase mb-1">Credential URL</label>
              <input type="url" value={formData.credentialUrl} onChange={(e) => setFormData({ ...formData, credentialUrl: e.target.value })} placeholder="https://..." className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 focus:ring-2 focus:ring-indigo-500 focus:border-transparent" />
            </div>
          </div>
          <div className="flex gap-2 mt-4">
            <button onClick={handleSubmit} disabled={saving} className="flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors text-sm font-medium disabled:opacity-50">
              <Save className="w-4 h-4" /> {saving ? 'Saving...' : editingId ? 'Update' : 'Add Certification'}
            </button>
            <button onClick={() => { setShowForm(false); setEditingId(null); }} className="flex items-center gap-2 px-4 py-2 bg-gray-100 text-gray-700 dark:bg-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors text-sm font-medium">
              <X className="w-4 h-4" /> Cancel
            </button>
          </div>
        </div>
      )}

      {/* Certifications List */}
      {certs.length === 0 ? (
        <div className="bg-white dark:bg-gray-800 rounded-xl border dark:border-gray-700 p-12 text-center">
          <Award className="w-12 h-12 text-gray-300 dark:text-gray-600 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100 mb-2">No Certifications</h3>
          <p className="text-gray-500 dark:text-gray-400">Add your professional certifications to showcase your expertise and track expiry dates.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {certs.map((cert) => {
            const status = getExpiryStatus(cert.expiryDate);
            const StatusIcon = status.icon;
            return (
              <div key={cert.id} className="bg-white dark:bg-gray-800 rounded-xl border dark:border-gray-700 p-5 hover:shadow-md transition-shadow relative group">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-1">
                      <h4 className="font-semibold text-gray-900 dark:text-gray-100">{cert.certificationName}</h4>
                      <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium ${status.color}`}>
                        <StatusIcon className="w-3 h-3" /> {status.label}
                      </span>
                    </div>
                    <p className="text-sm text-gray-600 dark:text-gray-400">{cert.issuingOrganization}</p>
                    <div className="flex flex-wrap gap-4 mt-2 text-xs text-gray-500 dark:text-gray-400">
                      <span>Obtained: {formatDate(cert.dateObtained)}</span>
                      {cert.expiryDate && <span>Expires: {formatDate(cert.expiryDate)}</span>}
                      {cert.credentialId && <span>ID: {cert.credentialId}</span>}
                    </div>
                    {cert.credentialUrl && (
                      <a href={cert.credentialUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 mt-2 text-xs text-indigo-600 dark:text-indigo-400 hover:underline">
                        <ExternalLink className="w-3 h-3" /> View Credential
                      </a>
                    )}
                  </div>
                  <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button onClick={() => handleEdit(cert)} className="p-1.5 text-indigo-600 dark:text-indigo-400 hover:text-indigo-700 dark:hover:text-indigo-300 rounded" title="Edit">
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button onClick={() => setDeleteConfirm(cert.id)} className="p-1.5 text-red-600 dark:text-red-400 hover:text-red-700 dark:hover:text-red-300 rounded" title="Delete">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {deleteConfirm === cert.id && (
                  <div className="absolute inset-0 bg-white dark:bg-gray-800 rounded-xl flex items-center justify-center gap-3 border dark:border-gray-700 z-10">
                    <span className="text-sm text-gray-600 dark:text-gray-300">Delete this certification?</span>
                    <button onClick={() => handleDelete(cert.id)} className="px-3 py-1 bg-red-600 text-white text-xs rounded-lg hover:bg-red-700">Yes, Delete</button>
                    <button onClick={() => setDeleteConfirm(null)} className="px-3 py-1 bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300 text-xs rounded-lg hover:bg-gray-300">Cancel</button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {certs.length > 0 && (
        <div className="text-sm text-gray-500 dark:text-gray-400">
          {certs.length} certification{certs.length !== 1 ? 's' : ''}
          {certs.filter(c => c.expiryDate && new Date(c.expiryDate) < new Date()).length > 0 &&
            <span className="text-red-500"> &middot; {certs.filter(c => c.expiryDate && new Date(c.expiryDate) < new Date()).length} expired</span>
          }
        </div>
      )}

      <EntityAuditTrail entityType="MyProfile" title="Certifications Activity Log" />
    </div>
  );
};

export default MyCertifications;
