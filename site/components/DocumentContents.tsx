import * as React from "react";
import { KeyboardArrowDownIcon } from "@idenflu/idf-ui-react/icons";
import {
  documentHref,
  groupDocumentSections,
  type DocumentSection,
} from "../document-routes";

type ContentsProps = {
  wide: boolean;
  route: string;
  section?: string;
  sections: DocumentSection[];
  onSelect: (event: React.MouseEvent<HTMLAnchorElement>, id: string) => void;
};

export function DocumentContents({ wide, route, section, sections, onSelect }: ContentsProps) {
  const [active, setActive] = React.useState(section);
  const navigation = React.useRef<HTMLElement>(null);

  React.useLayoutEffect(() => {
    if (!wide) return;
    // Read in document order, even when long lists are grouped by topic.
    const headings = sections.map(item => document.getElementById(item.id))
      .filter((node): node is HTMLElement => !!node);
    if (!headings.length) return;
    let frame = 0;
    function update() {
      frame = 0;
      // Allow one line of reflow around the anchor when the layout changes.
      const style = getComputedStyle(headings[0]);
      const anchor = parseFloat(style.scrollMarginTop);
      const threshold = anchor + (parseFloat(style.lineHeight) || headings[0].offsetHeight);
      const atEnd = window.scrollY > 0 &&
        window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 1;
      let current = headings[0];
      for (const heading of headings) {
        const top = heading.getBoundingClientRect().top;
        if (top > threshold && !atEnd) break;
        current = heading;
        // Several short sections can share the last possible scroll position.
        if (atEnd && heading === document.activeElement && top >= anchor - 1) break;
      }
      setActive(current.id);
    }
    function schedule() {
      if (!frame) frame = requestAnimationFrame(update);
    }
    update();
    const observer = new ResizeObserver(schedule);
    const content = headings[0].closest(".route-view");
    if (content) observer.observe(content);
    window.addEventListener("resize", schedule);
    window.addEventListener("scroll", schedule, { passive: true });
    document.addEventListener("focusin", schedule);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", schedule);
      window.removeEventListener("scroll", schedule);
      document.removeEventListener("focusin", schedule);
      cancelAnimationFrame(frame);
    };
  }, [wide, sections]);

  React.useLayoutEffect(() => {
    const nav = navigation.current;
    const link = nav?.querySelector('[aria-current="location"]');
    if (!wide || !nav || !link) return;
    // Reveal the active link without moving keyboard focus or the document.
    const reveal = () => {
      const list = nav.getBoundingClientRect();
      const item = link.getBoundingClientRect();
      if (item.top < list.top) nav.scrollTop += item.top - list.top;
      else if (item.bottom > list.bottom) nav.scrollTop += item.bottom - list.bottom;
    };
    reveal();
    const observer = new ResizeObserver(reveal);
    observer.observe(nav);
    return () => observer.disconnect();
  }, [active, wide, sections]);

  const link = (item: DocumentSection) => (
    <a
      key={item.id}
      href={documentHref(route, item.id)}
      aria-current={(wide ? active : section) === item.id ? "location" : undefined}
      onClick={event => onSelect(event, item.id)}
    >
      {item.title}
    </a>
  );
  const links = (
    <nav ref={navigation} aria-label="이 페이지 목차">
      {sections.length > 8 ? (
        groupDocumentSections(sections).map(group => (
          <div className="docs-toc-group" key={group.title}>
            <span>{group.title}</span>
            <div>{group.sections.map(link)}</div>
          </div>
        ))
      ) : (
        <div className="docs-toc-links">{sections.map(link)}</div>
      )}
    </nav>
  );

  return wide ? (
    <div className="docs-toc">
      <p>이 페이지 목차</p>
      {links}
    </div>
  ) : (
    <details className="docs-toc">
      <summary>이 페이지 목차 <KeyboardArrowDownIcon /></summary>
      {links}
    </details>
  );
}
