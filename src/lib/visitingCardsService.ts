import { readTable, writeTable } from './db';
import {
  AICreditAccount,
  DEFAULT_VC_PRICING,
  GigLead,
  VISITING_CARD_CATEGORIES,
  VisitingCardDesignSpec,
  VisitingCardLayoutArchetype,
  VisitingCardMockup,
  VisitingCardPricingSettings,
  VisitingCardProfile,
} from '@/types/visitingCards';

const PROFILES_TABLE = 'vc_profiles';
const TEMPLATES_TABLE = 'vc_templates';
const CREDITS_TABLE = 'vc_credits';
const LEADS_TABLE = 'vc_gig_leads';
const SETTINGS_TABLE = 'vc_settings';

interface PaletteSeed {
  styleTag: string;
  archetype: VisitingCardLayoutArchetype;
  bgColor: string;
  bgGradient?: string;
  accentColor: string;
  textColor: string;
  mutedColor: string;
  fontFamily: string;
  backBgColor: string;
  backTextColor: string;
  overlayPattern: VisitingCardDesignSpec['overlayPattern'];
}

const ARCHETYPE_PALETTES: PaletteSeed[] = [
  {
    styleTag: 'Executive Dark',
    archetype: 'executive-dark',
    bgColor: '#0f172a',
    bgGradient: 'linear-gradient(135deg, #0f172a 0%, #1e293b 100%)',
    accentColor: '#f59e0b',
    textColor: '#f8fafc',
    mutedColor: '#94a3b8',
    fontFamily: 'Montserrat, sans-serif',
    backBgColor: '#020617',
    backTextColor: '#f59e0b',
    overlayPattern: 'gold-foil',
  },
  {
    styleTag: 'Minimal Clean',
    archetype: 'minimal-clean',
    bgColor: '#ffffff',
    accentColor: '#e11d48',
    textColor: '#0f172a',
    mutedColor: '#475569',
    fontFamily: 'Inter, sans-serif',
    backBgColor: '#0f172a',
    backTextColor: '#ffffff',
    overlayPattern: 'none',
  },
  {
    styleTag: 'Luxury Gold Frame',
    archetype: 'luxury-border',
    bgColor: '#18181b',
    bgGradient: 'linear-gradient(145deg, #18181b 0%, #27272a 100%)',
    accentColor: '#d4af37',
    textColor: '#fafafa',
    mutedColor: '#d4d4d8',
    fontFamily: 'Georgia, serif',
    backBgColor: '#111113',
    backTextColor: '#d4af37',
    overlayPattern: 'gold-foil',
  },
  {
    styleTag: 'Emerald Accent Bar',
    archetype: 'left-bar',
    bgColor: '#f8fafc',
    accentColor: '#059669',
    textColor: '#064e3b',
    mutedColor: '#475569',
    fontFamily: 'Poppins, sans-serif',
    backBgColor: '#064e3b',
    backTextColor: '#ecfdf5',
    overlayPattern: 'dots',
  },
  {
    styleTag: 'Royal Split Diagonal',
    archetype: 'split-diagonal',
    bgColor: '#ffffff',
    accentColor: '#1d4ed8',
    textColor: '#0f172a',
    mutedColor: '#64748b',
    fontFamily: 'Montserrat, sans-serif',
    backBgColor: '#1e3a8a',
    backTextColor: '#ffffff',
    overlayPattern: 'grid',
  },
  {
    styleTag: 'Centered Crest',
    archetype: 'centered-crest',
    bgColor: '#faf5ff',
    bgGradient: 'linear-gradient(135deg, #faf5ff 0%, #f3e8ff 100%)',
    accentColor: '#7c3aed',
    textColor: '#2e1065',
    mutedColor: '#6b21a8',
    fontFamily: 'Georgia, serif',
    backBgColor: '#3b0764',
    backTextColor: '#f3e8ff',
    overlayPattern: 'waves',
  },
  {
    styleTag: 'Top Horizon Band',
    archetype: 'top-band',
    bgColor: '#fffbeb',
    accentColor: '#b45309',
    textColor: '#1c1917',
    mutedColor: '#57534e',
    fontFamily: 'Inter, sans-serif',
    backBgColor: '#451a03',
    backTextColor: '#fde68a',
    overlayPattern: 'none',
  },
  {
    styleTag: 'Corner Architectural',
    archetype: 'corner-frame',
    bgColor: '#0c4a6e',
    bgGradient: 'linear-gradient(135deg, #082f49 0%, #0369a1 100%)',
    accentColor: '#38bdf8',
    textColor: '#ffffff',
    mutedColor: '#bae6fd',
    fontFamily: 'Montserrat, sans-serif',
    backBgColor: '#082f49',
    backTextColor: '#38bdf8',
    overlayPattern: 'grid',
  },
  {
    styleTag: 'Modern Pill Studio',
    archetype: 'modern-pill',
    bgColor: '#fdf2f8',
    bgGradient: 'linear-gradient(135deg, #fff1f2 0%, #ffe4e6 100%)',
    accentColor: '#e11d48',
    textColor: '#1f2937',
    mutedColor: '#6b7280',
    fontFamily: 'Poppins, sans-serif',
    backBgColor: '#881337',
    backTextColor: '#fff1f2',
    overlayPattern: 'dots',
  },
];

