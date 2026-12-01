/**
 * graphUtils.js - Reachability Analysis & BFS Traversal
 * Conforms to Section 9.1 (Step 2) of the PRD.
 * Simple, modular, and easy to explain during a college viva.
 */

class GraphUtils {
  /**
   * Performs standard Breadth-First Search (BFS) starting from the initial state
   * to determine all reachable states and identify dead/unreachable states.
   * 
   * @param {DFA} dfa
   * @returns {{ reachableStates: string[], unreachableStates: string[] }}
   */
  static findReachableStates(dfa) {
    if (!dfa.initialState || !dfa.states.includes(dfa.initialState)) {
      return {
        reachableStates: [...dfa.states],
        unreachableStates: []
      };
    }

    const visited = new Set();
    const queue = [dfa.initialState];
    visited.add(dfa.initialState);

    while (queue.length > 0) {
      const currentState = queue.shift();
      const stateTransitions = dfa.transitions[currentState] || {};

      for (const symbol of dfa.alphabet) {
        const nextState = stateTransitions[symbol];
        if (nextState && dfa.states.includes(nextState) && !visited.has(nextState)) {
          visited.add(nextState);
          queue.push(nextState);
        }
      }
    }

    const reachableStates = dfa.states.filter(s => visited.has(s));
    const unreachableStates = dfa.states.filter(s => !visited.has(s));

    return { reachableStates, unreachableStates };
  }

  /**
   * Strips unreachable states from the DFA and returns a clean DFA instance.
   * 
   * @param {DFA} dfa
   * @returns {{ cleanedDfa: DFA, removedStates: string[] }}
   */
  static removeUnreachableStates(dfa) {
    const { reachableStates, unreachableStates } = this.findReachableStates(dfa);

    if (unreachableStates.length === 0) {
      return {
        cleanedDfa: dfa.clone(),
        removedStates: []
      };
    }

    const reachableSet = new Set(reachableStates);

    const newFinalStates = dfa.finalStates.filter(s => reachableSet.has(s));
    const newTransitions = {};

    for (const state of reachableStates) {
      newTransitions[state] = {};
      const originalTrans = dfa.transitions[state] || {};
      for (const symbol of dfa.alphabet) {
        const target = originalTrans[symbol];
        if (target && reachableSet.has(target)) {
          newTransitions[state][symbol] = target;
        }
      }
    }

    const cleanedDfa = new DFA(
      reachableStates,
      [...dfa.alphabet],
      dfa.initialState,
      newFinalStates,
      newTransitions
    );

    return {
      cleanedDfa,
      removedStates: unreachableStates
    };
  }
}

if (typeof window !== "undefined") {
  window.GraphUtils = GraphUtils;
}
if (typeof module !== "undefined" && module.exports) {
  module.exports = { GraphUtils };
}
