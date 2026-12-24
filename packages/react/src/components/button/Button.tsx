import { useControlSize } from "../../shared/control-size";
import * as React from "react";
import { cva } from "class-variance-authority";
import { type Size } from "../../shared/types";
import { useClientLayoutEffect } from "../../shared/use-client-layout-effect";
import { useLinkElement } from "../../shared/use-link-element";
import { DecorativeRing } from "../spinner/SpinnerRing";

export type ButtonVariant = "default" | "soft" | "outline" | "ghost";
export type ButtonColor = "primary" | "secondary" | "danger";
export type ButtonSize = Size;

// Prop comments are the IDE help and the docs site API table (npm run docs:api).
// See docs/development/component-documentation.md before editing them.
export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  /**
   * 강조 강도를 정합니다. default는 채운 버튼, soft는 옅은 배경 버튼, outline은
   * 테두리 버튼, ghost는 테두리 없는 버튼입니다. soft는 호버와 눌림에서 배경이
   * 단계적으로 진해지며 secondary에서는 default와 모양이 같습니다. outline과
   * ghost는 호버와 눌림에서만 color 계열의 옅은 배경을 표시하며 ghost가 더
   * 은은합니다.
   * @defaultValue 'default'
   */
  variant?: ButtonVariant;
  /**
   * 색상 계열을 정합니다. primary는 기본 동작, secondary는 보조 동작, danger는
   * 삭제 등 위험한 동작에 사용합니다.
   * @defaultValue 'primary'
   */
  color?: ButtonColor;
  /**
   * 높이와 좌우 여백을 조정합니다. 값을 생략하면 DataGrid 상단 도구처럼 크기를
   * 정하는 상위 컨트롤의 크기를 따르고, 상위 크기가 없으면 md를 사용합니다.
   * 크기를 지정한 ButtonGroup 안에서는 그룹의 높이와 여백이 우선합니다.
   * @defaultValue 상위 컨트롤 크기, 없으면 'md'
   * @example
   * ```tsx
   * // size를 생략한 버튼은 toolbarSize="sm"을 따릅니다.
   * <DataGrid label="프로젝트" rows={rows} columns={columns} toolbarSize="sm"
   *   toolbarActions={<Button>프로젝트 추가</Button>} />
   * ```
   */
  size?: ButtonSize;
  /**
   * 텍스트 버튼이 컨테이너 너비를 채웁니다. 기본 너비는 내용과 좌우 여백에
   * 맞춥니다.
   * @defaultValue false
   */
  fullWidth?: boolean;
  /**
   * 아이콘을 정사각형 버튼에 표시합니다. aria-label 또는 aria-labelledby로
   * 동작의 이름을 지정합니다. 새로 작성할 때는 이름이 필수인 IconButton을 먼저
   * 사용합니다.
   * @defaultValue false
   */
  iconOnly?: boolean;
  /**
   * 스피너를 가운데 표시하고 버튼을 비활성화하며 aria-busy를 true로 설정합니다.
   * 아이콘과 문구 사이의 간격을 포함한 원래 크기를 유지합니다.
   * @defaultValue false
   */
  loading?: boolean;
  /**
   * 네이티브 button의 type입니다. 폼 안의 버튼이 실수로 제출하지 않도록
   * 기본값은 브라우저 기본값인 submit이 아닌 button입니다. 폼 제출에는 submit,
   * 폼 초기화에는 reset을 지정합니다.
   * @defaultValue 'button'
   */
  type?: React.ButtonHTMLAttributes<HTMLButtonElement>["type"];
}

const buttonClasses = cva("idsControl idsButton-root", {
  variants: {
    variant: {
      default: "idsButton-default",
      soft: "idsButton-soft",
      outline: "idsButton-outline",
      ghost: "idsButton-ghost",
    },
    color: {
      primary: "idsButton-primary",
      secondary: "idsButton-secondary",
      danger: "idsButton-danger",
    },
    fullWidth: { true: "idsButton-fullWidth", false: null },
    iconOnly: { true: "idsButton-icon", false: null },
    loading: { true: "idsButton-loading", false: null },
  },
});

/**
 * Loading disables the button, and browsers then move its focus to the body.
 * A button that had focus when loading began takes it back when loading ends,
 * unless focus or a pointer went elsewhere meanwhile or the button is gone.
 */
