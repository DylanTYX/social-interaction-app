/**
 * Dial feel test: what does the interviewer actually *say* at each setting?
 *
 * The persona experiment measures averages on a good answer. This shows the
 * replies themselves, on the demo's deliberately vague answer, so a person can
 * read whether moving a dial is something a candidate would feel.
 *
 * The vague answer is scored once by the real scorer, and that one verdict is
 * reused for every setting, so only the dial varies. Each setting then goes
 * through the production path: decision engine → steering note → interviewer.
 *
 *   npx tsx -r dotenv/config src/eval/run-dial-feel.ts [--runs=2] [--out=file.md]
 *   (DOTENV_CONFIG_PATH=.env.local)
 */

import { writeFileSync } from "node:fs";

import { analyzeResponse, type AnalysisResult } from "@/lib/response-analyzer";
import {
  decideInterviewAction,
  estimateFollowupDifficulty,
} from "@/lib/decision-engine";
import { buildSteeringBlock } from "@/lib/steering-block";
import {
  generatePersonaPrompt,
  PRESET_PERSONAS,
  type PersonaConfig,
} from "@/lib/persona-engine";
import { detectBehavioralSignals } from "@/lib/text-metrics";
import { UsageCollector } from "@/lib/api/token-usage";
import { completionParams } from "@/lib/model-params";
import { INTERVIEWER_MODEL } from "@/lib/models";
import { formatUsd, summariseCost } from "@/lib/pricing";
import { DIAL_KEYS, neutralPersona } from "./persona-sweeps";
import { STATIC_INTERVIEWER_INSTRUCTIONS } from "@/lib/interviewer-instructions";

const QUESTION =
  "Tell me about yourself, and why you're interested in backend engineering.";
// Answer 1 from the demo, word for word.
const ANSWER =
  "I'm a final-year computer science student, and I want to do backend work because of my internship at a payments startup. I was involved in a project where our team moved part of the payments system to a new database. We decided to do the migration over a weekend and I helped with the testing. It went pretty well overall and it made things significantly faster.";
const SCENARIO =
  "Graduate backend engineer at a payments company, working on payment services and reliability.";

const LEVELS = [1, 3, 5, 7, 10];

function arg(name: string, fallback: string): string {
  const hit = process.argv.find((a) => a.startsWith(`--${name}=`));
  return hit ? hit.slice(name.length + 3) : fallback;
}

async function reply(
  persona: PersonaConfig,
  analysis: AnalysisResult,
  apiKey: string,
  usage: UsageCollector,
  run: number,
): Promise<{ strategy: string; text: string }> {
  const context = {
    personaName: persona.name,
    strictness: persona.strictness,
    warmth: persona.warmth,
    probingDepth: persona.probingDepth,
    pushback: persona.pushback,
    unpredictability: persona.unpredictability,
    questioningStyle: persona.questioningStyle,
    seed: { sessionId: "dial-feel", turnIndex: run },
    uncoveredCompetency: "how they handle a production incident",
  };
  const decision = decideInterviewAction(analysis, context);
  const steering = buildSteeringBlock(
    analysis,
    decision.strategy,
    decision.reason,
    decision.nextFocus,
    estimateFollowupDifficulty(analysis, context),
    decision.shouldEscalate,
    decision.shouldSlowDown,
    {
      warmth: persona.warmth,
      pushback: persona.pushback ?? 5,
      strictness: persona.strictness,
      pace: persona.pace,
      probingDepth: persona.probingDepth,
      unpredictability: persona.unpredictability,
      seed: context.seed,
    },
  );

  const response = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: INTERVIEWER_MODEL,
      ...completionParams(INTERVIEWER_MODEL, {
        temperature: 0.7,
        maxTokens: 320,
        reasoningEffort: "minimal",
      }),
      messages: [
        {
          role: "system",
          // The app's own standing rules first, as the chat route sends them.
          content: [
            STATIC_INTERVIEWER_INSTRUCTIONS,
            generatePersonaPrompt(persona),
            `\nScenario context: ${SCENARIO}`,
          ].join("\n"),
        },
        { role: "assistant", content: QUESTION },
        { role: "user", content: ANSWER },
        { role: "system", content: steering },
      ],
    }),
  });
  if (!response.ok) {
    throw new Error(`interviewer ${response.status}: ${await response.text()}`);
  }
  const data = (await response.json()) as {
    choices?: { message?: { content?: string } }[];
    usage?: Parameters<UsageCollector["record"]>[2];
  };
  usage.record("interviewer", INTERVIEWER_MODEL, data.usage);
  return {
    strategy: decision.strategy,
    text: data.choices?.[0]?.message?.content?.trim() ?? "",
  };
}

async function main() {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) throw new Error("OPENAI_API_KEY is not set.");
  const runs = Number(arg("runs", "2"));
  const out = arg("out", "");
  const usage = new UsageCollector();

  const scored = await analyzeResponse(ANSWER, QUESTION, apiKey, {
    roundType: "behavioral",
  });
  const analysis: AnalysisResult = {
    ...scored,
    languageSignals: detectBehavioralSignals(ANSWER),
  };

  const lines: string[] = [
    "# Dial feel test",
    "",
    `Generated ${new Date().toISOString().slice(0, 10)}. One verdict from the real scorer, reused for every setting: **${Math.round(analysis.overallScore)}/100**.`,
    "",
    `**Question:** ${QUESTION}`,
    "",
    `**Answer (demo Answer 1):** ${ANSWER}`,
    "",
  ];

  const arms: { title: string; persona: PersonaConfig }[] = [
    {
      // Rachel Lim in the demo: the Aisyah Rahman dials with probing depth 7 and
      // curveballs 4, so the key reply quotes two phrases and never twists.
      title: "Rachel, demo settings (Aisyah's dials, probing 7, curveballs 4)",
      persona: { ...PRESET_PERSONAS["aisyah rahman"], probingDepth: 7, unpredictability: 4 },
    },
    { title: "Preset: Aisyah Rahman (Rachel's dials)", persona: PRESET_PERSONAS["aisyah rahman"] },
    { title: "Preset: Isabella Rodriguez", persona: PRESET_PERSONAS["isabella rodriguez"] },
  ];
  for (const dial of DIAL_KEYS) {
    for (const level of LEVELS) {
      arms.push({
        title: `${dial} ${level} (others at 5)`,
        persona: { ...neutralPersona(), [dial]: level } as PersonaConfig,
      });
    }
  }

  for (const arm of arms) {
    lines.push(`## ${arm.title}`, "");
    const results = await Promise.all(
      Array.from({ length: runs }, (_, run) =>
        reply(arm.persona, analysis, apiKey, usage, run),
      ),
    );
    for (const r of results) lines.push(`- \`${r.strategy}\` ${r.text}`);
    lines.push("");
    process.stderr.write(".");
  }

  const cost = summariseCost(usage.all());
  lines.push(`Cost of this run (interviewer calls only): ${formatUsd(cost.totalUsd)}.`);
  const text = lines.join("\n");
  if (out) writeFileSync(out, text);
  console.log(`\n${text}`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
