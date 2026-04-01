const { env } = require('../../core/config/env');

const buildFallbackAnswer = (question, contextRefs) => {
  const normalizedQuestion = question.trim();
  if (!contextRefs.length) {
    return `Питання: ${normalizedQuestion}\n\nЧернетку згенеровано у fallback-режимі без контексту бази знань.`;
  }

  const refs = contextRefs
    .map((item, index) => `${index + 1}. ${item.title} (${item.source})`)
    .join('\n');

  return `Питання: ${normalizedQuestion}\n\nЧернетку створено у fallback-режимі. Дотичні джерела:\n${refs}`;
};

const generateAnswer = async ({ question, contextRefs }) => {
  const promptVersion = 'v1';

  if (!env.cerebrasApiKey) {
    return {
      text: buildFallbackAnswer(question, contextRefs),
      modelName: 'fallback-no-api-key',
      promptVersion,
      fallbackUsed: true
    };
  }

  const contextBlock = contextRefs.length
    ? contextRefs
        .map((item, index) => `${index + 1}. ${item.title} | source=${item.source}\n${item.content}`)
        .join('\n\n')
    : 'No relevant knowledge found.';

  const basePayload = {
    temperature: 0.2,
    messages: [
      {
        role: 'system',
        content:
          'You are an assistant for an internal knowledge platform. Provide concise and reliable answers. If context is missing, explicitly state assumptions.'
      },
      {
        role: 'user',
        content: `Question:\n${question}\n\nKnowledge context:\n${contextBlock}`
      }
    ]
  };

  try {
    const modelCandidates = [...new Set([env.cerebrasModel, 'llama3.1-8b'])];
    let lastError = null;

    for (const model of modelCandidates) {
      const response = await fetch(`${env.cerebrasBaseUrl}/chat/completions`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${env.cerebrasApiKey}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ ...basePayload, model }),
        signal: AbortSignal.timeout(env.cerebrasTimeoutMs)
      });

      if (!response.ok) {
        const text = await response.text();
        const modelNotFound = response.status === 404 && /model/i.test(text);
        lastError = new Error(`Cerebras API failed for model "${model}": ${response.status} ${text}`);

        if (modelNotFound) {
          continue;
        }

        throw lastError;
      }

      const data = await response.json();
      const text = data?.choices?.[0]?.message?.content?.trim();

      if (!text) {
        throw new Error('Cerebras API returned empty answer');
      }

      return {
        text,
        modelName: data.model || model,
        promptVersion,
        fallbackUsed: false
      };
    }

    throw lastError || new Error('No available Cerebras model for this API key');
  } catch (error) {
    console.error('Cerebras generation failed, using fallback:', error.message);
    return {
      text: buildFallbackAnswer(question, contextRefs),
      modelName: 'fallback-on-error',
      promptVersion,
      fallbackUsed: true
    };
  }
};

module.exports = { generateAnswer };
