import React from 'react';
import { Download, CheckCircle2, ShieldCheck, Globe, FolderArchive, Code2, AlertCircle } from 'lucide-react';
import type { ApkConfig, PackageSummary, ValidationIssue } from '../types/apk';
import { formatBytes } from '../lib/packageBuilder';

interface PhonePreviewProps {
  config: ApkConfig;
  previewIconUrl: string;
  summary: PackageSummary | null;
  importedCount: number;
  validationIssues: ValidationIssue[];
  isBuilding: boolean;
  buildProgress: number;
  lastDownload: { fileName: string; fileCount: number; zipBytes: number; kind?: 'dist' | 'full' } | null;
  onDownloadWebDistZip: () => void;
  onDownloadZip: () => void;
  onOpenExplorer: () => void;
}

export const PhonePreview: React.FC<PhonePreviewProps> = ({
  config,
  previewIconUrl,
  summary,
  importedCount,
  validationIssues,
  isBuilding,
  buildProgress,
  lastDownload,
  onDownloadWebDistZip,
  onDownloadZip,
  onOpenExplorer,
}) => {
  const activePermissions = Object.values(config.permissions).filter(Boolean).length;
  const activeFeatures = Object.values(config.features).filter(Boolean).length;
  const sourceLabel =
    config.sourceMode === 'github'
      ? `Protasha-Portal (${config.includeOriginalSource ? 'বিল্ড + সম্পূর্ণ সোর্স' : 'ওয়েব বিল্ড'})`
      : config.sourceMode === 'url'
      ? config.targetUrl || 'URL দেওয়া হয়নি'
      : config.sourceMode === 'upload'
      ? `${importedCount} টি ওয়েব ফাইল সংযুক্ত`
      : 'কাস্টম HTML অফলাইন বান্ডেল';

  const isDarkBg = (() => {
    const hex = config.backgroundColor.replace('#', '');
    if (hex.length !== 6) return false;
    const r = parseInt(hex.slice(0, 2), 16);
    const g = parseInt(hex.slice(2, 4), 16);
    const b = parseInt(hex.slice(4, 6), 16);
    return (0.299 * r + 0.587 * g + 0.114 * b) < 128;
  })();

  return (
    <div className="space-y-6 lg:sticky lg:top-6">
      {/* Live Device Preview Frame */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6">
        <div className="flex items-center justify-between gap-2 pb-4 border-b border-slate-100">
          <h2 className="text-sm font-semibold text-slate-900">লাইভ Android প্রিভিউ</h2>
          <span className="text-xs text-slate-500 font-mono tabular-nums">
            API {config.minSdk}–{config.targetSdk}
          </span>
        </div>

        <div className="mt-5 flex justify-center">
          <div className="w-[248px] rounded-[2rem] border-[6px] border-slate-900 bg-slate-950 p-1.5 shadow-sm">
            <div
              className="overflow-hidden rounded-[1.55rem] flex flex-col"
              style={{ backgroundColor: config.backgroundColor }}
            >
              {/* Status Bar */}
              <div
                className="flex items-center justify-between px-4 py-2 text-[10px] font-medium font-mono tabular-nums"
                style={{
                  backgroundColor: config.themeColor,
                  color: config.statusBarDarkIcons ? '#0F172A' : '#FFFFFF',
                }}
              >
                <span>09:41</span>
                <span className="w-10 h-2.5 rounded-full bg-black/25" aria-hidden="true" />
                <span>5G</span>
              </div>

              {/* Simulated App Screen */}
              <div className="flex flex-col items-center justify-center px-5 py-10 text-center min-h-[296px]">
                {previewIconUrl ? (
                  <img
                    src={previewIconUrl}
                    alt={config.appName || 'App icon'}
                    className="w-16 h-16 rounded-2xl shadow-sm object-cover"
                  />
                ) : (
                  <div
                    className="w-16 h-16 rounded-2xl flex items-center justify-center text-white text-xl font-bold"
                    style={{ backgroundColor: config.icon.bgColorStart }}
                  >
                    {(config.icon.text || config.appName || 'A').slice(0, 2).toUpperCase()}
                  </div>
                )}

                <p className={`mt-4 text-sm font-semibold truncate max-w-full ${isDarkBg ? 'text-white' : 'text-slate-900'}`}>
                  {config.appName || 'My Android App'}
                </p>
                <p className={`mt-1 text-[11px] font-mono truncate max-w-full ${isDarkBg ? 'text-emerald-200/80' : 'text-slate-500'}`}>
                  {config.packageName || 'com.example.myapp'}
                </p>

                <div className={`mt-5 w-full rounded-xl border px-3 py-2.5 text-left ${isDarkBg ? 'border-white/15 bg-white/10' : 'border-slate-200 bg-white/90'}`}>
                  <div className={`flex items-center gap-2 text-[11px] font-medium ${isDarkBg ? 'text-white' : 'text-slate-700'}`}>
                    {config.sourceMode === 'url' ? (
                      <Globe className={`w-3.5 h-3.5 shrink-0 ${isDarkBg ? 'text-emerald-300' : 'text-emerald-700'}`} />
                    ) : config.sourceMode === 'github' || config.sourceMode === 'upload' ? (
                      <FolderArchive className={`w-3.5 h-3.5 shrink-0 ${isDarkBg ? 'text-emerald-300' : 'text-emerald-700'}`} />
                    ) : (
                      <Code2 className={`w-3.5 h-3.5 shrink-0 ${isDarkBg ? 'text-emerald-300' : 'text-emerald-700'}`} />
                    )}
                    <span className="truncate">{sourceLabel}</span>
                  </div>
                </div>

                <p className={`mt-4 text-[11px] tabular-nums ${isDarkBg ? 'text-emerald-100/75' : 'text-slate-500'}`}>
                  v{config.versionName || '1.0.0'} · Build {config.versionCode}
                </p>
              </div>

              {/* Gesture Home Indicator */}
              <div className="pb-2.5 pt-1 flex justify-center">
                <div className={`w-20 h-1 rounded-full ${isDarkBg ? 'bg-white/30' : 'bg-slate-900/25'}`} aria-hidden="true" />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Package Integrity Summary & Primary Export */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6">
        <div className="flex items-center justify-between gap-2 pb-4 border-b border-slate-100">
          <h2 className="text-sm font-semibold text-slate-900">প্যাকেজ সারাংশ</h2>
          <button
            type="button"
            onClick={onOpenExplorer}
            className="text-xs font-medium text-emerald-700 hover:text-emerald-800 hover:underline whitespace-nowrap shrink-0 cursor-pointer"
          >
            সব ফাইল দেখুন
          </button>
        </div>

        <dl className="mt-4 space-y-3 text-sm">
          <div className="flex items-center justify-between">
            <dt className="text-slate-600">মোট ফাইল (কোনো বাদ নেই)</dt>
            <dd className="font-mono font-semibold text-slate-900 tabular-nums">
              {summary ? `${summary.totalFiles} টি` : 'হিসাব হচ্ছে...'}
            </dd>
          </div>
          <div className="flex items-center justify-between">
            <dt className="text-slate-600">মোট আনকমপ্রেসড সাইজ</dt>
            <dd className="font-mono font-medium text-slate-900 tabular-nums">
              {summary ? formatBytes(summary.totalBytes) : '—'}
            </dd>
          </div>
          <div className="flex items-center justify-between">
            <dt className="text-slate-600">Android আইকন ও PWA PNG</dt>
            <dd className="font-mono font-medium text-slate-900 tabular-nums">
              {config.includePwaAssets ? '20 টি' : '16 টি'}
            </dd>
          </div>
          <div className="flex items-center justify-between">
            <dt className="text-slate-600">পারমিশন · WebView ফিচার</dt>
            <dd className="font-mono font-medium text-slate-900 tabular-nums">
              {activePermissions} · {activeFeatures}
            </dd>
          </div>
          <div className="flex items-center justify-between">
            <dt className="text-slate-600">অখণ্ডতা যাচাই</dt>
            <dd className="flex items-center gap-1.5 text-emerald-700 font-medium text-xs">
              <ShieldCheck className="w-3.5 h-3.5" />
              SHA-256 ম্যানিফেস্ট
            </dd>
          </div>
        </dl>

        {validationIssues.length > 0 && (
          <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900 space-y-1">
            {validationIssues.map((issue) => (
              <p key={issue.field} className="flex items-start gap-2">
                <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5 text-amber-700" />
                <span>{issue.message}</span>
              </p>
            ))}
          </div>
        )}

        {/* Primary for FreeWebToApk & online APK converters */}
        <button
          type="button"
          onClick={onDownloadWebDistZip}
          disabled={
            isBuilding ||
            !summary ||
            validationIssues.length > 0 ||
            (config.sourceMode === 'upload' && importedCount === 0)
          }
          className="mt-5 w-full flex items-center justify-center gap-2 rounded-xl bg-emerald-700 px-5 py-3 text-sm font-semibold text-white hover:bg-emerald-800 disabled:bg-slate-300 disabled:text-slate-600 disabled:cursor-not-allowed transition-colors cursor-pointer whitespace-nowrap"
        >
          <Download className="w-4 h-4 shrink-0" />
          <span>
            {isBuilding
              ? `ZIP তৈরি হচ্ছে... ${buildProgress}%`
              : 'FreeWebToApk রেডি ZIP (dist/)'}
          </span>
        </button>
        <p className="mt-1.5 text-[11px] text-slate-500 leading-snug">
          <strong>freewebtoapk.com</strong> বা যেকোনো অনলাইন APK কনভার্টারে আপলোড করার জন্য — কোনো{' '}
          <code className="font-mono">package.json</code> ছাড়াই শুধু বিল্ট ফাইলসমূহ।
        </p>

        {/* Secondary for Android Studio / GitHub Actions */}
        <button
          type="button"
          onClick={onDownloadZip}
          disabled={
            isBuilding ||
            !summary ||
            validationIssues.length > 0 ||
            (config.sourceMode === 'upload' && importedCount === 0)
          }
          className="mt-3 w-full flex items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-5 py-2.5 text-xs font-semibold text-slate-800 hover:bg-slate-50 disabled:bg-slate-100 disabled:text-slate-400 disabled:cursor-not-allowed transition-colors cursor-pointer whitespace-nowrap"
        >
          <Download className="w-3.5 h-3.5 shrink-0" />
          <span>সম্পূর্ণ Android Studio প্রজেক্ট (.zip)</span>
        </button>

        {isBuilding && (
          <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
            <div
              className="h-full bg-emerald-700 transition-transform duration-150 origin-left"
              style={{ transform: `scaleX(${Math.max(0.05, buildProgress / 100)})` }}
            />
          </div>
        )}

        {lastDownload && !isBuilding && (
          <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-xs text-emerald-950">
            <div className="flex items-center gap-1.5 font-semibold text-emerald-800">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>
                {lastDownload.kind === 'dist'
                  ? 'FreeWebToApk রেডি ZIP ডাউনলোড হয়েছে'
                  : 'সম্পূর্ণ Android প্রজেক্ট ZIP ডাউনলোড হয়েছে'}
              </span>
            </div>
            <p className="mt-1 font-mono text-[11px] text-emerald-900 break-all">
              {lastDownload.fileName}
            </p>
            <p className="mt-1 text-emerald-800 tabular-nums">
              {lastDownload.fileCount} টি ফাইল · {formatBytes(lastDownload.zipBytes)} (DEFLATE ZIP)
            </p>
          </div>
        )}

        <p className="mt-4 text-xs leading-relaxed text-slate-500">
          ব্রাউজারের ভেতরে Java/Android SDK না থাকায় সরাসরি বাইনারি <code>.apk</code> কম্পাইল করা যায় না।
          অনলাইন কনভার্টারে (<strong>freewebtoapk.com</strong>) আপলোড করতে উপরের সবুজ{' '}
          <strong>FreeWebToApk রেডি ZIP</strong> ব্যবহার করুন; আর Android Studio বা GitHub Actions-এ বিল্ড করতে নিচের সম্পূর্ণ প্রজেক্ট জিপটি ব্যবহার করুন।
        </p>
      </div>
    </div>
  );
};
