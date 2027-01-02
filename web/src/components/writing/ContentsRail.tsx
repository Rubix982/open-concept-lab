import { useEffect, useRef, type ReactNode } from "react";
import { useBlogPost } from "@docusaurus/plugin-content-blog/client";
import WritingSwitcher from "@site/src/components/WritingSwitcher";

const ACTIVE = "table-of-contents__link--active";

/**
 * The rail beside an article: how much is left, its own sections, then the
 * other writing, folded. The writing list used to come first, and once it
 * passed twenty entries it pushed every page's sections below the screen.
 *
 * Docusaurus marks the section being read by setting a class on its link. The
 * rail follows that mark twice: the line beside the list fills down to it, and
 * a list too long for the screen scrolls to keep it in view. It moves its own
 * scrollTop, because scrollIntoView would move the page as well.
 *
 * Everything that changes with scrolling is written to the DOM directly, so
 * reading never re-renders the page.
 */
export default function ContentsRail({ toc }: { toc: ReactNode }): ReactNode {
  const rail = useRef<HTMLElement>(null);
  const left = useRef<HTMLSpanElement>(null);
  const { readingTime } = useBlogPost().metadata;
  const minutes = typeof readingTime === "number" ? Math.ceil(readingTime) : undefined;

  useEffect(() => {
    const el = rail.current;
    if (!el) return undefined;
    let frame = 0;

    const update = () => {
      frame = 0;
      const article = document.querySelector<HTMLElement>(".ocl-post .markdown");
      if (article && left.current && minutes) {
        const { top, bottom, height } = article.getBoundingClientRect();
        const read = Math.min(1, Math.max(0, (window.innerHeight * 0.5 - top) / height));
        const started = top < window.innerHeight * 0.5;
        const remaining = Math.ceil(minutes * (1 - read));
        left.current.textContent = !started
          ? `${minutes} min read`
          : bottom < window.innerHeight
            ? "Finished"
            : `${remaining} min left`;
      }

      const list = el.querySelector<HTMLElement>(".ocl-contents__list");
      const link = el.querySelector(`.${ACTIVE}`);
      if (!list) return;
      if (!link) {
        list.style.setProperty("--read-to", "0px");
        return;
      }
      const at = link.getBoundingClientRect();
      list.style.setProperty("--read-to", `${at.bottom - list.getBoundingClientRect().top}px`);
      const box = el.getBoundingClientRect();
      const margin = 48;
      if (at.top < box.top + margin) el.scrollTop -= box.top + margin - at.top;
      else if (at.bottom > box.bottom - margin) el.scrollTop += at.bottom - box.bottom + margin;
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };

    const marks = new MutationObserver(schedule);
    marks.observe(el, { attributes: true, attributeFilter: ["class"], subtree: true });
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    schedule();
    return () => {
      marks.disconnect();
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      if (frame) cancelAnimationFrame(frame);
    };
  }, [minutes]);

  return (
    <aside className="ocl-article__toc" ref={rail}>
      <nav className="ocl-contents" aria-label="On this page">
        <p className="ocl-contents__head">
          <span>On this page</span>
          {minutes ? (
            <span className="ocl-contents__left" ref={left}>
              {minutes} min read
            </span>
          ) : null}
        </p>
        <div className="ocl-contents__list">{toc}</div>
      </nav>
      <WritingSwitcher />
    </aside>
  );
}
