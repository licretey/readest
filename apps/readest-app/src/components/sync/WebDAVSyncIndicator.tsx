'use client';

import React from 'react';
import { useTranslation } from '@/hooks/useTranslation';
import { useWebDAVSync } from '@/hooks/useWebDAVSync';
import { useWebDAVContext } from '@/context/WebDAVContext';

interface WebDAVSyncIndicatorProps {
  className?: string;
}

export const WebDAVSyncIndicator: React.FC<WebDAVSyncIndicatorProps> = ({ className }) => {
  const _ = useTranslation();
  const { webdavConfig } = useWebDAVContext();
  const { isSyncing, syncStatus } = useWebDAVSync();

  if (!webdavConfig.enabled || !webdavConfig.syncEnabled) {
    return null;
  }

  const getStatusColor = () => {
    if (isSyncing) return 'text-warning';
    if (syncStatus.lastSyncAt > 0) return 'text-success';
    return 'text-base-content/50';
  };

  const getStatusText = () => {
    if (isSyncing) return _('Syncing...');
    if (syncStatus.lastSyncAt > 0) return _('Synced');
    return _('Not synced');
  };

  const formatLastSync = () => {
    if (!syncStatus.lastSyncAt) return _('Never');

    const now = new Date();
    const lastSync = new Date(syncStatus.lastSyncAt);
    const diffMs = now.getTime() - lastSync.getTime();

    if (diffMs < 60000) return _('Just now');
    if (diffMs < 3600000) return _('{{minutes}}m ago', { minutes: Math.floor(diffMs / 60000) });
    if (diffMs < 86400000) return _('{{hours}}h ago', { hours: Math.floor(diffMs / 3600000) });

    return lastSync.toLocaleDateString();
  };

  return (
    <div className={`flex items-center space-x-2 text-sm ${className || ''}`}>
      <div className={`flex items-center space-x-1 ${getStatusColor()}`}>
        <div
          className={`w-2 h-2 rounded-full ${
            isSyncing ? 'bg-warning animate-pulse' :
            syncStatus.lastSyncAt > 0 ? 'bg-success' : 'bg-base-content/30'
          }`}
        />
        <span className="hidden sm:inline">{getStatusText()}</span>
      </div>

      {syncStatus.lastSyncAt > 0 && (
        <span className="text-base-content/60 hidden md:inline">
          {formatLastSync()}
        </span>
      )}

      {syncStatus.filesSynced > 0 && (
        <span className="text-base-content/60 hidden lg:inline">
          {_('{{count}} files', { count: syncStatus.filesSynced })}
        </span>
      )}
    </div>
  );
};