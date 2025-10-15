'use client';

import React, { useState } from 'react';
import { useTranslation } from '@/hooks/useTranslation';
import { useWebDAVSync } from '@/hooks/useWebDAVSync';
import { WebDAVSyncItem } from '@/types/webdav';

interface WebDAVSyncConflictResolverProps {
  conflicts: WebDAVSyncItem[];
  onResolved?: () => void;
}

export const WebDAVSyncConflictResolver: React.FC<WebDAVSyncConflictResolverProps> = ({
  conflicts,
  onResolved
}) => {
  const _ = useTranslation();
  const { resolveConflict } = useWebDAVSync();
  const [resolving, setResolving] = useState<string | null>(null);

  const handleResolve = async (
    conflict: WebDAVSyncItem,
    resolution: 'local' | 'remote' | 'manual'
  ) => {
    setResolving(conflict.localPath);

    try {
      await resolveConflict(conflict, resolution);
      onResolved?.();
    } catch (error) {
      console.error('Failed to resolve conflict:', error);
    } finally {
      setResolving(null);
    }
  };

  const formatFileSize = (bytes?: number): string => {
    if (!bytes) return _('Unknown');
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  const formatDate = (date?: Date): string => {
    if (!date) return _('Unknown');
    return date.toLocaleString();
  };

  if (conflicts.length === 0) {
    return null;
  }

  return (
    <div className="bg-warning/10 border border-warning/20 rounded-lg p-4">
      <div className="flex items-center mb-3">
        <svg className="w-5 h-5 text-warning mr-2" fill="currentColor" viewBox="0 0 20 20">
          <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
        </svg>
        <h4 className="font-medium text-warning">
          {_('Sync Conflicts')} ({conflicts.length})
        </h4>
      </div>

      <div className="space-y-3">
        {conflicts.map((conflict, index) => (
          <div key={index} className="bg-base-100 rounded p-3 border">
            <div className="flex justify-between items-start mb-2">
              <div className="flex-1">
                <div className="font-medium text-sm">
                  {conflict.localPath.split('/').pop()}
                </div>
                <div className="text-xs text-base-content/60 mt-1">
                  {_('Size')}: {formatFileSize(conflict.size)}
                  {conflict.modified && (
                    <span className="ml-2">
                      {_('Modified')}: {formatDate(conflict.modified)}
                    </span>
                  )}
                </div>
              </div>
              <div className="text-xs bg-warning/20 text-warning px-2 py-1 rounded">
                {_('Conflict')}
              </div>
            </div>

            <div className="flex space-x-2">
              <button
                className="btn btn-sm btn-primary flex-1"
                onClick={() => handleResolve(conflict, 'local')}
                disabled={resolving === conflict.localPath}
              >
                {resolving === conflict.localPath ? (
                  <span className="loading loading-spinner loading-xs"></span>
                ) : (
                  _('Use Local')
                )}
              </button>
              <button
                className="btn btn-sm btn-secondary flex-1"
                onClick={() => handleResolve(conflict, 'remote')}
                disabled={resolving === conflict.localPath}
              >
                {resolving === conflict.localPath ? (
                  <span className="loading loading-spinner loading-xs"></span>
                ) : (
                  _('Use Remote')
                )}
              </button>
              {conflict.conflictResolution === 'manual' && (
                <button
                  className="btn btn-sm btn-ghost flex-1"
                  onClick={() => handleResolve(conflict, 'manual')}
                  disabled={resolving === conflict.localPath}
                >
                  {_('Manual')}
                </button>
              )}
            </div>
          </div>
        ))}
      </div>

      <div className="mt-3 text-xs text-base-content/60">
        <p>{_('Choose which version to keep for each conflicting file.')}</p>
        <p className="mt-1">
          {_('Local: Use the version on this device')}
          <br />
          {_('Remote: Use the version from WebDAV server')}
        </p>
      </div>
    </div>
  );
};