# LinkedIn Automate - Execution Plan

## Architecture
- **MCP Bridge**: src/core/mcp-bridge.ts - Exposes tools to Gemini CLI.
- **Session Manager**: src/core/session.ts - Handles Playwright persistent context and stealth.
- **Posting Logic**: src/posting/post.ts - Humanized interaction for creating posts.
- **Drafting Logic**: src/content/draft.ts - LLM-driven post generation.
- **Stealth Utilities**: src/core/stealth.ts & src/utils/random.ts.

## Execution Phases

### Phase 1: Harden & Diagnostics
- [x] Implement detailed session diagnostic logs in src/core/session.ts.
- [x] Add screenshot capture for all transition states in src/posting/post.ts.
- [x] Harden retry logic for intermittent LinkedIn feed load failures.

### Phase 2: Safe Deletion Support
- [x] Create src/posting/delete.ts for safe post removal.
- [x] Implement "Find Last Post" logic to prevent accidental deletions.
- [x] Expose delete_linkedin_post tool in src/core/mcp-bridge.ts.

### Phase 3: Drafting & Quality
- [x] Improve src/content/draft.ts with better persona-specific templates.
- [x] Add "Anti-AI" style checks to drafting (variance in length, no emojis by default).
- [x] Implement feedback loop in MCP bridge for iterative drafting.

## Progress Log
2026-04-08 - Plan initialized via koji-work-plan skill.

2026-04-08 - Phase 1 completed: diagnostic logs, screenshots, and retry logic implemented.


2026-04-08 - Phase 2 completed: safe deletion support implemented and exposed via MCP.

2026-04-08 - Phase 3 completed: drafting quality improved with Anti-AI pass and persona templates. Project Plan Complete.
