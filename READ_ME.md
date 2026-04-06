# LinkedIn Automation Agent

TypeScript MCP server for posting to LinkedIn through a warm Playwright session. The agent is designed for Gemini CLI control, keeps authentication in a persistent browser profile, and refuses credential automation.

## What This Project Does

- Exposes an MCP tool named `draft_linkedin_post`
- Exposes an MCP tool named `post_to_linkedin`
- Uses a persistent Playwright Chromium profile in `./.sessions/linkedin`
- Requires manual login only through a warm session
- Adds humanized dwell, mouse movement, and typing behavior
- Detects challenge, 2FA, and suspicious-activity states
- Optionally generates and attaches an industrial-tech post image

## Requirements

- Node.js 20+
- npm 10+
- Gemini CLI with MCP support
- A LinkedIn account you can sign into manually

## Install

From the project root:

```powershell
npm install
npm run playwright:install
```

## Optional Environment Variables

Image generation is optional. If you want attached images, set these before running the MCP server:

```powershell
$env:LINKEDIN_IMAGE_API_URL="https://your-image-endpoint"
$env:LINKEDIN_IMAGE_API_KEY="your-api-key"
$env:LINKEDIN_IMAGE_MODEL="nano-banana-2"
```

Optional runtime flags:

```powershell
$env:LINKEDIN_HEADLESS="false"
$env:LINKEDIN_LOCALE="en-US"
$env:LINKEDIN_TIMEZONE="Asia/Kuala_Lumpur"
```

If no image endpoint or API key is configured, the post still runs and image attachment is skipped.

## Step 1: Create a Warm Session

This project never automates LinkedIn login. You must create the browser session manually once.

```powershell
npm run warm
```

What happens:

- A persistent Chromium window opens
- It navigates to LinkedIn feed
- You sign in manually if needed
- After the account is fully logged in, return to the terminal and press `Enter`
- The session is stored in `./.sessions/linkedin`

## Step 2: Start the MCP Server

```powershell
npm run dev
```

This starts the stdio MCP server from [mcp-bridge.ts](E:\FreelanceProject\linkedin-automate\src\core\mcp-bridge.ts).

## Step 3: Register It In Gemini CLI

The project already includes [mcp.config.json](E:\FreelanceProject\linkedin-automate\mcp.config.json):

```json
{
  "mcpServers": {
    "linkedin-automation": {
      "command": "npx",
      "args": ["tsx", "src/core/mcp-bridge.ts"],
      "cwd": "."
    }
  }
}
```

Point Gemini CLI at this config, or copy the same server entry into your existing Gemini MCP configuration.

## Step 4: Use The Tool

Example request:

```text
Draft a LinkedIn update about shipping a stealth Playwright workflow for Web3 clients.
Keep the hook under 80 characters.
Use a 1-2-1 paragraph rhythm.
No links in the main post.
Sound technical, clear, and slightly witty.
```

Drafting tool inputs:

- `brief`: the user's idea or raw notes
- `include_call_to_action`: optional boolean

Posting tool inputs:

- `post_text`: final polished LinkedIn copy to publish
- `attach_image`: optional boolean
- `delayed_comment_text`: optional delayed comment, useful for links

Important:

- Ask Gemini to call `draft_linkedin_post` first when you want generated copy
- Then ask Gemini to pass the approved draft into `post_to_linkedin`
- If you already have final wording, Gemini can call `post_to_linkedin` directly

## Suggested Post Shape

- First sentence under 80 characters
- Three paragraph blocks targeting a `1-2-1` rhythm
- No external links in the main post body
- Put links in `delayed_comment_text` instead

## Safety Rules Built In

- No username/password automation
- No posting without an existing warm session
- Challenge or 2FA detection stops the flow and asks for manual intervention
- Suspicious-activity detection clears `./.sessions/` immediately
- Failure screenshots and metadata are stored in `./logs/errors`

## Useful Commands

```powershell
npm run check
npm run build
npm run warm
npm run dev
```

## Project Entry Points

- MCP server: [mcp-bridge.ts](E:\FreelanceProject\linkedin-automate\src\core\mcp-bridge.ts)
- Posting flow: [post.ts](E:\FreelanceProject\linkedin-automate\src\posting\post.ts)
- Session manager: [session.ts](E:\FreelanceProject\linkedin-automate\src\core\session.ts)
- Image prompt builder: [image-prompt.ts](E:\FreelanceProject\linkedin-automate\src\content\image-prompt.ts)

## Troubleshooting

If posting fails immediately:

- Run `npm run warm` again and confirm LinkedIn feed is already authenticated
- Check `./logs/errors` for screenshots
- Make sure LinkedIn did not open a checkpoint or challenge page

If images are not attached:

- Confirm `LINKEDIN_IMAGE_API_URL` and an API key are set
- Confirm the provider returns a base64 image payload

If Gemini CLI cannot see the MCP server:

- Verify the working directory is the project root
- Verify `npx`, `tsx`, and dependencies are installed
- Recheck the server entry in `mcp.config.json`
