import { readTable, writeTable } from './db';
import { CalendarBaseDesign, CalendarSizeTemplate } from '@/types/calendarStudio';

const BASES_TABLE = 'calendar_bases';
const TEMPLATES_TABLE = 'calendar_templates';

function svgToDataUrl(svg: string): string {
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

// Default plain backgrounds (Stage 1) - no calendar grid preview, just plain design surfaces
const DEFAULT_BASE_DESIGNS: CalendarBaseDesign[] = [
  {
    id: 'base-walnut-grain',
    name: 'Warm Walnut Craft',
    description: 'Rich natural wood-inspired plain backdrop with subtle corner vignette.',
    imageUrl: svgToDataUrl(
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 600"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#3e2723"/><stop offset="50%" stop-color="#5d4037"/><stop offset="100%" stop-color="#271915"/></linearGradient></defs><rect width="800" height="600" fill="url(#g)"/><rect x="18" y="18" width="764" height="564" fill="none" stroke="#d7ccc8" stroke-opacity="0.22" stroke-width="3" rx="14"/></svg>`
    ),
    price8x6: 349,
    price8x4: 279,
    isActive: true,
    createdBy: 'System',
    createdAt: new Date().toISOString(),
  },
  {
    id: 'base-linen-cream',
    name: 'Ivory Minimal Matte',
    description: 'Clean neutral ivory plain backdrop suited for modern desk setups.',
    imageUrl: svgToDataUrl(
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 600"><defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#faf8f5"/><stop offset="100%" stop-color="#ede7de"/></linearGradient></defs><rect width="800" height="600" fill="url(#g)"/><rect x="20" y="20" width="760" height="560" fill="none" stroke="#c8b9a6" stroke-width="2" rx="10"/></svg>`
    ),
    price8x6: 329,
    price8x4: 259,
    isActive: true,
    createdBy: 'System',
    createdAt: new Date().toISOString(),
  },
  {
    id: 'base-midnight-gold',
    name: 'Midnight Navy & Gold',
    description: 'Deep navy corporate plain design with fine champagne border.',
    imageUrl: svgToDataUrl(
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 600"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#0f172a"/><stop offset="100%" stop-color="#1e293b"/></linearGradient></defs><rect width="800" height="600" fill="url(#g)"/><rect x="16" y="16" width="768" height="568" fill="none" stroke="#f59e0b" stroke-opacity="0.45" stroke-width="3" rx="12"/></svg>`
    ),
    price8x6: 379,
    price8x4: 299,
    isActive: true,
    createdBy: 'System',
    createdAt: new Date().toISOString(),
  },
];

function buildSampleCalendarOverlaySvg(w: number, h: number, darkText: boolean, splitSide: boolean): string {
  const fg = darkText ? '#0f172a' : '#f8fafc';
  const muted = darkText ? '#475569' : '#cbd5e1';
  const cardFill = darkText ? 'rgba(255,255,255,0.84)' : 'rgba(15,23,42,0.72)';
  const gx = splitSide ? Math.round(w * 0.48) : Math.round(w * 0.50);
  const gw = Math.round(w * 0.44);
  const gy = Math.round(h * 0.12);
  const gh = Math.round(h * 0.74);

  const days = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
  const colW = gw / 7;
  const headerSvg = days
    .map(
      (d, idx) =>
        `<text x="${gx + colW * idx + colW / 2}" y="${gy + 58}" text-anchor="middle" font-family="sans-serif" font-size="14" font-weight="700" fill="${idx === 0 ? '#f43f5e' : muted}">${d}</text>`
    )
    .join('');

  let cellsSvg = '';
  for (let i = 1; i <= 31; i++) {
    const pos = i + 2;
    const row = Math.floor(pos / 7);
    const col = pos % 7;
    const cx = gx + colW * col + colW / 2;
    const cy = gy + 92 + row * ((gh - 105) / 5.2);
    cellsSvg += `<text x="${cx}" y="${cy}" text-anchor="middle" font-family="sans-serif" font-size="16" font-weight="600" fill="${col === 0 ? '#f43f5e' : fg}">${i}</text>`;
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}">
    <rect x="${gx - 12}" y="${gy}" width="${gw + 24}" height="${gh}" rx="16" fill="${cardFill}" />
    <text x="${gx + 8}" y="${gy + 34}" font-family="sans-serif" font-size="24" font-weight="800" fill="${fg}">JANUARY 2027</text>
    <line x1="${gx + 4}" y1="${gy + 68}" x2="${gx + gw - 4}" y2="${gy + 68}" stroke="${muted}" stroke-opacity="0.35" stroke-width="1.5"/>
    ${headerSvg}
    ${cellsSvg}
  </svg>`;
}

const DEFAULT_CALENDAR_TEMPLATES: CalendarSizeTemplate[] = [
  {
    id: 'cal-tpl-8x6-modern-light',
    name: 'Classic Split Grid (8×6)',
    size: '8x6',
    overlayImageUrl: svgToDataUrl(buildSampleCalendarOverlaySvg(800, 600, true, false)),
    photoSlot: { x: 6, y: 12, width: 40, height: 68 },
    textSlot: { enabled: true, x: 26, y: 88, defaultColor: '#FFFFFF', fontSize: 16 },
    isActive: true,
    createdBy: 'System',
    createdAt: new Date().toISOString(),
  },
  {
    id: 'cal-tpl-8x6-executive-dark',
    name: 'Executive Dark Grid (8×6)',
    size: '8x6',
    overlayImageUrl: svgToDataUrl(buildSampleCalendarOverlaySvg(800, 600, false, false)),
    photoSlot: { x: 6, y: 12, width: 40, height: 68 },
    textSlot: { enabled: true, x: 26, y: 88, defaultColor: '#FBBF24', fontSize: 16 },
    isActive: true,
    createdBy: 'System',
    createdAt: new Date().toISOString(),
  },
  {
    id: 'cal-tpl-8x4-panoramic-light',
    name: 'Panoramic Desk Strip (8×4)',
    size: '8x4',
    overlayImageUrl: svgToDataUrl(buildSampleCalendarOverlaySvg(800, 400, true, true)),
    photoSlot: { x: 5, y: 10, width: 38, height: 74 },
    textSlot: { enabled: true, x: 24, y: 90, defaultColor: '#FFFFFF', fontSize: 14 },
    isActive: true,
    createdBy: 'System',
    createdAt: new Date().toISOString(),
  },
  {
    id: 'cal-tpl-8x4-panoramic-dark',
    name: 'Midnight Strip Calendar (8×4)',
    size: '8x4',
    overlayImageUrl: svgToDataUrl(buildSampleCalendarOverlaySvg(800, 400, false, true)),
    photoSlot: { x: 5, y: 10, width: 38, height: 74 },
    textSlot: { enabled: true, x: 24, y: 90, defaultColor: '#F8FAFC', fontSize: 14 },
    isActive: true,
    createdBy: 'System',
    createdAt: new Date().toISOString(),
  },
];

function ensureCalendarTables() {
  const existingBases = readTable<CalendarBaseDesign>(BASES_TABLE);
  if (existingBases.length === 0) {
    writeTable(BASES_TABLE, DEFAULT_BASE_DESIGNS);
  }
  const existingTemplates = readTable<CalendarSizeTemplate>(TEMPLATES_TABLE);
  if (existingTemplates.length === 0) {
    writeTable(TEMPLATES_TABLE, DEFAULT_CALENDAR_TEMPLATES);
  }
}

export async function getAllBaseDesigns(): Promise<CalendarBaseDesign[]> {
  ensureCalendarTables();
  return readTable<CalendarBaseDesign>(BASES_TABLE);
}

export async function saveBaseDesign(design: CalendarBaseDesign): Promise<CalendarBaseDesign> {
  ensureCalendarTables();
  const list = readTable<CalendarBaseDesign>(BASES_TABLE);
  const idx = list.findIndex((d) => d.id === design.id);
  if (idx >= 0) {
    list[idx] = design;
  } else {
    list.unshift(design);
  }
  writeTable(BASES_TABLE, list);
  return design;
}

export async function deleteBaseDesign(id: string): Promise<void> {
  ensureCalendarTables();
  const list = readTable<CalendarBaseDesign>(BASES_TABLE);
  writeTable(
    BASES_TABLE,
    list.filter((d) => d.id !== id)
  );
}

export async function getAllCalendarTemplates(): Promise<CalendarSizeTemplate[]> {
  ensureCalendarTables();
  return readTable<CalendarSizeTemplate>(TEMPLATES_TABLE);
}

export async function saveCalendarTemplate(tpl: CalendarSizeTemplate): Promise<CalendarSizeTemplate> {
  ensureCalendarTables();
  const list = readTable<CalendarSizeTemplate>(TEMPLATES_TABLE);
  const idx = list.findIndex((t) => t.id === tpl.id);
  if (idx >= 0) {
    list[idx] = tpl;
  } else {
    list.unshift(tpl);
  }
  writeTable(TEMPLATES_TABLE, list);
  return tpl;
}

export async function deleteCalendarTemplate(id: string): Promise<void> {
  ensureCalendarTables();
  const list = readTable<CalendarSizeTemplate>(TEMPLATES_TABLE);
  writeTable(
    TEMPLATES_TABLE,
    list.filter((t) => t.id !== id)
  );
}
