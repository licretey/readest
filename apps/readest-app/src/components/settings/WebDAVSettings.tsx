'use client';

import React, { useState } from 'react';
import { useTranslation } from '@/hooks/useTranslation';
import { useWebDAVContext } from '@/context/WebDAVContext';
// import { WebDAVConnectionTestResult } from '@/types/webdav';

interface WebDAVSettingsProps {
  onClose?: () => void;
  onRegisterReset?: (resetFn: () => void) => void;
}

export const WebDAVSettings: React.FC<WebDAVSettingsProps> = ({ onClose, onRegisterReset }) => {
  const _ = useTranslation();
  const {
    webdavConfig,
    updateConfig,
    saveConfig,
    clearConfig,
    toggleWebDAV,
    connectionTestResult,
    testConnection
  } = useWebDAVContext();

  // 注册重置函数
  React.useEffect(() => {
    if (onRegisterReset) {
      onRegisterReset(() => {
        clearConfig();
      });
    }
  }, [onRegisterReset, clearConfig]);

  const [isTesting, setIsTesting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const handleTestConnection = async () => {
    setIsTesting(true);
    try {
      await testConnection();
    } finally {
      setIsTesting(false);
    }
  };

  const handleSave = () => {
    saveConfig();
    onClose?.();
  };

  const handleClear = () => {
    clearConfig();
  };

  const handleToggle = (enabled: boolean) => {
    toggleWebDAV(enabled);
  };

  const renderConnectionStatus = () => {
    if (!connectionTestResult) return null;

    if (connectionTestResult.success) {
      return (
        <div className="alert alert-success mt-2">
          <div className="flex items-center">
            <svg className="w-4 h-4 mr-2" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
            </svg>
            <span>{_('Connection successful')}</span>
          </div>
          {connectionTestResult.serverInfo && (
            <div className="text-xs mt-1">
              <div>{_('Capabilities')}: {connectionTestResult.serverInfo.capabilities.join(', ')}</div>
              <div>{_('Supports Range')}: {connectionTestResult.serverInfo.supportsRange ? _('Yes') : _('No')}</div>
              <div>{_('Supports ETag')}: {connectionTestResult.serverInfo.supportsEtag ? _('Yes') : _('No')}</div>
            </div>
          )}
        </div>
      );
    } else {
      return (
        <div className="alert alert-error mt-2">
          <div className="flex items-center">
            <svg className="w-4 h-4 mr-2" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
            </svg>
            <span>{_('Connection failed')}</span>
          </div>
          {connectionTestResult.error && (
            <div className="text-xs mt-1">{connectionTestResult.error}</div>
          )}
        </div>
      );
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-medium">{_('WebDAV Settings')}</h3>
        <div className="form-control">
          <label className="label cursor-pointer">
            <span className="label-text mr-2">{_('Enable WebDAV')}</span>
            <input
              type="checkbox"
              className="toggle toggle-primary"
              checked={webdavConfig.enabled}
              onChange={(e) => handleToggle(e.target.checked)}
            />
          </label>
        </div>
      </div>

      {webdavConfig.enabled && (
        <div className="space-y-4">
          {/* 服务器配置 */}
          <div className="form-control">
            <label className="label">
              <span className="label-text">{_('Server URL')}</span>
            </label>
            <input
              type="url"
              placeholder="https://your-webdav-server.com"
              className="input input-bordered"
              value={webdavConfig.serverUrl}
              onChange={(e) => updateConfig({ serverUrl: e.target.value })}
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="form-control">
              <label className="label">
                <span className="label-text">{_('Username')}</span>
              </label>
              <input
                type="text"
                placeholder={_('Username')}
                className="input input-bordered"
                value={webdavConfig.username}
                onChange={(e) => updateConfig({ username: e.target.value })}
              />
            </div>

            <div className="form-control">
              <label className="label">
                <span className="label-text">{_('Password')}</span>
              </label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  placeholder={_('Password')}
                  className="input input-bordered w-full"
                  value={webdavConfig.password}
                  onChange={(e) => updateConfig({ password: e.target.value })}
                />
                <button
                  type="button"
                  className="absolute inset-y-0 right-0 pr-3 flex items-center"
                  onClick={() => setShowPassword(!showPassword)}
                >
                  {showPassword ? (
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.878 9.878L6.59 6.59m9.02 9.02l3.829 3.829M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21" />
                    </svg>
                  ) : (
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                    </svg>
                  )}
                </button>
              </div>
            </div>
          </div>

          <div className="form-control">
            <label className="label">
              <span className="label-text">{_('Base Path')}</span>
            </label>
            <input
              type="text"
              placeholder="/readest"
              className="input input-bordered"
              value={webdavConfig.basePath}
              onChange={(e) => updateConfig({ basePath: e.target.value })}
            />
          </div>

          {/* 同步设置 */}
          <div className="space-y-2">
            <div className="form-control">
              <label className="label cursor-pointer">
                <span className="label-text">{_('Enable Sync')}</span>
                <input
                  type="checkbox"
                  className="toggle toggle-primary"
                  checked={webdavConfig.syncEnabled}
                  onChange={(e) => updateConfig({ syncEnabled: e.target.checked })}
                />
              </label>
            </div>

            <div className="form-control">
              <label className="label cursor-pointer">
                <span className="label-text">{_('Auto Sync')}</span>
                <input
                  type="checkbox"
                  className="toggle toggle-primary"
                  checked={webdavConfig.autoSync}
                  onChange={(e) => updateConfig({ autoSync: e.target.checked })}
                  disabled={!webdavConfig.syncEnabled}
                />
              </label>
            </div>
          </div>

          {/* 连接测试 */}
          <div className="border-t pt-4">
            <div className="flex items-center justify-between">
              <h4 className="text-md font-medium">{_('Connection Test')}</h4>
              <button
                className="btn btn-primary btn-sm"
                onClick={handleTestConnection}
                disabled={isTesting || !webdavConfig.serverUrl || !webdavConfig.username || !webdavConfig.password}
              >
                {isTesting ? (
                  <>
                    <span className="loading loading-spinner loading-xs"></span>
                    {_('Testing...')}
                  </>
                ) : (
                  _('Test Connection')
                )}
              </button>
            </div>
            {renderConnectionStatus()}
          </div>

          {/* 操作按钮 */}
          <div className="flex justify-end space-x-2 pt-4">
            <button
              className="btn btn-ghost"
              onClick={handleClear}
            >
              {_('Clear')}
            </button>
            <button
              className="btn btn-primary"
              onClick={handleSave}
              disabled={!webdavConfig.serverUrl || !webdavConfig.username || !webdavConfig.password}
            >
              {_('Save')}
            </button>
          </div>
        </div>
      )}

      {!webdavConfig.enabled && (
        <div className="alert alert-info">
          <div className="flex items-center">
            <svg className="w-4 h-4 mr-2" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
            </svg>
            <span>{_('WebDAV is disabled. Enable it to configure WebDAV sync.')}</span>
          </div>
        </div>
      )}
    </div>
  );
};