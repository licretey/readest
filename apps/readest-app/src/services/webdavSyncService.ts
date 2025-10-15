import { WebDAVClient, WebDAVAuthManager } from '@/libs/webdav';
import { WebDAVConfig, WebDAVSyncItem, WebDAVSyncProgress, WebDAVSyncStatus } from '@/types/webdav';
import { Book, BookConfig, BookNote } from '@/types/book';

/**
 * WebDAV 同步服务
 * 处理与 WebDAV 服务器的文件同步
 */
export class WebDAVSyncService {
  private client: WebDAVClient;
  private authManager: WebDAVAuthManager;
  private syncStatus: WebDAVSyncStatus = {
    lastSyncAt: 0,
    syncInProgress: false,
    filesSynced: 0,
    totalFiles: 0
  };

  constructor(config: WebDAVConfig) {
    this.client = new WebDAVClient(config);
    this.authManager = WebDAVAuthManager.getInstance();
  }

  /**
   * 同步书籍数据到 WebDAV
   */
  async syncBooksData(
    books: Book[],
    configs: BookConfig[],
    notes: BookNote[],
    onProgress?: (progress: WebDAVSyncProgress) => void
  ): Promise<void> {
    this.syncStatus.syncInProgress = true;
    this.syncStatus.filesSynced = 0;
    this.syncStatus.totalFiles = books.length + configs.length + notes.length;

    try {
      // 确保基础目录存在
      await this.ensureBaseDirectories();

      // 同步书籍
      for (const book of books) {
        await this.syncBook(book, onProgress);
        this.syncStatus.filesSynced++;
      }

      // 同步配置
      for (const config of configs) {
        await this.syncBookConfig(config, onProgress);
        this.syncStatus.filesSynced++;
      }

      // 同步笔记
      for (const note of notes) {
        await this.syncBookNote(note, onProgress);
        this.syncStatus.filesSynced++;
      }

      this.syncStatus.lastSyncAt = Date.now();
      this.syncStatus.lastSyncError = undefined;
    } catch (error) {
      this.syncStatus.lastSyncError = error instanceof Error ? error.message : 'Sync failed';
      throw error;
    } finally {
      this.syncStatus.syncInProgress = false;
    }
  }

  /**
   * 从 WebDAV 拉取书籍数据
   */
  async pullBooksData(
    onProgress?: (progress: WebDAVSyncProgress) => void
  ): Promise<{ books: Book[]; configs: BookConfig[]; notes: BookNote[] }> {
    this.syncStatus.syncInProgress = true;

    try {
      const books: Book[] = [];
      const configs: BookConfig[] = [];
      const notes: BookNote[] = [];

      // 拉取书籍文件
      const bookFiles = await this.client.listDirectory('/books');
      this.syncStatus.totalFiles = bookFiles.length;
      this.syncStatus.filesSynced = 0;

      for (const file of bookFiles) {
        if (!file.isDirectory && file.name.endsWith('.json')) {
          const blob = await this.client.downloadFile(file.path, onProgress);
          const bookData = JSON.parse(await blob.text()) as Book;
          books.push(bookData);
        }
        this.syncStatus.filesSynced++;
      }

      // 拉取配置
      const configFiles = await this.client.listDirectory('/configs');
      this.syncStatus.totalFiles += configFiles.length;

      for (const file of configFiles) {
        if (!file.isDirectory && file.name.endsWith('.json')) {
          const blob = await this.client.downloadFile(file.path, onProgress);
          const configData = JSON.parse(await blob.text()) as BookConfig;
          configs.push(configData);
        }
        this.syncStatus.filesSynced++;
      }

      // 拉取笔记
      const noteFiles = await this.client.listDirectory('/notes');
      this.syncStatus.totalFiles += noteFiles.length;

      for (const file of noteFiles) {
        if (!file.isDirectory && file.name.endsWith('.json')) {
          const blob = await this.client.downloadFile(file.path, onProgress);
          const noteData = JSON.parse(await blob.text()) as BookNote;
          notes.push(noteData);
        }
        this.syncStatus.filesSynced++;
      }

      this.syncStatus.lastSyncAt = Date.now();
      this.syncStatus.lastSyncError = undefined;

      return { books, configs, notes };
    } catch (error) {
      this.syncStatus.lastSyncError = error instanceof Error ? error.message : 'Pull failed';
      throw error;
    } finally {
      this.syncStatus.syncInProgress = false;
    }
  }

  /**
   * 获取同步状态
   */
  getSyncStatus(): WebDAVSyncStatus {
    return { ...this.syncStatus };
  }

