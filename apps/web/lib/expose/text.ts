/** Lead + body split of a description. A single long paragraph is split after its first sentence. */
export function leadAndBody(text: string): { lead: string | null; body: string[] } {
  const paragraphs = text.split(/\n+/).map((p) => p.trim()).filter(Boolean);
  if (paragraphs.length === 0) return { lead: null, body: [] };
  if (paragraphs.length === 1) {
    const m = paragraphs[0].match(/^([^]+?[.!?])\s+([^]+)$/);
    if (m && m[1].length < 240) return { lead: m[1], body: [m[2]] };
    return { lead: null, body: paragraphs };
  }
  if (paragraphs[0].length < 240) return { lead: paragraphs[0], body: paragraphs.slice(1) };
  return { lead: null, body: paragraphs };
}
