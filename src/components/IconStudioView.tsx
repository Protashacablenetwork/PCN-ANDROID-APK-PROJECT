import React, { useEffect, useState } from 'react';
import { Upload, Download, Trash2, Smartphone } from 'lucide-react';
import type { ApkConfig } from '../types/apk';
import { renderAllIcons, type RenderedIconAsset } from '../lib/iconRenderer';
import { triggerBlobDownload } from '../lib/packageBuilder';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface IconStudioViewProps {
  config: ApkConfig;
  onChangeIcon: (patch: Partial<ApkConfig['icon']>) => void;
  onTogglePwa: (value: boolean) => void;
}

export const IconStudioView: React.FC<IconStudioViewProps> = ({
  config,
  onChangeIcon,
  onTogglePwa,
}) => {
  const [rendered, setRendered] = useState<RenderedIconAsset[]>([]);
  const [showSafeZone, setShowSafeZone] = useState(true);
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  useEffect(() => {
    let active = true;
    renderAllIcons(config.icon, config.includePwaAssets).then((list) => {
      if (active) setRendered(list);
    });
    return () => {
      active = false;
    };
  }, [config.icon, config.includePwaAssets]);

  const handleUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      onChangeIcon({
        mode: 'upload',
        uploadedDataUrl: reader.result as string,
        uploadedFileName: file.name,
      });
    };
    reader.readAsDataURL(file);
  };

  const downloadAsset = (asset: RenderedIconAsset) => {
    const copy = new Uint8Array(asset.bytes.byteLength);
    copy.set(asset.bytes);
    triggerBlobDownload(
      new Blob([copy.buffer], { type: 'image/png' }),
      asset.path.split('/').pop() || 'icon.png'
    );
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            আইকন ও PWA স্টুডিও
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            একটি ছবি আপলোড করুন বা মনোগ্রাম তৈরি করুন — Android-এর সব ডেনসিটি (mdpi থেকে xxxhdpi), Adaptive Icon এবং PWA PNG স্বয়ংক্রিয়ভাবে তৈরি হবে।
          </p>
        </div>

        {/* In-App PWA Install Prompt (per pwa-integration skill) */}
        {!isInstalled && isInstallable && (
          <button
            type="button"
            onClick={install}
            className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 cursor-pointer whitespace-nowrap shrink-0"
          >
            <Smartphone className="w-4 h-4" />
            <span>APKForge অ্যাপ ইনস্টল করুন</span>
          </button>
        )}
        {!isInstalled && !isInstallable && isIOS && (
          <button
            type="button"
            onClick={() => setShowIOSGuide(true)}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-800 hover:bg-slate-50 cursor-pointer whitespace-nowrap shrink-0"
          >
            <Smartphone className="w-4 h-4" />
            <span>iOS-এ ইনস্টল নির্দেশিকা</span>
          </button>
        )}
      </div>

      {/* Editor Controls */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 rounded-2xl border border-slate-200 bg-white p-6 space-y-5">
          <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-100">
            <button
              type="button"
              onClick={() => onChangeIcon({ mode: 'monogram' })}
              className={`flex-1 py-2 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                config.icon.mode === 'monogram'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              মনোগ্রাম আইকন
            </button>
            <button
              type="button"
              onClick={() => onChangeIcon({ mode: 'upload' })}
              className={`flex-1 py-2 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                config.icon.mode === 'upload'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              নিজের ছবি আপলোড
            </button>
          </div>

          {config.icon.mode === 'upload' ? (
            <div className="space-y-3">
              <label className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-slate-50 px-4 py-8 text-center cursor-pointer hover:border-emerald-600 hover:bg-emerald-50/40 transition-colors">
                <Upload className="w-6 h-6 text-slate-400 mb-2" />
                <span className="text-sm font-medium text-slate-800">
                  {config.icon.uploadedFileName || 'PNG, JPG, WebP বা SVG নির্বাচন করুন'}
                </span>
                <span className="mt-1 text-xs text-slate-500">
                  সর্বোত্তম রেজোলিউশন: 512×512 বা 1024×1024 বর্গাকার ছবি
                </span>
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/svg+xml"
                  onChange={handleUpload}
                  className="hidden"
                />
              </label>
              {config.icon.uploadedDataUrl && (
                <button
                  type="button"
                  onClick={() =>
                    onChangeIcon({ mode: 'monogram', uploadedDataUrl: null, uploadedFileName: null })
                  }
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-red-700 hover:text-red-800 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>আপলোড করা ছবি সরান</span>
                </button>
              )}
            </div>
          ) : (
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  আইকনের অক্ষর (সর্বোচ্চ ২টি)
                </label>
                <input
                  type="text"
                  maxLength={2}
                  value={config.icon.text}
                  onChange={(e) => onChangeIcon({ text: e.target.value })}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-semibold uppercase tracking-wider text-slate-900 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/15"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">
                    ব্যাকগ্রাউন্ড রঙ
                  </label>
                  <div className="flex items-center gap-2 rounded-lg border border-slate-200 px-2.5 py-1.5">
                    <input
                      type="color"
                      value={config.icon.bgColorStart}
                      onChange={(e) => onChangeIcon({ bgColorStart: e.target.value })}
                      className="w-6 h-6 rounded cursor-pointer border-0 bg-transparent"
                    />
                    <span className="font-mono text-xs text-slate-700">{config.icon.bgColorStart}</span>
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">
                    লেখার রঙ
                  </label>
                  <div className="flex items-center gap-2 rounded-lg border border-slate-200 px-2.5 py-1.5">
                    <input
                      type="color"
                      value={config.icon.fgColor}
                      onChange={(e) => onChangeIcon({ fgColor: e.target.value })}
                      className="w-6 h-6 rounded cursor-pointer border-0 bg-transparent"
                    />
                    <span className="font-mono text-xs text-slate-700">{config.icon.fgColor}</span>
                  </div>
                </div>
              </div>

              <label className="flex items-center justify-between text-xs font-medium text-slate-700 cursor-pointer pt-1">
                <span>গ্রেডিয়েন্ট ব্যাকগ্রাউন্ড ব্যবহার করুন</span>
                <input
                  type="checkbox"
                  checked={config.icon.useGradient}
                  onChange={(e) => onChangeIcon({ useGradient: e.target.checked })}
                  className="h-4 w-4 rounded accent-emerald-700"
                />
              </label>

              {config.icon.useGradient && (
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">
                    দ্বিতীয় গ্রেডিয়েন্ট রঙ
                  </label>
                  <div className="flex items-center gap-2 rounded-lg border border-slate-200 px-2.5 py-1.5">
                    <input
                      type="color"
                      value={config.icon.bgColorEnd}
                      onChange={(e) => onChangeIcon({ bgColorEnd: e.target.value })}
                      className="w-6 h-6 rounded cursor-pointer border-0 bg-transparent"
                    />
                    <span className="font-mono text-xs text-slate-700">{config.icon.bgColorEnd}</span>
                  </div>
                </div>
              )}
            </div>
          )}

          <div className="pt-4 border-t border-slate-100 space-y-3">
            <label className="flex items-center justify-between text-xs font-medium text-slate-700 cursor-pointer">
              <span>PWA আইকন, Manifest ও Service Worker যুক্ত করুন</span>
              <input
                type="checkbox"
                checked={config.includePwaAssets}
                onChange={(e) => onTogglePwa(e.target.checked)}
                className="h-4 w-4 rounded accent-emerald-700"
              />
            </label>
            <label className="flex items-center justify-between text-xs font-medium text-slate-700 cursor-pointer">
              <span>Maskable সেফ-জোন বৃত্ত দেখান</span>
              <input
                type="checkbox"
                checked={showSafeZone}
                onChange={(e) => setShowSafeZone(e.target.checked)}
                className="h-4 w-4 rounded accent-emerald-700"
              />
            </label>
          </div>
        </div>

        {/* All Generated Icon Densities Grid */}
        <div className="lg:col-span-7 rounded-2xl border border-slate-200 bg-white p-6">
          <div className="flex items-center justify-between pb-4 border-b border-slate-100">
            <h2 className="text-sm font-semibold text-slate-900">
              স্বয়ংক্রিয়ভাবে তৈরি PNG আইকনসমূহ
            </h2>
            <span className="font-mono text-xs text-slate-500 tabular-nums">
              {rendered.length} টি ফাইল
            </span>
          </div>

          <div className="mt-5 grid grid-cols-2 sm:grid-cols-3 gap-4">
            {rendered
              .filter((item) => item.size >= 96)
              .map((asset) => (
                <div
                  key={asset.path}
                  className="rounded-xl border border-slate-200 p-3 flex flex-col items-center text-center"
                >
                  <div className="relative w-20 h-20 flex items-center justify-center rounded-xl bg-slate-50">
                    <img
                      src={asset.dataUrl}
                      alt={asset.label}
                      className="w-16 h-16 object-contain"
                    />
                    {showSafeZone && (asset.isMaskable || asset.isForeground) && (
                      <div
                        className="absolute inset-0 m-auto w-12 h-12 rounded-full border border-dashed border-amber-500 pointer-events-none"
                        title="Android safe zone"
                      />
                    )}
                  </div>
                  <p className="mt-2.5 text-[11px] font-medium text-slate-800 leading-tight">
                    {asset.label}
                  </p>
                  <button
                    type="button"
                    onClick={() => downloadAsset(asset)}
                    className="mt-2 inline-flex items-center gap-1 text-[11px] font-medium text-emerald-700 hover:text-emerald-800 cursor-pointer"
                  >
                    <Download className="w-3 h-3" />
                    <span>PNG</span>
                  </button>
                </div>
              ))}
          </div>
        </div>
      </div>

      {showIOSGuide && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-xl">
            <h3 className="text-base font-semibold text-slate-900">
              iPhone / iPad-এ ইনস্টল করুন
            </h3>
            <p className="mt-2 text-sm text-slate-600 leading-relaxed">
              ১. Safari ব্রাউজারের <strong>Share</strong> বাটনে ট্যাপ করুন।
              <br />
              ২. নিচে স্ক্রল করে <strong>Add to Home Screen</strong> নির্বাচন করুন।
            </p>
            <button
              type="button"
              onClick={() => setShowIOSGuide(false)}
              className="mt-4 w-full rounded-lg bg-slate-900 py-2 text-sm font-medium text-white hover:bg-slate-800 cursor-pointer"
            >
              বন্ধ করুন
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
