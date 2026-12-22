import { useState, useRef } from 'react';
import {
  X,
  ArrowRight,
  ArrowLeft,
  CheckCircle2,
  Upload,
  FileText,
  Loader2,
  Zap,
} from 'lucide-react';
import toast from 'react-hot-toast';
import profileService from '../services/profileService';
import useAuthStore from '../hooks/useAuthStore';

const steps = [
  { id: 1, title: 'Resume' },
  { id: 2, title: 'Contact & Links' },
  { id: 3, title: 'Target Role' },
  { id: 4, title: 'Preferences' },
  { id: 5, title: 'Complete' },
];

function OnboardingWizard({ userName, onClose, onComplete }) {
  const { refreshUser } = useAuthStore();
  const fileInputRef = useRef(null);

  const [currentStep, setCurrentStep] = useState(1);
  const [uploadingResume, setUploadingResume] = useState(false);
  const [uploadedResumeName, setUploadedResumeName] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);

  const [data, setData] = useState({
    phone: '',
    city: '',
    linkedin: '',
    github: '',
    portfolio: '',
    website: '',
    skills: '',
    noticePeriod: '',
    targetRole: '',
    experienceLevel: 'FRESHER',
    preferredLocation: '',
    workMode: 'HYBRID',
    targetSalary: '',
  });

  const update = (patch) => setData((prev) => ({ ...prev, ...patch }));

  const handleResumeFile = async (file) => {
    if (!file) return;
    if (file.type !== 'application/pdf') {
      toast.error('Please upload a PDF file');
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      toast.error('Resume PDF must be under 2MB');
      return;
    }

    setUploadingResume(true);
    try {
      await profileService.uploadResume(file);
      setUploadedResumeName(file.name);
      await refreshUser();
      toast.success('Resume uploaded and indexed.');
    } catch (err) {
      toast.error(err?.response?.data?.message || err?.response?.data?.error || 'Failed to upload resume');
    } finally {
      setUploadingResume(false);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    const file = e.dataTransfer?.files?.[0];
    if (file) handleResumeFile(file);
  };

  const goNext = () => {
    if (currentStep < steps.length) setCurrentStep((s) => s + 1);
  };

  const goPrev = () => {
    if (currentStep > 1) setCurrentStep((s) => s - 1);
  };

  const finish = async (launchAxonApply = false) => {
    setSavingProfile(true);
    try {
      const profilePatch = {};
      if (data.phone.trim()) profilePatch.phone = data.phone.trim();
      if (data.city.trim()) profilePatch.city = data.city.trim();
      if (data.linkedin.trim()) profilePatch.linkedin = data.linkedin.trim();
      if (data.github.trim()) profilePatch.github = data.github.trim();
      if (data.portfolio.trim()) profilePatch.portfolio = data.portfolio.trim();
      if (data.website.trim()) profilePatch.website = data.website.trim();
      if (data.skills.trim()) profilePatch.skills = data.skills.trim();
      if (data.noticePeriod.trim()) profilePatch.noticePeriod = data.noticePeriod.trim();
      if (data.targetRole.trim()) profilePatch.preferredRoles = data.targetRole.trim();
      if (data.preferredLocation.trim()) profilePatch.preferredLocations = data.preferredLocation.trim();
      if (data.workMode) profilePatch.remotePreference = data.workMode;
      if (data.targetSalary.trim()) profilePatch.expectedSalary = data.targetSalary.trim();
      if (data.experienceLevel === 'FRESHER') profilePatch.experienceYears = 0;
      else if (data.experienceLevel === 'MID') profilePatch.experienceYears = 3;
      else if (data.experienceLevel === 'SENIOR') profilePatch.experienceYears = 6;

      if (Object.keys(profilePatch).length > 0) {
        await profileService.updateProfile(profilePatch);
        await refreshUser();
      }
    } catch (err) {
      toast.error(err?.response?.data?.error || 'Some profile details could not be saved.');
    } finally {
      setSavingProfile(false);
    }

    onComplete?.({ ...data, hasResume: Boolean(uploadedResumeName), launchAxonApply });
    if (launchAxonApply) {
      window.location.href = '/axon-apply';
    }
  };

  return (
    <div className="fixed inset-0 z-[70] bg-black/75 flex items-center justify-center p-4">
      <div className="w-full max-w-xl rounded-xl border border-white/[0.09] bg-[#101218] shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="px-6 pt-5 pb-4 border-b border-white/[0.07]">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-xs font-mono text-[#8A8F98]">
                Workspace setup · {currentStep}/{steps.length}
              </p>
              <h2 className="text-lg font-semibold text-[#F4F6FF] tracking-tight mt-0.5">
                Welcome{userName ? `, ${userName}` : ''}
              </h2>
              <p className="text-xs text-[#8A8F98] mt-0.5">
                Configure your base resume and profile details once for automated matching and form filling.
              </p>
            </div>
            <button
              onClick={onClose}
              className="p-1.5 rounded-md text-[#8A8F98] hover:text-white hover:bg-white/[0.05] transition-colors"
              aria-label="Close setup"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Segmented Step Bar */}
          <div className="mt-4 grid grid-cols-5 gap-1.5">
            {steps.map((step) => {
              const done = step.id < currentStep;
              const active = step.id === currentStep;
              return (
                <div key={step.id} className="space-y-1.5">
                  <div
                    className={`h-1 rounded-full transition-colors ${
                      done ? 'bg-[#6870FF]' : active ? 'bg-[#F4F6FF]' : 'bg-white/[0.08]'
                    }`}
                  />
                  <span
                    className={`block text-[11px] truncate ${
                      active ? 'text-[#F4F6FF] font-medium' : done ? 'text-[#AEB4C2]' : 'text-[#5E636E]'
                    }`}
                  >
                    {step.title}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Body */}
        <div className="px-6 py-6 min-h-[270px] max-h-[60vh] overflow-y-auto">
          {currentStep === 1 && (
            <div className="space-y-3">
              <div
                onDragOver={(e) => e.preventDefault()}
                onDrop={handleDrop}
                onClick={() => !uploadingResume && fileInputRef.current?.click()}
                className={`cursor-pointer rounded-lg border border-dashed p-8 text-center transition-colors ${
                  uploadedResumeName
                    ? 'border-emerald-500/40 bg-emerald-500/[0.06]'
                    : 'border-white/[0.14] bg-[#0C0E13] hover:border-[#6870FF]/60'
                }`}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="application/pdf,.pdf"
                  className="hidden"
                  onChange={(e) => handleResumeFile(e.target.files?.[0])}
                />

                {uploadingResume ? (
                  <div className="space-y-2">
                    <Loader2 className="w-7 h-7 text-[#6870FF] animate-spin mx-auto" />
                    <p className="text-xs font-medium text-[#F4F6FF]">Indexing resume text...</p>
                  </div>
                ) : uploadedResumeName ? (
                  <div className="space-y-1.5">
                    <CheckCircle2 className="w-7 h-7 text-emerald-400 mx-auto" />
                    <p className="text-sm font-medium text-[#F4F6FF]">Resume indexed</p>
                    <p className="text-xs text-[#AEB4C2] flex items-center justify-center gap-1.5">
                      <FileText className="w-3.5 h-3.5 text-emerald-400" />
                      {uploadedResumeName}
                    </p>
                    <p className="text-[11px] text-[#686D77]">Click to replace file</p>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <div className="w-10 h-10 rounded-lg bg-white/[0.04] border border-white/[0.08] flex items-center justify-center mx-auto">
                      <Upload className="w-4 h-4 text-[#AEB4C2]" />
                    </div>
                    <p className="text-sm font-medium text-[#F4F6FF]">
                      Drop your PDF resume here, or browse
                    </p>
                    <p className="text-xs text-[#8A8F98]">
                      Text-based PDF up to 2 MB · Powers fit scoring, cover letters, and form answers
                    </p>
                  </div>
                )}
              </div>
            </div>
          )}

          {currentStep === 2 && (
            <div className="grid sm:grid-cols-2 gap-3.5">
              <div>
                <label className="text-xs font-medium text-[#AEB4C2] mb-1.5 block">Phone</label>
                <input
                  type="tel"
                  value={data.phone}
                  onChange={(e) => update({ phone: e.target.value })}
                  placeholder="+91 98765 43210"
                  className="ws-input"
                />
              </div>
              <div>
                <label className="text-xs font-medium text-[#AEB4C2] mb-1.5 block">Current city</label>
                <input
                  type="text"
                  value={data.city}
                  onChange={(e) => update({ city: e.target.value })}
                  placeholder="Bengaluru"
                  className="ws-input"
                />
              </div>
              <div>
                <label className="text-xs font-medium text-[#AEB4C2] mb-1.5 block">LinkedIn</label>
                <input
                  type="url"
                  value={data.linkedin}
                  onChange={(e) => update({ linkedin: e.target.value })}
                  placeholder="https://linkedin.com/in/handle"
                  className="ws-input"
                />
              </div>
              <div>
                <label className="text-xs font-medium text-[#AEB4C2] mb-1.5 block">GitHub</label>
                <input
                  type="url"
                  value={data.github}
                  onChange={(e) => update({ github: e.target.value })}
                  placeholder="https://github.com/handle"
                  className="ws-input"
                />
              </div>
              <div>
                <label className="text-xs font-medium text-[#AEB4C2] mb-1.5 block">Portfolio</label>
                <input
                  type="url"
                  value={data.portfolio}
                  onChange={(e) => update({ portfolio: e.target.value })}
                  placeholder="https://portfolio.dev"
                  className="ws-input"
                />
              </div>
              <div>
                <label className="text-xs font-medium text-[#AEB4C2] mb-1.5 block">Website</label>
                <input
                  type="url"
                  value={data.website}
                  onChange={(e) => update({ website: e.target.value })}
                  placeholder="https://example.com"
                  className="ws-input"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="text-xs font-medium text-[#AEB4C2] mb-1.5 block">Core skills</label>
                <input
                  type="text"
                  value={data.skills}
                  onChange={(e) => update({ skills: e.target.value })}
                  placeholder="React, Node.js, TypeScript, PostgreSQL"
                  className="ws-input"
                />
              </div>
            </div>
          )}

          {currentStep === 3 && (
            <div className="space-y-4">
              <div>
                <label className="text-xs font-medium text-[#AEB4C2] mb-1.5 block">Target role</label>
                <input
                  value={data.targetRole}
                  onChange={(e) => update({ targetRole: e.target.value })}
                  placeholder="Full-Stack Engineer, Applied AI Engineer, Product Analyst"
                  className="ws-input"
                />
              </div>

              <div>
                <label className="text-xs font-medium text-[#AEB4C2] mb-1.5 block">Seniority band</label>
                <div className="grid sm:grid-cols-3 gap-2">
                  {[
                    { id: 'FRESHER', label: 'Entry (0–1 yr)' },
                    { id: 'MID', label: 'Mid-level (2–5 yrs)' },
                    { id: 'SENIOR', label: 'Senior (5+ yrs)' },
                  ].map((level) => (
                    <button
                      key={level.id}
                      type="button"
                      onClick={() => update({ experienceLevel: level.id })}
                      className={`py-2.5 px-3 rounded-lg border text-xs font-medium transition-colors ${
                        data.experienceLevel === level.id
                          ? 'border-[#6870FF] bg-[#6870FF]/15 text-[#F4F6FF]'
                          : 'border-white/[0.08] bg-[#0C0E13] text-[#8A8F98] hover:text-white'
                      }`}
                    >
                      {level.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {currentStep === 4 && (
            <div className="grid sm:grid-cols-2 gap-3.5">
              <div>
                <label className="text-xs font-medium text-[#AEB4C2] mb-1.5 block">Preferred locations</label>
                <input
                  value={data.preferredLocation}
                  onChange={(e) => update({ preferredLocation: e.target.value })}
                  placeholder="Bengaluru, Hyderabad, Remote"
                  className="ws-input"
                />
              </div>
              <div>
                <label className="text-xs font-medium text-[#AEB4C2] mb-1.5 block">Work arrangement</label>
                <select
                  value={data.workMode}
                  onChange={(e) => update({ workMode: e.target.value })}
                  className="ws-input"
                >
                  <option value="REMOTE">Remote</option>
                  <option value="HYBRID">Hybrid</option>
                  <option value="ONSITE">On-site</option>
                </select>
              </div>
              <div>
                <label className="text-xs font-medium text-[#AEB4C2] mb-1.5 block">Expected compensation</label>
                <input
                  value={data.targetSalary}
                  onChange={(e) => update({ targetSalary: e.target.value })}
                  placeholder="18 LPA"
                  className="ws-input"
                />
              </div>
              <div>
                <label className="text-xs font-medium text-[#AEB4C2] mb-1.5 block">Notice period</label>
                <input
                  value={data.noticePeriod}
                  onChange={(e) => update({ noticePeriod: e.target.value })}
                  placeholder="Immediate / 30 days"
                  className="ws-input"
                />
              </div>
            </div>
          )}

          {currentStep === 5 && (
            <div className="py-6 space-y-2">
              <div className="w-10 h-10 rounded-lg bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center">
                <CheckCircle2 className="w-5 h-5 text-emerald-400" />
              </div>
              <h3 className="text-base font-semibold text-[#F4F6FF] pt-1">Profile ready</h3>
              <p className="text-xs text-[#8A8F98] leading-relaxed max-w-md">
                {uploadedResumeName
                  ? `Your base resume (${uploadedResumeName}) and profile attributes are configured. You can start preparing application kits in AxonApply or browse the feed.`
                  : 'Your preferences are saved. You can attach a PDF resume anytime from Profile or AxonApply.'}
              </p>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-3.5 border-t border-white/[0.07] flex items-center justify-between bg-[#0C0E13]">
          <button
            type="button"
            onClick={goPrev}
            disabled={currentStep === 1}
            className="ws-btn-secondary text-xs py-1.5 px-3"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back
          </button>

          {currentStep < steps.length ? (
            <button type="button" onClick={goNext} className="ws-btn-primary text-xs py-2 px-4">
              <span>{currentStep === 1 && !uploadedResumeName ? 'Skip for now' : 'Continue'}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          ) : (
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={savingProfile}
                onClick={() => finish(false)}
                className="ws-btn-secondary text-xs py-2 px-3.5"
              >
                Go to Feed
              </button>
              <button
                type="button"
                disabled={savingProfile}
                onClick={() => finish(true)}
                className="ws-btn-contrast text-xs py-2 px-4"
              >
                {savingProfile ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Zap className="w-3.5 h-3.5" />}
                Open AxonApply
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default OnboardingWizard;