function useLoadingFocus(
  button: React.RefObject<HTMLButtonElement | null>,
  focused: React.RefObject<boolean>,
  loading: boolean
) {
  const restore = React.useRef(false);
  useClientLayoutEffect(() => {
    const element = button.current;
    if (!element) return;
    const doc = element.ownerDocument;
    const idle = (active: Element | null) =>
      !active || active === doc.body || active === doc.documentElement;
    if (!loading) {
      if (restore.current && !element.disabled && idle(doc.activeElement))
        element.focus({ preventScroll: true });
      restore.current = false;
      focused.current = doc.activeElement === element;
      return;
    }
    restore.current =
      doc.activeElement === element ||
      (focused.current && idle(doc.activeElement));
    if (!restore.current) return;
    const moved = (event: Event) => {
      if (!element.contains(event.target as Node)) restore.current = false;
    };
    doc.addEventListener("focusin", moved, true);
    doc.addEventListener("pointerdown", moved, true);
    return () => {
      doc.removeEventListener("focusin", moved, true);
      doc.removeEventListener("pointerdown", moved, true);
    };
  }, [loading]);
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  function Button(
    {
      variant = "default",
      color = "primary",
      size: sizeProp,
      fullWidth = false,
      iconOnly = false,
      loading = false,
      disabled,
      children,
      className,
      type = "button",
      onFocus,
      onBlur,
      ...props
    },
    ref
  ) {
    const size = useControlSize(sizeProp);
    const element = React.useRef<HTMLButtonElement>(null);
    // Stays true only when loading disabled the button and took its focus. The
    // render-time copy is current even if that blur fires during the commit.
    const focused = React.useRef(false);
    const busy = React.useRef(loading);
    busy.current = loading;
    React.useImperativeHandle(ref, () => element.current!, []);
    useLoadingFocus(element, focused, loading);
    return (
      <button
        {...props}
        ref={element}
        type={type}
        disabled={disabled || loading}
        aria-busy={loading || props["aria-busy"]}
        data-size={size}
        className={buttonClasses({
          variant,
          color,
          fullWidth,
          iconOnly,
          loading,
          className,
        })}
        onFocus={(event) => {
          focused.current = true;
          onFocus?.(event);
        }}
        onBlur={(event) => {
          focused.current = busy.current && event.currentTarget.disabled;
          onBlur?.(event);
        }}
      >
        {loading ? (
          <>
            <span className="idsButton-loadingLabel">{children}</span>
            <DecorativeRing size="sm" color="neutral" className="idsButton-spinner" />
          </>
        ) : (
          children
        )}
      </button>
    );
  }
);

interface ButtonLinkBaseProps
  extends React.AnchorHTMLAttributes<HTMLAnchorElement> {
  /**
   * 강조 강도를 정합니다. 값은 Button과 같습니다.
   * @defaultValue 'default'
   */
  variant?: ButtonVariant;
  /**
   * 색상 계열을 정합니다. 값은 Button과 같습니다.
   * @defaultValue 'primary'
   */
  color?: ButtonColor;
  /**
   * 높이와 좌우 여백을 조정합니다. 상위 컨트롤이나 ButtonGroup의 크기를 따르는
   * 방식도 Button과 같습니다.
   * @defaultValue 상위 컨트롤 크기, 없으면 'md'
   */
  size?: ButtonSize;
  /**
   * 링크가 컨테이너 너비를 채웁니다.
   * @defaultValue false
   */
  fullWidth?: boolean;
  /**
   * 아이콘을 정사각형 링크에 표시합니다. aria-label 또는 aria-labelledby로
   * 이동할 곳의 이름을 지정합니다.
   * @defaultValue false
   */
  iconOnly?: boolean;
  /**
   * 앱의 라우터가 제공하는 링크 요소입니다. 주소는 이 요소에 지정하고, 내용은
   * ButtonLink의 children으로 넣습니다. 이 요소는 전달받은 className, 이벤트와
   * ref를 실제 a 요소에 연결해야 합니다. 생략하면 href로 a 요소를 만들므로 둘 중
   * 하나는 반드시 지정합니다.
   * @defaultValue undefined
   * @example
   * ```tsx
   * import { Link } from 'react-router';
   *
   * <ButtonLink render={<Link to="/projects/new" />}>새 프로젝트</ButtonLink>
   * ```
   */
  render?: React.ReactElement;
}

/** An anchor without a destination is neither a link nor focusable, so one is required. */
export type ButtonLinkProps = ButtonLinkBaseProps &
  ({ href: string } | { render: React.ReactElement });

/**
 * A link that looks like a Button. It navigates like any anchor, so it has no
 * disabled or loading state; use a Button for those.
 */
export const ButtonLink = React.forwardRef<HTMLAnchorElement, ButtonLinkProps>(
  function ButtonLink(
    {
      variant = "default",
      color = "primary",
      size: sizeProp,
      fullWidth = false,
      iconOnly = false,
      render,
      className,
      ...props
    },
    ref
  ) {
    const size = useControlSize(sizeProp);
    return useLinkElement(
      render,
      {
        ...props,
        "data-size": size,
        className: `${buttonClasses({ variant, color, fullWidth, iconOnly })} idsButton-link${
          className ? ` ${className}` : ""
        }`,
      },
      ref
    );
  }
);
