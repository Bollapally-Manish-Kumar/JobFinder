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

  const [formData, setFormData] = useState({
    name: '',
    phone: '',
    city: '',
    country: 'India',
    linkedin: '',
    portfolio: '',
    experienceYears: '',
    currentCompany: '',
    currentTitle: '',
  });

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

                <div>
                  <label className="text-xs font-medium text-[#AEB4C2] mb-1.5 block">
                    Portfolio / GitHub URL
                  </label>
                  <input
                    type="url"
                    name="portfolio"
                    value={formData.portfolio}
                    onChange={handleInputChange}
                    placeholder="https://github.com/handle"
                    className="ws-input"
                  />
                </div>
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

              {/* Group 3: External Profiles */}
              <div className="p-5 space-y-2.5">
                <span className="text-[11px] font-medium text-[#686D77] block">
                  External profiles
                </span>
                {profile?.linkedin || profile?.portfolio ? (
                  <div className="flex flex-wrap items-center gap-3">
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
