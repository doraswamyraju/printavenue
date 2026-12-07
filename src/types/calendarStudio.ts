export type CalendarSize = '8x6' | '8x4';

export type FrameShapeId =
  | 'rect'
  | 'rounded'
  | 'circle'
  | 'oval'
  | 'arch'
  | 'heart'
  | 'hexagon'
  | 'polaroid';

export interface FrameShapeDefinition {
  id: FrameShapeId;
  name: string;
  description: string;
  clipPath?: string; // CSS clip-path polygon/ellipse/path
  borderRadius?: string;
}

export interface CalendarBaseDesign {
  id: string;
  name: string;
  description?: string;
  imageUrl: string; // Plain background artwork URL
  price8x6: number;
  price8x4: number;
  isActive: boolean;
  createdBy?: string;
  createdAt: string;
}

export interface CalendarSizeTemplate {
  id: string;
  name: string;
  size: CalendarSize; // '8x6' or '8x4'
  overlayImageUrl: string; // Transparent PNG / artwork overlay with calendar dates
  photoSlot: {
    x: number; // % 0-100
    y: number; // % 0-100
    width: number; // % 0-100
    height: number; // % 0-100
  };
  textSlot: {
    enabled: boolean;
    x: number; // % 0-100
    y: number; // % 0-100
    defaultColor: string;
    fontSize: number;
  };
  isActive: boolean;
  createdBy?: string;
  createdAt: string;
}

export const CALENDAR_SIZE_SPECS: Record<
  CalendarSize,
  {
    id: CalendarSize;
    label: string;
    inches: string;
    aspectRatio: string;
    ratioNum: number;
    printWidthPx: number; // 300 DPI
    printHeightPx: number; // 300 DPI
    description: string;
  }
> = {
  '8x6': {
    id: '8x6',
    label: '8 × 6 Inches',
    inches: '8" W × 6" H',
    aspectRatio: '4 / 3',
    ratioNum: 8 / 6,
    printWidthPx: 2400,
    printHeightPx: 1800,
    description: 'Classic landscape desk calendar with spacious photo & grid view.',
  },
  '8x4': {
    id: '8x4',
    label: '8 × 4 Inches',
    inches: '8" W × 4" H',
    aspectRatio: '2 / 1',
    ratioNum: 8 / 4,
    printWidthPx: 2400,
    printHeightPx: 1200,
    description: 'Compact panoramic tabletop strip ideal for minimal workspaces.',
  },
};

export const FRAME_SHAPES: FrameShapeDefinition[] = [
  {
    id: 'rect',
    name: 'Classic Square/Rect',
    description: 'Clean sharp edges',
    borderRadius: '0px',
  },
  {
    id: 'rounded',
    name: 'Soft Rounded',
    description: 'Smooth modern corners',
    borderRadius: '18px',
  },
  {
    id: 'circle',
    name: 'Circle Portrait',
    description: 'Centered circular cutout',
    clipPath: 'circle(48% at 50% 50%)',
  },
  {
    id: 'oval',
    name: 'Elegant Oval',
    description: 'Smooth elliptical frame',
    clipPath: 'ellipse(48% 46% at 50% 50%)',
  },
  {
    id: 'arch',
    name: 'Royal Arch',
    description: 'Curved dome top',
    borderRadius: '50% 50% 8px 8px / 40% 40% 8px 8px',
  },
  {
    id: 'hexagon',
    name: 'Geometric Hex',
    description: 'Six-sided prism frame',
    clipPath: 'polygon(25% 2%, 75% 2%, 98% 50%, 75% 98%, 25% 98%, 2% 50%)',
  },
  {
    id: 'heart',
    name: 'Heart Cutout',
    description: 'Romantic gift silhouette',
    clipPath:
      'polygon(50% 92%, 14% 58%, 4% 38%, 6% 20%, 18% 8%, 34% 8%, 50% 24%, 66% 8%, 82% 8%, 94% 20%, 96% 38%, 86% 58%)',
  },
  {
    id: 'polaroid',
    name: 'Chamfer Diamond',
    description: 'Beveled octagon frame',
    clipPath:
      'polygon(14% 0%, 86% 0%, 100% 14%, 100% 86%, 86% 100%, 14% 100%, 0% 86%, 0% 14%)',
  },
];
