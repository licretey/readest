import { WebDAVConfig, WebDAVFileInfo, WebDAVCredentials, WebDAVConnectionTestResult, WebDAVSyncProgress } from '@/types/webdav';

/**
 * WebDAV 客户端实现
 * 支持基本的 WebDAV 操作：列表、上传、下载、删除、创建目录等
 */
export class WebDAVClient {
  private config: WebDAVConfig;
  private baseHeaders: Headers;

  constructor(config: WebDAVConfig) {
    this.config = config;
    this.baseHeaders = new Headers({
      'Authorization': 'Basic ' + btoa(`${config.username}:${config.password}`),
      'Content-Type': 'application/xml',
    });
  }

  /**
   * 测试 WebDAV 连接
   */
  async testConnection(): Promise<WebDAVConnectionTestResult> {
    try {
      const response = await this.request('OPTIONS', '');

      if (!response.ok) {
        return {
          success: false,
          error: `Server returned ${response.status}: ${response.statusText}`
        };
      }

      const capabilities = response.headers.get('DAV')?.split(',') || [];

      return {
        success: true,
        serverInfo: {
          capabilities,
          supportsRange: capabilities.includes('2') || capabilities.includes('3'),
          supportsEtag: response.headers.has('ETag'),
        }
      };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Connection failed'
      };
    }
  }

  /**
   * 列出目录内容
   */
  async listDirectory(path: string = '/'): Promise<WebDAVFileInfo[]> {
    const response = await this.request('PROPFIND', path, {
      headers: {
        'Depth': '1'
      }
    });

    if (!response.ok) {
      throw new Error(`Failed to list directory: ${response.status} ${response.statusText}`);
    }

    const text = await response.text();
    return this.parsePropfindResponse(text);
  }

  /**
   * 上传文件
   */
  async uploadFile(
    localPath: string,
    remotePath: string,
    content: Blob | ArrayBuffer,
    onProgress?: (progress: WebDAVSyncProgress) => void
  ): Promise<void> {
    const headers = new Headers(this.baseHeaders);
    headers.set('Content-Type', 'application/octet-stream');

    const response = await this.request('PUT', remotePath, {
      headers,
      body: content
    });

    if (!response.ok) {
      throw new Error(`Failed to upload file: ${response.status} ${response.statusText}`);
    }
  }

  /**
   * 下载文件
   */
  async downloadFile(
    remotePath: string,
    onProgress?: (progress: WebDAVSyncProgress) => void
  ): Promise<Blob> {
    const response = await this.request('GET', remotePath);

    if (!response.ok) {
      throw new Error(`Failed to download file: ${response.status} ${response.statusText}`);
    }

    return await response.blob();
  }

  /**
   * 删除文件或目录
   */
  async delete(path: string): Promise<void> {
    const response = await this.request('DELETE', path);

    if (!response.ok) {
      throw new Error(`Failed to delete: ${response.status} ${response.statusText}`);
    }
  }

  /**
   * 创建目录
   */
  async createDirectory(path: string): Promise<void> {
    const response = await this.request('MKCOL', path);

    if (!response.ok) {
      throw new Error(`Failed to create directory: ${response.status} ${response.statusText}`);
    }
  }

  /**
   * 检查文件是否存在
   */
  async exists(path: string): Promise<boolean> {
    const response = await this.request('HEAD', path);
    return response.ok;
  }

  /**
   * 获取文件信息
   */
  async getFileInfo(path: string): Promise<WebDAVFileInfo | null> {
    const response = await this.request('PROPFIND', path, {
      headers: {
        'Depth': '0'
      }
    });

    if (!response.ok) {
      return null;
    }

    const text = await response.text();
    const files = this.parsePropfindResponse(text);
    return files[0] || null;
  }

  /**
   * 发送 WebDAV 请求
   */
  private async request(
    method: string,
    path: string,
    options: RequestInit = {}
  ): Promise<Response> {
    const url = new URL(path, this.config.serverUrl);

    const requestOptions: RequestInit = {
      method,
      headers: this.baseHeaders,
      ...options,
    };

    // 合并 headers
    if (options.headers) {
      const additionalHeaders = new Headers(options.headers);
      additionalHeaders.forEach((value, key) => {
        requestOptions.headers?.set(key, value);
      });
    }

    return fetch(url.toString(), requestOptions);
  }

  /**
   * 解析 PROPFIND 响应
   */
  private parsePropfindResponse(xmlText: string): WebDAVFileInfo[] {
    const parser = new DOMParser();
    const xmlDoc = parser.parseFromString(xmlText, 'text/xml');

    const responses = xmlDoc.getElementsByTagName('d:response');
    const files: WebDAVFileInfo[] = [];

    for (let i = 0; i < responses.length; i++) {
      const response = responses[i];
      const href = response.getElementsByTagName('d:href')[0]?.textContent;

      if (!href) continue;

      // 解析文件信息
      const displayName = response.getElementsByTagName('d:displayname')[0]?.textContent || '';
      const contentType = response.getElementsByTagName('d:getcontenttype')[0]?.textContent || '';
      const contentLength = response.getElementsByTagName('d:getcontentlength')[0]?.textContent;
      const lastModified = response.getElementsByTagName('d:getlastmodified')[0]?.textContent;
      const etag = response.getElementsByTagName('d:getetag')[0]?.textContent;

      const isCollection = response.getElementsByTagName('d:resourcetype')[0]?.getElementsByTagName('d:collection').length > 0;

      files.push({
        name: displayName,
        path: href,
        size: contentLength ? parseInt(contentLength) : 0,
        modified: lastModified ? new Date(lastModified) : new Date(),
        isDirectory: isCollection,
        etag: etag ? etag.replace(/"/g, '') : undefined
      });
    }

    return files;
  }
}

