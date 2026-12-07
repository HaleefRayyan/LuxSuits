import Anthropic from '@anthropic-ai/sdk';

// Claude through Neon's AI Gateway. Server only; no feature uses it yet.
// The account needs a Neon plan with AI Gateway enabled, and AI credits.
export const MODEL = 'claude-opus-5-5';

let client;

function claude() {
  const { NEON_AI_GATEWAY_BASE_URL: baseUrl, NEON_AI_GATEWAY_TOKEN: token } = process.env;
  if (!baseUrl || !token) throw new Error('NEON_AI_GATEWAY_BASE_URL and NEON_AI_GATEWAY_TOKEN must be set');
  client ??= new Anthropic({
    baseURL: `${baseUrl.replace(/\/$/, '')}/anthropic`,
    authToken: token,
    apiKey: null,
  });
  return client;
}

// Returns Claude's text reply to one prompt.
export async function ask(prompt, { system, maxTokens = 16000 } = {}) {
  const response = await claude().messages.create({
    model: MODEL,
    max_tokens: maxTokens,
    ...(system && { system }),
    messages: [{ role: 'user', content: prompt }],
  });
  if (response.stop_reason === 'refusal') {
    throw new Error(`Claude declined: ${response.stop_details?.category ?? 'no category'}`);
  }
  return response.content.filter((block) => block.type === 'text').map((block) => block.text).join('');
}
