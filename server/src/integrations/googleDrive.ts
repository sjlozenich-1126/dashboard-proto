import type { FileMeta, Integration } from './types'

const GOOGLE_AUTH = 'https://accounts.google.com/o/oauth2/v2/auth'
const GOOGLE_TOKEN = 'https://oauth2.googleapis.com/token'
const DRIVE_API = 'https://www.googleapis.com/drive/v3'

/** Scopes — keep minimal. drive.file = only files the app creates/opens. */
const SCOPES = [
  'https://www.googleapis.com/auth/drive.readonly', // list + read (tighten later if needed)
  'https://www.googleapis.com/auth/userinfo.email',
].join(' ')

function requireEnv(name: string): string {
  const v = process.env[name]
  if (!v) throw new Error(`${name} is not set`)
  return v
}

export class GoogleDriveIntegration implements Integration {
  readonly provider = 'google_drive'

  private clientId = () => requireEnv('GOOGLE_CLIENT_ID')
  private clientSecret = () => requireEnv('GOOGLE_CLIENT_SECRET')
  private redirectUri = () => requireEnv('GOOGLE_REDIRECT_URI') // e.g. https://api.yourapp.com/integrations/google_drive/callback

  getAuthUrl(state: string): string {
    const params = new URLSearchParams({
      client_id: this.clientId(),
      redirect_uri: this.redirectUri(),
      response_type: 'code',
      scope: SCOPES,
      access_type: 'offline',   // get refresh_token
      prompt: 'consent',        // force consent so refresh_token is always returned
      state,
    })
    return `${GOOGLE_AUTH}?${params.toString()}`
  }

  async exchangeCode(code: string) {
    const body = new URLSearchParams({
      code,
      client_id: this.clientId(),
      client_secret: this.clientSecret(),
      redirect_uri: this.redirectUri(),
      grant_type: 'authorization_code',
    })

    const res = await fetch(GOOGLE_TOKEN, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body,
    })

    if (!res.ok) {
      const err = await res.text()
      throw new Error(`Google token exchange failed: ${res.status} ${err}`)
    }

    const data = (await res.json()) as {
      access_token: string
      refresh_token?: string
      expires_in?: number
      scope?: string
      id_token?: string
    }

    // Optionally fetch account email
    let accountId: string | undefined
    try {
      const me = await fetch('https://www.googleapis.com/oauth2/v2/userinfo', {
        headers: { Authorization: `Bearer ${data.access_token}` },
      })
      if (me.ok) {
        const profile = (await me.json()) as { email?: string }
        accountId = profile.email
      }
    } catch {
      // non-fatal
    }

