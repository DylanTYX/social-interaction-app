// Renders the Lucide icons the deck uses into PNGs, one per brand colour.
// Run once before build-deck.js:  NODE_PATH=<dir with lucide-static and sharp> node make-icons.js
const fs = require("fs");
const path = require("path");
const sharp = require("sharp");

const ICON_DIR = path.join(path.dirname(require.resolve("lucide-static/package.json")), "icons");
const OUT = path.resolve(__dirname, "..", "assets", "icons");
fs.mkdirSync(OUT, { recursive: true });

const ICONS = [
  "mic", "gauge", "git-branch", "sticky-note", "message-square-text", "monitor", "server", "sparkles",
  "database", "audio-lines", "key-round", "lock", "shield-check", "eye", "eye-off", "users", "bot",
  "book-open", "circle-check", "circle-x", "circle-dashed", "scale", "timer", "search", "coins",
  "archive", "history", "file-search", "cpu", "hourglass", "flask-conical", "user-round", "calendar-x",
  "clock", "message-circle-reply", "clipboard-check", "code-xml", "layers", "zap", "badge-check", "cloud",
];
const COLOURS = {
  navy: "#0E1A3A", blue: "#2563EB", sky: "#93C5FD", white: "#FFFFFF", rose: "#E11D48",
  violet: "#6D28D9", teal: "#0F766E", green: "#15803D", grey: "#94A3B8", amber: "#B45309", muted: "#64748B",
};

(async () => {
  for (const name of ICONS) {
    const svg = fs.readFileSync(path.join(ICON_DIR, name + ".svg"), "utf8");
    for (const [c, hex] of Object.entries(COLOURS)) {
      const coloured = svg.replace(/stroke="currentColor"/g, `stroke="${hex}"`).replace(/stroke-width="2"/g, 'stroke-width="1.75"');
      await sharp(Buffer.from(coloured), { density: 600 }).resize(256, 256).png().toFile(path.join(OUT, `${name}-${c}.png`));
    }
  }
  console.log(`${ICONS.length * Object.keys(COLOURS).length} icons in ${OUT}`);
})();
