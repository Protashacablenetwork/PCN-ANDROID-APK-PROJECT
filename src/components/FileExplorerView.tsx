import React, { useMemo, useState } from 'react';
import { Search, Copy, Check, Download, FileCode2, FileImage, FileText, FolderOpen } from 'lucide-react';
import type { FileCategory, GeneratedFile, PackageSummary } from '../types/apk';
import { formatBytes, triggerBlobDownload } from '../lib/packageBuilder';

interface FileExplorerViewProps {
  summary: PackageSummary | null;
  onDownloadZip: () => void;
  isBuilding: boolean;
}

const CATEGORY_LABELS: { id: 'all' | FileCategory; label: string }[] = [
  { id: 'all', label: 'সব ফাইল' },
  { id: 'android', label: 'Kotlin / Manifest' },
  { id: 'gradle', label: 'Gradle' },
  { id: 'resources', label: 'XML রিসোর্স' },
  { id: 'icons', label: 'Android আইকন' },
  { id: 'web', label: 'ওয়েব অ্যাসেট' },
  { id: 'ci', label: 'CI / স্ক্রিপ্ট' },
  { id: 'docs', label: 'ডক ও ম্যানিফেস্ট' },
];

export const FileExplorerView: React.FC<FileExplorerViewProps> = ({
  summary,
  onDownloadZip,
  isBuilding,
}) => {
  const [selectedCategory, setSelectedCategory] = useState<'all' | FileCategory>('all');
  const [query, setQuery] = useState('');
  const [selectedPath, setSelectedPath] = useState<string>('app/src/main/AndroidManifest.xml');
  const [copied, setCopied] = useState(false);

  const filteredFiles = useMemo(() => {
    if (!summary) return [];
    const q = query.trim().toLowerCase();
    return summary.files.filter((f) => {
      if (selectedCategory !== 'all' && f.category !== selectedCategory) return false;
      if (q && !f.path.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [summary, selectedCategory, query]);

  const activeFile: GeneratedFile | null = useMemo(() => {
    if (!summary || summary.files.length === 0) return null;
    const match = summary.files.find((f) => f.path === selectedPath);
    return match || filteredFiles[0] || summary.files[0];
  }, [summary, selectedPath, filteredFiles]);

  const handleCopy = async () => {
    if (!activeFile?.contentText) return;
    await navigator.clipboard.writeText(activeFile.contentText);
    setCopied(true);
    setTimeout(() => setCopied(false), 1600);
  };

  const handleDownloadSingle = () => {
    if (!activeFile) return;
    const bytes = activeFile.contentBytes || new TextEncoder().encode(activeFile.contentText || '');
    const buf = new Uint8Array(bytes.byteLength);
    buf.set(bytes);
    const blob = new Blob([buf.buffer], { type: activeFile.mimeType });
    const name = activeFile.path.split('/').pop() || 'file';
    triggerBlobDownload(blob, name);
  };

  const renderIcon = (f: GeneratedFile) => {
    if (f.mimeType.startsWith('image/')) return <FileImage className="w-3.5 h-3.5 text-emerald-700 shrink-0" />;
    if (f.category === 'docs') return <FileText className="w-3.5 h-3.5 text-slate-500 shrink-0" />;
    return <FileCode2 className="w-3.5 h-3.5 text-slate-500 shrink-0" />;
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            সম্পূর্ণ ফাইল এক্সপ্লোরার
          </h1>
          <p className="mt-1 text-sm text-slate-600 tabular-nums">
            জিপ ফাইলের ভেতরে থাকা {summary ? summary.totalFiles : 0} টি ফাইলের প্রতিটি এখানে দেখে নিতে পারেন — কোনো ফাইল বাদ দেওয়া হয়নি।
          </p>
        </div>

        <button
          type="button"
          onClick={onDownloadZip}
          disabled={isBuilding || !summary}
          className="inline-flex items-center gap-2 rounded-lg bg-emerald-700 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-800 disabled:bg-slate-300 transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          <Download className="w-4 h-4" />
          <span>সম্পূর্ণ ZIP ডাউনলোড</span>
        </button>
      </div>

      {/* Category Filters */}
      <div className="flex flex-wrap items-center gap-1.5 border-b border-slate-200 pb-3">
        {CATEGORY_LABELS.map((cat) => {
          const count =
            cat.id === 'all'
              ? summary?.totalFiles ?? 0
              : summary?.countsByCategory[cat.id] ?? 0;
          const active = selectedCategory === cat.id;
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => setSelectedCategory(cat.id)}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                active
                  ? 'bg-slate-900 text-white'
                  : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50 hover:text-slate-900'
              }`}
            >
              <span>{cat.label}</span>
              <span className={`font-mono tabular-nums ${active ? 'text-slate-300' : 'text-slate-400'}`}>
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {/* IDE Split View */}
      <div className="grid grid-cols-1 lg:grid-cols-12 rounded-2xl border border-slate-200 bg-white overflow-hidden min-h-[580px]">
        {/* Left File List */}
        <div className="lg:col-span-5 xl:col-span-4 border-b lg:border-b-0 lg:border-r border-slate-200 flex flex-col max-h-[420px] lg:max-h-[680px]">
          <div className="p-3 border-b border-slate-100">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="ফাইলের নাম বা পাথ খুঁজুন..."
                className="w-full rounded-lg border border-slate-200 bg-slate-50 pl-9 pr-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-emerald-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-600/15"
              />
            </div>
          </div>

          <div className="flex-1 overflow-y-auto divide-y divide-slate-100">
            {filteredFiles.length === 0 ? (
              <div className="p-8 text-center text-sm text-slate-500">
                <FolderOpen className="w-6 h-6 mx-auto mb-2 text-slate-300" />
                কোনো ফাইল পাওয়া যায়নি।
              </div>
            ) : (
              filteredFiles.map((file) => {
                const isSelected = activeFile?.path === file.path;
                return (
                  <button
                    key={file.path}
                    type="button"
                    onClick={() => setSelectedPath(file.path)}
                    className={`w-full px-3.5 py-2.5 text-left flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-emerald-50 text-emerald-950'
                        : 'hover:bg-slate-50 text-slate-700'
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      {renderIcon(file)}
                      <span className="font-mono text-[11.5px] truncate">{file.path}</span>
                    </div>
                    <span className="font-mono text-[11px] text-slate-400 tabular-nums shrink-0">
                      {formatBytes(file.size)}
                    </span>
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Right File Inspector */}
        <div className="lg:col-span-7 xl:col-span-8 flex flex-col min-w-0 max-h-[680px]">
          {activeFile ? (
            <>
              <div className="px-4 py-3 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 bg-slate-50/70">
                <div className="min-w-0">
                  <p className="font-mono text-xs font-semibold text-slate-900 truncate">
                    {activeFile.path}
                  </p>
                  <p className="mt-0.5 text-[11px] font-mono text-slate-500 tabular-nums truncate">
                    {formatBytes(activeFile.size)} · SHA-256: {activeFile.sha256.slice(0, 16)}…
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {!activeFile.isBinary && activeFile.contentText !== undefined && (
                    <button
                      type="button"
                      onClick={handleCopy}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer whitespace-nowrap"
                    >
                      {copied ? <Check className="w-3.5 h-3.5 text-emerald-700" /> : <Copy className="w-3.5 h-3.5" />}
                      <span>{copied ? 'কপি হয়েছে' : 'কপি'}</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={handleDownloadSingle}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer whitespace-nowrap"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>ডাউনলোড</span>
                  </button>
                </div>
              </div>

              <div className="flex-1 overflow-auto bg-[#0F172A] text-slate-100">
                {activeFile.previewUrl ? (
                  <div className="h-full min-h-[360px] flex flex-col items-center justify-center p-8 bg-slate-50 text-slate-700">
                    <div
                      className="p-6 rounded-2xl border border-slate-200"
                      style={{
                        backgroundImage:
                          'linear-gradient(45deg, #e2e8f0 25%, transparent 25%), linear-gradient(-45deg, #e2e8f0 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #e2e8f0 75%), linear-gradient(-45deg, transparent 75%, #e2e8f0 75%)',
                        backgroundSize: '20px 20px',
                        backgroundPosition: '0 0, 0 10px, 10px -10px, -10px 0px',
                      }}
                    >
                      <img
                        src={activeFile.previewUrl}
                        alt={activeFile.path}
                        className="max-w-[260px] max-h-[260px] object-contain"
                      />
                    </div>
                    <p className="mt-4 text-xs font-mono text-slate-500 tabular-nums">
                      {activeFile.mimeType} · {formatBytes(activeFile.size)}
                    </p>
                  </div>
                ) : activeFile.isBinary ? (
                  <div className="h-full min-h-[320px] flex flex-col items-center justify-center p-8 bg-slate-50 text-slate-600 text-sm">
                    <FileCode2 className="w-8 h-8 mb-3 text-slate-400" />
                    <p>বাইনারি ফাইল ({activeFile.mimeType})</p>
                    <p className="mt-1 text-xs font-mono text-slate-400 tabular-nums">
                      {formatBytes(activeFile.size)} — সম্পূর্ণ অপরিবর্তিত অবস্থায় জিপ ফাইলে অন্তর্ভুক্ত রয়েছে।
                    </p>
                  </div>
                ) : (
                  <pre className="p-5 text-[12.5px] leading-relaxed font-mono whitespace-pre overflow-x-auto">
                    <code>{activeFile.contentText}</code>
                  </pre>
                )}
              </div>
            </>
          ) : (
            <div className="p-12 text-center text-sm text-slate-500">
              দেখার জন্য বাম পাশ থেকে একটি ফাইল নির্বাচন করুন।
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
