import { useState, useCallback, useEffect } from 'react';
import { useWebDAVContext } from '@/context/WebDAVContext';
// import { useBookDataStore } from '@/store/bookDataStore';
import { useSettingsStore } from '@/store/settingsStore';
import { WebDAVSyncProgress } from '@/types/webdav';
import { Book, BookConfig, BookNote } from '@/types/book';

/**
 * WebDAV 同步 Hook
 * 处理与 WebDAV 服务器的数据同步
 */
export function useWebDAVSync() {
  const {
    webdavConfig,
    getSyncService,
    syncStatus,
    setSyncStatus,
    conflicts,
    detectConflicts,
    resolveConflict
  } = useWebDAVContext();

  // const bookDataStore = useBookDataStore();
  const { settings, setSettings } = useSettingsStore();

  const [syncProgress, setSyncProgress] = useState<WebDAVSyncProgress | null>(null);
  const [isSyncing, setIsSyncing] = useState(false);
  const [lastSyncError, setLastSyncError] = useState<string | null>(null);

  /**
   * 同步数据到 WebDAV
   */
  const syncToWebDAV = useCallback(async (): Promise<void> => {
    if (!webdavConfig.enabled || !webdavConfig.syncEnabled) {
      throw new Error('WebDAV sync is not enabled');
    }

    const syncService = getSyncService();
    if (!syncService) {
      throw new Error('WebDAV sync service not available');
    }

    setIsSyncing(true);
    setLastSyncError(null);

    try {
      await syncService.syncBooksData(
        [], // TODO: 获取实际的书籍数据
        [], // TODO: 获取实际的配置数据
        [], // TODO: 获取实际的笔记数据
        (progress) => {
          setSyncProgress(progress);
        }
      );

      // 更新同步状态
      const newSyncStatus = syncService.getSyncStatus();
      setSyncStatus(newSyncStatus);

      // 更新设置中的最后同步时间
      const updatedSettings = { ...settings };
      updatedSettings.lastSyncedAtBooks = newSyncStatus.lastSyncAt;
      updatedSettings.lastSyncedAtConfigs = newSyncStatus.lastSyncAt;
      updatedSettings.lastSyncedAtNotes = newSyncStatus.lastSyncAt;
      setSettings(updatedSettings);

    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Sync failed';
      setLastSyncError(errorMessage);
      throw error;
    } finally {
      setIsSyncing(false);
      setSyncProgress(null);
    }
  }, [webdavConfig, getSyncService, settings, setSettings, setSyncStatus]);

  /**
   * 从 WebDAV 拉取数据
   */
  const pullFromWebDAV = useCallback(async (): Promise<{
    books: Book[];
    configs: BookConfig[];
    notes: BookNote[];
  }> => {
    if (!webdavConfig.enabled || !webdavConfig.syncEnabled) {
      throw new Error('WebDAV sync is not enabled');
    }

    const syncService = getSyncService();
    if (!syncService) {
      throw new Error('WebDAV sync service not available');
    }

    setIsSyncing(true);
    setLastSyncError(null);

    try {
      const data = await syncService.pullBooksData((progress) => {
        setSyncProgress(progress);
      });

      // 更新同步状态
      const newSyncStatus = syncService.getSyncStatus();
      setSyncStatus(newSyncStatus);

      // 更新设置中的最后同步时间
      const updatedSettings = { ...settings };
      updatedSettings.lastSyncedAtBooks = newSyncStatus.lastSyncAt;
      updatedSettings.lastSyncedAtConfigs = newSyncStatus.lastSyncAt;
      updatedSettings.lastSyncedAtNotes = newSyncStatus.lastSyncAt;
      setSettings(updatedSettings);

      return data;

    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Pull failed';
      setLastSyncError(errorMessage);
      throw error;
    } finally {
      setIsSyncing(false);
      setSyncProgress(null);
    }
  }, [webdavConfig, getSyncService, settings, setSettings, setSyncStatus]);

  /**
   * 双向同步
   */
  const bidirectionalSync = useCallback(async (): Promise<void> => {
    if (!webdavConfig.enabled || !webdavConfig.syncEnabled) {
      throw new Error('WebDAV sync is not enabled');
    }

    const syncService = getSyncService();
    if (!syncService) {
      throw new Error('WebDAV sync service not available');
    }

    setIsSyncing(true);
    setLastSyncError(null);

    try {
      // 1. 检测冲突
      const detectedConflicts = await detectConflicts(
        [], // TODO: 获取实际的书籍数据
        [], // TODO: 获取实际的配置数据
        []  // TODO: 获取实际的笔记数据
      );

      // 如果有冲突，抛出错误让用户处理
      if (detectedConflicts.length > 0) {
        throw new Error(`Found ${detectedConflicts.length} sync conflicts`);
      }

      // 2. 先拉取远程数据
      // const remoteData = await pullFromWebDAV();

      // 3. 合并数据（这里需要实现更复杂的合并逻辑）
      // 暂时简单地将本地数据同步到远程
      await syncToWebDAV();

      // 4. 更新同步状态
      const newSyncStatus = syncService.getSyncStatus();
      setSyncStatus(newSyncStatus);

    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Bidirectional sync failed';
      setLastSyncError(errorMessage);
      throw error;
    } finally {
      setIsSyncing(false);
      setSyncProgress(null);
    }
  }, [
    webdavConfig,
    getSyncService,
    detectConflicts,
    syncToWebDAV,
    setSyncStatus
  ]);

  /**
   * 自动同步（如果启用）
   */
  useEffect(() => {
    if (!webdavConfig.enabled || !webdavConfig.autoSync || isSyncing) {
      return;
    }

    // 检查是否需要自动同步
    const lastSyncTime = Math.max(
      settings.lastSyncedAtBooks || 0,
      settings.lastSyncedAtConfigs || 0,
      settings.lastSyncedAtNotes || 0
    );

    const now = Date.now();
    const syncInterval = 30 * 60 * 1000; // 30分钟

    if (now - lastSyncTime > syncInterval) {
      bidirectionalSync().catch(error => {
        console.error('Auto sync failed:', error);
      });
    }
  }, [
    webdavConfig.enabled,
    webdavConfig.autoSync,
    isSyncing,
    settings,
    bidirectionalSync
  ]);

  /**
   * 检查同步状态
   */
  const checkSyncStatus = useCallback(async (): Promise<boolean> => {
    if (!webdavConfig.enabled || !webdavConfig.syncEnabled) {
      return false;
    }

    const syncService = getSyncService();
    if (!syncService) {
      return false;
    }

    try {
      const status = syncService.getSyncStatus();
      setSyncStatus(status);
      return true;
    } catch (error) {
      console.error('Error checking sync status:', error);
      return false;
    }
  }, [webdavConfig, getSyncService, setSyncStatus]);

  return {
    // 同步操作
    syncToWebDAV,
    pullFromWebDAV,
    bidirectionalSync,
    checkSyncStatus,

    // 状态
    isSyncing,
    syncProgress,
    lastSyncError,
    syncStatus,

    // 冲突处理
    conflicts,
    detectConflicts,
    resolveConflict
  };
}