// Category-specific accent tweaks so every category feels distinct across 108+ mockups
const CATEGORY_ACCENT_OVERRIDES: Record<string, string[]> = {
  'Personal & Lifestyle': ['#e11d48', '#6366f1', '#0ea5e9'],
  'Corporate & Executive': ['#1e40af', '#0f766e', '#d97706'],
  'Doctor & Healthcare': ['#0284c7', '#059669', '#0d9488'],
  'Advocate & Legal': ['#b45309', '#78350f', '#991b1b'],
  'Real Estate & Builders': ['#d97706', '#0f766e', '#1d4ed8'],
  'Tech & Freelancer': ['#7c3aed', '#06b6d4', '#ec4899'],
  'CA, Finance & Tax': ['#15803d', '#1e3a8a', '#b45309'],
  'Salon, Spa & Beauty': ['#db2777', '#9333ea', '#be185d'],
  'Restaurant & Hospitality': ['#ea580c', '#dc2626', '#ca8a04'],
  'Retail & Boutique': ['#c026d3', '#e11d48', '#f59e0b'],
  'Education & Coaching': ['#2563eb', '#16a34a', '#ea580c'],
  'Creative & Photography': ['#f43f5e', '#8b5cf6', '#14b8a6'],
};

function generateSeededMockups(): VisitingCardMockup[] {
  const list: VisitingCardMockup[] = [];
  const now = new Date().toISOString();

  VISITING_CARD_CATEGORIES.forEach((cat, catIdx) => {
    const overrides = CATEGORY_ACCENT_OVERRIDES[cat] || [];
    const shortCat = cat.split('&')[0].trim();

    ARCHETYPE_PALETTES.forEach((pal, palIdx) => {
      // Vary accent color slightly per category for organic diversity
      const accent =
        palIdx % 3 === 1 && overrides.length > 0
          ? overrides[palIdx % overrides.length]
          : pal.accentColor;

      list.push({
        id: `vc_seed_${catIdx}_${palIdx}`,
        name: `${shortCat} · ${pal.styleTag}`,
        category: cat,
        styleTag: pal.styleTag,
        suitableFor:
          cat === 'Personal & Lifestyle' ? 'personal' : 'professional',
        design: {
          archetype: pal.archetype,
          bgColor: pal.bgColor,
          bgGradient: pal.bgGradient,
          accentColor: accent,
          textColor: pal.textColor,
          mutedColor: pal.mutedColor,
          fontFamily: pal.fontFamily,
          backBgColor: pal.backBgColor,
          backTextColor: pal.backTextColor,
          overlayPattern: pal.overlayPattern,
          align: pal.archetype === 'centered-crest' ? 'center' : 'left',
          nameScale: 1,
          showLogo: true,
          showQr: true,
        },
        isActive: true,
        createdBy: 'PrintAvenue Studio',
        createdAt: now,
      });
    });
  });

  return list; // 12 categories * 9 styles = 108 unique visiting card mockups
}

function ensureTemplatesSeeded(): VisitingCardMockup[] {
  const current = readTable<VisitingCardMockup>(TEMPLATES_TABLE);
  if (current.length === 0) {
    const seeded = generateSeededMockups();
    writeTable(TEMPLATES_TABLE, seeded);
    return seeded;
  }
  return current;
}

export async function getAllVisitingCardMockups(includeInactive = false): Promise<VisitingCardMockup[]> {
  const list = ensureTemplatesSeeded();
  return includeInactive ? list : list.filter((m) => m.isActive !== false);
}

