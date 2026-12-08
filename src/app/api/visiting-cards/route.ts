import { NextRequest, NextResponse } from 'next/server';
import {
  deleteVisitingCardMockup,
  getAllVisitingCardMockups,
  getVisitingCardPricing,
  getVisitingCardProfile,
  saveVisitingCardMockup,
  saveVisitingCardPricing,
  saveVisitingCardProfile,
} from '@/lib/visitingCardsService';
import {
  VisitingCardMockup,
  VisitingCardPricingSettings,
  VisitingCardProfile,
} from '@/types/visitingCards';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const email = searchParams.get('email');
    const includeInactive = searchParams.get('all') === 'true';

    const [mockups, pricing, profile] = await Promise.all([
      getAllVisitingCardMockups(includeInactive),
      getVisitingCardPricing(),
      email ? getVisitingCardProfile(email) : Promise.resolve(null),
    ]);

    return NextResponse.json({ mockups, pricing, profile });
  } catch (err: unknown) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to load visiting cards data' },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { action } = body;

    if (action === 'save_profile') {
      const profile = body.profile as VisitingCardProfile;
      if (!profile?.email || !profile?.fullName) {
        return NextResponse.json(
          { error: 'Email and Full Name are required.' },
          { status: 400 }
        );
      }
      const saved = await saveVisitingCardProfile(profile);
      return NextResponse.json({ success: true, profile: saved });
    }

    if (action === 'save_mockup') {
      const mockup = body.mockup as VisitingCardMockup;
      if (!mockup?.name || !mockup?.category || !mockup?.design) {
        return NextResponse.json(
          { error: 'Mockup name, category, and design spec are required.' },
          { status: 400 }
        );
      }
      const saved = await saveVisitingCardMockup({
        ...mockup,
        id: mockup.id || `vc_custom_${Date.now()}`,
        isActive: mockup.isActive !== false,
        createdAt: mockup.createdAt || new Date().toISOString(),
      });
      return NextResponse.json({ success: true, mockup: saved }, { status: 201 });
    }

    if (action === 'save_pricing') {
      const settings = body.pricing as VisitingCardPricingSettings;
      if (!settings?.tiers || !settings?.creditPacks) {
        return NextResponse.json({ error: 'Invalid pricing configuration' }, { status: 400 });
      }
      const saved = await saveVisitingCardPricing(settings);
      return NextResponse.json({ success: true, pricing: saved });
    }

    return NextResponse.json({ error: 'Unknown action' }, { status: 400 });
  } catch (err: unknown) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to update visiting cards' },
      { status: 500 }
    );
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get('id');
    if (!id) {
      return NextResponse.json({ error: 'Mockup id is required' }, { status: 400 });
    }
    await deleteVisitingCardMockup(id);
    return NextResponse.json({ success: true });
  } catch (err: unknown) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to delete mockup' },
      { status: 500 }
    );
  }
}
