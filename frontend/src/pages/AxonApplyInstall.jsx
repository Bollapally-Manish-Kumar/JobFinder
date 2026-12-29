/**
 * AxonApply™ Browser Extension Setup Manual
 * Asymmetric two-column technical documentation layout
 */

import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Chrome,
  Download,
  ArrowLeft,
  Copy,
  Check,
  Shield,
  Terminal,
} from 'lucide-react';
import toast from 'react-hot-toast';
import SEO from '../components/SEO';

const INSTALL_STEPS = [
  {
    title: 'Download the unpacked extension archive',
    detail:
      'Save axonapply-extension.zip from the release card on this page to a permanent local directory.',
  },
  {
    title: 'Extract the archive',
    detail:
      'Unzip the archive into its own folder. Keep the extracted folder in place while the extension remains installed.',
  },
  {
    title: 'Open Chrome Extensions management',
    detail:
      'Open a new tab in Google Chrome, Brave, or Edge and navigate to the extensions URL below.',
    code: 'chrome://extensions',
  },
  {
    title: 'Enable Developer Mode',
    detail:
      'Toggle Developer mode on in the top-right corner of the browser extensions header.',
  },
  {
    title: 'Load the unpacked directory',
    detail:
      'Click Load unpacked and select the extracted axonapply-extension folder containing manifest.json.',
  },
  {
    title: 'Pair with your GoAxonAI workspace',
    detail:
      'Return to AxonApply and select Sync extension to transfer your verified profile fields into session memory.',
  },
];

