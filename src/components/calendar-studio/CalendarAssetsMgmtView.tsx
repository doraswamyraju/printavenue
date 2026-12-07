'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { AuthUser } from '@/lib/auth';
import {
  CalendarBaseDesign,
  CalendarSizeTemplate,
  CalendarSize,
  CALENDAR_SIZE_SPECS,
} from '@/types/calendarStudio';
import {
  Upload,
  Plus,
  Trash2,
  CheckCircle2,
  Image as ImageIcon,
  Calendar,
  Sliders,
  Eye,
  EyeOff,
  Loader2,
  Edit3,
} from 'lucide-react';

interface Props {
  user: AuthUser;
}

export const CalendarAssetsMgmtView: React.FC<Props> = ({ user }) => {
  const [activeTab, setActiveTab] = useState<'bases' | 'templates'>('bases');
  const [baseDesigns, setBaseDesigns] = useState<CalendarBaseDesign[]>([]);
  const [calendarTemplates, setCalendarTemplates] = useState<CalendarSizeTemplate[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);

  // Base Design form state
  const [editingBaseId, setEditingBaseId] = useState<string | null>(null);
  const [baseName, setBaseName] = useState('');
  const [baseDesc, setBaseDesc] = useState('');
  const [baseImageUrl, setBaseImageUrl] = useState('');
  const [price8x6, setPrice8x6] = useState<number>(349);
  const [price8x4, setPrice8x4] = useState<number>(279);

  // Calendar Template form state
  const [editingTplId, setEditingTplId] = useState<string | null>(null);
  const [tplName, setTplName] = useState('');
  const [tplSize, setTplSize] = useState<CalendarSize>('8x6');
  const [tplImageUrl, setTplImageUrl] = useState('');
  const [photoX, setPhotoX] = useState(6);
  const [photoY, setPhotoY] = useState(12);
  const [photoW, setPhotoW] = useState(40);
  const [photoH, setPhotoH] = useState(68);
  const [textEnabled, setTextEnabled] = useState(true);
  const [textX, setTextX] = useState(26);
  const [textY, setTextY] = useState(88);
  const [textColor, setTextColor] = useState('#FFFFFF');
  const [textSize, setTextSize] = useState(16);
  const [tplSizeFilter, setTplSizeFilter] = useState<'ALL' | CalendarSize>('ALL');

  const fetchAssets = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/calendar-studio?all=true');
      const data = await res.json();
      if (data.baseDesigns) setBaseDesigns(data.baseDesigns);
      if (data.calendarTemplates) setCalendarTemplates(data.calendarTemplates);
    } catch (e) {
      console.error('Failed to load calendar assets:', e);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAssets();
  }, [fetchAssets]);

  const handleFileUpload = async (
    file: File,
    onDone: (url: string) => void
  ) => {
    setUploadingImage(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      const res = await fetch('/api/upload', {
        method: 'POST',
        body: formData,
      });
      const data = await res.json();
      if (res.ok && data.url) {
        onDone(data.url);
      } else {
        alert(data.error || 'Upload failed');
      }
    } catch {
      alert('Failed to upload image file.');
    } finally {
      setUploadingImage(false);
    }
  };

  const resetBaseForm = () => {
    setEditingBaseId(null);
    setBaseName('');
    setBaseDesc('');
    setBaseImageUrl('');
    setPrice8x6(349);
    setPrice8x4(279);
  };

  const resetTplForm = () => {
    setEditingTplId(null);
    setTplName('');
    setTplSize('8x6');
    setTplImageUrl('');
    setPhotoX(6);
    setPhotoY(12);
    setPhotoW(40);
    setPhotoH(68);
    setTextEnabled(true);
    setTextX(26);
    setTextY(88);
    setTextColor('#FFFFFF');
    setTextSize(16);
  };

  const handleSaveBase = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!baseName.trim() || !baseImageUrl) {
      alert('Please enter a name and upload a plain base design image.');
      return;
    }
    setSaving(true);
    try {
      const payload: CalendarBaseDesign = {
        id: editingBaseId || `base_${Date.now()}`,
        name: baseName.trim(),
        description: baseDesc.trim(),
        imageUrl: baseImageUrl,
        price8x6: Number(price8x6) || 349,
        price8x4: Number(price8x4) || 279,
        isActive: true,
        createdBy: user.name,
        createdAt: new Date().toISOString(),
      };
      const res = await fetch('/api/calendar-studio', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'save_base', baseDesign: payload }),
      });
      if (res.ok) {
        resetBaseForm();
        await fetchAssets();
      } else {
        alert('Failed to save base design.');
      }
    } finally {
      setSaving(false);
    }
  };

  const handleToggleBaseActive = async (base: CalendarBaseDesign) => {
    await fetch('/api/calendar-studio', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'save_base',
        baseDesign: { ...base, isActive: !base.isActive },
      }),
    });
    fetchAssets();
  };

  const handleDeleteBase = async (id: string) => {
    if (!confirm('Delete this base design?')) return;
    await fetch(`/api/calendar-studio?kind=base&id=${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
    fetchAssets();
  };

  const handleSaveTemplate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!tplName.trim() || !tplImageUrl) {
      alert('Please enter a template name and upload a calendar template graphic.');
      return;
    }
    setSaving(true);
    try {
      const payload: CalendarSizeTemplate = {
        id: editingTplId || `cal_tpl_${Date.now()}`,
        name: tplName.trim(),
        size: tplSize,
        overlayImageUrl: tplImageUrl,
        photoSlot: { x: photoX, y: photoY, width: photoW, height: photoH },
        textSlot: {
          enabled: textEnabled,
          x: textX,
          y: textY,
          defaultColor: textColor,
          fontSize: textSize,
        },
        isActive: true,
        createdBy: user.name,
        createdAt: new Date().toISOString(),
      };
      const res = await fetch('/api/calendar-studio', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'save_template', calendarTemplate: payload }),
      });
      if (res.ok) {
        resetTplForm();
        await fetchAssets();
      } else {
        alert('Failed to save calendar template.');
      }
    } finally {
      setSaving(false);
    }
  };

  const handleToggleTemplateActive = async (tpl: CalendarSizeTemplate) => {
    await fetch('/api/calendar-studio', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'save_template',
        calendarTemplate: { ...tpl, isActive: !tpl.isActive },
      }),
    });
    fetchAssets();
  };

  const handleDeleteTemplate = async (id: string) => {
    if (!confirm('Delete this calendar template?')) return;
    await fetch(`/api/calendar-studio?kind=template&id=${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
    fetchAssets();
  };

  const filteredTemplates = calendarTemplates.filter((t) =>
    tplSizeFilter === 'ALL' ? true : t.size === tplSizeFilter
  );

  return (
    <div className="p-6 sm:p-8 max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800 pb-5">
        <div>
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full bg-amber-500/15 text-amber-400 border border-amber-500/30 text-[10px] font-bold uppercase tracking-wider">
              Admin & Production Staff
            </span>
            <span className="text-[11px] text-slate-500 font-mono">
              5-Stage Calendar Module
            </span>
          </div>
          <h2 className="text-2xl font-black text-white mt-1">
            Calendar Assets Manager
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Upload plain base designs (Stage 1) and size-matched 8×6 / 8×4 calendar templates (Stage 3). Separate from main catalog.
          </p>
        </div>

        {/* Mode Switch */}
        <div className="flex bg-slate-900 p-1 rounded-2xl border border-slate-800">
          <button
            onClick={() => setActiveTab('bases')}
            className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition ${
              activeTab === 'bases'
                ? 'bg-rose-600 text-white shadow'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <ImageIcon className="w-4 h-4" />
            <span>1. Plain Base Designs ({baseDesigns.length})</span>
          </button>
          <button
            onClick={() => setActiveTab('templates')}
            className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition ${
              activeTab === 'templates'
                ? 'bg-rose-600 text-white shadow'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Calendar className="w-4 h-4" />
            <span>2. Calendar Templates ({calendarTemplates.length})</span>
          </button>
        </div>
      </div>

      {loading ? (
        <div className="p-12 text-center text-slate-400 text-xs flex items-center justify-center gap-2">
          <Loader2 className="w-4 h-4 animate-spin text-rose-500" />
          Loading calendar assets...
        </div>
      ) : activeTab === 'bases' ? (
        /* TAB 1: PLAIN BASE DESIGNS */
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Upload Form */}
          <form
            onSubmit={handleSaveBase}
            className="lg:col-span-4 bg-slate-900 border border-slate-800 rounded-3xl p-5 space-y-4 h-fit"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-black text-white flex items-center gap-2">
                <Plus className="w-4 h-4 text-rose-500" />
                {editingBaseId ? 'Edit Plain Base Design' : 'Upload Plain Base Design'}
              </h3>
              {editingBaseId && (
                <button
                  type="button"
                  onClick={resetBaseForm}
                  className="text-[11px] text-slate-400 hover:text-white underline"
                >
                  Cancel Edit
                </button>
              )}
            </div>

            <p className="text-[11px] text-slate-400 leading-relaxed">
              Plain backdrop artwork only (wood, floral border, marble, solid texture). No calendar dates on this layer.
            </p>

            {/* Upload Dropzone */}
            <label className="block cursor-pointer">
              <div className="border-2 border-dashed border-slate-700 hover:border-rose-500 rounded-2xl p-4 text-center bg-slate-950 transition">
                {baseImageUrl ? (
                  <div className="space-y-2">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={baseImageUrl}
                      alt="Plain Base Preview"
                      className="w-full h-36 object-cover rounded-xl border border-slate-800"
                    />
                    <span className="text-[11px] text-emerald-400 font-bold block">
                      Click to replace artwork
                    </span>
                  </div>
                ) : (
                  <div className="py-6 flex flex-col items-center gap-2 text-slate-400">
                    {uploadingImage ? (
                      <Loader2 className="w-6 h-6 animate-spin text-rose-500" />
                    ) : (
                      <Upload className="w-6 h-6 text-rose-500" />
                    )}
                    <span className="text-xs font-bold text-white">
                      {uploadingImage ? 'Uploading...' : 'Upload Plain Base Image'}
                    </span>
                    <span className="text-[10px] text-slate-500">
                      PNG, JPG, WEBP or SVG
                    </span>
                  </div>
                )}
              </div>
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) handleFileUpload(file, setBaseImageUrl);
                }}
              />
            </label>

            <div>
              <label className="text-[11px] font-bold text-slate-300 block mb-1">
                Base Design Name *
              </label>
              <input
                type="text"
                value={baseName}
                onChange={(e) => setBaseName(e.target.value)}
                placeholder="e.g. Royal Teak Wood, Pastel Floral"
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white focus:border-rose-500 focus:outline-none"
                required
              />
            </div>

            <div>
              <label className="text-[11px] font-bold text-slate-300 block mb-1">
                Short Note (Optional)
              </label>
              <input
                type="text"
                value={baseDesc}
                onChange={(e) => setBaseDesc(e.target.value)}
                placeholder="e.g. Matte textured desk stand"
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white focus:border-rose-500 focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-[11px] font-bold text-slate-300 block mb-1">
                  Price 8×6 (₹)
                </label>
                <input
                  type="number"
                  min={1}
                  value={price8x6}
                  onChange={(e) => setPrice8x6(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white focus:border-rose-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="text-[11px] font-bold text-slate-300 block mb-1">
                  Price 8×4 (₹)
                </label>
                <input
                  type="number"
                  min={1}
                  value={price8x4}
                  onChange={(e) => setPrice8x4(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white focus:border-rose-500 focus:outline-none"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={saving || uploadingImage}
              className="w-full py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 disabled:opacity-50 text-white font-bold text-xs shadow-lg shadow-rose-600/20 flex items-center justify-center gap-2 transition"
            >
              {saving ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <CheckCircle2 className="w-4 h-4" />
              )}
              <span>{editingBaseId ? 'Update Base Design' : 'Publish Plain Base Design'}</span>
            </button>
          </form>

          {/* Existing Base Designs Grid */}
          <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-4 h-fit">
            {baseDesigns.map((base) => (
              <div
                key={base.id}
                className={`p-4 rounded-2xl bg-slate-900 border transition flex flex-col gap-3 ${
                  base.isActive !== false ? 'border-slate-800' : 'border-slate-800/50 opacity-60'
                }`}
              >
                <div className="relative aspect-[4/3] rounded-xl overflow-hidden bg-slate-950 border border-slate-800">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={base.imageUrl}
                    alt={base.name}
                    className="w-full h-full object-cover"
                  />
                  <span
                    className={`absolute top-2 right-2 px-2 py-0.5 rounded-full text-[10px] font-bold ${
                      base.isActive !== false
                        ? 'bg-emerald-950/90 text-emerald-300 border border-emerald-700'
                        : 'bg-slate-900/90 text-slate-400 border border-slate-700'
                    }`}
                  >
                    {base.isActive !== false ? 'Active' : 'Hidden'}
                  </span>
                </div>

                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h4 className="font-bold text-sm text-white">{base.name}</h4>
                    {base.description && (
                      <p className="text-[11px] text-slate-400 line-clamp-1">
                        {base.description}
                      </p>
                    )}
                    <div className="flex items-center gap-2 mt-1.5 text-[11px] font-mono">
                      <span className="px-2 py-0.5 rounded bg-slate-950 text-emerald-400 border border-slate-800">
                        8×6: ₹{base.price8x6}
                      </span>
                      <span className="px-2 py-0.5 rounded bg-slate-950 text-sky-400 border border-slate-800">
                        8×4: ₹{base.price8x4}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 pt-2 border-t border-slate-800 text-[11px]">
                  <button
                    type="button"
                    onClick={() => {
                      setEditingBaseId(base.id);
                      setBaseName(base.name);
                      setBaseDesc(base.description || '');
                      setBaseImageUrl(base.imageUrl);
                      setPrice8x6(base.price8x6);
                      setPrice8x4(base.price8x4);
                    }}
                    className="flex-1 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-white font-semibold flex items-center justify-center gap-1"
                  >
                    <Edit3 className="w-3 h-3" /> Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => handleToggleBaseActive(base)}
                    className="py-1.5 px-3 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 flex items-center gap-1"
                    title="Toggle visibility"
                  >
                    {base.isActive !== false ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteBase(base.id)}
                    className="py-1.5 px-3 rounded-lg bg-rose-950/70 hover:bg-rose-900 text-rose-300"
                    title="Delete base design"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : (
        /* TAB 2: SIZE-SPECIFIC CALENDAR TEMPLATES (8x6 & 8x4) */
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form
            onSubmit={handleSaveTemplate}
            className="lg:col-span-5 bg-slate-900 border border-slate-800 rounded-3xl p-5 space-y-4 h-fit"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-black text-white flex items-center gap-2">
                <Calendar className="w-4 h-4 text-rose-500" />
                {editingTplId ? 'Edit Calendar Template' : 'Upload Calendar Template'}
              </h3>
              {editingTplId && (
                <button
                  type="button"
                  onClick={resetTplForm}
                  className="text-[11px] text-slate-400 hover:text-white underline"
                >
                  Cancel Edit
                </button>
              )}
            </div>

            {/* Target Size Selector */}
            <div className="grid grid-cols-2 gap-2">
              {(['8x6', '8x4'] as CalendarSize[]).map((sz) => (
                <button
                  key={sz}
                  type="button"
                  onClick={() => setTplSize(sz)}
                  className={`p-3 rounded-xl border text-left transition ${
                    tplSize === sz
                      ? 'bg-rose-600/20 border-rose-500 text-white'
                      : 'bg-slate-950 border-slate-800 text-slate-400 hover:border-slate-700'
                  }`}
                >
                  <p className="text-xs font-black">{CALENDAR_SIZE_SPECS[sz].label}</p>
                  <p className="text-[10px] opacity-75">
                    {CALENDAR_SIZE_SPECS[sz].printWidthPx}×{CALENDAR_SIZE_SPECS[sz].printHeightPx}px
                  </p>
                </button>
              ))}
            </div>

            <div>
              <label className="text-[11px] font-bold text-slate-300 block mb-1">
                Template Name *
              </label>
              <input
                type="text"
                value={tplName}
                onChange={(e) => setTplName(e.target.value)}
                placeholder="e.g. Modern Gold Grid 2027 (8×6)"
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white focus:border-rose-500 focus:outline-none"
                required
              />
            </div>

            {/* Upload Overlay Artwork */}
            <label className="block cursor-pointer">
              <div className="border-2 border-dashed border-slate-700 hover:border-rose-500 rounded-2xl p-3 text-center bg-slate-950 transition">
                <div className="flex items-center justify-center gap-2 text-xs font-bold text-white py-2">
                  {uploadingImage ? (
                    <Loader2 className="w-4 h-4 animate-spin text-rose-500" />
                  ) : (
                    <Upload className="w-4 h-4 text-rose-500" />
                  )}
                  <span>
                    {tplImageUrl
                      ? 'Replace Calendar Template Graphic (PNG/SVG)'
                      : `Upload ${tplSize} Calendar Template Graphic`}
                  </span>
                </div>
              </div>
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) handleFileUpload(file, setTplImageUrl);
                }}
              />
            </label>

            {/* Live Stage Coordinate Mapper */}
            <div className="space-y-2">
              <span className="text-[11px] font-bold text-slate-300 flex items-center gap-1.5">
                <Sliders className="w-3.5 h-3.5 text-amber-400" />
                Live {tplSize} Photo Slot & Text Slot Preview
              </span>
              <div
                className="relative w-full rounded-xl overflow-hidden border border-slate-700 bg-slate-800"
                style={{ aspectRatio: CALENDAR_SIZE_SPECS[tplSize].aspectRatio }}
              >
                {/* Sample neutral backdrop */}
                <div className="absolute inset-0 bg-gradient-to-br from-slate-700 via-slate-800 to-slate-900" />
                {/* Calendar Overlay */}
                {tplImageUrl && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={tplImageUrl}
                    alt="Template overlay"
                    className="absolute inset-0 w-full h-full object-fill pointer-events-none"
                  />
                )}
                {/* Photo Slot Indicator */}
                <div
                  className="absolute border-2 border-dashed border-rose-400 bg-rose-500/20 flex items-center justify-center text-[10px] font-black text-rose-200"
                  style={{
                    left: `${photoX}%`,
                    top: `${photoY}%`,
                    width: `${photoW}%`,
                    height: `${photoH}%`,
                  }}
                >
                  PHOTO SLOT
                </div>
                {/* Text Slot Indicator */}
                {textEnabled && (
                  <div
                    className="absolute -translate-x-1/2 -translate-y-1/2 px-2 py-0.5 rounded bg-black/50 border border-amber-400/60 font-bold whitespace-nowrap"
                    style={{
                      left: `${textX}%`,
                      top: `${textY}%`,
                      color: textColor,
                      fontSize: `${Math.max(10, textSize * 0.7)}px`,
                    }}
                  >
                    Sample Custom Text
                  </div>
                )}
              </div>
            </div>

            {/* Photo Slot Sliders */}
            <div className="p-3 rounded-2xl bg-slate-950 border border-slate-800 space-y-2 text-[11px]">
              <span className="font-bold text-rose-400 block">Photo Box Area (%)</span>
              <div className="grid grid-cols-2 gap-3">
                <label className="space-y-1">
                  <span className="text-slate-400 flex justify-between">
                    <span>Left (X)</span>
                    <span className="text-white font-mono">{photoX}%</span>
                  </span>
                  <input
                    type="range"
                    min={0}
                    max={80}
                    value={photoX}
                    onChange={(e) => setPhotoX(Number(e.target.value))}
                    className="w-full accent-rose-500"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-slate-400 flex justify-between">
                    <span>Top (Y)</span>
                    <span className="text-white font-mono">{photoY}%</span>
                  </span>
                  <input
                    type="range"
                    min={0}
                    max={80}
                    value={photoY}
                    onChange={(e) => setPhotoY(Number(e.target.value))}
                    className="w-full accent-rose-500"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-slate-400 flex justify-between">
                    <span>Width</span>
                    <span className="text-white font-mono">{photoW}%</span>
                  </span>
                  <input
                    type="range"
                    min={15}
                    max={95}
                    value={photoW}
                    onChange={(e) => setPhotoW(Number(e.target.value))}
                    className="w-full accent-rose-500"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-slate-400 flex justify-between">
                    <span>Height</span>
                    <span className="text-white font-mono">{photoH}%</span>
                  </span>
                  <input
                    type="range"
                    min={15}
                    max={95}
                    value={photoH}
                    onChange={(e) => setPhotoH(Number(e.target.value))}
                    className="w-full accent-rose-500"
                  />
                </label>
              </div>
            </div>

            {/* Text Slot Sliders */}
            <div className="p-3 rounded-2xl bg-slate-950 border border-slate-800 space-y-2 text-[11px]">
              <div className="flex items-center justify-between">
                <span className="font-bold text-amber-400">Custom Text Position</span>
                <label className="flex items-center gap-1.5 text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={textEnabled}
                    onChange={(e) => setTextEnabled(e.target.checked)}
                    className="accent-rose-500"
                  />
                  <span>Enable Text</span>
                </label>
              </div>
              {textEnabled && (
                <div className="grid grid-cols-3 gap-2">
                  <label className="space-y-1">
                    <span className="text-slate-400 flex justify-between">
                      <span>X</span>
                      <span>{textX}%</span>
                    </span>
                    <input
                      type="range"
                      min={5}
                      max={95}
                      value={textX}
                      onChange={(e) => setTextX(Number(e.target.value))}
                      className="w-full accent-amber-500"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="text-slate-400 flex justify-between">
                      <span>Y</span>
                      <span>{textY}%</span>
                    </span>
                    <input
                      type="range"
                      min={5}
                      max={95}
                      value={textY}
                      onChange={(e) => setTextY(Number(e.target.value))}
                      className="w-full accent-amber-500"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="text-slate-400 block">Color</span>
                    <input
                      type="color"
                      value={textColor}
                      onChange={(e) => setTextColor(e.target.value)}
                      className="w-full h-7 rounded bg-transparent cursor-pointer"
                    />
                  </label>
                </div>
              )}
            </div>

            <button
              type="submit"
              disabled={saving || uploadingImage}
              className="w-full py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 disabled:opacity-50 text-white font-bold text-xs shadow-lg shadow-rose-600/20 flex items-center justify-center gap-2 transition"
            >
              {saving ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <CheckCircle2 className="w-4 h-4" />
              )}
              <span>{editingTplId ? 'Update Calendar Template' : `Publish ${tplSize} Calendar Template`}</span>
            </button>
          </form>

          {/* Existing Calendar Templates */}
          <div className="lg:col-span-7 space-y-4">
            <div className="flex items-center gap-2 text-xs">
              {(['ALL', '8x6', '8x4'] as const).map((sz) => (
                <button
                  key={sz}
                  type="button"
                  onClick={() => setTplSizeFilter(sz)}
                  className={`px-3 py-1.5 rounded-xl font-bold transition ${
                    tplSizeFilter === sz
                      ? 'bg-rose-600 text-white'
                      : 'bg-slate-900 text-slate-400 border border-slate-800 hover:text-white'
                  }`}
                >
                  {sz === 'ALL' ? 'All Sizes' : CALENDAR_SIZE_SPECS[sz].label}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {filteredTemplates.map((tpl) => (
                <div
                  key={tpl.id}
                  className={`p-4 rounded-2xl bg-slate-900 border transition flex flex-col gap-3 ${
                    tpl.isActive !== false ? 'border-slate-800' : 'border-slate-800/50 opacity-60'
                  }`}
                >
                  <div
                    className="relative w-full rounded-xl overflow-hidden bg-slate-800 border border-slate-700"
                    style={{ aspectRatio: CALENDAR_SIZE_SPECS[tpl.size].aspectRatio }}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={tpl.overlayImageUrl}
                      alt={tpl.name}
                      className="w-full h-full object-fill"
                    />
                    <span className="absolute top-2 left-2 px-2 py-0.5 rounded-full text-[10px] font-black bg-slate-950/90 text-amber-400 border border-amber-500/40">
                      {tpl.size} in
                    </span>
                  </div>

                  <div>
                    <h4 className="font-bold text-sm text-white">{tpl.name}</h4>
                    <p className="text-[10px] text-slate-400 font-mono mt-0.5">
                      Photo Box: {tpl.photoSlot.width}% × {tpl.photoSlot.height}% @ ({tpl.photoSlot.x}%, {tpl.photoSlot.y}%)
                    </p>
                  </div>

                  <div className="flex items-center gap-2 pt-2 border-t border-slate-800 text-[11px]">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingTplId(tpl.id);
                        setTplName(tpl.name);
                        setTplSize(tpl.size);
                        setTplImageUrl(tpl.overlayImageUrl);
                        setPhotoX(tpl.photoSlot.x);
                        setPhotoY(tpl.photoSlot.y);
                        setPhotoW(tpl.photoSlot.width);
                        setPhotoH(tpl.photoSlot.height);
                        setTextEnabled(tpl.textSlot.enabled);
                        setTextX(tpl.textSlot.x);
                        setTextY(tpl.textSlot.y);
                        setTextColor(tpl.textSlot.defaultColor || '#FFFFFF');
                        setTextSize(tpl.textSlot.fontSize || 16);
                      }}
                      className="flex-1 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-white font-semibold flex items-center justify-center gap-1"
                    >
                      <Edit3 className="w-3 h-3" /> Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => handleToggleTemplateActive(tpl)}
                      className="py-1.5 px-3 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300"
                      title="Toggle visibility"
                    >
                      {tpl.isActive !== false ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteTemplate(tpl.id)}
                      className="py-1.5 px-3 rounded-lg bg-rose-950/70 hover:bg-rose-900 text-rose-300"
                      title="Delete template"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
