import { z } from 'zod';

const ProposalSchema = z.object({
  diff: z.string(),
  explanation: z.string(),
  confidence: z.number().min(0).max(1).optional(),
});

export type LlmProposal = z.infer<typeof ProposalSchema>;

export function getGroqConfig() {
  return {
    apiKey: process.env.GROQ_API_KEY?.trim() ?? '',
    model: process.env.GROQ_MODEL?.trim() || 'llama-3.1-8b-instant',
    url: 'https://api.groq.com/openai/v1/chat/completions',
  };
}

const SYSTEM = `You are Patch Test Pilot, an assistant that proposes minimal unified diffs to fix failing unit tests.
Return ONLY JSON: { "diff": string, "explanation": string, "confidence": number }
Rules:
- diff must be a unified diff (--- a/file / +++ b/file / @@ hunks).
- Change as little as possible to make the test pass.
- Do not wrap the JSON in markdown.
- explanation: one or two short sentences.`;

export function parseProposalJson(text: string): LlmProposal | null {
  const trimmed = text.trim();
  const candidates = [trimmed];
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenced?.[1]) candidates.push(fenced[1].trim());
  const embedded = trimmed.match(/\{[\s\S]*\}/);
  if (embedded?.[0]) candidates.push(embedded[0]);
  for (const candidate of candidates) {
    try {
      return ProposalSchema.parse(JSON.parse(candidate));
    } catch {
      // next
    }
  }
  return null;
}

export async function proposeWithGroq(options: {
  failureLog: string;
  source: string;
  fileName: string;
}): Promise<LlmProposal> {
  const config = getGroqConfig();
  if (!config.apiKey) throw new Error('GROQ_API_KEY is not set');

  const response = await fetch(config.url, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${config.apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: config.model,
      temperature: 0.2,
      response_format: { type: 'json_object' },
      messages: [
        { role: 'system', content: SYSTEM },
        {
          role: 'user',
          content: `FAILURE LOG:\n${options.failureLog}\n\nSOURCE (${options.fileName}):\n${options.source}`,
        },
      ],
    }),
  });

  if (!response.ok) {
    const body = await response.text();
    throw new Error(`Groq request failed (${response.status}): ${body}`);
  }

  const data = (await response.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
  };
  const content = data.choices?.[0]?.message?.content ?? '';
  const parsed = parseProposalJson(content);
  if (!parsed) throw new Error('Groq returned invalid patch JSON');
  return parsed;
}
