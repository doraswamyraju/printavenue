import { NextRequest, NextResponse } from 'next/server';
import {
  getAllCreditAccounts,
  getCreditAccount,
  grantBonusCredits,
  requestCreditPackPurchase,
  reviewCreditPurchase,
} from '@/lib/visitingCardsService';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const email = searchParams.get('email');
    const all = searchParams.get('all') === 'true';

    if (all) {
      const accounts = await getAllCreditAccounts();
      return NextResponse.json({ accounts });
    }

    if (!email) {
      return NextResponse.json({ error: 'email is required' }, { status: 400 });
    }

    const account = await getCreditAccount(email);
    return NextResponse.json({ account });
  } catch (err: unknown) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to load AI credits' },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { action } = body;

    if (action === 'request_purchase') {
      const { email, packId, paymentScreenshotUrl } = body;
      if (!email || !packId || !paymentScreenshotUrl) {
        return NextResponse.json(
          { error: 'Email, credit pack, and payment screenshot are required.' },
          { status: 400 }
        );
      }
      const account = await requestCreditPackPurchase({
        email,
        packId,
        paymentScreenshotUrl,
      });
      return NextResponse.json({ success: true, account }, { status: 201 });
    }

    if (action === 'review_purchase') {
      const { email, txId, approve } = body;
      if (!email || !txId || typeof approve !== 'boolean') {
        return NextResponse.json({ error: 'Missing review fields' }, { status: 400 });
      }
      const account = await reviewCreditPurchase({ email, txId, approve });
      return NextResponse.json({ success: true, account });
    }

    if (action === 'admin_grant') {
      const { email, credits, note } = body;
      if (!email || !credits || Number(credits) <= 0) {
        return NextResponse.json({ error: 'Valid email and positive credits required' }, { status: 400 });
      }
      const account = await grantBonusCredits({
        email,
        credits: Number(credits),
        note,
      });
      return NextResponse.json({ success: true, account });
    }

    return NextResponse.json({ error: 'Unknown action' }, { status: 400 });
  } catch (err: unknown) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Credit action failed' },
      { status: 400 }
    );
  }
}
