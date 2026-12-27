import * as React from "react";
import type { GanttChartMessages } from "../locale/gantt-chart-messages";
import { LinkOffIcon, PlusIcon } from "../../icons";
import { searchKey } from "../../shared/search-key";
import { Button } from "../button/Button";
import { Dialog, DialogActions, DialogContent, DialogTitle } from "../dialog/Dialog";
import { IconButton } from "../icon-button/IconButton";
import { SearchSelect, Select } from "../select/Select";
import { linkGuard, sameLink } from "./gantt-dependencies";
import type { TaskLink, TaskPlan } from "./gantt-model";
import type { TaskText } from "./gantt-text";
import type { GanttChartDependencyType } from "./gantt-types";

export interface LinkRequest {
  /** Counts the requests, so each one starts with its own values. */
  id: number;
  /** Key of the task whose predecessors are shown, or empty. */
  key: string;
  /** Key of the predecessor that was pressed, or empty. */
  from: string;
}

interface Draft { id: number; from: string; type: GanttChartDependencyType }

const types: readonly GanttChartDependencyType[] = ["FS", "SS", "FF", "SF"];
/** Tasks listed for one search text. A list of thousands is searched, not scrolled. */
const optionCount = 50;

interface Props {
  plans: readonly TaskPlan[];
  links: readonly TaskLink[];
  /** IDs by position in the plans while the chart shows them. */
  ids: readonly string[] | null;
  text: Required<GanttChartMessages>;
  texts: TaskText;
  /** Receives the rows that changed, with all of their links. */
  onSave: (next: ReadonlyMap<number, readonly TaskLink[]>) => void;
  onClose: () => void;
}

/** Everything that pulling a link does, with fields. It is the way in for keys, touch and screen readers. */
export function GanttLinkEditor({ request, ...form }: Props & { request: LinkRequest | null }) {
  // The content stays while the dialog closes.
  const [last, setLast] = React.useState(request);
  const first = React.useRef<HTMLInputElement>(null);
  if (request && request !== last) setLast(request);
  return (
    <Dialog size="md" open={request !== null} onOpenChange={(open) => { if (!open) form.onClose(); }} initialFocusRef={first}>
      <DialogTitle>{form.text.linkTasks}</DialogTitle>
      {last && <LinkForm key={last.id} {...form} request={last} firstRef={first} />}
    </Dialog>
  );
}

function LinkForm({ request, plans, links, ids, text, texts, onSave, onClose, firstRef }: Props & {
  request: LinkRequest;
  firstRef: React.RefObject<HTMLInputElement | null>;
}) {
  const formId = React.useId();
  const [key, setKey] = React.useState(request.key);
  // Tasks that were changed keep their rows while another one is shown.
  const [drafts, setDrafts] = React.useState<ReadonlyMap<string, readonly Draft[]>>(new Map());
  const [fresh, setFresh] = React.useState<number | null>(null);
  const count = React.useRef(0);
  const add = React.useRef<HTMLButtonElement>(null);
  const places = React.useMemo(() => new Map(plans.map((plan, at) => [plan.key, at])), [plans]);
  const at = places.get(key) ?? -1;
  const saved = (row: number): Draft[] =>
    links.flatMap(({ from, to, type }) => (to === row ? [{ id: -1 - from, from: plans[from].key, type }] : []));
  const rows = drafts.get(key) ?? (at < 0 ? [] : saved(at));
  const change = (next: readonly Draft[]) => setDrafts(new Map(drafts).set(key, next));
  const linkOf = (to: number, { from, type }: Draft): TaskLink | null =>
    places.has(from) ? { from: places.get(from)!, to, type } : null;

  /** The links as they would be, with the row they stand in. */
  const planned = React.useMemo(() => {
    const changed = new Set([...drafts.keys()].map((task) => places.get(task)));
    const list: { link: TaskLink; draft: Draft | null }[] = links.flatMap((link) => (changed.has(link.to) ? [] : [{ link, draft: null }]));
    for (const [task, own] of drafts) {
      const to = places.get(task);
      if (to !== undefined) for (const draft of own) {
        const link = linkOf(to, draft);
        if (link) list.push({ link, draft });
      }
    }
    return list;
  }, [drafts, links, places]);
  const others = (row: number, draft: Draft) =>
    planned.filter((item) => item.draft !== draft && !(item.draft === null && item.link.to === row && plans[item.link.from].key === draft.from)).map(({ link }) => link);

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    // A form around the chart is not submitted with it.
    event.stopPropagation();
    const next = new Map<number, readonly TaskLink[]>();
    for (const [task, own] of drafts) {
      const to = places.get(task);
      if (to === undefined) continue;
      const list: TaskLink[] = [];
      for (const draft of own) {
        const link = linkOf(to, draft);
        // A row without a predecessor was never filled in.
        if (!link) continue;
        if (linkGuard(plans, others(to, draft), "to")(link)) {
          setKey(task);
          setFresh(draft.id);
          return;
        }
        list.push(link);
      }
      const before = links.filter((link) => link.to === to);
      if (list.length !== before.length || list.some((link, index) => !sameLink(link, before[index]))) next.set(to, list);
    }
    if (next.size) onSave(next);
    else onClose();
  };
  return (
    <>
      <DialogContent>
        <form id={formId} noValidate className="idsGanttChart-editor" onSubmit={submit}>
          <TaskSelect
            ref={firstRef}
            label={text.linkTask}
            plans={plans}
            ids={ids}
            value={key}
            texts={texts}
            refusal={(row) => (plans[row].task.readOnly ? text.linkLocked : null)}
            onValueChange={setKey}
          />
          {at >= 0 && (
            <>
              {rows.map((draft, index) => (
                <LinkFields
                  key={`${key} ${draft.id}`}
                  number={index + 1}
                  at={at}
                  draft={draft}
                  focus={draft.id === fresh || (request.from !== "" && key === request.key && draft.from === request.from && fresh === null)}
                  others={others}
                  plans={plans}
                  places={places}
                  ids={ids}
                  text={text}
                  texts={texts}
                  onChange={(next) => change(rows.map((row) => (row === draft ? next : row)))}
                  onRemove={() => {
                    change(rows.filter((row) => row !== draft));
                    add.current?.focus();
                  }}
                />
              ))}
              {!rows.length && <div className="idsGanttChart-noLinks">{text.noPredecessors}</div>}
              <Button
                ref={add}
                size="sm"
                variant="outline"
                color="secondary"
                className="idsGanttChart-addLink"
                onClick={() => {
                  count.current += 1;
                  setFresh(count.current);
                  change([...rows, { id: count.current, from: "", type: "FS" }]);
                }}
              >
                <PlusIcon />
                {text.addPredecessor}
              </Button>
            </>
          )}
        </form>
      </DialogContent>
      <DialogActions>
        <Button variant="outline" color="secondary" onClick={onClose}>{text.cancel}</Button>
        <Button type="submit" form={formId}>{text.save}</Button>
      </DialogActions>
    </>
  );
}

