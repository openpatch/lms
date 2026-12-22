import type { GameSpec } from "../framework";
import { GAME_COLORS, GRADES } from "../types";
import { exampleSpec } from "./example";
import { squarerootSpec } from "./squareroot";
import { analysisSpec } from "./analysis";
import { rationalSpec } from "./rational";
import { chanceSpec } from "./chance";
import { extremumSpec } from "./extremum";
import { termeSpec } from "./terme";
import { pythonSpec } from "./python";
import { javaSpec } from "./java";
import { bitflowSpec } from "./bitflow";
import { intuitionSpec } from "./intuition";
import { spreadsheetSpec } from "./spreadsheet";
import { rechnerSpec } from "./rechner";
import { zuordnungSpec } from "./zuordnung";
import { datenstrukturenSpec } from "./datenstrukturen";
import { golfSpec } from "./golf";
import { prozentSpec } from "./prozent";
import { codegolfSpec } from "./codegolf";

/**
 * Every mini game known to client and server. Adding a game means adding its
 * spec here, a stage handler file on the server and stage components on the
 * client — see documentation.md.
 */
export const gameSpecs: Record<string, GameSpec> = {
  example: exampleSpec,
  squareroot: squarerootSpec,
  analysis: analysisSpec,
  rational: rationalSpec,
  chance: chanceSpec,
  extremum: extremumSpec,
  terme: termeSpec,
  python: pythonSpec,
  java: javaSpec,
  intuition: intuitionSpec,
  bitflow: bitflowSpec,
  spreadsheet: spreadsheetSpec,
  rechner: rechnerSpec,
  zuordnung: zuordnungSpec,
  datenstrukturen: datenstrukturenSpec,
  golf: golfSpec,
  prozent: prozentSpec,
  codegolf: codegolfSpec,
};

export function getGameSpec(id: string): GameSpec | undefined {
  return gameSpecs[id];
}

export function getAllGameSpecs(): GameSpec[] {
  return Object.values(gameSpecs);
}

/** Sanity check for the registry; throws on a malformed spec. */
export function validateGameSpecs(specs: Record<string, GameSpec> = gameSpecs): void {
  // Two games in the same colour would defeat the point of colouring them.
  const takenColors = new Map<string, string>();
  for (const [key, spec] of Object.entries(specs)) {
    if (key !== spec.id) {
      throw new Error(`Game spec "${spec.id}" is registered under the key "${key}"`);
    }
    if (!GAME_COLORS.includes(spec.color)) {
      throw new Error(`Game "${spec.id}" declares the unknown colour "${spec.color}"`);
    }
    const owner = takenColors.get(spec.color);
    if (owner) {
      throw new Error(`Games "${owner}" and "${spec.id}" both use the colour "${spec.color}"`);
    }
    takenColors.set(spec.color, spec.id);
    for (const grade of spec.grades) {
      if (!GRADES.includes(grade)) {
        throw new Error(`Game "${spec.id}" declares the unknown grade "${grade}"`);
      }
    }
    if (spec.stages.length === 0) {
      throw new Error(`Game "${spec.id}" needs at least one stage`);
    }
    const order = spec.stages.map((stage) => stage.id);
    const setIds = new Set<string>();
    for (const set of spec.sets ?? []) {
      if (setIds.has(set.id)) throw new Error(`Game "${spec.id}" declares the set "${set.id}" twice`);
      setIds.add(set.id);
      // Also catches unknown and repeated stages: neither is in the filtered list.
      const known = order.filter((id) => set.stages.includes(id));
      if (known.length === 0 || known.join() !== set.stages.join()) {
        throw new Error(
          `Set "${spec.id}/${set.id}" must list stages of the game, once each and in play order`,
        );
      }
    }
    const stageIds = new Set<string>();
    for (const stage of spec.stages) {
      if (stageIds.has(stage.id)) {
        throw new Error(`Game "${spec.id}" declares the stage "${stage.id}" twice`);
      }
      stageIds.add(stage.id);
      const keys = new Set<string>();
      for (const field of stage.settings) {
        if (keys.has(field.key)) {
          throw new Error(
            `Stage "${spec.id}/${stage.id}" declares the setting "${field.key}" twice`,
          );
        }
        keys.add(field.key);
        // A default the host cannot pick is a setting nobody can put back: the
        // form shows the first option while the server keeps using the default.
        const selectable =
          field.type === "select"
            ? field.options.includes(field.default)
            : field.type === "choice"
              ? field.options.some((option) => option.value === field.default)
              : field.type === "multi"
                ? field.default.length > 0 &&
                  field.default.every((value) =>
                    field.options.some((option) => option.value === value),
                  )
                : true;
        if (!selectable) {
          throw new Error(
            `Setting "${spec.id}/${stage.id}/${field.key}" defaults to ` +
              `"${field.default}", which is not one of its options`,
          );
        }
      }
    }
  }
}
