"use client";

import { useState } from "react";

import { toUserMessage } from "@/shared/lib/user-facing-error";

type ActionState =
  { kind: "idle" | "pending" | "done" } | { kind: "error"; message: string };

/**
 * Runs one account action and tracks how it went. `run` resolves to whether it
 * succeeded; anything the action throws becomes the message to show.
 */
export function useAccountAction(
  action: () => Promise<void>,
  fallbackMessage: string,
) {
  const [state, setState] = useState<ActionState>({ kind: "idle" });

  const run = async (): Promise<boolean> => {
    setState({ kind: "pending" });
    try {
      await action();
      setState({ kind: "done" });
      return true;
    } catch (error) {
      setState({
        kind: "error",
        message: toUserMessage(error, fallbackMessage),
      });
      return false;
    }
  };

  return {
    run,
    isPending: state.kind === "pending",
    isDone: state.kind === "done",
    error: state.kind === "error" ? state.message : null,
  };
}
