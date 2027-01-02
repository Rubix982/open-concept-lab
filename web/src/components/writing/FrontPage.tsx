import type { ReactNode } from "react";
import clsx from "clsx";
import Link from "@docusaurus/Link";
import { useBaseUrlUtils } from "@docusaurus/useBaseUrl";
import { usePluginData } from "@docusaurus/useGlobalData";
import type { Props } from "@theme/BlogListPage";
import type { LabData } from "@site/plugins/lab-data";
import Stage from "@site/src/components/writing/Stage";
import { ageOf, kindOf } from "@site/src/components/writing/dates";

export type Item = Props["items"][number];

type Extra = { standfirst?: string; status?: string; lead?: boolean };
const extra = (item: Item) => item.content.frontMatter as Extra;

export function kindOfItem(item: Item): string {
  return kindOf(item.content.metadata.tags.map((t) => t.label.toLowerCase()));
}

const BESIDE = 2;
const LISTED = 5;

/**
 * Who goes where on the front. The newest piece leads, unless one says
 * `lead: true` in its front matter. The next two go beside it. The list on the
 * far side is essays and lab notes only: journal entries are written several
 * to a week, and by date alone they would push the research off the front.
 */
export function layOut(items: readonly Item[]) {
  const lead = items.find((i) => extra(i).lead) ?? items[0];
  const others = items.filter((i) => i !== lead);
  const beside = others.slice(0, BESIDE);
  const listed = others
    .slice(BESIDE)
    .filter((i) => kindOfItem(i) !== "Journal")
    .slice(0, LISTED);
  const rest = others.slice(BESIDE).filter((i) => !listed.includes(i));
  return { lead, beside, listed, rest };
}

type Size = "lead" | "beside" | "listed" | "row";

/** One piece, at one of four sizes. All the sizes share their parts and their order. */
export function Story({
  item,
  size,
  heading: Heading = "h3",
}: {
  item: Item;
  size: Size;
  heading?: "h2" | "h3";
}): ReactNode {
  const { metadata } = item.content;
  const { permalink, title, date, description } = metadata;
  const { standfirst, status } = extra(item);
  const { writing, builtAt } = usePluginData("ocl-lab-data") as LabData;
  const { withBaseUrl } = useBaseUrlUtils();
  const entry = writing.find((e) => permalink.endsWith(e.permalink));
  const summary = standfirst ?? description;

  return (
    <article className={clsx("ocl-story", `ocl-story--${size}`)}>
      <Link to={permalink} className="ocl-story__link">
        {entry?.cover ? (
          <span className="ocl-story__picture">
            <img
              src={withBaseUrl(entry.cover)}
              alt=""
              width={1100}
              height={770}
              loading={size === "lead" || size === "beside" ? "eager" : "lazy"}
            />
          </span>
        ) : null}
        <span className="ocl-story__text">
          <span className="ocl-story__kind">{kindOfItem(item)}</span>
          <Heading className="ocl-story__title">{title}</Heading>
          {summary && size !== "listed" ? (
            <span className="ocl-story__summary">{summary}</span>
          ) : null}
          <span className="ocl-story__meta">
            <time dateTime={date} title={date.slice(0, 10)}>
              {ageOf(date, builtAt)}
            </time>
            {(entry?.notes ?? 0) > 0 ? <span>· with Claude</span> : null}
            {status ? <Stage status={status} /> : null}
          </span>
        </span>
      </Link>
    </article>
  );
}

/** The top of the writing index. In source order the lead comes first, for a phone and a screen reader. */
export default function FrontPage({ lead, beside, listed }: ReturnType<typeof layOut>): ReactNode {
  return (
    <section className="ocl-front" aria-label="Latest">
      <div className="ocl-front__lead">
        <Story item={lead} size="lead" heading="h2" />
      </div>
      <div className="ocl-front__beside">
        {beside.map((item) => (
          <Story key={item.content.metadata.permalink} item={item} size="beside" heading="h2" />
        ))}
      </div>
      {listed.length > 0 ? (
        <div className="ocl-front__listed">
          <h2 className="ocl-front__label">Essays and lab notes</h2>
          {listed.map((item) => (
            <Story key={item.content.metadata.permalink} item={item} size="listed" />
          ))}
        </div>
      ) : null}
    </section>
  );
}
