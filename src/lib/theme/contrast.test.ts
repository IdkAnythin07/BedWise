import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

function parseHexBlock(css: string, selector: string): Record<string, string> {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const blockMatch = css.match(new RegExp(`${escaped}\\s*\\{([\\s\\S]*?)\\n\\}`));
  if (!blockMatch) {
    throw new Error(`Could not find CSS block for ${selector}`);
  }
  const tokens: Record<string, string> = {};
  const propRegex = /--([a-z0-9-]+)\s*:\s*(#[0-9a-fA-F]{6})\s*;/g;
  let match: RegExpExecArray | null;
  while ((match = propRegex.exec(blockMatch[1])) !== null) {
    tokens[`--${match[1]}`] = match[2].toLowerCase();
  }
  return tokens;
}

function relativeLuminance(hex: string): number {
  const raw = hex.replace("#", "");
  const r = parseInt(raw.slice(0, 2), 16) / 255;
  const g = parseInt(raw.slice(2, 4), 16) / 255;
  const b = parseInt(raw.slice(4, 6), 16) / 255;

  const toLinear = (c: number) =>
    c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);

  return 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
}

function contrastRatio(hexA: string, hexB: string): number {
  const lumA = relativeLuminance(hexA);
  const lumB = relativeLuminance(hexB);
  const lighter = Math.max(lumA, lumB);
  const darker = Math.min(lumA, lumB);
  return (lighter + 0.05) / (darker + 0.05);
}

const globalsCss = readFileSync(
  resolve(process.cwd(), "src/app/globals.css"),
  "utf8",
);

const lightTokens = parseHexBlock(globalsCss, ":root");
const darkTokens = parseHexBlock(globalsCss, ".dark");

describe("BedWise theme WCAG contrast verification", () => {
  for (const [themeName, tokens] of [
    ["light (:root)", lightTokens],
    ["dark (.dark)", darkTokens],
  ] as const) {
    it(`${themeName} text pairs meet WCAG AA (>= 4.5:1)`, () => {
      const surfaces = [
        tokens["--surface-canvas"],
        tokens["--surface-card"],
        tokens["--surface-raised"],
      ];

      for (const surface of surfaces) {
        expect(
          contrastRatio(tokens["--ink-primary"], surface),
          `${themeName} --ink-primary on ${surface}`,
        ).toBeGreaterThanOrEqual(4.5);

        expect(
          contrastRatio(tokens["--ink-secondary"], surface),
          `${themeName} --ink-secondary on ${surface}`,
        ).toBeGreaterThanOrEqual(4.5);

        expect(
          contrastRatio(tokens["--ink-muted"], surface),
          `${themeName} --ink-muted on ${surface}`,
        ).toBeGreaterThanOrEqual(4.5);

        expect(
          contrastRatio(tokens["--ink-link"], surface),
          `${themeName} --ink-link on ${surface}`,
        ).toBeGreaterThanOrEqual(4.5);
      }

      // Primary and secondary buttons
      expect(
        contrastRatio(tokens["--ink-on-primary"], tokens["--brand-primary"]),
        `${themeName} primary button label`,
      ).toBeGreaterThanOrEqual(4.5);

      expect(
        contrastRatio(
          tokens["--ink-on-primary"],
          tokens["--brand-primary-hover"],
        ),
        `${themeName} primary button hover label`,
      ).toBeGreaterThanOrEqual(4.5);

      expect(
        contrastRatio(
          tokens["--action-secondary-ink"],
          tokens["--action-secondary-bg"],
        ),
        `${themeName} secondary button label`,
      ).toBeGreaterThanOrEqual(4.5);

      // Status badge text on status fill
      for (const status of [
        "available",
        "occupied",
        "cleaning",
        "reserved",
        "warning",
        "critical",
        "success",
        "info",
      ]) {
        expect(
          contrastRatio(
            tokens[`--status-${status}-ink`],
            tokens[`--status-${status}-bg`],
          ),
          `${themeName} status ${status} ink on bg`,
        ).toBeGreaterThanOrEqual(4.5);
      }
    });

    it(`${themeName} UI component & indicator pairs meet >= 3.0:1`, () => {
      const surfaces = [
        tokens["--surface-canvas"],
        tokens["--surface-card"],
        tokens["--surface-raised"],
      ];

      for (const surface of surfaces) {
        expect(
          contrastRatio(tokens["--focus-ring"], surface),
          `${themeName} --focus-ring on ${surface}`,
        ).toBeGreaterThanOrEqual(3);

        expect(
          contrastRatio(tokens["--border-default"], surface),
          `${themeName} --border-default on ${surface}`,
        ).toBeGreaterThanOrEqual(3);

        for (const status of [
          "available",
          "occupied",
          "cleaning",
          "reserved",
          "warning",
          "critical",
        ]) {
          expect(
            contrastRatio(tokens[`--status-${status}-icon`], surface),
            `${themeName} --status-${status}-icon on ${surface}`,
          ).toBeGreaterThanOrEqual(3);
        }
      }
    });
  }
});
