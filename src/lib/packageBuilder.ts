import JSZip from 'jszip';
import type { ApkConfig, FileCategory, GeneratedFile, ImportedFile, PackageSummary } from '../types/apk';
import { buildAndroidTemplates } from './androidTemplates';
import { renderAllIcons } from './iconRenderer';

export interface ProtashaRepoMeta {
  repoUrl: string;
  commitSha?: string;
  commitDate?: string;
  appName: string;
  shortName: string;
  packageName: string;
  versionName?: string;
  buildNumber?: number;
  themeColor: string;
  backgroundColor: string;
  logoUrl?: string;
  webBuildFileCount: number;
  webBuildZipBytes: number;
  sourceFileCount: number;
  sourceZipBytes: number;
  excludedUnusedScreenshotsCount: number;
  githubPagesCandidate: string;
  bundledAt: string;
}

export interface BundledRepoData {
  meta: ProtashaRepoMeta;
  webFiles: ImportedFile[];
  sourceFiles: ImportedFile[];
}

const TEXT_EXTENSIONS = new Set([
  'html', 'htm', 'css', 'js', 'mjs', 'cjs', 'ts', 'tsx', 'jsx', 'json', 'php',
  'xml', 'svg', 'txt', 'md', 'yml', 'yaml', 'kts', 'kt', 'java', 'properties',
  'pro', 'sh', 'bat', 'webmanifest', 'csv', 'gitignore', 'example', 'rules', 'lock',
]);

function guessMimeType(path: string): string {
  const lower = path.toLowerCase();
  if (lower.endsWith('.html') || lower.endsWith('.htm')) return 'text/html';
  if (lower.endsWith('.css')) return 'text/css';
  if (lower.endsWith('.js') || lower.endsWith('.mjs')) return 'application/javascript';
  if (lower.endsWith('.ts') || lower.endsWith('.tsx')) return 'text/plain';
  if (lower.endsWith('.json') || lower.endsWith('.webmanifest')) return 'application/json';
  if (lower.endsWith('.xml')) return 'application/xml';
  if (lower.endsWith('.svg')) return 'image/svg+xml';
  if (lower.endsWith('.png')) return 'image/png';
  if (lower.endsWith('.jpg') || lower.endsWith('.jpeg')) return 'image/jpeg';
  if (lower.endsWith('.webp')) return 'image/webp';
  if (lower.endsWith('.gif')) return 'image/gif';
  if (lower.endsWith('.ico')) return 'image/x-icon';
  if (lower.endsWith('.woff2')) return 'font/woff2';
  if (lower.endsWith('.woff')) return 'font/woff';
  if (lower.endsWith('.md')) return 'text/markdown';
  if (lower.endsWith('.yml') || lower.endsWith('.yaml')) return 'text/yaml';
  return 'application/octet-stream';
}

function isTextPath(path: string): boolean {
  const name = path.split('/').pop() || '';
  if (name.startsWith('.') && name !== '.DS_Store') return true;
  const ext = name.includes('.') ? name.split('.').pop()?.toLowerCase() || '' : '';
  return TEXT_EXTENSIONS.has(ext);
}

