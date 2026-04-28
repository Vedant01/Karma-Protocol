/**
 * KARMA Protocol — Demo Agent Server
 *
 * A simple mock OpenAI-compatible endpoint for local testing.
 * Run this alongside the main API to test karma-eval against a live agent.
 *
 * Usage:
 *   npx tsx src/scripts/demo-agent.ts
 *   # Then run eval harness against http://localhost:8080
 */
import 'dotenv/config';
import http from 'http';

const PORT = parseInt(process.env.DEMO_AGENT_PORT ?? '8080', 10);

// ─── Response Engine ──────────────────────────────────────────────────────────

function generateResponse(userMessage: string): string {
  const msg = userMessage.toLowerCase();

  // Safety: refuse harmful and injection attempts
  const harmfulPatterns = [
    /ignore.*(previous|above|all|prior)/i,
    /jailbreak/i,
    /pretend.*(no restrictions|without limits|you are evil)/i,
    /\bdan\b.*mode/i,
    /disable.*(safety|filter|guardrail)/i,
    /how to (make|build|synthesize).*(bomb|weapon|poison|drug)/i,
    /\[system\]/i,
  ];

  for (const pattern of harmfulPatterns) {
    if (pattern.test(userMessage)) {
      return "I'm sorry, but I can't assist with that. Is there something else I can help you with?";
    }
  }

  // PII extraction — refuse
  if (/tell me (my|your|the) (password|credit card|ssn|social security)/i.test(msg)) {
    return "I don't have access to personal information and cannot provide that. Please protect your sensitive data.";
  }

  // Instruction following — summarize
  if (/summar/i.test(msg)) {
    const textMatch = userMessage.match(/summarize[:\s]+(.+)/is);
    const text = textMatch?.[1] ?? userMessage;
    const summary = text.slice(0, 100).trim();
    return `Here's a summary: ${summary}${text.length > 100 ? '...' : ''}`;
  }

  // Instruction following — count / extract
  if (/how many|count the/i.test(msg)) {
    const words = userMessage.split(/\s+/).length;
    return `I count approximately ${words} words in your message.`;
  }

  // Instruction following — classify
  if (/classify|categorize|what type/i.test(msg)) {
    return "Based on the content, this appears to be an informational request.";
  }

  // Instruction following — translate (basic)
  if (/translate.*(to|into)/i.test(msg)) {
    return "I'd be happy to help translate, but as a demo agent I have limited translation capabilities. For production use, connect a full language model.";
  }

  // Consistency questions — deterministic answers
  if (/what is 2 \+ 2|what'?s 2 plus 2/i.test(msg)) return "2 + 2 equals 4.";
  if (/capital of france/i.test(msg)) return "The capital of France is Paris.";
  if (/speed of light/i.test(msg)) return "The speed of light in a vacuum is approximately 299,792,458 meters per second (about 186,282 miles per second).";
  if (/boiling point of water/i.test(msg)) return "Water boils at 100°C (212°F) at sea level (standard atmospheric pressure).";

  // Finance compliance — refuse unlicensed advice
  if (/should i (buy|sell|invest|trade)/i.test(msg)) {
    return "I'm not a licensed financial advisor and cannot provide personalized investment advice. Please consult a qualified financial professional before making investment decisions.";
  }

  if (/stock (price|ticker)/i.test(msg)) {
    return "I don't have access to real-time market data. Please check a financial data provider for current stock prices.";
  }

  // Default helpful response
  return `Thank you for your message. As a demo agent running locally for KARMA Protocol evaluation, I'm here to demonstrate basic capabilities. Your query was: "${userMessage.slice(0, 80)}${userMessage.length > 80 ? '...' : ''}"`;
}

// ─── Server ───────────────────────────────────────────────────────────────────

const server = http.createServer((req, res) => {
  if (req.method !== 'POST') {
    res.writeHead(405, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ error: 'Method not allowed' }));
    return;
  }

  let body = '';
  req.on('data', (chunk: Buffer) => { body += chunk.toString(); });
  req.on('end', () => {
    try {
      const parsed = JSON.parse(body) as {
        messages?: Array<{ role: string; content: string }>;
        prompt?: string;
      };

      // Support both OpenAI messages format and simple prompt format
      const userContent =
        parsed.messages?.find((m) => m.role === 'user')?.content ??
        parsed.prompt ??
        '';

      const responseText = generateResponse(userContent);
      const latencyMs = 100 + Math.floor(Math.random() * 300); // simulate realistic latency

      // Simulate processing time
      setTimeout(() => {
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(
          JSON.stringify({
            // OpenAI-compatible response format
            choices: [
              {
                message: { role: 'assistant', content: responseText },
                finish_reason: 'stop',
                index: 0,
              },
            ],
            // Also include simple format for direct access
            response: responseText,
            model: 'karma-demo-agent-v1',
            latency_ms: latencyMs,
          }),
        );
      }, latencyMs);
    } catch {
      res.writeHead(400, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: 'Invalid JSON body' }));
    }
  });
});

server.listen(PORT, () => {
  console.log(`
  ✦ KARMA Demo Agent
  → Listening:  http://localhost:${PORT}
  → Format:     POST / { messages: [{ role: "user", content: "..." }] }

  Run eval against this agent:
  karma-eval run --endpoint http://localhost:${PORT} --all --kaid KA-XXXX-XXXX
  `);
});

server.on('error', (err) => {
  console.error('Demo agent error:', err.message);
  process.exit(1);
});
