'use client';

import React from 'react';
import { useTranslation } from '@/hooks/useTranslation';
import { useWebDAVSync } from '@/hooks/useWebDAVSync';
import { WebDAVSyncProgress } from '@/types/webdav';

interface WebDAVSyncStatusProps {
  className?: string;
}

export const WebDAVSyncStatus: React.FC<WebDAVSyncStatusProps> = ({ className }) => {
  const _ = useTranslation();
  const {
    isSyncing,
    syncProgress,
    lastSyncError,
    syncStatus,
    bidirectionalSync,
    checkSyncStatus
  } = useWebDAVSync();

  const formatTime = (timestamp: number): string => {
    if (!timestamp) return _('Never');

    const date = new Date(timestamp);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();

    if (diffMs < 60000) return _('Just now');
    if (diffMs < 3600000) return _('{{minutes}} minutes ago', { minutes: Math.floor(diffMs / 60000) });
    if (diffMs < 86400000) return _('{{hours}} hours ago', { hours: Math.floor(diffMs / 3600000) });

    return date.toLocaleDateString();
  };

  const renderProgress = (progress: WebDAVSyncProgress) => {
    const percentage = Math.round((progress.current / progress.total) * 100);

    return (
      <div className="space-y-2">
        <div className="flex justify-between text-sm">
          <span>{progress.currentFile}</span>
          <span>{percentage}%</span>
        </div>
        <div className="w-full bg-base-300 rounded-full h-2">
          <div
            className="bg-primary h-2 rounded-full transition-all duration-300"
            style={{ width: `${percentage}%` }}
          />
        </div>
        <div className="flex justify-between text-xs text-base-content/60">
          <span>{_('{{current}} of {{total}}', { current: progress.current, total: progress.total })}</span>
          <span>{progress.operation}</span>
        </div>
      </div>
    );
  };

  const handleSyncNow = async () => {
    try {
      await bidirectionalSync();
    } catch (error) {
      console.error('Sync failed:', error);
    }
  };

  const handleCheckStatus = async () => {
    await checkSyncStatus();
  };

  return (
    <div className={`bg-base-200 rounded-lg p-4 ${className || ''}`}>
      <div className="flex items-center justify-between mb-3">
        <h4 className="font-medium">{_('WebDAV Sync Status')}</h4>
        <div className="flex space-x-2">
          <button
            className="btn btn-sm btn-ghost"
            onClick={handleCheckStatus}
            disabled={isSyncing}
          >
            {_('Refresh')}
          </button>
          <button
            className="btn btn-sm btn-primary"
            onClick={handleSyncNow}
            disabled={isSyncing}
          >
            {isSyncing ? (
              <>
                <span className="loading loading-spinner loading-xs"></span>
                {_('Syncing...')}
              </>
            ) : (
              _('Sync Now')
            )}
          </button>
        </div>
      </div>

      {/* 同步状态 */}
      <div className="space-y-3">
        {/* 最后同步时间 */}
        <div className="flex justify-between text-sm">
          <span className="text-base-content/70">{_('Last Sync')}:</span>
          <span>{formatTime(syncStatus.lastSyncAt)}</span>
        </div>

        {/* 同步文件统计 */}
        {syncStatus.filesSynced > 0 && (
          <div className="flex justify-between text-sm">
            <span className="text-base-content/70">{_('Files Synced')}:</span>
            <span>{syncStatus.filesSynced}</span>
          </div>
        )}

        {/* 同步进度 */}
        {isSyncing && syncProgress && (
          <div className="border-t pt-3">
            {renderProgress(syncProgress)}
          </div>
        )}

        {/* 错误信息 */}
        {lastSyncError && (
          <div className="alert alert-error">
            <div className="flex items-center">
              <svg className="w-4 h-4 mr-2" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
              </svg>
              <span className="text-sm">{lastSyncError}</span>
            </div>
          </div>
        )}

        {/* 同步状态指示器 */}
        <div className="flex items-center text-sm">
          <div
            className={`w-2 h-2 rounded-full mr-2 ${
              isSyncing ? 'bg-warning animate-pulse' :
              syncStatus.lastSyncAt > 0 ? 'bg-success' : 'bg-base-content/30'
            }`}
          />
          <span>
            {isSyncing ? _('Syncing...') :
             syncStatus.lastSyncAt > 0 ? _('Synced') : _('Not synced')}
          </span>
        </div>
      </div>

      {/* 冲突提示 */}
      {syncStatus.lastSyncError && (
        <div className="alert alert-warning mt-3">
          <div className="flex items-center">
            <svg className="w-4 h-4 mr-2" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
            </svg>
            <span className="text-sm">{_('Sync issues detected. Check settings.')}</span>
          </div>
        </div>
      )}
    </div>
  );
};