/** The one pure rule of the app's `alertsCore.ts` that the Toast uses. */

/** Title and body of a toast as one sentence: "Push rejected by origin. Pull, then push again." */
export function alertText(title: string, body?: string): string {
  const t = title.trim();
  const b = body?.trim();
  if (!b) return t;
  return /[.!?:]$/.test(t) ? `${t} ${b}` : `${t}. ${b}`;
}
