import Anthropic from '@anthropic-ai/sdk';
import { createClient } from '@supabase/supabase-js';
import { GoogleDriveIntegration, EncryptionService } from '../integrations/googleDrive';

const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });
const supabase = createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!);

interface AgentContext {
  projectId: string;
  workspaceId: string;
}

export async function handleAgentChat(context: AgentContext, userMessage: string) {
  const { projectId, workspaceId } = context;

  // 1. Fetch available tools & workspace tokens
  const driveAdapter = new GoogleDriveIntegration();
  const { data: integrationRecord } = await supabase
    .from('integrations')
    .select('credentials_encrypted, status')
    .eq('workspace_id', workspaceId)
    .eq('provider', 'google_drive')
    .single();

  let driveToken: string | null = null;
  if (integrationRecord && integrationRecord.status === 'active') {
    const decrypted = JSON.parse(EncryptionService.decrypt(integrationRecord.credentials_encrypted));
    driveToken = decrypted.accessToken;
  }

  // 2. Define Anthropic Tool Definitions
  const tools: Anthropic.Tool[] = [
    {
      name: 'create_task',
      description: 'Create a new task in the project dashboard.',
      input_schema: {
        type: 'object',
        properties: {
          title: { type: 'string', description: 'Title of the task' },
          priority: { type: 'string', enum: ['low', 'medium', 'high', 'urgent'] },
        },
        required: ['title'],
      },
    },
  ];

  if (driveToken) {
    tools.push(
      {
        name: 'drive_search',
        description: 'Search for files in connected Google Drive.',
        input_schema: {
          type: 'object',
          properties: {
            query: { type: 'string', description: 'Search keywords' },
          },
          required: ['query'],
        },
      },
      {
        name: 'drive_read',
        description: 'Read the contents of a Google Drive file by ID.',
        input_schema: {
          type: 'object',
          properties: {
            fileId: { type: 'string', description: 'The Google Drive file ID' },
          },
          required: ['fileId'],
        },
      }
    );
  }

  // 3. Load conversation history
  const { data: dbMessages } = await supabase
    .from('messages')
    .select('role, content')
    .eq('project_id', projectId)
    .order('created_at', { ascending: true })
    .limit(20);

  const messages: Anthropic.MessageParam[] = (dbMessages || []).map((m) => ({
    role: m.role === 'assistant' ? 'assistant' : 'user',
    content: m.content,
  }));

  // Append new user message
  messages.push({ role: 'user', content: userMessage });
  await supabase.from('messages').insert({ project_id: projectId, role: 'user', content: userMessage });

  // 4. Autonomous Agent Tool Execution Loop
  let continuesLoop = true;
  let finalAssistantContent = '';

  while (continuesLoop) {
    const response = await anthropic.messages.create({
      model: 'claude-3-5-sonnet-20241022',
      max_tokens: 2048,
      tools,
      messages,
    });

    const toolUseBlocks = response.content.filter((b) => b.type === 'tool_use') as Anthropic.ToolUseBlock[];
    const textBlocks = response.content.filter((b) => b.type === 'text') as Anthropic.TextBlock[];

    if (textBlocks.length > 0) {
      finalAssistantContent += textBlocks.map((t) => t.text).join('\n');
    }

    if (response.stop_reason === 'tool_use' && toolUseBlocks.length > 0) {
      // Append assistant's intent to message array
      messages.push({ role: 'assistant', content: response.content });

      const toolResults: Anthropic.ToolResultBlockParam[] = [];

      for (const block of toolUseBlocks) {
        let resultOutput: any = '';

        try {
          if (block.name === 'create_task') {
            const input = block.input as { title: string; priority?: string };
            const { data: task } = await supabase
              .from('tasks')
              .insert({ project_id: projectId, title: input.title, priority: input.priority || 'medium' })
              .select()
              .single();
            resultOutput = { status: 'success', task };
          } else if (block.name === 'drive_search' && driveToken) {
            const input = block.input as { query: string };
            resultOutput = await driveAdapter.listFiles(driveToken, input.query);
          } else if (block.name === 'drive_read' && driveToken) {
            const input = block.input as { fileId: string };
            resultOutput = await driveAdapter.readFile(driveToken, input.fileId);
          } else {
            resultOutput = { error: 'Tool unavailable or missing authorizations.' };
          }
        } catch (err: any) {
          resultOutput = { error: err.message };
        }

        toolResults.push({
          type: 'tool_result',
          tool_use_id: block.id,
          content: JSON.stringify(resultOutput),
        });
      }

      messages.push({ role: 'user', content: toolResults });
    } else {
      continuesLoop = false;
    }
  }

  // 5. Persist final assistant turn
  await supabase.from('messages').insert({
    project_id: projectId,
    role: 'assistant',
    content: finalAssistantContent,
  });

  return { content: finalAssistantContent };
}