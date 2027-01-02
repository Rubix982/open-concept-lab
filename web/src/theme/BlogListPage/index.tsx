import React, {useEffect, useRef, useState, type ReactNode} from 'react';
import clsx from 'clsx';

import Link from '@docusaurus/Link';
import useDocusaurusContext from '@docusaurus/useDocusaurusContext';
import {
  PageMetadata,
  HtmlClassNameProvider,
  ThemeClassNames,
} from '@docusaurus/theme-common';
import {useHistory, useLocation} from '@docusaurus/router';
import {usePluginData} from '@docusaurus/useGlobalData';
import type {LabData} from '@site/plugins/lab-data';
import BlogLayout from '@theme/BlogLayout';
import SearchMetadata from '@theme/SearchMetadata';
import type {Props} from '@theme/BlogListPage';
import BlogListPageStructuredData from '@theme/BlogListPage/StructuredData';
import WritingDesk from '@site/src/components/writing/WritingDesk';
import FrontPage, {Story, kindOfItem, layOut, type Item} from '@site/src/components/writing/FrontPage';

const STAGES = ['draft', 'provisional', 'standing', 'superseded'];

function statusOf(item: Item): string | undefined {
  return (item.content.frontMatter as {status?: string}).status;
}

function BlogListPageMetadata(props: Props): ReactNode {
  const {metadata} = props;
  const {
    siteConfig: {title: siteTitle},
  } = useDocusaurusContext();
  const {blogDescription, blogTitle, permalink} = metadata;
  const isBlogOnlyMode = permalink === '/';
  const title = isBlogOnlyMode ? siteTitle : blogTitle;
  return (
    <>
      <PageMetadata title={title} description={blogDescription} />
      <SearchMetadata tag="blog_posts_list" />
    </>
  );
}

// Rows are shown a batch at a time; the next batch appears as the reader nears the end, so
// nothing has to be pressed. Twelve fills whole rows at two columns, three or four.
const BATCH = 12;

/** How many of `total` to show, growing by a batch whenever `sentinel` comes near the screen. */
function useGrowing(total: number, resetKey: string): [number, React.RefObject<HTMLDivElement>] {
  const [count, setCount] = useState(BATCH);
  const sentinel = useRef<HTMLDivElement>(null);
  useEffect(() => setCount(BATCH), [resetKey]);
  useEffect(() => {
    const el = sentinel.current;
    if (!el || count >= total) return;
    if (typeof IntersectionObserver === 'undefined') {
      setCount(total);
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) setCount((c) => Math.min(total, c + BATCH));
      },
      {rootMargin: '900px 0px'},
    );
    io.observe(el);
    return () => io.disconnect();
  }, [count, total]);
  return [count, sentinel];
}

function BlogListPageContent(props: Props): ReactNode {
  const {items, sidebar} = props;
  const {writing, themes} = usePluginData('ocl-lab-data') as LabData;
  const themeOf = (item: Item) =>
    writing.find((e) => item.content.metadata.permalink.endsWith(e.permalink))?.theme;
  const present = themes.filter((t) => items.some((i) => themeOf(i) === t.id));

  // The theme lives in the address, so a group of pieces can be linked to. It is read after
  // the page has loaded: the server renders one page, and it has no theme chosen.
  const history = useHistory();
  const {search} = useLocation();
  const [theme, setTheme] = useState<string | null>(null);
  useEffect(() => {
    const asked = new URLSearchParams(search).get('theme');
    setTheme(themes.some((t) => t.id === asked) ? asked : null);
  }, [search, themes]);
  const choose = (id: string | null) => history.replace({search: id ? `?theme=${id}` : ''});
  const [stage, setStage] = useState('');
  const [kind, setKind] = useState('');

  const stages = STAGES.filter((s) => items.some((i) => statusOf(i) === s));
  const kinds = [...new Set(items.map(kindOfItem))];

  const shown = items.filter(
    (item) =>
      (!theme || themeOf(item) === theme) &&
      (!stage || statusOf(item) === stage) &&
      (!kind || kindOfItem(item) === kind),
  );
  // The front is for arriving. Once a filter is on, every match gets the same size.
  const filtered = Boolean(theme || stage || kind);
  const front = !filtered && items.length > 0 ? layOut(items) : null;
  const rows = front ? front.rest : shown;
  const [count, sentinel] = useGrowing(rows.length, `${theme}|${stage}|${kind}`);

  return (
    <BlogLayout sidebar={sidebar}>
      <div className="ocl-index ocl-garden ocl-gazette">
        <header className="ocl-gazette__head">
          <h1 className="ocl-gazette__name">Writing</h1>
          <p className="ocl-gazette__lede">
            Notes, essays, and journal entries, written while the research is
            still provisional. Pieces revised in place live in the{' '}
            <Link to="/notebook">notebook</Link>.
          </p>
        </header>

        <div className="ocl-garden__filters">
          <div className="ocl-garden__topics" role="group" aria-label="Themes">
            <span className="ocl-garden__topicsLabel">Themes</span>
            {present.map((t) => (
              <button
                key={t.id}
                type="button"
                className="ocl-garden__topic"
                aria-pressed={theme === t.id}
                onClick={() => choose(theme === t.id ? null : t.id)}>
                {t.label}
              </button>
            ))}
          </div>
          <div className="ocl-garden__selects">
            {stages.length > 0 ? (
              <label className="ocl-garden__select">
                <span className="sr-only">Growth stage</span>
                <select value={stage} onChange={(e) => setStage(e.target.value)}>
                  <option value="">All stages</option>
                  {stages.map((s) => (
                    <option key={s} value={s}>
                      {s[0].toUpperCase() + s.slice(1)}
                    </option>
                  ))}
                </select>
              </label>
            ) : null}
            <label className="ocl-garden__select">
              <span className="sr-only">Kind</span>
              <select value={kind} onChange={(e) => setKind(e.target.value)}>
                <option value="">All kinds</option>
                {kinds.map((k) => (
                  <option key={k} value={k}>
                    {k}
                  </option>
                ))}
              </select>
            </label>
          </div>
        </div>

        {front ? <FrontPage {...front} /> : null}

        {rows.length > 0 ? (
          <section className="ocl-gazette__rows" aria-label={front ? 'Earlier' : 'Matching pieces'}>
            <h2 className="ocl-front__label">
              {front ? 'Earlier' : `${rows.length} ${rows.length === 1 ? 'piece' : 'pieces'}`}
            </h2>
            <div className="ocl-gazette__grid">
              {rows.slice(0, count).map((item) => (
                <Story key={item.content.metadata.permalink} item={item} size="row" />
              ))}
            </div>
          </section>
        ) : null}

        {filtered && rows.length === 0 ? (
          <p className="ocl-garden__empty">Nothing here with those filters.</p>
        ) : null}

        {count < rows.length ? <div ref={sentinel} className="ocl-garden__more" aria-hidden="true" /> : null}

        <section className="ocl-garden__desk" aria-label="At the desk">
          <h2 className="ocl-garden__deskTitle">At the desk</h2>
          <WritingDesk />
        </section>
      </div>
    </BlogLayout>
  );
}

export default function BlogListPage(props: Props): ReactNode {
  return (
    <HtmlClassNameProvider
      className={clsx(
        ThemeClassNames.wrapper.blogPages,
        ThemeClassNames.page.blogListPage,
      )}>
      <BlogListPageMetadata {...props} />
      <BlogListPageStructuredData {...props} />
      <BlogListPageContent {...props} />
    </HtmlClassNameProvider>
  );
}
