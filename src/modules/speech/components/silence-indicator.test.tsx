import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { SILENCE_WARN_AT_MS } from "@/modules/speech/domain/silence-detection";

import { SilenceIndicator } from "./silence-indicator";

describe("SilenceIndicator", () => {
  it("draws nothing while the candidate is still speaking", () => {
    expect(renderToStaticMarkup(<SilenceIndicator deadline={null} />)).toBe("");
  });

  it("draws nothing on its first render, before it has read the clock", () => {
    expect(
      renderToStaticMarkup(
        <SilenceIndicator
          deadline={{
            atMs: Date.now() + SILENCE_WARN_AT_MS,
            pending: "submit",
          }}
        />,
      ),
    ).toBe("");
  });
});