function AxonApplyInstall() {
  const [copiedUrl, setCopiedUrl] = useState(false);

  const copyExtensionsUrl = () => {
    navigator.clipboard.writeText('chrome://extensions').then(() => {
      setCopiedUrl(true);
      toast.success('Copied chrome://extensions');
      setTimeout(() => setCopiedUrl(false), 1800);
    });
  };

  return (
    <div className="min-h-screen bg-[#0B0B0F] text-[#F4F6FF]">
      <SEO
        title="Install AxonApply™ Browser Extension | GoAxonAI"
        description="Install the client-side AxonApply browser extension via Chrome Developer Mode (Load Unpacked)."
        url="https://www.goaxonai.in/axonapply/install"
      />

      {/* Minimal Top Bar */}
      <header className="border-b border-white/[0.07] bg-[#0D0F14]">
        <div className="max-w-5xl mx-auto px-5 h-14 flex items-center justify-between">
          <div className="flex items-center gap-3 text-xs">
            <Link
              to="/axon-apply"
              className="inline-flex items-center gap-1.5 text-[#8A8F98] hover:text-[#F4F6FF] transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to AxonApply</span>
            </Link>
            <span className="text-[#4A4E58]">/</span>
            <span className="text-[#E6E8F0] font-medium">Extension Setup</span>
          </div>

          <Link to="/dashboard" className="text-xs text-[#8A8F98] hover:text-[#F4F6FF]">
            Workspace
          </Link>
        </div>
      </header>

      <div className="max-w-5xl mx-auto px-5 py-10 md:py-14">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
          {/* Left 5 Cols: Release Artifact & Specs */}
          <div className="lg:col-span-5 lg:sticky lg:top-8 space-y-5">
            <div className="space-y-2">
              <div className="inline-flex items-center gap-2 text-xs font-mono text-[#8A8F98]">
                <Chrome className="w-3.5 h-3.5 text-[#6870FF]" />
                <span>Manifest V3 · Unpacked Build</span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[#F4F6FF]">
                AxonApply Browser Extension
              </h1>
              <p className="text-sm text-[#8A8F98] leading-relaxed">
                Client-side form assistant that maps your GoAxonAI profile into external ATS portals without background servers or automated submission.
              </p>
            </div>

            <div className="ws-panel p-5 space-y-4">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-[#E6E8F0]">Release bundle</span>
                <span className="font-mono text-[#8A8F98]">axonapply-extension.zip</span>
              </div>

              <a
                href="/axonapply-extension.zip"
                download
                className="ws-btn-contrast w-full py-2.5 text-xs"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download extension archive (.zip)</span>
              </a>

              <div className="pt-3 border-t border-white/[0.06] space-y-2 text-[11px] text-[#8A8F98]">
                <div className="flex justify-between">
                  <span>Compatible browsers</span>
                  <span className="text-[#CBD0DC]">Chrome, Edge, Brave, Arc</span>
                </div>
                <div className="flex justify-between">
                  <span>Execution scope</span>
                  <span className="text-[#CBD0DC]">On-demand user trigger only</span>
                </div>
                <div className="flex justify-between">
                  <span>Token persistence</span>
                  <span className="text-[#CBD0DC]">Ephemeral session memory</span>
                </div>
              </div>
            </div>

            <div className="p-4 rounded-lg bg-[#101218] border border-white/[0.07] text-xs text-[#8A8F98] leading-relaxed">
              <span className="text-[#E6E8F0] font-medium block mb-1">
                Keep Developer Mode active
              </span>
              Chromium browsers require Developer Mode to remain enabled while running unpacked extensions outside the Chrome Web Store.
            </div>
          </div>

          {/* Right 7 Cols: Step-by-Step Timeline & Security Specification */}
          <div className="lg:col-span-7 space-y-8">
            <div>
              <h2 className="text-sm font-semibold text-[#F4F6FF] pb-3 border-b border-white/[0.07]">
                Installation procedure
              </h2>

              <ol className="divide-y divide-white/[0.06]">
                {INSTALL_STEPS.map((step, idx) => (
                  <li key={step.title} className="py-4 flex items-start gap-4">
                    <span className="w-6 h-6 rounded-md bg-[#141720] border border-white/[0.09] flex items-center justify-center text-xs font-mono text-[#AEB4C2] flex-shrink-0 mt-0.5">
                      {idx + 1}
                    </span>
                    <div className="space-y-1.5 min-w-0 flex-1">
                      <h3 className="text-sm font-medium text-[#F4F6FF]">{step.title}</h3>
                      <p className="text-xs text-[#8A8F98] leading-relaxed">{step.detail}</p>
                      {step.code && (
                        <div className="pt-1">
                          <button
                            type="button"
                            onClick={copyExtensionsUrl}
                            className="inline-flex items-center gap-2 px-3 py-1.5 rounded-md bg-[#101218] border border-white/[0.09] hover:border-white/[0.18] text-xs font-mono text-[#E6E8F0] transition-colors"
                          >
                            <Terminal className="w-3.5 h-3.5 text-[#6870FF]" />
                            <span>{step.code}</span>
                            {copiedUrl ? (
                              <Check className="w-3.5 h-3.5 text-emerald-400 ml-1" />
                            ) : (
                              <Copy className="w-3.5 h-3.5 text-[#8A8F98] ml-1" />
                            )}
                          </button>
                        </div>
                      )}
                    </div>
                  </li>
                ))}
              </ol>
            </div>

            {/* Governance & Security Table */}
            <div className="ws-panel overflow-hidden">
              <div className="px-4 py-3 border-b border-white/[0.07] flex items-center gap-2 bg-[#12151D]">
                <Shield className="w-4 h-4 text-emerald-400" />
                <h2 className="text-xs font-semibold text-[#F4F6FF]">
                  Security & compliance guarantees
                </h2>
              </div>

              <div className="grid sm:grid-cols-2 divide-y sm:divide-y-0 sm:divide-x divide-white/[0.07]">
                <div className="p-4 space-y-2.5">
                  <h3 className="text-xs font-medium text-[#E6E8F0]">Data & session isolation</h3>
                  <ul className="space-y-1.5 text-xs text-[#8A8F98] leading-relaxed">
                    <li>· Activates strictly when triggered on an active tab</li>
                    <li>· Zero third-party portal credentials read or stored</li>
                    <li>· Session tokens cleared automatically on browser close</li>
                  </ul>
                </div>

                <div className="p-4 space-y-2.5">
                  <h3 className="text-xs font-medium text-[#E6E8F0]">Portal compliance</h3>
                  <ul className="space-y-1.5 text-xs text-[#8A8F98] leading-relaxed">
                    <li>· Assisted field population only — never unattended scraping</li>
                    <li>· Never interacts with or bypasses CAPTCHA gates</li>
                    <li>· Final form submission always requires your explicit click</li>
                  </ul>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default AxonApplyInstall;