export async function saveVisitingCardMockup(mockup: VisitingCardMockup): Promise<VisitingCardMockup> {
  const list = ensureTemplatesSeeded();
  const idx = list.findIndex((m) => m.id === mockup.id);
  if (idx >= 0) {
    list[idx] = mockup;
  } else {
    list.unshift(mockup);
  }
  writeTable(TEMPLATES_TABLE, list);
  return mockup;
}

export async function deleteVisitingCardMockup(id: string): Promise<void> {
  const list = ensureTemplatesSeeded();
  writeTable(
    TEMPLATES_TABLE,
    list.filter((m) => m.id !== id)
  );
}

// ---------- Customer Profiles ----------
export async function getVisitingCardProfile(email: string): Promise<VisitingCardProfile | null> {
  const profiles = readTable<VisitingCardProfile>(PROFILES_TABLE);
  return profiles.find((p) => p.email.toLowerCase() === email.trim().toLowerCase()) || null;
}

export async function saveVisitingCardProfile(profile: VisitingCardProfile): Promise<VisitingCardProfile> {
  const profiles = readTable<VisitingCardProfile>(PROFILES_TABLE);
  const idx = profiles.findIndex(
    (p) => p.email.toLowerCase() === profile.email.trim().toLowerCase()
  );
  const record: VisitingCardProfile = {
    ...profile,
    email: profile.email.trim().toLowerCase(),
    updatedAt: new Date().toISOString(),
  };
  if (idx >= 0) {
    profiles[idx] = record;
  } else {
    profiles.unshift(record);
  }
  writeTable(PROFILES_TABLE, profiles);
  return record;
}

// ---------- Pricing Settings ----------
export async function getVisitingCardPricing(): Promise<VisitingCardPricingSettings> {
  const rows = readTable<VisitingCardPricingSettings>(SETTINGS_TABLE);
  if (rows.length === 0) {
    writeTable(SETTINGS_TABLE, [DEFAULT_VC_PRICING]);
    return DEFAULT_VC_PRICING;
  }
  return rows[0];
}

export async function saveVisitingCardPricing(
  settings: VisitingCardPricingSettings
): Promise<VisitingCardPricingSettings> {
  writeTable(SETTINGS_TABLE, [settings]);
  return settings;
}

// ---------- AI Credits Wallet & Purchases ----------
export async function getAllCreditAccounts(): Promise<AICreditAccount[]> {
  return readTable<AICreditAccount>(CREDITS_TABLE);
}

export async function getCreditAccount(email: string): Promise<AICreditAccount> {
  const accounts = readTable<AICreditAccount>(CREDITS_TABLE);
  const norm = email.trim().toLowerCase();
  const existing = accounts.find((a) => a.email.toLowerCase() === norm);
  if (existing) return existing;

  const fresh: AICreditAccount = {
    email: norm,
    balance: 0,
    totalPurchased: 0,
    totalUsed: 0,
    history: [],
  };
  accounts.push(fresh);
  writeTable(CREDITS_TABLE, accounts);
  return fresh;
}

export async function requestCreditPackPurchase(params: {
  email: string;
  packId: string;
  paymentScreenshotUrl: string;
}): Promise<AICreditAccount> {
  const pricing = await getVisitingCardPricing();
  const pack = pricing.creditPacks.find((p) => p.id === params.packId);
  if (!pack) {
    throw new Error('Selected credit pack was not found.');
  }

  const accounts = readTable<AICreditAccount>(CREDITS_TABLE);
  const norm = params.email.trim().toLowerCase();
  let acc = accounts.find((a) => a.email.toLowerCase() === norm);
  if (!acc) {
    acc = {
      email: norm,
      balance: 0,
      totalPurchased: 0,
      totalUsed: 0,
      history: [],
    };
    accounts.push(acc);
  }

  acc.history.unshift({
    id: `cred_req_${Date.now()}`,
    type: 'purchase_pending',
    credits: pack.credits,
    amountInr: pack.priceInr,
    packName: pack.name,
    note: `Requested ${pack.credits} AI credits (₹${pack.priceInr}) — awaiting UPI screenshot verification`,
    paymentScreenshotUrl: params.paymentScreenshotUrl,
    status: 'pending',
    createdAt: new Date().toISOString(),
  });

  writeTable(CREDITS_TABLE, accounts);
  return acc;
}

