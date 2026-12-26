export type SourceMode = 'github' | 'upload' | 'url' | 'html';

export type OrientationMode = 'unspecified' | 'portrait' | 'landscape';

export type IconStyleMode = 'monogram' | 'upload';

export interface AndroidPermissions {
  internet: boolean;
  networkState: boolean;
  camera: boolean;
  microphone: boolean;
  location: boolean;
  notifications: boolean;
  storage: boolean;
  vibrate: boolean;
  wakeLock: boolean;
}

export interface WebViewFeatures {
  javascript: boolean;
  domStorage: boolean;
  pullToRefresh: boolean;
  fileUpload: boolean;
  downloadManager: boolean;
  zoomControls: boolean;
  externalLinksInBrowser: boolean;
  cleartextTraffic: boolean;
  fullscreenImmersive: boolean;
  hardwareBackNav: boolean;
  jsBridge: boolean;
  keepScreenOn: boolean;
  deepLinks: boolean;
}

export interface IconConfig {
  mode: IconStyleMode;
  text: string;
  bgColorStart: string;
  bgColorEnd: string;
  fgColor: string;
  useGradient: boolean;
  uploadedDataUrl: string | null;
  uploadedFileName: string | null;
}

export interface ApkConfig {
  appName: string;
  shortName: string;
  packageName: string;
  versionName: string;
  versionCode: number;
  minSdk: number;
  targetSdk: number;
  compileSdk: number;
  themeColor: string;
  backgroundColor: string;
  statusBarDarkIcons: boolean;
  orientation: OrientationMode;
  sourceMode: SourceMode;
  targetUrl: string;
  customHtml: string;
  userAgent: string;
  deepLinkHost: string;
  apiBaseUrl: string;
  permissions: AndroidPermissions;
  features: WebViewFeatures;
  icon: IconConfig;
  includeGitHubActions: boolean;
  includeScripts: boolean;
  includePwaAssets: boolean;
  includeOfflineFallback: boolean;
  includeOriginalSource: boolean;
  signingKeyAlias: string;
}

export interface ImportedFile {
  path: string; // relative path inside www/, e.g. "index.html" or "assets/app.js"
  data: Uint8Array;
  size: number;
  mimeType: string;
}

export type FileCategory =
  | 'android'
  | 'gradle'
  | 'resources'
  | 'icons'
  | 'web'
  | 'ci'
  | 'docs';

export interface GeneratedFile {
  path: string;
  category: FileCategory;
  isBinary: boolean;
  contentText?: string;
  contentBytes?: Uint8Array;
  mimeType: string;
  size: number;
  sha256: string;
  previewUrl?: string;
}

export interface PackageSummary {
  totalFiles: number;
  totalBytes: number;
  countsByCategory: Record<FileCategory, number>;
  files: GeneratedFile[];
}

export interface ValidationIssue {
  field: string;
  message: string;
}
