import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Download, Upload, Trash2, CheckCircle2, AlertCircle, ExternalLink, Copy, Check } from 'lucide-react';
import type { ApkConfig, ImportedFile, PackageSummary, SourceMode } from './types/apk';
import { validateApkConfig } from './lib/androidTemplates';
import { renderPreviewDataUrl } from './lib/iconRenderer';
import {
  assemblePackage,
  defaultSampleHtml,
  exportWebDistZipBlob,
  exportZipBlob,
  formatBytes,
  getWebDistZipFileName,
  getZipFileName,
  importWebFilesOrZip,
  loadBundledProtashaRepo,
  triggerBlobDownload,
  type BundledRepoData,
} from './lib/packageBuilder';
import { PhonePreview } from './components/PhonePreview';
import { FileExplorerView } from './components/FileExplorerView';
import { IconStudioView } from './components/IconStudioView';
import { BuildGuideView } from './components/BuildGuideView';

type TabId = 'configure' | 'explorer' | 'icons' | 'guide';

const INITIAL_CONFIG: ApkConfig = {
  appName: 'প্রত্যাশা ক্যাবল নেটওয়ার্ক',
  shortName: 'প্রত্যাশা',
  packageName: 'com.protasha.portal',
  versionName: '3.0.0',
  versionCode: 300,
  minSdk: 24,
  targetSdk: 35,
  compileSdk: 35,
  themeColor: '#E52E2E',
  backgroundColor: '#ffffff',
  statusBarDarkIcons: false,
  orientation: 'portrait',
  sourceMode: 'github',
  targetUrl: 'https://protashaprotal.page.gd/',
  customHtml: defaultSampleHtml('প্রত্যাশা ক্যাবল নেটওয়ার্ক', '#E52E2E'),
  userAgent: '',
  deepLinkHost: 'protashaprotal.page.gd',
  apiBaseUrl: 'https://protashaprotal.page.gd',
  permissions: {
    internet: true,
    networkState: true,
    camera: true,
    microphone: false,
    location: true,
    notifications: true,
    storage: true,
    vibrate: true,
    wakeLock: false,
  },
  features: {
    javascript: true,
    domStorage: true,
    pullToRefresh: true,
    fileUpload: true,
    downloadManager: true,
    zoomControls: false,
    externalLinksInBrowser: true,
    cleartextTraffic: false,
    fullscreenImmersive: false,
    hardwareBackNav: true,
    jsBridge: true,
    keepScreenOn: false,
    deepLinks: true,
  },
  icon: {
    mode: 'upload',
    text: 'PC',
    bgColorStart: '#E52E2E',
    bgColorEnd: '#B91C1C',
    fgColor: '#FFFFFF',
    useGradient: true,
    uploadedDataUrl: '/protasha-repo/protasha-logo.png',
    uploadedFileName: 'icon-512.png',
  },
  includeGitHubActions: true,
  includeScripts: true,
  includePwaAssets: true,
  includeOfflineFallback: true,
  includeOriginalSource: true,
  signingKeyAlias: 'protasha',
};

const PERMISSION_OPTIONS: { key: keyof ApkConfig['permissions']; label: string; desc: string }[] = [
  { key: 'internet', label: 'Internet (ইন্টারনেট)', desc: 'Firebase, API ও ওয়েব লোড করতে' },
  { key: 'networkState', label: 'Network State', desc: 'অনলাইন/অফলাইন অবস্থা যাচাই করতে' },
  { key: 'location', label: 'Location (লোকেশন)', desc: 'আবহাওয়া ও নামাজের সময়ের জন্য' },
  { key: 'notifications', label: 'Notifications (নোটিফিকেশন)', desc: 'গ্রাহক ও সিস্টেম অ্যালার্ট দেখাতে' },
  { key: 'camera', label: 'Camera (ক্যামেরা)', desc: 'ভাউচার বা প্রোফাইল ছবি তোলার জন্য' },
  { key: 'storage', label: 'Storage / Media', desc: 'গ্যালারি থেকে ছবি আপলোড ও ডাউনলোড' },
  { key: 'vibrate', label: 'Vibration (ভাইব্রেশন)', desc: 'বাটন বা অ্যালার্ট ফিডব্যাক' },
  { key: 'microphone', label: 'Microphone (মাইক্রোফোন)', desc: 'অডিও রেকর্ডিং বা কল ফিচার' },
  { key: 'wakeLock', label: 'Wake Lock', desc: 'ব্যাকগ্রাউন্ড কাজ চলাকালে সচল রাখতে' },
];

