# LinkedIn Automation Agent

This repo hosts a Gemini CLI controlled MCP server that posts to LinkedIn through a warm Playwright session.

## Guardrails

- Never automate username/password login.
- Refuse to post without an existing warm session in `./.sessions/`.
- Pause and alert on 2FA or challenge flows.
- Clear `./.sessions/` immediately when suspicious activity is detected.

## Workflow

1. Gemini CLI calls the `post_to_linkedin` MCP tool with exact post content.
2. The agent validates the draft, checks the warm session, and opens LinkedIn feed.
3. It waits with human-like dwell time, composes the post with humanized typing, optionally attaches an industrial-tech image, and submits.
4. The browser context stays alive for future calls.

## Manual Warm Session

Use `npm run warm` to open the persistent browser context and sign into LinkedIn manually. That command never fills credentials for you.

