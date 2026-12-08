import { NextRequest, NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';
import {
  deductCredits,
  getCreditAccount,
  getVisitingCardPricing,
} from '@/lib/visitingCardsService';
import { VisitingCardDesignSpec } from '@/types/visitingCards';

export const dynamic = 'force-dynamic';

async function generateCustomBackdropImage(
  apiKey: string,
  prompt: string,
  bgColor: string,
  accentColor: string
): Promise<string | null> {
  try {
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-image:generateContent?key=${encodeURIComponent(
      apiKey
    )}`;

    const res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [
          {
            parts: [
              {
                text: `Create a horizontal 16:9 luxury visiting card background texture and subtle border/artistic motif inspired by: "${prompt}". Primary base tone ${bgColor}, accent highlight ${accentColor}. STRICT RULE: DO NOT draw any text, letters, numbers, logos, QR codes, or words anywhere in the image — clean decorative background artwork only so crisp vector typography can be overlaid cleanly.`,
              },
            ],
          },
        ],
        generationConfig: {
          responseModalities: ['IMAGE'],
        },
      }),
    });

    if (!res.ok) return null;
    const json = await res.json();
    const parts = json?.candidates?.[0]?.content?.parts || [];
    const imgPart = parts.find((p: any) => p.inlineData?.data);
    if (!imgPart?.inlineData?.data) return null;

    const uploadsDir = path.join(process.cwd(), 'public', 'uploads');
    if (!fs.existsSync(uploadsDir)) {
      fs.mkdirSync(uploadsDir, { recursive: true });
    }
    const filename = `ai_vc_${Date.now()}_${Math.random().toString(36).slice(2, 7)}.png`;
    const filePath = path.join(uploadsDir, filename);
    fs.writeFileSync(filePath, Buffer.from(imgPart.inlineData.data, 'base64'));
    return `/uploads/${filename}`;
  } catch {
    return null;
  }
}

export async function POST(req: NextRequest) {
  try {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return NextResponse.json(
        {
          error:
            'GEMINI_API_KEY is not configured on the server (.env / .env.local). Add it on the VPS to activate AI customization.',
        },
        { status: 503 }
      );
    }

    const body = await req.json();
    const {
      email,
      prompt,
      baseDesign,
      profile,
      aiMode = 'style', // 'style' (1 credit) or 'artwork' (2 credits)
    } = body as {
      email: string;
      prompt: string;
      baseDesign: VisitingCardDesignSpec;
      profile?: { businessCategory?: string; companyName?: string; purpose?: string };
      aiMode?: 'style' | 'artwork';
    };

    if (!email || !prompt?.trim() || !baseDesign) {
      return NextResponse.json(
        { error: 'Customer email, base mockup design, and prompt are required.' },
        { status: 400 }
      );
    }

    const pricing = await getVisitingCardPricing();
    const requiredCredits =
      aiMode === 'artwork'
        ? pricing.aiArtworkCreditCost
        : pricing.aiStyleEditCreditCost;

    const account = await getCreditAccount(email);
    if (account.balance < requiredCredits) {
      return NextResponse.json(
        {
          error: `Insufficient AI credits. Need ${requiredCredits} credit(s), current balance is ${account.balance}.`,
          code: 'INSUFFICIENT_CREDITS',
          requiredCredits,
          currentBalance: account.balance,
        },
        { status: 402 }
      );
    }

    // Call Gemini 2.5 Flash to transform layout tokens & color/typography specs cleanly
    const systemInstruction = `You are PrintAvenue's expert print visiting-card art director.
Given the customer's current VisitingCardDesignSpec JSON, their business category, and their requested edit prompt, return an updated JSON design spec with high print legibility and contrast.

Allowed values:
- archetype: "left-bar" | "centered-crest" | "split-diagonal" | "top-band" | "corner-frame" | "luxury-border" | "minimal-clean" | "modern-pill" | "executive-dark"
- fontFamily: "Inter, sans-serif" | "Montserrat, sans-serif" | "Poppins, sans-serif" | "Georgia, serif" | "cursive" | "monospace"
- overlayPattern: "none" | "dots" | "grid" | "waves" | "gold-foil"
- align: "left" | "center" | "right"
- nameScale: number between 0.85 and 1.35
- All colors must be valid 6-digit hex strings (#RRGGBB), ensuring strong contrast between bgColor and textColor / mutedColor.

Return ONLY valid JSON matching:
{
  "design": {
    "archetype": string,
    "bgColor": string,
    "bgGradient": string | null,
    "accentColor": string,
    "textColor": string,
    "mutedColor": string,
    "fontFamily": string,
    "backBgColor": string,
    "backTextColor": string,
    "overlayPattern": string,
    "align": string,
    "nameScale": number,
    "showLogo": boolean,
    "showQr": boolean
  },
  "summary": string
}`;

    const geminiEndpoint = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(
      apiKey
    )}`;

    const userPayload = `Customer Category: ${profile?.businessCategory || 'General'} (${profile?.purpose || 'professional'})
Company: ${profile?.companyName || ''}
Current Base Mockup Spec:
${JSON.stringify(baseDesign, null, 2)}

Customer Change Prompt:
"${prompt.trim()}"`;

    const geminiRes = await fetch(geminiEndpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [
          {
            role: 'user',
            parts: [{ text: `${systemInstruction}\n\n${userPayload}` }],
          },
        ],
        generationConfig: {
          temperature: 0.65,
          responseMimeType: 'application/json',
        },
      }),
    });

    if (!geminiRes.ok) {
      const errText = await geminiRes.text();
      return NextResponse.json(
        { error: `Gemini API failed (${geminiRes.status}): ${errText.slice(0, 200)}` },
        { status: 502 }
      );
    }

    const geminiData = await geminiRes.json();
    const rawText = geminiData?.candidates?.[0]?.content?.parts?.[0]?.text || '';
    const parsed = JSON.parse(rawText);
    const updatedSpec: VisitingCardDesignSpec = {
      ...baseDesign,
      ...(parsed.design || {}),
      bgGradient: parsed.design?.bgGradient || undefined,
    };

    // If customer chose Full Artwork Mode (2 credits), generate custom decorative backdrop image
    let creditsCharged = pricing.aiStyleEditCreditCost;
    if (aiMode === 'artwork') {
      const generatedBgUrl = await generateCustomBackdropImage(
        apiKey,
        prompt.trim(),
        updatedSpec.bgColor,
        updatedSpec.accentColor
      );
      if (generatedBgUrl) {
        updatedSpec.aiBackgroundUrl = generatedBgUrl;
        creditsCharged = pricing.aiArtworkCreditCost;
      }
    }

    // Deduct credits ONLY after successful Gemini generation
    const updatedAccount = await deductCredits({
      email,
      credits: creditsCharged,
      note: `AI Edit (${aiMode === 'artwork' && updatedSpec.aiBackgroundUrl ? 'Artwork + Style' : 'Smart Style'}): "${prompt.trim().slice(0, 48)}"`,
    });

    return NextResponse.json({
      success: true,
      design: updatedSpec,
      summary: parsed.summary || 'Applied AI design updates.',
      creditsCharged,
      account: updatedAccount,
    });
  } catch (err: unknown) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'AI customization failed' },
      { status: 500 }
    );
  }
}
