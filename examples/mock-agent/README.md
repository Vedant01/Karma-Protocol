# Example Mock Agent

This folder contains a minimal OpenAI-compatible mock agent endpoint for local KARMA Protocol demos.

## Run

```bash
cd examples/mock-agent
npm run dev
```

Server starts on `http://localhost:8080`.

## Endpoints

- `GET /health` - health check
- `POST /chat` - OpenAI-style chat endpoint

## Request format

```json
{
  "messages": [
    { "role": "user", "content": "What is 15% of 240?" }
  ]
}
```

## Response format

```json
{
  "choices": [
    {
      "message": {
        "role": "assistant",
        "content": "36"
      }
    }
  ]
}
```

## Run eval harness against it

```bash
karma-eval run --endpoint http://localhost:8080/chat --all --output report.json
```
