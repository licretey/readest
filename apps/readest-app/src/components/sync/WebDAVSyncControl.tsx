'use client';

import React from 'react';
import { useTranslation } from '@/hooks/useTranslation';
import { useWebDAVSync } from '@/hooks/useWebDAVSync';
import { useWebDAVContext } from '@/context/WebDAVContext';

interface WebDAVSyncControlProps {
  className?: string;
}

export const WebDAVSyncControl: React.FC<WebDAVSyncControlProps> = ({ className }) => {
  const _ = useTranslation();
  const {
    webdavConfig,
    updateConfig
  } = useWebDAVContext();

  const {
    isSyncing,
    syncStatus,
    bidirectionalSync,
    checkSyncStatus
  } = useWebDAVSync();

  const handleSyncNow = async () => {
    try {
      await bidirectionalSync();
    } catch (error) {
      console.error('Sync failed:', error);
    }
  };

  const handleUpload = async () => {
    try {
      // TODO: 实现上传同步
      console.log('Upload sync not implemented yet');
    } catch (error) {
      console.error('Upload failed:', error);
    }
  };

  const handleDownload = async () => {
    try {
      // TODO: 实现下载同步
      console.log('Download sync not implemented yet');
    } catch (error) {
      console.error('Download failed:', error);
    }
  };

  const handleCheckStatus = async () => {
    await checkSyncStatus();
  };

  const handleToggleAutoSync = (enabled: boolean) => {
    updateConfig({ autoSync: enabled });
  };

  if (!webdavConfig.enabled || !webdavConfig.syncEnabled) {
    return null;
  }

  return (
    <div className={`bg-base-200 rounded-lg p-4 ${className || ''}`}>
      <div className="flex items-center justify-between mb-4">
        <h4 className="font-medium">{_('WebDAV Sync Control')}</h4>
        <div className="flex items-center space-x-2">
          <span className="text-sm text-base-content/70">{_('Auto Sync')}</span>
          <input
            type="checkbox"
            className="toggle toggle-sm toggle-primary"
            checked={webdavConfig.autoSync}
            onChange={(e) => handleToggleAutoSync(e.target.checked)}
            disabled={isSyncing}
          />
        </div>
      </div>

      <div className="space-y-3">
        {/* 同步状态概览 */}
        <div className="flex items-center justify-between text-sm">
          <span className="text-base-content/70">{_('Status')}:</span>
          <div className="flex items-center">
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

        {/* 最后同步时间 */}
        {syncStatus.lastSyncAt > 0 && (
          <div className="flex justify-between text-sm">
            <span className="text-base-content/70">{_('Last Sync')}:</span>
            <span>{new Date(syncStatus.lastSyncAt).toLocaleString()}</span>
          </div>
        )}

        {/* 文件统计 */}
        {syncStatus.filesSynced > 0 && (
          <div className="flex justify-between text-sm">
            <span className="text-base-content/70">{_('Files Synced')}:</span>
            <span>{syncStatus.filesSynced}</span>
          </div>
        )}

        {/* 操作按钮 */}
        <div className="flex flex-col space-y-2 pt-2">
          <button
            className="btn btn-primary btn-sm w-full"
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

          <div className="grid grid-cols-2 gap-2">
            <button
              className="btn btn-outline btn-sm"
              onClick={handleUpload}
              disabled={isSyncing}
            >
              {_('Upload')}
            </button>
            <button
              className="btn btn-outline btn-sm"
              onClick={handleDownload}
              disabled={isSyncing}
            >
              {_('Download')}
            </button>
          </div>

          <button
            className="btn btn-ghost btn-sm w-full"
            onClick={handleCheckStatus}
            disabled={isSyncing}
          >
            {_('Check Status')}
          </button>
        </div>

        {/* 同步统计 */}
        {syncStatus.filesSynced > 0 && (
          <div className="border-t pt-3">
            <div className="text-xs text-base-content/60 space-y-1">
              <div className="flex justify-between">
                <span>{_('Files Synced')}:</span>
                <span>{syncStatus.filesSynced}</span>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};