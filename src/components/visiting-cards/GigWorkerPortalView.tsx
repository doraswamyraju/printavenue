'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { AuthUser } from '@/lib/auth';
import { GigLead } from '@/types/visitingCards';
import { VisitingCardRenderer } from './VisitingCardRenderer';
import {
  Briefcase,
  CheckCircle2,
  Upload,
  Send,
  Loader2,
  Clock,
  IndianRupee,
} from 'lucide-react';

interface Props {
  user: AuthUser;
}

export const GigWorkerPortalView: React.FC<Props> = ({ user }) => {
  const [leads, setLeads] = useState<GigLead[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<'open' | 'mine'>('open');
  const [selectedLead, setSelectedLead] = useState<GigLead | null>(null);

  const [proofFrontUrl, setProofFrontUrl] = useState('');
  const [proofBackUrl, setProofBackUrl] = useState('');
  const [proofNote, setProofNote] = useState('');
  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const fetchLeads = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/visiting-cards/gig-leads');
      const data = await res.json();
      if (data.leads) {
        setLeads(data.leads);
        setSelectedLead((prev) =>
          prev ? data.leads.find((l: GigLead) => l.id === prev.id) || data.leads[0] || null : data.leads[0] || null
        );
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchLeads();
  }, [fetchLeads]);

  const openLeads = leads.filter((l) => l.status === 'Open');
  const myLeads = leads.filter(
    (l) =>
      user.role === 'admin' ||
      user.role === 'superadmin' ||
      l.assignedWorkerEmail === user.email ||
      l.assignedWorkerId === user.id
  );
  const visibleLeads = tab === 'open' ? openLeads : myLeads;

  const totalEarned = myLeads
    .filter((l) => l.status === 'Approved')
    .reduce((acc, l) => acc + (l.workerPayoutInr || 0), 0);

  const handleClaim = async (leadId: string) => {
    setSubmitting(true);
    try {
      const res = await fetch('/api/visiting-cards/gig-leads', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          leadId,
          action: 'claim',
          workerId: user.id,
          workerName: user.name,
          workerEmail: user.email,
        }),
      });
      const data = await res.json();
      if (res.ok && data.lead) {
        await fetchLeads();
        setTab('mine');
        setSelectedLead(data.lead);
      } else {
        alert(data.error || 'Could not claim lead');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleUploadProofFile = async (
    file: File,
    setter: (u: string) => void
  ) => {
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      const res = await fetch('/api/upload', { method: 'POST', body: fd });
      const data = await res.json();
      if (res.ok && data.url) setter(data.url);
    } finally {
      setUploading(false);
    }
  };

  const handleSubmitProof = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedLead || !proofFrontUrl) {
      alert('Please upload at least the Front proof image.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch('/api/visiting-cards/gig-leads', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          leadId: selectedLead.id,
          action: 'submit_proof',
          workerName: user.name,
          proofFrontUrl,
          proofBackUrl: proofBackUrl || undefined,
          note: proofNote.trim() || undefined,
        }),
      });
      if (res.ok) {
        setProofFrontUrl('');
        setProofBackUrl('');
        setProofNote('');
        await fetchLeads();
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="p-6 sm:p-8 max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800 pb-5">
        <div>
          <span className="px-2.5 py-0.5 rounded-full bg-sky-500/15 text-sky-400 border border-sky-500/30 text-[10px] font-bold uppercase tracking-wider">
            Gig Worker Designer Network
          </span>
          <h2 className="text-2xl font-black text-white mt-1">
            Visiting Card Design Leads
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Claim broadcasted customer requests, upload print-ready front &amp; back designs, and earn per approved card.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="px-4 py-2 rounded-2xl bg-emerald-950/50 border border-emerald-700/40 text-xs">
            <span className="text-slate-400 block text-[10px]">Approved Earnings</span>
            <span className="text-base font-black text-emerald-400 flex items-center gap-0.5">
              <IndianRupee className="w-3.5 h-3.5" />
              {totalEarned}
            </span>
          </div>

          <div className="flex bg-slate-900 p-1 rounded-xl border border-slate-800 text-xs">
            <button
              type="button"
              onClick={() => setTab('open')}
              className={`px-3.5 py-2 rounded-lg font-bold transition ${
                tab === 'open' ? 'bg-rose-600 text-white' : 'text-slate-400'
              }`}
            >
              Open Leads ({openLeads.length})
            </button>
            <button
              type="button"
              onClick={() => setTab('mine')}
              className={`px-3.5 py-2 rounded-lg font-bold transition ${
                tab === 'mine' ? 'bg-rose-600 text-white' : 'text-slate-400'
              }`}
            >
              My Jobs ({myLeads.length})
            </button>
          </div>
        </div>
      </div>

      {loading ? (
        <div className="p-12 text-center text-xs text-slate-400 flex items-center justify-center gap-2">
          <Loader2 className="w-4 h-4 animate-spin text-rose-500" />
          Loading broadcast leads...
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left Lead List */}
          <div className="lg:col-span-5 space-y-3">
            {visibleLeads.length === 0 ? (
              <div className="p-8 text-center rounded-2xl bg-slate-900 border border-slate-800 text-xs text-slate-500">
                No {tab === 'open' ? 'open broadcast leads' : 'assigned jobs'} right now.
              </div>
            ) : (
              visibleLeads.map((lead) => (
                <div
                  key={lead.id}
                  onClick={() => setSelectedLead(lead)}
                  className={`p-4 rounded-2xl border cursor-pointer transition space-y-2 ${
                    selectedLead?.id === lead.id
                      ? 'bg-slate-800 border-sky-500 ring-1 ring-sky-500/40'
                      : 'bg-slate-900 border-slate-800 hover:bg-slate-800/70'
                  }`}
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-mono font-bold text-sky-400">{lead.id}</span>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-950 text-slate-200 border border-slate-700">
                      {lead.status}
                    </span>
                  </div>
                  <p className="font-bold text-sm text-white">
                    {lead.profile.fullName} &middot; {lead.profile.businessCategory}
                  </p>
                  <p className="text-[11px] text-slate-400 line-clamp-2">{lead.brief}</p>
                  <div className="flex items-center justify-between pt-1 border-t border-slate-800 text-[11px]">
                    <span className="text-slate-500 flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      {new Date(lead.createdAt).toLocaleDateString()}
                    </span>
                    <span className="font-black text-emerald-400">
                      Payout: ₹{lead.workerPayoutInr}
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Right Workspace */}
          <div className="lg:col-span-7">
            {selectedLead ? (
              <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 space-y-5 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-4">
                  <div>
                    <h3 className="text-base font-black text-white flex items-center gap-2">
                      <Briefcase className="w-4 h-4 text-sky-400" />
                      {selectedLead.id} · {selectedLead.baseMockupName}
                    </h3>
                    <p className="text-slate-400 mt-0.5">
                      Customer: <strong className="text-white">{selectedLead.customerName}</strong> ({selectedLead.profile.businessCategory})
                    </p>
                  </div>

                  {selectedLead.status === 'Open' && (
                    <button
                      type="button"
                      disabled={submitting}
                      onClick={() => handleClaim(selectedLead.id)}
                      className="px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-500 text-white font-bold flex items-center gap-1.5 shadow"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      <span>Claim Lead (Earn ₹{selectedLead.workerPayoutInr})</span>
                    </button>
                  )}
                </div>

                {/* Reference Mockup & Customer Info */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <span className="text-[10px] font-bold uppercase text-slate-400 block mb-1.5">
                      Customer Selected Base Mockup
                    </span>
                    <VisitingCardRenderer
                      design={selectedLead.baseDesign}
                      profile={selectedLead.profile}
                      side="front"
                      compact
                      className="rounded-xl"
                    />
                  </div>
                  <div className="p-3.5 rounded-2xl bg-slate-950 border border-slate-800 space-y-1">
                    <span className="text-[10px] font-bold uppercase text-rose-400 block mb-1">
                      Card Details &amp; Brief
                    </span>
                    <p className="text-white font-bold">{selectedLead.profile.fullName}</p>
                    <p className="text-slate-300">
                      {selectedLead.profile.designation} {selectedLead.profile.companyName ? `· ${selectedLead.profile.companyName}` : ''}
                    </p>
                    <p className="text-slate-400">{selectedLead.profile.phone}</p>
                    <p className="text-slate-400">{selectedLead.profile.cardEmail}</p>
                    <p className="text-slate-400">{selectedLead.profile.address}</p>
                    <p className="pt-2 border-t border-slate-800 text-amber-300 italic">
                      &ldquo;{selectedLead.brief}&rdquo;
                    </p>
                  </div>
                </div>

                {/* Upload Proof Form (when claimed or revision requested) */}
                {selectedLead.status !== 'Open' && selectedLead.status !== 'Approved' && (
                  <form
                    onSubmit={handleSubmitProof}
                    className="p-4 rounded-2xl bg-slate-950 border border-slate-800 space-y-3"
                  >
                    <span className="font-bold text-white block">
                      Upload Print-Ready Proof (1050×600 px PNG/JPG)
                    </span>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <label className="cursor-pointer p-3 rounded-xl border border-dashed border-slate-700 hover:border-sky-500 text-center bg-slate-900">
                        <Upload className="w-4 h-4 mx-auto text-sky-400 mb-1" />
                        <span className="font-bold text-white block">
                          {proofFrontUrl ? 'Front Proof Uploaded ✓' : 'Upload Front Side *'}
                        </span>
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) => {
                            const f = e.target.files?.[0];
                            if (f) handleUploadProofFile(f, setProofFrontUrl);
                          }}
                        />
                      </label>

                      <label className="cursor-pointer p-3 rounded-xl border border-dashed border-slate-700 hover:border-sky-500 text-center bg-slate-900">
                        <Upload className="w-4 h-4 mx-auto text-slate-400 mb-1" />
                        <span className="font-bold text-slate-200 block">
                          {proofBackUrl ? 'Back Proof Uploaded ✓' : 'Upload Back Side (Optional)'}
                        </span>
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) => {
                            const f = e.target.files?.[0];
                            if (f) handleUploadProofFile(f, setProofBackUrl);
                          }}
                        />
                      </label>
                    </div>

                    <input
                      type="text"
                      value={proofNote}
                      onChange={(e) => setProofNote(e.target.value)}
                      placeholder="Note to customer about this revision..."
                      className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-800 text-white"
                    />

                    <button
                      type="submit"
                      disabled={submitting || uploading || !proofFrontUrl}
                      className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 text-white font-bold flex items-center justify-center gap-2"
                    >
                      <Send className="w-3.5 h-3.5" />
                      <span>Submit Proof to Customer</span>
                    </button>
                  </form>
                )}

                {/* Messages */}
                <div className="p-3.5 rounded-2xl bg-slate-950 border border-slate-800 space-y-1.5 max-h-40 overflow-y-auto">
                  <span className="text-[10px] font-bold uppercase text-slate-500 block">
                    Activity Log
                  </span>
                  {selectedLead.messages.map((m, idx) => (
                    <p key={idx} className="text-[11px] text-slate-300">
                      <strong className="text-white">{m.senderName}: </strong>
                      {m.text}
                    </p>
                  ))}
                </div>
              </div>
            ) : (
              <div className="p-12 text-center rounded-3xl bg-slate-900 border border-slate-800 text-xs text-slate-500">
                Select a visiting card lead to inspect details.
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
