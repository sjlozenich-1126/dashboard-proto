/**
 * Minimal Hono API server for Nexus integrations.
 *
 * Run:  cd server && npm install && npm run dev
 * Deploy: Vercel serverless, Railway, Fly.io, etc.
 */
import { Hono } from 'hono'
import { cors } from 'hono/cors'
import {
  connectGoogleDrive,
  handleGoogleDriveCallback,
  listDriveFiles,
  searchDrive,
  readDriveFile,
  disconnectGoogleDrive,
} from './routes/integrations'

const app = new Hono()

app.use(
  '*',
  cors({
    origin: [
      'http://localhost:5173',
      process.env.FRONTEND_URL ?? '',
    ].filter(Boolean),
    credentials: true,
  })
)

app.get('/health', (c) => c.json({ ok: true }))

// ── Google Drive OAuth ───────────────────────────────────────────────────────

app.get('/integrations/google_drive/connect', async (c) => {
  const workspaceId = c.req.query('workspace_id')
  if (!workspaceId) return c.json({ error: 'workspace_id required' }, 400)
  try {
    const url = await connectGoogleDrive(workspaceId)
    return c.redirect(url)
  } catch (e) {
    return c.json({ error: (e as Error).message }, 500)
  }
})

app.get('/integrations/google_drive/callback', async (c) => {
  const code = c.req.query('code')
  const state = c.req.query('state')
  if (!code || !state) return c.json({ error: 'code and state required' }, 400)
  try {
    const { redirectUrl } = await handleGoogleDriveCallback(code, state)
    return c.redirect(redirectUrl)
  } catch (e) {
    console.error(e)
    const frontend = process.env.FRONTEND_URL ?? 'http://localhost:5173'
    return c.redirect(`${frontend}/?integration=google_drive&status=error`)
  }
})

app.get('/integrations/google_drive/files', async (c) => {
  const workspaceId = c.req.query('workspace_id')
  const folderId = c.req.query('folder_id') ?? undefined
  if (!workspaceId) return c.json({ error: 'workspace_id required' }, 400)
  try {
    const result = await listDriveFiles(workspaceId, folderId)
    return c.json(result)
  } catch (e) {
    return c.json({ error: (e as Error).message }, 500)
  }
})

app.get('/integrations/google_drive/search', async (c) => {
  const workspaceId = c.req.query('workspace_id')
  const q = c.req.query('q')
  if (!workspaceId || !q) return c.json({ error: 'workspace_id and q required' }, 400)
  try {
    const files = await searchDrive(workspaceId, q)
    return c.json({ files })
  } catch (e) {
    return c.json({ error: (e as Error).message }, 500)
  }
})

app.get('/integrations/google_drive/files/:fileId', async (c) => {
  const workspaceId = c.req.query('workspace_id')
  const fileId = c.req.param('fileId')
  if (!workspaceId) return c.json({ error: 'workspace_id required' }, 400)
  try {
    const file = await readDriveFile(workspaceId, fileId)
    return c.json(file)
  } catch (e) {
    return c.json({ error: (e as Error).message }, 500)
  }
})

app.delete('/integrations/google_drive', async (c) => {
  const workspaceId = c.req.query('workspace_id')
  if (!workspaceId) return c.json({ error: 'workspace_id required' }, 400)
  try {
    await disconnectGoogleDrive(workspaceId)
    return c.json({ ok: true })
  } catch (e) {
    return c.json({ error: (e as Error).message }, 500)
  }
})

const port = Number(process.env.PORT ?? 8787)
console.log(`Nexus API listening on :${port}`)

export default app

// For Node runtime:
if (import.meta.url === `file://${process.argv[1]}`) {
  const { serve } = await import('@hono/node-server')
  serve({ fetch: app.fetch, port })
}
