import { POSTING_PERSONA } from "./knowledge-base.js";

export interface DraftLinkedInPostInput {
  brief: string;
  includeCallToAction?: boolean;
}

export interface DraftLinkedInPostResult {
  postText: string;
  delayedCommentText?: string;
  notes: string[];
}

function cleanSentence(input: string): string {
  const trimmed = input.replace(/\s+/g, " ").trim();
  if (!trimmed) {
    return "";
  }

  return /[.!?]$/.test(trimmed) ? trimmed : `${trimmed}.`;
}

function splitIdeas(brief: string): string[] {
  return brief
    .split(/\n+|[•*-]\s+|(?<=[.!?])\s+/)
    .map((part) => cleanSentence(part))
    .filter(Boolean);
}

function shortenHook(text: string): string {
  const compact = text.replace(/\s+/g, " ").trim();
  if (compact.length <= 80) {
    return compact;
  }

  return `${compact.slice(0, 77).trimEnd()}...`;
}

function titleCase(value: string): string {
  return value
    .split(/\s+/)
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

export function draftLinkedInPost(
  input: DraftLinkedInPostInput,
): DraftLinkedInPostResult {
  const ideas = splitIdeas(input.brief);
  const primaryIdea = ideas[0] ?? "Shipping quietly is still shipping.";
  const supportOne =
    ideas[1] ??
    "The useful work is usually in the invisible details like reliability, timing, and trust.";
  const supportTwo =
    ideas[2] ??
    "That is where technical execution starts to feel like product craft instead of glue code.";
  const closingSeed =
    ideas[3] ??
    `That balance is the part I enjoy most across ${POSTING_PERSONA.specialties.join(", ")} work.`;

  const hookSource = primaryIdea
    .replace(/^i\s+/i, "")
    .replace(/^we\s+/i, "")
    .replace(/^today\s+/i, "")
    .trim();
  const hook = shortenHook(titleCase(hookSource));

  const paragraphOne = cleanSentence(hook);
  const paragraphTwo = [supportOne, supportTwo].map(cleanSentence).join(" ");
  const closingBase = cleanSentence(closingSeed);
  const paragraphThree = input.includeCallToAction
    ? cleanSentence(`${closingBase} Curious how others are balancing speed with signal`)
    : closingBase;

  const notes = [
    "Drafted in a 1-2-1 paragraph rhythm.",
    `Voice aligned to ${POSTING_PERSONA.voice.toLowerCase()}.`,
    "No external links were added to the main post body.",
  ];

  return {
    postText: [paragraphOne, paragraphTwo, paragraphThree].join("\n\n"),
    notes,
  };
}

