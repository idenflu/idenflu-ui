import * as React from "react";

export type LatestRequestState<Args, Data> = {
  status: "idle" | "loading" | "error" | "success";
  /** Conditions of the last request, answered or not. */
  args?: Args;
  /** Last successful answer. It stays while the next request runs or fails. */
  data?: Data;
  error?: unknown;
};

/**
 * Runs one query at a time for one target. Starting a request aborts the previous one, and an
 * answer that still arrives for an aborted request never reaches the state. Each call to the hook
 * keeps its own request, so separate queries on one screen do not cancel each other.
 *
 * Use it for queries only. Aborting a save or a delete does not undo what the server already did.
 */
export function useLatestRequest<Args, Data>(
  request: (args: Args, signal: AbortSignal) => Promise<Data>,
  initial?: { args: Args; data: Data }
) {
  const [state, setState] = React.useState<LatestRequestState<Args, Data>>(() =>
    initial ? { status: "success", ...initial } : { status: "idle" }
  );
  const current = React.useRef<AbortController | null>(null);
  // The screen that sent the request is gone, so its answer has nowhere to go.
  React.useEffect(() => () => current.current?.abort(), []);

  const run = async (args: Args) => {
    current.current?.abort();
    const controller = new AbortController();
    current.current = controller;
    setState((previous) => ({ status: "loading", args, data: previous.data }));
    try {
      const data = await request(args, controller.signal);
      if (!controller.signal.aborted) setState({ status: "success", args, data });
    } catch (error) {
      if (!controller.signal.aborted) setState((previous) => ({ status: "error", args, data: previous.data, error }));
    }
  };
  /** Sends the last conditions again, not what the user has typed since. */
  const retry = () => {
    if (state.args !== undefined) void run(state.args);
  };
  /** Drops the target together with its request and its result. */
  const clear = () => {
    current.current?.abort();
    current.current = null;
    setState({ status: "idle" });
  };
  return { ...state, run, retry, clear };
}
