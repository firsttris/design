// WCAG AA for both palettes, amber (tokens.css) and cyan (cyan.css over tokens.css), light and dark:
// text 4.5:1 (1.4.3), frames of fields 3:1 (1.4.11).
import { describe, expect, it } from "bun:test";
import { readFileSync } from "node:fs";

type Theme = "light" | "dark";
type Rgb = [number, number, number];
type Tokens = Map<string, Record<Theme, string>>;

const read = (file: string) => readFileSync(new URL(`../${file}`, import.meta.url), "utf8");
const rootBlock = (css: string) => /:root\s*\{([\s\S]*?)\n\}/.exec(css)![1]!;
/** The custom properties of a file's first `:root { … }` block, each split into its light and dark value */
const parse = (css: string): Tokens => {
  const tokens: Tokens = new Map();
  for (const [, name, value] of rootBlock(css).matchAll(/^\s*--([\w-]+):\s*([^;]+);/gm)) {
    const pair = /^light-dark\((#\w+|rgb\([^)]*\)),\s*(#\w+|rgb\([^)]*\))\)$/.exec(value!.trim());
    tokens.set(name!, pair ? { light: pair[1]!, dark: pair[2]! } : { light: value!.trim(), dark: value!.trim() });
  }
  return tokens;
};

const css = read("tokens.css");
const amber = parse(css);
const cyanCss = read("cyan.css");
const cyanOverrides = parse(cyanCss);
/** What the browser sees with cyan.css: tokens.css, then the overrides */
const cyan: Tokens = new Map([...amber, ...cyanOverrides]);
const PALETTES = { amber, cyan };

const hex = (tokens: Tokens, theme: Theme, name: string): Rgb => {
  const v = tokens.get(name)?.[theme];
  if (!v || !/^#[0-9a-f]{6}$/i.test(v)) throw new Error(`--${name} is no hex colour in ${theme}: ${v}`);
  const n = Number.parseInt(v.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};
/** A tint like color-mix(in srgb, fg share, bg): Tailwind's bg-x/15, haul's color-mix() */
const tint = (fg: Rgb, bg: Rgb, share: number) => fg.map((c, i) => c * share + bg[i]! * (1 - share)) as Rgb;
const luminance = (rgb: Rgb) => {
  const [r, g, b] = rgb.map((c) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
};
const contrast = (a: Rgb, b: Rgb) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return Math.round(((hi! + 0.05) / (lo! + 0.05)) * 100) / 100;
};

/** Everything text sits on */
const SURFACES = ["bg", "sidebar", "surface", "surface-2", "table", "table-head", "pkg-row", "dialog", "chip", "active", "hover", "btn-hover"];
/** Every colour of text and icons */
const TEXTS = ["text-strong", "text", "text-2", "text-3", "muted", "muted-2", "dim", "accent", "accent-hover", "ok", "err", "err-text", "info"];
const THEMES = ["light", "dark"] as const;
const CASES = Object.entries(PALETTES).flatMap(([palette, tokens]) => THEMES.map((theme) => ({ palette, tokens, theme })));

describe("tokens.css", () => {
  it("every colour is a light-dark() pair of two different values, but the brand", () => {
    const colours = [...amber].filter(([, v]) => /^(#|rgb)/.test(v.light));
    const same = colours.filter(([name, v]) => v.light === v.dark && !name.includes("brand")).map(([name]) => name);
    expect(same).toEqual([]);
    expect(colours.length).toBeGreaterThan(40);
  });

  it("the theme comes from data-theme: dark by default, light, and auto by the system", () => {
    expect(rootBlock(css)).toContain("color-scheme: dark;");
    expect(css).toMatch(/:root\[data-theme="light"\]\s*\{\s*color-scheme: light;/);
    expect(css).toMatch(/:root\[data-theme="dark"\]\s*\{\s*color-scheme: dark;/);
    expect(css).toMatch(/:root\[data-theme="auto"\]\s*\{\s*color-scheme: light dark;/);
  });

  // haul and namarr take tokens.css as it is: a palette for another app goes into its own file. A change
  // here that is meant for them updates the snapshot on purpose (bun test --update-snapshots).
  it("keeps the amber values haul and namarr were made with", () => {
    expect(Object.fromEntries(amber)).toMatchSnapshot();
  });
});

describe("cyan.css", () => {
  it("imports tokens.css first, so an app cannot get the order wrong", () => {
    const rules = cyanCss.replace(/\/\*[\s\S]*?\*\//g, "").trim();
    expect(rules.startsWith('@import "./tokens.css";')).toBe(true);
  });

  it("overrides only the accent and what is tinted with it, and adds only the warning", () => {
    expect([...cyanOverrides.keys()].filter((t) => amber.has(t)).sort()).toEqual(
      ["accent", "accent-hover", "accent-fill", "accent-fill-hover", "on-accent", "brand", "on-brand", "selected", "info"].sort(),
    );
    expect([...cyanOverrides.keys()].filter((t) => !amber.has(t)).sort()).toEqual(["warn", "warn-bg", "warn-line"]);
  });

  // Only for cyan: amber's light --accent-fill is a lighter fill and is not held to 3:1 on the surfaces
  it.each(THEMES)("accent, information and warning read on chosen rows and notes; the accent fill stands out at 3:1 (%s)", (theme) => {
    const ratio = (fg: string, bg: string) => contrast(hex(cyan, theme, fg), hex(cyan, theme, bg));
    const fgs = ["accent", "accent-hover", "info", "warn"];
    expect(["selected", "info-bg"].flatMap((bg) => fgs.filter((fg) => ratio(fg, bg) < 4.5).map((fg) => `${fg} on ${bg}`))).toEqual([]);
    expect([...SURFACES, "selected", "info-bg"].filter((bg) => ratio("accent-fill", bg) < 3)).toEqual([]);
  });

  it.each(THEMES)("the warning reads at 4.5:1 on every surface and on its note (%s)", (theme) => {
    const ratio = (fg: string, bg: string) => contrast(hex(cyan, theme, fg), hex(cyan, theme, bg));
    expect([...SURFACES, "warn-bg"].filter((bg) => ratio("warn", bg) < 4.5)).toEqual([]);
    expect(["text", "text-strong", "muted"].filter((fg) => ratio(fg, "warn-bg") < 4.5)).toEqual([]);
  });

  it("every colour is a light-dark() pair of two different values, but the brand", () => {
    const same = [...cyanOverrides].filter(([name, v]) => v.light === v.dark && !name.includes("brand")).map(([name]) => name);
    expect(same).toEqual([]);
  });
});

describe.each(CASES)("$palette, $theme", ({ tokens, theme }) => {
  const ratio = (fg: string, bg: string) => contrast(hex(tokens, theme, fg), hex(tokens, theme, bg));
  const misses = (fgs: string[], bgs: string[], floor: number) =>
    bgs.flatMap((bg) => fgs.filter((fg) => ratio(fg, bg) < floor).map((fg) => `${fg} on ${bg}: ${ratio(fg, bg)}`));

  it("every text on every surface reaches 4.5:1 (WCAG 1.4.3)", () => {
    expect(misses(TEXTS, SURFACES, 4.5)).toEqual([]);
  });

  it("chosen rows and notes keep 4.5:1 for the text they carry", () => {
    expect(misses(["text", "text-strong", "muted"], ["selected", "info-bg"], 4.5)).toEqual([]);
    expect(misses(["err-text", "text"], ["err-bg", "err-row"], 4.5)).toEqual([]);
  });

  // Every surface a control can sit on, rows under the pointer, chosen and failed rows included
  // (haul's checkboxes in hovered and selected rows, namarr's radios in an active option)
  it("frames of fields, checkboxes and radios reach 3:1 on every surface (WCAG 1.4.11)", () => {
    expect(misses(["control-line"], [...SURFACES, "selected", "info-bg", "err-bg", "err-row"], 3)).toEqual([]);
  });

  it("text on the accent and the brand fill reaches 4.5:1, also on hover", () => {
    expect(misses(["on-accent"], ["accent-fill", "accent-fill-hover"], 4.5)).toEqual([]);
    expect(misses(["on-brand"], ["brand"], 4.5)).toEqual([]);
  });

  it("status badges keep 4.5:1 on their own tint (10 and 15 %) over the page and the surfaces", () => {
    const badges: [string, string][] = [
      ["ok", "ok"],
      ["err-text", "err"],
      ["accent-hover", "accent"],
      ["info", "info"],
    ];
    const failing = ["bg", "surface", "surface-2"].flatMap((surface) =>
      badges.flatMap(([fg, tone]) =>
        [0.1, 0.15]
          .map((share) => ({
            fg,
            tone,
            surface,
            share,
            ratio: contrast(hex(tokens, theme, fg), tint(hex(tokens, theme, tone), hex(tokens, theme, surface), share)),
          }))
          .filter((b) => b.ratio < 4.5),
      ),
    );
    expect(failing).toEqual([]);
  });
});

// Tailwind v4's default theme (theme.css): a token of the same name, unlayered on :root, would win over it
const TAILWIND = [
  /^color-/,
  /^font-(sans|serif|mono|weight-.+)$/,
  /^text-(xs|sm|base|lg|[2-9]?xl)(--.+)?$/,
  /^(tracking|leading|breakpoint|container|blur|perspective|aspect|ease|animate|inset-shadow|drop-shadow|text-shadow)-/,
  /^spacing$/,
  /^radius-(xs|sm|md|lg|[2-4]?xl)$/,
  /^shadow-(2xs|xs|sm|md|lg|[2-4]?xl)$/,
  /^default-/,
];

describe("Tailwind", () => {
  it("no token takes the name of a variable of Tailwind's default theme", () => {
    expect([...cyan.keys()].filter((t) => TAILWIND.some((re) => re.test(t)))).toEqual([]);
  });
});

/** The rows of a README table under a bold heading: token → [light, dark] as written */
const readmeRows = (readme: string, heading: string) => {
  const section = readme.split(`**${heading}**`)[1]!.split(/\n\n/)[1]!;
  return new Map([...section.matchAll(/^\| `--([\w-]+)` \| `([^`]+)` \| (`([^`]+)`|same) \|/gm)].map((m) => [m[1]!, [m[2]!, m[4] ?? m[2]!]]));
};

describe("README.md", () => {
  const readme = read("README.md");

  it("documents every token, and no token that is gone", () => {
    const documented = new Set([...readme.matchAll(/^\| `--([\w-]+)`/gm)].map((m) => m[1]!));
    expect([...cyan.keys()].filter((t) => !documented.has(t))).toEqual([]);
    expect([...documented].filter((t) => !cyan.has(t))).toEqual([]);
  });

  it("lists the overrides of cyan.css with their values", () => {
    const rows = readmeRows(readme, "Accent: cyan (cyan.css)");
    expect(Object.fromEntries(rows)).toEqual(Object.fromEntries([...cyanOverrides].map(([name, v]) => [name, [v.light, v.dark]])));
  });
});
