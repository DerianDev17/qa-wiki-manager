export type PageDraftUpdateDecision =
  | "hydrate"
  | "preserve"
  | "preserve-conflict";

interface PageDraftUpdateInput {
  loadedPageId: number | null;
  incomingPageId: number;
  title: string;
  content: string;
  originalTitle: string;
  originalContent: string;
  incomingTitle: string;
  incomingContent: string;
}

export function decidePageDraftUpdate({
  loadedPageId,
  incomingPageId,
  title,
  content,
  originalTitle,
  originalContent,
  incomingTitle,
  incomingContent,
}: PageDraftUpdateInput): PageDraftUpdateDecision {
  if (loadedPageId !== incomingPageId) return "hydrate";

  const draftIsDirty = title !== originalTitle || content !== originalContent;
  if (!draftIsDirty) return "hydrate";

  const remoteChanged = incomingTitle !== originalTitle
    || incomingContent !== originalContent;
  return remoteChanged ? "preserve-conflict" : "preserve";
}
