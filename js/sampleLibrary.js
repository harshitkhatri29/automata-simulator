/**
 * sampleLibrary.js - Educational Sample DFAs
 * Conforms to Section 15 of the PRD.
 * Simple, modular, and easy to explain during a college viva.
 */

const SAMPLE_LIBRARY = {
  classic_equivalent: {
    id: "classic_equivalent",
    name: "1. Classic Equivalent States (6 → 3 states)",
    description: "Standard textbook automaton with 6 states over alphabet {0, 1}. States {A, B} and {C, D} are equivalent and merge down to 3 states.",
    dfa: {
      states: ["A", "B", "C", "D", "E", "F"],
      alphabet: ["0", "1"],
      initialState: "A",
      finalStates: ["C", "D"],
      transitions: {
        "A": { "0": "B", "1": "C" },
        "B": { "0": "A", "1": "D" },
        "C": { "0": "E", "1": "F" },
        "D": { "0": "E", "1": "F" },
        "E": { "0": "E", "1": "F" },
        "F": { "0": "F", "1": "F" }
      }
    }
  },

  unreachable_states: {
    id: "unreachable_states",
    name: "2. DFA with Unreachable States (Contains dead & detached states)",
    description: "DFA with 6 states where states 'U1' and 'U2' can never be reached from initial state 'q0'. The simulator strips them in Step 1.",
    dfa: {
      states: ["q0", "q1", "q2", "q3", "U1", "U2"],
      alphabet: ["a", "b"],
      initialState: "q0",
      finalStates: ["q2"],
      transitions: {
        "q0": { "a": "q1", "b": "q0" },
        "q1": { "a": "q2", "b": "q0" },
        "q2": { "a": "q2", "b": "q2" },
        "q3": { "a": "q1", "b": "q2" },
        "U1": { "a": "U2", "b": "q0" },
        "U2": { "a": "U1", "b": "U2" }
      }
    }
  },

  multi_round_refinement: {
    id: "multi_round_refinement",
    name: "3. Multi-Round Refinement (Requires ≥2 partition rounds)",
    description: "A 5-state DFA that requires multiple partition refinement iterations because future input propagation splits states that initially seemed equivalent.",
    dfa: {
      states: ["S0", "S1", "S2", "S3", "S4"],
      alphabet: ["0", "1"],
      initialState: "S0",
      finalStates: ["S4"],
      transitions: {
        "S0": { "0": "S1", "1": "S2" },
        "S1": { "0": "S1", "1": "S3" },
        "S2": { "0": "S1", "1": "S2" },
        "S3": { "0": "S1", "1": "S4" },
        "S4": { "0": "S1", "1": "S2" }
      }
    }
  },

  already_minimized: {
    id: "already_minimized",
    name: "4. Already-Minimized DFA (Binary Modulo 3 Counter)",
    description: "DFA accepting binary strings whose numeric value is divisible by 3. Contains 3 states representing remainders 0, 1, and 2. All states are distinct.",
    dfa: {
      states: ["rem0", "rem1", "rem2"],
      alphabet: ["0", "1"],
      initialState: "rem0",
      finalStates: ["rem0"],
      transitions: {
        "rem0": { "0": "rem0", "1": "rem1" },
        "rem1": { "0": "rem2", "1": "rem0" },
        "rem2": { "0": "rem1", "1": "rem2" }
      }
    }
  },

  multiple_final_states: {
    id: "multiple_final_states",
    name: "5. Multiple Final States & Merges",
    description: "DFA recognizing strings ending with '00' or '11' with 5 states and 2 distinct final states. Demonstrates final state preservation during merges.",
    dfa: {
      states: ["q_start", "q_0", "q_1", "q_00", "q_11"],
      alphabet: ["0", "1"],
      initialState: "q_start",
      finalStates: ["q_00", "q_11"],
      transitions: {
        "q_start": { "0": "q_0", "1": "q_1" },
        "q_0": { "0": "q_00", "1": "q_1" },
        "q_1": { "0": "q_0", "1": "q_11" },
        "q_00": { "0": "q_00", "1": "q_1" },
        "q_11": { "0": "q_0", "1": "q_11" }
      }
    }
  }
};

if (typeof window !== "undefined") {
  window.SAMPLE_LIBRARY = SAMPLE_LIBRARY;
}
if (typeof module !== "undefined" && module.exports) {
  module.exports = { SAMPLE_LIBRARY };
}
