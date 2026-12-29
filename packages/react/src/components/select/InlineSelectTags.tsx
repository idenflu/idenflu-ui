import * as React from 'react';
import { type Size } from '../../shared/types';
import { type SelectOption } from './Select';
import { Chip } from '../chip/Chip';
import { useLocale } from '../locale/LocaleProvider';

const useClientLayoutEffect = typeof window === 'undefined' ? React.useEffect : React.useLayoutEffect;
function tagLimit(value: number | 'responsive' | undefined) {
  return typeof value === 'number' && Number.isInteger(value) && value >= 0 ? value : Infinity;
}

interface InlineSelectTagsProps {
  label: string;
  placeholder: string;
  options: readonly SelectOption[];
  customValues?: readonly React.ReactNode[];
  size?: Size;
  disabled?: boolean;
  readOnly?: boolean;
  maxVisibleTags?: number | 'responsive';
  open: boolean;
  listId: string;
  /** Read-only fields open this panel from the count to list every selected value. */
  valuesOpen?: boolean;
  valuesId?: string;
  onValuesOpenChange?: (open: boolean) => void;
  onRemove: (value: string) => void;
  onOpen: () => void;
  onFocusControl: () => void;
}

export function InlineSelectTags({label, placeholder, options, customValues, size, disabled, readOnly, maxVisibleTags, open, listId, valuesOpen = false, valuesId, onValuesOpenChange, onRemove, onOpen, onFocusControl}: InlineSelectTagsProps) {
  const text = useLocale().messages.select;
  const host = React.useRef<HTMLDivElement>(null);
  const measure = React.useRef<HTMLDivElement>(null);
  const focusControl = React.useRef(onFocusControl);
  focusControl.current = onFocusControl;
  // Disabled tags cannot open a list, so they wrap and show every selected value instead of a count.
  const limit = disabled ? Infinity : tagLimit(maxVisibleTags);
  const [fitted, setFitted] = React.useState(() => Math.min(options.length, limit));
  const visibleCount = disabled ? options.length : Math.min(fitted, options.length, limit);
  const hiddenCount = options.length - visibleCount;
  // Too narrow for one removable tag: the first name stays without its remove button.
  const [narrow, setNarrow] = React.useState(false);
  const compact = narrow && !disabled && !readOnly && visibleCount === 1;
  const valuesChange = React.useRef(onValuesOpenChange);
  valuesChange.current = onValuesOpenChange;

  React.useEffect(() => {
    if (valuesOpen && !hiddenCount) valuesChange.current?.(false);
  }, [valuesOpen, hiddenCount]);

  useClientLayoutEffect(() => {
    const element = host.current, metrics = measure.current;
    const win = element?.ownerDocument.defaultView;
    if (disabled || !element || !metrics || !win) return;
    let active = true;
    const update = () => {
      if (!active) return;
      const style = win.getComputedStyle(element);
      const available = element.clientWidth - (parseFloat(style.paddingLeft) || 0) - (parseFloat(style.paddingRight) || 0);
      if (available <= 0) { setFitted(Math.min(options.length, limit)); setNarrow(false); return; }
      const gap = parseFloat(style.columnGap) || 0;
      const widths = [...metrics.querySelectorAll<HTMLElement>('[data-tag-metric]')].map(node => node.getBoundingClientRect().width);
      const moreWidth = metrics.querySelector<HTMLElement>('[data-more-metric]')?.getBoundingClientRect().width || 0;
      const allWidth = widths.reduce((sum, width) => sum + width, 0) + Math.max(0, widths.length - 1) * gap;
      let count = 0, used = 0, nameOnly = false;
      if (widths.length <= limit && allWidth <= available) count = widths.length;
      else {
        const budget = available - moreWidth - gap;
        while (count < Math.min(widths.length, limit)) {
          const next = used + (count ? gap : 0) + widths[count];
          if (next > budget) break;
          used = next;
          count++;
        }
        if (!count && limit > 0 && widths.length) {
          // The list removes an editable value too, unless the option is unavailable.
          nameOnly = !readOnly && !options[0].disabled;
          // Otherwise keep one recognizable label when it can be truncated beside the count.
          if (nameOnly || budget >= Math.min(widths[0], 56)) count = 1;
        }
      }
      const focused = element.ownerDocument.activeElement as HTMLElement | null;
      const index = focused?.getAttribute('data-selected-tag-index');
      if (element.contains(focused) && ((index != null && (nameOnly || Number(index) >= count)) || (focused?.matches('button.idsSelect-more') && count === options.length))) focusControl.current();
      element.style.setProperty('--_ids-select-more-width', `${moreWidth}px`);
      setFitted(count);
      setNarrow(nameOnly);
    };
    update();
    const Observer = (win as Window & {ResizeObserver?: typeof ResizeObserver}).ResizeObserver;
    const observer = Observer ? new Observer(update) : null;
    observer?.observe(element);
    for (const node of metrics.children) observer?.observe(node);
    win.addEventListener('resize', update);
    void element.ownerDocument.fonts?.ready.then(update);
    return () => { active = false; observer?.disconnect(); win.removeEventListener('resize', update); };
  }, [options, customValues, limit, disabled, readOnly, text]);

  const renderTag = (option: SelectOption, position: number, measuring = false) => {
    const index = measuring ? undefined : position;
    const custom = customValues?.[position];
    const className = index === undefined ? "idsSelect-tagMetric" : "idsSelect-tag";
    // An unavailable value stays removable so the user can fix a selection the form will not submit.
    const content = (
      <span className="idsSelect-tagContent" data-unavailable={option.disabled && !disabled ? true : undefined}>
        {custom == null && option.icon && <span className="idsSelect-optionIcon" aria-hidden="true">{option.icon}</span>}
        <span className="idsSelect-tagLabel">{custom ?? option.label}</span>
      </span>
    );

    return readOnly || (compact && !measuring) ? (
      <Chip className={className} size={readOnly ? size : size ?? "md"}>{content}</Chip>
    ) : (
      <Chip
        className={className}
        size={size}
        closable
        closeLabel={text.removeOption(option.label)}
        disabled={index === undefined || disabled}
        data-selected-tag-index={index}
        onClose={index === undefined ? undefined : () => onRemove(option.value)}
      >
        {content}
      </Chip>
    );
  };

  const renderMore = (count: number, measuring = false) => {
    const className = measuring ? "idsSelect-moreMetric" : "idsSelect-more";
    const metric = measuring || undefined;
    const content = text.moreTags(count);
    const name = text.moreTagsLabel(label, count);

    // The read-only count is a disclosure button: it lists the values without opening the combobox.
    return readOnly ? (
      <button
        className={className}
        type="button"
        tabIndex={0}
        data-ids-tag-size="true"
        data-size={size}
        disabled={measuring}
        data-more-metric={metric}
        aria-label={measuring ? undefined : name}
        aria-expanded={measuring ? undefined : valuesOpen}
        aria-controls={measuring ? undefined : valuesId}
        onClick={measuring ? undefined : () => onValuesOpenChange?.(!valuesOpen)}
      >
        {content}
      </button>
    ) : (
      <button
        className={className}
        type="button"
        tabIndex={0}
        disabled={measuring || disabled}
        data-more-metric={metric}
        aria-label={name}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        onClick={measuring ? undefined : onOpen}
      >
        {content}
      </button>
    );
  };

  return (
    <div ref={host} className="idsSelect-tags" data-ids-inline-tags="true" data-overflow={hiddenCount ? true : undefined} data-compact={compact || undefined} role="group" aria-label={text.selectedGroup(label)}>
      {options.length ? (
        options.slice(0, visibleCount).map((option, index) => (
          <React.Fragment key={option.value}>{renderTag(option, index)}</React.Fragment>
        ))
      ) : (
        <span className="idsSelect-placeholder">{placeholder}</span>
      )}
      {hiddenCount > 0 && renderMore(hiddenCount)}
      <div ref={measure} className="idsSelect-metrics" aria-hidden="true">
        {options.map((option, index) => (
          <span key={option.value} className="idsSelect-tagMeasure" data-tag-metric>
            {renderTag(option, index, true)}
          </span>
        ))}
        {renderMore(options.length, true)}
      </div>
    </div>
  );
}
