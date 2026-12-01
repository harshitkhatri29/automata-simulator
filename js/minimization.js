/**
 * minimization.js - Partition Refinement Algorithm
 * Conforms to Sections 9 and 11 of the PRD.
 * Deterministic minimization producing a genuine, step-by-step execution trace.
 * Simple, modular, and easy to explain during a college viva.
 */

class DFAMinimizer {
  /**
   * Helper to format a partition group into a bracketed name, e.g. [A,B] or [C]
   */
  static formatPartitionName(group) {
    const sorted = [...group].sort();
    return `[${sorted.join(",")}]`;
  }

  /**
   * Helper to format partition groups in mathematical notation: {{A, B}, {C, D}}
   */
  static formatPartitionsFormula(partitions) {
    const formatted = partitions.map(g => `{${[...g].sort().join(", ")}}`);
    return `{ ${formatted.join(", ")} }`;
  }

  /**
   * Finds index of the partition group containing a given state
   */
  static getPartitionIndex(state, partitions) {
    for (let i = 0; i < partitions.length; i++) {
      if (partitions[i].includes(state)) {
        return i;
      }
    }
    return -1;
  }

  /**
   * Checks if two partition lists are identical (sets of sorted arrays)
   */
  static arePartitionsEqual(p1, p2) {
    if (p1.length !== p2.length) return false;
    const norm1 = p1.map(g => [...g].sort().join(",")).sort();
    const norm2 = p2.map(g => [...g].sort().join(",")).sort();
    return norm1.every((val, idx) => val === norm2[idx]);
  }

