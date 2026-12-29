type TurnStage =
  | "retrieval"
  | "analysis"
  /** How long the reply waited for the verdict, deadline included. */
  | "steer_wait"
  | "interviewer_ttft"
  | "interviewer_total"
  | "summary"
  | "coverage";

type Mark = { stage: TurnStage; ms: number; blocking: boolean };

export class TurnTimer {
  private readonly startedAt = Date.now();
  private readonly marks: Mark[] = [];

  async time<T>(
    stage: TurnStage,
    blocking: boolean,
    run: () => Promise<T>,
  ): Promise<T> {
    const from = Date.now();
    try {
      return await run();
    } finally {
      this.marks.push({ stage, ms: Date.now() - from, blocking });
    }
  }

  /** Record a stage that was not a single awaited call. */
  markSince(stage: TurnStage, from: number, blocking = true): void {
    this.marks.push({ stage, ms: Date.now() - from, blocking });
  }

  /** Milliseconds the candidate waited before anything appeared. */
  blockingMs(): number {
    return this.marks
      .filter((mark) => mark.blocking)
      .reduce((total, mark) => total + mark.ms, 0);
  }

  all(): readonly Mark[] {
    return this.marks;
  }

  /** One line per turn in the server log. */
  log(context: { sessionId: string; roundType?: string | null }): void {
    if (this.marks.length === 0) return;

    const breakdown = this.marks
      .map((mark) => `${mark.stage}=${mark.ms}ms${mark.blocking ? "*" : ""}`)
      .join(" ");

    console.info(
      `[turn-timing] session=${context.sessionId} round=${
        context.roundType ?? "-"
      } blocking=${this.blockingMs()}ms total=${
        Date.now() - this.startedAt
      }ms ${breakdown} (* = before first token)`,
    );
  }
}
