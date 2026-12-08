'use client';

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { AuthUser } from '@/lib/auth';
import {
  AICreditAccount,
  GigLead,
  VISITING_CARD_CATEGORIES,
  VisitingCardDesignSpec,
  VisitingCardLayoutArchetype,
  VisitingCardMockup,
  VisitingCardPricingSettings,
  VisitingCardProfile,
  VisitingCardPurpose,
  VisitingCardStudioMode,
  DEFAULT_VC_PRICING,
} from '@/types/visitingCards';
import {
  VisitingCardRenderer,
  exportVisitingCardPrintBlob,
} from './VisitingCardRenderer';
import {
  User,
  Briefcase,
  Sparkles,
  Users,
  Sliders,
  Coins,
  Upload,
  CheckCircle2,
  ChevronLeft,
  RotateCw,
  ShoppingBag,
  Store,
  Truck,
  Smartphone,
  Send,
  Loader2,
  Search,
  Wand2,
  Edit3,
  X,
} from 'lucide-react';

interface Props {
  user: AuthUser;
  onOrderPlaced: () => void;
}

const ARCHETYPES: { id: VisitingCardLayoutArchetype; label: string }[] = [
  { id: 'executive-dark', label: 'Executive Dark' },
  { id: 'minimal-clean', label: 'Minimal Clean' },
  { id: 'luxury-border', label: 'Luxury Gold Frame' },
  { id: 'left-bar', label: 'Accent Left Bar' },
  { id: 'split-diagonal', label: 'Split Diagonal' },
  { id: 'centered-crest', label: 'Centered Crest' },
  { id: 'top-band', label: 'Top Band' },
  { id: 'corner-frame', label: 'Corner Frame' },
  { id: 'modern-pill', label: 'Modern Pill' },
];

const QUICK_AI_PROMPTS = [
  'Luxury midnight black and gold foil theme with classic serif typography',
  'Clean royal emerald green & ivory minimalist card with centered layout',
  'Modern vibrant blue gradient tech theme with bold left accent bar',
  'Warm terracotta & cream boutique style with elegant calligraphic feel',
];