  /**
   * 检测同步冲突
   */
  async detectConflicts(
    localBooks: Book[],
    localConfigs: BookConfig[],
    localNotes: BookNote[]
  ): Promise<WebDAVSyncItem[]> {
    const conflicts: WebDAVSyncItem[] = [];

    try {
      // 获取远程数据
      const remoteData = await this.pullBooksData();

      // 检测书籍冲突
      for (const localBook of localBooks) {
        const remoteBook = remoteData.books.find(b => b.id === localBook.id);
        if (remoteBook) {
          const localModified = new Date(localBook.updated_at || 0);
          const remoteModified = new Date(remoteBook.updated_at || 0);

          if (localModified.getTime() !== remoteModified.getTime()) {
            conflicts.push({
              localPath: `/books/${localBook.id}.json`,
              remotePath: `/books/${localBook.id}.json`,
              operation: 'conflict',
              size: JSON.stringify(localBook).length,
              modified: localModified,
              conflictResolution: 'manual'
            });
          }
        }
      }

      // 检测配置冲突
      for (const localConfig of localConfigs) {
        const remoteConfig = remoteData.configs.find(c => c.bookKey === localConfig.bookKey);
        if (remoteConfig) {
          const localModified = new Date(localConfig.updated_at || 0);
          const remoteModified = new Date(remoteConfig.updated_at || 0);

          if (localModified.getTime() !== remoteModified.getTime()) {
            conflicts.push({
              localPath: `/configs/${localConfig.bookKey}.json`,
              remotePath: `/configs/${localConfig.bookKey}.json`,
              operation: 'conflict',
              size: JSON.stringify(localConfig).length,
              modified: localModified,
              conflictResolution: 'manual'
            });
          }
        }
      }

      // 检测笔记冲突
      for (const localNote of localNotes) {
        const remoteNote = remoteData.notes.find(n => n.id === localNote.id);
        if (remoteNote) {
          const localModified = new Date(localNote.updated_at || 0);
          const remoteModified = new Date(remoteNote.updated_at || 0);

          if (localModified.getTime() !== remoteModified.getTime()) {
            conflicts.push({
              localPath: `/notes/${localNote.id}.json`,
              remotePath: `/notes/${localNote.id}.json`,
              operation: 'conflict',
              size: JSON.stringify(localNote).length,
              modified: localModified,
              conflictResolution: 'manual'
            });
          }
        }
      }

    } catch (error) {
      console.error('Error detecting conflicts:', error);
    }

    return conflicts;
  }

  /**
   * 解决冲突
   */
  async resolveConflict(
    conflict: WebDAVSyncItem,
    resolution: 'local' | 'remote' | 'manual',
    manualData?: any
  ): Promise<void> {
    if (resolution === 'local') {
      // 使用本地版本覆盖远程
      // 这里需要根据冲突类型实现具体的覆盖逻辑
      await this.uploadLocalVersion(conflict.localPath, manualData);
    } else if (resolution === 'remote') {
      // 使用远程版本覆盖本地
      // 这里需要根据冲突类型实现具体的覆盖逻辑
      await this.downloadRemoteVersion(conflict.remotePath);
    }
    // 'manual' 需要用户手动处理，这里不做自动处理
  }

  private async ensureBaseDirectories(): Promise<void> {
    const directories = ['/books', '/configs', '/notes'];

    for (const dir of directories) {
      try {
        await this.client.createDirectory(dir);
      } catch (error) {
        // 目录可能已存在，忽略创建错误
        console.log(`Directory ${dir} may already exist`);
      }
    }
  }

  private async syncBook(book: Book, onProgress?: (progress: WebDAVSyncProgress) => void): Promise<void> {
    const bookJson = JSON.stringify(book, null, 2);
    const blob = new Blob([bookJson], { type: 'application/json' });

    await this.client.uploadFile(
      `/books/${book.id}.json`,
      `/books/${book.id}.json`,
      blob,
      onProgress
    );
  }

  private async syncBookConfig(config: BookConfig, onProgress?: (progress: WebDAVSyncProgress) => void): Promise<void> {
    const configJson = JSON.stringify(config, null, 2);
    const blob = new Blob([configJson], { type: 'application/json' });

    await this.client.uploadFile(
      `/configs/${config.bookKey}.json`,
      `/configs/${config.bookKey}.json`,
      blob,
      onProgress
    );
  }

  private async syncBookNote(note: BookNote, onProgress?: (progress: WebDAVSyncProgress) => void): Promise<void> {
    const noteJson = JSON.stringify(note, null, 2);
    const blob = new Blob([noteJson], { type: 'application/json' });

    await this.client.uploadFile(
      `/notes/${note.id}.json`,
      `/notes/${note.id}.json`,
      blob,
      onProgress
    );
  }

  private async uploadLocalVersion(path: string, data: any): Promise<void> {
    const jsonData = JSON.stringify(data, null, 2);
    const blob = new Blob([jsonData], { type: 'application/json' });
    await this.client.uploadFile(path, path, blob);
  }

  private async downloadRemoteVersion(path: string): Promise<any> {
    const blob = await this.client.downloadFile(path);
    return JSON.parse(await blob.text());
  }
}