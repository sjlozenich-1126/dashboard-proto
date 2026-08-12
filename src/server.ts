import express, { Request, Response, Router } from 'express';
import cors from 'cors';
import { createClient } from '@supabase/supabase-js';
import { GoogleDriveIntegration, EncryptionService } from './integrations/googleDrive';
import { handleAgentChat } from './agent/orchestrator';

const app = express();
app.use(cors({ origin: process.env.FRONTEND_URL || 'http://localhost:5173', credentials: true }));
app.use(express.json());

const supabase = createClient(
  process.env.SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

const googleDrive = new GoogleDriveIntegration();
const router = Router();

// =============================================================================
// 1. OAUTH & INTEGRATION ENDPOINTS
// =============================================================================

/**
 * GET /api/integrations/google-drive/auth-url
 * Generates the Google OAuth authorization URL.
 */
router.get('/integrations/google-drive/auth-url', (req: Request, res: Response) => {
  const { workspaceId } = req.query;
  if (!workspaceId || typeof workspaceId !== 'string') {
    return res.status(400).json({ error: 'workspaceId query parameter is required' });
  }

  const redirectUri = `${process.env.BACKEND_URL || 'http://localhost:3000'}/api/integrations/google-drive/callback`;
  const url = googleDrive.getAuthUrl(workspaceId, redirectUri);

  res.json({ url });
});

/**
 * GET /api/integrations/google-drive/callback
 * Handles the OAuth code redirect, exchanges it for tokens, encrypts, and persists them.
 */
router.get('/integrations/google-drive/callback', async (req: Request, res: Response) => {
  const { code, state: workspaceId } = req.query;

  if (!code || !workspaceId || typeof code !== 'string' || typeof workspaceId !== 'string') {
    return res.status(400).json({ error: 'Missing code or workspaceId state parameter' });
  }

  try {
    const redirectUri = `${process.env.BACKEND_URL || 'http://localhost:3000'}/api/integrations/google-drive/callback`;
    const tokens = await googleDrive.handleCallback(code, redirectUri);

    // Encrypt credentials before storing
    const encryptedCredentials = EncryptionService.encrypt(JSON.stringify(tokens));

    // Upsert integration status in database
    const { error } = await supabase
      .from('integrations')
      .upsert(
        {
          workspace_id: workspaceId,
          provider: 'google_drive',
          credentials_encrypted: encryptedCredentials,
          status: 'active',
          scopes: ['drive.readonly', 'drive.metadata.readonly'],
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'workspace_id,provider' }
      );

    if (error) throw error;

    // Redirect back to frontend dashboard panel
    res.redirect(`${process.env.FRONTEND_URL || 'http://localhost:5173'}/dashboard?integration=google_drive&status=success`);
  } catch (err: any) {
    console.error('OAuth Callback Error:', err);
    res.redirect(`${process.env.FRONTEND_URL || 'http://localhost:5173'}/dashboard?integration=google_drive&status=error&message=${encodeURIComponent(err.message)}`);
  }
});

/**
 * GET /api/workspaces/:workspaceId/integrations
 * Fetch current integration status for a workspace.
 */
router.get('/workspaces/:workspaceId/integrations', async (req: Request, res: Response) => {
  const { workspaceId } = req.params;

  const { data, error } = await supabase
    .from('integrations')
    .select('id, provider, status, scopes, updated_at')
    .eq('workspace_id', workspaceId);

  if (error) {
    return res.status(500).json({ error: error.message });
  }

  res.json({ integrations: data || [] });
});

/**
 * DELETE /api/workspaces/:workspaceId/integrations/:provider
 * Revoke/Disconnect an integration.
 */
router.delete('/workspaces/:workspaceId/integrations/:provider', async (req: Request, res: Response) => {
  const { workspaceId, provider } = req.params;

  const { error } = await supabase
    .from('integrations')
    .delete()
    .eq('workspace_id', workspaceId)
    .eq('provider', provider);

  if (error) {
    return res.status(500).json({ error: error.message });
  }

  res.json({ success: true, message: `Disconnected ${provider}` });
});

// =============================================================================
// 2. AI AGENT CHAT ENDPOINT
// =============================================================================

/**
 * POST /api/projects/:projectId/chat
 * Primary entrypoint for client chat messages.
 */
router.post('/projects/:projectId/chat', async (req: Request, res: Response) => {
  const { projectId } = req.params;
  const { workspaceId, message } = req.body;

  if (!workspaceId || !message) {
    return res.status(400).json({ error: 'workspaceId and message body parameters are required' });
  }

  try {
    const result = await handleAgentChat(
      { projectId, workspaceId },
      message
    );

    res.json(result);
  } catch (err: any) {
    console.error('Agent Orchestrator Error:', err);
    res.status(500).json({ error: err.message || 'Failed to process agent chat' });
  }
});

app.use('/api', router);

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Backend server running on http://localhost:${PORT}`);
});