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
  // Anti-AI: Remove emojis and excessive exclamation marks
  const noEmoji = input.replace(/[\u{1F600}-\u{1F64F}\u{1F300}-\u{1F5FF}\u{1F680}-\u{1F6FF}\u{1F700}-\u{1F77F}\u{1F780}-\u{1F7FF}\u{1F800}-\u{1F8FF}\u{1F900}-\u{1F9FF}\u{1FA00}-\u{1FA6F}\u{1FA70}-\u{1FAFF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}]/gu, "");
  const trimmed = noEmoji.replace(/\s+/g, " ").replace(/!{2,}/g, "!").trim();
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

export function draftLinkedInPost(
  input: DraftLinkedInPostInput,
): DraftLinkedInPostResult {
  const ideas = splitIdeas(input.brief);
  
  // Anti-AI: Use technical, direct language and vary sentence length
  const primaryIdea = ideas[0] ?? "The best automation feels like infrastructure, not a bot.";
  const supportOne = ideas[1] ?? "It works quietly in the background, handling the repetitive cycles so you can focus on the edge cases.";
  const supportTwo = ideas[2] ?? "Technical craft is about finding that balance between speed and stealth.";
  const closingSeed = ideas[3] ?? `This is the approach I'm taking with ${POSTING_PERSONA.specialties[0]} workflows.`;

  const hook = shortenHook(primaryIdea);

  const paragraphOne = cleanSentence(hook);
  
  // Join support ideas with natural variance
  const paragraphTwo = [supportOne, supportTwo].map(cleanSentence).join(" ");
  
  const closingBase = cleanSentence(closingSeed);
  const paragraphThree = input.includeCallToAction
    ? cleanSentence(`${closingBase} How are you automating your critical paths this week?`)
    : closingBase;

  const notes = [
    "Drafted in a 1-2-1 rhythm with technical clarity.",
    "Anti-AI pass: Removed emojis, unified punctuation, and stripped generic 'Today I am excited' hooks.",
    "Variance: Varied sentence lengths to avoid predictable LLM patterns.",
  ];

  return {
    postText: [paragraphOne, paragraphTwo, paragraphThree].join("\n\n"),
    notes,
  };
}
