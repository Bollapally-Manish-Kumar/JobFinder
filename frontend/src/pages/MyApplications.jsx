/**
 * MyApplications Page — Application Pipeline Board & Co-Pilot Activity Ledger
 * Stages: Applied → Interview → Offer → Rejected
 */

import { safeUrl } from '../utils/safeUrl.js';
import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Clock,
  MessageSquare,
  ExternalLink,
  Trash2,
  Globe,
  Shield,
  Loader2,
} from 'lucide-react';
import api from '../services/api';
import toast from 'react-hot-toast';
import SEO from '../components/SEO';

const STATUS_CONFIG = {
  APPLIED: {
    label: 'Applied',
    dot: 'bg-[#6870FF]',
    text: 'text-[#C9CEFF]',
    pill: 'bg-[#6870FF]/12 border-[#6870FF]/35 text-[#C9CEFF]',
  },
  INTERVIEW: {
    label: 'Interview',
    dot: 'bg-amber-400',
    text: 'text-amber-300',
    pill: 'bg-amber-500/10 border-amber-500/30 text-amber-300',
  },
  OFFER: {
    label: 'Offer',
    dot: 'bg-emerald-400',
    text: 'text-emerald-300',
    pill: 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300',
  },
  REJECTED: {
    label: 'Closed',
    dot: 'bg-zinc-500',
    text: 'text-[#8A8F98]',
    pill: 'bg-white/[0.04] border-white/[0.1] text-[#AEB4C2]',
  },
};

