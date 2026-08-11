import { NextRequest, NextResponse } from "next/server";

/**
 * DEMO PLACEHOLDER: this does not call Google. It returns a clearly-labeled
 * placeholder so the dashboard can show where enrichment will live, without
 * inventing facts about the real person on the card.
 *
 * To wire up real Google results, sign up for a free Google Custom Search
 * JSON API key + Search Engine ID (100 free queries/day), then replace the
 * body of this function with something like:
 *
 *   const res = await fetch(
 *     `https://www.googleapis.com/customsearch/v1?key=${process.env.GOOGLE_API_KEY}` +
 *     `&cx=${process.env.GOOGLE_CSE_ID}&q=${encodeURIComponent(query)}`
 *   );
 *   const data = await res.json();
 *   const top = data.items?.[0];
 *   return NextResponse.json({
 *     tag: "Google",
 *     note: top ? `${top.title} — ${top.snippet}` : "No results found.",
 *     link: top?.link ?? null,
 *   });
 */
export async function POST(req: NextRequest) {
  const { name, company } = await req.json();

  if (!name) {
    return NextResponse.json({ error: "name is required" }, { status: 400 });
  }

  const note = company
    ? `Demo slot — add a Google Custom Search key to pull live results for "${name}" at ${company}.`
    : `Demo slot — add a Google Custom Search key to pull live results for "${name}".`;

  return NextResponse.json({
    tag: "Demo data",
    note,
  });
}