/**
 * WebDAV 认证管理器
 * 处理 WebDAV 认证和会话管理
 */
export class WebDAVAuthManager {
  private static instance: WebDAVAuthManager;
  private credentials: Map<string, WebDAVCredentials> = new Map();

  static getInstance(): WebDAVAuthManager {
    if (!WebDAVAuthManager.instance) {
      WebDAVAuthManager.instance = new WebDAVAuthManager();
    }
    return WebDAVAuthManager.instance;
  }

  /**
   * 保存 WebDAV 凭据
   */
  saveCredentials(serverUrl: string, credentials: WebDAVCredentials): void {
    // 在实际应用中，这里应该使用安全的存储方式
    // 例如使用浏览器的加密存储或系统密钥链
    const key = this.generateKey(serverUrl, credentials.username);
    this.credentials.set(key, credentials);

    // 同时保存到 localStorage（仅用于演示，生产环境需要更安全的存储）
    localStorage.setItem(key, JSON.stringify(credentials));
  }

  /**
   * 获取 WebDAV 凭据
   */
  getCredentials(serverUrl: string, username: string): WebDAVCredentials | null {
    const key = this.generateKey(serverUrl, username);

    // 先从内存中获取
    const fromMemory = this.credentials.get(key);
    if (fromMemory) return fromMemory;

    // 从 localStorage 获取
    const fromStorage = localStorage.getItem(key);
    if (fromStorage) {
      const credentials = JSON.parse(fromStorage);
      this.credentials.set(key, credentials);
      return credentials;
    }

    return null;
  }

  /**
   * 删除 WebDAV 凭据
   */
  deleteCredentials(serverUrl: string, username: string): void {
    const key = this.generateKey(serverUrl, username);
    this.credentials.delete(key);
    localStorage.removeItem(key);
  }

  /**
   * 验证 WebDAV 凭据
   */
  async validateCredentials(credentials: WebDAVCredentials): Promise<boolean> {
    try {
      const client = new WebDAVClient({
        ...credentials,
        enabled: true,
        basePath: '/',
        syncEnabled: false,
        autoSync: false
      });

      const result = await client.testConnection();
      return result.success;
    } catch {
      return false;
    }
  }

  private generateKey(serverUrl: string, username: string): string {
    return `webdav_${btoa(serverUrl)}_${btoa(username)}`;
  }
}