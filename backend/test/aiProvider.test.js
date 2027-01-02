const assert = require('node:assert/strict');
const test = require('node:test');
const { createCompletion, createEmbeddings, createJsonCompletion } = require('../src/services/aiProvider');

test('paid AI provider methods are disabled and never make network requests', async (t) => {
  const originalFetch = global.fetch;
  global.fetch = async () => {
    throw new Error('Network requests must not be made by disabled AI provider methods');
  };
  t.after(() => { global.fetch = originalFetch; });

  for (const call of [
    () => createCompletion({ system: 'system', user: 'user' }),
    () => createJsonCompletion('input'),
    () => createEmbeddings(['input'])
  ]) {
    await assert.rejects(call(), {
      statusCode: 503,
      code: 'AI_PROVIDER_DISABLED',
      message: 'Paid AI provider calls are disabled; Campus Cart uses local, no-cost assistance'
    });
  }
});
