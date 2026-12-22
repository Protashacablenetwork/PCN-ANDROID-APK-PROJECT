import React, { useState } from 'react';
import { Copy, Check, Download } from 'lucide-react';
import type { ApkConfig } from '../types/apk';

interface BuildGuideViewProps {
  config: ApkConfig;
  onDownloadZip: () => void;
  isBuilding: boolean;
}

export const BuildGuideView: React.FC<BuildGuideViewProps> = ({
  config,
  onDownloadZip,
  isBuilding,
}) => {
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const alias = config.signingKeyAlias.trim() || 'upload';
  const appSlug =
    config.appName
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'android-app';

  const cliDebugCmd = `./scripts/build-apk.sh debug`;
  const keystoreCmd = `keytool -genkey -v -keystore release.jks -alias ${alias} -keyalg RSA -keysize 2048 -validity 10000`;
  const base64Cmd = `base64 -w 0 release.jks   # macOS: base64 -i release.jks`;

  const copyText = async (key: string, text: string) => {
    await navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 1600);
  };

  return (
    <div className="space-y-8 max-w-4xl">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            ZIP থেকে আসল APK তৈরির গাইড
          </h1>
          <p className="mt-1 text-sm text-slate-600 leading-relaxed">
            ডাউনলোড করা জিপ ফাইলটিতে কোনো ফাইল বাদ দেওয়া হয়নি। নিচের যেকোনো একটি পদ্ধতিতে কয়েক মিনিটের মধ্যেই আসল ইনস্টলযোগ্য <code className="font-mono text-xs bg-slate-100 px-1.5 py-0.5 rounded">.apk</code> তৈরি করতে পারবেন।
          </p>
        </div>

        <button
          type="button"
          onClick={onDownloadZip}
          disabled={isBuilding}
          className="inline-flex items-center gap-2 rounded-lg bg-emerald-700 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-800 cursor-pointer whitespace-nowrap shrink-0"
        >
          <Download className="w-4 h-4" />
          <span>সম্পূর্ণ ZIP ডাউনলোড</span>
        </button>
      </div>

      {/* Method 1 */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-base font-semibold text-slate-900">
            01. পিসি বা Android Studio ছাড়াই (GitHub Actions — সবচেয়ে সহজ)
          </h2>
          <span className="text-xs font-medium text-emerald-700 whitespace-nowrap">প্রস্তাবিত</span>
        </div>
        <ol className="list-decimal list-inside space-y-2 text-sm text-slate-700 leading-relaxed">
          <li>ডাউনলোড করা <code>.zip</code> ফাইলটি আনজিপ করুন।</li>
          <li>GitHub-এ একটি নতুন রিপোজিটরি তৈরি করে সব ফাইল (অবশ্যই <code className="font-mono text-xs">.github/workflows/build-apk.yml</code> সহ) আপলোড বা push করুন।</li>
          <li>রিপোজিটরির <strong>Actions</strong> ট্যাবে ক্লিক করুন — <strong>Build Android APK</strong> স্বয়ংক্রিয়ভাবে চলবে।</li>
          <li>বিল্ড শেষ হলে <strong>Artifacts</strong> সেকশন থেকে <code className="font-mono text-xs">{appSlug}-debug-apk</code> ডাউনলোড করে আপনার ফোনে ইনস্টল করুন।</li>
        </ol>
      </section>

      {/* Method 2 */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 space-y-3">
        <h2 className="text-base font-semibold text-slate-900">
          02. Android Studio দিয়ে (লোকাল কম্পিউটারে)
        </h2>
        <ol className="list-decimal list-inside space-y-2 text-sm text-slate-700 leading-relaxed">
          <li>ZIP ফাইলটি আনজিপ করুন এবং Android Studio-তে <strong>Open</strong> ক্লিক করে ফোল্ডারটি সিলেক্ট করুন।</li>
          <li>প্রথমবার Gradle sync সম্পন্ন হতে দিন (JDK 17 ও SDK {config.compileSdk} স্বয়ংক্রিয়ভাবে ব্যবহৃত হবে)।</li>
          <li>উপরের মেনু থেকে <strong>Build → Build Bundle(s) / APK(s) → Build APK(s)</strong> সিলেক্ট করুন।</li>
          <li>তৈরি হওয়া ফাইল পাবেন: <code className="font-mono text-xs">app/build/outputs/apk/debug/app-debug.apk</code></li>
        </ol>
      </section>

      {/* Method 3 */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4">
        <h2 className="text-base font-semibold text-slate-900">
          03. কমান্ড লাইন ও Release Signing Keystore
        </h2>

        <div className="space-y-3">
          <div>
            <p className="text-xs font-medium text-slate-600 mb-1.5">ডিবাগ APK বিল্ড কমান্ড</p>
            <div className="flex items-center justify-between gap-2 rounded-lg bg-slate-900 px-4 py-3 text-slate-100">
              <code className="font-mono text-xs overflow-x-auto">{cliDebugCmd}</code>
              <button
                type="button"
                onClick={() => copyText('debug', cliDebugCmd)}
                className="text-slate-300 hover:text-white cursor-pointer shrink-0"
                aria-label="Copy debug command"
              >
                {copiedKey === 'debug' ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <div>
            <p className="text-xs font-medium text-slate-600 mb-1.5">
              Play Store বা রিলিজ APK-এর জন্য Keystore তৈরি
            </p>
            <div className="flex items-center justify-between gap-2 rounded-lg bg-slate-900 px-4 py-3 text-slate-100">
              <code className="font-mono text-xs overflow-x-auto">{keystoreCmd}</code>
              <button
                type="button"
                onClick={() => copyText('keystore', keystoreCmd)}
                className="text-slate-300 hover:text-white cursor-pointer shrink-0"
                aria-label="Copy keystore command"
              >
                {copiedKey === 'keystore' ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <div>
            <p className="text-xs font-medium text-slate-600 mb-1.5">
              GitHub Secret-এ Keystore যোগ করতে Base64 এনকোড করুন
            </p>
            <div className="flex items-center justify-between gap-2 rounded-lg bg-slate-900 px-4 py-3 text-slate-100">
              <code className="font-mono text-xs overflow-x-auto">{base64Cmd}</code>
              <button
                type="button"
                onClick={() => copyText('b64', base64Cmd)}
                className="text-slate-300 hover:text-white cursor-pointer shrink-0"
                aria-label="Copy base64 command"
              >
                {copiedKey === 'b64' ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
              </button>
            </div>
            <p className="mt-2 text-xs text-slate-500">
              প্রয়োজনীয় GitHub Secrets: <code className="font-mono">ANDROID_KEYSTORE_BASE64</code>,{' '}
              <code className="font-mono">ANDROID_KEYSTORE_PASSWORD</code>,{' '}
              <code className="font-mono">ANDROID_KEY_ALIAS</code>,{' '}
              <code className="font-mono">ANDROID_KEY_PASSWORD</code>
            </p>
          </div>
        </div>
      </section>
    </div>
  );
};
