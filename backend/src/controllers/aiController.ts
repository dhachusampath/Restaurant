import { Request, Response } from 'express';
import OpenAI from 'openai';
import type { ChatCompletionMessageParam } from 'openai/resources/chat/completions';
import {
  posToolDefinitions,
  executePosTool,
  type AuthenticatedStaff,
} from '../tools/postTools.js';

function createGroqClient() {
  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) {
    throw new Error('GROQ_API_KEY is missing in environment variables');
  }

  return new OpenAI({
    apiKey,
    baseURL: 'https://api.groq.com/openai/v1',
  });
}

export async function aiChatHandler(req: Request, res: Response) {
  try {
    const prompt = req.body?.prompt;
    const reqWithAuth = req as Request & {
      staff?: AuthenticatedStaff;
      user?: AuthenticatedStaff;
    };
    const staff = reqWithAuth.staff || reqWithAuth.user;

    if (!staff) {
      return res.status(401).json({ success: false, error: 'Unauthorized' });
    }

    if (typeof prompt !== 'string' || !prompt.trim()) {
      return res.status(400).json({ success: false, error: 'prompt is required' });
    }

    const groqClient = createGroqClient();
    const model = process.env.GROQ_MODEL || 'llama-3.3-70b-versatile';

    const messages: ChatCompletionMessageParam[] = [
      {
        role: 'system',
        content:
          `You are an AI assistant for a Restaurant POS system. ` +
          `Current authenticated staff user: ${staff.username} (Role: ${staff.role}). ` +
          `Use only the provided tools to check table status, active orders, recent activities, create kitchen orders, or complete and bill orders. Never guess prices, order numbers, or statuses. ` +
          `Keep replies clear and concise.`,
      },
      { role: 'user', content: prompt.trim() },
    ];

    const executedTools: Array<{ tool: string; args: unknown; result: unknown }> = [];

    for (let turn = 0; turn < 4; turn++) {
      const completion = await groqClient.chat.completions.create({
        model,
        messages,
        tools: posToolDefinitions,
        tool_choice: 'auto',
      });

      const assistantMessage = completion.choices[0]?.message;
      if (!assistantMessage) {
        return res.status(502).json({ success: false, error: 'No response from Groq' });
      }

      messages.push(assistantMessage);

      const toolCalls = assistantMessage.tool_calls ?? [];
      if (toolCalls.length === 0) {
        return res.status(200).json({
          success: true,
          reply: assistantMessage.content,
          toolsUsed: executedTools,
        });
      }

      for (const toolCall of toolCalls) {
        if (toolCall.type !== 'function') continue;

        const toolName = toolCall.function.name;
        const rawArgs = toolCall.function.arguments;

        let parsedArgs: unknown = {};
        if (rawArgs) {
          try {
            parsedArgs = JSON.parse(rawArgs);
          } catch {
            parsedArgs = rawArgs;
          }
        }

        const result = await executePosTool(toolName, rawArgs, staff);
        executedTools.push({ tool: toolName, args: parsedArgs, result });

        messages.push({
          role: 'tool',
          tool_call_id: toolCall.id,
          content: JSON.stringify(result),
        });
      }
    }

    return res.status(200).json({
      success: true,
      reply: 'Completed tool actions.',
      toolsUsed: executedTools,
    });
  } catch (error: unknown) {
    console.error('aiChatHandler error:', error);
    return res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Groq AI chat failed',
    });
  }
}