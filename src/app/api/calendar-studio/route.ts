import { NextRequest, NextResponse } from 'next/server';
import {
  getAllBaseDesigns,
  saveBaseDesign,
  deleteBaseDesign,
  getAllCalendarTemplates,
  saveCalendarTemplate,
  deleteCalendarTemplate,
} from '@/lib/calendarStudioService';
import { CalendarBaseDesign, CalendarSizeTemplate } from '@/types/calendarStudio';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const includeInactive = searchParams.get('all') === 'true';

    const [bases, templates] = await Promise.all([
      getAllBaseDesigns(),
      getAllCalendarTemplates(),
    ]);

    return NextResponse.json({
      baseDesigns: includeInactive ? bases : bases.filter((b) => b.isActive !== false),
      calendarTemplates: includeInactive
        ? templates
        : templates.filter((t) => t.isActive !== false),
    });
  } catch (err: unknown) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to load calendar studio assets' },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { action } = body;

    if (action === 'save_base') {
      const base = body.baseDesign as CalendarBaseDesign;
      if (!base?.name || !base?.imageUrl) {
        return NextResponse.json(
          { error: 'Base design name and imageUrl are required.' },
          { status: 400 }
        );
      }
      const saved = await saveBaseDesign({
        ...base,
        id: base.id || `base_${Date.now()}`,
        price8x6: Number(base.price8x6) || 349,
        price8x4: Number(base.price8x4) || 279,
        isActive: base.isActive !== false,
        createdAt: base.createdAt || new Date().toISOString(),
      });
      return NextResponse.json({ success: true, baseDesign: saved }, { status: 201 });
    }

    if (action === 'save_template') {
      const tpl = body.calendarTemplate as CalendarSizeTemplate;
      if (!tpl?.name || !tpl?.overlayImageUrl || !tpl?.size) {
        return NextResponse.json(
          { error: 'Template name, size (8x6 or 8x4), and image are required.' },
          { status: 400 }
        );
      }
      const saved = await saveCalendarTemplate({
        ...tpl,
        id: tpl.id || `cal_tpl_${Date.now()}`,
        photoSlot: tpl.photoSlot || { x: 6, y: 12, width: 40, height: 68 },
        textSlot: tpl.textSlot || {
          enabled: true,
          x: 26,
          y: 88,
          defaultColor: '#FFFFFF',
          fontSize: 16,
        },
        isActive: tpl.isActive !== false,
        createdAt: tpl.createdAt || new Date().toISOString(),
      });
      return NextResponse.json({ success: true, calendarTemplate: saved }, { status: 201 });
    }

    return NextResponse.json({ error: 'Unknown action' }, { status: 400 });
  } catch (err: unknown) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to save calendar studio asset' },
      { status: 500 }
    );
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const kind = searchParams.get('kind');
    const id = searchParams.get('id');

    if (!kind || !id) {
      return NextResponse.json({ error: 'kind and id are required' }, { status: 400 });
    }

    if (kind === 'base') {
      await deleteBaseDesign(id);
    } else if (kind === 'template') {
      await deleteCalendarTemplate(id);
    } else {
      return NextResponse.json({ error: 'Invalid kind' }, { status: 400 });
    }

    return NextResponse.json({ success: true });
  } catch (err: unknown) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to delete asset' },
      { status: 500 }
    );
  }
}