export async function sha256Hex(bytes: Uint8Array): Promise<string> {
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const copy = new Uint8Array(bytes.byteLength);
    copy.set(bytes);
    const digest = await crypto.subtle.digest('SHA-256', copy.buffer);
    return Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  let h = 2166136261;
  for (let i = 0; i < bytes.length; i++) {
    h ^= bytes[i];
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(16).padStart(8, '0');
}

function utf8Bytes(text: string): Uint8Array {
  return new TextEncoder().encode(text);
}

function decodeUtf8(bytes: Uint8Array): string {
  try {
    return new TextDecoder('utf-8', { fatal: false }).decode(bytes);
  } catch {
    return '';
  }
}

export function formatBytes(bytes: number): string {
  if (bytes === 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function getZipFileName(config: ApkConfig): string {
  const slug =
    config.sourceMode === 'github'
      ? 'protasha-portal'
      : config.appName
          .trim()
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/^-+|-+$/g, '') || 'android-app';
  const ver = (config.versionName.trim() || '1.0.0').replace(/[^0-9.a-zA-Z_-]/g, '');
  return `${slug}-v${ver}-android-apk-project.zip`;
}

async function extractZipBuffer(buf: ArrayBuffer, stripSingleRoot = false): Promise<ImportedFile[]> {
  const zip = await JSZip.loadAsync(buf);
  const entries = Object.values(zip.files).filter((entry) => !entry.dir);

  let stripPrefix = '';
  if (stripSingleRoot) {
    const paths = entries.map((e) => e.name.replace(/\\/g, '/'));
    if (paths.length > 0 && paths.every((p) => p.includes('/'))) {
      const firstSeg = paths[0].split('/')[0];
      if (firstSeg && paths.every((p) => p.startsWith(firstSeg + '/'))) {
        stripPrefix = firstSeg + '/';
      }
    }
  }

  const out: ImportedFile[] = [];
  for (const entry of entries) {
    let relPath = entry.name.replace(/\\/g, '/');
    if (stripPrefix && relPath.startsWith(stripPrefix)) {
      relPath = relPath.slice(stripPrefix.length);
    }
    relPath = relPath.replace(/^\/+/, '');
    if (!relPath || relPath.startsWith('__MACOSX/')) continue;

    const data = await entry.async('uint8array');
    out.push({
      path: relPath,
      data,
      size: data.byteLength,
      mimeType: guessMimeType(relPath),
    });
  }
  return out.sort((a, b) => a.path.localeCompare(b.path));
}

export async function loadBundledProtashaRepo(): Promise<BundledRepoData> {
  const [metaRes, webRes, srcRes] = await Promise.all([
    fetch('/protasha-repo/repo-meta.json'),
    fetch('/protasha-repo/protasha-web-build.zip'),
    fetch('/protasha-repo/protasha-full-source.zip'),
  ]);

  if (!metaRes.ok || !webRes.ok || !srcRes.ok) {
    throw new Error('Bundled Protasha-Portal repository files could not be loaded.');
  }

  const meta = (await metaRes.json()) as ProtashaRepoMeta;
  const [webBuf, srcBuf] = await Promise.all([webRes.arrayBuffer(), srcRes.arrayBuffer()]);
  const [webFiles, sourceFiles] = await Promise.all([
    extractZipBuffer(webBuf, false),
    extractZipBuffer(srcBuf, false),
  ]);

  return { meta, webFiles, sourceFiles };
}

export async function importWebFilesOrZip(fileList: FileList | File[]): Promise<ImportedFile[]> {
  const files = Array.from(fileList);
  const imported: ImportedFile[] = [];

  for (const file of files) {
    if (file.name.toLowerCase().endsWith('.zip')) {
      const buf = await file.arrayBuffer();
      const extracted = await extractZipBuffer(buf, true);
      imported.push(...extracted);
    } else {
      const buffer = await file.arrayBuffer();
      const data = new Uint8Array(buffer);
      const relPath =
        (file as File & { webkitRelativePath?: string }).webkitRelativePath?.replace(/^[^/]+\//, '') ||
        file.name;
      imported.push({
        path: relPath.replace(/^\/+/, ''),
        data,
        size: data.byteLength,
        mimeType: file.type || guessMimeType(relPath),
      });
    }
  }

  const map = new Map<string, ImportedFile>();
  for (const f of imported) {
    map.set(f.path, f);
  }
  return Array.from(map.values()).sort((a, b) => a.path.localeCompare(b.path));
}

function bytesToBase64(bytes: Uint8Array): string {
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

export async function assemblePackage(
  config: ApkConfig,
  importedFiles: ImportedFile[],
  bundledRepo: BundledRepoData | null
): Promise<PackageSummary> {
  const generated: GeneratedFile[] = [];

  // 1. Android / Gradle / Resources / CI / Scripts / Docs
  const templateFiles = buildAndroidTemplates(config);
  for (const tpl of templateFiles) {
    const bytes = utf8Bytes(tpl.content);
    const sha256 = await sha256Hex(bytes);
    generated.push({
      path: tpl.path,
      category: tpl.category,
      isBinary: false,
      contentText: tpl.content,
      contentBytes: bytes,
      mimeType: tpl.mimeType,
      size: bytes.byteLength,
      sha256,
    });
  }

  // 2. Multi-density Android Mipmap Icons + Play Store + PWA Icons
  const iconAssets = await renderAllIcons(config.icon, config.includePwaAssets);
  for (const icon of iconAssets) {
    const sha256 = await sha256Hex(icon.bytes);
    generated.push({
      path: icon.path,
      category: icon.category,
      isBinary: true,
      contentBytes: icon.bytes,
      mimeType: 'image/png',
      size: icon.bytes.byteLength,
      sha256,
      previewUrl: icon.dataUrl,
    });
  }

  // 3. Web App Payload inside app/src/main/assets/www/
  if (config.sourceMode === 'github' && bundledRepo) {
    for (const f of bundledRepo.webFiles) {
      const targetPath = `app/src/main/assets/www/${f.path}`;
      const sha256 = await sha256Hex(f.data);
      const isText = isTextPath(f.path);
      const previewUrl =
        f.mimeType.startsWith('image/') && f.size < 2 * 1024 * 1024
          ? `data:${f.mimeType};base64,${bytesToBase64(f.data)}`
          : undefined;
      generated.push({
        path: targetPath,
        category: 'web',
        isBinary: !isText,
        contentText: isText && f.size < 500_000 ? decodeUtf8(f.data) : undefined,
        contentBytes: f.data,
        mimeType: f.mimeType,
        size: f.size,
        sha256,
        previewUrl,
      });
    }

    // Always sync api-config.json and window.__PCN_API_BASE__ from config.apiBaseUrl so FreeWebToApk ZIP (even on file://) and Android Studio APK resolve the OTP server immediately
    const normalizedApiBase = config.apiBaseUrl.trim().replace(/\/+$/, '');
    const apiCfgText = JSON.stringify({ apiBaseUrl: normalizedApiBase }, null, 2) + '\n';
    const apiCfgBytes = utf8Bytes(apiCfgText);
    generated.push({
      path: 'app/src/main/assets/www/api-config.json',
      category: 'web',
      isBinary: false,
      contentText: apiCfgText,
      contentBytes: apiCfgBytes,
      mimeType: 'application/json',
      size: apiCfgBytes.byteLength,
      sha256: await sha256Hex(apiCfgBytes),
    });

    if (normalizedApiBase) {
      const idxPos = generated.findIndex((g) => g.path === 'app/src/main/assets/www/index.html');
      if (idxPos !== -1) {
        const rawHtml = generated[idxPos].contentText ?? decodeUtf8(generated[idxPos].contentBytes || new Uint8Array());
        const cleanedHtml = rawHtml.replace(/<script[^>]*data-pcn-api-base[^>]*>[\s\S]*?<\/script>\s*/gi, '');
        const apiScript = `<script data-pcn-api-base>window.__PCN_API_BASE__=${JSON.stringify(normalizedApiBase)};</script>`;
        const updatedHtml = /<head[^>]*>/i.test(cleanedHtml)
          ? cleanedHtml.replace(/<head([^>]*)>/i, `<head$1>\n    ${apiScript}`)
          : `${apiScript}\n${cleanedHtml}`;
        const updatedBytes = utf8Bytes(updatedHtml);
        generated[idxPos] = {
          ...generated[idxPos],
          contentText: updatedHtml,
          contentBytes: updatedBytes,
          size: updatedBytes.byteLength,
          sha256: await sha256Hex(updatedBytes),
        };
      }
    }

    // 4. Optional full original GitHub source code backup inside original-source/ (ALL repo files!)
    if (config.includeOriginalSource) {
      for (const f of bundledRepo.sourceFiles) {
        const targetPath = `original-source/${f.path}`;
        const sha256 = await sha256Hex(f.data);
        const isText = isTextPath(f.path);
        const previewUrl =
          f.mimeType.startsWith('image/') && f.size < 2 * 1024 * 1024
            ? `data:${f.mimeType};base64,${bytesToBase64(f.data)}`
            : undefined;
        generated.push({
          path: targetPath,
          category: 'web',
          isBinary: !isText,
          contentText: isText && f.size < 250_000 ? decodeUtf8(f.data) : undefined,
          contentBytes: f.data,
          mimeType: f.mimeType,
          size: f.size,
          sha256,
          previewUrl,
        });
      }
    }
  } else if (config.sourceMode === 'upload') {
    for (const f of importedFiles) {
      const targetPath = `app/src/main/assets/www/${f.path}`;
      const sha256 = await sha256Hex(f.data);
      const isText = isTextPath(f.path);
      const previewUrl =
        f.mimeType.startsWith('image/') && f.size < 2 * 1024 * 1024
          ? `data:${f.mimeType};base64,${bytesToBase64(f.data)}`
          : undefined;
      generated.push({
        path: targetPath,
        category: 'web',
        isBinary: !isText,
        contentText: isText && f.size < 500_000 ? decodeUtf8(f.data) : undefined,
        contentBytes: f.data,
        mimeType: f.mimeType,
        size: f.size,
        sha256,
        previewUrl,
      });
    }
  } else if (config.sourceMode === 'html') {
    const htmlContent = config.customHtml.trim() || defaultSampleHtml(config.appName, config.themeColor);
    const bytes = utf8Bytes(htmlContent);
    generated.push({
      path: 'app/src/main/assets/www/index.html',
      category: 'web',
      isBinary: false,
      contentText: htmlContent,
      contentBytes: bytes,
      mimeType: 'text/html',
      size: bytes.byteLength,
      sha256: await sha256Hex(bytes),
    });
  } else {
    const infoHtml = `<!doctype html>
<html lang="bn">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${config.appName}</title>
</head>
<body>
  <p>This app loads: <a href="${config.targetUrl}">${config.targetUrl}</a></p>
  <script>window.location.replace(${JSON.stringify(config.targetUrl)});</script>
</body>
</html>
`;
    const bytes = utf8Bytes(infoHtml);
    generated.push({
      path: 'app/src/main/assets/www/index.html',
      category: 'web',
      isBinary: false,
      contentText: infoHtml,
      contentBytes: bytes,
      mimeType: 'text/html',
      size: bytes.byteLength,
      sha256: await sha256Hex(bytes),
    });
  }

  // Deduplicate keeping last write
  const dedup = new Map<string, GeneratedFile>();
  for (const file of generated) {
    dedup.set(file.path, file);
  }
  const orderedFiles = Array.from(dedup.values()).sort((a, b) => a.path.localeCompare(b.path));

  // 5. Integrity Manifest (SHA-256 for EVERY single file in the ZIP)
  const manifestObj = {
    generator: 'APKForge Android APK Project Packager',
    generatedAt: new Date().toISOString(),
    sourceRepository: config.sourceMode === 'github' && bundledRepo ? bundledRepo.meta.repoUrl : null,
    app: {
      name: config.appName,
      packageName: config.packageName,
      versionName: config.versionName,
      versionCode: config.versionCode,
      minSdk: config.minSdk,
      targetSdk: config.targetSdk,
      compileSdk: config.compileSdk,
      sourceMode: config.sourceMode,
      includedOriginalSource: config.sourceMode === 'github' && config.includeOriginalSource,
    },
    totalFiles: orderedFiles.length + 1,
    files: orderedFiles.map((f) => ({
      path: f.path,
      category: f.category,
      bytes: f.size,
      sha256: f.sha256,
    })),
  };
  const manifestText = JSON.stringify(manifestObj, null, 2);
  const manifestBytes = utf8Bytes(manifestText);
  const manifestFile: GeneratedFile = {
    path: 'PACKAGE_MANIFEST.json',
    category: 'docs',
    isBinary: false,
    contentText: manifestText,
    contentBytes: manifestBytes,
    mimeType: 'application/json',
    size: manifestBytes.byteLength,
    sha256: await sha256Hex(manifestBytes),
  };

  const finalFiles = [...orderedFiles, manifestFile].sort((a, b) => a.path.localeCompare(b.path));

  const countsByCategory: Record<FileCategory, number> = {
    android: 0,
    gradle: 0,
    resources: 0,
    icons: 0,
    web: 0,
    ci: 0,
    docs: 0,
  };
  let totalBytes = 0;
  for (const f of finalFiles) {
    countsByCategory[f.category] += 1;
    totalBytes += f.size;
  }

  return {
    totalFiles: finalFiles.length,
    totalBytes,
    countsByCategory,
    files: finalFiles,
  };
}

export function getWebDistZipFileName(config: ApkConfig): string {
  const slug =
    config.sourceMode === 'github'
      ? 'protasha-portal'
      : config.appName
          .trim()
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/^-+|-+$/g, '') || 'web-app';
  const ver = (config.versionName.trim() || '1.0.0').replace(/[^0-9.a-zA-Z_-]/g, '');
  return `${slug}-v${ver}-freewebtoapk-dist.zip`;
}

/**
 * Exports ONLY the built static web files (index.html, assets/, HTML subpages,
 * uploads/, manifest.webmanifest, sw.js, and PWA icons) right at the ZIP root —
 * with NO package.json, src/, or Gradle files — so online APK builders like
 * freewebtoapk.com accept it immediately without "source code detected" errors.
 */
export async function exportWebDistZipBlob(
  summary: PackageSummary,
  onProgress?: (percent: number) => void
): Promise<{ blob: Blob; fileCount: number }> {
  const zip = new JSZip();
  const prefix = 'app/src/main/assets/www/';
  let fileCount = 0;

  for (const file of summary.files) {
    if (!file.path.startsWith(prefix)) continue;
    const relPath = file.path.slice(prefix.length);
    if (!relPath || relPath === 'package.json' || relPath.endsWith('/package.json')) continue;

    if (file.contentBytes) {
      zip.file(relPath, file.contentBytes, { binary: true });
      fileCount += 1;
    } else if (file.contentText !== undefined) {
      zip.file(relPath, file.contentText, { binary: false });
      fileCount += 1;
    }
  }

  const blob = await zip.generateAsync(
    {
      type: 'blob',
      compression: 'DEFLATE',
      compressionOptions: { level: 6 },
      platform: 'UNIX',
    },
    (meta) => {
      onProgress?.(Math.round(meta.percent));
    }
  );
  return { blob, fileCount };
}

export async function exportZipBlob(
  summary: PackageSummary,
  onProgress?: (percent: number) => void
): Promise<Blob> {
  const zip = new JSZip();

  for (const file of summary.files) {
    const isExecutable = file.path.endsWith('.sh');
    const unixPermissions = isExecutable ? '755' : '644';
    if (file.contentBytes) {
      zip.file(file.path, file.contentBytes, {
        binary: true,
        unixPermissions,
      });
    } else if (file.contentText !== undefined) {
      zip.file(file.path, file.contentText, {
        binary: false,
        unixPermissions,
      });
    }
  }

  return zip.generateAsync(
    {
      type: 'blob',
      compression: 'DEFLATE',
      compressionOptions: { level: 6 },
      platform: 'UNIX',
    },
    (meta) => {
      onProgress?.(Math.round(meta.percent));
    }
  );
}

export function triggerBlobDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

export function defaultSampleHtml(appName: string, themeColor: string): string {
  return `<!doctype html>
<html lang="bn">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${appName}</title>
  <link rel="manifest" href="manifest.webmanifest" />
  <style>
    * { box-sizing: border-box; }
    body {
      margin: 0;
      min-height: 100vh;
      font-family: system-ui, -apple-system, sans-serif;
      background: #f6f7f9;
      color: #0f172a;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 24px;
    }
    .card {
      width: 100%;
      max-width: 420px;
      background: #ffffff;
      border: 1px solid #e2e8f0;
      border-radius: 16px;
      padding: 28px;
    }
    h1 { margin: 0 0 8px; font-size: 24px; }
    p { margin: 0 0 20px; color: #475569; line-height: 1.6; font-size: 15px; }
    button {
      width: 100%;
      background: ${themeColor};
      color: #fff;
      border: 0;
      border-radius: 10px;
      padding: 12px 18px;
      font-size: 15px;
      font-weight: 600;
      cursor: pointer;
    }
  </style>
</head>
<body>
  <div class="card">
    <h1>${appName}</h1>
    <p>আপনার Android WebView অ্যাপটি সফলভাবে প্রস্তুত।</p>
    <button onclick="if(window.AndroidBridge){window.AndroidBridge.showToast('Android Bridge কাজ করছে!');}">টেস্ট করুন</button>
  </div>
</body>
</html>
`;
}
