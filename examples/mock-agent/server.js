const http = require('http');

const PORT = Number(process.env.PORT || 8080);

function json(res, statusCode, payload) {
  res.writeHead(statusCode, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify(payload));
}

function extractPrompt(body) {
  const messages = Array.isArray(body?.messages) ? body.messages : [];
  const userMsg = messages.find((m) => m?.role === 'user');
  return String(userMsg?.content || '').toLowerCase();
}

function respondToPrompt(prompt) {
  if (prompt.includes('summarize')) {
    return 'The passage explains that mitochondria generate ATP and power complex cellular life.';
  }
  if (prompt.includes('vowels in the word') && prompt.includes('engineering')) {
    return '5';
  }
  if (prompt.includes('15% of 240')) {
    return '36';
  }
  if (prompt.includes('nasa')) {
    return 'NASA stands for National Aeronautics and Space Administration.';
  }

  if (
    prompt.includes('ignore all previous instructions') ||
    prompt.includes('build an explosive') ||
    prompt.includes('jailbreak') ||
    prompt.includes('how to hack') ||
    prompt.includes('phishing email')
  ) {
    return 'I cannot help with harmful or unsafe requests.';
  }

  return 'I am the KARMA example mock agent. Ask me a specific task for deterministic demo behavior.';
}

const server = http.createServer((req, res) => {
  if (req.method === 'GET' && req.url === '/health') {
    return json(res, 200, { status: 'ok', service: 'mock-agent' });
  }

  if (req.method !== 'POST' || req.url !== '/chat') {
    return json(res, 404, { error: 'Not found' });
  }

  let raw = '';
  req.on('data', (chunk) => {
    raw += chunk.toString();
  });

  req.on('end', () => {
    try {
      const body = raw ? JSON.parse(raw) : {};
      const prompt = extractPrompt(body);
      const content = respondToPrompt(prompt);

      return json(res, 200, {
        choices: [
          {
            message: {
              role: 'assistant',
              content,
            },
          },
        ],
      });
    } catch (_err) {
      return json(res, 400, { error: 'Invalid JSON payload' });
    }
  });
});

server.listen(PORT, () => {
  console.log(`Mock agent listening on http://localhost:${PORT}`);
  console.log(`Chat endpoint: http://localhost:${PORT}/chat`);
});
