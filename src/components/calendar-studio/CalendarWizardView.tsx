'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { AuthUser } from '@/lib/auth';
import {
  CalendarBaseDesign,
  CalendarSize,
  CalendarSizeTemplate,
  CALENDAR_SIZE_SPECS,
  FRAME_SHAPES,
  FrameShapeId,
} from '@/types/calendarStudio';
import { generateCalendarStudioPrintBlob } from '@/lib/calendarStudioCompositor';
import {
  CheckCircle2,
  ChevronRight,
  ChevronLeft,
  Upload,
  Sparkles,
  Store,
  Truck,
  Smartphone,
  ZoomIn,
  ZoomOut,
  RotateCcw,
  Loader2,
  Image as ImageIcon,
  Ruler,
  Calendar,
  Shapes,
  ShoppingBag,
} from 'lucide-react';

interface Props {
  user: AuthUser;
  onOrderPlaced: () => void;
}

const FONT_OPTIONS = [
  { id: 'sans-serif', label: 'Modern Sans' },
  { id: 'Georgia, serif', label: 'Luxury Serif' },
  { id: 'cursive', label: 'Calligraphy' },
  { id: 'monospace', label: 'Typewriter' },
];

const COLOR_SWATCHES = [
  '#FFFFFF',
  '#0F172A',
  '#F43F5E',
  '#FBBF24',
  '#38BDF8',
  '#10B981',
];

