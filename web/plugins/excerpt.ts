import { createExcerpt } from "@docusaurus/utils";

/**
 * The first paragraph of a piece as a reader would read it, for its card on
 * /writing and its description in search results and link previews.
 *
 * Docusaurus builds an excerpt by stripping tags and keeping their text, which
 * is wrong for the notes: a `<Gloss on="Disco Elysium">In Disco Elysium, the
 * detective…</Gloss>` came out as "In Disco Elysium, the detective…", the note
 * in place of the phrase it was attached to. Here a Gloss becomes its phrase
 * and a `<Claude>` note goes, so only the author's sentence is left.
 */
export function proseExcerpt(content: string): string | undefined {
  const prose = content
    .replace(/<Gloss\s+on=(["'])([\s\S]*?)\1\s*>[\s\S]*?<\/Gloss>/g, "$2")
    .replace(/<Claude\b[^>]*>[\s\S]*?<\/Claude>/g, "");
  return createExcerpt(prose);
}
