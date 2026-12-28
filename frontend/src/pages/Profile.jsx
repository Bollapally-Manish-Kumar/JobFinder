/**
 * Profile Page - User profile management with resume upload
 */

import { safeUrl } from '../utils/safeUrl.js';
import { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import {
  User, Mail, Crown, Calendar, FileText, Upload, Trash2,
  Loader2, CheckCircle, AlertCircle, RefreshCw, Sparkles,
  Phone, MapPin, Briefcase, Building, Link as LinkIcon, Save, Edit3
} from 'lucide-react';
import toast from 'react-hot-toast';
import profileService from '../services/profileService';
import useAuthStore from '../hooks/useAuthStore';
import SEO from '../components/SEO';

// Plan display config
const PLAN_CONFIG = {
  BASIC: { label: 'Basic (Free)', color: 'text-dark-400', bg: 'bg-dark-700' },
  BASIC_PLUS: { label: 'Basic Plus', color: 'text-blue-400', bg: 'bg-blue-500/20' },
  AI: { label: 'AI Pro', color: 'text-purple-400', bg: 'bg-purple-500/20' },
  PRO_PLUS: { label: 'Pro Plus', color: 'text-orange-400', bg: 'bg-orange-500/20' },
  ULTIMATE: { label: 'Ultimate', color: 'text-emerald-400', bg: 'bg-emerald-500/20' }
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

function Profile() {
  const { user, refreshUser, updateUser } = useAuthStore();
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
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSaveProfile = async () => {
    setSaving(true);
    const previousProfile = profile;

    try {
      const payload = {
        ...formData,
        experienceYears: formData.experienceYears === '' ? '' : Number(formData.experienceYears)
      };

      const optimisticProfile = {
        ...profile,
        ...payload,
        experienceYears: payload.experienceYears === '' ? null : payload.experienceYears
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
      toast.success('Profile updated successfully!');
      await refreshUser?.();
    } catch (err) {
      setProfile(previousProfile);
      setFormData(buildFormData(previousProfile));
      console.error('Failed to update profile:', err);
      toast.error(err.response?.data?.message || err.response?.data?.error || 'Failed to update profile');
    } finally {
      setSaving(false);
    }
  };

  const handleCancelEdit = () => {
    // Reset form to current profile values
    setFormData(buildFormData(profile));
    setEditing(false);
  };

  const handleFileSelect = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Validate file type
    if (file.type !== 'application/pdf') {
      toast.error('Please upload a PDF file');
      return;
    }

    // Validate file size (2MB max)
    if (file.size > 2 * 1024 * 1024) {
      toast.error('File size must be less than 2MB');
      return;
    }

    setUploading(true);
    try {
      const result = await profileService.uploadResume(file);
      toast.success('Resume uploaded successfully!');

      // Update local profile state
      setProfile(prev => ({
        ...prev,
        hasResume: true,
        resumeUploadedAt: result.resumeUploadedAt,
        resumeTextPreview: result.preview
      }));

      // Refresh user data
      refreshUser?.();
    } catch (err) {
      console.error('Upload failed:', err);
      toast.error(err.response?.data?.message || 'Failed to upload resume');
    } finally {
      setUploading(false);
      // Reset file input
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleDeleteResume = async () => {
    if (!window.confirm('Are you sure you want to delete your resume? This will disable AI job matching.')) {
      return;
    }

    setDeleting(true);
    try {
      await profileService.deleteResume();
      toast.success('Resume deleted');

      // Update local profile state
      setProfile(prev => ({
        ...prev,
        hasResume: false,
        resumeUploadedAt: null,
        resumeTextPreview: null
      }));
    } catch (err) {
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
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="w-8 h-8 text-primary-500 animate-spin" />
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto">
      <SEO
        title="My Profile | GoAxonAI"
        description="Manage your GoAxonAI profile and resume for AI job matching."
        url="https://www.goaxonai.in/profile"
        noIndex={true}
      />

      {/* Header */}
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-white flex items-center gap-2">
          <User className="w-7 h-7 text-primary-500" />
          My Profile
        </h1>
        <p className="text-dark-400 mt-1">
          Manage your account and resume for AI job matching
        </p>
      </div>

      <div className="space-y-6">
        {/* Account Info Card */}
        <div className="card p-4 md:p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-white flex items-center gap-2">
              <User className="w-5 h-5 text-primary-500" />
              Profile Information
            </h2>
            {!editing ? (
              <button
                onClick={() => setEditing(true)}
                className="btn-secondary text-sm flex items-center gap-2"
              >
                <Edit3 className="w-4 h-4" />
                Edit
              </button>
            ) : (
              <div className="flex gap-2">
                <button
                  onClick={handleCancelEdit}
                  className="btn-secondary text-sm"
                  disabled={saving}
                >
                  Cancel
                </button>
                <button
                  onClick={handleSaveProfile}
                  className="btn-primary text-sm flex items-center gap-2"
                  disabled={saving}
                >
                  {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                  Save
                </button>
              </div>
            )}
          </div>

          {editing ? (
            /* Editing Mode */
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Name */}
              <div>
                <label className="text-dark-400 text-sm mb-1 block">Full Name *</label>
                <input
                  type="text"
                  name="name"
                  value={formData.name}
                  onChange={handleInputChange}
                  placeholder="Your full name"
                  className="input w-full"
                />
              </div>

              {/* Phone */}
              <div>
                <label className="text-dark-400 text-sm mb-1 block">Phone *</label>
                <input
                  type="tel"
                  name="phone"
                  value={formData.phone}
                  onChange={handleInputChange}
                  placeholder="+91 98765 43210"
                  className="input w-full"
                />
              </div>

              {/* City */}
              <div>
                <label className="text-dark-400 text-sm mb-1 block">City *</label>
                <input
                  type="text"
                  name="city"
                  value={formData.city}
                  onChange={handleInputChange}
                  placeholder="Mumbai, Delhi, etc."
                  className="input w-full"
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
            /* View Mode */
            <div className="space-y-4">
              {/* Name */}
              <div className="flex items-center gap-3">
                <User className="w-4 h-4 text-dark-500" />
                <div>
                  <label className="text-dark-500 text-xs">Name</label>
                  <p className="text-white">{profile?.name || <span className="text-dark-500">Not set</span>}</p>
                </div>
              </div>

              {/* Email */}
              <div className="flex items-center gap-3">
                <Mail className="w-4 h-4 text-dark-500" />
                <div>
                  <label className="text-dark-500 text-xs">Email</label>
                  <p className="text-white">{profile?.email}</p>
                </div>
              </div>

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
                      <a href={safeUrl(profile.linkedin)} target="_blank" rel="noopener noreferrer" className="text-primary-400 hover:text-primary-300 text-sm">
                        LinkedIn ↗
                      </a>
                    )}
                    {profile?.portfolio && (
                      <a href={safeUrl(profile.portfolio)} target="_blank" rel="noopener noreferrer" className="text-primary-400 hover:text-primary-300 text-sm">
                        Portfolio ↗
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
                </div>
              )}

              {/* Plan */}
              <div className="pt-2 border-t border-dark-700">
                <label className="text-dark-500 text-xs">Subscription</label>
                <div className="flex items-center gap-3 mt-1">
                  <span className={`px-3 py-1 rounded-full text-sm font-medium ${planConfig.bg} ${planConfig.color}`}>
                    {planConfig.label}
                  </span>
                  {profile?.expiresAt && (
                    <span className="text-dark-400 text-sm flex items-center gap-1">
                      <Calendar className="w-4 h-4" />
                      Expires: {new Date(profile.expiresAt).toLocaleDateString()}
                    </span>
                  )}
                  {profile?.plan === 'BASIC' && (
                    <Link to="/payment" className="text-primary-400 text-sm hover:text-primary-300">
                      Upgrade →
                    </Link>
                  )}
                </div>
              </div>

              {/* Member since */}
              <div>
                <label className="text-dark-500 text-xs">Member Since</label>
                <p className="text-white text-sm">
                  {profile?.createdAt ? new Date(profile.createdAt).toLocaleDateString('en-US', {
                    year: 'numeric',
                    month: 'long',
                    day: 'numeric'
                  }) : 'N/A'}
                </p>
              </div>
            </div>
          )}

          {/* AxonApply tip */}
          {!editing && (!profile?.phone || !profile?.city || !profile?.name) && (
            <div className="mt-4 p-3 bg-orange-500/10 border border-orange-500/30 rounded-lg">
              <p className="text-orange-400 text-sm flex items-center gap-2">
                <AlertCircle className="w-4 h-4 flex-shrink-0" />
                Complete your profile to use AxonApply™ auto-fill on job applications.
              </p>
            </div>
          )}
        </div>

        {/* Resume Upload Card */}
        <div className="card p-4 md:p-6">
          <h2 className="text-lg font-semibold text-white mb-2 flex items-center gap-2">
            <FileText className="w-5 h-5 text-primary-500" />
            Resume for AI Job Matching
          </h2>
          <p className="text-dark-400 text-sm mb-4">
            Upload your resume once, and we'll use it to analyze your match with every job automatically.
          </p>

          {/* Current resume status */}
          {profile?.hasResume ? (
            <div className="bg-green-500/10 border border-green-500/30 rounded-lg p-4 mb-4">
              <div className="flex items-start justify-between">
                <div className="flex items-start gap-3">
                  <CheckCircle className="w-5 h-5 text-green-400 mt-0.5" />
                  <div>
                    <p className="text-green-400 font-medium">Resume Uploaded</p>
                    <p className="text-dark-400 text-sm mt-1">
                      Uploaded {profile.resumeUploadedAt ? new Date(profile.resumeUploadedAt).toLocaleDateString() : 'recently'}
                    </p>
                    {profile.resumeTextPreview && (
                      <p className="text-dark-500 text-xs mt-2 line-clamp-2">
                        {profile.resumeTextPreview}
                      </p>
                    )}
                  </div>
                </div>
                <button
                  onClick={handleDeleteResume}
                  disabled={deleting}
                  className="p-2 text-red-400 hover:bg-red-500/10 rounded-lg transition-colors"
                  title="Delete resume"
                >
                  {deleting ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Trash2 className="w-4 h-4" />
                  )}
                </button>
              </div>
            </div>
          ) : (
            <div className="bg-dark-800 border border-dark-600 rounded-lg p-4 mb-4">
              <div className="flex items-start gap-3">
                <AlertCircle className="w-5 h-5 text-yellow-400 mt-0.5" />
                <div>
                  <p className="text-yellow-400 font-medium">No Resume Uploaded</p>
                  <p className="text-dark-400 text-sm mt-1">
                    Upload your resume to enable AI job match analysis
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Upload button */}
          <div className="flex gap-3">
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
              className={`btn-primary flex items-center gap-2 cursor-pointer ${uploading ? 'opacity-50 cursor-not-allowed' : ''}`}
            >
              {uploading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Uploading...
                </>
              ) : (
                <>
                  <Upload className="w-4 h-4" />
                  {profile?.hasResume ? 'Replace Resume' : 'Upload Resume'}
                </>
              )}
            </label>
            <button
              onClick={fetchProfile}
              className="btn-secondary flex items-center gap-2"
              title="Refresh"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
          </div>

          {/* Requirements */}
          <div className="mt-4 text-dark-500 text-xs space-y-1">
            <p>• PDF format only</p>
            <p>• Maximum file size: 2MB</p>
            <p>• Must be text-based (not scanned image)</p>
          </div>
        </div>

        {/* AI Features Info */}
        {profile?.plan === 'BASIC' || profile?.plan === 'BASIC_PLUS' ? (
          <div className="card p-4 md:p-6 bg-gradient-to-br from-purple-500/10 to-primary-500/10 border-purple-500/30">
            <div className="flex items-start gap-4">
              <div className="w-12 h-12 rounded-xl bg-purple-500/20 flex items-center justify-center flex-shrink-0">
                <Sparkles className="w-6 h-6 text-purple-400" />
              </div>
              <div>
                <h3 className="text-lg font-semibold text-white mb-1">
                  Unlock AI Job Matching
                </h3>
                <p className="text-dark-300 text-sm mb-3">
                  Upgrade to AI Plan (₹20) to see how well your resume matches each job listing.
                  Get personalized skill gap analysis and recommendations.
                </p>
                <Link to="/payment" className="btn-primary inline-flex items-center gap-2">
                  <Crown className="w-4 h-4" />
                  Upgrade Now
                </Link>
              </div>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}

export default Profile;
