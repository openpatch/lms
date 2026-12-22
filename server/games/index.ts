import type { GameHandler } from "../types";
import exampleHandler from "./example";
import squarerootHandler from "./squareroot";
import analysisHandler from "./analysis";
import rationalHandler from "./rational";
import chanceHandler from "./chance";
import extremumHandler from "./extremum";
import termeHandler from "./terme";
import pythonHandler from "./python";
import javaHandler from "./java";
import bitflowHandler from "./bitflow";
import intuitionHandler from "./intuition";
import spreadsheetHandler from "./spreadsheet";
import rechnerHandler from "./rechner";
import zuordnungHandler from "./zuordnung";
import datenstrukturenHandler from "./datenstrukturen";
import golfHandler from "./golf";
import prozentHandler from "./prozent";
import codegolfHandler from "./codegolf";

/**
 * Server-side game handler registry.
 * To add a new game, create a handler file in this directory and register it here.
 */
export const gameHandlers: Record<string, GameHandler> = {
  example: exampleHandler,
  squareroot: squarerootHandler,
  analysis: analysisHandler,
  rational: rationalHandler,
  chance: chanceHandler,
  extremum: extremumHandler,
  terme: termeHandler,
  python: pythonHandler,
  java: javaHandler,
  intuition: intuitionHandler,
  bitflow: bitflowHandler,
  spreadsheet: spreadsheetHandler,
  rechner: rechnerHandler,
  zuordnung: zuordnungHandler,
  datenstrukturen: datenstrukturenHandler,
  golf: golfHandler,
  prozent: prozentHandler,
  codegolf: codegolfHandler,
};
