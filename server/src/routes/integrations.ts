/**
 * Integration routes (Google Drive OAuth + file ops).
 *
 * Wire these into your Hono / Express / Fastify app.
 * Example (Hono):
 *   app.route('/integrations', integrationsRoutes)
 *
 * Env required:
 *   GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, GOOGLE_REDIRECT_URI
 *   TOKEN_ENCRYPTION_KEY
 *   SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY
 *   FRONTEND_URL  (e.g. https://dashboard-proto-beta.vercel.app)
 */
import { createClient } from '@supabase/supabase-js'
import { encrypt, decrypt } from '../lib/crypto'
import { googleDrive } from '../integrations/googleDrive'

function supabaseAdmin() {
  return createClient(
    process.env.SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY! // bypasses RLS — only use on server
  )
}

/** Encode workspace_id into OAuth state (add CSRF nonce in production) */
function encodeState(workspaceId: string): string {
  return Buffer.from(JSON.stringify({ workspaceId, ts: Date.now() })).toString('base64url')
}

function decodeState(state: string): { workspaceId: string } {
  return JSON.parse(Buffer.from(state, 'base64url').toString('utf8'))
}

/**
 * GET /integrations/google_drive/connect?workspace_id=...
 * Redirects user to Google consent screen.
 */
export async function connectGoogleDrive(workspaceId: string): Promise<string> {
  if (!workspaceId) throw new Error('workspace_id required')
  const state = encodeState(workspaceId)
  return googleDrive.getAuthUrl(state)
}

/**
 * GET /integrations/google_drive/callback?code=...&state=...
 * Exchanges code, encrypts tokens, upserts integrations row, redirects to frontend.
 */
export async function handleGoogleDriveCallback(
  code: string,
  state: string
): Promise<{ redirectUrl: string }> {
  const { workspaceId } = decodeState(state)
  const tokens = await googleDrive.exchangeCode(code)

  const db = supabaseAdmin()
  const { error } = await db.from('integrations').upsert(
    {
      workspace_id: workspaceId,
      provider: 'google_drive',
      status: 'connected',
      access_token_enc: encrypt(tokens.accessToken),
      refresh_token_enc: tokens.refreshToken
        ? encrypt(tokens.refreshToken)
        : null,
      token_expires_at: tokens.expiresAt?.toISOString() ?? null,
      scopes: tokens.scopes,
      provider_account_id: tokens.accountId ?? null,
      provider_metadata: tokens.metadata ?? {},
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'workspace_id,provider' }
  )

  if (error) throw new Error(`Failed to save integration: ${error.message}`)

  const frontend = process.env.FRONTEND_URL ?? 'http://localhost:5173'
  return {
    redirectUrl: `${frontend}/?integration=google_drive&status=connected`,
  }
}

/**
 * Load a valid access token for a workspace, refreshing if needed.
 */
export async function getValidAccessToken(workspaceId: string): Promise<string> {
  const db = supabaseAdmin()
  const { data, error } = await db
    .from('integrations')
    .select('*')
    .eq('workspace_id', workspaceId)
    .eq('provider', 'google_drive')
    .single()

  if (error || !data) throw new Error('Google Drive not connected')
  if (!data.access_token_enc) throw new Error('Missing access token')

  const expiresAt = data.token_expires_at
    ? new Date(data.token_expires_at).getTime()
    : 0
  const needsRefresh = Date.now() > expiresAt - 60_000 // 1 min buffer

  if (!needsRefresh) {
    return decrypt(data.access_token_enc)
  }

  if (!data.refresh_token_enc) {
    throw new Error('Access token expired and no refresh token')
  }

  const refreshed = await googleDrive.refreshAccessToken(
    decrypt(data.refresh_token_enc)
  )

  await db
    .from('integrations')
    .update({
      access_token_enc: encrypt(refreshed.accessToken),
      token_expires_at: refreshed.expiresAt?.toISOString() ?? null,
      updated_at: new Date().toISOString(),
    })
    .eq('id', data.id)

  return refreshed.accessToken
}

/** GET /integrations/google_drive/files?workspace_id=...&folder_id=... */
export async function listDriveFiles(
  workspaceId: string,
  folderId?: string
) {
  const token = await getValidAccessToken(workspaceId)
  return googleDrive.listFiles!(token, { folderId })
}

/** GET /integrations/google_drive/search?workspace_id=...&q=... */
export async function searchDrive(workspaceId: string, query: string) {
  const token = await getValidAccessToken(workspaceId)
  return googleDrive.search!(token, query)
}

/** GET /integrations/google_drive/files/:fileId?workspace_id=... */
export async function readDriveFile(workspaceId: string, fileId: string) {
  const token = await getValidAccessToken(workspaceId)
  return googleDrive.readFile!(token, fileId)
}

/** DELETE /integrations/google_drive?workspace_id=... */
export async function disconnectGoogleDrive(workspaceId: string) {
  const db = supabaseAdmin()
  const { error } = await db
    .from('integrations')
    .update({
      status: 'disconnected',
      access_token_enc: null,
      refresh_token_enc: null,
      token_expires_at: null,
      updated_at: new Date().toISOString(),
    })
    .eq('workspace_id', workspaceId)
    .eq('provider', 'google_drive')

  if (error) throw new Error(error.message)
}
