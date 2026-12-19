import { themes as prismThemes } from "prism-react-renderer";
import remarkMath from "remark-math";
import rehypeKatex from "rehype-katex";
import remarkPaperRefs from "./plugins/remark-paper-refs.mjs";
import { proseExcerpt } from "./plugins/excerpt";
import type { Config } from "@docusaurus/types";
import type * as Preset from "@docusaurus/preset-classic";

// This runs in Node.js - Don't use client-side code here (browser APIs, JSX...)

const config: Config = {
  title: "Open Concept Lab",
  tagline: "Experiments, writing, and things I built to see whether they work",
  favicon: "img/favicon.svg",

  future: {
    v4: true,
  },

  url: "https://rubix982.github.io",
  baseUrl: "/open-concept-lab/",

  organizationName: "Rubix982",
  projectName: "open-concept-lab",

  onBrokenLinks: "throw",
  /* Was the default warn, and sat at nineteen for long enough to stop being read —
     fifteen of them anchors that existed in the HTML but were never registered, so
     the four worth looking at hid among them. Throwing keeps the count at zero,
     which is the only count anyone checks. */
  // Docusaurus only knows the anchors it generated, so a link to an id written
  // by a component reads as broken here. `scripts/check-anchors.mjs` runs after
  // the build against the real HTML and does catch those, and it is what the
  // build now fails on.
  onBrokenAnchors: "warn",
  onBrokenMarkdownLinks: "warn",

  i18n: {
    defaultLocale: "en",
    locales: ["en"],
  },

  // KaTeX's own stylesheet is imported in src/css/custom.css, so it always
  // matches the installed renderer rather than a pinned CDN version.
  headTags: [
    // Preconnect before the stylesheet request, not after it. Without these the font
    // files wait on a fresh DNS + TLS handshake to a second origin, which is the whole
    // first-paint delay on a cold load.
    {
      tagName: "link",
      attributes: { rel: "preconnect", href: "https://fonts.googleapis.com" },
    },
    {
      tagName: "link",
      attributes: {
        rel: "preconnect",
        href: "https://fonts.gstatic.com",
        crossorigin: "anonymous",
      },
    },
  ],

  stylesheets: [
    "https://fonts.googleapis.com/css2?family=Newsreader:ital,opsz,wght@0,6..72,300;0,6..72,400;0,6..72,500;0,6..72,600;1,6..72,300;1,6..72,400;1,6..72,500&family=Lato:ital,wght@0,300;0,400;0,700;1,400&family=IBM+Plex+Mono:wght@400;500&family=Noto+Nastaliq+Urdu:wght@400;600&display=swap",
  ],

  plugins: [
    [
      "./plugins/lab-data.ts",
      { blogDir: "blog", routeBasePath: "writing" },
    ],
  ],

  // Search runs in the browser against an index built with the site, so there
  // is no service to sign up for and nothing leaves the page.
  themes: [
    [
      "@easyops-cn/docusaurus-search-local",
      {
        hashed: true,
        indexDocs: true,
        docsDir: "notebook",
        docsRouteBasePath: "notebook",
        indexBlog: true,
        blogRouteBasePath: "writing",
        indexPages: true,
        highlightSearchTermsOnTargetPage: true,
        searchResultLimits: 10,
        searchBarShortcutHint: true,
        explicitSearchResultPath: true,
      },
    ],
  ],

  presets: [
    [
      "classic",
      {
        docs: {
          path: "notebook",
          routeBasePath: "notebook",
          sidebarPath: "./sidebars.ts",
          showLastUpdateTime: true,
          breadcrumbs: false,
          remarkPlugins: [remarkMath, remarkPaperRefs],
          rehypePlugins: [rehypeKatex],
        },
        blog: {
          path: "blog",
          routeBasePath: "writing",
          blogTitle: "Writing",
          blogDescription:
            "Dated notes and essays from an ongoing research practice.",
          // No "recent posts" rail: it duplicated /writing and cost the
          // contents column the width it needed.
          blogSidebarCount: 0,
          showReadingTime: true,
          // One page: the index shows cards in batches as the reader scrolls
          // (src/theme/BlogListPage), so there is no "Older entries" link to press.
          postsPerPage: "ALL",
          feedOptions: { type: null },
          remarkPlugins: [remarkMath, remarkPaperRefs],
          rehypePlugins: [rehypeKatex],
          onInlineTags: "warn",
          onInlineAuthors: "warn",
          // The /writing cards summarise from the standfirst or the first
          // paragraph, never from a truncation marker, so a missing one is fine.
          onUntruncatedBlogPosts: "ignore",
          // A post's card and its search description come from its first
          // paragraph. Docusaurus's own excerpt keeps the text inside a note
          // and drops the phrase it hangs on, so rebuild it from the prose.
          processBlogPosts: async ({ blogPosts }) =>
            blogPosts.map((post) => {
              if (post.metadata.frontMatter.description) return post;
              const description = proseExcerpt(post.content);
              return description
                ? { ...post, metadata: { ...post.metadata, description } }
                : post;
            }),
        },
        theme: {
          customCss: "./src/css/custom.css",
        },
        sitemap: {
          lastmod: "date",
          changefreq: null,
          priority: null,
        },
      } satisfies Preset.Options,
    ],
  ],

  themeConfig: {
    colorMode: {
      // Light is the design; the OS preference does not override it. The
      // toggle still works for anyone who wants dark.
      defaultMode: "light",
      respectPrefersColorScheme: false,
    },
    metadata: [
      { name: "author", content: "Saif Ul Islam" },
      {
        name: "description",
        content:
          "Open Concept Lab — research writing on knowledge editing, interpretability, and what a model believes.",
      },
    ],
    navbar: {
      title: "Open Concept Lab",
      hideOnScroll: false,
      logo: {
        src: "img/favicon.svg",
        alt: "",
        width: 22,
        height: 22,
      },
      items: [
        { to: "/writing", label: "Writing", position: "left" },
        // Research is muted for now (owner, 2026-12-13): the page still builds at /research, it is
        // just not in the navigation. Uncomment to bring the tab back.
        // { to: "/research", label: "Research", position: "left" },
        {
          type: "docSidebar",
          sidebarId: "notebookSidebar",
          position: "left",
          label: "Notebook",
        },
        { to: "/labs", label: "Labs", position: "left" },
        { to: "/reading", label: "Reading", position: "left" },
        { to: "/agentic", label: "Agentic", position: "left" },
        { to: "/graphics", label: "Graphics", position: "left" },
        { to: "/packages", label: "Packages", position: "left" },
        // The four stages of a thing I make, as one path from an idea to a
        // tool in use (src/components/MakingMenu.tsx). One menu, so the bar
        // keeps its room; on a phone it is the theme's plain list.
        {
          type: "custom-making",
          label: "Making",
          position: "left",
          items: [
            { to: "/someday", label: "Someday" },
            { to: "/unfinished", label: "Unfinished" },
            { to: "/built", label: "Built" },
            { to: "/shipped", label: "Shipped" },
          ],
        },
        { type: "search", position: "right" },
        { to: "/about", label: "About", position: "right" },
        // Icon-only on a wide screen; the label still shows in the mobile menu.
        {
          href: "https://www.linkedin.com/in/suislam",
          label: "LinkedIn",
          position: "right",
          className: "ocl-nav-icon ocl-nav-icon--linkedin",
          "aria-label": "LinkedIn profile",
        },
        {
          href: "https://github.com/Rubix982/open-concept-lab",
          label: "Source",
          position: "right",
          className: "ocl-nav-icon ocl-nav-icon--github",
          "aria-label": "Source on GitHub",
        },
      ],
    },
    footer: {
      style: "light",
      links: [],
      copyright: `Written by Saif Ul Islam. Nothing here is peer reviewed. · <a href="/open-concept-lab/someday">Someday</a>`,
    },
    docs: {
      sidebar: { hideable: false, autoCollapseCategories: false },
    },
    tableOfContents: {
      minHeadingLevel: 2,
      maxHeadingLevel: 3,
    },
    prism: {
      theme: prismThemes.oneLight,
      darkTheme: prismThemes.nightOwl,
      additionalLanguages: ["bash", "python", "json", "yaml", "diff"],
    },
  } satisfies Preset.ThemeConfig,
};

export default config;
