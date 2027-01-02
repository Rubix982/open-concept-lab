import type { ReactNode } from "react";
import clsx from "clsx";
import Layout from "@theme/Layout";
import { useLocation } from "@docusaurus/router";
import { usePluginData } from "@docusaurus/useGlobalData";
import type { LabData } from "@site/plugins/lab-data";
import ContentsRail from "@site/src/components/writing/ContentsRail";
import { SideRail } from "@site/src/components/writing/Related";
import type { Props } from "@theme/BlogLayout";

/**
 * The article, and the rails beside it.
 *
 * Up to 1700px there are two columns: the article, then its contents. Past
 * that there are three, because two left half of a large screen empty: contents
 * on the left, the article, and where to go next on the right. A piece with no
 * headings has no contents, so it gets the last two. The prose keeps
 * its line length at every width; the type, the pictures and the rails grow.
 *
 * The article has its own column and figures are bounded by it, so a figure
 * landing on a rail is not expressible rather than merely avoided.
 *
 * The list and tag pages use this layout too, without rails. The rails read the
 * post's context, which only exists on a post, hence the check.
 */
export default function BlogLayout(props: Props): ReactNode {
  const { toc, children, ...layoutProps } = props;
  const { pathname } = useLocation();
  const { writing } = usePluginData("ocl-lab-data") as LabData;
  const here = pathname.replace(/\/$/, "");
  const post = writing.some((e) => here.endsWith(e.permalink));

  return (
    <Layout {...layoutProps}>
      <div
        className={clsx("ocl-article", {
          "ocl-article--toc": Boolean(toc),
          "ocl-article--post": post,
        })}
      >
        <main className="ocl-article__body">{children}</main>
        {post && toc ? <ContentsRail toc={toc} /> : null}
        {post ? <SideRail /> : null}
      </div>
    </Layout>
  );
}
