import { google } from 'googleapis';
import crypto from 'crypto';

export interface FileMeta {
  id: string;
  name: string;
  mimeType: string;
  webViewLink?: string;
}

export interface Integration {
  provider: string;
  getAuthUrl(workspaceId: string, redirectUri: string): string;
  handleCallback(code: string, state: string): Promise<{ accessToken: string; refreshToken: string }>;
  listFiles(accessToken: string, query?: string): Promise<FileMeta[]>;
  readFile(accessToken: string, fileId: string): Promise<{ content: string; mimeType: string }>;
}

const ENCRYPTION_KEY = Buffer.from(process.env.ENCRYPTION_KEY_32_BYTES!, 'hex'); // 32 bytes (256-bit)
const ALGORITHM = 'aes-256-gcm';

export class EncryptionService {
  static encrypt(data: string): string {
    const iv = crypto.randomBytes(12);
    const cipher = crypto.createCipheriv(ALGORITHM, ENCRYPTION_KEY, iv);
    let encrypted = cipher.update(data, 'utf8', 'hex');
    encrypted += cipher.final('hex');
    const authTag = cipher.getAuthTag().toString('hex');
    return `${iv.toString('hex')}:${authTag}:${encrypted}`;
  }

  static decrypt(ciphertext: string): string {
    const [ivHex, authTagHex, encryptedText] = ciphertext.split(':');
    const iv = Buffer.from(ivHex, 'hex');
    const authTag = Buffer.from(authTagHex, 'hex');
    const decipher = crypto.createDecipheriv(ALGORITHM, ENCRYPTION_KEY, iv);
    decipher.setAuthTag(authTag);
    let decrypted = decipher.update(encryptedText, 'hex', 'utf8');
    decrypted += decipher.final('utf8');
    return decrypted;
  }
}

export class GoogleDriveIntegration implements Integration {
  provider = 'google_drive';

  private getOAuth2Client(redirectUri?: string) {
    return new google.auth.OAuth2(
      process.env.GOOGLE_CLIENT_ID,
      process.env.GOOGLE_CLIENT_SECRET,
      redirectUri
    );
  }

  getAuthUrl(workspaceId: string, redirectUri: string): string {
    const oauth2Client = this.getOAuth2Client(redirectUri);
    return oauth2Client.generateAuthUrl({
      access_type: 'offline',
      prompt: 'consent',
      scope: [
        'https://www.googleapis.com/auth/drive.readonly',
        'https://www.googleapis.com/auth/drive.metadata.readonly',
      ],
      state: workspaceId,
    });
  }

  async handleCallback(code: string, redirectUri: string) {
    const oauth2Client = this.getOAuth2Client(redirectUri);
    const { tokens } = await oauth2Client.getToken(code);
    return {
      accessToken: tokens.access_token!,
      refreshToken: tokens.refresh_token!,
    };
  }

  async listFiles(accessToken: string, query: string = ''): Promise<FileMeta[]> {
    const oauth2Client = this.getOAuth2Client();
    oauth2Client.setCredentials({ access_token: accessToken });
    const drive = google.drive({ version: 'v3', auth: oauth2Client });

    const q = query ? `name contains '${query}' and trashed = false` : 'trashed = false';
    const response = await drive.files.list({
      q,
      pageSize: 20,
      fields: 'files(id, name, mimeType, webViewLink)',
    });

    return (response.data.files || []).map((file) => ({
      id: file.id!,
      name: file.name!,
      mimeType: file.mimeType!,
      webViewLink: file.webViewLink || undefined,
    }));
  }

  async readFile(accessToken: string, fileId: string): Promise<{ content: string; mimeType: string }> {
    const oauth2Client = this.getOAuth2Client();
    oauth2Client.setCredentials({ access_token: accessToken });
    const drive = google.drive({ version: 'v3', auth: oauth2Client });

    const meta = await drive.files.get({ fileId, fields: 'mimeType, name' });
    const mimeType = meta.data.mimeType || 'text/plain';

    if (mimeType === 'application/vnd.google-apps.document') {
      const exportRes = await drive.files.export({
        fileId,
        mimeType: 'text/plain',
      });
      return { content: String(exportRes.data), mimeType: 'text/plain' };
    }

    const res = await drive.files.get({ fileId, alt: 'media' }, { responseType: 'text' });
    return { content: String(res.data), mimeType };
  }
}