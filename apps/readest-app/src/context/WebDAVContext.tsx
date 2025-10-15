'use client';

import React, { createContext, useContext, ReactNode } from 'react';
import { useWebDAV } from '@/hooks/useWebDAV';
import { WebDAVConfig, WebDAVConnectionTestResult, WebDAVSyncStatus, WebDAVSyncItem } from '@/types/webdav';
import { WebDAVSyncService } from '@/services/webdavSyncService';
import { Book, BookConfig, BookNote } from '@/types/book';

interface WebDAVContextType {
  webdavConfig: WebDAVConfig;
  updateConfig: (config: Partial<WebDAVConfig>) => void;
  saveConfig: () => void;
  clearConfig: () => void;
  toggleWebDAV: (enabled: boolean) => void;
  connectionTestResult: WebDAVConnectionTestResult | null;
  testConnection: () => Promise<WebDAVConnectionTestResult>;
  syncStatus: WebDAVSyncStatus;
  setSyncStatus: (status: WebDAVSyncStatus) => void;
  conflicts: WebDAVSyncItem[];
  detectConflicts: (books: Book[], configs: BookConfig[], notes: BookNote[]) => Promise<WebDAVSyncItem[]>;
  resolveConflict: (conflict: WebDAVSyncItem, resolution: 'local' | 'remote' | 'manual', manualData?: Book | BookConfig | BookNote) => Promise<void>;
  getSyncService: () => WebDAVSyncService | null;
}

const WebDAVContext = createContext<WebDAVContextType | undefined>(undefined);

export const WebDAVProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const webdav = useWebDAV();

  return (
    <WebDAVContext.Provider value={webdav}>
      {children}
    </WebDAVContext.Provider>
  );
};

export const useWebDAVContext = (): WebDAVContextType => {
  const context = useContext(WebDAVContext);
  if (!context) {
    throw new Error('useWebDAVContext must be used within a WebDAVProvider');
  }
  return context;
};