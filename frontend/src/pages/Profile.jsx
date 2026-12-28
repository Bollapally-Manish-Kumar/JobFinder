/**
 * Profile Page — Two-Column Account Record & Base Resume Dossier
 */

import { safeUrl } from '../utils/safeUrl.js';
import { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import {
  FileText,
  Upload,
  Trash2,
  Loader2,
  RefreshCw,
  ExternalLink,
  Save,
  Edit3,
  Check,
} from 'lucide-react';
import toast from 'react-hot-toast';
import profileService from '../services/profileService';
import useAuthStore from '../hooks/useAuthStore';
import SEO from '../components/SEO';

const PLAN_LABELS = {
  BASIC: 'Basic (Free)',
  BASIC_PLUS: 'Basic Plus',
  AI: 'AI Pro',
  PRO_PLUS: 'Pro Plus',
  ULTIMATE: 'Ultimate',
};

const buildFormData = (profileData) => ({
  name: profileData?.name || '',
  phone: profileData?.phone || '',
  city: profileData?.city || '',
  country: profileData?.country || 'India',
  linkedin: profileData?.linkedin || '',
  portfolio: profileData?.portfolio || '',
  experienceYears: profileData?.experienceYears?.toString() || '',
  currentCompany: profileData?.currentCompany || '',
  currentTitle: profileData?.currentTitle || '',
  address: profileData?.address || '',
  state: profileData?.state || '',
  zipCode: profileData?.zipCode || '',
  gender: profileData?.gender || '',
  dateOfBirth: profileData?.dateOfBirth || '',
  nationality: profileData?.nationality || '',
  highestEducation: profileData?.highestEducation || '',
  university: profileData?.university || '',
  graduationYear: profileData?.graduationYear?.toString() || '',
  major: profileData?.major || '',
  gpa: profileData?.gpa || '',
  noticePeriod: profileData?.noticePeriod || '',
  expectedSalary: profileData?.expectedSalary || '',
  currentSalary: profileData?.currentSalary || '',
  skills: profileData?.skills || '',
  workAuthorization: profileData?.workAuthorization || '',
  willingToRelocate:
    profileData?.willingToRelocate === true
      ? 'true'
      : profileData?.willingToRelocate === false
        ? 'false'
        : '',
  remotePreference: profileData?.remotePreference || '',
  preferredLocations: profileData?.preferredLocations || '',
  preferredRoles: profileData?.preferredRoles || '',
  github: profileData?.github || '',
  twitter: profileData?.twitter || '',
  website: profileData?.website || ''
});

function FieldItem({ label, value, mono = false }) {
  return (
    <div className="space-y-1">
      <dt className="text-[11px] font-medium text-[#686D77]">{label}</dt>
      <dd
        className={`text-xs sm:text-sm ${
          value ? 'text-[#F4F6FF]' : 'text-[#5E636E]'
        } ${mono ? 'font-mono text-xs' : ''} break-words`}
      >
        {value || 'Not specified'}
      </dd>
    </div>
  );
}

function Profile() {
  const { refreshUser, updateUser } = useAuthStore();
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const fileInputRef = useRef(null);

  // Form state for profile editing
  const [formData, setFormData] = useState(() => buildFormData(null));

  useEffect(() => {
    fetchProfile();
  }, []);

  const fetchProfile = async () => {
    setLoading(true);
    try {
      const data = await profileService.getProfile();
      setProfile(data.profile);
      setFormData(buildFormData(data.profile));
    } catch (err) {
      console.error('Failed to fetch profile:', err);
      toast.error('Failed to load profile');
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSaveProfile = async () => {
    setSaving(true);
    const previousProfile = profile;

    try {
      const payload = {
        ...formData,
        experienceYears: formData.experienceYears === '' ? '' : Number(formData.experienceYears),
      };

      const optimisticProfile = {
        ...profile,
        ...payload,
        experienceYears: payload.experienceYears === '' ? null : payload.experienceYears,
      };

      setProfile(optimisticProfile);
      setFormData(buildFormData(optimisticProfile));
      setEditing(false);

      const data = await profileService.updateProfile(payload);
      if (data?.profile) {
        setProfile(data.profile);
        setFormData(buildFormData(data.profile));
        updateUser?.({ name: data.profile.name });
      }

      await fetchProfile();
      toast.success('Profile updated');
      await refreshUser?.();
    } catch (err) {
      setProfile(previousProfile);
      setFormData(buildFormData(previousProfile));
      console.error('Failed to update profile:', err);
      toast.error(
        err.response?.data?.message || err.response?.data?.error || 'Failed to update profile'
      );
    } finally {
      setSaving(false);
    }
  };

  const handleCancelEdit = () => {
    setFormData(buildFormData(profile));
    setEditing(false);
  };

  const handleFileSelect = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.type !== 'application/pdf') {
      toast.error('Please upload a PDF file');
      return;
    }

    if (file.size > 2 * 1024 * 1024) {
      toast.error('File size must be under 2MB');
      return;
    }

    setUploading(true);
    try {
      const result = await profileService.uploadResume(file);
      toast.success('Base resume uploaded and indexed');

      setProfile((prev) => ({
        ...prev,
        hasResume: true,
        resumeUploadedAt: result.resumeUploadedAt,
        resumeTextPreview: result.preview,
      }));

      refreshUser?.();
    } catch (err) {
      console.error('Upload failed:', err);
      toast.error(err.response?.data?.message || 'Failed to upload resume');
    } finally {
      setUploading(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleDeleteResume = async () => {
    if (
      !window.confirm(
        'Remove your base resume PDF? Automated fit scoring and tailored cover letters will pause until a new resume is attached.'
      )
    ) {
      return;
    }

    setDeleting(true);
    try {
      await profileService.deleteResume();
      toast.success('Resume removed');

      setProfile((prev) => ({
        ...prev,
        hasResume: false,
        resumeUploadedAt: null,
        resumeTextPreview: null,
      }));
    } catch {
      toast.error('Failed to delete resume');
    } finally {
      setDeleting(false);
    }
  };

  const planConfig = PLAN_CONFIG[profile?.plan] || PLAN_CONFIG.BASIC;

  const extendedDetails = profile
    ? [
        { label: 'Gender', value: profile.gender },
        { label: 'Date of Birth', value: profile.dateOfBirth },
        { label: 'Nationality', value: profile.nationality },
        {
          label: 'Address',
          value: [profile.address, profile.state, profile.zipCode].filter(Boolean).join(', ')
        },
        { label: 'Highest Education', value: profile.highestEducation },
        { label: 'University', value: profile.university },
        { label: 'Graduation Year', value: profile.graduationYear },
        { label: 'Major', value: profile.major },
        { label: 'GPA', value: profile.gpa },
        { label: 'Notice Period', value: profile.noticePeriod },
        { label: 'Expected Salary', value: profile.expectedSalary },
        { label: 'Current Salary', value: profile.currentSalary },
        { label: 'Skills', value: profile.skills },
        { label: 'Work Authorization', value: profile.workAuthorization },
        {
          label: 'Willing to Relocate',
          value:
            profile.willingToRelocate === true
              ? 'Yes'
              : profile.willingToRelocate === false
                ? 'No'
                : null
        },
        { label: 'Remote Preference', value: profile.remotePreference },
        { label: 'Preferred Locations', value: profile.preferredLocations },
        { label: 'Preferred Roles', value: profile.preferredRoles }
      ].filter((item) => item.value !== null && item.value !== undefined && item.value !== '')
    : [];

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[50vh]">
        <Loader2 className="w-6 h-6 text-[#6870FF] animate-spin" />
      </div>
    );
  }

  const planLabel = PLAN_LABELS[profile?.plan] || PLAN_LABELS.BASIC;
  const readinessChecks = [
    { label: 'Full name & email', ok: Boolean(profile?.name && profile?.email) },
    { label: 'Phone & city', ok: Boolean(profile?.phone && profile?.city) },
    { label: 'Base resume PDF indexed', ok: Boolean(profile?.hasResume) },
    { label: 'LinkedIn or portfolio URL', ok: Boolean(profile?.linkedin || profile?.portfolio) },
  ];
  const readyCount = readinessChecks.filter((c) => c.ok).length;

  return (
    <div className="space-y-6 pb-10">
      <SEO
        title="Profile & Resume Dossier | GoAxonAI"
        description="Manage your candidate profile attributes and base PDF resume for AI job matching and AxonApply."
        url="https://www.goaxonai.in/profile"
        noIndex={true}
      />

      {/* Top Identity Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-white/[0.07]">
        <div className="flex items-center gap-3.5 min-w-0">
          <div className="w-11 h-11 rounded-lg bg-[#151821] border border-white/[0.1] flex items-center justify-center text-base font-semibold text-[#F4F6FF] flex-shrink-0">
            {(profile?.name?.charAt(0) || profile?.email?.charAt(0) || 'U').toUpperCase()}
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-lg sm:text-xl font-semibold tracking-tight text-[#F4F6FF] truncate">
                {profile?.name || 'Candidate Profile'}
              </h1>
              <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-white/[0.05] border border-white/[0.08] text-[#CBD0DC]">
                {planLabel}
              </span>
            </div>
            <p className="text-xs text-[#8A8F98] truncate mt-0.5">
              {profile?.email}
              {profile?.createdAt && (
                <span className="text-[#5E636E]">
                  {' '}
                  · Joined{' '}
                  {new Date(profile.createdAt).toLocaleDateString('en-US', {
                    month: 'short',
                    year: 'numeric',
                  })}
                </span>
              )}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          {!editing ? (
            <button
              type="button"
              onClick={() => setEditing(true)}
              className="ws-btn-secondary py-1.5 px-3.5 text-xs"
            >
              <Edit3 className="w-3.5 h-3.5" />
              <span>Edit profile</span>
            </button>
          ) : (
            <>
              <button
                type="button"
                onClick={handleCancelEdit}
                disabled={saving}
                className="ws-btn-secondary py-1.5 px-3 text-xs"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSaveProfile}
                disabled={saving}
                className="ws-btn-contrast py-1.5 px-3.5 text-xs"
              >
                {saving ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Save className="w-3.5 h-3.5" />
                )}
                <span>Save changes</span>
              </button>
            </>
          )}
        </div>
      </div>

      {/* Asymmetric 7:5 Settings & Dossier Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left 7 Cols: Structured Candidate Record */}
        <div className="lg:col-span-7 ws-panel overflow-hidden divide-y divide-white/[0.07]">
          <div className="px-5 py-3.5 bg-[#0D0F14] flex items-center justify-between">
            <h2 className="text-xs font-semibold text-[#F4F6FF]">Candidate Record</h2>
            <span className="text-[11px] text-[#686D77]">
              {editing ? 'Editing attributes' : 'Used across AxonApply & AxonResume'}
            </span>
          </div>

          {editing ? (
            <div className="p-5 space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-medium text-[#AEB4C2] mb-1.5 block">
                    Full name *
                  </label>
                  <input
                    type="text"
                    name="name"
                    value={formData.name}
                    onChange={handleInputChange}
                    placeholder="Your full name"
                    className="ws-input"
                  />
                </div>

                <div>
                  <label className="text-xs font-medium text-[#AEB4C2] mb-1.5 block">
                    Phone number *
                  </label>
                  <input
                    type="tel"
                    name="phone"
                    value={formData.phone}
                    onChange={handleInputChange}
                    placeholder="+91 98765 43210"
                    className="ws-input"
                  />
                </div>

                <div>
                  <label className="text-xs font-medium text-[#AEB4C2] mb-1.5 block">City *</label>
                  <input
                    type="text"
                    name="city"
                    value={formData.city}
                    onChange={handleInputChange}
                    placeholder="Bengaluru, Hyderabad, Mumbai..."
                    className="ws-input"
                  />
                </div>

                <div>
                  <label className="text-xs font-medium text-[#AEB4C2] mb-1.5 block">Country</label>
                  <input
                    type="text"
                    name="country"
                    value={formData.country}
                    onChange={handleInputChange}
                    placeholder="India"
                    className="ws-input"
                  />
                </div>
              </div>

              <div className="pt-4 border-t border-white/[0.06] grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-medium text-[#AEB4C2] mb-1.5 block">
                    Current role title
                  </label>
                  <input
                    type="text"
                    name="currentTitle"
                    value={formData.currentTitle}
                    onChange={handleInputChange}
                    placeholder="Software Engineer"
                    className="ws-input"
                  />
                </div>

                <div>
                  <label className="text-xs font-medium text-[#AEB4C2] mb-1.5 block">
                    Current organization
                  </label>
                  <input
                    type="text"
                    name="currentCompany"
                    value={formData.currentCompany}
                    onChange={handleInputChange}
                    placeholder="Current employer"
                    className="ws-input"
                  />
                </div>

                <div>
                  <label className="text-xs font-medium text-[#AEB4C2] mb-1.5 block">
                    Years of experience
                  </label>
                  <input
                    type="number"
                    name="experienceYears"
                    value={formData.experienceYears}
                    onChange={handleInputChange}
                    placeholder="0–50"
                    min="0"
                    max="50"
                    className="ws-input"
                  />
                </div>
              </div>

              <div className="pt-4 border-t border-white/[0.06] grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-medium text-[#AEB4C2] mb-1.5 block">
                    LinkedIn URL
                  </label>
                  <input
                    type="url"
                    name="linkedin"
                    value={formData.linkedin}
                    onChange={handleInputChange}
                    placeholder="https://linkedin.com/in/handle"
                    className="ws-input"
                  />
                </div>

              {/* Country */}
              <div>
                <label className="text-dark-400 text-sm mb-1 block">Country</label>
                <input
                  type="text"
                  name="country"
                  value={formData.country}
                  onChange={handleInputChange}
                  placeholder="India"
                  className="input w-full"
                />
              </div>

              {/* Current Title */}
              <div>
                <label className="text-dark-400 text-sm mb-1 block">Current Job Title</label>
                <input
                  type="text"
                  name="currentTitle"
                  value={formData.currentTitle}
                  onChange={handleInputChange}
                  placeholder="Software Engineer, etc."
                  className="input w-full"
                />
              </div>

              {/* Current Company */}
              <div>
                <label className="text-dark-400 text-sm mb-1 block">Current Company</label>
                <input
                  type="text"
                  name="currentCompany"
                  value={formData.currentCompany}
                  onChange={handleInputChange}
                  placeholder="Your current employer"
                  className="input w-full"
                />
              </div>

              {/* Experience Years */}
              <div>
                <label className="text-dark-400 text-sm mb-1 block">Years of Experience</label>
                <input
                  type="number"
                  name="experienceYears"
                  value={formData.experienceYears}
                  onChange={handleInputChange}
                  placeholder="0-50"
                  min="0"
                  max="50"
                  className="input w-full"
                />
              </div>

              {/* LinkedIn */}
              <div>
                <label className="text-dark-400 text-sm mb-1 block">LinkedIn URL</label>
                <input
                  type="url"
                  name="linkedin"
                  value={formData.linkedin}
                  onChange={handleInputChange}
                  placeholder="https://linkedin.com/in/yourprofile"
                  className="input w-full"
                />
              </div>

              {/* Portfolio */}
              <div className="md:col-span-2">
                <label className="text-dark-400 text-sm mb-1 block">Portfolio URL</label>
                <input
                  type="url"
                  name="portfolio"
                  value={formData.portfolio}
                  onChange={handleInputChange}
                  placeholder="https://yourportfolio.com"
                  className="input w-full"
                />
              </div>

              {/* Contact & Personal */}
              <div className="md:col-span-2 border-t border-dark-700 pt-4 mt-2">
                <h3 className="text-white font-medium">Contact &amp; Personal</h3>
              </div>

              <div className="md:col-span-2">
                <label className="text-dark-400 text-sm mb-1 block">Address</label>
                <input
                  type="text"
                  name="address"
                  value={formData.address}
                  onChange={handleInputChange}
                  placeholder="Street address"
                  className="input w-full"
                />
              </div>

              <div>
                <label className="text-dark-400 text-sm mb-1 block">State</label>
                <input
                  type="text"
                  name="state"
                  value={formData.state}
                  onChange={handleInputChange}
                  placeholder="Karnataka, Maharashtra, etc."
                  className="input w-full"
                />
              </div>

              <div>
                <label className="text-dark-400 text-sm mb-1 block">Zip / Postal Code</label>
                <input
                  type="text"
                  name="zipCode"
                  value={formData.zipCode}
                  onChange={handleInputChange}
                  placeholder="560001"
                  className="input w-full"
                />
              </div>

              <div>
                <label className="text-dark-400 text-sm mb-1 block">Gender</label>
                <select
                  name="gender"
                  value={formData.gender}
                  onChange={handleInputChange}
                  className="input w-full"
                >
                  <option value="">Select</option>
                  <option value="Male">Male</option>
                  <option value="Female">Female</option>
                  <option value="Other">Other</option>
                  <option value="Prefer not to say">Prefer not to say</option>
                  {formData.gender &&
                    !['Male', 'Female', 'Other', 'Prefer not to say'].includes(formData.gender) && (
                      <option value={formData.gender}>{formData.gender}</option>
                    )}
                </select>
              </div>

              <div>
                <label className="text-dark-400 text-sm mb-1 block">Date of Birth</label>
                <input
                  type="date"
                  name="dateOfBirth"
                  value={formData.dateOfBirth}
                  onChange={handleInputChange}
                  className="input w-full"
                />
              </div>

              <div>
                <label className="text-dark-400 text-sm mb-1 block">Nationality</label>
                <input
                  type="text"
                  name="nationality"
                  value={formData.nationality}
                  onChange={handleInputChange}
                  placeholder="Indian"
                  className="input w-full"
                />
              </div>

              {/* Education */}
              <div className="md:col-span-2 border-t border-dark-700 pt-4 mt-2">
                <h3 className="text-white font-medium">Education</h3>
              </div>

              <div>
                <label className="text-dark-400 text-sm mb-1 block">Highest Education</label>
                <select
                  name="highestEducation"
                  value={formData.highestEducation}
                  onChange={handleInputChange}
                  className="input w-full"
                >
                  <option value="">Select</option>
                  <option value="High School">High School</option>
                  <option value="Diploma">Diploma</option>
                  <option value="Bachelors">Bachelors</option>
                  <option value="Masters">Masters</option>
                  <option value="PhD">PhD</option>
                  <option value="Other">Other</option>
                  {formData.highestEducation &&
                    !['High School', 'Diploma', 'Bachelors', 'Masters', 'PhD', 'Other'].includes(
                      formData.highestEducation
                    ) && (
                      <option value={formData.highestEducation}>{formData.highestEducation}</option>
                    )}
                </select>
              </div>

              <div>
                <label className="text-dark-400 text-sm mb-1 block">University / College</label>
                <input
                  type="text"
                  name="university"
                  value={formData.university}
                  onChange={handleInputChange}
                  placeholder="University name"
                  className="input w-full"
                />
              </div>

              <div>
                <label className="text-dark-400 text-sm mb-1 block">Graduation Year</label>
                <input
                  type="number"
                  name="graduationYear"
                  value={formData.graduationYear}
                  onChange={handleInputChange}
                  placeholder="2025"
                  min="1950"
                  max="2040"
                  className="input w-full"
                />
              </div>

              <div>
                <label className="text-dark-400 text-sm mb-1 block">Major / Field of Study</label>
                <input
                  type="text"
                  name="major"
                  value={formData.major}
                  onChange={handleInputChange}
                  placeholder="Computer Science"
                  className="input w-full"
                />
              </div>

              <div>
                <label className="text-dark-400 text-sm mb-1 block">GPA</label>
                <input
                  type="text"
                  name="gpa"
                  value={formData.gpa}
                  onChange={handleInputChange}
                  placeholder="8.5/10"
                  className="input w-full"
                />
              </div>

              {/* Work Details */}
              <div className="md:col-span-2 border-t border-dark-700 pt-4 mt-2">
                <h3 className="text-white font-medium">Work Details</h3>
              </div>

              <div>
                <label className="text-dark-400 text-sm mb-1 block">Notice Period</label>
                <input
                  type="text"
                  name="noticePeriod"
                  value={formData.noticePeriod}
                  onChange={handleInputChange}
                  placeholder="30 days, Immediate"
                  className="input w-full"
                />
              </div>

              <div>
                <label className="text-dark-400 text-sm mb-1 block">Expected Salary</label>
                <input
                  type="text"
                  name="expectedSalary"
                  value={formData.expectedSalary}
                  onChange={handleInputChange}
                  placeholder="6 LPA"
                  className="input w-full"
                />
              </div>

              <div>
                <label className="text-dark-400 text-sm mb-1 block">Current Salary</label>
                <input
                  type="text"
                  name="currentSalary"
                  value={formData.currentSalary}
                  onChange={handleInputChange}
                  placeholder="4 LPA"
                  className="input w-full"
                />
              </div>

              <div className="md:col-span-2">
                <label className="text-dark-400 text-sm mb-1 block">Skills</label>
                <textarea
                  name="skills"
                  value={formData.skills}
                  onChange={handleInputChange}
                  placeholder="React, Node.js, PostgreSQL"
                  rows={2}
                  className="input w-full"
                />
              </div>

              {/* Work Authorization & Preferences */}
              <div className="md:col-span-2 border-t border-dark-700 pt-4 mt-2">
                <h3 className="text-white font-medium">Work Authorization &amp; Preferences</h3>
              </div>

              <div>
                <label className="text-dark-400 text-sm mb-1 block">Work Authorization</label>
                <input
                  type="text"
                  name="workAuthorization"
                  value={formData.workAuthorization}
                  onChange={handleInputChange}
                  placeholder="Citizen, H1B, Work Permit"
                  className="input w-full"
                />
              </div>

              <div>
                <label className="text-dark-400 text-sm mb-1 block">Willing to Relocate</label>
                <select
                  name="willingToRelocate"
                  value={formData.willingToRelocate}
                  onChange={handleInputChange}
                  className="input w-full"
                >
                  <option value="">Not specified</option>
                  <option value="true">Yes</option>
                  <option value="false">No</option>
                </select>
              </div>

              <div>
                <label className="text-dark-400 text-sm mb-1 block">Remote Preference</label>
                <select
                  name="remotePreference"
                  value={formData.remotePreference}
                  onChange={handleInputChange}
                  className="input w-full"
                >
                  <option value="">Select</option>
                  <option value="Remote">Remote</option>
                  <option value="Onsite">Onsite</option>
                  <option value="Hybrid">Hybrid</option>
                  {formData.remotePreference &&
                    !['Remote', 'Onsite', 'Hybrid'].includes(formData.remotePreference) && (
                      <option value={formData.remotePreference}>{formData.remotePreference}</option>
                    )}
                </select>
              </div>

              <div>
                <label className="text-dark-400 text-sm mb-1 block">Preferred Locations</label>
                <input
                  type="text"
                  name="preferredLocations"
                  value={formData.preferredLocations}
                  onChange={handleInputChange}
                  placeholder="Bengaluru, Remote"
                  className="input w-full"
                />
              </div>

              <div>
                <label className="text-dark-400 text-sm mb-1 block">Preferred Roles</label>
                <input
                  type="text"
                  name="preferredRoles"
                  value={formData.preferredRoles}
                  onChange={handleInputChange}
                  placeholder="Frontend Developer, Full Stack Developer"
                  className="input w-full"
                />
              </div>

              {/* Links */}
              <div className="md:col-span-2 border-t border-dark-700 pt-4 mt-2">
                <h3 className="text-white font-medium">Links</h3>
              </div>

              <div>
                <label className="text-dark-400 text-sm mb-1 block">GitHub URL</label>
                <input
                  type="url"
                  name="github"
                  value={formData.github}
                  onChange={handleInputChange}
                  placeholder="https://github.com/yourprofile"
                  className="input w-full"
                />
              </div>

              <div>
                <label className="text-dark-400 text-sm mb-1 block">Twitter / X URL</label>
                <input
                  type="url"
                  name="twitter"
                  value={formData.twitter}
                  onChange={handleInputChange}
                  placeholder="https://x.com/yourhandle"
                  className="input w-full"
                />
              </div>

              <div className="md:col-span-2">
                <label className="text-dark-400 text-sm mb-1 block">Website URL</label>
                <input
                  type="url"
                  name="website"
                  value={formData.website}
                  onChange={handleInputChange}
                  placeholder="https://yourwebsite.com"
                  className="input w-full"
                />
              </div>
            </div>
          ) : (
            <div className="divide-y divide-white/[0.06]">
              {/* Group 1: Contact & Location */}
              <dl className="p-5 grid grid-cols-1 sm:grid-cols-2 gap-y-4 gap-x-6">
                <FieldItem label="Full name" value={profile?.name} />
                <FieldItem label="Email address" value={profile?.email} mono />
                <FieldItem label="Phone" value={profile?.phone} mono />
                <FieldItem
                  label="Location"
                  value={
                    profile?.city || profile?.country
                      ? [profile?.city, profile?.country].filter(Boolean).join(', ')
                      : null
                  }
                />
              </dl>

              {/* Group 2: Career Background */}
              <dl className="p-5 grid grid-cols-1 sm:grid-cols-2 gap-y-4 gap-x-6">
                <FieldItem label="Current title" value={profile?.currentTitle} />
                <FieldItem label="Organization" value={profile?.currentCompany} />
                <FieldItem
                  label="Total experience"
                  value={
                    profile?.experienceYears !== null && profile?.experienceYears !== undefined
                      ? `${profile.experienceYears} ${
                          profile.experienceYears === 1 ? 'year' : 'years'
                        }`
                      : null
                  }
                />
                <FieldItem
                  label="Plan entitlement"
                  value={
                    profile?.expiresAt
                      ? `${planLabel} · Valid until ${new Date(
                          profile.expiresAt
                        ).toLocaleDateString()}`
                      : planLabel
                  }
                />
              </dl>

              {/* Phone */}
              <div className="flex items-center gap-3">
                <Phone className="w-4 h-4 text-dark-500" />
                <div>
                  <label className="text-dark-500 text-xs">Phone</label>
                  <p className="text-white">{profile?.phone || <span className="text-dark-500">Not set</span>}</p>
                </div>
              </div>

              {/* Location */}
              <div className="flex items-center gap-3">
                <MapPin className="w-4 h-4 text-dark-500" />
                <div>
                  <label className="text-dark-500 text-xs">Location</label>
                  <p className="text-white">
                    {profile?.city || profile?.country 
                      ? `${profile?.city || ''}${profile?.city && profile?.country ? ', ' : ''}${profile?.country || ''}`
                      : <span className="text-dark-500">Not set</span>
                    }
                  </p>
                </div>
              </div>

              {/* Current Role */}
              <div className="flex items-center gap-3">
                <Briefcase className="w-4 h-4 text-dark-500" />
                <div>
                  <label className="text-dark-500 text-xs">Current Role</label>
                  <p className="text-white">
                    {profile?.currentTitle || profile?.currentCompany
                      ? `${profile?.currentTitle || ''}${profile?.currentTitle && profile?.currentCompany ? ' at ' : ''}${profile?.currentCompany || ''}`
                      : <span className="text-dark-500">Not set</span>
                    }
                  </p>
                </div>
              </div>

              {/* Experience */}
              <div className="flex items-center gap-3">
                <Building className="w-4 h-4 text-dark-500" />
                <div>
                  <label className="text-dark-500 text-xs">Experience</label>
                  <p className="text-white">
                    {profile?.experienceYears !== null && profile?.experienceYears !== undefined
                      ? `${profile.experienceYears} year${profile.experienceYears !== 1 ? 's' : ''}`
                      : <span className="text-dark-500">Not set</span>
                    }
                  </p>
                </div>
              </div>

              {/* Links */}
              {(profile?.linkedin || profile?.portfolio || profile?.github || profile?.twitter || profile?.website) && (
                <div className="flex items-center gap-3">
                  <LinkIcon className="w-4 h-4 text-dark-500" />
                  <div className="flex flex-wrap gap-4">
                    {profile?.linkedin && (
                      <a
                        href={safeUrl(profile.linkedin)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#0C0E13] border border-white/[0.08] hover:border-white/[0.18] text-xs text-[#E6E8F0] transition-colors"
                      >
                        <span>LinkedIn</span>
                        <ExternalLink className="w-3 h-3 text-[#8A8F98]" />
                      </a>
                    )}
                    {profile?.portfolio && (
                      <a
                        href={safeUrl(profile.portfolio)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#0C0E13] border border-white/[0.08] hover:border-white/[0.18] text-xs text-[#E6E8F0] transition-colors"
                      >
                        <span>Portfolio / GitHub</span>
                        <ExternalLink className="w-3 h-3 text-[#8A8F98]" />
                      </a>
                    )}
                    {profile?.github && (
                      <a href={safeUrl(profile.github)} target="_blank" rel="noopener noreferrer" className="text-primary-400 hover:text-primary-300 text-sm">
                        GitHub ↗
                      </a>
                    )}
                    {profile?.twitter && (
                      <a href={safeUrl(profile.twitter)} target="_blank" rel="noopener noreferrer" className="text-primary-400 hover:text-primary-300 text-sm">
                        Twitter / X ↗
                      </a>
                    )}
                    {profile?.website && (
                      <a href={safeUrl(profile.website)} target="_blank" rel="noopener noreferrer" className="text-primary-400 hover:text-primary-300 text-sm">
                        Website ↗
                      </a>
                    )}
                  </div>
                </div>
              )}

              {/* Additional Details */}
              {extendedDetails.length > 0 && (
                <div className="pt-2 border-t border-dark-700">
                  <label className="text-dark-500 text-xs">Additional Details</label>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-3 mt-2">
                    {extendedDetails.map((item) => (
                      <div key={item.label}>
                        <label className="text-dark-500 text-xs">{item.label}</label>
                        <p className="text-white text-sm break-words">{item.value}</p>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-[#5E636E]">
                    No LinkedIn or portfolio links configured.
                  </p>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Right 5 Cols: Base Resume Dossier & Readiness Rail */}
        <div className="lg:col-span-5 space-y-5">
          {/* Resume Upload Dossier */}
          <div className="ws-panel overflow-hidden">
            <div className="px-5 py-3.5 border-b border-white/[0.07] bg-[#0D0F14] flex items-center justify-between">
              <div className="flex items-center gap-2">
                <FileText className="w-4 h-4 text-[#6870FF]" />
                <h2 className="text-xs font-semibold text-[#F4F6FF]">Base Resume PDF</h2>
              </div>
              <button
                type="button"
                onClick={fetchProfile}
                className="p-1 rounded text-[#8A8F98] hover:text-white"
                title="Refresh resume state"
              >
                <RefreshCw className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="p-5 space-y-4">
              {profile?.hasResume ? (
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3 p-3 rounded-lg bg-[#0C0E13] border border-white/[0.08]">
                    <div className="space-y-0.5 min-w-0">
                      <div className="flex items-center gap-2 text-xs font-medium text-[#F4F6FF]">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                        <span>Resume indexed</span>
                      </div>
                      <p className="text-[11px] font-mono text-[#686D77]">
                        Updated{' '}
                        {profile.resumeUploadedAt
                          ? new Date(profile.resumeUploadedAt).toLocaleDateString()
                          : 'recently'}
                      </p>
                    </div>
                    <button
                      onClick={handleDeleteResume}
                      disabled={deleting}
                      className="p-1.5 text-[#686D77] hover:text-red-400 hover:bg-red-500/10 rounded transition-colors"
                      title="Remove resume"
                    >
                      {deleting ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Trash2 className="w-3.5 h-3.5" />
                      )}
                    </button>
                  </div>

                  {profile.resumeTextPreview && (
                    <div className="space-y-1.5">
                      <span className="text-[11px] text-[#686D77] block">Extracted text preview</span>
                      <div className="p-3 rounded-lg bg-[#090A0E] border border-white/[0.06] max-h-28 overflow-y-auto">
                        <p className="text-[11px] font-mono text-[#8A8F98] leading-relaxed">
                          {profile.resumeTextPreview}
                        </p>
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <div className="p-4 rounded-lg border border-dashed border-white/[0.12] bg-[#0C0E13] space-y-1">
                  <p className="text-xs font-medium text-[#E6E8F0]">No base resume attached</p>
                  <p className="text-xs text-[#8A8F98] leading-relaxed">
                    Attach a text-based PDF resume once to unlock automatic match percentages on job postings and AxonApply kit generation.
                  </p>
                </div>
              )}

              <div className="flex items-center gap-2">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".pdf"
                  onChange={handleFileSelect}
                  className="hidden"
                  id="resume-upload"
                />
                <label
                  htmlFor="resume-upload"
                  className={`ws-btn-primary w-full py-2 text-xs cursor-pointer ${
                    uploading ? 'opacity-50 pointer-events-none' : ''
                  }`}
                >
                  {uploading ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>Indexing PDF...</span>
                    </>
                  ) : (
                    <>
                      <Upload className="w-3.5 h-3.5" />
                      <span>{profile?.hasResume ? 'Replace PDF resume' : 'Attach PDF resume'}</span>
                    </>
                  )}
                </label>
              </div>

              <p className="text-[11px] text-[#686D77]">
                Accepted format: text-based PDF up to 2 MB.
              </p>
            </div>
          </div>

          {/* Co-Pilot Readiness Checklist */}
          <div className="ws-panel overflow-hidden">
            <div className="px-5 py-3.5 border-b border-white/[0.07] bg-[#0D0F14] flex items-center justify-between">
              <h3 className="text-xs font-semibold text-[#F4F6FF]">Auto-Fill Readiness</h3>
              <span className="text-xs font-mono text-[#8A8F98] tabular-nums">
                {readyCount}/{readinessChecks.length}
              </span>
            </div>

            <div className="p-4 space-y-2.5">
              {readinessChecks.map((item) => (
                <div key={item.label} className="flex items-center justify-between text-xs">
                  <span className={item.ok ? 'text-[#CBD0DC]' : 'text-[#686D77]'}>
                    {item.label}
                  </span>
                  {item.ok ? (
                    <span className="inline-flex items-center gap-1 text-emerald-400 text-[11px] font-medium">
                      <Check className="w-3 h-3" /> Ready
                    </span>
                  ) : (
                    <span className="text-[11px] text-[#686D77]">Missing</span>
                  )}
                </div>
              ))}

              {(profile?.plan === 'BASIC' || profile?.plan === 'BASIC_PLUS') && (
                <div className="pt-3 mt-3 border-t border-white/[0.06] flex items-center justify-between gap-2">
                  <span className="text-xs text-[#8A8F98]">Need higher AI evaluation quotas?</span>
                  <Link
                    to="/payment"
                    className="text-xs font-medium text-[#868DFF] hover:underline flex-shrink-0"
                  >
                    Compare plans
                  </Link>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Profile;
