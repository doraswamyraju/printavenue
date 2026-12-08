'use client';

import React from 'react';
import {
  VisitingCardDesignSpec,
  VisitingCardProfile,
} from '@/types/visitingCards';
import { Phone, Mail, Globe, MapPin, QrCode } from 'lucide-react';

interface Props {
  design: VisitingCardDesignSpec;
  profile: Partial<VisitingCardProfile>;
  side?: 'front' | 'back';
  compact?: boolean;
  showBleedGuide?: boolean;
  className?: string;
}

export const VisitingCardRenderer: React.FC<Props> = ({
  design,
  profile,
  side = 'front',
  compact = false,
  showBleedGuide = false,
  className = '',
}) => {
  const fullName = profile.fullName || 'Your Full Name';
  const designation =
    profile.designation ||
    (profile.purpose === 'personal' ? 'Personal Card' : 'Founder & Director');
  const companyName =
    profile.companyName ||
    (profile.purpose === 'personal' ? '' : 'Your Business Name');
  const tagline = profile.tagline || '';
  const phone = profile.phone || '+91 98765 43210';
  const email = profile.cardEmail || profile.email || 'hello@yourbrand.com';
  const website = profile.website || 'www.yourbrand.com';
  const address = profile.address || 'Hyderabad, India';
  const logoUrl = profile.logoUrl;
  const showQr = design.showQr !== false && profile.showQr !== false;
  const showLogo = design.showLogo !== false && !!logoUrl;

  if (side === 'back') {
    return (
      <div
        className={`relative w-full aspect-[7/4] overflow-hidden shadow-xl select-none flex flex-col items-center justify-center p-4 text-center ${className}`}
        style={{
          backgroundColor: design.backBgColor || '#0f172a',
          color: design.backTextColor || '#ffffff',
          fontFamily: design.fontFamily || 'Inter, sans-serif',
        }}
      >
        {design.archetype === 'luxury-border' && (
          <div
            className="absolute inset-2.5 border pointer-events-none"
            style={{ borderColor: design.accentColor }}
          />
        )}
        <div
          className="absolute top-0 left-0 right-0 h-1.5"
          style={{ backgroundColor: design.accentColor }}
        />

        {showLogo && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={logoUrl}
            alt="Logo"
            className={`${compact ? 'w-9 h-9' : 'w-14 h-14'} object-contain mb-2 rounded-lg bg-white/95 p-1 shadow`}
          />
        )}

        <p
          className={`font-black tracking-wide uppercase ${
            compact ? 'text-xs' : 'text-lg'
          }`}
        >
          {companyName || fullName}
        </p>
        {tagline && (
          <p
            className={`mt-1 opacity-80 ${
              compact ? 'text-[9px]' : 'text-xs'
            }`}
          >
            {tagline}
          </p>
        )}
        {website && (
          <p
            className={`mt-2 font-mono opacity-90 ${
              compact ? 'text-[8px]' : 'text-[11px]'
            }`}
            style={{ color: design.accentColor }}
          >
            {website}
          </p>
        )}

        {showBleedGuide && (
          <div className="absolute inset-2 border border-dashed border-cyan-400/40 pointer-events-none" />
        )}
      </div>
    );
  }

  const isCentered =
    design.align === 'center' || design.archetype === 'centered-crest';
  const nameScale = design.nameScale || 1;
  const baseNamePx = compact ? 13 : 19;

  return (
    <div
      className={`relative w-full aspect-[7/4] overflow-hidden shadow-xl select-none ${className}`}
      style={{
        backgroundColor: design.bgColor,
        backgroundImage: design.aiBackgroundUrl
          ? `url(${design.aiBackgroundUrl})`
          : design.bgGradient || undefined,
        backgroundSize: 'cover',
        backgroundPosition: 'center',
        color: design.textColor,
        fontFamily: design.fontFamily || 'Inter, sans-serif',
      }}
    >
      {/* Readability veil when AI raster artwork is present */}
      {design.aiBackgroundUrl && (
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            backgroundColor: design.bgColor,
            opacity: 0.42,
          }}
        />
      )}

      {/* Subtle SVG Pattern Overlays */}
      {!design.aiBackgroundUrl && design.overlayPattern === 'dots' && (
        <div
          className="absolute inset-0 opacity-15 pointer-events-none"
          style={{
            backgroundImage: `radial-gradient(${design.accentColor} 1px, transparent 1px)`,
            backgroundSize: '10px 10px',
          }}
        />
      )}
      {!design.aiBackgroundUrl && design.overlayPattern === 'grid' && (
        <div
          className="absolute inset-0 opacity-10 pointer-events-none"
          style={{
            backgroundImage: `linear-gradient(${design.accentColor} 1px, transparent 1px), linear-gradient(90deg, ${design.accentColor} 1px, transparent 1px)`,
            backgroundSize: '14px 14px',
          }}
        />
      )}

      {/* Archetype Decorations */}
      {design.archetype === 'left-bar' && (
        <div
          className="absolute left-0 top-0 bottom-0 w-2.5"
          style={{ backgroundColor: design.accentColor }}
        />
      )}
      {design.archetype === 'top-band' && (
        <div
          className="absolute left-0 right-0 top-0 h-2.5"
          style={{ backgroundColor: design.accentColor }}
        />
      )}
      {design.archetype === 'split-diagonal' && (
        <div
          className="absolute right-0 top-0 bottom-0 w-[34%] pointer-events-none opacity-90"
          style={{
            backgroundColor: design.accentColor,
            clipPath: 'polygon(28% 0, 100% 0, 100% 100%, 0% 100%)',
          }}
        />
      )}
      {design.archetype === 'luxury-border' && (
        <div
          className="absolute inset-2 border pointer-events-none"
          style={{ borderColor: design.accentColor }}
        />
      )}
      {design.archetype === 'corner-frame' && (
        <>
          <div
            className="absolute top-2.5 left-2.5 w-6 h-6 border-t-2 border-l-2 pointer-events-none"
            style={{ borderColor: design.accentColor }}
          />
          <div
            className="absolute bottom-2.5 right-2.5 w-6 h-6 border-b-2 border-r-2 pointer-events-none"
            style={{ borderColor: design.accentColor }}
          />
        </>
      )}

      {/* Safe Print Bleed Guide (optional inside studio) */}
      {showBleedGuide && (
        <div className="absolute inset-2 border border-dashed border-cyan-400/40 pointer-events-none z-30" />
      )}

      {/* Card Content */}
      <div
        className={`relative z-10 w-full h-full flex flex-col justify-between ${
          compact ? 'p-3.5' : 'p-5'
        } ${design.archetype === 'left-bar' ? (compact ? 'pl-5' : 'pl-7') : ''} ${
          isCentered ? 'items-center text-center' : 'items-start text-left'
        }`}
      >
        {/* Top Row: Company / Logo */}
        <div
          className={`w-full flex items-start ${
            isCentered ? 'justify-center flex-col items-center gap-1' : 'justify-between gap-2'
          }`}
        >
          <div className="min-w-0">
            {companyName && (
              <p
                className={`font-extrabold uppercase tracking-wider truncate ${
                  compact ? 'text-[9px]' : 'text-xs'
                }`}
                style={{ color: design.accentColor }}
              >
                {companyName}
              </p>
            )}
            {tagline && !compact && (
              <p
                className="text-[10px] opacity-80 truncate"
                style={{ color: design.mutedColor }}
              >
                {tagline}
              </p>
            )}
          </div>

          {showLogo && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={logoUrl}
              alt="Brand Logo"
              className={`${
                compact ? 'w-6 h-6' : 'w-10 h-10'
              } object-contain rounded bg-white/90 p-0.5 shadow-sm shrink-0`}
            />
          )}
        </div>

        {/* Middle Row: Person Name & Designation */}
        <div className="my-auto py-1 max-w-[78%]">
          <h4
            className="font-black leading-tight tracking-tight truncate"
            style={{
              fontSize: `${Math.round(baseNamePx * nameScale)}px`,
              color: design.textColor,
            }}
          >
            {fullName}
          </h4>
          <p
            className={`font-semibold mt-0.5 truncate ${
              compact ? 'text-[9px]' : 'text-xs'
            }`}
            style={{
              color:
                design.archetype === 'modern-pill'
                  ? '#ffffff'
                  : design.accentColor,
              backgroundColor:
                design.archetype === 'modern-pill'
                  ? design.accentColor
                  : 'transparent',
              padding:
                design.archetype === 'modern-pill' ? '1px 8px' : undefined,
              borderRadius:
                design.archetype === 'modern-pill' ? '999px' : undefined,
              display:
                design.archetype === 'modern-pill' ? 'inline-block' : 'block',
            }}
          >
            {designation}
          </p>
        </div>

        {/* Bottom Row: Contact Info + QR Badge */}
        <div
          className={`w-full flex items-end ${
            isCentered ? 'justify-center' : 'justify-between'
          } gap-2`}
        >
          <div
            className={`space-y-0.5 min-w-0 ${
              compact ? 'text-[8px]' : 'text-[10px]'
            }`}
            style={{ color: design.mutedColor }}
          >
            {phone && (
              <p className="flex items-center gap-1 truncate">
                <Phone className={compact ? 'w-2.5 h-2.5 shrink-0' : 'w-3 h-3 shrink-0'} style={{ color: design.accentColor }} />
                <span className="truncate">{phone}</span>
              </p>
            )}
            {email && (
              <p className="flex items-center gap-1 truncate">
                <Mail className={compact ? 'w-2.5 h-2.5 shrink-0' : 'w-3 h-3 shrink-0'} style={{ color: design.accentColor }} />
                <span className="truncate">{email}</span>
              </p>
            )}
            {website && !compact && (
              <p className="flex items-center gap-1 truncate">
                <Globe className="w-3 h-3 shrink-0" style={{ color: design.accentColor }} />
                <span className="truncate">{website}</span>
              </p>
            )}
            {address && (
              <p className="flex items-center gap-1 truncate">
                <MapPin className={compact ? 'w-2.5 h-2.5 shrink-0' : 'w-3 h-3 shrink-0'} style={{ color: design.accentColor }} />
                <span className="truncate">{address}</span>
              </p>
            )}
          </div>

          {showQr && !isCentered && (
            <div
              className={`${
                compact ? 'w-7 h-7 p-0.5' : 'w-11 h-11 p-1'
              } rounded-md bg-white text-slate-900 flex items-center justify-center shrink-0 shadow`}
            >
              <QrCode className="w-full h-full" />
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

// Exports 300-DPI print-ready Visiting Card PNG (3.5" x 2" = 1050 x 600 px)
export async function exportVisitingCardPrintBlob(
  design: VisitingCardDesignSpec,
  profile: Partial<VisitingCardProfile>,
  side: 'front' | 'back'
): Promise<Blob | null> {
  const width = 1050;
  const height = 600;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const fullName = profile.fullName || 'Your Full Name';
  const designation =
    profile.designation ||
    (profile.purpose === 'personal' ? 'Personal Card' : 'Founder & Director');
  const companyName =
    profile.companyName ||
    (profile.purpose === 'personal' ? '' : 'Your Business Name');
  const phone = profile.phone || '';
  const email = profile.cardEmail || profile.email || '';
  const website = profile.website || '';
  const address = profile.address || '';

  const loadImg = (src: string) =>
    new Promise<HTMLImageElement>((resolve, reject) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => resolve(img);
      img.onerror = reject;
      img.src = src;
    });

  if (side === 'back') {
    ctx.fillStyle = design.backBgColor || '#0f172a';
    ctx.fillRect(0, 0, width, height);

    ctx.fillStyle = design.accentColor;
    ctx.fillRect(0, 0, width, 10);

    if (design.archetype === 'luxury-border') {
      ctx.strokeStyle = design.accentColor;
      ctx.lineWidth = 4;
      ctx.strokeRect(24, 24, width - 48, height - 48);
    }

    if (design.showLogo !== false && profile.logoUrl) {
      try {
        const logoImg = await loadImg(profile.logoUrl);
        ctx.drawImage(logoImg, width / 2 - 55, 130, 110, 110);
      } catch {
        // Skip broken logo
      }
    }

    ctx.fillStyle = design.backTextColor || '#ffffff';
    ctx.font = `900 44px ${design.fontFamily || 'sans-serif'}`;
    ctx.textAlign = 'center';
    ctx.fillText((companyName || fullName).toUpperCase(), width / 2, 320);

    if (profile.tagline) {
      ctx.font = `500 24px ${design.fontFamily || 'sans-serif'}`;
      ctx.fillText(profile.tagline, width / 2, 370);
    }

    if (website) {
      ctx.fillStyle = design.accentColor;
      ctx.font = `600 24px monospace`;
      ctx.fillText(website, width / 2, 430);
    }
  } else {
    ctx.fillStyle = design.bgColor || '#ffffff';
    ctx.fillRect(0, 0, width, height);

    if (design.aiBackgroundUrl) {
      try {
        const bgImg = await loadImg(design.aiBackgroundUrl);
        const s = Math.max(width / bgImg.width, height / bgImg.height);
        ctx.drawImage(
          bgImg,
          (width - bgImg.width * s) / 2,
          (height - bgImg.height * s) / 2,
          bgImg.width * s,
          bgImg.height * s
        );
        ctx.fillStyle = design.bgColor || '#000000';
        ctx.globalAlpha = 0.4;
        ctx.fillRect(0, 0, width, height);
        ctx.globalAlpha = 1;
      } catch {
        // Keep solid bgColor
      }
    }

    // Archetype decorations
    ctx.fillStyle = design.accentColor;
    if (design.archetype === 'left-bar') ctx.fillRect(0, 0, 26, height);
    if (design.archetype === 'top-band') ctx.fillRect(0, 0, width, 24);
    if (design.archetype === 'luxury-border') {
      ctx.strokeStyle = design.accentColor;
      ctx.lineWidth = 4;
      ctx.strokeRect(24, 24, width - 48, height - 48);
    }

    const isCentered =
      design.align === 'center' || design.archetype === 'centered-crest';
    const padLeft = design.archetype === 'left-bar' ? 88 : 64;
    const tx = isCentered ? width / 2 : padLeft;
    ctx.textAlign = isCentered ? 'center' : 'left';

    if (companyName) {
      ctx.fillStyle = design.accentColor;
      ctx.font = `800 26px ${design.fontFamily || 'sans-serif'}`;
      ctx.fillText(companyName.toUpperCase(), tx, 95);
    }

    if (design.showLogo !== false && profile.logoUrl && !isCentered) {
      try {
        const logoImg = await loadImg(profile.logoUrl);
        ctx.drawImage(logoImg, width - 165, 55, 100, 100);
      } catch {
        // Ignore
      }
    }

    const nameScale = design.nameScale || 1;
    ctx.fillStyle = design.textColor;
    ctx.font = `900 ${Math.round(52 * nameScale)}px ${design.fontFamily || 'sans-serif'}`;
    ctx.fillText(fullName, tx, 275);

    ctx.fillStyle = design.accentColor;
    ctx.font = `700 28px ${design.fontFamily || 'sans-serif'}`;
    ctx.fillText(designation, tx, 322);

    ctx.fillStyle = design.mutedColor;
    ctx.font = `600 22px ${design.fontFamily || 'sans-serif'}`;
    const contactLines = [phone, email, website, address].filter(Boolean);
    contactLines.forEach((line, idx) => {
      ctx.fillText(line, tx, 420 + idx * 36);
    });
  }

  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), 'image/png', 0.96);
  });
}