export const VisitingCardsHubView: React.FC<Props> = ({ user, onOrderPlaced }) => {
  const [loading, setLoading] = useState(true);
  const [mockups, setMockups] = useState<VisitingCardMockup[]>([]);
  const [pricing, setPricing] = useState<VisitingCardPricingSettings>(DEFAULT_VC_PRICING);
  const [creditAccount, setCreditAccount] = useState<AICreditAccount | null>(null);
  const [gigLeads, setGigLeads] = useState<GigLead[]>([]);

  // Screen Phase: 'onboarding_1' | 'onboarding_2' | 'gallery' | 'studio'
  const [viewStep, setViewStep] = useState<
    'onboarding_1' | 'onboarding_2' | 'gallery' | 'studio'
  >('onboarding_1');

  // Customer Profile state (Phase 1 & 2)
  const [purpose, setPurpose] = useState<VisitingCardPurpose>('professional');
  const [businessCategory, setBusinessCategory] = useState<string>(
    VISITING_CARD_CATEGORIES[1]
  );
  const [fullName, setFullName] = useState(user.name || '');
  const [designation, setDesignation] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [tagline, setTagline] = useState('');
  const [phone, setPhone] = useState('');
  const [cardEmail, setCardEmail] = useState(user.email || '');
  const [website, setWebsite] = useState('');
  const [address, setAddress] = useState('');
  const [logoUrl, setLogoUrl] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);

  // Gallery Filter state
  const [categoryFilter, setCategoryFilter] = useState<string>('MY_CATEGORY');
  const [styleFilter, setStyleFilter] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [gallerySide, setGallerySide] = useState<'front' | 'back'>('front');

  // Studio state (when mockup selected)
  const [selectedMockup, setSelectedMockup] = useState<VisitingCardMockup | null>(null);
  const [workingDesign, setWorkingDesign] = useState<VisitingCardDesignSpec | null>(null);
  const [studioSide, setStudioSide] = useState<'front' | 'back'>('front');
  const [studioMode, setStudioMode] = useState<VisitingCardStudioMode>('studio');

  // Option 2: Gig Worker Support state
  const [gigBrief, setGigBrief] = useState('');
  const [activeLeadId, setActiveLeadId] = useState<string | null>(null);
  const [revisionNote, setRevisionNote] = useState('');
  const [broadcastingLead, setBroadcastingLead] = useState(false);

  // Option 3: AI Mode state
  const [aiPrompt, setAiPrompt] = useState('');
  const [aiModeType, setAiModeType] = useState<'style' | 'artwork'>('style');
  const [aiLoading, setAiLoading] = useState(false);
  const [aiMessage, setAiMessage] = useState('');
  const [aiHistory, setAiHistory] = useState<
    { prompt: string; summary: string; design: VisitingCardDesignSpec }[]
  >([]);

  // Buy AI Credits Modal
  const [showBuyCredits, setShowBuyCredits] = useState(false);
  const [selectedPackId, setSelectedPackId] = useState<string>('pack-pro');
  const [creditPayScreenshot, setCreditPayScreenshot] = useState('');
  const [uploadingCreditPay, setUploadingCreditPay] = useState(false);
  const [submittingCreditReq, setSubmittingCreditReq] = useState(false);

  // Checkout Modal / Panel
  const [showCheckout, setShowCheckout] = useState(false);
  const [sides, setSides] = useState<'single' | 'double'>('double');
  const [quantity, setQuantity] = useState<number>(250);
  const [paperId, setPaperId] = useState<string>('matte-350');
  const [fulfillment, setFulfillment] = useState<'pickup' | 'delivery'>('pickup');
  const [customerPhone, setCustomerPhone] = useState('');
  const [street, setStreet] = useState('');
  const [city, setCity] = useState('');
  const [stateName, setStateName] = useState('');
  const [pincode, setPincode] = useState('');
  const [orderPaymentScreenshot, setOrderPaymentScreenshot] = useState('');
  const [uploadingOrderPay, setUploadingOrderPay] = useState(false);
  const [placingOrder, setPlacingOrder] = useState(false);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [vcRes, credRes, leadsRes] = await Promise.all([
        fetch(`/api/visiting-cards?email=${encodeURIComponent(user.email)}`),
        fetch(`/api/visiting-cards/credits?email=${encodeURIComponent(user.email)}`),
        fetch(
          `/api/visiting-cards/gig-leads?role=customer&email=${encodeURIComponent(user.email)}`
        ),
      ]);

      const vcData = await vcRes.json();
      const credData = await credRes.json();
      const leadsData = await leadsRes.json();

      if (vcData.mockups) setMockups(vcData.mockups);
      if (vcData.pricing) setPricing(vcData.pricing);
      if (credData.account) setCreditAccount(credData.account);
      if (leadsData.leads) setGigLeads(leadsData.leads);

      if (vcData.profile) {
        const p = vcData.profile as VisitingCardProfile;
        setPurpose(p.purpose);
        setBusinessCategory(p.businessCategory);
        setFullName(p.fullName);
        setDesignation(p.designation);
        setCompanyName(p.companyName);
        setTagline(p.tagline);
        setPhone(p.phone);
        setCardEmail(p.cardEmail);
        setWebsite(p.website);
        setAddress(p.address);
        setLogoUrl(p.logoUrl || '');
        setCustomerPhone(p.phone || '');
        setViewStep('gallery');
      } else {
        setViewStep('onboarding_1');
      }
    } catch (e) {
      console.error('Failed loading visiting cards module:', e);
    } finally {
      setLoading(false);
    }
  }, [user.email]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const currentProfile: VisitingCardProfile = useMemo(
    () => ({
      userId: user.id,
      email: user.email,
      purpose,
      businessCategory:
        purpose === 'personal' ? 'Personal & Lifestyle' : businessCategory,
      fullName,
      designation,
      companyName,
      tagline,
      phone,
      cardEmail,
      website,
      address,
      logoUrl,
      showQr: true,
      updatedAt: new Date().toISOString(),
    }),
    [
      user.id,
      user.email,
      purpose,
      businessCategory,
      fullName,
      designation,
      companyName,
      tagline,
      phone,
      cardEmail,
      website,
      address,
      logoUrl,
    ]
  );

  const uploadImage = async (
    file: File,
    onDone: (url: string) => void,
    setBusy?: (v: boolean) => void
  ) => {
    setBusy?.(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      const res = await fetch('/api/upload', { method: 'POST', body: fd });
      const data = await res.json();
      if (res.ok && data.url) {
        onDone(data.url);
      } else {
        alert(data.error || 'Upload failed');
      }
    } catch {
      alert('Network error uploading image');
    } finally {
      setBusy?.(false);
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim() || !phone.trim()) {
      alert('Full Name and Phone number are required for your visiting card.');
      return;
    }
    setSavingProfile(true);
    try {
      const res = await fetch('/api/visiting-cards', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'save_profile', profile: currentProfile }),
      });
      if (res.ok) {
        setCustomerPhone(phone);
        setCategoryFilter('MY_CATEGORY');
        setViewStep('gallery');
      } else {
        alert('Failed to save profile.');
      }
    } finally {
      setSavingProfile(false);
    }
  };

  const filteredMockups = useMemo(() => {
    return mockups.filter((m) => {
      if (categoryFilter === 'MY_CATEGORY') {
        const targetCat =
          purpose === 'personal' ? 'Personal & Lifestyle' : businessCategory;
        if (m.category !== targetCat) return false;
      } else if (categoryFilter !== 'ALL' && m.category !== categoryFilter) {
        return false;
      }

      if (styleFilter !== 'ALL' && m.styleTag !== styleFilter) return false;
      if (
        searchQuery.trim() &&
        !m.name.toLowerCase().includes(searchQuery.toLowerCase()) &&
        !m.category.toLowerCase().includes(searchQuery.toLowerCase())
      ) {
        return false;
      }
      return true;
    });
  }, [mockups, categoryFilter, styleFilter, searchQuery, purpose, businessCategory]);

  const distinctStyles = useMemo(
    () => Array.from(new Set(mockups.map((m) => m.styleTag))),
    [mockups]
  );

  const openMockupInStudio = (m: VisitingCardMockup) => {
    setSelectedMockup(m);
    setWorkingDesign({ ...m.design });
    setStudioMode('studio');
    setStudioSide('front');
    setAiHistory([]);
    setAiMessage('');
    setShowCheckout(false);
    setViewStep('studio');
  };

  // Option 2: Broadcast lead to Gig Workers
  const activeLead = useMemo(
    () => gigLeads.find((l) => l.id === activeLeadId) || gigLeads[0] || null,
    [gigLeads, activeLeadId]
  );

  const handleBroadcastGigLead = async () => {
    if (!selectedMockup || !workingDesign) return;
    if (!gigBrief.trim()) {
      alert('Please describe the changes you want the professional designer to make.');
      return;
    }
    setBroadcastingLead(true);
    try {
      const res = await fetch('/api/visiting-cards/gig-leads', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerId: user.id,
          customerEmail: user.email,
          customerName: fullName || user.name,
          customerPhone: phone || customerPhone,
          profile: currentProfile,
          baseMockupId: selectedMockup.id,
          baseMockupName: selectedMockup.name,
          baseDesign: workingDesign,
          brief: gigBrief.trim(),
        }),
      });
      const data = await res.json();
      if (res.ok && data.lead) {
        setGigLeads((prev) => [data.lead, ...prev]);
        setActiveLeadId(data.lead.id);
        setGigBrief('');
      } else {
        alert(data.error || 'Failed to broadcast lead.');
      }
    } finally {
      setBroadcastingLead(false);
    }
  };

  const handleLeadCustomerAction = async (
    leadId: string,
    action: 'approve' | 'request_revision',
    note?: string
  ) => {
    const res = await fetch('/api/visiting-cards/gig-leads', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ leadId, action, note }),
    });
    const data = await res.json();
    if (res.ok && data.lead) {
      setGigLeads((prev) => prev.map((l) => (l.id === leadId ? data.lead : l)));
      setRevisionNote('');
      if (action === 'approve') {
        setShowCheckout(true);
      }
    }
  };

  // Option 3: AI Customize via Gemini (Credit gated)
  const handleRunAiCustomize = async () => {
    if (!workingDesign || !aiPrompt.trim()) return;
    const cost =
      aiModeType === 'artwork'
        ? pricing.aiArtworkCreditCost
        : pricing.aiStyleEditCreditCost;

    if ((creditAccount?.balance || 0) < cost) {
      setShowBuyCredits(true);
      return;
    }

    setAiLoading(true);
    setAiMessage('');
    try {
      const res = await fetch('/api/visiting-cards/ai-customize', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: user.email,
          prompt: aiPrompt.trim(),
          baseDesign: workingDesign,
          profile: currentProfile,
          aiMode: aiModeType,
        }),
      });
      const data = await res.json();
      if (res.status === 402) {
        setShowBuyCredits(true);
        return;
      }
      if (!res.ok) {
        setAiMessage(data.error || 'AI customization failed.');
        return;
      }

      setWorkingDesign(data.design);
      if (data.account) setCreditAccount(data.account);
      setAiHistory((prev) => [
        {
          prompt: aiPrompt.trim(),
          summary: data.summary,
          design: data.design,
        },
        ...prev,
      ]);
      setAiMessage(
        `${data.summary} (${data.creditsCharged} credit used · Balance: ${data.account?.balance ?? 0})`
      );
      setAiPrompt('');
    } catch {
      setAiMessage('Network error contacting AI Studio.');
    } finally {
      setAiLoading(false);
    }
  };

  // Submit AI Credit Pack purchase request
  const handleRequestCredits = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!creditPayScreenshot) {
      alert('Please upload your PhonePe / GPay payment screenshot.');
      return;
    }
    setSubmittingCreditReq(true);
    try {
      const res = await fetch('/api/visiting-cards/credits', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'request_purchase',
          email: user.email,
          packId: selectedPackId,
          paymentScreenshotUrl: creditPayScreenshot,
        }),
      });
      const data = await res.json();
      if (res.ok && data.account) {
        setCreditAccount(data.account);
        setCreditPayScreenshot('');
        setShowBuyCredits(false);
        alert(
          'Credit purchase submitted! Once Admin verifies your UPI screenshot, your credits will unlock automatically.'
        );
      } else {
        alert(data.error || 'Failed to submit credit request.');
      }
    } finally {
      setSubmittingCreditReq(false);
    }
  };

  // Checkout Price Calculation
  const selectedTier =
    pricing.tiers.find((t) => t.qty === quantity) || pricing.tiers[0];
  const selectedPaper =
    pricing.paperStocks.find((p) => p.id === paperId) || pricing.paperStocks[0];
  const basePrintPrice =
    sides === 'double'
      ? selectedTier.doubleSideInr
      : selectedTier.singleSideInr;
  const designFeeInr =
    studioMode === 'gig' ? pricing.gigSupportFeeInr : 0;
  const finalTotalInr = basePrintPrice + selectedPaper.extraInr + designFeeInr;

  const handlePlaceOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedMockup || !workingDesign) return;
    if (!customerPhone.trim()) {
      alert('Please enter your contact phone number.');
      return;
    }
    if (
      fulfillment === 'delivery' &&
      (!street.trim() || !city.trim() || !pincode.trim())
    ) {
      alert('Please enter your delivery address.');
      return;
    }
    if (!orderPaymentScreenshot) {
      alert('Please upload your PhonePe / GPay payment screenshot.');
      return;
    }

    setPlacingOrder(true);
    try {
      // Upload 300-DPI Front & Back PNGs (or use Gig Worker's approved proofs if in gig mode)
      let frontPrintUrl = activeLead?.proofFrontUrl || '';
      let backPrintUrl = activeLead?.proofBackUrl || '';

      if (studioMode !== 'gig' || !frontPrintUrl) {
        const frontBlob = await exportVisitingCardPrintBlob(
          workingDesign,
          currentProfile,
          'front'
        );
        if (frontBlob) {
          const fd = new FormData();
          fd.append(
            'file',
            new File([frontBlob], `vc_front_${Date.now()}.png`, { type: 'image/png' })
          );
          const upRes = await fetch('/api/upload', { method: 'POST', body: fd });
          const upData = await upRes.json();
          if (upRes.ok && upData.url) frontPrintUrl = upData.url;
        }
      }

      if (sides === 'double' && (studioMode !== 'gig' || !backPrintUrl)) {
        const backBlob = await exportVisitingCardPrintBlob(
          workingDesign,
          currentProfile,
          'back'
        );
        if (backBlob) {
          const fd = new FormData();
          fd.append(
            'file',
            new File([backBlob], `vc_back_${Date.now()}.png`, { type: 'image/png' })
          );
          const upRes = await fetch('/api/upload', { method: 'POST', body: fd });
          const upData = await upRes.json();
          if (upRes.ok && upData.url) backPrintUrl = upData.url;
        }
      }

      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          orderType: 'visiting-card',
          status: 'Pending Payment',
          customerName: fullName || user.name,
          customerEmail: user.email,
          customerPhone: customerPhone.trim(),
          fulfillmentMethod: fulfillment,
          shippingAddress:
            fulfillment === 'delivery'
              ? {
                  street: street.trim(),
                  city: city.trim(),
                  state: stateName.trim() || 'India',
                  pincode: pincode.trim(),
                }
              : {
                  street: 'Store Counter Pickup',
                  city: 'Store Pickup',
                  state: '-',
                  pincode: '-',
                },
          paymentMethod: 'phonepe_gpay_upi',
          paymentScreenshotUrl: orderPaymentScreenshot,
          productId: selectedMockup.id,
          productTitle: `Visiting Cards (${quantity} pcs · ${
            sides === 'double' ? 'Front + Back' : 'Single Side'
          } · ${selectedPaper.name})`,
          year: new Date().getFullYear(),
          quantity,
          unitPrice: Math.round(finalTotalInr / quantity),
          totalAmount: finalTotalInr,
          visitingCardConfig: {
            mode: studioMode,
            mockupId: selectedMockup.id,
            mockupName: selectedMockup.name,
            sides,
            paperStockName: selectedPaper.name,
            designFeeInr,
            gigLeadId: studioMode === 'gig' ? activeLead?.id : undefined,
            frontPrintUrl,
            backPrintUrl: sides === 'double' ? backPrintUrl : undefined,
          },
          sheets: [
            {
              sheetId: 'vc-front',
              sheetTitle: 'Visiting Card (Front)',
              selectedTemplateId: selectedMockup.id,
              composedPrintUrl: frontPrintUrl,
              customText: `${fullName} · ${companyName}`,
            },
            ...(sides === 'double' && backPrintUrl
              ? [
                  {
                    sheetId: 'vc-back',
                    sheetTitle: 'Visiting Card (Back)',
                    selectedTemplateId: selectedMockup.id,
                    composedPrintUrl: backPrintUrl,
                  },
                ]
              : []),
          ],
        }),
      });

      const data = await res.json();
      if (res.ok && data.success) {
        alert(`Visiting Card Order #${data.order.id} placed successfully!`);
        onOrderPlaced();
      } else {
        alert(data.error || 'Failed to place order.');
      }
    } finally {
      setPlacingOrder(false);
    }
  };

  if (loading) {
    return (
      <div className="p-16 text-center text-xs text-slate-400 flex items-center justify-center gap-2">
        <Loader2 className="w-4 h-4 animate-spin text-rose-500" />
        Loading Visiting Cards Studio...
      </div>
    );
  }

  return (
    <div className="p-6 sm:p-8 max-w-7xl mx-auto space-y-6">
      {/* Top Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800 pb-4">
        <div>
          <span className="px-2.5 py-0.5 rounded-full bg-rose-500/15 text-rose-400 border border-rose-500/30 text-[10px] font-bold uppercase tracking-wider">
            Visiting Cards Suite
          </span>
          <h2 className="text-2xl font-black text-white mt-1">
            {viewStep === 'onboarding_1' || viewStep === 'onboarding_2'
              ? 'Setup Your Visiting Card Profile'
              : viewStep === 'gallery'
              ? `${mockups.length}+ Personalized Visiting Card Mockups`
              : `Visiting Card Studio · ${selectedMockup?.name || ''}`}
          </h2>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          {/* AI Credit Balance Pill */}
          <button
            type="button"
            onClick={() => setShowBuyCredits(true)}
            className="px-3.5 py-2 rounded-xl bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/40 text-amber-300 text-xs font-bold flex items-center gap-2 transition"
          >
            <Coins className="w-4 h-4 text-amber-400" />
            <span>AI Credits: {creditAccount?.balance ?? 0}</span>
            <span className="px-1.5 py-0.5 rounded bg-amber-500 text-slate-950 text-[10px] font-black">
              + Buy
            </span>
          </button>

          {(viewStep === 'gallery' || viewStep === 'studio') && (
            <button
              type="button"
              onClick={() => setViewStep('onboarding_2')}
              className="px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-xs font-bold text-slate-200 flex items-center gap-1.5"
            >
              <Edit3 className="w-3.5 h-3.5" />
              <span>Edit My Card Info</span>
            </button>
          )}
        </div>
      </div>

      {/* ================= PHASE 1: PURPOSE SELECTION ================= */}
      {viewStep === 'onboarding_1' && (
        <div className="max-w-3xl mx-auto bg-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-8 space-y-6">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-widest text-rose-400">
              Step 1 of 2
            </span>
            <h3 className="text-xl font-black text-white mt-1">
              Who is this Visiting Card for?
            </h3>
            <p className="text-xs text-slate-400 mt-1">
              We&apos;ll tailor the fields, categories, and 100+ live mockups based on your purpose.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <button
              type="button"
              onClick={() => {
                setPurpose('personal');
                setBusinessCategory('Personal & Lifestyle');
                setViewStep('onboarding_2');
              }}
              className="p-6 rounded-2xl bg-slate-950 hover:bg-slate-800/80 border border-slate-800 hover:border-rose-500 text-left space-y-3 transition group"
            >
              <div className="w-12 h-12 rounded-2xl bg-sky-500/15 border border-sky-500/30 flex items-center justify-center text-sky-400 group-hover:scale-105 transition">
                <User className="w-6 h-6" />
              </div>
              <div>
                <h4 className="text-base font-black text-white">Personal Purpose</h4>
                <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                  Personal networking cards, social contact cards, family &amp; lifestyle invitations.
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => {
                setPurpose('professional');
                if (businessCategory === 'Personal & Lifestyle') {
                  setBusinessCategory(VISITING_CARD_CATEGORIES[1]);
                }
                setViewStep('onboarding_2');
              }}
              className="p-6 rounded-2xl bg-slate-950 hover:bg-slate-800/80 border border-slate-800 hover:border-rose-500 text-left space-y-3 transition group"
            >
              <div className="w-12 h-12 rounded-2xl bg-rose-500/15 border border-rose-500/30 flex items-center justify-center text-rose-400 group-hover:scale-105 transition">
                <Briefcase className="w-6 h-6" />
              </div>
              <div>
                <h4 className="text-base font-black text-white">
                  Professional / Business
                </h4>
                <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                  Business owners, doctors, advocates, real estate, tech, agencies &amp; corporates.
                </p>
              </div>
            </button>
          </div>
        </div>
      )}

      {/* ================= PHASE 2: PROFILE DETAILS & CATEGORY ================= */}
      {viewStep === 'onboarding_2' && (
        <form
          onSubmit={handleSaveProfile}
          className="max-w-4xl mx-auto bg-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-8 space-y-6"
        >
          <div className="flex items-center justify-between">
            <div>
              <span className="text-[11px] font-bold uppercase tracking-widest text-rose-400">
                Step 2 of 2 · {purpose === 'personal' ? 'Personal Card' : 'Professional Business Card'}
              </span>
              <h3 className="text-xl font-black text-white mt-1">
                Fill Card Details &amp; Select Category
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Saved to your profile — every mockup in our 100+ gallery will auto-render with this exact info.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setViewStep('onboarding_1')}
              className="px-3 py-1.5 rounded-xl bg-slate-800 text-xs font-bold text-slate-300"
            >
              Change Purpose
            </button>
          </div>

          {purpose === 'professional' && (
            <div>
              <label className="text-xs font-bold text-slate-300 block mb-2">
                Select Business / Profession Category *
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
                {VISITING_CARD_CATEGORIES.filter((c) => c !== 'Personal & Lifestyle').map(
                  (cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setBusinessCategory(cat)}
                      className={`px-3 py-2 rounded-xl text-xs font-semibold border text-left transition truncate ${
                        businessCategory === cat
                          ? 'bg-rose-600 border-rose-500 text-white shadow'
                          : 'bg-slate-950 border-slate-800 text-slate-300 hover:border-slate-600'
                      }`}
                    >
                      {cat}
                    </button>
                  )
                )}
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div>
              <label className="font-bold text-slate-300 block mb-1">Full Name *</label>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="e.g. Dr. Ananya Sharma"
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white focus:border-rose-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="font-bold text-slate-300 block mb-1">
                {purpose === 'personal' ? 'Title / Role (Optional)' : 'Designation / Role *'}
              </label>
              <input
                type="text"
                required={purpose === 'professional'}
                value={designation}
                onChange={(e) => setDesignation(e.target.value)}
                placeholder={
                  purpose === 'personal'
                    ? 'e.g. Product Designer'
                    : 'e.g. Managing Director'
                }
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white focus:border-rose-500 focus:outline-none"
              />
            </div>

            {purpose === 'professional' && (
              <div>
                <label className="font-bold text-slate-300 block mb-1">
                  Company / Brand Name *
                </label>
                <input
                  type="text"
                  required
                  value={companyName}
                  onChange={(e) => setCompanyName(e.target.value)}
                  placeholder="e.g. Apex Builders Pvt Ltd"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white focus:border-rose-500 focus:outline-none"
                />
              </div>
            )}

            <div>
              <label className="font-bold text-slate-300 block mb-1">
                Tagline / Slogan (Optional)
              </label>
              <input
                type="text"
                value={tagline}
                onChange={(e) => setTagline(e.target.value)}
                placeholder="e.g. Crafting Future Spaces"
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white focus:border-rose-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="font-bold text-slate-300 block mb-1">
                Phone / WhatsApp Number *
              </label>
              <input
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+91 98765 43210"
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white focus:border-rose-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="font-bold text-slate-300 block mb-1">
                Email Displayed on Card
              </label>
              <input
                type="email"
                value={cardEmail}
                onChange={(e) => setCardEmail(e.target.value)}
                placeholder="contact@yourbrand.com"
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white focus:border-rose-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="font-bold text-slate-300 block mb-1">
                Website / Portfolio (Optional)
              </label>
              <input
                type="text"
                value={website}
                onChange={(e) => setWebsite(e.target.value)}
                placeholder="www.yourbrand.com"
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white focus:border-rose-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="font-bold text-slate-300 block mb-1">
                City / Office Address
              </label>
              <input
                type="text"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="Banjara Hills, Hyderabad"
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white focus:border-rose-500 focus:outline-none"
              />
            </div>
          </div>

          {/* Optional Logo Upload */}
          <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              {logoUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={logoUrl}
                  alt="Logo"
                  className="w-12 h-12 rounded-xl object-contain bg-white p-1"
                />
              ) : (
                <div className="w-12 h-12 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-center text-slate-500 text-[10px]">
                  LOGO
                </div>
              )}
              <div>
                <p className="text-xs font-bold text-white">Brand / Personal Logo (Optional)</p>
                <p className="text-[11px] text-slate-400">
                  Automatically appears on every card mockup.
                </p>
              </div>
            </div>
            <label className="cursor-pointer px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-white flex items-center gap-1.5">
              <Upload className="w-3.5 h-3.5" />
              <span>{logoUrl ? 'Replace Logo' : 'Upload Logo'}</span>
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) uploadImage(f, setLogoUrl);
                }}
              />
            </label>
          </div>

          <button
            type="submit"
            disabled={savingProfile}
            className="w-full py-3.5 rounded-xl bg-gradient-to-r from-rose-600 to-amber-600 hover:from-rose-500 hover:to-amber-500 text-white font-black text-sm shadow-xl shadow-rose-600/20 flex items-center justify-center gap-2 transition"
          >
            {savingProfile ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Sparkles className="w-4 h-4" />
            )}
            <span>Save Profile &amp; Browse {mockups.length}+ Live Mockups</span>
          </button>
        </form>
      )}

      {/* ================= 100+ PERSONALIZED MOCKUPS GALLERY ================= */}
      {viewStep === 'gallery' && (
        <div className="space-y-5">
          {/* Controls Bar */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 space-y-3">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div className="relative flex-1 max-w-md">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search visiting card mockups..."
                  className="w-full pl-9 pr-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white focus:border-rose-500 focus:outline-none"
                />
              </div>

              <div className="flex items-center gap-2 flex-wrap">
                <select
                  value={styleFilter}
                  onChange={(e) => setStyleFilter(e.target.value)}
                  className="px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white"
                >
                  <option value="ALL">All Visual Styles</option>
                  {distinctStyles.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>

                <button
                  type="button"
                  onClick={() =>
                    setGallerySide((s) => (s === 'front' ? 'back' : 'front'))
                  }
                  className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-white flex items-center gap-1.5"
                >
                  <RotateCw className="w-3.5 h-3.5 text-rose-400" />
                  <span>Viewing: {gallerySide === 'front' ? 'Front Side' : 'Back Side'}</span>
                </button>
              </div>
            </div>

            {/* Category Filter Pills */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-xs">
              <button
                type="button"
                onClick={() => setCategoryFilter('MY_CATEGORY')}
                className={`px-3 py-1.5 rounded-xl font-bold whitespace-nowrap transition ${
                  categoryFilter === 'MY_CATEGORY'
                    ? 'bg-rose-600 text-white'
                    : 'bg-slate-950 text-slate-400 border border-slate-800 hover:text-white'
                }`}
              >
                My Category ({purpose === 'personal' ? 'Personal' : businessCategory})
              </button>
              <button
                type="button"
                onClick={() => setCategoryFilter('ALL')}
                className={`px-3 py-1.5 rounded-xl font-bold whitespace-nowrap transition ${
                  categoryFilter === 'ALL'
                    ? 'bg-rose-600 text-white'
                    : 'bg-slate-950 text-slate-400 border border-slate-800 hover:text-white'
                }`}
              >
                All Categories ({mockups.length})
              </button>
              {VISITING_CARD_CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategoryFilter(cat)}
                  className={`px-3 py-1.5 rounded-xl font-semibold whitespace-nowrap transition ${
                    categoryFilter === cat
                      ? 'bg-rose-600 text-white'
                      : 'bg-slate-950 text-slate-400 border border-slate-800 hover:text-white'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          <p className="text-xs text-slate-400">
            Showing <strong className="text-white">{filteredMockups.length}</strong> personalized cards pre-filled with <strong className="text-rose-400">{fullName}</strong>&apos;s profile data. Click any mockup to customize.
          </p>

          {/* Cards Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {filteredMockups.map((mockup) => (
              <div
                key={mockup.id}
                onClick={() => openMockupInStudio(mockup)}
                className="group cursor-pointer p-3.5 rounded-2xl bg-slate-900 border border-slate-800 hover:border-rose-500 transition flex flex-col gap-3 shadow-lg"
              >
                <div className="rounded-xl overflow-hidden shadow-md group-hover:scale-[1.02] transition duration-200">
                  <VisitingCardRenderer
                    design={mockup.design}
                    profile={currentProfile}
                    side={gallerySide}
                    compact
                  />
                </div>
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <h4 className="font-bold text-xs text-white truncate">
                      {mockup.name}
                    </h4>
                    <span className="text-[10px] text-slate-400 block truncate">
                      {mockup.category}
                    </span>
                  </div>
                  <span className="px-2.5 py-1 rounded-lg bg-rose-600/20 text-rose-300 border border-rose-500/30 text-[10px] font-bold shrink-0">
                    Customize →
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ================= CUSTOMIZATION STUDIO (3 MODES) ================= */}
      {viewStep === 'studio' && selectedMockup && workingDesign && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* LEFT: LIVE CARD PREVIEW */}
          <div className="lg:col-span-6 lg:sticky lg:top-6 bg-slate-900 border border-slate-800 rounded-3xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <button
                type="button"
                onClick={() => setViewStep('gallery')}
                className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-200 flex items-center gap-1"
              >
                <ChevronLeft className="w-3.5 h-3.5" /> Back to Mockups
              </button>

              <div className="flex bg-slate-950 p-1 rounded-xl border border-slate-800 text-xs">
                <button
                  type="button"
                  onClick={() => setStudioSide('front')}
                  className={`px-3 py-1 rounded-lg font-bold transition ${
                    studioSide === 'front' ? 'bg-rose-600 text-white' : 'text-slate-400'
                  }`}
                >
                  Front
                </button>
                <button
                  type="button"
                  onClick={() => setStudioSide('back')}
                  className={`px-3 py-1 rounded-lg font-bold transition ${
                    studioSide === 'back' ? 'bg-rose-600 text-white' : 'text-slate-400'
                  }`}
                >
                  Back
                </button>
              </div>
            </div>

            <div className="p-4 sm:p-6 rounded-2xl bg-slate-950 border border-slate-800">
              <VisitingCardRenderer
                design={workingDesign}
                profile={currentProfile}
                side={studioSide}
                showBleedGuide
                className="rounded-xl"
              />
              <p className="text-[10px] text-slate-500 text-center mt-3 font-mono">
                Standard 3.5&quot; × 2&quot; (1050×600 px @ 300 DPI) &middot; Dashed line = safe print margin
              </p>
            </div>

            <button
              type="button"
              onClick={() => setShowCheckout(true)}
              className="w-full py-3.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-black text-sm shadow-lg flex items-center justify-center gap-2 transition"
            >
              <ShoppingBag className="w-4 h-4" />
              <span>Finalize Design &amp; Order Print (From ₹{pricing.tiers[0].singleSideInr})</span>
            </button>
          </div>

          {/* RIGHT: THE 3 STUDIO OPTIONS */}
          <div className="lg:col-span-6 space-y-4">
            {/* 3 Option Tabs */}
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => setStudioMode('studio')}
                className={`p-3 rounded-2xl border text-left transition ${
                  studioMode === 'studio'
                    ? 'bg-rose-600/20 border-rose-500 text-white ring-1 ring-rose-500'
                    : 'bg-slate-900 border-slate-800 text-slate-400 hover:border-slate-700'
                }`}
              >
                <Sliders className="w-4 h-4 text-rose-400 mb-1" />
                <p className="text-xs font-black">1. Studio DIY</p>
                <p className="text-[10px] text-emerald-400 font-bold">₹0 Design Fee</p>
              </button>

              <button
                type="button"
                onClick={() => setStudioMode('gig')}
                className={`p-3 rounded-2xl border text-left transition ${
                  studioMode === 'gig'
                    ? 'bg-rose-600/20 border-rose-500 text-white ring-1 ring-rose-500'
                    : 'bg-slate-900 border-slate-800 text-slate-400 hover:border-slate-700'
                }`}
              >
                <Users className="w-4 h-4 text-sky-400 mb-1" />
                <p className="text-xs font-black">2. Pro Support</p>
                <p className="text-[10px] text-sky-400 font-bold">
                  +₹{pricing.gigSupportFeeInr} Designer
                </p>
              </button>

              <button
                type="button"
                onClick={() => setStudioMode('ai')}
                className={`p-3 rounded-2xl border text-left transition ${
                  studioMode === 'ai'
                    ? 'bg-rose-600/20 border-rose-500 text-white ring-1 ring-rose-500'
                    : 'bg-slate-900 border-slate-800 text-slate-400 hover:border-slate-700'
                }`}
              >
                <Wand2 className="w-4 h-4 text-amber-400 mb-1" />
                <p className="text-xs font-black">3. AI Studio</p>
                <p className="text-[10px] text-amber-400 font-bold">
                  {creditAccount?.balance ?? 0} Credits Left
                </p>
              </button>
            </div>

            {/* MODE 1: STUDIO DIY */}
            {studioMode === 'studio' && (
              <div className="bg-slate-900 border border-slate-800 rounded-3xl p-5 space-y-4 text-xs">
                <h3 className="text-sm font-black text-white">
                  Option 1: Customize Directly in Studio
                </h3>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-slate-400 block mb-1">Full Name</label>
                    <input
                      type="text"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white"
                    />
                  </div>
                  <div>
                    <label className="text-slate-400 block mb-1">Designation</label>
                    <input
                      type="text"
                      value={designation}
                      onChange={(e) => setDesignation(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white"
                    />
                  </div>
                  <div>
                    <label className="text-slate-400 block mb-1">Company / Brand</label>
                    <input
                      type="text"
                      value={companyName}
                      onChange={(e) => setCompanyName(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white"
                    />
                  </div>
                  <div>
                    <label className="text-slate-400 block mb-1">Phone</label>
                    <input
                      type="text"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white"
                    />
                  </div>
                  <div>
                    <label className="text-slate-400 block mb-1">Email</label>
                    <input
                      type="text"
                      value={cardEmail}
                      onChange={(e) => setCardEmail(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white"
                    />
                  </div>
                  <div>
                    <label className="text-slate-400 block mb-1">Address</label>
                    <input
                      type="text"
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white"
                    />
                  </div>
                </div>

                {/* Layout & Palette Controls */}
                <div className="pt-2 border-t border-slate-800 space-y-3">
                  <div>
                    <label className="text-slate-400 block mb-1">Layout Structure</label>
                    <div className="flex flex-wrap gap-1.5">
                      {ARCHETYPES.map((a) => (
                        <button
                          key={a.id}
                          type="button"
                          onClick={() =>
                            setWorkingDesign({ ...workingDesign, archetype: a.id })
                          }
                          className={`px-2.5 py-1 rounded-lg text-[10px] font-bold ${
                            workingDesign.archetype === a.id
                              ? 'bg-rose-600 text-white'
                              : 'bg-slate-950 text-slate-400 border border-slate-800'
                          }`}
                        >
                          {a.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-4 gap-2">
                    <label className="text-slate-400">
                      Front BG
                      <input
                        type="color"
                        value={workingDesign.bgColor}
                        onChange={(e) =>
                          setWorkingDesign({
                            ...workingDesign,
                            bgColor: e.target.value,
                            bgGradient: undefined,
                          })
                        }
                        className="w-full h-8 rounded bg-transparent cursor-pointer mt-1"
                      />
                    </label>
                    <label className="text-slate-400">
                      Accent
                      <input
                        type="color"
                        value={workingDesign.accentColor}
                        onChange={(e) =>
                          setWorkingDesign({
                            ...workingDesign,
                            accentColor: e.target.value,
                          })
                        }
                        className="w-full h-8 rounded bg-transparent cursor-pointer mt-1"
                      />
                    </label>
                    <label className="text-slate-400">
                      Text
                      <input
                        type="color"
                        value={workingDesign.textColor}
                        onChange={(e) =>
                          setWorkingDesign({
                            ...workingDesign,
                            textColor: e.target.value,
                          })
                        }
                        className="w-full h-8 rounded bg-transparent cursor-pointer mt-1"
                      />
                    </label>
                    <label className="text-slate-400">
                      Back BG
                      <input
                        type="color"
                        value={workingDesign.backBgColor}
                        onChange={(e) =>
                          setWorkingDesign({
                            ...workingDesign,
                            backBgColor: e.target.value,
                          })
                        }
                        className="w-full h-8 rounded bg-transparent cursor-pointer mt-1"
                      />
                    </label>
                  </div>

                  <div className="flex items-center justify-between gap-3">
                    <select
                      value={workingDesign.fontFamily}
                      onChange={(e) =>
                        setWorkingDesign({
                          ...workingDesign,
                          fontFamily: e.target.value,
                        })
                      }
                      className="flex-1 px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white"
                    >
                      <option value="Inter, sans-serif">Modern Sans (Inter)</option>
                      <option value="Montserrat, sans-serif">Bold Geometric (Montserrat)</option>
                      <option value="Poppins, sans-serif">Clean Rounded (Poppins)</option>
                      <option value="Georgia, serif">Luxury Serif (Georgia)</option>
                      <option value="monospace">Monospace Studio</option>
                    </select>

                    <label className="flex items-center gap-1.5 text-slate-300 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={workingDesign.showQr !== false}
                        onChange={(e) =>
                          setWorkingDesign({
                            ...workingDesign,
                            showQr: e.target.checked,
                          })
                        }
                        className="accent-rose-500"
                      />
                      <span>Show QR</span>
                    </label>
                  </div>
                </div>
              </div>
            )}

            {/* MODE 2: PROFESSIONAL SUPPORT (BROADCAST TO GIG WORKERS) */}
            {studioMode === 'gig' && (
              <div className="bg-slate-900 border border-slate-800 rounded-3xl p-5 space-y-4 text-xs">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-black text-white">
                      Option 2: Professional Designer Support
                    </h3>
                    <p className="text-slate-400 mt-0.5">
                      Broadcast your base mockup + requirements to our verified Gig Workers. Design fee: <strong className="text-sky-400">₹{pricing.gigSupportFeeInr}</strong> (added at order checkout).
                    </p>
                  </div>
                </div>

                <div className="p-3.5 rounded-2xl bg-slate-950 border border-slate-800 space-y-3">
                  <textarea
                    rows={3}
                    value={gigBrief}
                    onChange={(e) => setGigBrief(e.target.value)}
                    placeholder="Describe your custom changes (e.g., Refine my logo vector, create luxury gold embossed look, add Hindi/Telugu subtitle, arrange QR cleanly)..."
                    className="w-full px-3 py-2.5 rounded-xl bg-slate-900 border border-slate-800 text-white focus:border-sky-500 focus:outline-none"
                  />
                  <button
                    type="button"
                    disabled={broadcastingLead}
                    onClick={handleBroadcastGigLead}
                    className="w-full py-2.5 rounded-xl bg-sky-600 hover:bg-sky-500 disabled:opacity-50 text-white font-bold flex items-center justify-center gap-2 transition"
                  >
                    {broadcastingLead ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Send className="w-4 h-4" />
                    )}
                    <span>Broadcast Lead to Gig Workers</span>
                  </button>
                </div>

                {/* Live Lead Status & Proof Review */}
                {activeLead && (
                  <div className="p-4 rounded-2xl bg-slate-950 border border-sky-500/30 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="font-mono font-bold text-sky-400">
                        {activeLead.id}
                      </span>
                      <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-sky-950 text-sky-300 border border-sky-700">
                        {activeLead.status}
                      </span>
                    </div>

                    {activeLead.assignedWorkerName && (
                      <p className="text-slate-300">
                        Assigned Designer:{' '}
                        <strong className="text-white">{activeLead.assignedWorkerName}</strong>
                      </p>
                    )}

                    {/* Designer Proof Preview */}
                    {activeLead.proofFrontUrl && (
                      <div className="space-y-2">
                        <span className="font-bold text-emerald-400 block">
                          Designer Uploaded Proof:
                        </span>
                        <div className="grid grid-cols-2 gap-2">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={activeLead.proofFrontUrl}
                            alt="Front proof"
                            className="w-full aspect-[7/4] object-cover rounded-xl border border-slate-700"
                          />
                          {activeLead.proofBackUrl && (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={activeLead.proofBackUrl}
                              alt="Back proof"
                              className="w-full aspect-[7/4] object-cover rounded-xl border border-slate-700"
                            />
                          )}
                        </div>

                        {activeLead.status !== 'Approved' && (
                          <div className="space-y-2 pt-2">
                            <div className="flex gap-2">
                              <input
                                type="text"
                                value={revisionNote}
                                onChange={(e) => setRevisionNote(e.target.value)}
                                placeholder="Revision comment (if any)..."
                                className="flex-1 px-3 py-2 rounded-xl bg-slate-900 border border-slate-800 text-white"
                              />
                              <button
                                type="button"
                                onClick={() =>
                                  handleLeadCustomerAction(
                                    activeLead.id,
                                    'request_revision',
                                    revisionNote
                                  )
                                }
                                className="px-3 py-2 rounded-xl bg-amber-600 hover:bg-amber-500 text-white font-bold"
                              >
                                Request Revision
                              </button>
                            </div>
                            <button
                              type="button"
                              onClick={() =>
                                handleLeadCustomerAction(activeLead.id, 'approve')
                              }
                              className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold flex items-center justify-center gap-1.5"
                            >
                              <CheckCircle2 className="w-4 h-4" />
                              <span>Approve Final Design &amp; Proceed to Order</span>
                            </button>
                          </div>
                        )}
                      </div>
                    )}

                    {/* Thread */}
                    <div className="space-y-1.5 pt-2 border-t border-slate-800 max-h-36 overflow-y-auto">
                      {activeLead.messages.map((m, idx) => (
                        <div key={idx} className="text-[11px] text-slate-300">
                          <span className="font-bold text-white">{m.senderName}: </span>
                          <span>{m.text}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* MODE 3: CUSTOMIZE WITH AI (GEMINI CREDIT MODEL) */}
            {studioMode === 'ai' && (
              <div className="bg-slate-900 border border-amber-500/30 rounded-3xl p-5 space-y-4 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-black text-white flex items-center gap-1.5">
                      <Wand2 className="w-4 h-4 text-amber-400" />
                      Option 3: AI Design Studio (Gemini)
                    </h3>
                    <p className="text-slate-400 mt-0.5">
                      Describe changes naturally — your phone, email &amp; details stay 100% crisp and accurate.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowBuyCredits(true)}
                    className="px-3 py-1.5 rounded-xl bg-amber-500 text-slate-950 font-black text-[11px] shrink-0"
                  >
                    {creditAccount?.balance ?? 0} Credits · Top Up
                  </button>
                </div>

                {/* AI Mode Cost Selector */}
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setAiModeType('style')}
                    className={`p-3 rounded-xl border text-left transition ${
                      aiModeType === 'style'
                        ? 'bg-amber-500/15 border-amber-500 text-white'
                        : 'bg-slate-950 border-slate-800 text-slate-400'
                    }`}
                  >
                    <p className="font-bold">Smart Style &amp; Layout</p>
                    <p className="text-[10px] text-amber-400 font-bold mt-0.5">
                      {pricing.aiStyleEditCreditCost} Credit / prompt
                    </p>
                  </button>
                  <button
                    type="button"
                    onClick={() => setAiModeType('artwork')}
                    className={`p-3 rounded-xl border text-left transition ${
                      aiModeType === 'artwork'
                        ? 'bg-amber-500/15 border-amber-500 text-white'
                        : 'bg-slate-950 border-slate-800 text-slate-400'
                    }`}
                  >
                    <p className="font-bold">Custom AI Backdrop Art</p>
                    <p className="text-[10px] text-amber-400 font-bold mt-0.5">
                      {pricing.aiArtworkCreditCost} Credits / prompt
                    </p>
                  </button>
                </div>

                <textarea
                  rows={3}
                  value={aiPrompt}
                  onChange={(e) => setAiPrompt(e.target.value)}
                  placeholder="Describe your changes (e.g., Switch to deep maroon & gold foil aesthetic, centered layout, crisp serif name)..."
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white focus:border-amber-500 focus:outline-none"
                />

                {/* Quick Prompt Suggestions */}
                <div className="flex flex-wrap gap-1.5">
                  {QUICK_AI_PROMPTS.map((qp) => (
                    <button
                      key={qp}
                      type="button"
                      onClick={() => setAiPrompt(qp)}
                      className="px-2.5 py-1 rounded-lg bg-slate-950 hover:bg-slate-800 border border-slate-800 text-[10px] text-slate-300 text-left"
                    >
                      + {qp.slice(0, 42)}...
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  disabled={aiLoading || !aiPrompt.trim()}
                  onClick={handleRunAiCustomize}
                  className="w-full py-3 rounded-xl bg-gradient-to-r from-amber-500 to-rose-600 hover:from-amber-400 hover:to-rose-500 disabled:opacity-50 text-white font-black flex items-center justify-center gap-2 transition"
                >
                  {aiLoading ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Transforming Mockup with Gemini...</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-4 h-4" />
                      <span>
                        Apply AI Changes (
                        {aiModeType === 'artwork'
                          ? pricing.aiArtworkCreditCost
                          : pricing.aiStyleEditCreditCost}{' '}
                        Credit{aiModeType === 'artwork' ? 's' : ''})
                      </span>
                    </>
                  )}
                </button>

                {aiMessage && (
                  <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 text-[11px] text-amber-300">
                    {aiMessage}
                  </div>
                )}

                {aiHistory.length > 0 && (
                  <div className="space-y-1.5 pt-2 border-t border-slate-800">
                    <span className="text-[10px] font-bold uppercase text-slate-500">
                      AI Revisions (Click to restore)
                    </span>
                    <div className="space-y-1.5 max-h-36 overflow-y-auto">
                      {aiHistory.map((h, i) => (
                        <button
                          key={i}
                          type="button"
                          onClick={() => setWorkingDesign(h.design)}
                          className="w-full p-2 rounded-xl bg-slate-950 hover:bg-slate-800 border border-slate-800 text-left"
                        >
                          <p className="font-bold text-white truncate">&ldquo;{h.prompt}&rdquo;</p>
                          <p className="text-[10px] text-slate-400 truncate">{h.summary}</p>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ================= BUY AI CREDITS MODAL ================= */}
      {showBuyCredits && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={handleRequestCredits}
            className="bg-slate-900 border border-slate-800 rounded-3xl max-w-lg w-full p-6 space-y-5 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-lg font-black text-white flex items-center gap-2">
                  <Coins className="w-5 h-5 text-amber-400" />
                  Buy AI Customization Credits
                </h3>
                <p className="text-xs text-slate-400">
                  Current Balance: <strong className="text-amber-400">{creditAccount?.balance ?? 0} Credits</strong>
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowBuyCredits(false)}
                className="p-2 rounded-xl bg-slate-800 text-slate-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2.5">
              {pricing.creditPacks.map((pack) => (
                <button
                  key={pack.id}
                  type="button"
                  onClick={() => setSelectedPackId(pack.id)}
                  className={`w-full p-3.5 rounded-2xl border text-left flex items-center justify-between transition ${
                    selectedPackId === pack.id
                      ? 'bg-amber-500/15 border-amber-500 text-white'
                      : 'bg-slate-950 border-slate-800 text-slate-300'
                  }`}
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-black">{pack.name}</span>
                      {pack.badge && (
                        <span className="px-2 py-0.5 rounded-full bg-amber-500 text-slate-950 text-[9px] font-black uppercase">
                          {pack.badge}
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-slate-400 mt-0.5">{pack.description}</p>
                  </div>
                  <div className="text-right shrink-0">
                    <span className="text-lg font-black text-emerald-400">₹{pack.priceInr}</span>
                    <span className="block text-[10px] font-bold text-amber-300">
                      {pack.credits} Credits
                    </span>
                  </div>
                </button>
              ))}
            </div>

            <div className="p-3.5 rounded-2xl bg-slate-950 border border-slate-800 space-y-2 text-xs">
              <p className="text-slate-300 font-bold flex items-center gap-1.5">
                <Smartphone className="w-4 h-4 text-amber-400" />
                Upload PhonePe / GPay Screenshot for Selected Pack
              </p>
              <label className="block cursor-pointer">
                <div className="border-2 border-dashed border-slate-700 hover:border-amber-500 rounded-xl p-3 text-center">
                  {creditPayScreenshot ? (
                    <span className="text-emerald-400 font-bold">
                      Payment Screenshot Attached (Click to replace)
                    </span>
                  ) : (
                    <span className="text-amber-300 font-bold">
                      {uploadingCreditPay ? 'Uploading...' : 'Click to Upload UPI Screenshot'}
                    </span>
                  )}
                </div>
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) uploadImage(f, setCreditPayScreenshot, setUploadingCreditPay);
                  }}
                />
              </label>
            </div>

            <button
              type="submit"
              disabled={submittingCreditReq || uploadingCreditPay}
              className="w-full py-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs uppercase tracking-wider transition"
            >
              {submittingCreditReq ? 'Submitting...' : 'Submit Credit Top-Up Request'}
            </button>
          </form>
        </div>
      )}

      {/* ================= FINALIZE & PRINT ORDER CHECKOUT MODAL ================= */}
      {showCheckout && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={handlePlaceOrder}
            className="bg-slate-900 border border-slate-800 rounded-3xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 space-y-5 shadow-2xl text-xs"
          >
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div>
                <h3 className="text-lg font-black text-white">
                  Finalize Visiting Card Print Order
                </h3>
                <p className="text-slate-400">
                  Mode: <strong className="text-rose-400 uppercase">{studioMode}</strong>
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowCheckout(false)}
                className="p-2 rounded-xl bg-slate-800 text-slate-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Sides & Quantity */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="font-bold text-slate-300 block mb-1.5">Printing Sides</label>
                <div className="grid grid-cols-2 gap-2">
                  {(['single', 'double'] as const).map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => setSides(s)}
                      className={`py-2 px-3 rounded-xl border font-bold ${
                        sides === s
                          ? 'bg-rose-600 border-rose-500 text-white'
                          : 'bg-slate-950 border-slate-800 text-slate-400'
                      }`}
                    >
                      {s === 'single' ? 'Single Side' : 'Front + Back'}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="font-bold text-slate-300 block mb-1.5">Quantity</label>
                <div className="grid grid-cols-4 gap-1.5">
                  {pricing.tiers.map((t) => (
                    <button
                      key={t.qty}
                      type="button"
                      onClick={() => setQuantity(t.qty)}
                      className={`py-2 rounded-xl border font-bold ${
                        quantity === t.qty
                          ? 'bg-rose-600 border-rose-500 text-white'
                          : 'bg-slate-950 border-slate-800 text-slate-400'
                      }`}
                    >
                      {t.qty}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Paper Stock */}
            <div>
              <label className="font-bold text-slate-300 block mb-1.5">
                Paper Quality &amp; Lamination
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {pricing.paperStocks.map((ps) => (
                  <button
                    key={ps.id}
                    type="button"
                    onClick={() => setPaperId(ps.id)}
                    className={`p-3 rounded-xl border text-left flex justify-between items-center ${
                      paperId === ps.id
                        ? 'bg-rose-600/20 border-rose-500 text-white'
                        : 'bg-slate-950 border-slate-800 text-slate-300'
                    }`}
                  >
                    <div>
                      <p className="font-bold">{ps.name}</p>
                      <p className="text-[10px] text-slate-400">{ps.description}</p>
                    </div>
                    <span className="font-mono font-bold text-emerald-400">
                      {ps.extraInr === 0 ? 'Included' : `+₹${ps.extraInr}`}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            {/* Price Breakdown */}
            <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 space-y-1.5">
              <div className="flex justify-between text-slate-400">
                <span>
                  Print ({quantity} cards · {sides === 'double' ? 'Front + Back' : 'Single'})
                </span>
                <span>₹{basePrintPrice}</span>
              </div>
              <div className="flex justify-between text-slate-400">
                <span>Paper Upgrade ({selectedPaper.name})</span>
                <span>₹{selectedPaper.extraInr}</span>
              </div>
              {designFeeInr > 0 && (
                <div className="flex justify-between text-sky-400">
                  <span>Professional Gig Designer Fee</span>
                  <span>₹{designFeeInr}</span>
                </div>
              )}
              <div className="flex justify-between text-base font-black text-white pt-2 border-t border-slate-800">
                <span>Total Payable</span>
                <span className="text-emerald-400">₹{finalTotalInr}</span>
              </div>
            </div>

            {/* Pickup vs Delivery & PhonePe/GPay */}
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setFulfillment('pickup')}
                className={`p-3 rounded-xl border flex items-center gap-2 ${
                  fulfillment === 'pickup'
                    ? 'bg-rose-600/20 border-rose-500 text-white'
                    : 'bg-slate-950 border-slate-800 text-slate-400'
                }`}
              >
                <Store className="w-4 h-4 text-rose-400" />
                <span className="font-bold">Store Pickup</span>
              </button>
              <button
                type="button"
                onClick={() => setFulfillment('delivery')}
                className={`p-3 rounded-xl border flex items-center gap-2 ${
                  fulfillment === 'delivery'
                    ? 'bg-rose-600/20 border-rose-500 text-white'
                    : 'bg-slate-950 border-slate-800 text-slate-400'
                }`}
              >
                <Truck className="w-4 h-4 text-sky-400" />
                <span className="font-bold">Home Delivery</span>
              </button>
            </div>

            <input
              type="tel"
              required
              value={customerPhone}
              onChange={(e) => setCustomerPhone(e.target.value)}
              placeholder="Contact Phone Number *"
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white"
            />

            {fulfillment === 'delivery' && (
              <div className="space-y-2">
                <input
                  type="text"
                  required
                  value={street}
                  onChange={(e) => setStreet(e.target.value)}
                  placeholder="Street / House No. *"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white"
                />
                <div className="grid grid-cols-3 gap-2">
                  <input
                    type="text"
                    required
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="City *"
                    className="px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white"
                  />
                  <input
                    type="text"
                    value={stateName}
                    onChange={(e) => setStateName(e.target.value)}
                    placeholder="State"
                    className="px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white"
                  />
                  <input
                    type="text"
                    required
                    value={pincode}
                    onChange={(e) => setPincode(e.target.value)}
                    placeholder="Pincode *"
                    className="px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white"
                  />
                </div>
              </div>
            )}

            <label className="block cursor-pointer">
              <div className="border-2 border-dashed border-amber-500/40 rounded-xl p-3 text-center bg-slate-950">
                {orderPaymentScreenshot ? (
                  <span className="text-emerald-400 font-bold">
                    PhonePe / GPay Screenshot Attached (Click to change)
                  </span>
                ) : (
                  <span className="text-amber-300 font-bold">
                    {uploadingOrderPay
                      ? 'Uploading Screenshot...'
                      : `Upload PhonePe / GPay Screenshot for ₹${finalTotalInr} *`}
                  </span>
                )}
              </div>
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) uploadImage(f, setOrderPaymentScreenshot, setUploadingOrderPay);
                }}
              />
            </label>

            <button
              type="submit"
              disabled={placingOrder || uploadingOrderPay}
              className="w-full py-3.5 rounded-xl bg-gradient-to-r from-rose-600 to-amber-600 hover:from-rose-500 hover:to-amber-500 text-white font-black text-sm flex items-center justify-center gap-2 transition"
            >
              {placingOrder ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Generating 300-DPI Cards &amp; Placing Order...</span>
                </>
              ) : (
                <>
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Confirm &amp; Place Print Order (₹{finalTotalInr})</span>
                </>
              )}
            </button>
          </form>
        </div>
      )}
    </div>
  );
};