const FEATURE_OPTIONS: { key: keyof ApkConfig['features']; label: string; desc: string }[] = [
  { key: 'javascript', label: 'JavaScript চালু', desc: 'React ও Firebase অ্যাপের জন্য আবশ্যক' },
  { key: 'domStorage', label: 'DOM / LocalStorage', desc: 'লগইন সেশন ও অফলাইন ক্যাশ সংরক্ষণ' },
  { key: 'pullToRefresh', label: 'Pull-to-Refresh', desc: 'নিচে টেনে পেজ রিফ্রেশ করার সুবিধা' },
  { key: 'fileUpload', label: 'File / Image Upload', desc: '<input type="file"> সাপোর্ট' },
  { key: 'downloadManager', label: 'Download Manager', desc: 'রিসিট, রিপোর্ট ও PDF ডাউনলোড' },
  { key: 'hardwareBackNav', label: 'Back Button হিস্ট্রি', desc: 'Back চাপলে আগের পেজে ফেরত যাবে' },
  { key: 'jsBridge', label: 'Android JS Bridge', desc: 'window.AndroidBridge (Toast/Share/Copy)' },
  { key: 'externalLinksInBrowser', label: 'বাইরের লিংক ব্রাউজারে', desc: 'অন্য ডোমেইনের লিংক বাইরে খুলবে' },
  { key: 'deepLinks', label: 'Deep Links / App Links', desc: 'ওয়েব লিংক সরাসরি অ্যাপে খুলতে' },
  { key: 'cleartextTraffic', label: 'HTTP (Cleartext) অনুমতি', desc: 'শুধু নন-HTTPS API হলে চালু করুন' },
  { key: 'fullscreenImmersive', label: 'Fullscreen Immersive', desc: 'স্ট্যাটাস ও নেভিগেশন বার লুকাবে' },
  { key: 'keepScreenOn', label: 'স্ক্রিন চালু রাখুন', desc: 'অ্যাপ খোলা থাকলে স্ক্রিন বন্ধ হবে না' },
];

const SOURCE_TABS: { id: SourceMode; label: string }[] = [
  { id: 'github', label: 'Protasha GitHub' },
  { id: 'upload', label: 'ZIP / ফাইল আপলোড' },
  { id: 'url', label: 'লাইভ URL' },
  { id: 'html', label: 'কাস্টম HTML' },
];

