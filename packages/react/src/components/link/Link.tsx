import * as React from "react";
import { cva } from "class-variance-authority";
import { useLinkElement } from "../../shared/use-link-element";
import { ExternalLinkIcon } from "../../icons";
import { useLocale } from "../locale/LocaleProvider";

const linkClasses = cva("idsLink-root", {
  variants: {
    color: {
      accent: "idsLink-accent",
      inherit: "idsLink-inherit",
    },
    underline: {
      always: "idsLink-underlined",
      hover: "idsLink-underlineOnHover",
    },
  },
});

interface LinkBaseProps
  extends Omit<React.AnchorHTMLAttributes<HTMLAnchorElement>, "color"> {
  /**
   * 링크의 글자색입니다. accent는 강조 색, inherit은 주변 글자색을 사용합니다.
   * @defaultValue 'accent'
   */
  color?: "accent" | "inherit";
  /**
   * 밑줄을 표시하는 시점입니다. hover는 마우스를 올리거나 키보드로 포커스했을 때만
   * 표시하므로 표나 목록처럼 위치로 링크임을 알 수 있는 곳에 사용합니다.
   * @defaultValue 'always'
   */
  underline?: "always" | "hover";
  /**
   * 링크 끝에 외부 링크 아이콘을 표시합니다. 아이콘은 장식이므로 새 탭에서 열린다는
   * 안내는 이 값과 관계없이 target이 _blank일 때 접근 가능한 이름에 붙습니다.
   * @defaultValue target이 _blank이면 true, 아니면 false
   */
  showExternalIcon?: boolean;
  /**
   * 앱의 라우터가 제공하는 링크 요소입니다. 주소는 이 요소에 지정하고, 내용은 Link의
   * children으로 넣습니다. 이 요소는 전달받은 className, 이벤트와 ref를 실제 a
   * 요소에 연결해야 합니다. 생략하면 href로 a 요소를 만들므로 둘 중 하나는 반드시
   * 지정합니다.
   * @defaultValue undefined
   * @example
   * ```tsx
   * import { Link as RouterLink } from 'react-router';
   *
   * <Link render={<RouterLink to="/projects/1" />}>물류 센터 이전</Link>
   * ```
   */
  render?: React.ReactElement;
}

/** An anchor without a destination is neither a link nor focusable, so one is required. */
export type LinkProps = LinkBaseProps &
  ({ href: string } | { render: React.ReactElement });

/**
 * A text link inside sentences, tables and lists. It takes its size and weight from the
 * text around it. Use ButtonLink for a link that looks like a button.
 */
export const Link = React.forwardRef<HTMLAnchorElement, LinkProps>(
  function Link(
    {
      color = "accent",
      underline = "always",
      showExternalIcon,
      render,
      className,
      children,
      ...props
    },
    ref
  ) {
    const { opensInNewTab } = useLocale().messages.link;
    const own = render?.props as LinkBaseProps | undefined;
    const newTab = (props.target ?? own?.target) === "_blank";
    const external = showExternalIcon ?? newTab;
    const label = children === undefined ? own?.children : children;
    return useLinkElement(
      render,
      {
        ...props,
        className: linkClasses({ color, underline, className }),
        children:
          newTab || external ? (
            <>
              {label}
              {newTab && (
                <span className="idsLink-note">{` (${opensInNewTab})`}</span>
              )}
              {external && (
                <span className="idsLink-external" aria-hidden="true">
                  <ExternalLinkIcon className="idsLink-externalIcon" />
                </span>
              )}
            </>
          ) : (
            label
          ),
      },
      ref
    );
  }
);
