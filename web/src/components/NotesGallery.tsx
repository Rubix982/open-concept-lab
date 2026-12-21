import type { ReactNode } from "react";
import Link from "@docusaurus/Link";
import useBaseUrl from "@docusaurus/useBaseUrl";

type Note = { href: string; img: string; title: string; summary?: string };
type Group = { label: string; notes: Note[] };
type Data = { sections: { title: string; groups: Group[] }[] };

/** One note as a card: its picture, then its title and the rest of its heading. */
function Card({ note }: { note: Note }): ReactNode {
  const src = useBaseUrl(note.img);
  return (
    <article className="ocl-garden__card">
      <Link to={note.href} className="ocl-garden__link">
        <span className="ocl-garden__picture">
          <img src={src} alt="" width={1200} height={630} loading="lazy" decoding="async" />
        </span>
        <span className="ocl-garden__body">
          <span className="ocl-garden__title">{note.title}</span>
          {note.summary ? <span className="ocl-garden__summary">{note.summary}</span> : null}
        </span>
      </Link>
    </article>
  );
}

/**
 * The responsible-AI overview as picture cards, in the notebook index's shell (`ocl-garden`), so the page takes the
 * window's width and the cards fill rows. Each picture is the note's sections drawn by patternbook (C-058).
 */
export default function NotesGallery({ data }: { data: Data }): ReactNode {
  return (
    <div className="ocl-garden ocl-notes-gallery">
      {data.sections.map((section) => (
        <section key={section.title} className="ocl-notes-gallery__section">
          <h2 className="ocl-notes-gallery__title">{section.title}</h2>
          {section.groups.map((group) => (
            <div key={group.label} className="ocl-notes-gallery__group">
              <h3 className="ocl-garden__deskTitle">{group.label}</h3>
              <div className="ocl-garden__grid">
                {group.notes.map((note) => (
                  <Card key={note.href} note={note} />
                ))}
              </div>
            </div>
          ))}
        </section>
      ))}
    </div>
  );
}
