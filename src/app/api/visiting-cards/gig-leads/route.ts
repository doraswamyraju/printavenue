import { NextRequest, NextResponse } from 'next/server';
import {
  createGigLead,
  getAllGigLeads,
  getVisitingCardPricing,
  updateGigLead,
} from '@/lib/visitingCardsService';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const email = searchParams.get('email');
    const role = searchParams.get('role');

    let leads = await getAllGigLeads();
    if (role === 'customer' && email) {
      leads = leads.filter(
        (l) => l.customerEmail.toLowerCase() === email.trim().toLowerCase()
      );
    }

    return NextResponse.json({ leads });
  } catch (err: unknown) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to fetch gig leads' },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const pricing = await getVisitingCardPricing();

    if (!body.customerEmail || !body.profile || !body.baseMockupId) {
      return NextResponse.json(
        { error: 'Customer profile and base mockup are required to broadcast lead.' },
        { status: 400 }
      );
    }

    const lead = await createGigLead({
      customerId: body.customerId || body.customerEmail,
      customerEmail: body.customerEmail,
      customerName: body.customerName || body.profile.fullName,
      customerPhone: body.customerPhone || body.profile.phone || '',
      profile: body.profile,
      baseMockupId: body.baseMockupId,
      baseMockupName: body.baseMockupName || 'Visiting Card Mockup',
      baseDesign: body.baseDesign,
      brief: body.brief || '',
      referenceUrls: body.referenceUrls || [],
      designFeeInr: pricing.gigSupportFeeInr,
      workerPayoutInr: pricing.gigWorkerPayoutInr,
    });

    return NextResponse.json({ success: true, lead }, { status: 201 });
  } catch (err: unknown) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to broadcast gig lead' },
      { status: 500 }
    );
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const body = await req.json();
    const { leadId, action } = body;
    if (!leadId || !action) {
      return NextResponse.json({ error: 'leadId and action are required' }, { status: 400 });
    }

    const updated = await updateGigLead(leadId, (lead) => {
      const now = new Date().toISOString();

      if (action === 'claim') {
        if (lead.status !== 'Open') {
          throw new Error('Lead has already been claimed by a designer.');
        }
        return {
          ...lead,
          status: 'Claimed',
          assignedWorkerId: body.workerId,
          assignedWorkerName: body.workerName,
          assignedWorkerEmail: body.workerEmail,
          messages: [
            ...lead.messages,
            {
              senderRole: 'gig_worker',
              senderName: body.workerName || 'Designer',
              text: 'Claimed this project and started working on your visiting card design.',
              timestamp: now,
            },
          ],
        };
      }

      if (action === 'submit_proof') {
        if (!body.proofFrontUrl) {
          throw new Error('Front proof artwork is required.');
        }
        return {
          ...lead,
          status: 'Proof Submitted',
          proofFrontUrl: body.proofFrontUrl,
          proofBackUrl: body.proofBackUrl || lead.proofBackUrl,
          messages: [
            ...lead.messages,
            {
              senderRole: 'gig_worker',
              senderName: body.workerName || lead.assignedWorkerName || 'Designer',
              text: body.note || 'Uploaded new front/back visiting card proof for your review.',
              timestamp: now,
            },
          ],
        };
      }

      if (action === 'request_revision') {
        return {
          ...lead,
          status: 'Revision Requested',
          messages: [
            ...lead.messages,
            {
              senderRole: 'customer',
              senderName: lead.customerName,
              text: body.note || 'Requested design adjustments.',
              timestamp: now,
            },
          ],
        };
      }

      if (action === 'approve') {
        return {
          ...lead,
          status: 'Approved',
          messages: [
            ...lead.messages,
            {
              senderRole: 'customer',
              senderName: lead.customerName,
              text: 'Approved final design! Proceeding to print order.',
              timestamp: now,
            },
          ],
        };
      }

      if (action === 'message') {
        return {
          ...lead,
          messages: [
            ...lead.messages,
            {
              senderRole: body.senderRole || 'customer',
              senderName: body.senderName || 'User',
              text: body.text || '',
              timestamp: now,
            },
          ],
        };
      }

      throw new Error('Unknown gig lead action');
    });

    return NextResponse.json({ success: true, lead: updated });
  } catch (err: unknown) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to update gig lead' },
      { status: 400 }
    );
  }
}