function LinkFields({ number, at, draft, focus, others, plans, places, ids, text, texts, onChange, onRemove }: {
  number: number;
  at: number;
  draft: Draft;
  focus: boolean;
  others: (row: number, draft: Draft) => TaskLink[];
  plans: readonly TaskPlan[];
  places: ReadonlyMap<string, number>;
  ids: readonly string[] | null;
  text: Required<GanttChartMessages>;
  texts: TaskText;
  onChange: (next: Draft) => void;
  onRemove: () => void;
}) {
  const task = React.useRef<HTMLInputElement>(null), type = React.useRef<HTMLButtonElement>(null);
  React.useEffect(() => {
    // The dialog moves the focus when it opens, so a pressed link waits for it.
    if (!focus) return;
    const timer = setTimeout(() => (draft.from ? type.current : task.current)?.focus());
    return () => clearTimeout(timer);
  }, [focus]);
  const guard = linkGuard(plans, others(at, draft), "to");
  const refusal = (from: number, kind = draft.type) => {
    const name = from === at ? "linkSelf" : guard({ from, to: at, type: kind });
    return name && text[name];
  };
  const from = places.get(draft.from), problem = from === undefined ? null : refusal(from);
  return (
    <div role="group" aria-label={text.linkNumber(number)} className="idsGanttChart-linkFields">
      <TaskSelect
        ref={task}
        label={text.linkPredecessor}
        plans={plans}
        ids={ids}
        value={draft.from}
        texts={texts}
        refusal={refusal}
        error={problem ?? undefined}
        onValueChange={(value) => onChange({ ...draft, from: value })}
      />
      <Select
        ref={type}
        label={text.linkTypeField}
        options={types.map((value) => ({ value, label: text.linkType(value) }))}
        value={draft.type}
        onValueChange={(value) => onChange({ ...draft, type: value as GanttChartDependencyType })}
      />
      <IconButton label={text.removePredecessor(number)} tooltip onClick={onRemove}><LinkOffIcon /></IconButton>
    </div>
  );
}

/** Finds a task by its name, or by the ID that the chart shows. Those that cannot be chosen say why. */
const TaskSelect = React.forwardRef<HTMLInputElement, {
  label: string;
  plans: readonly TaskPlan[];
  ids: readonly string[] | null;
  /** Key of the chosen task. */
  value: string;
  texts: TaskText;
  refusal: (at: number) => string | null;
  error?: string;
  onValueChange: (value: string) => void;
}>(function TaskSelect({ label, plans, ids, value, texts, refusal, error, onValueChange }, ref) {
  const [query, setQuery] = React.useState("");
  const nameAt = (at: number) => (ids ? `${ids[at]} ${plans[at].task.name}` : plans[at].task.name);
  const option = (at: number) => {
    const plan = plans[at], reason = plan.key === value ? null : refusal(at);
    const place = [plan.parent >= 0 && plans[plan.parent].task.name, texts.period(plan)].filter(Boolean).join(", ");
    return { value: plan.key, label: nameAt(at), disabled: reason !== null, description: reason ?? (place || undefined) };
  };
  const { rows, more } = React.useMemo(() => {
    const wanted = searchKey(query), seen = new Set<string>();
    // The task with this ID comes first, then those whose ID begins with it, such as its subtasks.
    const found: number[][] = [[], [], []];
    plans.forEach(({ task }, at) => {
      // A repeated ID always means its first task.
      if (seen.has(task.id)) return;
      seen.add(task.id);
      const id = ids && wanted ? searchKey(ids[at]) : "";
      if (id && id.startsWith(wanted)) found[id === wanted ? 0 : 1].push(at);
      else if (searchKey(nameAt(at)).includes(wanted)) found[2].push(at);
    });
    const all = found.flat();
    return { rows: all.slice(0, optionCount), more: Math.max(0, all.length - optionCount) };
  }, [plans, ids, query]);
  const chosen = plans.findIndex((plan) => plan.key === value);
  return (
    <SearchSelect
      ref={ref}
      label={label}
      searchMode="server"
      options={rows.map(option)}
      selectedOptions={chosen >= 0 ? [option(chosen)] : []}
      value={chosen >= 0 ? value : ""}
      onQueryChange={setQuery}
      onValueChange={(next) => { if (next) onValueChange(next); }}
      error={error}
      listNote={more > 0 ? texts.text.moreTasks(more) : undefined}
    />
  );
});
