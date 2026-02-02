import React, { useState, useEffect, useRef } from 'react';
import { User, Mail, Phone, MapPin, BookOpen, Droplets, Camera, Save, X, Pencil, Building, Calendar, Briefcase, Globe } from 'lucide-react';
import { myProfileApi } from '@/utils/myProfileApi';
import { useMasterData } from '@/hooks/useMasterData';
import { PROFILE_MASTER_CATEGORIES } from '@/constants/mySpaceConfig';
import EntityAuditTrail from '@/components/EntityAuditTrail';
import ErrorDisplay from '@/components/common/Loading/ErrorDisplay';

const MyProfile = () => {
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [isEditing, setIsEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [editData, setEditData] = useState({});
  const [photoUploading, setPhotoUploading] = useState(false);
  const fileInputRef = useRef(null);
  const { data: masterData } = useMasterData(PROFILE_MASTER_CATEGORIES);

  useEffect(() => {
    loadProfile();
  }, []);

  const loadProfile = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await myProfileApi.getProfile();
      setProfile(data);
    } catch (err) {
      setError(err.message || 'Failed to load profile');
    } finally {
      setLoading(false);
    }
  };

  const startEditing = () => {
    setEditData({
      contactNumber: profile.contactNumber || '',
      presentAddress: profile.presentAddress || '',
      permanentAddress: profile.permanentAddress || '',
      personalEmail: profile.personalEmail || '',
      education: profile.education || '',
      bloodGroup: profile.bloodGroup || '',
    });
    setIsEditing(true);
  };

  const cancelEditing = () => {
    setIsEditing(false);
    setEditData({});
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const updated = await myProfileApi.updateProfile(editData);
      setProfile(updated);
      setIsEditing(false);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handlePhotoUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setPhotoUploading(true);
    try {
      const updated = await myProfileApi.uploadPhoto(file);
      setProfile(updated);
    } catch (err) {
      setError(err.message);
    } finally {
      setPhotoUploading(false);
    }
  };

  const handleFieldChange = (field, value) => {
    setEditData((prev) => ({ ...prev, [field]: value }));
  };

  if (error && !profile) return <ErrorDisplay error={error} onRetry={loadProfile} />;

  const formatDate = (d) => d ? new Date(d).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' }) : '—';

  if (loading) {
    return (
      <div className="space-y-6 max-w-5xl">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-semibold text-gray-900 dark:text-gray-100">My Profile</h2>
            <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">View and manage your personal information</p>
          </div>
          <div className="h-9 w-28 bg-gray-200 dark:bg-gray-700 rounded-lg animate-pulse" />
        </div>
        <div className="bg-white dark:bg-gray-800 rounded-xl border dark:border-gray-700 p-6 animate-pulse">
          <div className="flex items-start gap-6">
            <div className="w-24 h-24 rounded-full bg-gray-200 dark:bg-gray-700" />
            <div className="flex-1">
              <div className="h-6 w-48 bg-gray-200 dark:bg-gray-700 rounded mb-2" />
              <div className="h-4 w-36 bg-gray-200 dark:bg-gray-700 rounded mb-3" />
              <div className="flex gap-4">
                <div className="h-4 w-40 bg-gray-200 dark:bg-gray-700 rounded" />
                <div className="h-4 w-24 bg-gray-200 dark:bg-gray-700 rounded" />
              </div>
            </div>
          </div>
        </div>
        {[...Array(2)].map((_, idx) => (
          <div key={idx} className="bg-white dark:bg-gray-800 rounded-xl border dark:border-gray-700 p-6 animate-pulse">
            <div className="h-5 w-40 bg-gray-200 dark:bg-gray-700 rounded mb-4" />
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {[...Array(9)].map((_, i) => (
                <div key={i}>
                  <div className="h-3 w-20 bg-gray-200 dark:bg-gray-700 rounded mb-1" />
                  <div className="h-4 w-32 bg-gray-200 dark:bg-gray-700 rounded" />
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
          <h2 className="text-2xl font-semibold text-gray-900 dark:text-gray-100">My Profile</h2>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">View and manage your personal information</p>
        </div>
        {!isEditing ? (
          <button onClick={startEditing} className="flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors text-sm font-medium">
            <Pencil className="w-4 h-4" /> Edit Profile
          </button>
        ) : (
          <div className="flex gap-2">
            <button onClick={cancelEditing} className="flex items-center gap-2 px-4 py-2 bg-gray-100 text-gray-700 dark:bg-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors text-sm font-medium">
              <X className="w-4 h-4" /> Cancel
            </button>
            <button onClick={handleSave} disabled={saving} className="flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors text-sm font-medium disabled:opacity-50">
              <Save className="w-4 h-4" /> {saving ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        )}
      </div>

      {error && profile && (
        <div className="p-3 bg-red-50 dark:bg-red-900/20 text-red-700 dark:text-red-400 rounded-lg text-sm">{error}</div>
      )}

      {/* Photo + Basic Info Card */}
      <div className="bg-white dark:bg-gray-800 rounded-xl border dark:border-gray-700 p-6">
        <div className="flex items-start gap-6">
          {/* Photo */}
          <div className="relative group">
            <div className="w-24 h-24 rounded-full bg-indigo-100 dark:bg-indigo-900/30 flex items-center justify-center overflow-hidden border-4 border-white dark:border-gray-700 shadow-lg">
              {profile.photoPath ? (
                <img src={profile.photoPath} alt="Profile" className="w-full h-full object-cover" />
              ) : (
                <span className="text-3xl font-bold text-indigo-600 dark:text-indigo-400">
                  {profile.firstName?.[0]}{profile.lastName?.[0]}
                </span>
              )}
            </div>
            <button
              onClick={() => fileInputRef.current?.click()}
              className="absolute inset-0 w-24 h-24 rounded-full bg-black/50 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
              disabled={photoUploading}
            >
              <Camera className="w-6 h-6 text-white" />
            </button>
            <input ref={fileInputRef} type="file" accept="image/*" className="hidden" onChange={handlePhotoUpload} />
            {photoUploading && <div className="absolute inset-0 w-24 h-24 rounded-full bg-black/50 flex items-center justify-center"><div className="animate-spin h-6 w-6 border-2 border-white border-t-transparent rounded-full" /></div>}
          </div>

          {/* Name and key details */}
          <div className="flex-1">
            <h3 className="text-xl font-semibold text-gray-900 dark:text-gray-100">{profile.firstName} {profile.lastName}</h3>
            <p className="text-sm text-gray-500 dark:text-gray-400">{profile.designation} &middot; {profile.department}</p>
            <div className="flex flex-wrap gap-4 mt-3 text-sm text-gray-600 dark:text-gray-300">
              <span className="flex items-center gap-1"><Mail className="w-4 h-4 text-gray-400" />{profile.companyEmail}</span>
              <span className="flex items-center gap-1"><Briefcase className="w-4 h-4 text-gray-400" />{profile.employeeId}</span>
              <span className="flex items-center gap-1"><Globe className="w-4 h-4 text-gray-400" />{profile.region}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Employment Details (Read-only) */}
      <div className="bg-white dark:bg-gray-800 rounded-xl border dark:border-gray-700 p-6">
        <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-4 flex items-center gap-2">
          <Building className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
          Employment Details
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          <ReadOnlyField label="Employee ID" value={profile.employeeId} />
          <ReadOnlyField label="Designation" value={profile.designation} />
          <ReadOnlyField label="Department" value={profile.department} />
          <ReadOnlyField label="Company Email" value={profile.companyEmail} />
          <ReadOnlyField label="Date of Joining" value={formatDate(profile.dateOfJoining)} />
          <ReadOnlyField label="Reporting To" value={profile.reportingTo ? `${profile.reportingTo.firstName} ${profile.reportingTo.lastName || ''}` : '—'} />
          <ReadOnlyField label="Location" value={profile.employeeLocation} />
          <ReadOnlyField label="Region" value={profile.region} />
          <ReadOnlyField label="Offshore" value={profile.isOffshore ? 'Yes' : 'No'} />
          <ReadOnlyField label="Primary Technology" value={profile.primaryTechnology} />
          <ReadOnlyField label="Experience" value={`${profile.experienceYears} yrs ${profile.experienceMonths} mos`} />
          {profile.throughOtherPartner && <ReadOnlyField label="Through Partner" value={profile.throughOtherPartner} />}
        </div>
      </div>

      {/* Personal Details (Editable) */}
      <div className="bg-white dark:bg-gray-800 rounded-xl border dark:border-gray-700 p-6">
        <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-4 flex items-center gap-2">
          <User className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
          Personal Details
          {isEditing && <span className="text-xs text-indigo-600 dark:text-indigo-400 font-normal ml-2">(Editable)</span>}
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          <ReadOnlyField label="Date of Birth" value={formatDate(profile.dateOfBirth)} />
          <ReadOnlyField label="Gender" value={profile.gender} />

          {isEditing ? (
            <>
              <EditableField label="Contact Number" value={editData.contactNumber} onChange={(v) => handleFieldChange('contactNumber', v)} icon={Phone} />
              <EditableField label="Personal Email" value={editData.personalEmail} onChange={(v) => handleFieldChange('personalEmail', v)} icon={Mail} type="email" />
              <SelectField label="Education" value={editData.education} onChange={(v) => handleFieldChange('education', v)} options={masterData?.EDUCATION_LEVEL || []} icon={BookOpen} />
              <SelectField label="Blood Group" value={editData.bloodGroup} onChange={(v) => handleFieldChange('bloodGroup', v)} options={masterData?.BLOOD_GROUP || []} icon={Droplets} />
              <EditableField label="Present Address" value={editData.presentAddress} onChange={(v) => handleFieldChange('presentAddress', v)} icon={MapPin} textarea />
              <EditableField label="Permanent Address" value={editData.permanentAddress} onChange={(v) => handleFieldChange('permanentAddress', v)} icon={MapPin} textarea />
            </>
          ) : (
            <>
              <ReadOnlyField label="Contact Number" value={profile.contactNumber} />
              <ReadOnlyField label="Personal Email" value={profile.personalEmail} />
              <ReadOnlyField label="Education" value={profile.education} />
              <ReadOnlyField label="Blood Group" value={profile.bloodGroup} />
              <ReadOnlyField label="Present Address" value={profile.presentAddress} />
              <ReadOnlyField label="Permanent Address" value={profile.permanentAddress} />
            </>
          )}
        </div>
      </div>

      <EntityAuditTrail entityType="MyProfile" entityId={profile?.employeeId} title="Profile Activity Log" />
    </div>
  );
};

const ReadOnlyField = ({ label, value }) => (
  <div>
    <div className="text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wide mb-1">{label}</div>
    <div className="text-sm text-gray-900 dark:text-gray-100">{value || '—'}</div>
  </div>
);

const EditableField = ({ label, value, onChange, icon: Icon, type = 'text', textarea }) => (
  <div>
    <label className="text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wide mb-1 block">{label}</label>
    <div className="relative">
      {Icon && <Icon className="absolute left-3 top-2.5 w-4 h-4 text-gray-400" />}
      {textarea ? (
        <textarea
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="w-full pl-10 pr-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
          rows={2}
        />
      ) : (
        <input
          type={type}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="w-full pl-10 pr-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
        />
      )}
    </div>
  </div>
);

const SelectField = ({ label, value, onChange, options, icon: Icon }) => (
  <div>
    <label className="text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wide mb-1 block">{label}</label>
    <div className="relative">
      {Icon && <Icon className="absolute left-3 top-2.5 w-4 h-4 text-gray-400" />}
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full pl-10 pr-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
      >
        <option value="">Select...</option>
        {options.map((opt) => (
          <option key={opt.code || opt} value={opt.value || opt}>{opt.value || opt}</option>
        ))}
      </select>
    </div>
  </div>
);

export default MyProfile;
