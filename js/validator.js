/**
 * validator.js - DFA Validation Engine
 * Conforms to Sections 7.1, 7.3, and 9.1 of the PRD.
 * Simple, modular, and easy to explain during a college viva.
 */

class DFAValidator {
  /**
   * Validates a DFA against formal automata rules.
   * @param {DFA} dfa
   * @returns {{ isValid: boolean, errors: string[], warnings: string[] }}
   */
  static validate(dfa) {
    const errors = [];
    const warnings = [];

    // 1. State set checks (Q)
    if (!dfa.states || dfa.states.length === 0) {
      errors.push("At least one state must exist in the DFA (Q cannot be empty).");
      return { isValid: false, errors, warnings };
    }

    const stateSet = new Set(dfa.states);
    if (stateSet.size !== dfa.states.length) {
      errors.push("Duplicate state identifiers detected in the state set.");
    }

    // 2. Alphabet checks (Σ)
    if (!dfa.alphabet || dfa.alphabet.length === 0) {
      errors.push("The alphabet must contain at least one input symbol (Σ cannot be empty).");
    }

    const alphabetSet = new Set(dfa.alphabet);
    if (alphabetSet.size !== dfa.alphabet.length) {
      errors.push("Duplicate symbols detected in the alphabet definition.");
    }

    // 3. Initial state check (q0)
    if (!dfa.initialState) {
      errors.push("No initial state has been selected.");
    } else if (!stateSet.has(dfa.initialState)) {
      errors.push(`Initial state '${dfa.initialState}' is not in the declared set of states.`);
    }

    // 4. Final states checks (F)
    const finalSet = new Set(dfa.finalStates || []);
    for (const f of finalSet) {
      if (!stateSet.has(f)) {
        errors.push(`Final state '${f}' is not in the declared set of states.`);
      }
    }

    if (finalSet.size === 0) {
      warnings.push("No final states defined. This DFA will reject all input strings.");
    }

    // 5. Completeness & Transition validity (δ: Q × Σ → Q)
    for (const state of dfa.states) {
      const stateTransitions = dfa.transitions[state] || {};

      for (const symbol of dfa.alphabet) {
        if (!(symbol in stateTransitions)) {
          errors.push(`State '${state}' is missing a transition for input '${symbol}'.`);
        } else {
          const dest = stateTransitions[symbol];
          if (!dest || dest.trim() === "") {
            errors.push(`State '${state}' has an empty transition target for input '${symbol}'.`);
          } else if (!stateSet.has(dest)) {
            errors.push(`Transition from '${state}' on input '${symbol}' references undefined state '${dest}'.`);
          }
        }
      }

      // Check for undeclared symbols used in transitions
      for (const symbol of Object.keys(stateTransitions)) {
        if (!alphabetSet.has(symbol)) {
          errors.push(`Transition from '${state}' uses symbol '${symbol}' not in declared alphabet {${dfa.alphabet.join(", ")}}.`);
        }
      }
    }

    // Check for transitions originating from undeclared states
    for (const srcState of Object.keys(dfa.transitions)) {
      if (!stateSet.has(srcState)) {
        errors.push(`Transitions defined for undeclared source state '${srcState}'.`);
      }
    }

    return {
      isValid: errors.length === 0,
      errors,
      warnings
    };
  }
}

if (typeof window !== "undefined") {
  window.DFAValidator = DFAValidator;
}
if (typeof module !== "undefined" && module.exports) {
  module.exports = { DFAValidator };
}
