# Vantara Electronics

Requires Node.js 20 or newer.

## Local startup

1. Run `npm install` from the project root.
2. Copy `.env.example` to `.env` and set `GEMINI_API_KEY`. Optionally change `GEMINI_MODEL` and `PORT`.
3. Run `npm start` and open `http://localhost:3000` (or your configured port).

The storefront works without a key. The assistant requires a configured Gemini key.

## Deployment

Deploy the project root, including the existing `templates.zikzen.com` and `cdn.jsdelivr.net` directories. Install dependencies with `npm install`, configure the environment variables in the hosting service, and use `npm start` as the start command. The server binds to `0.0.0.0` and uses the host-provided `PORT`.

Keep the API key in server-side environment settings. The chat endpoint uses an in-memory per-IP rate limit. For multiple instances, enforce shared limits at the hosting proxy. No real payments are processed.
