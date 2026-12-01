/**
 * dfa.js - Core DFA Data Structure
 * Conforms to Section 8 of the PRD.
 * Simple, modular, and easy to explain during a college viva.
 */

class DFA {
  /**
   * @param {string[]} states - Set of state identifiers Q
   * @param {string[]} alphabet - Set of input symbols Σ
   * @param {string} initialState - Start state q0
   * @param {string[]} finalStates - Set of accepting states F
   * @param {Object.<string, Object.<string, string>>} transitions - Transition function δ(q, a)
   */
  constructor(states = [], alphabet = [], initialState = "", finalStates = [], transitions = {}) {
    this.states = states.map(s => String(s).trim());
    this.alphabet = alphabet.map(a => String(a).trim());
    this.initialState = String(initialState).trim();
    this.finalStates = finalStates.map(f => String(f).trim());
    
    // Normalize transitions: ensure transitions[state][symbol] = targetState
    this.transitions = {};
    for (const [src, destMap] of Object.entries(transitions || {})) {
      const srcClean = String(src).trim();
      this.transitions[srcClean] = {};
      if (destMap && typeof destMap === "object") {
        for (const [sym, target] of Object.entries(destMap)) {
          this.transitions[srcClean][String(sym).trim()] = String(target).trim();
        }
      }
    }
  }

  /**
   * Converts DFA to standard JSON object matching PRD Section 7.3
   */
  toObject() {
    return {
      states: [...this.states],
      alphabet: [...this.alphabet],
      initialState: this.initialState,
      finalStates: [...this.finalStates],
      transitions: JSON.parse(JSON.stringify(this.transitions))
    };
  }

  /**
   * Returns formatted JSON string
   */
  toJSON(indent = 2) {
    return JSON.stringify(this.toObject(), null, indent);
  }

  /**
   * Deep clone of this DFA
   */
  clone() {
    return DFA.fromObject(this.toObject());
  }

  /**
   * Factory method to create DFA from parsed JavaScript object
   */
  static fromObject(obj) {
    if (!obj || typeof obj !== "object") {
      throw new Error("DFA data must be a valid JSON object.");
    }
    const states = Array.isArray(obj.states) ? obj.states : [];
    const alphabet = Array.isArray(obj.alphabet) ? obj.alphabet : [];
    const initialState = obj.initialState || obj.initial_state || "";
    const finalStates = Array.isArray(obj.finalStates) ? obj.finalStates : (obj.final_states || []);
    const transitions = (obj.transitions && typeof obj.transitions === "object") ? obj.transitions : {};

    return new DFA(states, alphabet, initialState, finalStates, transitions);
  }

  /**
   * Factory method to parse DFA from JSON string
   */
  static fromJSON(jsonStr) {
    const parsed = JSON.parse(jsonStr);
    return DFA.fromObject(parsed);
  }
}

// Export for browser global usage or ES module import
if (typeof window !== "undefined") {
  window.DFA = DFA;
}
if (typeof module !== "undefined" && module.exports) {
  module.exports = { DFA };
}
