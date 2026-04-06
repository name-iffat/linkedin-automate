import { IMAGE_ART_DIRECTION, POSTING_PERSONA } from "./knowledge-base.js";

export function buildIndustrialImagePrompt(postText: string): string {
  const condensedPost = postText
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 80)
    .join(" ");

  return [
    `Create a 1200x627 LinkedIn cover image for a ${POSTING_PERSONA.location}-based software developer focused on ${POSTING_PERSONA.specialties.join(", ")}.`,
    ...IMAGE_ART_DIRECTION,
    "Avoid readable body text inside the image unless it is a subtle abstract UI motif.",
    `Mood reference: ${POSTING_PERSONA.visualDirection.join(", ")}.`,
    `Narrative cue from the post: ${condensedPost}`,
  ].join(" ");
}