    return {
      accessToken: data.access_token,
      refreshToken: data.refresh_token,
      expiresAt: data.expires_in
        ? new Date(Date.now() + data.expires_in * 1000)
        : undefined,
      scopes: (data.scope ?? SCOPES).split(' '),
      accountId,
      metadata: {},
    }
  }

  async refreshAccessToken(refreshToken: string) {
    const body = new URLSearchParams({
      client_id: this.clientId(),
      client_secret: this.clientSecret(),
      refresh_token: refreshToken,
      grant_type: 'refresh_token',
    })

    const res = await fetch(GOOGLE_TOKEN, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body,
    })

    if (!res.ok) {
      const err = await res.text()
      throw new Error(`Google token refresh failed: ${res.status} ${err}`)
    }

    const data = (await res.json()) as {
      access_token: string
      expires_in?: number
    }

    return {
      accessToken: data.access_token,
      expiresAt: data.expires_in
        ? new Date(Date.now() + data.expires_in * 1000)
        : undefined,
    }
  }

  async listFiles(
    accessToken: string,
    opts: { folderId?: string; pageToken?: string } = {}
  ) {
    const q = opts.folderId
      ? `'${opts.folderId}' in parents and trashed = false`
      : `'root' in parents and trashed = false`

    const params = new URLSearchParams({
      q,
      pageSize: '50',
      fields: 'nextPageToken, files(id, name, mimeType, modifiedTime, size, webViewLink, parents)',
      orderBy: 'folder,name',
    })
    if (opts.pageToken) params.set('pageToken', opts.pageToken)

    const res = await fetch(`${DRIVE_API}/files?${params}`, {
      headers: { Authorization: `Bearer ${accessToken}` },
    })

    if (!res.ok) {
      const err = await res.text()
      throw new Error(`Drive listFiles failed: ${res.status} ${err}`)
    }

    const data = (await res.json()) as {
      files?: Array<{
        id: string
        name: string
        mimeType: string
        modifiedTime?: string
        size?: string
        webViewLink?: string
        parents?: string[]
      }>
      nextPageToken?: string
    }

    const files: FileMeta[] = (data.files ?? []).map((f) => ({
      id: f.id,
      name: f.name,
      mimeType: f.mimeType,
      modifiedTime: f.modifiedTime,
      size: f.size,
      webViewLink: f.webViewLink,
      parents: f.parents,
      isFolder: f.mimeType === 'application/vnd.google-apps.folder',
    }))

    return { files, nextPageToken: data.nextPageToken }
  }

  async search(accessToken: string, query: string): Promise<FileMeta[]> {
    // Escape single quotes in query for Drive query language
    const safe = query.replace(/'/g, "\\'")
    const params = new URLSearchParams({
      q: `fullText contains '${safe}' and trashed = false`,
      pageSize: '25',
      fields: 'files(id, name, mimeType, modifiedTime, size, webViewLink, parents)',
    })

    const res = await fetch(`${DRIVE_API}/files?${params}`, {
      headers: { Authorization: `Bearer ${accessToken}` },
    })

    if (!res.ok) {
      const err = await res.text()
      throw new Error(`Drive search failed: ${res.status} ${err}`)
    }

    const data = (await res.json()) as {
      files?: Array<{
        id: string
        name: string
        mimeType: string
        modifiedTime?: string
        size?: string
        webViewLink?: string
        parents?: string[]
      }>
    }

    return (data.files ?? []).map((f) => ({
      id: f.id,
      name: f.name,
      mimeType: f.mimeType,
      modifiedTime: f.modifiedTime,
      size: f.size,
      webViewLink: f.webViewLink,
      parents: f.parents,
      isFolder: f.mimeType === 'application/vnd.google-apps.folder',
    }))
  }

  async readFile(accessToken: string, fileId: string) {
    // 1. Metadata
    const metaRes = await fetch(
      `${DRIVE_API}/files/${fileId}?fields=id,name,mimeType`,
      { headers: { Authorization: `Bearer ${accessToken}` } }
    )
    if (!metaRes.ok) {
      throw new Error(`Drive get metadata failed: ${metaRes.status}`)
    }
    const meta = (await metaRes.json()) as {
      id: string
      name: string
      mimeType: string
    }

    // 2. Content — Google Docs need export; binary/text use alt=media
    const googleApps: Record<string, string> = {
      'application/vnd.google-apps.document': 'text/plain',
      'application/vnd.google-apps.spreadsheet': 'text/csv',
      'application/vnd.google-apps.presentation': 'text/plain',
    }

    let content: string
    const exportMime = googleApps[meta.mimeType]

    if (exportMime) {
      const exp = await fetch(
        `${DRIVE_API}/files/${fileId}/export?mimeType=${encodeURIComponent(exportMime)}`,
        { headers: { Authorization: `Bearer ${accessToken}` } }
      )
      if (!exp.ok) throw new Error(`Drive export failed: ${exp.status}`)
      content = await exp.text()
    } else {
      const raw = await fetch(`${DRIVE_API}/files/${fileId}?alt=media`, {
        headers: { Authorization: `Bearer ${accessToken}` },
      })
      if (!raw.ok) throw new Error(`Drive download failed: ${raw.status}`)
      // For binary files you may want base64; for text this is fine
      content = await raw.text()
    }

    return {
      content,
      mimeType: exportMime ?? meta.mimeType,
      name: meta.name,
    }
  }
}

/** Singleton for route handlers */
export const googleDrive = new GoogleDriveIntegration()
