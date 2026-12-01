# DFA Minimization Simulator (Vanilla Web Edition)

An interactive, educational web application for Deterministic Finite Automaton (DFA) minimization using the **Partition Refinement** algorithm. Built purely with **Vanilla HTML5, CSS3, and JavaScript**, requiring **zero dependencies, zero build steps, and zero backend**.

Designed for computer science students and instructors in **Theory of Computation / Automata Theory**, with simple, modular code that is effortless to explain during a college viva.

---

## 🌟 Key Features

1. **Three Synchronized Input Methods:**
   - **Visual DFA Editor:** Interactive canvas to add/remove/rename states, configure transitions (including self-loops and multi-symbol edges), and view live SVG diagram updates.
   - **Transition Table:** Editable matrix (States × Alphabet) with dynamic state addition/removal and state type designation (Initial, Normal, Final).
   - **JSON Input:** Full JSON specification editor with syntax validation, schema checking, and auto-formatting.
   - *All input modes synchronize into a single formal DFA model.*

2. **DFA Validation Engine (`js/validator.js`):**
   - Verifies state non-emptiness, deterministic completeness across all alphabet symbols, single initial state, and valid state references.
   - Clear, non-crashing diagnostics pinpointing exact missing transitions.

3. **Partition Refinement Algorithm (`js/minimization.js`):**
   - **Step 1: Unreachable State Removal:** Uses standard Breadth-First Search (BFS) graph traversal (`js/graphUtils.js`) from $q_0$ to discard dead states.
   - **Step 2: Initial Partitioning ($P_0$):** Splits reachable states into accepting ($F$) and non-accepting ($Q \setminus F$) groups.
   - **Step 3+: Iterative Refinement ($P_k$):** Calculates transition signature vectors for every state in each partition. Splits groups with diverging signatures until partitions reach a fixed-point.
   - **Step 4: DFA Construction:** Maps stable partitions into bracketed state names (e.g., `[A,B]`), preserves initial state and acceptance criteria.
   - **Step 5: Execution Trace:** Generates authentic step-by-step history records for educational walkthroughs.

4. **Pure SVG Automata Visualizer (`js/visualizer.js`):**
   - Academic styling:
     - Normal states: single circle.
     - Final states: standard double circle (`◎`).
     - Initial state: external `start` arrow.
     - Transitions: directed paths with merged multi-symbol labels (e.g. `0, 1`) and self-loops.
     - Unreachable states: dashed red borders when displaying original automaton.

5. **Results Dashboard & Comparison:**
   - Summary stat cards: Original States, Reachable States, Removed Dead States, Minimized States, States Merged.
   - Identification and display of equivalent state classes (e.g., $\{A, B\} \longrightarrow [A,B]$).
   - Side-by-side SVG comparison of the Original vs. Minimized automaton.
   - Full export utilities: Download Minimized JSON, Download Original JSON, and Download Minimized SVG diagram.

6. **Optional Step-by-Step Educational Stepper:**
   - **Hidden by default**; toggled via the `"View Minimization Steps"` button.
   - Stepper controls: Previous, Next, and interactive range slider.
   - Displays step title, academic explanation, partition formulas ($P_0, P_1, \dots$), transition signature comparison tables, split rationale, and intermediate SVG previews.

7. **Educational Sample Library (`js/sampleLibrary.js`):**
   - *Classic Equivalent States* (6 states reducing to 3 states)
   - *DFA with Unreachable States* (dead states stripped in Step 1)
   - *Multi-Round Refinement* (requires $\ge 2$ partition passes)
   - *Already-Minimized DFA* (Modulo 3 binary counter)
   - *Multiple Final States & Merges*

---

## 🚀 How to Run

Because this project uses vanilla HTML, CSS, and JavaScript, **no installation, Python, Node.js, or server is required**.

### Option 1: Direct File Open
Simply double-click `index.html` in your file manager, or open it in any modern browser:
```bash
open index.html
```

### Option 2: Static Server (Optional)
```bash
npx serve .
# or
python3 -m http.server 8000
```

---

## 📁 Project Structure

```
automata simulator 2/
├── index.html              # Clean semantic HTML markup and layout
├── css/
│   └── style.css           # Clean, light academic styling (responsive, cards, tables, badges)
├── js/
│   ├── dfa.js              # Centralized DFA data model & serialization
│   ├── validator.js        # Formal DFA validation rules & error diagnostics
│   ├── graphUtils.js       # BFS reachability analysis & unreachable state removal
│   ├── minimization.js     # Partition refinement algorithm & step execution trace
│   ├── visualizer.js       # Pure SVG automata diagram generator
│   ├── sampleLibrary.js    # Preconfigured educational textbook DFAs
│   └── app.js              # Application state, UI tabs, event handlers, and step navigator
├── prd                     # Product Requirements Document
└── README.md               # Documentation & execution guide
```

---

## 🎓 College Viva Cheat Sheet

1. **What is DFA Minimization?**
   - Transforming a DFA $M$ into an equivalent DFA $M'$ having the minimum possible number of states while recognizing the exact same formal language $L(M) = L(M')$.
2. **Why remove unreachable states first?**
   - Unreachable states can never be reached by any string from the initial state $q_0$. Leaving them would create phantom partitions and violate the Myhill-Nerode theorem.
3. **What is $0$-equivalence ($P_0$)?**
   - Distinguishing states based on the empty string $\epsilon$. A final state accepts $\epsilon$ whereas a non-final state rejects $\epsilon$, so they can never be equivalent.
4. **How does Partition Refinement work ($k$-equivalence)?**
   - Two states $p, q$ remain in the same partition if for every symbol $a \in \Sigma$, their transitions $\delta(p, a)$ and $\delta(q, a)$ land in the same partition group. If their destination groups differ, they are separated. Refinement terminates when no partition splits ($P_k = P_{k-1}$).