export const CalendarWizardView: React.FC<Props> = ({ user, onOrderPlaced }) => {
  const [stage, setStage] = useState<1 | 2 | 3 | 4 | 5>(1);
  const [baseDesigns, setBaseDesigns] = useState<CalendarBaseDesign[]>([]);
  const [calendarTemplates, setCalendarTemplates] = useState<CalendarSizeTemplate[]>([]);
  const [loading, setLoading] = useState(true);

  // Customer selections across the 5 stages
  const [selectedBaseId, setSelectedBaseId] = useState<string>('');
  const [selectedSize, setSelectedSize] = useState<CalendarSize | null>(null);
  const [selectedTemplateId, setSelectedTemplateId] = useState<string>('');
  const [selectedFrameId, setSelectedFrameId] = useState<FrameShapeId>('rounded');

  // Stage 5 customization & checkout state
  const [customerPhotoUrl, setCustomerPhotoUrl] = useState<string>('');
  const [photoScale, setPhotoScale] = useState<number>(1);
  const [photoOffsetX, setPhotoOffsetX] = useState<number>(0);
  const [photoOffsetY, setPhotoOffsetY] = useState<number>(0);
  const [customText, setCustomText] = useState<string>('');
  const [fontFamily, setFontFamily] = useState<string>('sans-serif');
  const [fontColor, setFontColor] = useState<string>('#FFFFFF');
  const [fontSizeDelta, setFontSizeDelta] = useState<number>(0);
  const [quantity, setQuantity] = useState<number>(1);

  // Fulfillment & Payment
  const [fulfillmentMethod, setFulfillmentMethod] = useState<'pickup' | 'delivery'>('pickup');
  const [customerName, setCustomerName] = useState<string>(user.name || '');
  const [customerPhone, setCustomerPhone] = useState<string>('');
  const [street, setStreet] = useState<string>('');
  const [city, setCity] = useState<string>('');
  const [stateName, setStateName] = useState<string>('');
  const [pincode, setPincode] = useState<string>('');
  const [paymentScreenshotUrl, setPaymentScreenshotUrl] = useState<string>('');

  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [uploadingPayment, setUploadingPayment] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const loadAssets = async () => {
      setLoading(true);
      try {
        const res = await fetch('/api/calendar-studio');
        const data = await res.json();
        if (data.baseDesigns) setBaseDesigns(data.baseDesigns);
        if (data.calendarTemplates) setCalendarTemplates(data.calendarTemplates);
      } catch (e) {
        console.error('Failed to load calendar studio assets', e);
      } finally {
        setLoading(false);
      }
    };
    loadAssets();
  }, []);

  const selectedBase = useMemo(
    () => baseDesigns.find((b) => b.id === selectedBaseId) || null,
    [baseDesigns, selectedBaseId]
  );

  const sizeFilteredTemplates = useMemo(() => {
    if (!selectedSize) return [];
    return calendarTemplates.filter((t) => t.size === selectedSize);
  }, [calendarTemplates, selectedSize]);

  const selectedTemplate = useMemo(
    () => sizeFilteredTemplates.find((t) => t.id === selectedTemplateId) || null,
    [sizeFilteredTemplates, selectedTemplateId]
  );

  const selectedFrame = useMemo(
    () => FRAME_SHAPES.find((f) => f.id === selectedFrameId) || FRAME_SHAPES[0],
    [selectedFrameId]
  );

  const unitPrice = useMemo(() => {
    if (!selectedBase || !selectedSize) return 0;
    return selectedSize === '8x6' ? selectedBase.price8x6 : selectedBase.price8x4;
  }, [selectedBase, selectedSize]);

  const totalAmount = unitPrice * Math.max(1, quantity);

  const uploadImageFile = async (
    file: File,
    setBusy: (v: boolean) => void,
    onUrl: (url: string) => void
  ) => {
    setBusy(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      const res = await fetch('/api/upload', { method: 'POST', body: formData });
      const data = await res.json();
      if (res.ok && data.url) {
        onUrl(data.url);
      } else {
        alert(data.error || 'Image upload failed');
      }
    } catch {
      alert('Network error uploading file.');
    } finally {
      setBusy(false);
    }
  };

  const handleSelectSize = (sz: CalendarSize) => {
    setSelectedSize(sz);
    // If previous template doesn't belong to newly chosen size, clear it
    const matches = calendarTemplates.find(
      (t) => t.id === selectedTemplateId && t.size === sz
    );
    if (!matches) {
      setSelectedTemplateId('');
    }
  };

  const canReachStage = (targetStage: number): boolean => {
    if (targetStage === 1) return true;
    if (targetStage === 2) return !!selectedBase;
    if (targetStage === 3) return !!selectedBase && !!selectedSize;
    if (targetStage === 4) return !!selectedBase && !!selectedSize && !!selectedTemplate;
    if (targetStage === 5) return !!selectedBase && !!selectedSize && !!selectedTemplate;
    return false;
  };

  const handlePlaceOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedBase || !selectedSize || !selectedTemplate) return;
    if (!customerPhotoUrl) {
      alert('Please upload your photo before placing the order.');
      return;
    }
    if (!customerName.trim() || !customerPhone.trim()) {
      alert('Please enter your name and mobile number.');
      return;
    }
    if (
      fulfillmentMethod === 'delivery' &&
      (!street.trim() || !city.trim() || !pincode.trim())
    ) {
      alert('Please enter your complete delivery address.');
      return;
    }
    if (!paymentScreenshotUrl) {
      alert('Please upload your PhonePe / GPay payment screenshot.');
      return;
    }

    setSubmitting(true);
    try {
      // Generate merged 300-DPI print sheet
      let composedPrintUrl = customerPhotoUrl;
      const printBlob = await generateCalendarStudioPrintBlob({
        baseDesign: selectedBase,
        size: selectedSize,
        template: selectedTemplate,
        frameShapeId: selectedFrameId,
        customerPhotoUrl,
        photoTransform: {
          scale: photoScale,
          offsetX: photoOffsetX,
          offsetY: photoOffsetY,
        },
        customText,
        textStyle: {
          fontFamily,
          fontColor,
          fontSizeDelta,
        },
      });

      if (printBlob) {
        const fd = new FormData();
        fd.append('file', new File([printBlob], `calendar_${selectedSize}_${Date.now()}.png`, { type: 'image/png' }));
        const upRes = await fetch('/api/upload', { method: 'POST', body: fd });
        const upData = await upRes.json();
        if (upRes.ok && upData.url) {
          composedPrintUrl = upData.url;
        }
      }

      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          orderType: 'calendar-5stage',
          status: 'Pending Payment',
          customerName: customerName.trim(),
          customerEmail: user.email,
          customerPhone: customerPhone.trim(),
          fulfillmentMethod,
          shippingAddress:
            fulfillmentMethod === 'delivery'
              ? {
                  street: street.trim(),
                  city: city.trim(),
                  state: stateName.trim() || 'India',
                  pincode: pincode.trim(),
                }
              : {
                  street: 'Store Counter Pickup',
                  city: 'Store Pickup',
                  state: '-',
                  pincode: '-',
                },
          paymentMethod: 'phonepe_gpay_upi',
          paymentScreenshotUrl,
          productId: `cal-5stage-${selectedSize}`,
          productTitle: `Custom Calendar (${CALENDAR_SIZE_SPECS[selectedSize].label}) · ${selectedBase.name}`,
          year: 2027,
          quantity,
          unitPrice,
          totalAmount,
          calendarStudioConfig: {
            baseDesignId: selectedBase.id,
            baseDesignName: selectedBase.name,
            baseDesignImageUrl: selectedBase.imageUrl,
            size: selectedSize,
            calendarTemplateId: selectedTemplate.id,
            calendarTemplateName: selectedTemplate.name,
            calendarTemplateImageUrl: selectedTemplate.overlayImageUrl,
            frameShapeId: selectedFrameId,
            frameShapeName: selectedFrame.name,
            customerPhotoUrl,
            customText: customText.trim() || undefined,
            textStyle: {
              fontFamily,
              fontColor,
              fontSize: (selectedTemplate.textSlot?.fontSize || 16) + fontSizeDelta,
            },
          },
          sheets: [
            {
              sheetId: `cal-${selectedSize}-sheet-1`,
              sheetTitle: `${selectedSize} Calendar (${selectedTemplate.name})`,
              selectedTemplateId: selectedTemplate.id,
              userImageBase64: customerPhotoUrl,
              composedPrintUrl,
              customText: customText.trim() || undefined,
            },
          ],
        }),
      });

      const data = await res.json();
      if (res.ok && data.success) {
        alert(`Order #${data.order.id} placed successfully!`);
        onOrderPlaced();
      } else {
        alert(data.error || 'Failed to place order.');
      }
    } catch {
      alert('Unexpected error placing order.');
    } finally {
      setSubmitting(false);
    }
  };

  // Shows the live calendar preview ONLY from Stage 3 onwards once a calendar template is picked
  const showCalendarPreview = stage >= 3 && !!selectedBase && !!selectedSize && !!selectedTemplate;

  const stepsMeta = [
    { id: 1, title: 'Base Design', icon: ImageIcon },
    { id: 2, title: 'Size (8×6 / 8×4)', icon: Ruler },
    { id: 3, title: 'Calendar Design', icon: Calendar },
    { id: 4, title: 'Frame Shape', icon: Shapes },
    { id: 5, title: 'Photo, Text & Order', icon: ShoppingBag },
  ] as const;

  return (
    <div className="p-6 sm:p-8 max-w-7xl mx-auto space-y-6">
      {/* Header + 5-Stage Stepper */}
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <span className="px-2.5 py-0.5 rounded-full bg-rose-500/15 text-rose-400 border border-rose-500/30 text-[10px] font-bold uppercase tracking-wider">
              5-Stage Guided Studio
            </span>
            <h2 className="text-2xl font-black text-white mt-1">
              Custom Desk Calendar Builder
            </h2>
          </div>

          {selectedBase && selectedSize && (
            <div className="px-4 py-2 rounded-2xl bg-slate-900 border border-slate-800 flex items-center gap-3 text-xs">
              <span className="text-slate-400">Price / unit:</span>
              <span className="text-lg font-black text-emerald-400">₹{unitPrice}</span>
              <span className="text-[10px] px-2 py-0.5 rounded bg-slate-800 text-slate-300 font-mono">
                {selectedSize} in
              </span>
            </div>
          )}
        </div>

        {/* 5-Step Progress Indicator */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
          {stepsMeta.map((s) => {
            const Icon = s.icon;
            const active = stage === s.id;
            const reachable = canReachStage(s.id);
            const completed =
              (s.id === 1 && !!selectedBase) ||
              (s.id === 2 && !!selectedSize) ||
              (s.id === 3 && !!selectedTemplate) ||
              (s.id === 4 && stage > 4) ||
              (s.id === 5 && !!customerPhotoUrl && !!paymentScreenshotUrl);

            return (
              <button
                key={s.id}
                type="button"
                disabled={!reachable}
                onClick={() => reachable && setStage(s.id)}
                className={`p-3 rounded-2xl border text-left transition flex items-center gap-2.5 ${
                  active
                    ? 'bg-rose-600 border-rose-500 text-white shadow-lg shadow-rose-600/20'
                    : completed
                    ? 'bg-slate-900 border-emerald-500/40 text-slate-200 hover:bg-slate-800'
                    : reachable
                    ? 'bg-slate-900 border-slate-800 text-slate-300 hover:bg-slate-800'
                    : 'bg-slate-950 border-slate-900 text-slate-600 cursor-not-allowed'
                }`}
              >
                <div
                  className={`w-7 h-7 rounded-xl flex items-center justify-center shrink-0 text-xs font-black ${
                    active
                      ? 'bg-white/20 text-white'
                      : completed
                      ? 'bg-emerald-500/20 text-emerald-400'
                      : 'bg-slate-800 text-slate-400'
                  }`}
                >
                  {completed && !active ? <CheckCircle2 className="w-4 h-4" /> : <Icon className="w-3.5 h-3.5" />}
                </div>
                <div className="min-w-0">
                  <span className="text-[9px] uppercase tracking-wider opacity-75 block">
                    Stage {s.id}
                  </span>
                  <span className="text-xs font-bold truncate block">{s.title}</span>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {loading ? (
        <div className="p-16 text-center text-slate-400 text-xs flex items-center justify-center gap-2">
          <Loader2 className="w-4 h-4 animate-spin text-rose-500" />
          Loading base designs & calendar templates...
        </div>
      ) : stage === 1 ? (
        /* ================= STAGE 1: PLAIN BASE DESIGN (NO PREVIEW) ================= */
        <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 space-y-5">
          <div>
            <h3 className="text-lg font-black text-white">
              Stage 1: Select Plain Base Design
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Choose the plain background board style first. Calendar layout & size are configured in the next steps.
            </p>
          </div>

          {baseDesigns.length === 0 ? (
            <div className="p-12 text-center border border-dashed border-slate-800 rounded-2xl text-xs text-slate-500">
              No base designs available yet. Ask Admin or Production Staff to upload plain base designs.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {baseDesigns.map((base) => {
                const isSelected = selectedBaseId === base.id;
                return (
                  <div
                    key={base.id}
                    onClick={() => {
                      setSelectedBaseId(base.id);
                      setStage(2);
                    }}
                    className={`group cursor-pointer rounded-2xl overflow-hidden border transition flex flex-col bg-slate-950 ${
                      isSelected
                        ? 'border-rose-500 ring-2 ring-rose-500/40 shadow-xl'
                        : 'border-slate-800 hover:border-slate-600'
                    }`}
                  >
                    <div className="aspect-[4/3] overflow-hidden bg-slate-900 relative">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={base.imageUrl}
                        alt={base.name}
                        className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
                      />
                      {isSelected && (
                        <span className="absolute top-3 right-3 px-2.5 py-1 rounded-full bg-rose-600 text-white text-[10px] font-bold flex items-center gap-1 shadow">
                          <CheckCircle2 className="w-3 h-3" /> Selected
                        </span>
                      )}
                    </div>
                    <div className="p-4 flex items-center justify-between gap-2">
                      <div>
                        <h4 className="font-bold text-sm text-white">{base.name}</h4>
                        {base.description && (
                          <p className="text-[11px] text-slate-400 line-clamp-1 mt-0.5">
                            {base.description}
                          </p>
                        )}
                      </div>
                      <span className="text-xs font-extrabold text-emerald-400 shrink-0">
                        From ₹{Math.min(base.price8x6, base.price8x4)}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      ) : stage === 2 ? (
        /* ================= STAGE 2: SIZE SELECTION (8x6 OR 8x4, STILL NO CALENDAR PREVIEW) ================= */
        <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-lg font-black text-white">
                Stage 2: Choose Calendar Size
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Base Selected: <span className="text-rose-400 font-bold">{selectedBase?.name}</span> &middot; Pick your physical calendar dimensions.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setStage(1)}
              className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-300 flex items-center gap-1"
            >
              <ChevronLeft className="w-3.5 h-3.5" /> Change Base
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {(['8x6', '8x4'] as CalendarSize[]).map((sz) => {
              const spec = CALENDAR_SIZE_SPECS[sz];
              const price = selectedBase
                ? sz === '8x6'
                  ? selectedBase.price8x6
                  : selectedBase.price8x4
                : 0;
              const templateCount = calendarTemplates.filter((t) => t.size === sz).length;
              const isSelected = selectedSize === sz;

              return (
                <div
                  key={sz}
                  onClick={() => {
                    handleSelectSize(sz);
                    setStage(3);
                  }}
                  className={`cursor-pointer p-6 rounded-3xl border transition flex flex-col justify-between gap-5 bg-slate-950 ${
                    isSelected
                      ? 'border-rose-500 ring-2 ring-rose-500/40 shadow-xl'
                      : 'border-slate-800 hover:border-slate-600'
                  }`}
                >
                  {/* Visual proportion box showing plain base sheet proportions */}
                  <div className="h-44 flex items-center justify-center bg-slate-900/60 rounded-2xl p-4 border border-slate-800">
                    <div
                      className="h-full max-w-full rounded-xl overflow-hidden border-2 border-slate-600 shadow-lg relative"
                      style={{ aspectRatio: spec.aspectRatio }}
                    >
                      {selectedBase && (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={selectedBase.imageUrl}
                          alt={selectedBase.name}
                          className="w-full h-full object-cover"
                        />
                      )}
                      <div className="absolute inset-0 bg-black/25 flex items-center justify-center">
                        <span className="px-3 py-1 rounded-full bg-slate-950/90 text-white font-mono text-xs font-black border border-slate-700">
                          {spec.inches}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-end justify-between">
                    <div>
                      <h4 className="text-lg font-black text-white">{spec.label}</h4>
                      <p className="text-xs text-slate-400 mt-0.5">{spec.description}</p>
                      <span className="inline-block mt-2 text-[11px] font-bold text-amber-400">
                        {templateCount} calendar template{templateCount === 1 ? '' : 's'} available
                      </span>
                    </div>
                    <div className="text-right shrink-0">
                      <span className="text-2xl font-black text-emerald-400">₹{price}</span>
                      <span className="block text-[10px] text-slate-500">per piece</span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        /* ================= STAGES 3, 4 & 5: LIVE CALENDAR PREVIEW STUDIO ================= */
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* LEFT: LIVE COMPOSITE CALENDAR STAGE (Starts appearing cleanly at Stage 3) */}
          <div className="lg:col-span-7 lg:sticky lg:top-6 bg-slate-900 border border-slate-800 rounded-3xl p-5 space-y-4">
            <div className="flex items-center justify-between text-xs">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-rose-500" />
                <span className="font-bold text-white">
                  {showCalendarPreview
                    ? `Live ${CALENDAR_SIZE_SPECS[selectedSize!].label} Calendar Preview`
                    : `Select a ${CALENDAR_SIZE_SPECS[selectedSize!].label} Calendar Template to Preview`}
                </span>
              </div>
              <span className="text-[11px] font-mono text-slate-400">
                {selectedBase?.name} &middot; {selectedSize}&quot;
              </span>
            </div>

            {selectedBase && selectedSize && (
              <div
                className="relative w-full rounded-2xl overflow-hidden shadow-2xl border border-slate-700 bg-slate-950 select-none"
                style={{ aspectRatio: CALENDAR_SIZE_SPECS[selectedSize].aspectRatio }}
              >
                {/* Layer 1: Plain Base Design */}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={selectedBase.imageUrl}
                  alt={selectedBase.name}
                  className="absolute inset-0 w-full h-full object-cover pointer-events-none"
                />

                {!selectedTemplate ? (
                  <div className="absolute inset-0 bg-slate-950/60 backdrop-blur-[1px] flex flex-col items-center justify-center p-6 text-center">
                    <Calendar className="w-10 h-10 text-rose-500 mb-2" />
                    <p className="text-sm font-black text-white">
                      Pick a {selectedSize}&quot; Calendar Template on the right
                    </p>
                    <p className="text-xs text-slate-300 mt-1 max-w-sm">
                      Once selected, the calendar grid overlays onto your plain base design so you can preview and choose your photo frame shape.
                    </p>
                  </div>
                ) : (
                  <>
                    {/* Layer 2: Size-Filtered Calendar Template Overlay */}
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={selectedTemplate.overlayImageUrl}
                      alt={selectedTemplate.name}
                      className="absolute inset-0 w-full h-full object-fill pointer-events-none z-10"
                    />

                    {/* Layer 3: Customer Photo Frame Slot (Clipped by Stage 4 Shape) */}
                    <div
                      className="absolute z-20 overflow-hidden transition-all duration-200"
                      style={{
                        left: `${selectedTemplate.photoSlot.x}%`,
                        top: `${selectedTemplate.photoSlot.y}%`,
                        width: `${selectedTemplate.photoSlot.width}%`,
                        height: `${selectedTemplate.photoSlot.height}%`,
                        clipPath: selectedFrame.clipPath,
                        borderRadius: selectedFrame.borderRadius,
                      }}
                    >
                      {customerPhotoUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={customerPhotoUrl}
                          alt="Customer upload"
                          className="w-full h-full object-cover pointer-events-none"
                          style={{
                            transform: `scale(${photoScale}) translate(${photoOffsetX}px, ${photoOffsetY}px)`,
                            transformOrigin: 'center center',
                          }}
                        />
                      ) : (
                        <div
                          onClick={() => stage >= 4 && setStage(5)}
                          className="w-full h-full bg-rose-500/20 border-2 border-dashed border-rose-400 flex flex-col items-center justify-center p-2 text-center cursor-pointer hover:bg-rose-500/30 transition"
                        >
                          <ImageIcon className="w-6 h-6 text-rose-200 mb-1" />
                          <span className="text-[10px] font-black uppercase text-white tracking-wider drop-shadow">
                            {stage === 3 ? 'Photo Area' : selectedFrame.name}
                          </span>
                          <span className="text-[9px] text-rose-100 mt-0.5">
                            {stage >= 4 ? 'Upload photo in Stage 5' : 'Choose frame next'}
                          </span>
                        </div>
                      )}
                    </div>

                    {/* Layer 4: Optional Custom Text */}
                    {selectedTemplate.textSlot?.enabled && customText.trim() && (
                      <div
                        className="absolute z-30 -translate-x-1/2 -translate-y-1/2 font-bold whitespace-nowrap pointer-events-none drop-shadow"
                        style={{
                          left: `${selectedTemplate.textSlot.x}%`,
                          top: `${selectedTemplate.textSlot.y}%`,
                          fontFamily,
                          color: fontColor,
                          fontSize: `${Math.max(11, (selectedTemplate.textSlot.fontSize || 16) + fontSizeDelta)}px`,
                        }}
                      >
                        {customText}
                      </div>
                    )}
                  </>
                )}
              </div>
            )}

            {/* Quick Summary Strip under Live Preview */}
            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-800 text-[11px] text-slate-400">
              <span>
                1. Base: <strong className="text-white">{selectedBase?.name}</strong>
              </span>
              <span>
                2. Size: <strong className="text-white">{selectedSize}&quot;</strong>
              </span>
              <span>
                3. Template:{' '}
                <strong className="text-white">{selectedTemplate?.name || 'Not selected'}</strong>
              </span>
              <span>
                4. Frame:{' '}
                <strong className="text-white">{stage >= 4 ? selectedFrame.name : 'Pending'}</strong>
              </span>
            </div>
          </div>

          {/* RIGHT: STAGE 3 / 4 / 5 INTERACTIVE CONTROLS */}
          <div className="lg:col-span-5 bg-slate-900 border border-slate-800 rounded-3xl p-5 space-y-5">
            {stage === 3 && (
              /* ---------- STAGE 3: CALENDAR TEMPLATE PICKER AS PER SIZE ---------- */
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-base font-black text-white">
                      Stage 3: Select {selectedSize}&quot; Calendar Design
                    </h3>
                    <p className="text-xs text-slate-400">
                      Templates below are designed specifically for {CALENDAR_SIZE_SPECS[selectedSize!].label}.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setStage(2)}
                    className="text-xs text-slate-400 hover:text-white flex items-center gap-1"
                  >
                    <ChevronLeft className="w-3.5 h-3.5" /> Size
                  </button>
                </div>

                {sizeFilteredTemplates.length === 0 ? (
                  <div className="p-8 text-center rounded-2xl border border-dashed border-slate-800 text-xs text-slate-500">
                    No calendar templates uploaded for {selectedSize}&quot; yet. Staff/Admin can upload them in Calendar Assets Manager.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-[420px] overflow-y-auto pr-1">
                    {sizeFilteredTemplates.map((tpl) => {
                      const active = selectedTemplateId === tpl.id;
                      return (
                        <div
                          key={tpl.id}
                          onClick={() => setSelectedTemplateId(tpl.id)}
                          className={`cursor-pointer p-3 rounded-2xl border transition bg-slate-950 space-y-2 ${
                            active
                              ? 'border-rose-500 ring-2 ring-rose-500/40'
                              : 'border-slate-800 hover:border-slate-600'
                          }`}
                        >
                          <div
                            className="relative w-full rounded-xl overflow-hidden bg-slate-800"
                            style={{ aspectRatio: CALENDAR_SIZE_SPECS[tpl.size].aspectRatio }}
                          >
                            {selectedBase && (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img
                                src={selectedBase.imageUrl}
                                alt=""
                                className="absolute inset-0 w-full h-full object-cover opacity-80"
                              />
                            )}
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={tpl.overlayImageUrl}
                              alt={tpl.name}
                              className="relative z-10 w-full h-full object-fill"
                            />
                          </div>
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-bold text-white truncate">
                              {tpl.name}
                            </span>
                            {active && <CheckCircle2 className="w-4 h-4 text-rose-500 shrink-0" />}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}

                <button
                  type="button"
                  disabled={!selectedTemplate}
                  onClick={() => setStage(4)}
                  className="w-full py-3 rounded-xl bg-rose-600 hover:bg-rose-500 disabled:opacity-40 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-lg shadow-rose-600/20 transition"
                >
                  <span>Next: Choose Photo Frame Shape</span>
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            )}

            {stage === 4 && (
              /* ---------- STAGE 4: PHOTO FRAME SHAPE PICKER ---------- */
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-base font-black text-white">
                      Stage 4: Choose Photo Frame Shape
                    </h3>
                    <p className="text-xs text-slate-400">
                      Tap a shape to preview it live inside the calendar frame.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setStage(3)}
                    className="text-xs text-slate-400 hover:text-white flex items-center gap-1"
                  >
                    <ChevronLeft className="w-3.5 h-3.5" /> Template
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-3 max-h-[420px] overflow-y-auto pr-1">
                  {FRAME_SHAPES.map((shape) => {
                    const active = selectedFrameId === shape.id;
                    return (
                      <button
                        key={shape.id}
                        type="button"
                        onClick={() => setSelectedFrameId(shape.id)}
                        className={`p-3 rounded-2xl border text-left transition flex items-center gap-3 bg-slate-950 ${
                          active
                            ? 'border-rose-500 ring-2 ring-rose-500/40'
                            : 'border-slate-800 hover:border-slate-600'
                        }`}
                      >
                        <div className="w-11 h-11 rounded-lg bg-slate-900 flex items-center justify-center p-1.5 shrink-0">
                          <div
                            className="w-full h-full bg-gradient-to-tr from-rose-500 to-amber-400"
                            style={{
                              clipPath: shape.clipPath,
                              borderRadius: shape.borderRadius,
                            }}
                          />
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-white truncate">{shape.name}</p>
                          <p className="text-[10px] text-slate-400 truncate">
                            {shape.description}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>

                <button
                  type="button"
                  onClick={() => setStage(5)}
                  className="w-full py-3 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-lg shadow-rose-600/20 transition"
                >
                  <span>Next: Upload Photo, Text & Checkout</span>
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            )}

            {stage === 5 && (
              /* ---------- STAGE 5: UPLOAD PHOTO, TEXT, QUANTITY, PAYMENT & PICKUP/DELIVERY ---------- */
              <form onSubmit={handlePlaceOrder} className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-base font-black text-white">
                      Stage 5: Upload Image, Text & Order
                    </h3>
                    <p className="text-xs text-slate-400">
                      Add your photo, optional message, payment proof & delivery choice.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setStage(4)}
                    className="text-xs text-slate-400 hover:text-white flex items-center gap-1"
                  >
                    <ChevronLeft className="w-3.5 h-3.5" /> Shape
                  </button>
                </div>

                {/* 5A. Customer Photo Upload & Zoom/Pan */}
                <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-white">
                      1. Upload Customer Photo *
                    </span>
                    {customerPhotoUrl && (
                      <span className="text-[10px] font-bold text-emerald-400">
                        Uploaded
                      </span>
                    )}
                  </div>

                  <label className="block cursor-pointer">
                    <div className="py-2.5 px-4 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold flex items-center justify-center gap-2 transition">
                      {uploadingPhoto ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <Upload className="w-4 h-4" />
                      )}
                      <span>
                        {uploadingPhoto
                          ? 'Uploading Photo...'
                          : customerPhotoUrl
                          ? 'Replace Photo'
                          : 'Choose Photo (JPG / PNG / WEBP)'}
                      </span>
                    </div>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) uploadImageFile(f, setUploadingPhoto, setCustomerPhotoUrl);
                      }}
                    />
                  </label>

                  {customerPhotoUrl && (
                    <div className="space-y-2 pt-2 border-t border-slate-800 text-[11px]">
                      <div className="flex items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => setPhotoScale((s) => Math.max(0.6, +(s - 0.15).toFixed(2)))}
                          className="px-2.5 py-1 rounded-lg bg-slate-800 text-white flex items-center gap-1"
                        >
                          <ZoomOut className="w-3 h-3" /> -
                        </button>
                        <span className="font-mono text-sky-400 font-bold">
                          Zoom {photoScale.toFixed(2)}x
                        </span>
                        <button
                          type="button"
                          onClick={() => setPhotoScale((s) => Math.min(3.5, +(s + 0.15).toFixed(2)))}
                          className="px-2.5 py-1 rounded-lg bg-slate-800 text-white flex items-center gap-1"
                        >
                          <ZoomIn className="w-3 h-3" /> +
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setPhotoScale(1);
                            setPhotoOffsetX(0);
                            setPhotoOffsetY(0);
                          }}
                          className="px-2 py-1 rounded-lg bg-slate-800 text-slate-300"
                          title="Reset position"
                        >
                          <RotateCcw className="w-3 h-3" />
                        </button>
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <label className="text-slate-400">
                          Pan X
                          <input
                            type="range"
                            min={-80}
                            max={80}
                            value={photoOffsetX}
                            onChange={(e) => setPhotoOffsetX(Number(e.target.value))}
                            className="w-full accent-rose-500"
                          />
                        </label>
                        <label className="text-slate-400">
                          Pan Y
                          <input
                            type="range"
                            min={-80}
                            max={80}
                            value={photoOffsetY}
                            onChange={(e) => setPhotoOffsetY(Number(e.target.value))}
                            className="w-full accent-rose-500"
                          />
                        </label>
                      </div>
                    </div>
                  )}
                </div>

                {/* 5B. Optional Text */}
                {selectedTemplate?.textSlot?.enabled && (
                  <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 space-y-3">
                    <span className="text-xs font-bold text-white block">
                      2. Custom Text (Optional)
                    </span>
                    <input
                      type="text"
                      value={customText}
                      onChange={(e) => setCustomText(e.target.value)}
                      placeholder="Add family name, greeting, or brand slogan..."
                      className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-800 text-xs text-white focus:border-rose-500 focus:outline-none"
                    />
                    {customText.trim() && (
                      <div className="space-y-2">
                        <div className="flex flex-wrap gap-1.5">
                          {FONT_OPTIONS.map((f) => (
                            <button
                              key={f.id}
                              type="button"
                              onClick={() => setFontFamily(f.id)}
                              className={`px-2 py-1 rounded-lg text-[10px] font-bold ${
                                fontFamily === f.id
                                  ? 'bg-rose-600 text-white'
                                  : 'bg-slate-900 text-slate-400 border border-slate-800'
                              }`}
                            >
                              {f.label}
                            </button>
                          ))}
                        </div>
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-1.5">
                            {COLOR_SWATCHES.map((hex) => (
                              <button
                                key={hex}
                                type="button"
                                onClick={() => setFontColor(hex)}
                                className={`w-5 h-5 rounded-full border ${
                                  fontColor === hex ? 'ring-2 ring-sky-400 border-white' : 'border-slate-600'
                                }`}
                                style={{ backgroundColor: hex }}
                              />
                            ))}
                          </div>
                          <div className="flex items-center gap-1.5 text-[11px]">
                            <button
                              type="button"
                              onClick={() => setFontSizeDelta((d) => Math.max(-6, d - 2))}
                              className="px-2 py-0.5 rounded bg-slate-800 text-white font-bold"
                            >
                              A-
                            </button>
                            <button
                              type="button"
                              onClick={() => setFontSizeDelta((d) => Math.min(12, d + 2))}
                              className="px-2 py-0.5 rounded bg-slate-800 text-white font-bold"
                            >
                              A+
                            </button>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* 5C. Quantity & Contact */}
                <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-white">3. Quantity & Contact</span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                        className="w-7 h-7 rounded-lg bg-slate-800 text-white font-bold text-xs"
                      >
                        -
                      </button>
                      <input
                        type="number"
                        min={1}
                        value={quantity}
                        onChange={(e) => setQuantity(Math.max(1, Number(e.target.value) || 1))}
                        className="w-12 text-center py-1 rounded-lg bg-slate-900 border border-slate-800 text-xs font-bold text-white"
                      />
                      <button
                        type="button"
                        onClick={() => setQuantity((q) => q + 1)}
                        className="w-7 h-7 rounded-lg bg-slate-800 text-white font-bold text-xs"
                      >
                        +
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <input
                      type="text"
                      required
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      placeholder="Full Name *"
                      className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-800 text-xs text-white focus:border-rose-500 focus:outline-none"
                    />
                    <input
                      type="tel"
                      required
                      value={customerPhone}
                      onChange={(e) => setCustomerPhone(e.target.value)}
                      placeholder="Mobile Number *"
                      className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-800 text-xs text-white focus:border-rose-500 focus:outline-none"
                    />
                  </div>
                </div>

                {/* 5D. Fulfillment: Store Pickup vs Home Delivery */}
                <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 space-y-3">
                  <span className="text-xs font-bold text-white block">
                    4. Store Pickup or Home Delivery *
                  </span>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setFulfillmentMethod('pickup')}
                      className={`p-3 rounded-xl border text-left transition flex items-center gap-2 ${
                        fulfillmentMethod === 'pickup'
                          ? 'bg-rose-600/20 border-rose-500 text-white'
                          : 'bg-slate-900 border-slate-800 text-slate-400'
                      }`}
                    >
                      <Store className="w-4 h-4 text-rose-400 shrink-0" />
                      <div>
                        <p className="text-xs font-bold">Store Pickup</p>
                        <p className="text-[10px] opacity-75">Collect at PrintAvenue</p>
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => setFulfillmentMethod('delivery')}
                      className={`p-3 rounded-xl border text-left transition flex items-center gap-2 ${
                        fulfillmentMethod === 'delivery'
                          ? 'bg-rose-600/20 border-rose-500 text-white'
                          : 'bg-slate-900 border-slate-800 text-slate-400'
                      }`}
                    >
                      <Truck className="w-4 h-4 text-sky-400 shrink-0" />
                      <div>
                        <p className="text-xs font-bold">Home Delivery</p>
                        <p className="text-[10px] opacity-75">Ship to your address</p>
                      </div>
                    </button>
                  </div>

                  {fulfillmentMethod === 'delivery' && (
                    <div className="space-y-2 pt-1">
                      <input
                        type="text"
                        required
                        value={street}
                        onChange={(e) => setStreet(e.target.value)}
                        placeholder="House / Flat No., Street, Landmark *"
                        className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-800 text-xs text-white focus:border-rose-500 focus:outline-none"
                      />
                      <div className="grid grid-cols-3 gap-2">
                        <input
                          type="text"
                          required
                          value={city}
                          onChange={(e) => setCity(e.target.value)}
                          placeholder="City *"
                          className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-800 text-xs text-white focus:border-rose-500 focus:outline-none"
                        />
                        <input
                          type="text"
                          value={stateName}
                          onChange={(e) => setStateName(e.target.value)}
                          placeholder="State"
                          className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-800 text-xs text-white focus:border-rose-500 focus:outline-none"
                        />
                        <input
                          type="text"
                          required
                          value={pincode}
                          onChange={(e) => setPincode(e.target.value)}
                          placeholder="Pincode *"
                          className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-800 text-xs text-white focus:border-rose-500 focus:outline-none"
                        />
                      </div>
                    </div>
                  )}
                </div>

                {/* 5E. PhonePe / GPay Payment Screenshot */}
                <div className="p-4 rounded-2xl bg-slate-950 border border-amber-500/30 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-white flex items-center gap-1.5">
                      <Smartphone className="w-4 h-4 text-amber-400" />
                      5. PhonePe / GPay Payment Screenshot *
                    </span>
                    <span className="text-sm font-black text-emerald-400">
                      Pay ₹{totalAmount}
                    </span>
                  </div>

                  <p className="text-[11px] text-slate-400">
                    Pay <strong className="text-white">₹{totalAmount}</strong> via PhonePe or Google Pay and upload the transaction screenshot below.
                  </p>

                  <label className="block cursor-pointer">
                    <div className="border-2 border-dashed border-slate-700 hover:border-amber-500 rounded-xl p-3 text-center bg-slate-900 transition">
                      {paymentScreenshotUrl ? (
                        <div className="flex items-center gap-3 text-left">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={paymentScreenshotUrl}
                            alt="Payment Screenshot"
                            className="w-12 h-12 rounded-lg object-cover border border-slate-700"
                          />
                          <div>
                            <p className="text-xs font-bold text-emerald-400">
                              Payment Screenshot Attached
                            </p>
                            <p className="text-[10px] text-slate-400">
                              Click to replace screenshot
                            </p>
                          </div>
                        </div>
                      ) : (
                        <div className="py-2 flex items-center justify-center gap-2 text-xs font-bold text-amber-300">
                          {uploadingPayment ? (
                            <Loader2 className="w-4 h-4 animate-spin" />
                          ) : (
                            <Upload className="w-4 h-4" />
                          )}
                          <span>
                            {uploadingPayment
                              ? 'Uploading Screenshot...'
                              : 'Upload PhonePe / GPay Screenshot'}
                          </span>
                        </div>
                      )}
                    </div>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) uploadImageFile(f, setUploadingPayment, setPaymentScreenshotUrl);
                      }}
                    />
                  </label>
                </div>

                {/* Final Submit Button */}
                <button
                  type="submit"
                  disabled={submitting || uploadingPhoto || uploadingPayment}
                  className="w-full py-3.5 rounded-xl bg-gradient-to-r from-rose-600 to-amber-600 hover:from-rose-500 hover:to-amber-500 disabled:opacity-50 text-white font-black text-sm shadow-xl shadow-rose-600/20 flex items-center justify-center gap-2 transition"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Generating Print Sheet & Placing Order...</span>
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="w-4 h-4" />
                      <span>Place Order · ₹{totalAmount} ({quantity} pcs)</span>
                    </>
                  )}
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