function MyApplications() {
  const [applications, setApplications] = useState([]);
  const [stats, setStats] = useState({ total: 0, applied: 0, interview: 0, offer: 0, rejected: 0 });
  const [loading, setLoading] = useState(true);
  const [axonEvents, setAxonEvents] = useState([]);
  const [loadingAxonEvents, setLoadingAxonEvents] = useState(true);
  const [filter, setFilter] = useState('ALL');
  const [viewMode, setViewMode] = useState('KANBAN'); // 'KANBAN' | 'LIST' | 'LOG'
  const [editingNotes, setEditingNotes] = useState(null);
  const [noteText, setNoteText] = useState('');
  const [draggedAppId, setDraggedAppId] = useState(null);

  useEffect(() => {
    fetchApplications();
    fetchAxonApplyEvents();
  }, []);

  const fetchApplications = async () => {
    try {
      const response = await api.get('/applications');
      setApplications(response.data.applications || []);
      setStats(response.data.stats || { total: 0, applied: 0, interview: 0, offer: 0, rejected: 0 });
    } catch (error) {
      console.error('Error fetching applications:', error);
      toast.error('Failed to load applications');
    } finally {
      setLoading(false);
    }
  };

  const fetchAxonApplyEvents = async () => {
    try {
      const response = await api.get('/axon-apply/events?limit=50');
      setAxonEvents(response.data.events || []);
    } catch (error) {
      console.error('Error fetching AxonApply events:', error);
    } finally {
      setLoadingAxonEvents(false);
    }
  };

  const updateStatus = async (id, newStatus) => {
    try {
      await api.patch(`/applications/${id}`, { status: newStatus });
      toast.success(`Moved to ${STATUS_CONFIG[newStatus].label}`);
      fetchApplications();
    } catch (error) {
      console.error('Error updating status:', error);
      toast.error('Failed to update status');
    }
  };

  const deleteApplication = async (id) => {
    if (!confirm('Remove this application from your pipeline?')) return;

    try {
      await api.delete(`/applications/${id}`);
      toast.success('Application removed');
      fetchApplications();
    } catch (error) {
      console.error('Error deleting application:', error);
      toast.error('Failed to remove application');
    }
  };

  const saveNotes = async (id) => {
    try {
      await api.patch(`/applications/${id}`, { notes: noteText });
      toast.success('Notes saved');
      setEditingNotes(null);
      fetchApplications();
    } catch (error) {
      console.error('Error saving notes:', error);
      toast.error('Failed to save notes');
    }
  };

  const filteredApplications =
    filter === 'ALL' ? applications : applications.filter((app) => app.status === filter);

  const groupedApplications = Object.keys(STATUS_CONFIG).reduce((acc, status) => {
    acc[status] = filteredApplications.filter((app) => app.status === status);
    return acc;
  }, {});

  const handleDragStart = (appId) => {
    setDraggedAppId(appId);
  };

  const handleDropStatus = (nextStatus) => {
    if (!draggedAppId) return;
    const app = applications.find((item) => item.id === draggedAppId);
    if (app && app.status !== nextStatus) {
      updateStatus(draggedAppId, nextStatus);
    }
    setDraggedAppId(null);
  };

  const formatDate = (date) => {
    return new Date(date).toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
  };

  const formatDateTime = (date) => {
    return new Date(date).toLocaleString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[55vh]">
        <Loader2 className="w-6 h-6 text-[#6870FF] animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-5 pb-10">
      <SEO
        title="Application Pipeline | GoAxonAI"
        description="Track job applications across applied, interview, offer, and closed stages."
        keywords="job application tracker, application status, interview tracker, job search organizer"
        url="https://www.goaxonai.in/my-applications"
        noIndex={true}
      />

      {/* Header & View Mode Switcher */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 pb-3 border-b border-white/[0.07]">
        <div>
          <div className="flex items-baseline gap-3">
            <h1 className="text-xl sm:text-2xl font-semibold tracking-tight text-[#F4F6FF]">
              Application Pipeline
            </h1>
            <span className="text-xs font-mono text-[#8A8F98] tabular-nums">
              {stats.total} tracked
            </span>
          </div>
          <p className="text-xs sm:text-sm text-[#8A8F98] mt-0.5">
            Manage active applications across stages, record interview notes, and audit AxonApply submissions.
          </p>
        </div>

        <div className="inline-flex items-center bg-[#101218] p-0.5 rounded-lg border border-white/[0.08] self-start sm:self-auto">
          {[
            { id: 'KANBAN', label: 'Board' },
            { id: 'LIST', label: 'Ledger' },
            { id: 'LOG', label: `Co-Pilot Log (${axonEvents.length})` },
          ].map((mode) => (
            <button
              key={mode.id}
              type="button"
              onClick={() => setViewMode(mode.id)}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
                viewMode === mode.id
                  ? 'bg-white/[0.09] text-[#F4F6FF]'
                  : 'text-[#8A8F98] hover:text-[#E6E8F0]'
              }`}
            >
              {mode.label}
            </button>
          ))}
        </div>
      </div>

      {/* Horizontal Pipeline Funnel Strip */}
      <div className="ws-panel overflow-hidden grid grid-cols-2 sm:grid-cols-5 divide-y sm:divide-y-0 sm:divide-x divide-white/[0.07]">
        <button
          type="button"
          onClick={() => {
            setFilter('ALL');
            if (viewMode === 'LOG') setViewMode('KANBAN');
          }}
          className={`relative px-4 py-3.5 text-left transition-colors ${
            filter === 'ALL' && viewMode !== 'LOG'
              ? 'bg-white/[0.04]'
              : 'hover:bg-white/[0.02]'
          }`}
        >
          {filter === 'ALL' && viewMode !== 'LOG' && (
            <span className="absolute inset-x-0 bottom-0 h-[2px] bg-[#6870FF]" />
          )}
          <span className="text-xs text-[#8A8F98] block">All stages</span>
          <span className="text-xl font-semibold text-[#F4F6FF] tabular-nums mt-0.5 block">
            {stats.total}
          </span>
        </button>

        {Object.entries(STATUS_CONFIG).map(([status, config]) => {
          const isActive = filter === status && viewMode !== 'LOG';
          return (
            <button
              key={status}
              type="button"
              onClick={() => {
                setFilter(status);
                if (viewMode === 'LOG') setViewMode('KANBAN');
              }}
              className={`relative px-4 py-3.5 text-left transition-colors ${
                isActive ? 'bg-white/[0.04]' : 'hover:bg-white/[0.02]'
              }`}
            >
              {isActive && (
                <span className="absolute inset-x-0 bottom-0 h-[2px] bg-[#6870FF]" />
              )}
              <span className="inline-flex items-center gap-1.5 text-xs text-[#8A8F98]">
                <span className={`w-1.5 h-1.5 rounded-full ${config.dot}`} />
                {config.label}
              </span>
              <span className="text-xl font-semibold text-[#F4F6FF] tabular-nums mt-0.5 block">
                {stats[status.toLowerCase()] ?? 0}
              </span>
            </button>
          );
        })}
      </div>

      {/* ─── VIEW 3: AXONAPPLY CO-PILOT ACTIVITY LOG ─── */}
      {viewMode === 'LOG' ? (
        <div className="ws-panel overflow-hidden">
          <div className="px-5 py-3.5 border-b border-white/[0.07] bg-[#0D0F14] flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-semibold text-[#F4F6FF]">AxonApply Submission Ledger</h2>
              <p className="text-xs text-[#8A8F98]">
                Chronological audit log of kits prepared, skipped, or confirmed submitted.
              </p>
            </div>
            <span className="inline-flex items-center gap-1.5 text-xs text-[#8A8F98]">
              <Shield className="w-3.5 h-3.5 text-emerald-400" />
              User-confirmed submissions only
            </span>
          </div>

          {loadingAxonEvents ? (
            <div className="py-12 flex justify-center">
              <Loader2 className="w-5 h-5 text-[#6870FF] animate-spin" />
            </div>
          ) : axonEvents.length === 0 ? (
            <div className="py-14 px-6 text-center space-y-2">
              <p className="text-sm font-medium text-[#E6E8F0]">No AxonApply events logged yet</p>
              <p className="text-xs text-[#8A8F98]">
                Prepare and confirm an application kit in AxonApply to populate this audit trail.
              </p>
              <Link to="/axon-apply" className="ws-btn-secondary text-xs py-1.5 px-3.5 mt-2">
                Open AxonApply
              </Link>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full text-xs">
                <thead>
                  <tr className="text-[#686D77] border-b border-white/[0.07] bg-[#0E1016]">
                    <th className="text-left font-medium px-5 py-2.5">Role</th>
                    <th className="text-left font-medium px-4 py-2.5">Company</th>
                    <th className="text-left font-medium px-4 py-2.5">Portal</th>
                    <th className="text-left font-medium px-4 py-2.5">Resume version</th>
                    <th className="text-left font-medium px-4 py-2.5">Outcome</th>
                    <th className="text-right font-medium px-5 py-2.5">Timestamp</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.06]">
                  {axonEvents.map((event) => (
                    <tr key={event.id} className="hover:bg-white/[0.02]">
                      <td className="px-5 py-3 text-[#F4F6FF] font-medium max-w-[220px] truncate">
                        {event.jobTitle}
                      </td>
                      <td className="px-4 py-3 text-[#CBD0DC]">{event.company}</td>
                      <td className="px-4 py-3 text-[#8A8F98] font-mono text-[11px]">
                        {event.platform}
                      </td>
                      <td className="px-4 py-3 text-[#8A8F98] truncate max-w-[180px]">
                        {event.resumeVersion || 'Base resume'}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded font-mono text-[10px] border ${
                            event.status === 'APPLIED'
                              ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                              : event.status === 'SKIPPED'
                              ? 'bg-white/[0.04] border-white/[0.08] text-[#8A8F98]'
                              : 'bg-amber-500/10 border-amber-500/30 text-amber-300'
                          }`}
                        >
                          {event.status}
                        </span>
                      </td>
                      <td className="px-5 py-3 text-right text-[#686D77] font-mono tabular-nums">
                        {formatDateTime(event.appliedAt || event.updatedAt)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      ) : filteredApplications.length === 0 ? (
        /* Empty Pipeline State */
        <div className="ws-panel py-16 px-6 text-center max-w-2xl">
          <h2 className="text-base font-semibold text-[#F4F6FF]">
            {filter === 'ALL'
              ? 'No tracked applications yet'
              : `No applications in ${STATUS_CONFIG[filter]?.label || filter}`}
          </h2>
          <p className="text-xs sm:text-sm text-[#8A8F98] mt-1 max-w-md mx-auto leading-relaxed">
            {filter === 'ALL'
              ? 'Track applications directly from any card in the job feed or confirm submissions through AxonApply.'
              : 'Select "All stages" above or drag an existing application card into this stage.'}
          </p>
          <div className="mt-5 flex items-center justify-center gap-2.5">
            {filter !== 'ALL' ? (
              <button
                type="button"
                onClick={() => setFilter('ALL')}
                className="ws-btn-secondary text-xs py-2 px-3.5"
              >
                Show all stages
              </button>
            ) : (
              <>
                <Link to="/dashboard" className="ws-btn-contrast text-xs py-2 px-4">
                  Browse job feed
                </Link>
                <Link to="/axon-apply" className="ws-btn-secondary text-xs py-2 px-3.5">
                  Open AxonApply
                </Link>
              </>
            )}
          </div>
        </div>
      ) : viewMode === 'KANBAN' ? (
        /* ─── VIEW 1: ARCHITECTURAL KANBAN BOARD ─── */
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
            {Object.entries(STATUS_CONFIG).map(([status, config]) => {
              const items = groupedApplications[status] || [];

              return (
                <div
                  key={status}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={() => handleDropStatus(status)}
                  className={`rounded-xl border bg-[#0E1016] flex flex-col min-h-[440px] transition-colors ${
                    draggedAppId
                      ? 'border-dashed border-[#6870FF]/45'
                      : 'border-white/[0.07]'
                  }`}
                >
                  {/* Column Header */}
                  <div className="px-3.5 py-3 border-b border-white/[0.06] flex items-center justify-between bg-[#101218] rounded-t-xl">
                    <div className="inline-flex items-center gap-2">
                      <span className={`w-2 h-2 rounded-full ${config.dot}`} />
                      <h3 className="text-xs font-semibold text-[#F4F6FF]">{config.label}</h3>
                    </div>
                    <span className="text-[11px] font-mono text-[#686D77] tabular-nums">
                      {items.length}
                    </span>
                  </div>

                  {/* Column Tickets */}
                  <div className="p-2.5 space-y-2.5 flex-1">
                    {items.map((app) => (
                      <div
                        key={app.id}
                        draggable
                        onDragStart={() => handleDragStart(app.id)}
                        onDragEnd={() => setDraggedAppId(null)}
                        className="rounded-lg border border-white/[0.08] bg-[#13161F] hover:border-white/[0.16] p-3 cursor-grab active:cursor-grabbing transition-colors space-y-2.5"
                      >
                        <div>
                          <p className="text-[13px] font-medium text-[#F4F6FF] leading-snug line-clamp-2">
                            {app.job.title}
                          </p>
                          <p className="text-xs text-[#AEB4C2] mt-0.5 truncate">
                            {app.job.company}
                          </p>
                        </div>

                        <div className="flex items-center justify-between text-[11px] text-[#686D77]">
                          <span className="inline-flex items-center gap-1 tabular-nums">
                            <Clock className="w-3 h-3" />
                            {formatDate(app.appliedAt)}
                          </span>
                          {app.job.isRemote && (
                            <span className="inline-flex items-center gap-1 text-[#868DFF]">
                              <Globe className="w-3 h-3" />
                              Remote
                            </span>
                          )}
                        </div>

                        {app.notes && (
                          <div className="text-[11px] text-[#AEB4C2] bg-[#0C0E13] border border-white/[0.05] rounded px-2 py-1.5 line-clamp-2">
                            {app.notes}
                          </div>
                        )}

                        <div className="pt-2 border-t border-white/[0.06] flex items-center justify-between gap-1.5">
                          <select
                            value={app.status}
                            onChange={(e) => updateStatus(app.id, e.target.value)}
                            className="bg-[#0C0E13] border border-white/[0.08] rounded px-2 py-1 text-[11px] text-[#CBD0DC] focus:outline-none focus:border-[#6870FF]"
                          >
                            {Object.entries(STATUS_CONFIG).map(([stKey, stCfg]) => (
                              <option key={stKey} value={stKey} className="bg-[#101218]">
                                {stCfg.label}
                              </option>
                            ))}
                          </select>

                          <div className="flex items-center gap-1">
                            <a
                              href={safeUrl(app.job.url)}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="p-1.5 rounded text-[#8A8F98] hover:text-[#F4F6FF] hover:bg-white/[0.06] transition-colors"
                              title="Open posting"
                            >
                              <ExternalLink className="w-3.5 h-3.5" />
                            </a>
                            <button
                              onClick={() => deleteApplication(app.id)}
                              className="p-1.5 rounded text-[#686D77] hover:text-red-400 hover:bg-red-500/10 transition-colors"
                              title="Remove"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}

                    {items.length === 0 && (
                      <div className="text-[11px] text-[#5E636E] border border-dashed border-white/[0.06] rounded-lg py-6 px-3 text-center">
                        Drop cards into {config.label}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
        </div>
      ) : (
        /* ─── VIEW 2: STRUCTURED LIST LEDGER ─── */
        <div className="ws-panel overflow-hidden divide-y divide-white/[0.06]">
          {filteredApplications.map((app) => {
            const config = STATUS_CONFIG[app.status] || STATUS_CONFIG.APPLIED;

            return (
              <div key={app.id} className="p-4 sm:px-5 hover:bg-white/[0.015] transition-colors">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex items-center gap-2.5">
                      <span className={`w-2 h-2 rounded-full flex-shrink-0 ${config.dot}`} />
                      <h3 className="text-sm font-semibold text-[#F4F6FF] truncate">
                        {app.job.title}
                      </h3>
                    </div>
                    <div className="pl-4.5 flex flex-wrap items-center gap-2 text-xs text-[#8A8F98]">
                      <span className="text-[#CBD0DC] font-medium">{app.job.company}</span>
                      <span>·</span>
                      <span>{app.job.location}</span>
                      <span>·</span>
                      <span className="tabular-nums">Applied {formatDate(app.appliedAt)}</span>
                      {app.job.isRemote && (
                        <>
                          <span>·</span>
                          <span className="text-[#868DFF]">Remote</span>
                        </>
                      )}
                    </div>

                    {/* Inline Notes Editor */}
                    <div className="pl-4.5 pt-1">
                      {editingNotes === app.id ? (
                        <div className="space-y-2 max-w-xl mt-1">
                          <textarea
                            value={noteText}
                            onChange={(e) => setNoteText(e.target.value)}
                            placeholder="Record recruiter contact, interview rounds, or follow-up dates..."
                            className="ws-input h-20 text-xs"
                          />
                          <div className="flex gap-2">
                            <button
                              onClick={() => saveNotes(app.id)}
                              className="ws-btn-primary text-xs py-1 px-3"
                            >
                              Save note
                            </button>
                            <button
                              onClick={() => setEditingNotes(null)}
                              className="ws-btn-ghost text-xs"
                            >
                              Cancel
                            </button>
                          </div>
                        </div>
                      ) : app.notes ? (
                        <button
                          type="button"
                          onClick={() => {
                            setEditingNotes(app.id);
                            setNoteText(app.notes);
                          }}
                          className="mt-1 px-2.5 py-1.5 bg-[#0C0E13] border border-white/[0.07] rounded-md text-xs text-[#CBD0DC] hover:border-white/[0.15] inline-flex items-center gap-2 text-left"
                        >
                          <MessageSquare className="w-3 h-3 text-[#8A8F98] flex-shrink-0" />
                          <span>{app.notes}</span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            setEditingNotes(app.id);
                            setNoteText('');
                          }}
                          className="text-[11px] text-[#686D77] hover:text-[#AEB4C2] transition-colors"
                        >
                          + Add note
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Stage & Actions */}
                  <div className="flex items-center gap-2 self-end md:self-center">
                    <select
                      value={app.status}
                      onChange={(e) => updateStatus(app.id, e.target.value)}
                      className={`ws-input w-auto text-xs py-1.5 px-3 border ${config.pill}`}
                    >
                      {Object.entries(STATUS_CONFIG).map(([status, cfg]) => (
                        <option key={status} value={status} className="bg-[#101218] text-[#F4F6FF]">
                          {cfg.label}
                        </option>
                      ))}
                    </select>

                    <a
                      href={safeUrl(app.job.url)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="ws-btn-secondary p-2"
                      title="Open job posting"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>

                    <button
                      onClick={() => deleteApplication(app.id)}
                      className="ws-btn-secondary p-2 text-[#8A8F98] hover:text-red-400"
                      title="Remove application"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default MyApplications;
