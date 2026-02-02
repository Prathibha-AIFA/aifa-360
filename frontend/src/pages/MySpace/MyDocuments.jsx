import React, { useState, useEffect, useRef } from 'react';
import { FileText, Upload, Trash2, Download, AlertCircle, Filter } from 'lucide-react';
import { myProfileApi } from '@/utils/myProfileApi';
import { useMasterData } from '@/hooks/useMasterData';
import { DOCUMENT_TYPE_COLORS, DOCUMENTS_MASTER_CATEGORIES } from '@/constants/mySpaceConfig';
import EntityAuditTrail from '@/components/EntityAuditTrail';
import ErrorDisplay from '@/components/common/Loading/ErrorDisplay';

const formatFileSize = (bytes) => {
  if (!bytes) return '—';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
};

const MyDocuments = () => {
  const [documents, setDocuments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [selectedType, setSelectedType] = useState('');
  const [filterType, setFilterType] = useState('');
  const [deleteConfirm, setDeleteConfirm] = useState(null);
  const fileInputRef = useRef(null);
  const { data: masterData } = useMasterData(DOCUMENTS_MASTER_CATEGORIES);

  useEffect(() => { loadDocuments(); }, []);

  const loadDocuments = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await myProfileApi.getDocuments();
      setDocuments(data);
    } catch (err) {
      setError(err.message || 'Failed to load documents');
    } finally {
      setLoading(false);
    }
  };

  const handleUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!selectedType) {
      setError('Please select a document type before uploading');
      return;
    }
    setUploading(true);
    setError(null);
    try {
      await myProfileApi.uploadDocument(selectedType, file);
      setSelectedType('');
      if (fileInputRef.current) fileInputRef.current.value = '';
      await loadDocuments();
    } catch (err) {
      setError(err.message);
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async (id) => {
    try {
      await myProfileApi.deleteDocument(id);
      setDeleteConfirm(null);
      await loadDocuments();
    } catch (err) {
      setError(err.message);
    }
  };

  const filteredDocs = filterType
    ? documents.filter((d) => d.documentType === filterType)
    : documents;

  const formatDate = (d) =>
    new Date(d).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });

  const docTypes = masterData?.DOCUMENT_TYPE || [];
  const uniqueTypes = [...new Set(documents.map((d) => d.documentType))];

  if (error && documents.length === 0) return <ErrorDisplay error={error} onRetry={loadDocuments} />;

  if (loading) {
    return (
      <div className="space-y-6 max-w-5xl">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-semibold text-gray-900 dark:text-gray-100">My Documents</h2>
            <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">Upload and manage your personal documents</p>
          </div>
        </div>
        {/* Upload Area Skeleton */}
        <div className="bg-white dark:bg-gray-800 rounded-xl border dark:border-gray-700 p-6 animate-pulse">
          <div className="h-4 w-36 bg-gray-200 dark:bg-gray-700 rounded mb-4" />
          <div className="flex flex-wrap items-end gap-4">
            <div className="flex-1 min-w-[200px]">
              <div className="h-3 w-24 bg-gray-200 dark:bg-gray-700 rounded mb-1" />
              <div className="h-9 w-full bg-gray-200 dark:bg-gray-700 rounded-lg" />
            </div>
            <div className="h-9 w-40 bg-gray-200 dark:bg-gray-700 rounded-lg" />
          </div>
        </div>
        {/* Table Skeleton */}
        <div className="bg-white dark:bg-gray-800 rounded-xl border dark:border-gray-700 overflow-hidden">
          <table className="w-full">
            <thead>
              <tr className="border-b dark:border-gray-700 bg-gray-50 dark:bg-gray-900/30">
                <th className="text-left px-4 py-3 text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">File Name</th>
                <th className="text-left px-4 py-3 text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Type</th>
                <th className="text-left px-4 py-3 text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Size</th>
                <th className="text-left px-4 py-3 text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Uploaded</th>
                <th className="text-right px-4 py-3 text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y dark:divide-gray-700">
              {[...Array(4)].map((_, i) => (
                <tr key={i} className="animate-pulse">
                  <td className="px-4 py-3"><div className="h-4 w-36 bg-gray-200 dark:bg-gray-700 rounded" /></td>
                  <td className="px-4 py-3"><div className="h-5 w-20 bg-gray-200 dark:bg-gray-700 rounded-full" /></td>
                  <td className="px-4 py-3"><div className="h-4 w-14 bg-gray-200 dark:bg-gray-700 rounded" /></td>
                  <td className="px-4 py-3"><div className="h-4 w-24 bg-gray-200 dark:bg-gray-700 rounded" /></td>
                  <td className="px-4 py-3">
                    <div className="flex items-center justify-end gap-1">
                      <div className="h-7 w-7 bg-gray-200 dark:bg-gray-700 rounded" />
                      <div className="h-7 w-7 bg-gray-200 dark:bg-gray-700 rounded" />
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-5xl">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-semibold text-gray-900 dark:text-gray-100">My Documents</h2>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">Upload and manage your personal documents</p>
        </div>
      </div>

      {error && <div className="p-3 bg-red-50 dark:bg-red-900/20 text-red-700 dark:text-red-400 rounded-lg text-sm flex items-center gap-2"><AlertCircle className="w-4 h-4" />{error}</div>}

      {/* Upload Area */}
      <div className="bg-white dark:bg-gray-800 rounded-xl border dark:border-gray-700 p-6">
        <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100 mb-4">Upload New Document</h3>
        <div className="flex flex-wrap items-end gap-4">
          <div className="flex-1 min-w-[200px]">
            <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 uppercase mb-1">Document Type *</label>
            <select
              value={selectedType}
              onChange={(e) => setSelectedType(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
            >
              <option value="">Select type...</option>
              {docTypes.map((opt) => (
                <option key={opt} value={opt}>{opt}</option>
              ))}
            </select>
          </div>
          <div>
            <input ref={fileInputRef} type="file" accept=".pdf,.doc,.docx,.jpg,.jpeg,.png" className="hidden" onChange={handleUpload} />
            <button
              onClick={() => {
                if (!selectedType) { setError('Please select a document type first'); return; }
                fileInputRef.current?.click();
              }}
              disabled={uploading}
              className="flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors text-sm font-medium disabled:opacity-50"
            >
              <Upload className="w-4 h-4" /> {uploading ? 'Uploading...' : 'Choose File & Upload'}
            </button>
          </div>
        </div>
        <p className="text-xs text-gray-400 dark:text-gray-500 mt-2">
          Accepted formats: PDF, DOC, DOCX, JPG, PNG. Max size: 10MB.
        </p>
      </div>

      {/* Filter */}
      {uniqueTypes.length > 1 && (
        <div className="flex items-center gap-2">
          <Filter className="w-4 h-4 text-gray-400" />
          <select
            value={filterType}
            onChange={(e) => setFilterType(e.target.value)}
            className="px-3 py-1.5 border border-gray-300 dark:border-gray-600 rounded-lg text-sm bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100"
          >
            <option value="">All Types</option>
            {uniqueTypes.map((t) => (
              <option key={t} value={t}>{t}</option>
            ))}
          </select>
          {filterType && (
            <button onClick={() => setFilterType('')} className="text-xs text-indigo-600 dark:text-indigo-400 hover:underline">Clear</button>
          )}
        </div>
      )}

      {/* Documents List */}
      {filteredDocs.length === 0 ? (
        <div className="bg-white dark:bg-gray-800 rounded-xl border dark:border-gray-700 p-12 text-center">
          <FileText className="w-12 h-12 text-gray-300 dark:text-gray-600 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100 mb-2">
            {documents.length === 0 ? 'No Documents' : 'No Matching Documents'}
          </h3>
          <p className="text-gray-500 dark:text-gray-400">
            {documents.length === 0
              ? 'Upload your resume, certifications, ID proofs, and other documents.'
              : 'Try a different filter.'}
          </p>
        </div>
      ) : (
        <div className="bg-white dark:bg-gray-800 rounded-xl border dark:border-gray-700 overflow-hidden">
          <table className="w-full">
            <thead>
              <tr className="border-b dark:border-gray-700 bg-gray-50 dark:bg-gray-900/30">
                <th className="text-left px-4 py-3 text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">File Name</th>
                <th className="text-left px-4 py-3 text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Type</th>
                <th className="text-left px-4 py-3 text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Size</th>
                <th className="text-left px-4 py-3 text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Uploaded</th>
                <th className="text-right px-4 py-3 text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y dark:divide-gray-700">
              {filteredDocs.map((doc) => (
                <tr key={doc.id} className="hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors relative">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <FileText className="w-4 h-4 text-gray-400 flex-shrink-0" />
                      <span className="text-sm text-gray-900 dark:text-gray-100 truncate max-w-[250px]" title={doc.fileName}>{doc.fileName}</span>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <span className={`inline-block px-2 py-0.5 rounded-full text-xs font-medium ${DOCUMENT_TYPE_COLORS[doc.documentType] || DOCUMENT_TYPE_COLORS.Other}`}>
                      {doc.documentType}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-sm text-gray-500 dark:text-gray-400">{formatFileSize(doc.fileSize)}</td>
                  <td className="px-4 py-3 text-sm text-gray-500 dark:text-gray-400">{formatDate(doc.createdAt)}</td>
                  <td className="px-4 py-3">
                    <div className="flex items-center justify-end gap-1">
                      <a href={doc.filePath} target="_blank" rel="noopener noreferrer" className="p-1.5 text-indigo-600 dark:text-indigo-400 hover:text-indigo-700 dark:hover:text-indigo-300 rounded" title="Download">
                        <Download className="w-4 h-4" />
                      </a>
                      <button onClick={() => setDeleteConfirm(doc.id)} className="p-1.5 text-red-600 dark:text-red-400 hover:text-red-700 dark:hover:text-red-300 rounded" title="Delete">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>

                    {deleteConfirm === doc.id && (
                      <div className="absolute inset-0 bg-white dark:bg-gray-800 flex items-center justify-center gap-3 z-10">
                        <span className="text-sm text-gray-600 dark:text-gray-300">Delete this document?</span>
                        <button onClick={() => handleDelete(doc.id)} className="px-3 py-1 bg-red-600 text-white text-xs rounded-lg hover:bg-red-700">Yes, Delete</button>
                        <button onClick={() => setDeleteConfirm(null)} className="px-3 py-1 bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300 text-xs rounded-lg hover:bg-gray-300">Cancel</button>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {documents.length > 0 && (
        <div className="text-sm text-gray-500 dark:text-gray-400">
          {documents.length} document{documents.length !== 1 ? 's' : ''}
          {filterType && ` (showing ${filteredDocs.length} filtered)`}
        </div>
      )}

      <EntityAuditTrail entityType="MyProfile" title="Documents Activity Log" />
    </div>
  );
};

export default MyDocuments;
