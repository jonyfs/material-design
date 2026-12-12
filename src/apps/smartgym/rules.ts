/* Typed access to the CommonJS rules in ./logic (the package is ESM, so named imports from a CJS file do not resolve). */
import logicModule from './logic';
import type * as LogicTypes from './logic';

const unwrap = <T,>(m: unknown): T => ((m as {default?: unknown}).default ?? m) as T;
const rules = unwrap<typeof LogicTypes>(logicModule);

export const {logTrackedSet, suggestWeight, countReps, bookClass, cancelClass, recoveryScore, weeklyVolume, simulatedSetSamples} = rules;
