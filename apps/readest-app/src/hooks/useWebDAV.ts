import { useState, useCallback, useEffect } from 'react';
import { useSettingsStore } from '@/store/settingsStore';
import { WebDAVClient, WebDAVAuthManager } from '@/libs/webdav';
import { WebDAVSyncService } from '@/services/webdavSyncService';
import { WebDAVConfig, WebDAVConnectionTestResult, WebDAVSyncStatus, WebDAVSyncItem } from '@/types/webdav';
import { Book, BookConfig, BookNote } from '@/types/book';

/**
 * WebDAV Hook
 * 提供 WebDAV 相关的操作和状态管理
 */
export function useWebDAV() {
  const { settings, setSettings } = useSettingsStore();
  const [webdavConfig, setWebdavConfig] = useState<WebDAVConfig>(settings.webdav || getDefaultWebDAVConfig());
  const [connectionTestResult, setConnectionTestResult] = useState<WebDAVConnectionTestResult | null>(null);
  const [syncStatus, setSyncStatus] = useState<WebDAVSyncStatus>({
    lastSyncAt: 0,
    syncInProgress: false,
    filesSynced: 0,
    totalFiles: 0
  });
  const [conflicts, setConflicts] = useState<WebDAVSyncItem[]>([]);

  const authManager = WebDAVAuthManager.getInstance();

  // 同步配置到全局设置
  useEffect(() => {
    if (settings.webdav?.enabled !== webdavConfig.enabled) {
      const updatedSettings = { ...settings, webdav: webdavConfig };
      setSettings(updatedSettings);
    }
  }, [webdavConfig, settings, setSettings]);

  /**
   * 更新 WebDAV 配置
   */
  const updateConfig = useCallback((newConfig: Partial<WebDAVConfig>) => {
    setWebdavConfig(prev => ({
      ...prev,
      ...newConfig
    }));
  }, []);

  /**
   * 测试 WebDAV 连接
   */
  const testConnection = useCallback(async (): Promise<WebDAVConnectionTestResult> => {
    try {
      const client = new WebDAVClient(webdavConfig);
      const result = await client.testConnection();
      setConnectionTestResult(result);

      // 如果连接成功，保存凭据
      if (result.success) {
        authManager.saveCredentials(webdavConfig.serverUrl, {
          serverUrl: webdavConfig.serverUrl,
          username: webdavConfig.username,
          password: webdavConfig.password
        });
      }

      return result;
    } catch (error) {
      const result: WebDAVConnectionTestResult = {
        success: false,
        error: error instanceof Error ? error.message : 'Connection test failed'
      };
      setConnectionTestResult(result);
      return result;
    }
  }, [webdavConfig, authManager]);

  /**
   * 启用/禁用 WebDAV
   */
  const toggleWebDAV = useCallback((enabled: boolean) => {
    updateConfig({ enabled });
  }, [updateConfig]);

  /**
   * 保存 WebDAV 配置
   */
  const saveConfig = useCallback(() => {
    const updatedSettings = { ...settings, webdav: webdavConfig };
    setSettings(updatedSettings);

    // 保存凭据
    if (webdavConfig.enabled && webdavConfig.serverUrl && webdavConfig.username && webdavConfig.password) {
      authManager.saveCredentials(webdavConfig.serverUrl, {
        serverUrl: webdavConfig.serverUrl,
        username: webdavConfig.username,
        password: webdavConfig.password
      });
    }
  }, [webdavConfig, settings, setSettings, authManager]);

  /**
   * 清除 WebDAV 配置
   */
  const clearConfig = useCallback(() => {
    const defaultConfig = getDefaultWebDAVConfig();
    setWebdavConfig(defaultConfig);

    // 清除凭据
    if (webdavConfig.serverUrl && webdavConfig.username) {
      authManager.deleteCredentials(webdavConfig.serverUrl, webdavConfig.username);
    }

    setConnectionTestResult(null);
    setSyncStatus({
      lastSyncAt: 0,
      syncInProgress: false,
      filesSynced: 0,
      totalFiles: 0
    });
    setConflicts([]);
  }, [webdavConfig, authManager]);

  /**
   * 获取同步服务实例
   */
  const getSyncService = useCallback((): WebDAVSyncService | null => {
    if (!webdavConfig.enabled) return null;
    return new WebDAVSyncService(webdavConfig);
  }, [webdavConfig]);

  /**
   * 检测同步冲突
   */
  const detectConflicts = useCallback(async (
    localBooks: Book[],
    localConfigs: BookConfig[],
    localNotes: BookNote[]
  ): Promise<WebDAVSyncItem[]> => {
    const syncService = getSyncService();
    if (!syncService) return [];

    try {
      const detectedConflicts = await syncService.detectConflicts(localBooks, localConfigs, localNotes);
      setConflicts(detectedConflicts);
      return detectedConflicts;
    } catch (error) {
      console.error('Error detecting conflicts:', error);
      return [];
    }
  }, [getSyncService]);

  /**
   * 解决冲突
   */
  const resolveConflict = useCallback(async (
    conflict: WebDAVSyncItem,
    resolution: 'local' | 'remote' | 'manual',
    manualData?: Book | BookConfig | BookNote
  ): Promise<void> => {
    const syncService = getSyncService();
    if (!syncService) return;

    try {
      await syncService.resolveConflict(conflict, resolution, manualData);
      // 从冲突列表中移除已解决的冲突
      setConflicts(prev => prev.filter(c =>
        c.localPath !== conflict.localPath && c.remotePath !== conflict.remotePath
      ));
    } catch (error) {
      console.error('Error resolving conflict:', error);
      throw error;
    }
  }, [getSyncService]);

  return {
    // 配置
    webdavConfig,
    updateConfig,
    saveConfig,
    clearConfig,
    toggleWebDAV,

    // 连接测试
    connectionTestResult,
    testConnection,

    // 同步状态
    syncStatus,
    setSyncStatus,

    // 冲突处理
    conflicts,
    detectConflicts,
    resolveConflict,

    // 服务
    getSyncService
  };
}

/**
 * 获取默认的 WebDAV 配置
 */
function getDefaultWebDAVConfig(): WebDAVConfig {
  return {
    enabled: false,
    serverUrl: '',
    username: '',
    password: '',
    basePath: '/readest',
    syncEnabled: false,
    autoSync: false
  };
}