export type FileMeta = {
  id: string
  name: string
  mimeType: string
  modifiedTime?: string
  size?: string
  webViewLink?: string
  parents?: string[]
  isFolder: boolean
}

export type IntegrationStatus = 'connected' | 'disconnected' | 'error' | 'pending'

/**
 * Common interface every integration adapter implements.
 * The AI agent and the Integrations panel both call these methods.
 */
export interface Integration {
  readonly provider: string

  /** Build the OAuth authorization URL the user is redirected to */
  getAuthUrl(state: string): string

  /** Exchange authorization code for tokens and return them (caller encrypts + stores) */
  exchangeCode(code: string): Promise<{
    accessToken: string
    refreshToken?: string
    expiresAt?: Date
    scopes: string[]
    accountId?: string
    metadata?: Record<string, unknown>
  }>

  /** Refresh an expired access token */
  refreshAccessToken(refreshToken: string): Promise<{
    accessToken: string
    expiresAt?: Date
  }>

  // ── Capability methods (optional per provider) ───────────────────────────
  listFiles?(accessToken: string, opts?: { folderId?: string; pageToken?: string }): Promise<{
    files: FileMeta[]
    nextPageToken?: string
  }>

  search?(accessToken: string, query: string): Promise<FileMeta[]>

  readFile?(accessToken: string, fileId: string): Promise<{
    content: string
    mimeType: string
    name: string
  }>
}
