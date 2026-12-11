"use client";

import React, { useState } from "react";
import { Download, ShieldCheck, Upload } from "lucide-react";
import {
  resizeImageClientSide,
  SSC_PHOTO_PRESETS,
  type PhotoPreset,
  type ResizedImageResult,
} from "@/lib/tools/ssc-photo";

export default function SscPhotoResizerPage() {
  const [presetId, setPresetId] = useState<PhotoPreset["id"]>("ssc_photo");
  const activePreset =
    SSC_PHOTO_PRESETS.find((p) => p.id === presetId) ?? SSC_PHOTO_PRESETS[0];

  const [widthPx, setWidthPx] = useState(activePreset.widthPx);
  const [heightPx, setHeightPx] = useState(activePreset.heightPx);
  const [maxKb, setMaxKb] = useState(activePreset.maxKb);
  const [file, setFile] = useState<File | null>(null);
  const [result, setResult] = useState<ResizedImageResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [processing, setProcessing] = useState(false);

  const handlePresetChange = (id: PhotoPreset["id"]) => {
    setPresetId(id);
    const next = SSC_PHOTO_PRESETS.find((p) => p.id === id) ?? SSC_PHOTO_PRESETS[0];
    setWidthPx(next.widthPx);
    setHeightPx(next.heightPx);
    setMaxKb(next.maxKb);
    setResult(null);
  };

  const handleResize = async () => {
    if (!file) return;
    setProcessing(true);
    setError(null);
    try {
      const output = await resizeImageClientSide({
        file,
        widthPx: Math.max(40, Math.min(2000, widthPx)),
        heightPx: Math.max(40, Math.min(2000, heightPx)),
        maxKb: Math.max(5, Math.min(1000, maxKb)),
      });
      setResult(output);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed resizing image.");
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight">
          SSC Photo &amp; Signature Resizer
        </h1>
        <p className="mt-1 flex items-center gap-1.5 text-xs text-emerald-700 dark:text-emerald-400">
          <ShieldCheck className="h-4 w-4" />
          <span>100% browser-based (HTML5 Canvas) — your photo never leaves your device.</span>
        </p>
      </div>

      <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
        <div>
          <label className="block text-xs font-bold uppercase tracking-wide text-slate-500">
            Select Preset
          </label>
          <div className="mt-2 grid gap-2 sm:grid-cols-3">
            {SSC_PHOTO_PRESETS.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => handlePresetChange(p.id)}
                className={`rounded-xl border px-3 py-2 text-left text-xs font-semibold ${
                  presetId === p.id
                    ? "border-amber-500 bg-amber-50 text-amber-900 dark:bg-amber-500/15 dark:text-amber-300"
                    : "border-slate-200 dark:border-slate-700"
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>
          <p className="mt-1.5 text-[11px] text-slate-500 dark:text-slate-400">
            {activePreset.note} Always verify dimensions against your active SSC notification.
          </p>
        </div>

        <div className="grid grid-cols-3 gap-3">
          <div>
            <label className="block text-xs font-semibold">Width (px)</label>
            <input
              type="number"
              value={widthPx}
              onChange={(e) => setWidthPx(Number(e.target.value))}
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold">Height (px)</label>
            <input
              type="number"
              value={heightPx}
              onChange={(e) => setHeightPx(Number(e.target.value))}
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold">Max Size (KB)</label>
            <input
              type="number"
              value={maxKb}
              onChange={(e) => setMaxKb(Number(e.target.value))}
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
            />
          </div>
        </div>

        <div>
          <label className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-slate-300 p-6 text-center hover:border-amber-500 dark:border-slate-700">
            <Upload className="mb-2 h-6 w-6 text-amber-500" />
            <span className="text-sm font-semibold">
              {file ? file.name : "Tap to select Photo or Signature (JPG/PNG)"}
            </span>
            <input
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => {
                setFile(e.target.files?.[0] ?? null);
                setResult(null);
              }}
            />
          </label>
        </div>

        <button
          type="button"
          disabled={!file || processing}
          onClick={handleResize}
          className="w-full rounded-xl bg-amber-500 py-2.5 text-sm font-bold text-slate-950 hover:bg-amber-400 disabled:opacity-50"
        >
          {processing ? "Processing in Browser..." : "Resize & Compress to JPEG"}
        </button>

        {error && <p className="text-xs text-red-600">{error}</p>}

        {result && (
          <div className="space-y-3 rounded-xl border border-emerald-300 bg-emerald-50 p-4 dark:border-emerald-800 dark:bg-emerald-950/30">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-semibold text-emerald-900 dark:text-emerald-200">
              <span>
                Output: {result.widthPx} × {result.heightPx} px &bull; {result.sizeKb} KB (JPEG)
              </span>
              <a
                href={result.dataUrl}
                download={`ssc-${presetId}-${result.widthPx}x${result.heightPx}.jpg`}
                className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-white hover:bg-emerald-500"
              >
                <Download className="h-3.5 w-3.5" /> Download JPEG
              </a>
            </div>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={result.dataUrl}
              alt="Resized SSC preview"
              className="mx-auto max-h-48 rounded border border-slate-300 bg-white"
            />
          </div>
        )}
      </div>
    </div>
  );
}
