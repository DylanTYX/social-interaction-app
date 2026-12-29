import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";
import { readdirSync } from "node:fs";

/**
 * The modules each module may import from. Every module must be listed, below
 * the modules it depends on, which rules out cycles.
 * See docs/architecture/overview.md.
 */
const MODULE_DEPENDENCIES = {
  auth: [],
  usage: [],
  rounds: [],
  "question-bank": ["rounds"],
  speech: [],
  assessment: ["rounds"],
  personas: ["speech"],
  sessions: ["assessment", "personas", "rounds", "speech"],
  documents: ["sessions"],
  coaching: ["assessment", "question-bank", "rounds", "speech"],
  interview: [
    "assessment",
    "documents",
    "personas",
    "rounds",
    "sessions",
    "speech",
  ],
  progress: ["assessment", "personas", "rounds", "sessions"],
  reports: ["assessment", "personas", "rounds", "sessions"],
  onboarding: ["assessment", "rounds"],
  marketing: ["assessment", "interview", "reports", "rounds"],
  shell: ["auth", "onboarding"],
};

const MODULES = Object.keys(MODULE_DEPENDENCIES);

for (const entry of readdirSync(new URL("src/modules", import.meta.url), {
  withFileTypes: true,
})) {
  if (entry.isDirectory() && !MODULES.includes(entry.name)) {
    throw new Error(
      `Add the "${entry.name}" module to MODULE_DEPENDENCIES in eslint.config.mjs.`,
    );
  }
}
MODULES.forEach((name, index) => {
  for (const dependency of MODULE_DEPENDENCIES[name]) {
    if (!MODULES.slice(0, index).includes(dependency)) {
      throw new Error(
        `"${name}" must be listed below "${dependency}" in MODULE_DEPENDENCIES.`,
      );
    }
  }
});

const toolsPattern = {
  group: ["**/tools/**"],
  message: "Operator tooling must never reach the application bundle.",
};
const testingPattern = {
  group: ["@/modules/*/testing/*"],
  message: "Test fixtures must not ship in application code.",
};
const serverPattern = {
  group: [
    "@/modules/*/server/*",
    "@/shared/server/*",
    "@/shared/supabase/server",
  ],
  message: "Server code is for route handlers and other server code only.",
};
const pricingPattern = {
  group: [
    "@/modules/usage/domain/pricing",
    "@/modules/usage/domain/usage-summary",
  ],
  message:
    "Keep the rate card on the server; read costs from GET /api/me/usage.",
};

const upperLayerPattern = {
  group: ["components", "hooks", "client", "server"].flatMap((layer) => [
    `@/modules/*/${layer}/*`,
    `../${layer}/*`,
  ]),
  message: "Domain code must not depend on the layers above it.",
};

const restrict = (...patterns) => ({
  "no-restricted-imports": ["error", { patterns }],
});

const forbiddenModules = (name) => {
  const forbidden = MODULES.filter(
    (other) => other !== name && !MODULE_DEPENDENCIES[name].includes(other),
  );
  return {
    group: ["@/app/*", ...forbidden.map((other) => `@/modules/${other}/**`)],
    message: `The "${name}" module may not depend on this. See MODULE_DEPENDENCIES in eslint.config.mjs.`,
  };
};

/** Styles that bypass the shared scale. See docs/architecture/ui-design-system.md. */
const ONE_OFF_STYLES = [
  ["text-\\[(\\d|clamp)", "Use a text size from the scale, such as text-sm."],
  [
    "rounded(-[a-z]+)?-\\[",
    "Use a corner size from the scale, such as rounded-xl.",
  ],
  [
    "(bg|text|border|ring|fill|stroke|from|to)-(slate|gray|zinc|neutral|stone|red|orange|amber|yellow|green|emerald|teal|blue|indigo|purple|pink|rose)-\\d",
    "Use a colour token, such as text-muted-foreground.",
  ],
  ["\\d(vh|vw)\\]|h-screen", "Use dvh, so phone browser bars are allowed for."],
].flatMap(([pattern, message]) => [
  { selector: `Literal[value=/${pattern}/]`, message },
  { selector: `TemplateElement[value.raw=/${pattern}/]`, message },
]);

const TESTS = ["**/*.test.{ts,tsx}"];

export default defineConfig([
  ...nextVitals,
  ...nextTs,
  globalIgnores([".next/**", "out/**", "build/**", "next-env.d.ts"]),

  {
    rules: {
      "import/order": [
        "error",
        {
          groups: [
            ["builtin", "external"],
            "internal",
            ["parent", "sibling", "index"],
          ],
          pathGroups: [{ pattern: "@/**", group: "internal" }],
          pathGroupsExcludedImportTypes: [],
          "newlines-between": "always",
          alphabetize: { order: "asc", caseInsensitive: true },
        },
      ],
    },
  },

  {
    files: ["src/**/*.tsx"],
    ignores: ["src/shared/components/ui/**", ...TESTS],
    rules: { "no-restricted-syntax": ["error", ...ONE_OFF_STYLES] },
  },
  {
    files: ["src/app/**/*.{ts,tsx}"],
    ignores: ["src/app/api/**", ...TESTS],
    rules: restrict(
      toolsPattern,
      testingPattern,
      serverPattern,
      pricingPattern,
    ),
  },
  {
    files: ["src/app/api/**/*.ts"],
    ignores: TESTS,
    rules: restrict(toolsPattern, testingPattern),
  },
  {
    files: ["src/shared/**/*.{ts,tsx}"],
    ignores: TESTS,
    rules: restrict(toolsPattern, {
      group: ["@/app/*", "@/modules/**"],
      message: "Shared code must not depend on a feature module.",
    }),
  },
  ...MODULES.flatMap((name) => [
    {
      files: [`src/modules/${name}/**/*.{ts,tsx}`],
      ignores: TESTS,
      rules: restrict(
        toolsPattern,
        testingPattern,
        serverPattern,
        pricingPattern,
        forbiddenModules(name),
      ),
    },
    {
      files: [`src/modules/${name}/server/**/*.ts`],
      ignores: TESTS,
      rules: restrict(toolsPattern, testingPattern, forbiddenModules(name)),
    },
    {
      files: [`src/modules/${name}/domain/**/*.{ts,tsx}`],
      ignores: TESTS,
      rules: restrict(
        toolsPattern,
        testingPattern,
        pricingPattern,
        upperLayerPattern,
        forbiddenModules(name),
      ),
    },
  ]),
]);
