/**
 * SavedJobs Page — Curated Shortlist Ledger
 */

import { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  Bookmark,
  Trash2,
  RefreshCw,
  Search,
  ExternalLink,
  LayoutGrid,
  List,
  MapPin,
  Globe,
  X,
} from 'lucide-react';
import toast from 'react-hot-toast';
import JobCard from '../components/JobCard';
import JobDetailModal from '../components/JobDetailModal';
import jobService from '../services/jobService';
import SEO from '../components/SEO';
import { safeUrl } from '../utils/safeUrl';

function SavedJobs() {
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedJob, setSelectedJob] = useState(null);
  const [viewMode, setViewMode] = useState('table'); // 'table' | 'grid'
  const [query, setQuery] = useState('');
  const [modeFilter, setModeFilter] = useState('ALL'); // 'ALL' | 'REMOTE' | 'INDIA'

  const fetchSavedJobs = async () => {
    setLoading(true);
    try {
      const data = await jobService.getSavedJobs();
      setJobs(data.jobs || []);
    } catch {
      toast.error('Failed to fetch saved shortlist');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSavedJobs();
  }, []);

  const handleUnsave = async (jobId) => {
    try {
      await jobService.unsaveJob(jobId);
      setJobs((prev) => prev.filter((job) => job.id !== jobId));
      toast.success('Removed from shortlist');
    } catch {
      toast.error('Failed to remove role');
    }
  };

  const filteredJobs = useMemo(() => {
    return jobs.filter((job) => {
      if (modeFilter === 'REMOTE' && !job.isRemote) return false;
      if (modeFilter === 'INDIA' && !job.isIndiaEligible) return false;
      if (query.trim()) {
        const q = query.toLowerCase();
        const text = `${job.title || ''} ${job.company || ''} ${job.location || ''} ${job.source || ''}`.toLowerCase();
        if (!text.includes(q)) return false;
      }
      return true;
    });
  }, [jobs, query, modeFilter]);

  return (
    <div className="space-y-5 pb-10">
      <SEO
        title="Saved Shortlist | GoAxonAI"
        description="Review, filter, and inspect your shortlisted job opportunities."
        keywords="saved jobs, bookmarked jobs, job tracker"
        url="https://www.goaxonai.in/saved-jobs"
        noIndex={true}
      />

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 pb-3 border-b border-white/[0.07]">
        <div>
          <div className="flex items-baseline gap-3">
            <h1 className="text-xl sm:text-2xl font-semibold tracking-tight text-[#F4F6FF]">
              Saved Shortlist
            </h1>
            <span className="text-xs font-mono text-[#8A8F98] tabular-nums">
              {jobs.length} {jobs.length === 1 ? 'role' : 'roles'}
            </span>
          </div>
          <p className="text-xs sm:text-sm text-[#8A8F98] mt-0.5">
            Bookmarked postings ready for fit inspection, tailored resumes, or portal submission.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="inline-flex items-center bg-[#101218] p-0.5 rounded-lg border border-white/[0.08]">
            <button
              type="button"
              onClick={() => setViewMode('table')}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium transition-colors ${
                viewMode === 'table'
                  ? 'bg-white/[0.09] text-[#F4F6FF]'
                  : 'text-[#8A8F98] hover:text-[#E6E8F0]'
              }`}
            >
              <List className="w-3.5 h-3.5" />
              <span>Ledger</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium transition-colors ${
                viewMode === 'grid'
                  ? 'bg-white/[0.09] text-[#F4F6FF]'
                  : 'text-[#8A8F98] hover:text-[#E6E8F0]'
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5" />
              <span>Cards</span>
            </button>
          </div>

          <button
            onClick={fetchSavedJobs}
            className="ws-btn-secondary py-1.5 px-3 text-xs"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin text-[#6870FF]' : ''}`} />
            <span>Sync</span>
          </button>
        </div>
      </div>

      {/* Filter Toolbar (shown when user has saved items) */}
      {!loading && jobs.length > 0 && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-1.5">
            {[
              { id: 'ALL', label: 'All saved' },
              { id: 'REMOTE', label: 'Remote' },
              { id: 'INDIA', label: 'India eligible' },
            ].map((pill) => (
              <button
                key={pill.id}
                type="button"
                onClick={() => setModeFilter(pill.id)}
                className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors ${
                  modeFilter === pill.id
                    ? 'bg-[#6870FF]/15 text-[#C9CEFF] border border-[#6870FF]/40'
                    : 'text-[#8A8F98] hover:text-[#F4F6FF] hover:bg-white/[0.04] border border-transparent'
                }`}
              >
                {pill.label}
              </button>
            ))}
          </div>

          <div className="relative sm:w-72">
            <Search className="w-3.5 h-3.5 text-[#686D77] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search shortlisted roles..."
              className="ws-input py-1.5 pl-8 pr-7 text-xs"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#686D77] hover:text-white"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>
      )}

      {/* Body */}
      {loading ? (
        <div className="ws-panel divide-y divide-white/[0.06]">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="p-4 flex items-center justify-between gap-4">
              <div className="space-y-2 flex-1">
                <div className="h-4 w-56 rounded skeleton" />
                <div className="h-3 w-40 rounded skeleton" />
              </div>
              <div className="h-7 w-24 rounded skeleton" />
            </div>
          ))}
        </div>
      ) : jobs.length === 0 ? (
        <div className="ws-panel py-16 px-6 text-center max-w-2xl">
          <div className="w-9 h-9 rounded-lg bg-white/[0.04] border border-white/[0.08] flex items-center justify-center mx-auto mb-3">
            <Bookmark className="w-4 h-4 text-[#8A8F98]" />
          </div>
          <h2 className="text-base font-semibold text-[#F4F6FF]">Your shortlist is empty</h2>
          <p className="text-xs sm:text-sm text-[#8A8F98] mt-1 max-w-md mx-auto leading-relaxed">
            Bookmark openings from the job feed or ecosystem map to compare requirements and prepare tailored application kits.
          </p>
          <div className="mt-5 flex items-center justify-center gap-2.5">
            <Link to="/dashboard" className="ws-btn-contrast text-xs py-2 px-4">
              Browse job feed
            </Link>
            <Link to="/job-map" className="ws-btn-secondary text-xs py-2 px-3.5">
              Open ecosystem map
            </Link>
          </div>
        </div>
      ) : filteredJobs.length === 0 ? (
        <div className="ws-panel py-12 px-6 text-center space-y-2">
          <p className="text-sm font-medium text-[#E6E8F0]">No shortlisted roles match this filter</p>
          <button
            type="button"
            onClick={() => {
              setQuery('');
              setModeFilter('ALL');
            }}
            className="ws-btn-secondary text-xs py-1.5 px-3"
          >
            Clear filter
          </button>
        </div>
      ) : viewMode === 'table' ? (
        /* Editorial Tabular Shortlist */
        <div className="ws-panel overflow-hidden">
          <div className="hidden md:grid md:grid-cols-12 gap-4 px-5 py-2.5 border-b border-white/[0.07] bg-[#0D0F14] text-[11px] font-medium text-[#686D77]">
            <div className="col-span-5">Role &amp; organization</div>
            <div className="col-span-3">Location &amp; terms</div>
            <div className="col-span-2">Saved</div>
            <div className="col-span-2 text-right">Actions</div>
          </div>

          <div className="divide-y divide-white/[0.06]">
            {filteredJobs.map((job) => (
              <div
                key={job.id}
                onClick={() => setSelectedJob(job)}
                className="px-5 py-3.5 grid grid-cols-1 md:grid-cols-12 gap-3 md:gap-4 items-center hover:bg-white/[0.02] transition-colors cursor-pointer"
              >
                {/* Role & Company */}
                <div className="md:col-span-5 flex items-start gap-3 min-w-0">
                  <div className="w-8 h-8 rounded-md bg-[#151821] border border-white/[0.08] flex items-center justify-center text-xs font-semibold text-[#CBD0DC] flex-shrink-0 mt-0.5">
                    {(job.company || 'G').charAt(0).toUpperCase()}
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-sm font-medium text-[#F4F6FF] truncate hover:text-[#868DFF] transition-colors">
                      {job.title}
                    </h3>
                    <div className="flex items-center gap-2 text-xs text-[#8A8F98] mt-0.5">
                      <span className="text-[#CBD0DC] font-medium truncate">{job.company}</span>
                      {job.source && (
                        <>
                          <span className="text-[#4A4E58]">·</span>
                          <span className="font-mono text-[11px] text-[#686D77] truncate">
                            {job.source}
                          </span>
                        </>
                      )}
                    </div>
                  </div>
                </div>

                {/* Location & Terms */}
                <div className="md:col-span-3 flex flex-wrap items-center gap-1.5 text-xs text-[#8A8F98]">
                  <span className="inline-flex items-center gap-1 truncate max-w-[170px]">
                    <MapPin className="w-3 h-3 text-[#686D77] flex-shrink-0" />
                    <span className="truncate">{job.location || 'Unspecified'}</span>
                  </span>
                  {job.isRemote && (
                    <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-white/[0.04] text-[11px] text-[#CBD0DC]">
                      <Globe className="w-2.5 h-2.5 text-[#6870FF]" /> Remote
                    </span>
                  )}
                  {job.salary && (
                    <span className="text-[11px] font-mono text-emerald-400 tabular-nums">
                      {job.salary}
                    </span>
                  )}
                </div>

                {/* Saved Date */}
                <div className="md:col-span-2 text-xs font-mono text-[#686D77] tabular-nums">
                  {job.savedAt
                    ? new Date(job.savedAt).toLocaleDateString('en-IN', {
                        day: '2-digit',
                        month: 'short',
                        year: 'numeric',
                      })
                    : 'Saved'}
                </div>

                {/* Actions */}
                <div
                  className="md:col-span-2 flex items-center md:justify-end gap-1.5"
                  onClick={(e) => e.stopPropagation()}
                >
                  <button
                    type="button"
                    onClick={() => setSelectedJob(job)}
                    className="px-2.5 py-1.5 rounded-md text-xs font-medium text-[#AEB4C2] hover:text-[#F4F6FF] hover:bg-white/[0.06] transition-colors"
                  >
                    Inspect
                  </button>
                  <a
                    href={safeUrl(job.url)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-white/[0.06] hover:bg-white/[0.12] text-xs font-medium text-[#F4F6FF] transition-colors"
                  >
                    <span>Apply</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                  <button
                    type="button"
                    onClick={() => handleUnsave(job.id)}
                    className="p-1.5 rounded-md text-[#686D77] hover:text-red-400 hover:bg-red-500/10 transition-colors"
                    title="Remove from shortlist"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : (
        /* Optional Card Grid View */
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredJobs.map((job) => (
            <JobCard
              key={job.id}
              job={job}
              onSave={handleUnsave}
              isSaved={true}
              onViewDetails={() => setSelectedJob(job)}
            />
          ))}
        </div>
      )}

      {selectedJob && (
        <JobDetailModal
          jobId={selectedJob.id}
          onClose={() => setSelectedJob(null)}
          onSaveToggle={(jobId, saved) => {
            if (!saved) {
              setJobs((prev) => prev.filter((job) => job.id !== jobId));
            }
          }}
          isSaved={true}
        />
      )}
    </div>
  );
}

export default SavedJobs;
