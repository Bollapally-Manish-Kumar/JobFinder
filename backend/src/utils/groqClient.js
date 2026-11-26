/**
 * Groq Client - Reusable Groq SDK instance
 * Uses the configured Groq model for AI tasks
 */

import Groq from 'groq-sdk';

// Lazy-initialized Groq client (initialized on first use)
let groqClient = null;

/**
 * Get or create Groq client instance
 * Uses lazy initialization to ensure API key is loaded from .env first
 */
const getGroqClient = () => {
  if (!groqClient) {
    if (!process.env.GROQ_API_KEY) {
      throw new Error('GROQ_API_KEY is not set in environment');
    }
    groqClient = new Groq({
      apiKey: process.env.GROQ_API_KEY
    });
  }
  return groqClient;
};

// Default model to use across all AI features.
export const GROQ_MODEL = 'qwen/qwen3.8-27b';
export const GROQ_LATEX_MODEL = 'openai/gpt-oss-20b';

/**
 * Generate a chat completion using Groq
 * @param {string} prompt - The user prompt
 * @param {object} options - Optional model, token limit, reasoning, and retry settings
 * @returns {Promise<string>} - The generated text response
 */
export const generateCompletion = async (prompt, options = {}) => {
  const {
    temperature = 0.7,
    max_tokens,
    maxTokens,
    maxCompletionTokens,
    maxRetries = 2,
    model = GROQ_MODEL,
    reasoningEffort,
    reasoningFormat,
    onCompletion
  } = options;
  const requestedLimit = Number(maxCompletionTokens ?? max_tokens ?? maxTokens ?? 1024);
  const tokenLimit = Number.isFinite(requestedLimit) ? Math.min(Math.max(requestedLimit, 64), 4096) : 1024;

  const groq = getGroqClient();

  const buildCompletionOptions = (targetModel) => {
    const opts = {
      model: targetModel,
      messages: [
        {
          role: 'user',
          content: prompt
        }
      ],
      temperature
    };
    if (maxCompletionTokens !== undefined || targetModel.startsWith('openai/')) {
      opts.max_completion_tokens = tokenLimit;
    } else {
      opts.max_tokens = tokenLimit;
    }
    if (reasoningEffort !== undefined) {
      opts.reasoning_effort = reasoningEffort;
    } else if (targetModel.startsWith('openai/')) {
      opts.reasoning_effort = 'low';
      opts.reasoning_format = 'hidden';
    }
    if (reasoningFormat !== undefined) {
      opts.reasoning_format = reasoningFormat;
    }
    return opts;
  };

  let completion;
  try {
    completion = await groq.chat.completions.create(buildCompletionOptions(model), { maxRetries });
  } catch (error) {
    // If primary model hits its per-model OTPM rate limit (429) during rapid consecutive requests,
    // retry against the secondary live Groq model (openai/gpt-oss-20b) before throwing 429.
    const isRateLimit = error?.status === 429 || /rate limit|too many requests/i.test(error?.message || '');
    if (isRateLimit && model === GROQ_MODEL) {
      console.log(`[GroqClient] ${GROQ_MODEL} hit per-minute OTPM limit; switching to live Groq model ${GROQ_LATEX_MODEL}...`);
      completion = await groq.chat.completions.create(buildCompletionOptions(GROQ_LATEX_MODEL), { maxRetries });
    } else {
      throw error;
    }
  }

  if (typeof onCompletion === 'function') {
    onCompletion({
      finishReason: completion.choices?.[0]?.finish_reason,
      completionTokens: completion.usage?.completion_tokens
    });
  }

  const message = completion.choices?.[0]?.message || {};
  return message.content || message.reasoning || '';
};

export default getGroqClient;