  /**
   * Core Partition Refinement Minimization Algorithm
   * @param {DFA} dfa
   * @returns {Object} Full result with execution trace steps
   */
  static minimize(dfa) {
    const steps = [];
    let currentStepNum = 1;

    // =========================================================================
    // Step 1: Remove Unreachable States
    // =========================================================================
    const originalStateCount = dfa.states.length;
    const { cleanedDfa: reachableDfa, removedStates } = GraphUtils.removeUnreachableStates(dfa);
    const reachableStateCount = reachableDfa.states.length;

    let unreachableExpl;
    if (removedStates.length > 0) {
      unreachableExpl = `Evaluated reachability from initial state '${dfa.initialState}' using Breadth-First Search (BFS). ` +
        `Found ${removedStates.length} unreachable state(s): ${removedStates.sort().join(", ")}. ` +
        `These states can never be reached by any input string and were safely eliminated.`;
    } else {
      unreachableExpl = `Evaluated reachability from initial state '${dfa.initialState}' using BFS. ` +
        `All states are reachable from the start state; no dead states needed removal.`;
    }

    steps.push({
      stepNumber: currentStepNum++,
      stepType: "unreachable_removal",
      title: "Step 1: Removing Unreachable States",
      explanation: unreachableExpl,
      partitions: [[...reachableDfa.states].sort()],
      statesRemoved: [...removedStates].sort(),
      metadata: {
        originalStates: [...dfa.states].sort(),
        reachableStates: [...reachableDfa.states].sort(),
        removedCount: removedStates.length
      }
    });

    // =========================================================================
    // Step 2: Initial Partitioning (P0: Final vs Non-Final)
    // =========================================================================
    const finalSet = new Set(reachableDfa.finalStates);
    const nonFinalStates = reachableDfa.states.filter(s => !finalSet.has(s)).sort();
    const finalStates = reachableDfa.states.filter(s => finalSet.has(s)).sort();

    let currentPartitions = [];
    if (nonFinalStates.length > 0) currentPartitions.push(nonFinalStates);
    if (finalStates.length > 0) currentPartitions.push(finalStates);

    const p0Display = this.formatPartitionsFormula(currentPartitions);
    const initialExpl = "Separated reachable states into initial 0-equivalence partitions: Non-Final states and Final states. " +
      "A final state and a non-final state can never be equivalent because the empty string ε distinguishes them. " +
      `Initial partition: P₀ = ${p0Display}.`;

    steps.push({
      stepNumber: currentStepNum++,
      stepType: "initial_partition",
      title: "Step 2: Initial Partitioning (P₀)",
      explanation: initialExpl,
      partitions: currentPartitions.map(p => [...p]),
      metadata: {
        p0Formula: p0Display,
        nonFinal: nonFinalStates,
        final: finalStates
      }
    });

    // =========================================================================
    // Step 3...k: Iterative Partition Refinement
    // =========================================================================
    let roundNumber = 1;
    const alphabet = [...reachableDfa.alphabet].sort();

    while (true) {
      const prevPartitions = currentPartitions.map(p => [...p]);
      const nextPartitions = [];
      const signatureTable = [];
      const roundSplits = [];
      let anySplitInRound = false;

      for (let groupIdx = 0; groupIdx < prevPartitions.length; groupIdx++) {
        const group = prevPartitions[groupIdx];
        const groupName = `Group P${groupIdx + 1} (${this.formatPartitionsFormula([group])})`;

        // Group states by signature: signature string -> array of states
        const sigToStates = new Map();

        for (const state of group) {
          const transTargets = {};
          const destPartitions = {};
          const sigParts = [];

          for (const symbol of alphabet) {
            const targetState = reachableDfa.transitions[state] ? reachableDfa.transitions[state][symbol] : "";
            const targetPartIdx = this.getPartitionIndex(targetState, prevPartitions);
            transTargets[symbol] = targetState;
            destPartitions[symbol] = targetPartIdx;
            sigParts.push(targetPartIdx);
          }

          const signature = `(${sigParts.join(", ")})`;
          if (!sigToStates.has(signature)) {
            sigToStates.set(signature, []);
          }
          sigToStates.get(signature).push(state);

          const rowData = {
            state: state,
            currentGroup: `P${groupIdx + 1}`,
            signature: signature,
            transitions: {}
          };
          for (const sym of alphabet) {
            rowData.transitions[sym] = `${transTargets[sym]} → P${destPartitions[sym] + 1}`;
          }
          signatureTable.push(rowData);
        }

        // Check if this group splits
        if (sigToStates.size > 1) {
          anySplitInRound = true;
          const splitSubgroups = Array.from(sigToStates.values()).map(sub => sub.sort());
          splitSubgroups.sort((a, b) => a[0].localeCompare(b[0]));
          nextPartitions.push(...splitSubgroups);

          const subgroupsStr = splitSubgroups.map(s => `{${s.join(", ")}}`).join(", ");
          roundSplits.push(
            `${groupName} was split into ${splitSubgroups.length} subgroup(s): ${subgroupsStr} ` +
            `because states exhibited differing transition signatures across symbols [${alphabet.join(", ")}].`
          );
        } else {
          nextPartitions.push([...group].sort());
        }
      }

      // Sort nextPartitions: group containing initial state first, then alphabetical
      nextPartitions.sort((a, b) => {
        const aHasInit = a.includes(reachableDfa.initialState);
        const bHasInit = b.includes(reachableDfa.initialState);
        if (aHasInit && !bHasInit) return -1;
        if (!aHasInit && bHasInit) return 1;
        return a[0].localeCompare(b[0]);
      });

      const partitionsChanged = !this.arePartitionsEqual(prevPartitions, nextPartitions);
      const pkDisplay = this.formatPartitionsFormula(nextPartitions);

      let roundExpl;
      if (partitionsChanged) {
        roundExpl = `Evaluated state transitions within each group for symbols [${alphabet.join(", ")}]. ` +
          `States with differing target partition behaviors were split. ` +
          `Resulting partition: P_${roundNumber} = ${pkDisplay}.`;
      } else {
        roundExpl = `Evaluated all transition signatures under partition P_${roundNumber - 1}. ` +
          `Every state in each group transitions to identical target partitions for all input symbols. ` +
          `No partitions split. The partition refinement has reached a stable fixed point!`;
      }

      steps.push({
        stepNumber: currentStepNum++,
        stepType: "refinement_round",
        title: `Step ${currentStepNum - 1}: Partition Refinement Round ${roundNumber} (P_${roundNumber})`,
        explanation: roundExpl,
        partitions: nextPartitions.map(p => [...p]),
        prevPartitions: prevPartitions.map(p => [...p]),
        signatureTable: signatureTable,
        splitDetails: roundSplits.length > 0 ? roundSplits : ["No partitions were split in this round."],
        metadata: {
          round: roundNumber,
          isStable: !partitionsChanged,
          formula: pkDisplay,
          alphabet: alphabet
        }
      });

      currentPartitions = nextPartitions;

      if (!partitionsChanged) {
        break;
      }
      roundNumber++;
    }

    // =========================================================================
    // Step: Final Equivalence Groups
    // =========================================================================
    const equivalentGroups = currentPartitions.filter(g => g.length > 1).map(g => [...g].sort());
    const singleGroups = currentPartitions.filter(g => g.length === 1).map(g => [...g].sort());

    let equivText;
    if (equivalentGroups.length > 0) {
      equivText = `The final stable partition contains ${equivalentGroups.length} set(s) of equivalent states: ` +
        equivalentGroups.map(g => `{${g.join(", ")}}`).join(", ") + ". " +
        `States within each group are indistinguishable under all possible input sequences.`;
    } else {
      equivText = `The final stable partition consists solely of singleton sets. ` +
        `No two states are equivalent; the reachable DFA was already minimal.`;
    }

    steps.push({
      stepNumber: currentStepNum++,
      stepType: "final_equivalence",
      title: `Step ${currentStepNum - 1}: Identifying Equivalent State Groups`,
      explanation: equivText,
      partitions: currentPartitions.map(p => [...p]),
      metadata: {
        equivalentGroups,
        singleGroups
      }
    });

    // =========================================================================
    // Step: Construct Minimized DFA
    // =========================================================================
    const partToName = {};
    const minStates = [];

    currentPartitions.forEach((group, idx) => {
      const name = this.formatPartitionName(group);
      partToName[idx] = name;
      minStates.push(name);
    });

    // Determine initial state
    let minInitialState = "";
    currentPartitions.forEach((group, idx) => {
      if (group.includes(reachableDfa.initialState)) {
        minInitialState = partToName[idx];
      }
    });

    // Determine final states
    const minFinalStates = [];
    const origFinalSet = new Set(reachableDfa.finalStates);
    currentPartitions.forEach((group, idx) => {
      if (group.some(s => origFinalSet.has(s))) {
        minFinalStates.push(partToName[idx]);
      }
    });

    // Construct minimized transitions
    const minTransitions = {};
    currentPartitions.forEach((group, idx) => {
      const srcName = partToName[idx];
      minTransitions[srcName] = {};
      const repState = group[0]; // Representative state

      for (const symbol of alphabet) {
        const targetInOrig = reachableDfa.transitions[repState] ? reachableDfa.transitions[repState][symbol] : "";
        const targetPartIdx = this.getPartitionIndex(targetInOrig, currentPartitions);
        const targetName = partToName[targetPartIdx];
        minTransitions[srcName][symbol] = targetName;
      }
    });

    const minimizedDfa = new DFA(
      minStates,
      alphabet,
      minInitialState,
      minFinalStates,
      minTransitions
    );

    const constructExpl = `Constructed the minimized DFA by mapping each of the ${currentPartitions.length} stable partitions to a single state. ` +
      `Start state: '${minInitialState}'. Final states: [${minFinalStates.join(", ")}]. ` +
      `Transitions were formed using representative states from each partition.`;

    steps.push({
      stepNumber: currentStepNum++,
      stepType: "dfa_construction",
      title: `Step ${currentStepNum - 1}: Constructing the Minimized DFA`,
      explanation: constructExpl,
      partitions: currentPartitions.map(p => [...p]),
      intermediateDfa: minimizedDfa.clone(),
      metadata: {
        minimizedStates: minStates,
        minimizedInitial: minInitialState,
        minimizedFinals: minFinalStates
      }
    });

    const minimizedStateCount = minStates.length;
    const mergedStatesCount = reachableStateCount - minimizedStateCount;

    return {
      originalDfa: dfa.clone(),
      reachableDfa: reachableDfa.clone(),
      minimizedDfa: minimizedDfa,
      originalStateCount: originalStateCount,
      reachableStateCount: reachableStateCount,
      unreachableStatesRemoved: removedStates,
      minimizedStateCount: minimizedStateCount,
      mergedStatesCount: mergedStatesCount,
      finalPartitions: currentPartitions,
      equivalentGroups: equivalentGroups,
      steps: steps
    };
  }
}

if (typeof window !== "undefined") {
  window.DFAMinimizer = DFAMinimizer;
}
if (typeof module !== "undefined" && module.exports) {
  module.exports = { DFAMinimizer };
}
