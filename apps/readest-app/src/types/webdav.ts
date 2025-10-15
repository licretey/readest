// WebDAV 相关类型定义

export interface WebDAVConfig {
  enabled: boolean;
  serverUrl: string;
  username: string;
  password: string;
  basePath: string;
  syncEnabled: boolean;
  autoSync: boolean;
}

export interface WebDAVFileInfo {
  name: string;
  path: string;
  size: number;
  modified: Date;
  isDirectory: boolean;
  etag?: string;
}

export interface WebDAVSyncStatus {
  lastSyncAt: number;
  syncInProgress: boolean;
  lastSyncError?: string;
  filesSynced: number;
  totalFiles: number;
}

export interface WebDAVCredentials {
  serverUrl: string;
  username: string;
  password: string;
}

export interface WebDAVConnectionTestResult {
  success: boolean;
  error?: string;
  serverInfo?: {
    capabilities: string[];
    supportsRange?: boolean;
    supportsEtag?: boolean;
  };
}

export type WebDAVSyncOperation = 'upload' | 'download' | 'delete' | 'conflict';

export interface WebDAVSyncItem {
  localPath: string;
  remotePath: string;
  operation: WebDAVSyncOperation;
  size?: number;
  modified?: Date;
  conflictResolution?: 'local' | 'remote' | 'manual';
}

export interface WebDAVSyncProgress {
  current: number;
  total: number;
  currentFile: string;
  operation: WebDAVSyncOperation;
  speed?: number;
}