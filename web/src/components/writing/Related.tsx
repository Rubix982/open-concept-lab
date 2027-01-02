import type { ReactNode } from "react";
import Link from "@docusaurus/Link";
import { useBlogPost } from "@docusaurus/plugin-content-blog/client";
import { useBaseUrlUtils } from "@docusaurus/useBaseUrl";
import { usePluginData } from "@docusaurus/useGlobalData";
import type { LabData, WritingEntry } from "@site/plugins/lab-data";
import WritingSwitcher from "@site/src/components/WritingSwitcher";
import { kindOf } from "@site/src/components/writing/dates";

/**
 * The pieces closest in subject to this one, from `npm run related`. A piece
 * with nothing close to it shows nothing, which is better than a poor guess.
 */
function useRelated(): WritingEntry[] {
  const { metadata } = useBlogPost();
  const { writing } = usePluginData("ocl-lab-data") as LabData;
  const here = writing.find((e) => metadata.permalink.endsWith(e.permalink));
  return (here?.related ?? [])
    .map((slug) => writing.find((e) => e.slug === slug))
    .filter((e): e is WritingEntry => e !== undefined);
}

function RelatedStory({ entry, className }: { entry: WritingEntry; className?: string }): ReactNode {
  const { withBaseUrl } = useBaseUrlUtils();
  return (
    <article className={`ocl-story ${className ?? ""}`}>
      <Link to={entry.permalink} className="ocl-story__link">
        {entry.cover ? (
          <span className="ocl-story__picture">
            <img src={withBaseUrl(entry.cover)} alt="" width={1100} height={770} loading="lazy" />
          </span>
        ) : null}
        <span className="ocl-story__text">
          <span className="ocl-story__kind">{kindOf(entry.tags)}</span>
          <h3 className="ocl-story__title">{entry.title}</h3>
        </span>
      </Link>
    </article>
  );
}

/** Under the article. On a wide screen the side rail shows these instead. */
export default function Related(): ReactNode {
  const near = useRelated();
  if (near.length === 0) return null;
  return (
    <aside className="ocl-related" aria-label="Related">
      <h2 className="ocl-front__label">Related</h2>
      <div className="ocl-related__grid">
        {near.map((entry) => (
          <RelatedStory key={entry.slug} entry={entry} />
        ))}
      </div>
    </aside>
  );
}

/** The far rail, on screens wide enough for three columns: where to go from here. */
export function SideRail(): ReactNode {
  const near = useRelated();
  return (
    <aside className="ocl-article__side" aria-label="More writing">
      {near.length > 0 ? (
        <>
          <h2 className="ocl-front__label">Related</h2>
          {near.map((entry) => (
            <RelatedStory key={entry.slug} entry={entry} className="ocl-story--aside" />
          ))}
        </>
      ) : null}
      <WritingSwitcher />
    </aside>
  );
}
