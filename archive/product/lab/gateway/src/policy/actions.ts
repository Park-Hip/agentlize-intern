import type { PolicyDecision, PolicyEffect } from './types.js';

/** Higher is stricter. Mirrors the engine: "no" beats "needs approval" beats "yes". */
const STRICTNESS: Readonly<Record<PolicyEffect, number>> = { allow: 0, allow_direct: 0, needs_approval: 1, deny: 2 };

/**
 * The strictest of several policy answers. A broken rule file wins over
 * everything: the gateway must stop instead of using a half-read rule set.
 */
export function strictestOf(decisions: readonly PolicyDecision[]): PolicyDecision | undefined {
  let winner: PolicyDecision | undefined;
  for (const decision of decisions) {
    if (decision.reasonCode === 'POLICY_UNAVAILABLE') return decision;
    if (winner === undefined || STRICTNESS[decision.effect] > STRICTNESS[winner.effect]) winner = decision;
  }
  return winner;
}
