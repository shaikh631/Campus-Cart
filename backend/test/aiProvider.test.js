const assert = require('node:assert/strict');
const test = require('node:test');
const { createCompletion, createEmbeddings, createJsonCompletion } = require('../src/services/aiProvider');

const configNames = ['AI_BASE_URL', 'AI_API_KEY', 'AI_CHAT_MODEL', 'AI_EMBEDDING_MODEL', 'AI_TIMEOUT_MS'];

test('AI completion requires configured provider credentials and model', async (t) => {
  const previous = Object.fromEntries(configNames.map((name) => [name, process.env[name]]));
  t.after(() => configNames.forEach((name) => {
    if (previous[name] === undefined) delete process.env[name];
    else process.env[name] = previous[name];
  }));
  configNames.forEach((name) => { delete process.env[name]; });

  await assert.rejects(createCompletion({ system: 'system', user: 'user' }), {
    statusCode: 503,
    message: 'AI features are not configured'
  });
});

test('AI service authenticates OpenAI-compatible requests and validates embeddings', async (t) => {
  const previous = Object.fromEntries(configNames.map((name) => [name, process.env[name]]));
  const originalFetch = global.fetch;
  t.after(() => {
    configNames.forEach((name) => {
      if (previous[name] === undefined) delete process.env[name];
      else process.env[name] = previous[name];
    });
    global.fetch = originalFetch;
  });
  process.env.AI_BASE_URL = 'https://models.example/v1/';
  process.env.AI_API_KEY = 'test-secret';
  process.env.AI_CHAT_MODEL = 'chat-model';
  process.env.AI_EMBEDDING_MODEL = 'embedding-model';
  process.env.AI_TIMEOUT_MS = '20000';

  const requests = [];
  global.fetch = async (url, options) => {
    requests.push({ url, options });
    if (url.endsWith('/embeddings')) {
      return new Response(JSON.stringify({
        data: [
          { index: 1, embedding: [0, 1] },
          { index: 0, embedding: [1, 0] }
        ]
      }), { status: 200 });
    }
    return new Response(JSON.stringify({ choices: [{ message: { content: '{"ok":true}' } }] }), { status: 200 });
  };

  assert.equal(await createCompletion({ system: 'system', user: 'user' }), '{"ok":true}');
  assert.deepEqual(await createJsonCompletion('input'), { ok: true });
  assert.deepEqual(await createEmbeddings(['query', 'item']), [[1, 0], [0, 1]]);
  assert.equal(requests[0].url, 'https://models.example/v1/chat/completions');
  assert.equal(requests[2].url, 'https://models.example/v1/embeddings');
  assert.equal(requests[0].options.headers.Authorization, 'Bearer test-secret');
  assert.equal(JSON.parse(requests[2].options.body).model, 'embedding-model');
});

test('AI service rejects malformed structured output instead of inventing a fallback', async (t) => {
  const previous = Object.fromEntries(configNames.map((name) => [name, process.env[name]]));
  const originalFetch = global.fetch;
  t.after(() => {
    configNames.forEach((name) => {
      if (previous[name] === undefined) delete process.env[name];
      else process.env[name] = previous[name];
    });
    global.fetch = originalFetch;
  });
  process.env.AI_BASE_URL = 'https://models.example/v1';
  process.env.AI_API_KEY = 'test-secret';
  process.env.AI_CHAT_MODEL = 'chat-model';
  process.env.AI_TIMEOUT_MS = '20000';
  global.fetch = async () => new Response(JSON.stringify({
    choices: [{ message: { content: 'not json' } }]
  }), { status: 200 });

  await assert.rejects(createJsonCompletion('input'), {
    statusCode: 502,
    message: 'AI provider returned an invalid structured response; try again'
  });
});

test('AI provider HTTP errors expose safe setup hints without provider response bodies', async (t) => {
  const previous = Object.fromEntries(configNames.map((name) => [name, process.env[name]]));
  const originalFetch = global.fetch;
  t.after(() => {
    configNames.forEach((name) => {
      if (previous[name] === undefined) delete process.env[name];
      else process.env[name] = previous[name];
    });
    global.fetch = originalFetch;
  });
  process.env.AI_BASE_URL = 'https://models.example/v1';
  process.env.AI_API_KEY = 'test-secret';
  process.env.AI_CHAT_MODEL = 'chat-model';
  process.env.AI_TIMEOUT_MS = '20000';

  global.fetch = async () => new Response(JSON.stringify({ error: { message: 'private provider detail' } }), { status: 401 });
  await assert.rejects(createCompletion({ system: 'system', user: 'user' }), {
    statusCode: 502,
    message: 'AI provider rejected the configured credentials or model access (HTTP 401)'
  });

  global.fetch = async () => new Response(JSON.stringify({ error: { message: 'private provider detail' } }), { status: 404 });
  await assert.rejects(createCompletion({ system: 'system', user: 'user' }), {
    statusCode: 502,
    message: 'AI provider endpoint or configured model was not found (HTTP 404)'
  });

  global.fetch = async () => new Response(JSON.stringify({ error: { message: 'private provider detail' } }), { status: 429 });
  await assert.rejects(createCompletion({ system: 'system', user: 'user' }), {
    statusCode: 503,
    message: 'AI provider rate limit reached; try again shortly'
  });
});