export default function App() {
  const [activeTab, setActiveTab] = useState<TabId>('configure');
  const [config, setConfig] = useState<ApkConfig>(INITIAL_CONFIG);
  const [importedFiles, setImportedFiles] = useState<ImportedFile[]>([]);
  const [bundledRepo, setBundledRepo] = useState<BundledRepoData | null>(null);
  const [repoLoading, setRepoLoading] = useState(true);
  const [repoError, setRepoError] = useState<string | null>(null);
  const [summary, setSummary] = useState<PackageSummary | null>(null);
  const [previewIconUrl, setPreviewIconUrl] = useState('');
  const [isBuilding, setIsBuilding] = useState(false);
  const [buildProgress, setBuildProgress] = useState(0);
  const [lastDownload, setLastDownload] = useState<{
    fileName: string;
    fileCount: number;
    zipBytes: number;
    kind?: 'dist' | 'full';
  } | null>(null);
  const [uploadNotice, setUploadNotice] = useState<string | null>(null);
  const [copiedCors, setCopiedCors] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Load real Protasha-Portal repository archive bundled in /public/protasha-repo/
  useEffect(() => {
    let active = true;
    setRepoLoading(true);
    setRepoError(null);
    loadBundledProtashaRepo()
      .then((data) => {
        if (!active) return;
        setBundledRepo(data);
        setRepoLoading(false);
      })
      .catch((err) => {
        if (!active) return;
        setRepoError(err instanceof Error ? err.message : 'রিপোজিটরি ডেটা লোড করা যায়নি।');
        setRepoLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  // Re-render live icon preview whenever icon config changes
  useEffect(() => {
    let active = true;
    renderPreviewDataUrl(config.icon, 192).then((url) => {
      if (active) setPreviewIconUrl(url);
    });
    return () => {
      active = false;
    };
  }, [config.icon]);

  // Re-assemble full file inventory + SHA-256 digests whenever config or inputs change
  useEffect(() => {
    if (config.sourceMode === 'github' && repoLoading && !bundledRepo) return;
    let active = true;
    const timer = setTimeout(() => {
      assemblePackage(config, importedFiles, bundledRepo)
        .then((pkg) => {
          if (active) setSummary(pkg);
        })
        .catch(() => {
          if (active) setSummary(null);
        });
    }, 180);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [config, importedFiles, bundledRepo, repoLoading]);

  const validationIssues = useMemo(() => validateApkConfig(config), [config]);

  const updateConfig = <K extends keyof ApkConfig>(key: K, value: ApkConfig[K]) => {
    setConfig((prev) => ({ ...prev, [key]: value }));
  };

  const togglePermission = (key: keyof ApkConfig['permissions']) => {
    setConfig((prev) => ({
      ...prev,
      permissions: { ...prev.permissions, [key]: !prev.permissions[key] },
    }));
  };

  const toggleFeature = (key: keyof ApkConfig['features']) => {
    setConfig((prev) => ({
      ...prev,
      features: { ...prev.features, [key]: !prev.features[key] },
    }));
  };

  const handleImportFiles = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    try {
      const parsed = await importWebFilesOrZip(fileList);
      setImportedFiles(parsed);
      setUploadNotice(`${parsed.length} টি ফাইল সফলভাবে যুক্ত হয়েছে (কোনো ফাইল বাদ পড়েনি)।`);
    } catch {
      setUploadNotice('ফাইল পড়া যায়নি — দয়া করে সঠিক .zip বা HTML/CSS/JS ফাইল দিন।');
    }
  };

  const handleDownloadWebDistZip = async () => {
    if (validationIssues.length > 0) return;
    if (config.sourceMode === 'upload' && importedFiles.length === 0) return;

    setIsBuilding(true);
    setBuildProgress(5);
    try {
      const pkg = summary || (await assemblePackage(config, importedFiles, bundledRepo));
      const { blob, fileCount } = await exportWebDistZipBlob(pkg, (pct) => setBuildProgress(pct));
      const fileName = getWebDistZipFileName(config);
      triggerBlobDownload(blob, fileName);
      setLastDownload({
        fileName,
        fileCount,
        zipBytes: blob.size,
        kind: 'dist',
      });
    } finally {
      setIsBuilding(false);
      setBuildProgress(0);
    }
  };

  const handleDownloadZip = async () => {
    if (validationIssues.length > 0) return;
    if (config.sourceMode === 'upload' && importedFiles.length === 0) return;

    setIsBuilding(true);
    setBuildProgress(5);
    try {
      const pkg = summary || (await assemblePackage(config, importedFiles, bundledRepo));
      const blob = await exportZipBlob(pkg, (pct) => setBuildProgress(pct));
      const fileName = getZipFileName(config);
      triggerBlobDownload(blob, fileName);
      setLastDownload({
        fileName,
        fileCount: pkg.totalFiles,
        zipBytes: blob.size,
        kind: 'full',
      });
    } finally {
      setIsBuilding(false);
      setBuildProgress(0);
    }
  };

  const navItems: { id: TabId; label: string }[] = [
    { id: 'configure', label: 'কনফিগারেশন' },
    { id: 'explorer', label: 'ফাইল এক্সপ্লোরার' },
    { id: 'icons', label: 'আইকন ও PWA' },
    { id: 'guide', label: 'বিল্ড গাইড' },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-[#F6F7F9] text-slate-900">
      {/* Strict 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-sm">
        <div className="mx-auto max-w-[1320px] px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
          <button
            type="button"
            onClick={() => setActiveTab('configure')}
            className="text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 cursor-pointer"
          >
            APKForge
          </button>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600">
            {navItems.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`py-1 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    active
                      ? 'text-slate-900 font-semibold border-b-2 border-emerald-700'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          <button
            type="button"
            onClick={handleDownloadWebDistZip}
            disabled={isBuilding || !summary || validationIssues.length > 0}
            className="inline-flex items-center gap-2 rounded-lg bg-emerald-700 px-4 py-2 text-xs sm:text-sm font-semibold text-white hover:bg-emerald-800 disabled:bg-slate-300 disabled:text-slate-600 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="w-4 h-4 shrink-0" />
            <span>{isBuilding ? `${buildProgress}%` : 'FreeWebToApk ZIP'}</span>
          </button>
        </div>

        {/* Mobile Secondary Tab Bar */}
        <div className="md:hidden border-t border-slate-100 px-4 flex items-center gap-4 overflow-x-auto">
          {navItems.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveTab(item.id)}
              className={`py-2.5 text-xs font-medium whitespace-nowrap shrink-0 border-b-2 transition-colors ${
                activeTab === item.id
                  ? 'border-emerald-700 text-slate-900'
                  : 'border-transparent text-slate-600'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 mx-auto w-full max-w-[1320px] px-4 sm:px-6 py-8">
        {activeTab === 'configure' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Left Configuration Workspace */}
            <div className="lg:col-span-7 xl:col-span-8 space-y-6">
              <div>
                <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
                  প্রত্যাশা ক্যাবল নেটওয়ার্ক — Android APK প্যাকেজার
                </h1>
                <p className="mt-1.5 text-sm text-slate-600 max-w-2xl leading-relaxed">
                  আপডেটেড GitHub রিপোজিটরি <code className="font-mono text-xs text-slate-800">Protashacablenetwork/Protasha-Portal</code> (v{bundledRepo?.meta.versionName || config.versionName}) থেকে সম্পূর্ণ প্রোডাকশন বিল্ড ও সোর্স কোড সংযুক্ত করা হয়েছে। আগের সব পুরোনো ডেটা বাদ দিয়ে নতুন ফাইলগুলোই ব্যবহার করা হচ্ছে।
                </p>
              </div>

              {/* Section 1: Source Mode */}
              <section className="rounded-2xl border border-slate-200 bg-white p-6 space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                  <h2 className="text-base font-semibold text-slate-900">01. অ্যাপ সোর্স নির্বাচন</h2>
                  <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-100 overflow-x-auto">
                    {SOURCE_TABS.map((tab) => (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => updateConfig('sourceMode', tab.id)}
                        className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          config.sourceMode === tab.id
                            ? 'bg-white text-slate-900 shadow-sm'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        {tab.label}
                      </button>
                    ))}
                  </div>
                </div>

                {config.sourceMode === 'github' && (
                  <div className="space-y-4">
                    {repoLoading ? (
                      <div className="rounded-xl border border-slate-200 bg-slate-50 p-5 text-sm text-slate-600">
                        GitHub রিপোজিটরি ফাইলগুলো প্রস্তুত করা হচ্ছে...
                      </div>
                    ) : repoError ? (
                      <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-900 flex items-start gap-2">
                        <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-700" />
                        <span>{repoError}</span>
                      </div>
                    ) : bundledRepo ? (
                      <>
                        <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-4 space-y-3">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex items-center gap-2 text-sm font-semibold text-emerald-900">
                              <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
                              <span>
                                GitHub থেকে সর্বশেষ ডেটা লোড হয়েছে
                                {bundledRepo.meta.commitSha ? ` (${bundledRepo.meta.commitSha})` : ''}
                              </span>
                            </div>
                            <a
                              href="https://github.com/Protashacablenetwork/Protasha-Portal"
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 text-xs font-medium text-emerald-800 hover:underline whitespace-nowrap"
                            >
                              <span>রিপোজিটরি খুলুন</span>
                              <ExternalLink className="w-3 h-3" />
                            </a>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1 text-xs">
                            <div className="rounded-lg bg-white border border-emerald-100 px-3 py-2.5">
                              <p className="text-slate-500">ওয়েব প্রোডাকশন বিল্ড</p>
                              <p className="mt-0.5 font-mono font-semibold text-slate-900 tabular-nums">
                                {bundledRepo.webFiles.length} টি ফাইল
                              </p>
                            </div>
                            <div className="rounded-lg bg-white border border-emerald-100 px-3 py-2.5">
                              <p className="text-slate-500">সম্পূর্ণ সোর্স কোড ও ডেটা</p>
                              <p className="mt-0.5 font-mono font-semibold text-slate-900 tabular-nums">
                                {bundledRepo.sourceFiles.length} টি ফাইল
                              </p>
                            </div>
                            <div className="rounded-lg bg-white border border-emerald-100 px-3 py-2.5">
                              <p className="text-slate-500">মোট প্যাকেজ ফাইল</p>
                              <p className="mt-0.5 font-mono font-semibold text-slate-900 tabular-nums">
                                {summary ? `${summary.totalFiles} টি` : '—'}
                              </p>
                            </div>
                          </div>

                          <p className="text-xs text-slate-600 leading-relaxed">
                            অন্তর্ভুক্ত নতুন ফাইলসমূহ: <code className="font-mono">index.html</code>,{' '}
                            <code className="font-mono">manifest.json</code>,{' '}
                            <code className="font-mono">icon-192.png</code>,{' '}
                            <code className="font-mono">icon-512.png</code>,{' '}
                            <code className="font-mono">icon-maskable-512.png</code>,{' '}
                            <code className="font-mono">apple-touch-icon.png</code>,{' '}
                            <code className="font-mono">favicon.ico</code>,{' '}
                            <code className="font-mono">firebase-messaging-sw.js</code>,{' '}
                            <code className="font-mono">api-config.json</code>,{' '}
                            <code className="font-mono">api/otp_api.php</code>,{' '}
                            <code className="font-mono">hero-templates/*</code> (৮টি হিরো ছবি),{' '}
                            <code className="font-mono">ay-byay.html</code>,{' '}
                            <code className="font-mono">bill-manager-pro.html</code>,{' '}
                            <code className="font-mono">version.json</code>, সব JS/CSS চাঙ্ক ও থিম ছবি,{' '}
                            এবং সম্পূর্ণ <code className="font-mono">src/</code>, <code className="font-mono">server.ts</code>,{' '}
                            <code className="font-mono">firestore.rules</code> ও <code className="font-mono">data/</code>।
                            একটি ফাইলও বাদ দেওয়া হয়নি।
                          </p>
                        </div>

                        <div className="rounded-xl border border-slate-200 p-4 space-y-2">
                          <label className="block text-xs font-semibold text-slate-900">
                            API সার্ভার Base URL (SMS OTP ও অ্যাডমিন পিন — <code className="font-mono">api-config.json</code>)
                          </label>
                          <input
                            type="url"
                            value={config.apiBaseUrl}
                            onChange={(e) => updateConfig('apiBaseUrl', e.target.value)}
                            placeholder="https://protashaprotal.page.gd"
                            className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-mono text-slate-900 placeholder:text-slate-400 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/15"
                          />
                          <p className="text-[11px] text-slate-600 leading-relaxed">
                            ডিফল্ট হিসেবে <code className="font-mono">https://protashaprotal.page.gd</code> সেট করা হয়েছে।{' '}
                            <strong>FreeWebToApk ZIP</strong> থেকে OTP পাঠাতে আপনার হোস্টিংয়ের{' '}
                            <code className="font-mono">api/sms_config.php</code> ফাইলে নিচের লাইনটি যোগ করে সেভ করুন (নাহলে <code className="font-mono">403 cors_origin_denied</code> দেবে)। আর{' '}
                            <strong>Android Studio / GitHub Actions APK</strong>-তে সরাসরি same-origin OTP কাজ করবে।
                          </p>
                          <div className="flex items-center justify-between gap-2 rounded-lg bg-slate-900 px-3 py-2 text-[11px] text-slate-100">
                            <code className="font-mono overflow-x-auto whitespace-nowrap">
                              {"'cors_allowed_origins' => 'https://protashaprotal.page.gd,https://localhost,http://localhost,https://appassets.androidplatform.net',"}
                            </code>
                            <button
                              type="button"
                              onClick={() => {
                                navigator.clipboard?.writeText(
                                  "'cors_allowed_origins' => 'https://protashaprotal.page.gd,https://localhost,http://localhost,https://appassets.androidplatform.net',"
                                );
                                setCopiedCors(true);
                                setTimeout(() => setCopiedCors(false), 1600);
                              }}
                              className="text-slate-300 hover:text-white cursor-pointer shrink-0"
                              aria-label="Copy CORS config line"
                            >
                              {copiedCors ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                            </button>
                          </div>
                          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                            <span className="text-[11px] text-slate-500">
                              FreeWebToApk (<code className="font-mono">file://</code> বা <code className="font-mono">localhost:PORT</code>) থেকে OTP পাঠাতে হোস্টিংয়ের <code className="font-mono">public/api/otp_api.php</code>-এ এই আপডেটেড ফাইলটি দিন:
                            </span>
                            <button
                              type="button"
                              onClick={() => {
                                const phpFile = summary?.files.find(
                                  (f) => f.path === 'app/src/main/assets/www/api/otp_api.php'
                                );
                                if (!phpFile) return;
                                const bytes = phpFile.contentBytes || new TextEncoder().encode(phpFile.contentText || '');
                                const copy = new Uint8Array(bytes.byteLength);
                                copy.set(bytes);
                                triggerBlobDownload(new Blob([copy.buffer], { type: 'application/x-httpd-php' }), 'otp_api.php');
                              }}
                              disabled={!summary}
                              className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-700/30 bg-emerald-50 px-3 py-1.5 text-[11px] font-semibold text-emerald-800 hover:bg-emerald-100 disabled:opacity-50 cursor-pointer shrink-0"
                            >
                              <Download className="w-3.5 h-3.5" />
                              <span>আপডেটেড otp_api.php ডাউনলোড</span>
                            </button>
                          </div>
                        </div>

                        <label className="flex items-start justify-between gap-4 rounded-xl border border-slate-200 px-4 py-3 cursor-pointer hover:bg-slate-50">
                          <div>
                            <p className="text-sm font-medium text-slate-900">
                              সম্পূর্ণ GitHub সোর্স কোডও ZIP-এর ভেতরে যুক্ত করুন (<code className="font-mono text-xs">original-source/</code>)
                            </p>
                            <p className="mt-0.5 text-xs text-slate-500">
                              সব {bundledRepo.sourceFiles.length} টি আসল সোর্স, Firebase কনফিগ, ডেটা ও Express সার্ভার ফাইল অপরিবর্তিত অবস্থায় সংযুক্ত থাকবে।
                            </p>
                          </div>
                          <input
                            type="checkbox"
                            checked={config.includeOriginalSource}
                            onChange={(e) => updateConfig('includeOriginalSource', e.target.checked)}
                            className="mt-1 h-4 w-4 rounded accent-emerald-700 shrink-0"
                          />
                        </label>
                      </>
                    ) : null}
                  </div>
                )}

                {config.sourceMode === 'upload' && (
                  <div className="space-y-3">
                    <div
                      onClick={() => fileInputRef.current?.click()}
                      onDragOver={(e) => e.preventDefault()}
                      onDrop={(e) => {
                        e.preventDefault();
                        handleImportFiles(e.dataTransfer.files);
                      }}
                      className="rounded-xl border border-dashed border-slate-300 bg-slate-50 px-6 py-10 text-center cursor-pointer hover:border-emerald-600 hover:bg-emerald-50/40 transition-colors"
                    >
                      <Upload className="w-6 h-6 mx-auto text-slate-400 mb-2" />
                      <p className="text-sm font-medium text-slate-800">
                        যেকোনো ওয়েব প্রজেক্টের .zip বা HTML/CSS/JS ফাইল ড্র্যাগ করুন
                      </p>
                      <p className="mt-1 text-xs text-slate-500">
                        ভেতরের প্রতিটি ফাইল ও ফোল্ডার হুবহু app/src/main/assets/www/ ফোল্ডারে যুক্ত হবে।
                      </p>
                      <input
                        ref={fileInputRef}
                        type="file"
                        multiple
                        accept=".zip,.html,.htm,.css,.js,.json,.png,.jpg,.jpeg,.webp,.svg,.woff2"
                        onChange={(e) => handleImportFiles(e.target.files)}
                        className="hidden"
                      />
                    </div>
                    {uploadNotice && (
                      <div className="flex items-center justify-between gap-3 text-xs text-slate-700 bg-slate-50 border border-slate-200 rounded-lg px-3.5 py-2.5">
                        <span className="tabular-nums">{uploadNotice}</span>
                        {importedFiles.length > 0 && (
                          <button
                            type="button"
                            onClick={() => {
                              setImportedFiles([]);
                              setUploadNotice(null);
                            }}
                            className="inline-flex items-center gap-1 text-red-700 hover:text-red-800 font-medium cursor-pointer shrink-0"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>মুছুন</span>
                          </button>
                        )}
                      </div>
                    )}
                    {importedFiles.length > 0 && (
                      <p className="text-xs text-slate-500 font-mono tabular-nums">
                        মোট সাইজ: {formatBytes(importedFiles.reduce((acc, f) => acc + f.size, 0))}
                      </p>
                    )}
                  </div>
                )}

                {config.sourceMode === 'url' && (
                  <div className="space-y-3">
                    <label className="block text-xs font-medium text-slate-700">
                      ওয়েবসাইট বা অ্যাপের সম্পূর্ণ URL
                    </label>
                    <input
                      type="url"
                      value={config.targetUrl}
                      onChange={(e) => updateConfig('targetUrl', e.target.value)}
                      placeholder="https://example.com"
                      className="w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-mono text-slate-900 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/15"
                    />
                  </div>
                )}

                {config.sourceMode === 'html' && (
                  <div className="space-y-2">
                    <label className="block text-xs font-medium text-slate-700">
                      অফলাইন HTML কোড (<code className="font-mono">index.html</code>)
                    </label>
                    <textarea
                      rows={10}
                      value={config.customHtml}
                      onChange={(e) => updateConfig('customHtml', e.target.value)}
                      className="w-full rounded-lg border border-slate-200 bg-slate-950 p-4 text-xs font-mono text-slate-100 leading-relaxed focus:border-emerald-600 focus:outline-none"
                    />
                  </div>
                )}
              </section>

              {/* Section 2: App Identity */}
              <section className="rounded-2xl border border-slate-200 bg-white p-6 space-y-5">
                <h2 className="text-base font-semibold text-slate-900">02. অ্যাপের পরিচয় ও Android সেটিংস</h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1.5">
                      অ্যাপের নাম
                    </label>
                    <input
                      type="text"
                      value={config.appName}
                      onChange={(e) => updateConfig('appName', e.target.value)}
                      className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/15"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1.5">
                      প্যাকেজ নাম (Package ID)
                    </label>
                    <input
                      type="text"
                      value={config.packageName}
                      onChange={(e) => updateConfig('packageName', e.target.value.toLowerCase())}
                      className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-mono text-slate-900 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/15"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1.5">
                      ভার্সন নাম (Version Name)
                    </label>
                    <input
                      type="text"
                      value={config.versionName}
                      onChange={(e) => updateConfig('versionName', e.target.value)}
                      className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-mono tabular-nums text-slate-900 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/15"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1.5">
                      ভার্সন কোড (Version Code)
                    </label>
                    <input
                      type="number"
                      min={1}
                      value={config.versionCode}
                      onChange={(e) => updateConfig('versionCode', Math.max(1, parseInt(e.target.value, 10) || 1))}
                      className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-mono tabular-nums text-slate-900 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/15"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1.5">
                      Min SDK
                    </label>
                    <select
                      value={config.minSdk}
                      onChange={(e) => updateConfig('minSdk', Number(e.target.value))}
                      className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-mono text-slate-900 focus:border-emerald-600 focus:outline-none"
                    >
                      <option value={21}>API 21 (Android 5.0)</option>
                      <option value={24}>API 24 (Android 7.0 — প্রস্তাবিত)</option>
                      <option value={26}>API 26 (Android 8.0)</option>
                      <option value={29}>API 29 (Android 10)</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1.5">
                      স্ক্রিন ওরিয়েন্টেশন
                    </label>
                    <select
                      value={config.orientation}
                      onChange={(e) => updateConfig('orientation', e.target.value as ApkConfig['orientation'])}
                      className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none"
                    >
                      <option value="portrait">Portrait (লম্বা)</option>
                      <option value="landscape">Landscape (আড়াআড়ি)</option>
                      <option value="unspecified">Auto Rotate</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1.5">
                      থিম ও স্ট্যাটাস বার রঙ
                    </label>
                    <div className="flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-1.5">
                      <input
                        type="color"
                        value={config.themeColor}
                        onChange={(e) => updateConfig('themeColor', e.target.value)}
                        className="w-6 h-6 rounded border-0 bg-transparent cursor-pointer"
                      />
                      <span className="font-mono text-xs text-slate-700">{config.themeColor}</span>
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1.5">
                      Keystore Alias (রিলিজ সাইনিং)
                    </label>
                    <input
                      type="text"
                      value={config.signingKeyAlias}
                      onChange={(e) => updateConfig('signingKeyAlias', e.target.value)}
                      className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-mono text-slate-900 focus:border-emerald-600 focus:outline-none"
                    />
                  </div>
                </div>
              </section>

              {/* Section 3: Permissions */}
              <section className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4">
                <h2 className="text-base font-semibold text-slate-900">03. Android পারমিশন</h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {PERMISSION_OPTIONS.map((opt) => (
                    <label
                      key={opt.key}
                      className={`rounded-xl border p-3 flex items-start justify-between gap-3 cursor-pointer transition-colors ${
                        config.permissions[opt.key]
                          ? 'border-emerald-200 bg-emerald-50/40'
                          : 'border-slate-200 bg-white hover:bg-slate-50'
                      }`}
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-slate-900">{opt.label}</p>
                        <p className="mt-0.5 text-[11px] text-slate-500 leading-snug">{opt.desc}</p>
                      </div>
                      <input
                        type="checkbox"
                        checked={config.permissions[opt.key]}
                        onChange={() => togglePermission(opt.key)}
                        className="mt-0.5 h-4 w-4 rounded accent-emerald-700 shrink-0"
                      />
                    </label>
                  ))}
                </div>
              </section>

              {/* Section 4: WebView Features & Export Extras */}
              <section className="rounded-2xl border border-slate-200 bg-white p-6 space-y-5">
                <h2 className="text-base font-semibold text-slate-900">04. WebView রানটাইম ও বিল্ড ফিচার</h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {FEATURE_OPTIONS.map((opt) => (
                    <label
                      key={opt.key}
                      className={`rounded-xl border p-3 flex items-start justify-between gap-3 cursor-pointer transition-colors ${
                        config.features[opt.key]
                          ? 'border-emerald-200 bg-emerald-50/40'
                          : 'border-slate-200 bg-white hover:bg-slate-50'
                      }`}
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-slate-900">{opt.label}</p>
                        <p className="mt-0.5 text-[11px] text-slate-500 leading-snug">{opt.desc}</p>
                      </div>
                      <input
                        type="checkbox"
                        checked={config.features[opt.key]}
                        onChange={() => toggleFeature(opt.key)}
                        className="mt-0.5 h-4 w-4 rounded accent-emerald-700 shrink-0"
                      />
                    </label>
                  ))}
                </div>

                <div className="pt-4 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                  <label className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 px-3 py-2.5 cursor-pointer">
                    <span className="font-medium text-slate-800">GitHub Actions অটো-APK</span>
                    <input
                      type="checkbox"
                      checked={config.includeGitHubActions}
                      onChange={(e) => updateConfig('includeGitHubActions', e.target.checked)}
                      className="h-4 w-4 rounded accent-emerald-700"
                    />
                  </label>
                  <label className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 px-3 py-2.5 cursor-pointer">
                    <span className="font-medium text-slate-800">Build ও Keystore স্ক্রিপ্ট</span>
                    <input
                      type="checkbox"
                      checked={config.includeScripts}
                      onChange={(e) => updateConfig('includeScripts', e.target.checked)}
                      className="h-4 w-4 rounded accent-emerald-700"
                    />
                  </label>
                  <label className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 px-3 py-2.5 cursor-pointer">
                    <span className="font-medium text-slate-800">অফলাইন ফলব্যাক পেজ</span>
                    <input
                      type="checkbox"
                      checked={config.includeOfflineFallback}
                      onChange={(e) => updateConfig('includeOfflineFallback', e.target.checked)}
                      className="h-4 w-4 rounded accent-emerald-700"
                    />
                  </label>
                </div>
              </section>
            </div>

            {/* Right Sticky Preview & Export Panel */}
            <div className="lg:col-span-5 xl:col-span-4">
              <PhonePreview
                config={config}
                previewIconUrl={previewIconUrl}
                summary={summary}
                importedCount={importedFiles.length}
                validationIssues={validationIssues}
                isBuilding={isBuilding}
                buildProgress={buildProgress}
                lastDownload={lastDownload}
                onDownloadWebDistZip={handleDownloadWebDistZip}
                onDownloadZip={handleDownloadZip}
                onOpenExplorer={() => setActiveTab('explorer')}
              />
            </div>
          </div>
        )}

        {activeTab === 'explorer' && (
          <FileExplorerView
            summary={summary}
            onDownloadZip={handleDownloadZip}
            isBuilding={isBuilding}
          />
        )}

        {activeTab === 'icons' && (
          <IconStudioView
            config={config}
            onChangeIcon={(patch) => setConfig((prev) => ({ ...prev, icon: { ...prev.icon, ...patch } }))}
            onTogglePwa={(value) => updateConfig('includePwaAssets', value)}
          />
        )}

        {activeTab === 'guide' && (
          <BuildGuideView
            config={config}
            onDownloadZip={handleDownloadZip}
            isBuilding={isBuilding}
          />
        )}
      </main>

      <footer className="border-t border-slate-200 bg-white mt-12">
        <div className="mx-auto max-w-[1320px] px-4 sm:px-6 py-5 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500">
          <span>APKForge · প্রত্যাশা ক্যাবল নেটওয়ার্ক Android APK প্রজেক্ট প্যাকেজার</span>
          <span>Gradle 8.11.1 · AGP 8.7.3 · Kotlin 2.0.21 · SHA-256 ম্যানিফেস্ট</span>
        </div>
      </footer>
    </div>
  );
}
