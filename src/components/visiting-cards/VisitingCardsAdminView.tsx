'use client';

import React, { useState, useEffect, useCallback } from 'react';
import {
  AICreditAccount,
  DEFAULT_VC_PRICING,
  VISITING_CARD_CATEGORIES,
  VisitingCardMockup,
  VisitingCardPricingSettings,
} from '@/types/visitingCards';
import { VisitingCardRenderer } from './VisitingCardRenderer';
import {
  Coins,
  CheckCircle2,
  XCircle,
  Sliders,
  Plus,
  Trash2,
  Loader2,
  Sparkles,
} from 'lucide-react';

export const VisitingCardsAdminView: React.FC = () => {
  const [tab, setTab] = useState<'credits' | 'pricing' | 'mockups'>('credits');
  const [accounts, setAccounts] = useState<AICreditAccount[]>([]);
  const [pricing, setPricing] = useState<VisitingCardPricingSettings>(DEFAULT_VC_PRICING);
  const [mockups, setMockups] = useState<VisitingCardMockup[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // Manual credit grant
  const [grantEmail, setGrantEmail] = useState('');
  const [grantCredits, setGrantCredits] = useState(10);

  // Add custom mockup
  const [newName, setNewName] = useState('');
  const [newCategory, setNewCategory] = useState<string>(VISITING_CARD_CATEGORIES[1]);
  const [newBg, setNewBg] = useState('#0f172a');
  const [newAccent, setNewAccent] = useState('#f59e0b');
  const [newText, setNewText] = useState('#ffffff');

  const fetchAll = useCallback(async () => {
    setLoading(true);
    try {
      const [vcRes, credRes] = await Promise.all([
        fetch('/api/visiting-cards?all=true'),
        fetch('/api/visiting-cards/credits?all=true'),
      ]);
      const vcData = await vcRes.json();
      const credData = await credRes.json();
      if (vcData.pricing) setPricing(vcData.pricing);
      if (vcData.mockups) setMockups(vcData.mockups);
      if (credData.accounts) setAccounts(credData.accounts);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAll();
  }, [fetchAll]);

  const pendingRequests = accounts.flatMap((acc) =>
    acc.history
      .filter((h) => h.status === 'pending')
      .map((h) => ({ email: acc.email, tx: h }))
  );

  const handleReviewPurchase = async (
    email: string,
    txId: string,
    approve: boolean
  ) => {
    const res = await fetch('/api/visiting-cards/credits', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'review_purchase', email, txId, approve }),
    });
    if (res.ok) fetchAll();
  };

  const handleGrant = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!grantEmail.trim()) return;
    const res = await fetch('/api/visiting-cards/credits', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'admin_grant',
        email: grantEmail.trim(),
        credits: grantCredits,
      }),
    });
    if (res.ok) {
      setGrantEmail('');
      fetchAll();
    }
  };

  const handleSavePricing = async () => {
    setSaving(true);
    try {
      const res = await fetch('/api/visiting-cards', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'save_pricing', pricing }),
      });
      if (res.ok) alert('Visiting Card & AI Credit pricing updated!');
    } finally {
      setSaving(false);
    }
  };

  const handleCreateMockup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    const res = await fetch('/api/visiting-cards', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'save_mockup',
        mockup: {
          id: `vc_admin_${Date.now()}`,
          name: newName.trim(),
          category: newCategory,
          styleTag: 'Custom Studio',
          suitableFor:
            newCategory === 'Personal & Lifestyle' ? 'personal' : 'professional',
          design: {
            archetype: 'left-bar',
            bgColor: newBg,
            accentColor: newAccent,
            textColor: newText,
            mutedColor: newText === '#ffffff' ? '#cbd5e1' : '#475569',
            fontFamily: 'Montserrat, sans-serif',
            backBgColor: newBg,
            backTextColor: newText,
            overlayPattern: 'none',
            showLogo: true,
            showQr: true,
          },
          isActive: true,
        },
      }),
    });
    if (res.ok) {
      setNewName('');
      fetchAll();
    }
  };

  return (
    <div className="p-6 sm:p-8 max-w-7xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800 pb-5">
        <div>
          <span className="px-2.5 py-0.5 rounded-full bg-amber-500/15 text-amber-400 border border-amber-500/30 text-[10px] font-bold uppercase tracking-wider">
            Admin Control · Visiting Cards
          </span>
          <h2 className="text-2xl font-black text-white mt-1">
            AI Credits, Pricing &amp; Card Mockups
          </h2>
        </div>

        <div className="flex bg-slate-900 p-1 rounded-2xl border border-slate-800 text-xs">
          <button
            type="button"
            onClick={() => setTab('credits')}
            className={`px-4 py-2 rounded-xl font-bold flex items-center gap-1.5 ${
              tab === 'credits' ? 'bg-rose-600 text-white' : 'text-slate-400'
            }`}
          >
            <Coins className="w-4 h-4" />
            <span>AI Credits ({pendingRequests.length} Pending)</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('pricing')}
            className={`px-4 py-2 rounded-xl font-bold flex items-center gap-1.5 ${
              tab === 'pricing' ? 'bg-rose-600 text-white' : 'text-slate-400'
            }`}
          >
            <Sliders className="w-4 h-4" />
            <span>Pricing &amp; Packs</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('mockups')}
            className={`px-4 py-2 rounded-xl font-bold flex items-center gap-1.5 ${
              tab === 'mockups' ? 'bg-rose-600 text-white' : 'text-slate-400'
            }`}
          >
            <Sparkles className="w-4 h-4" />
            <span>Mockups ({mockups.length})</span>
          </button>
        </div>
      </div>

      {loading ? (
        <div className="p-12 text-center text-xs text-slate-400 flex items-center justify-center gap-2">
          <Loader2 className="w-4 h-4 animate-spin text-rose-500" />
          Loading...
        </div>
      ) : tab === 'credits' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 text-xs">
          <div className="lg:col-span-7 space-y-4">
            <h3 className="text-sm font-black text-white">
              Pending AI Credit Top-Up Proofs
            </h3>
            {pendingRequests.length === 0 ? (
              <div className="p-8 text-center rounded-2xl bg-slate-900 border border-slate-800 text-slate-500">
                No pending UPI credit purchase requests.
              </div>
            ) : (
              pendingRequests.map(({ email, tx }) => (
                <div
                  key={tx.id}
                  className="p-4 rounded-2xl bg-slate-900 border border-amber-500/30 flex items-center justify-between gap-4"
                >
                  <div className="flex items-center gap-3">
                    {tx.paymentScreenshotUrl && (
                      <a href={tx.paymentScreenshotUrl} target="_blank" rel="noreferrer">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={tx.paymentScreenshotUrl}
                          alt="UPI"
                          className="w-14 h-14 rounded-xl object-cover border border-slate-700"
                        />
                      </a>
                    )}
                    <div>
                      <p className="font-bold text-white">{email}</p>
                      <p className="text-amber-300 font-bold">
                        {tx.packName} · +{tx.credits} Credits (₹{tx.amountInr})
                      </p>
                      <p className="text-[10px] text-slate-400">
                        {new Date(tx.createdAt).toLocaleString()}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleReviewPurchase(email, tx.id, true)}
                      className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold flex items-center gap-1"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" /> Approve
                    </button>
                    <button
                      type="button"
                      onClick={() => handleReviewPurchase(email, tx.id, false)}
                      className="px-3 py-1.5 rounded-xl bg-rose-950 hover:bg-rose-900 text-rose-300 font-bold flex items-center gap-1"
                    >
                      <XCircle className="w-3.5 h-3.5" /> Reject
                    </button>
                  </div>
                </div>
              ))
            )}

            <h3 className="text-sm font-black text-white pt-4">
              Customer Credit Balances
            </h3>
            <div className="space-y-2">
              {accounts.map((acc) => (
                <div
                  key={acc.email}
                  className="p-3 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-between"
                >
                  <span className="font-mono text-slate-200">{acc.email}</span>
                  <span className="font-bold text-amber-400">
                    Balance: {acc.balance} (Used: {acc.totalUsed})
                  </span>
                </div>
              ))}
            </div>
          </div>

          <form
            onSubmit={handleGrant}
            className="lg:col-span-5 bg-slate-900 border border-slate-800 rounded-3xl p-5 space-y-4 h-fit"
          >
            <h3 className="text-sm font-black text-white">Grant AI Credits Manually</h3>
            <input
              type="email"
              required
              value={grantEmail}
              onChange={(e) => setGrantEmail(e.target.value)}
              placeholder="Customer email (e.g. user@printavenue.com)"
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white"
            />
            <input
              type="number"
              min={1}
              value={grantCredits}
              onChange={(e) => setGrantCredits(Number(e.target.value))}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white"
            />
            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black"
            >
              Add Credits to Customer Wallet
            </button>
          </form>
        </div>
      ) : tab === 'pricing' ? (
        <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 space-y-6 text-xs">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div>
              <label className="font-bold text-slate-300 block mb-1">
                Gig Support Fee (₹)
              </label>
              <input
                type="number"
                value={pricing.gigSupportFeeInr}
                onChange={(e) =>
                  setPricing({ ...pricing, gigSupportFeeInr: Number(e.target.value) })
                }
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white"
              />
            </div>
            <div>
              <label className="font-bold text-slate-300 block mb-1">
                Gig Worker Payout (₹)
              </label>
              <input
                type="number"
                value={pricing.gigWorkerPayoutInr}
                onChange={(e) =>
                  setPricing({ ...pricing, gigWorkerPayoutInr: Number(e.target.value) })
                }
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white"
              />
            </div>
            <div>
              <label className="font-bold text-slate-300 block mb-1">
                AI Style Edit Cost (Credits)
              </label>
              <input
                type="number"
                min={1}
                value={pricing.aiStyleEditCreditCost}
                onChange={(e) =>
                  setPricing({
                    ...pricing,
                    aiStyleEditCreditCost: Number(e.target.value),
                  })
                }
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white"
              />
            </div>
            <div>
              <label className="font-bold text-slate-300 block mb-1">
                AI Artwork Gen Cost (Credits)
              </label>
              <input
                type="number"
                min={1}
                value={pricing.aiArtworkCreditCost}
                onChange={(e) =>
                  setPricing({
                    ...pricing,
                    aiArtworkCreditCost: Number(e.target.value),
                  })
                }
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white"
              />
            </div>
          </div>

          <div className="space-y-2">
            <h4 className="font-bold text-amber-400">AI Credit Packs</h4>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {pricing.creditPacks.map((pack, idx) => (
                <div
                  key={pack.id}
                  className="p-3.5 rounded-2xl bg-slate-950 border border-slate-800 space-y-2"
                >
                  <p className="font-bold text-white">{pack.name}</p>
                  <div className="grid grid-cols-2 gap-2">
                    <label className="text-slate-400">
                      Credits
                      <input
                        type="number"
                        value={pack.credits}
                        onChange={(e) => {
                          const next = [...pricing.creditPacks];
                          next[idx] = { ...pack, credits: Number(e.target.value) };
                          setPricing({ ...pricing, creditPacks: next });
                        }}
                        className="w-full mt-1 px-2 py-1.5 rounded bg-slate-900 border border-slate-800 text-white"
                      />
                    </label>
                    <label className="text-slate-400">
                      Price (₹)
                      <input
                        type="number"
                        value={pack.priceInr}
                        onChange={(e) => {
                          const next = [...pricing.creditPacks];
                          next[idx] = { ...pack, priceInr: Number(e.target.value) };
                          setPricing({ ...pricing, creditPacks: next });
                        }}
                        className="w-full mt-1 px-2 py-1.5 rounded bg-slate-900 border border-slate-800 text-white"
                      />
                    </label>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <button
            type="button"
            disabled={saving}
            onClick={handleSavePricing}
            className="px-6 py-3 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold"
          >
            {saving ? 'Saving...' : 'Save Pricing Configuration'}
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 text-xs">
          <form
            onSubmit={handleCreateMockup}
            className="lg:col-span-4 bg-slate-900 border border-slate-800 rounded-3xl p-5 space-y-4 h-fit"
          >
            <h3 className="text-sm font-black text-white flex items-center gap-1.5">
              <Plus className="w-4 h-4 text-rose-500" />
              Add Custom Visiting Card Mockup
            </h3>
            <input
              type="text"
              required
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="Mockup Title"
              className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white"
            />
            <select
              value={newCategory}
              onChange={(e) => setNewCategory(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white"
            >
              {VISITING_CARD_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
            <div className="grid grid-cols-3 gap-2">
              <label className="text-slate-400">
                BG
                <input
                  type="color"
                  value={newBg}
                  onChange={(e) => setNewBg(e.target.value)}
                  className="w-full h-8 rounded mt-1"
                />
              </label>
              <label className="text-slate-400">
                Accent
                <input
                  type="color"
                  value={newAccent}
                  onChange={(e) => setNewAccent(e.target.value)}
                  className="w-full h-8 rounded mt-1"
                />
              </label>
              <label className="text-slate-400">
                Text
                <input
                  type="color"
                  value={newText}
                  onChange={(e) => setNewText(e.target.value)}
                  className="w-full h-8 rounded mt-1"
                />
              </label>
            </div>
            <VisitingCardRenderer
              design={{
                archetype: 'left-bar',
                bgColor: newBg,
                accentColor: newAccent,
                textColor: newText,
                mutedColor: '#94a3b8',
                fontFamily: 'Montserrat, sans-serif',
                backBgColor: newBg,
                backTextColor: newText,
              }}
              profile={{ fullName: 'Sample Preview', companyName: newCategory }}
              compact
              className="rounded-xl"
            />
            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold"
            >
              Publish Mockup to Gallery
            </button>
          </form>

          <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
            {mockups.slice(0, 24).map((m) => (
              <div
                key={m.id}
                className="p-3 rounded-2xl bg-slate-900 border border-slate-800 space-y-2"
              >
                <VisitingCardRenderer
                  design={m.design}
                  profile={{ fullName: 'PrintAvenue', companyName: m.category }}
                  compact
                  className="rounded-lg"
                />
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-white truncate">{m.name}</span>
                  <button
                    type="button"
                    onClick={async () => {
                      await fetch(`/api/visiting-cards?id=${encodeURIComponent(m.id)}`, {
                        method: 'DELETE',
                      });
                      fetchAll();
                    }}
                    className="text-rose-400 hover:text-rose-300"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
