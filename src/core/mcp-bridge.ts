import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";

import { draftLinkedInPost } from "../content/draft.js";
import { postToLinkedIn } from "../posting/post.js";
import { deleteLastLinkedInPost } from "../posting/delete.js";

const server = new McpServer({
  name: "linkedin-automation",
  version: "0.1.0",
});

server.tool(
  "draft_linkedin_post",
  {
    brief: z
      .string()
      .min(1)
      .describe("The user's idea, notes, or prompt for the LinkedIn draft."),
    include_call_to_action: z
      .boolean()
      .optional()
      .describe("Whether to end the draft with a soft engagement prompt."),
  },
  async ({ brief, include_call_to_action }) => {
    const draft = draftLinkedInPost({
      brief,
      includeCallToAction: include_call_to_action,
    });

    const lines = [
      "Drafted post:",
      draft.postText,
      "",
      "Notes:",
      ...draft.notes.map((note) => `- ${note}`),
    ];

    if (draft.delayedCommentText) {
      lines.push("", "Suggested delayed comment:", draft.delayedCommentText);
    }

    return {
      content: [
        {
          type: "text",
          text: lines.join("\n"),
        },
      ],
    };
  },
);

server.tool(
  "post_to_linkedin",
  {
    post_text: z
      .string()
      .min(1)
      .describe("Final LinkedIn post body to publish."),
    attach_image: z
      .boolean()
      .optional()
      .describe("Whether to generate and attach an industrial-tech image."),
    delayed_comment_text: z
      .string()
      .optional()
      .describe("Optional delayed comment text, useful for links that should stay out of the main body."),
  },
  async ({ post_text, attach_image, delayed_comment_text }) => {
    const result = await postToLinkedIn({
      content: post_text,
      attachImage: attach_image,
      delayedCommentText: delayed_comment_text,
    });

    const lines = [
      `Status: ${result.status}`,
      `Dwell: ${result.dwellMs} ms`,
      `Image: ${result.imagePath ?? "none"}`,
      `Delayed comment: ${result.delayedCommentPosted ? "posted" : "not used"}`,
      "",
      "Published post:",
      post_text,
    ];

    if (result.warnings.length > 0) {
      lines.push("", "Warnings:", ...result.warnings.map((warning) => `- ${warning}`));
    }

    return {
      content: [
        {
          type: "text",
          text: lines.join("\n"),
        },
      ],
    };
  },
);

server.tool(
  "delete_linkedin_post",
  {
    confirm_snippet: z
      .string()
      .optional()
      .describe("Optional text snippet to confirm you are deleting the right post. Will fail if the last post doesn't contain this."),
  },
  async ({ confirm_snippet }) => {
    const result = await deleteLastLinkedInPost(confirm_snippet);

    return {
      content: [
        {
          type: "text",
          text: `Status: ${result.status}\nSnippet: ${result.postSnippet ?? "N/A"}`,
        },
      ],
    };
  },
);

async function main(): Promise<void> {
  const transport = new StdioServerTransport();
  await server.connect(transport);
}

main().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : String(error);
  console.error(`Failed to start LinkedIn MCP bridge: ${message}`);
  process.exitCode = 1;
});

