export type VisitingCardPurpose = 'personal' | 'professional';

export type VisitingCardStudioMode = 'studio' | 'gig' | 'ai';

export type VisitingCardLayoutArchetype =
  | 'left-bar'
  | 'centered-crest'
  | 'split-diagonal'
  | 'top-band'
  | 'corner-frame'
  | 'luxury-border'
  | 'minimal-clean'
  | 'modern-pill'
  | 'executive-dark';

export interface VisitingCardProfile {
  userId: string;
  email: string;
  purpose: VisitingCardPurpose;
  businessCategory: string;
  fullName: string;
  designation: string;
  companyName: string;
  tagline: string;
  phone: string;
  cardEmail: string;
  website: string;
  address: string;
  logoUrl?: string;
  showQr?: boolean;
  updatedAt: string;
}

export interface VisitingCardDesignSpec {
  archetype: VisitingCardLayoutArchetype;
  bgColor: string;
  bgGradient?: string;
  accentColor: string;
  textColor: string;
  mutedColor: string;
  fontFamily: string;
  backBgColor: string;
  backTextColor: string;
  aiBackgroundUrl?: string; // Optional AI-generated / custom raster backdrop
  overlayPattern?: 'none' | 'dots' | 'grid' | 'waves' | 'gold-foil';
  align?: 'left' | 'center' | 'right';
  nameScale?: number; // 0.85 - 1.4
  showLogo?: boolean;
  showQr?: boolean;
}

export interface VisitingCardMockup {
  id: string;
  name: string;
  category: string;
  styleTag: string;
  suitableFor: VisitingCardPurpose | 'both';
  design: VisitingCardDesignSpec;
  isActive: boolean;
  createdBy?: string;
  createdAt: string;
}

export interface AICreditPack {
  id: string;
  name: string;
  credits: number;
  priceInr: number;
  badge?: string;
  description: string;
}

export interface VisitingCardPricingSettings {
  tiers: {
    qty: number;
    singleSideInr: number;
    doubleSideInr: number;
  }[];
  paperStocks: {
    id: string;
    name: string;
    extraInr: number;
    description: string;
  }[];
  gigSupportFeeInr: number; // Charged to customer for Option 2
  gigWorkerPayoutInr: number; // Paid to Gig Worker from support fee
  aiStyleEditCreditCost: number; // Credits per Gemini design prompt (e.g., 1)
  aiArtworkCreditCost: number; // Credits per Gemini raster background prompt (e.g., 2)
  creditPacks: AICreditPack[];
}

export interface AICreditAccount {
  email: string;
  balance: number;
  totalPurchased: number;
  totalUsed: number;
  history: {
    id: string;
    type: 'purchase_pending' | 'purchase_approved' | 'usage' | 'admin_grant';
    credits: number;
    amountInr?: number;
    packName?: string;
    note: string;
    paymentScreenshotUrl?: string;
    status?: 'pending' | 'approved' | 'rejected';
    createdAt: string;
  }[];
}

export type GigLeadStatus =
  | 'Open'
  | 'Claimed'
  | 'Proof Submitted'
  | 'Revision Requested'
  | 'Approved';

export interface GigLead {
  id: string;
  createdAt: string;
  updatedAt: string;
  customerId: string;
  customerEmail: string;
  customerName: string;
  customerPhone: string;
  profile: VisitingCardProfile;
  baseMockupId: string;
  baseMockupName: string;
  baseDesign: VisitingCardDesignSpec;
  brief: string;
  referenceUrls: string[];
  designFeeInr: number;
  workerPayoutInr: number;
  status: GigLeadStatus;
  assignedWorkerId?: string;
  assignedWorkerName?: string;
  assignedWorkerEmail?: string;
  proofFrontUrl?: string;
  proofBackUrl?: string;
  messages: {
    senderRole: 'customer' | 'gig_worker' | 'admin';
    senderName: string;
    text: string;
    timestamp: string;
  }[];
}

export const VISITING_CARD_CATEGORIES = [
  'Personal & Lifestyle',
  'Corporate & Executive',
  'Doctor & Healthcare',
  'Advocate & Legal',
  'Real Estate & Builders',
  'Tech & Freelancer',
  'CA, Finance & Tax',
  'Salon, Spa & Beauty',
  'Restaurant & Hospitality',
  'Retail & Boutique',
  'Education & Coaching',
  'Creative & Photography',
] as const;

export const DEFAULT_VC_PRICING: VisitingCardPricingSettings = {
  tiers: [
    { qty: 100, singleSideInr: 249, doubleSideInr: 349 },
    { qty: 250, singleSideInr: 449, doubleSideInr: 599 },
    { qty: 500, singleSideInr: 749, doubleSideInr: 949 },
    { qty: 1000, singleSideInr: 1199, doubleSideInr: 1499 },
  ],
  paperStocks: [
    { id: 'matte-350', name: '350 GSM Classic Matte', extraInr: 0, description: 'Crisp smooth finish' },
    { id: 'gloss-350', name: '350 GSM Gloss Coat', extraInr: 50, description: 'Vibrant photo shine' },
    { id: 'velvet-400', name: '400 GSM Velvet Soft-Touch', extraInr: 150, description: 'Ultra-luxury feel' },
    { id: 'spot-uv', name: '400 GSM Matte + Spot UV', extraInr: 250, description: 'Raised glossy highlights' },
    { id: 'textured-ivory', name: '350 GSM Textured Ivory', extraInr: 120, description: 'Fine linen weave' },
  ],
  gigSupportFeeInr: 199,
  gigWorkerPayoutInr: 150,
  aiStyleEditCreditCost: 1,
  aiArtworkCreditCost: 2,
  creditPacks: [
    {
      id: 'pack-starter',
      name: 'Starter AI Pack',
      credits: 10,
      priceInr: 49,
      description: 'Up to 10 AI style redesigns (~₹4.90/edit)',
    },
    {
      id: 'pack-pro',
      name: 'Pro Studio Pack',
      credits: 30,
      priceInr: 99,
      badge: 'Best Value',
      description: '30 AI credits (~₹3.30/edit) for heavy customization',
    },
    {
      id: 'pack-agency',
      name: 'Agency Bulk Pack',
      credits: 100,
      priceInr: 249,
      badge: '60% Savings',
      description: '100 AI credits (~₹2.49/edit) for teams & brands',
    },
  ],
};