export async function reviewCreditPurchase(params: {
  email: string;
  txId: string;
  approve: boolean;
}): Promise<AICreditAccount> {
  const accounts = readTable<AICreditAccount>(CREDITS_TABLE);
  const norm = params.email.trim().toLowerCase();
  const acc = accounts.find((a) => a.email.toLowerCase() === norm);
  if (!acc) throw new Error('Customer credit account not found.');

  const tx = acc.history.find((h) => h.id === params.txId);
  if (!tx) throw new Error('Transaction not found.');
  if (tx.status !== 'pending') throw new Error('Transaction has already been reviewed.');

  if (params.approve) {
    tx.status = 'approved';
    tx.type = 'purchase_approved';
    tx.note = `Approved: +${tx.credits} AI credits added (${tx.packName || 'Credit Pack'})`;
    acc.balance += tx.credits;
    acc.totalPurchased += tx.credits;
  } else {
    tx.status = 'rejected';
    tx.note = `Rejected by Admin (${tx.packName || 'Credit Pack'})`;
  }

  writeTable(CREDITS_TABLE, accounts);
  return acc;
}

export async function grantBonusCredits(params: {
  email: string;
  credits: number;
  note?: string;
}): Promise<AICreditAccount> {
  const accounts = readTable<AICreditAccount>(CREDITS_TABLE);
  const norm = params.email.trim().toLowerCase();
  let acc = accounts.find((a) => a.email.toLowerCase() === norm);
  if (!acc) {
    acc = { email: norm, balance: 0, totalPurchased: 0, totalUsed: 0, history: [] };
    accounts.push(acc);
  }

  acc.balance += params.credits;
  acc.totalPurchased += params.credits;
  acc.history.unshift({
    id: `cred_grant_${Date.now()}`,
    type: 'admin_grant',
    credits: params.credits,
    note: params.note || `Admin granted +${params.credits} AI credits`,
    status: 'approved',
    createdAt: new Date().toISOString(),
  });

  writeTable(CREDITS_TABLE, accounts);
  return acc;
}

export async function deductCredits(params: {
  email: string;
  credits: number;
  note: string;
}): Promise<AICreditAccount> {
  const accounts = readTable<AICreditAccount>(CREDITS_TABLE);
  const norm = params.email.trim().toLowerCase();
  const acc = accounts.find((a) => a.email.toLowerCase() === norm);
  if (!acc || acc.balance < params.credits) {
    throw new Error('Insufficient AI credits.');
  }

  acc.balance -= params.credits;
  acc.totalUsed += params.credits;
  acc.history.unshift({
    id: `cred_use_${Date.now()}`,
    type: 'usage',
    credits: -params.credits,
    note: params.note,
    status: 'approved',
    createdAt: new Date().toISOString(),
  });

  writeTable(CREDITS_TABLE, accounts);
  return acc;
}

// ---------- Gig Worker Leads ----------
export async function getAllGigLeads(): Promise<GigLead[]> {
  return readTable<GigLead>(LEADS_TABLE);
}

export async function createGigLead(lead: Omit<GigLead, 'id' | 'createdAt' | 'updatedAt' | 'status' | 'messages'>): Promise<GigLead> {
  const leads = readTable<GigLead>(LEADS_TABLE);
  const now = new Date().toISOString();
  const newLead: GigLead = {
    ...lead,
    id: `LEAD-${Math.floor(1000 + Math.random() * 9000)}`,
    createdAt: now,
    updatedAt: now,
    status: 'Open',
    messages: [
      {
        senderRole: 'customer',
        senderName: lead.customerName,
        text: lead.brief || 'Requested professional designer support for visiting card.',
        timestamp: now,
      },
    ],
  };
  leads.unshift(newLead);
  writeTable(LEADS_TABLE, leads);
  return newLead;
}

export async function updateGigLead(
  leadId: string,
  updater: (lead: GigLead) => GigLead
): Promise<GigLead> {
  const leads = readTable<GigLead>(LEADS_TABLE);
  const idx = leads.findIndex((l) => l.id === leadId);
  if (idx < 0) throw new Error('Lead not found');
  const updated = updater(leads[idx]);
  updated.updatedAt = new Date().toISOString();
  leads[idx] = updated;
  writeTable(LEADS_TABLE, leads);
  return updated;
}
