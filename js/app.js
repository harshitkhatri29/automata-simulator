/**
 * app.js - Main Application Controller & UI Coordinator
 * Conforms to all PRD requirements:
 * 1. Coordinates three synchronized DFA input methods (Visual, Table, JSON).
 * 2. Manages validation, BFS unreachable-state removal, and Partition Refinement.
 * 3. Handles SVG rendering, results dashboard, and educational step explainer.
 * Simple, modular, and easy to explain during a college viva.
 */

// =============================================================================
// Application State
// =============================================================================
let currentDFA = null;
let minimizationResult = null;
let currentStepIndex = 0;
let showSteps = false;

// =============================================================================
// Initialization
// =============================================================================
document.addEventListener("DOMContentLoaded", () => {
  // Load default DFA (Classic Equivalent States textbook sample)
  loadSampleDFA("classic_equivalent");

  // Setup UI event listeners
  setupTabNavigation();
  setupPresetSelector();
  setupVisualEditorListeners();
  setupTransitionTableListeners();
  setupJSONEditorListeners();
  setupResultsListeners();
  setupStepExplainerListeners();
});

// =============================================================================
// Preset / Sample Loader
// =============================================================================
function loadSampleDFA(sampleId) {
  if (!SAMPLE_LIBRARY[sampleId]) return;

  const sample = SAMPLE_LIBRARY[sampleId];
  currentDFA = DFA.fromObject(sample.dfa);

  // Update description
  const descEl = document.getElementById("sample-description");
  if (descEl) descEl.textContent = sample.description;

  // Clear previous results & validation errors
  minimizationResult = null;
  hideResults();
  clearValidationAlerts();

  // Synchronize all input views
  syncAllInputsToModel();
}

function setupPresetSelector() {
  const sampleSelect = document.getElementById("sample-select");
  const btnResetGlobal = document.getElementById("btn-reset-global");

  sampleSelect.addEventListener("change", (e) => {
    const val = e.target.value;
    if (val && SAMPLE_LIBRARY[val]) {
      loadSampleDFA(val);
    }
  });

  btnResetGlobal.addEventListener("click", () => {
    sampleSelect.value = "classic_equivalent";
    loadSampleDFA("classic_equivalent");
  });
}

// =============================================================================
// Tab Navigation
// =============================================================================
function setupTabNavigation() {
  const tabBtns = document.querySelectorAll(".tab-btn");
  tabBtns.forEach(btn => {
    btn.addEventListener("click", () => {
      tabBtns.forEach(b => b.classList.remove("active"));
      document.querySelectorAll(".tab-pane").forEach(p => p.classList.remove("active"));

      btn.classList.add("active");
      const targetId = btn.getAttribute("data-tab");
      const targetPane = document.getElementById(targetId);
      if (targetPane) targetPane.classList.add("active");

      // Synchronize whichever tab was selected
      syncAllInputsToModel();
    });
  });
}

// =============================================================================
// Model Synchronization Across Input Methods
// =============================================================================
function syncAllInputsToModel() {
  renderVisualEditor();
  renderTransitionTable();
  renderJSONEditor();
}

// =============================================================================
// 1. Visual DFA Editor Controller
// =============================================================================
function renderVisualEditor() {
  if (!currentDFA) return;

  // Render Alphabet Chips
  const chipsContainer = document.getElementById("ve-alphabet-chips");
  chipsContainer.innerHTML = "";
  currentDFA.alphabet.forEach(sym => {
    const chip = document.createElement("span");
    chip.className = "chip";
    chip.innerHTML = `${sym} <span class="chip-remove" title="Remove '${sym}'">&times;</span>`;
    chip.querySelector(".chip-remove").addEventListener("click", () => {
      removeAlphabetSymbol(sym);
    });
    chipsContainer.appendChild(chip);
  });

  // Populate State Selectors
  const selectState = document.getElementById("ve-select-state");
  const transSrc = document.getElementById("ve-trans-src");
  const transDst = document.getElementById("ve-trans-dst");
  const transSym = document.getElementById("ve-trans-sym");

  selectState.innerHTML = "";
  transSrc.innerHTML = "";
  transDst.innerHTML = "";
  transSym.innerHTML = "";

  currentDFA.states.forEach(state => {
    const isInit = state === currentDFA.initialState;
    const isFin = currentDFA.finalStates.includes(state);
    const suffix = `${isInit ? ' ★' : ''}${isFin ? ' ◎' : ''}`;

    selectState.add(new Option(`${state}${suffix}`, state));
    transSrc.add(new Option(state, state));
    transDst.add(new Option(state, state));
  });

  currentDFA.alphabet.forEach(sym => {
    transSym.add(new Option(sym, sym));
  });

  // Render Transition List & Count
  const transListEl = document.getElementById("ve-trans-list");
  const transBadgeEl = document.getElementById("ve-trans-badge");

  const transEntries = [];
  for (const [src, dMap] of Object.entries(currentDFA.transitions)) {
    for (const [sym, dst] of Object.entries(dMap)) {
      transEntries.push({ src, sym, dst });
    }
  }

  const expectedTrans = currentDFA.states.length * currentDFA.alphabet.length;
  transBadgeEl.textContent = `${transEntries.length}/${expectedTrans} Transitions`;
  transBadgeEl.style.backgroundColor = (transEntries.length === expectedTrans) ? "#DCFCE7" : "#FEF3C7";
  transBadgeEl.style.color = (transEntries.length === expectedTrans) ? "#166534" : "#92400E";

  if (transEntries.length === 0) {
    transListEl.innerHTML = "<span style='color:#64748B;'>No transitions configured.</span>";
  } else {
    transListEl.innerHTML = "";
    transEntries.forEach(({ src, sym, dst }) => {
      const row = document.createElement("div");
      row.style.display = "flex";
      row.style.justifyContent = "space-between";
      row.style.alignItems = "center";
      row.style.padding = "2px 0";
      row.innerHTML = `
        <span><code>${src}</code> ── <b>[${sym}]</b> ──> <code>${dst}</code></span>
        <span class="chip-remove" style="font-size:1.1rem;" title="Delete transition">&times;</span>
      `;
      row.querySelector(".chip-remove").addEventListener("click", () => {
        delete currentDFA.transitions[src][sym];
        syncAllInputsToModel();
      });
      transListEl.appendChild(row);
    });
  }

  // Update Live SVG Canvas
  const canvasStats = document.getElementById("ve-canvas-stats");
  canvasStats.innerHTML = `
    <b>|Q|:</b> ${currentDFA.states.length} &nbsp;|&nbsp;
    <b>Start:</b> <span class="state-badge state-badge-initial">${currentDFA.initialState || 'None'}</span> &nbsp;|&nbsp;
    <b>Finals:</b> ${currentDFA.finalStates.length}
  `;

  const canvasFrame = document.getElementById("ve-canvas-frame");
  if (currentDFA.states.length === 0) {
    canvasFrame.innerHTML = `
      <div style="text-align:center; padding:2rem; color:#94A3B8;">
        <div style="font-size:2rem; margin-bottom:0.5rem;">⭕</div>
        <b>Canvas is empty</b><br>
        <span style="font-size:0.85rem;">Add states and transitions to begin diagramming.</span>
      </div>
    `;
  } else {
    DFAVisualizer.render(currentDFA, canvasFrame, { width: 620, height: 350 });
  }
}

function removeAlphabetSymbol(sym) {
  currentDFA.alphabet = currentDFA.alphabet.filter(s => s !== sym);
  // Remove transitions using this symbol
  for (const src of Object.keys(currentDFA.transitions)) {
    delete currentDFA.transitions[src][sym];
  }
  syncAllInputsToModel();
}

function setupVisualEditorListeners() {
  // Add Symbol
  document.getElementById("ve-btn-add-sym").addEventListener("click", () => {
    const input = document.getElementById("ve-new-sym");
    const sym = input.value.trim();
    if (sym && !currentDFA.alphabet.includes(sym)) {
      currentDFA.alphabet.push(sym);
      input.value = "";
      syncAllInputsToModel();
    }
  });

  // Add State
  document.getElementById("ve-btn-add-state").addEventListener("click", () => {
    const input = document.getElementById("ve-new-state");
    const isInit = document.getElementById("ve-is-init").checked;
    const isFin = document.getElementById("ve-is-final").checked;
    const stateName = input.value.trim();

    if (!stateName) return;
    if (currentDFA.states.includes(stateName)) {
      alert(`State '${stateName}' already exists.`);
      return;
    }

    currentDFA.states.push(stateName);
    currentDFA.transitions[stateName] = {};

    if (isInit || !currentDFA.initialState) {
      currentDFA.initialState = stateName;
    }
    if (isFin && !currentDFA.finalStates.includes(stateName)) {
      currentDFA.finalStates.push(stateName);
    }

    input.value = "";
    document.getElementById("ve-is-init").checked = false;
    document.getElementById("ve-is-final").checked = false;
    syncAllInputsToModel();
  });

  // State Inspector: Set Start
  document.getElementById("ve-btn-set-start").addEventListener("click", () => {
    const selectedState = document.getElementById("ve-select-state").value;
    if (selectedState) {
      currentDFA.initialState = selectedState;
      syncAllInputsToModel();
    }
  });

  // State Inspector: Toggle Final
  document.getElementById("ve-btn-toggle-final").addEventListener("click", () => {
    const selectedState = document.getElementById("ve-select-state").value;
    if (selectedState) {
      if (currentDFA.finalStates.includes(selectedState)) {
        currentDFA.finalStates = currentDFA.finalStates.filter(s => s !== selectedState);
      } else {
        currentDFA.finalStates.push(selectedState);
      }
      syncAllInputsToModel();
    }
  });

  // State Inspector: Delete State
  document.getElementById("ve-btn-del-state").addEventListener("click", () => {
    const selectedState = document.getElementById("ve-select-state").value;
    if (!selectedState) return;

    currentDFA.states = currentDFA.states.filter(s => s !== selectedState);
    if (currentDFA.initialState === selectedState) {
      currentDFA.initialState = currentDFA.states[0] || "";
    }
    currentDFA.finalStates = currentDFA.finalStates.filter(s => s !== selectedState);
    delete currentDFA.transitions[selectedState];

    // Remove transitions pointing to this state
    for (const src of Object.keys(currentDFA.transitions)) {
      for (const sym of Object.keys(currentDFA.transitions[src])) {
        if (currentDFA.transitions[src][sym] === selectedState) {
          delete currentDFA.transitions[src][sym];
        }
      }
    }
    syncAllInputsToModel();
  });

  // Add / Connect Transition
  document.getElementById("ve-btn-add-trans").addEventListener("click", () => {
    const src = document.getElementById("ve-trans-src").value;
    const sym = document.getElementById("ve-trans-sym").value;
    const dst = document.getElementById("ve-trans-dst").value;

    if (!src || !sym || !dst) return;

    if (!currentDFA.transitions[src]) {
      currentDFA.transitions[src] = {};
    }
    currentDFA.transitions[src][sym] = dst;
    syncAllInputsToModel();
  });

  // Clear Canvas
  document.getElementById("ve-btn-clear").addEventListener("click", () => {
    currentDFA = new DFA([], ["0", "1"], "", [], {});
    syncAllInputsToModel();
  });

  // Minimize DFA (Visual Tab)
  document.getElementById("ve-btn-minimize").addEventListener("click", handleMinimization);
}

// =============================================================================
// 2. Transition Table Input Controller
// =============================================================================
function renderTransitionTable() {
  if (!currentDFA) return;

  const table = document.getElementById("tt-matrix-table");
  const thead = table.querySelector("thead");
  const tbody = table.querySelector("tbody");

  // Render Header
  let headerHTML = "<tr><th>State</th><th>State Type</th>";
  currentDFA.alphabet.forEach(sym => {
    headerHTML += `<th>Input '${sym}'</th>`;
  });
  headerHTML += "<th>Action</th></tr>";
  thead.innerHTML = headerHTML;

  // Render Rows
  tbody.innerHTML = "";
  currentDFA.states.forEach(state => {
    const row = document.createElement("tr");

    // Column 1: State ID
    const tdState = document.createElement("td");
    tdState.innerHTML = `<b>${state}</b>`;
    row.appendChild(tdState);

    // Column 2: State Type Dropdown
    const tdType = document.createElement("td");
    const selectType = document.createElement("select");
    const isInit = state === currentDFA.initialState;
    const isFin = currentDFA.finalStates.includes(state);

    let currentType = "Normal";
    if (isInit && isFin) currentType = "Initial & Final";
    else if (isInit) currentType = "Initial";
    else if (isFin) currentType = "Final";

    ["Normal", "Initial", "Final", "Initial & Final"].forEach(typeOpt => {
      const opt = new Option(typeOpt, typeOpt);
      if (typeOpt === currentType) opt.selected = true;
      selectType.add(opt);
    });

    selectType.addEventListener("change", (e) => {
      const newType = e.target.value;
      if (newType.includes("Initial")) {
        currentDFA.initialState = state;
      } else if (currentDFA.initialState === state) {
        currentDFA.initialState = "";
      }

      if (newType.includes("Final")) {
        if (!currentDFA.finalStates.includes(state)) currentDFA.finalStates.push(state);
      } else {
        currentDFA.finalStates = currentDFA.finalStates.filter(s => s !== state);
      }
      syncAllInputsToModel();
    });
    tdType.appendChild(selectType);
    row.appendChild(tdType);

    // Columns for each alphabet symbol
    currentDFA.alphabet.forEach(sym => {
      const tdSym = document.createElement("td");
      const selectDest = document.createElement("select");
      selectDest.add(new Option("-- Select --", ""));

      const currentDest = currentDFA.transitions[state] ? currentDFA.transitions[state][sym] : "";
      currentDFA.states.forEach(targetState => {
        const opt = new Option(targetState, targetState);
        if (targetState === currentDest) opt.selected = true;
        selectDest.add(opt);
      });

      selectDest.addEventListener("change", (e) => {
        if (!currentDFA.transitions[state]) {
          currentDFA.transitions[state] = {};
        }
        if (e.target.value) {
          currentDFA.transitions[state][sym] = e.target.value;
        } else {
          delete currentDFA.transitions[state][sym];
        }
        syncAllInputsToModel();
      });
      tdSym.appendChild(selectDest);
      row.appendChild(tdSym);
    });

    // Action Column: Delete Row
    const tdAction = document.createElement("td");
    const btnDel = document.createElement("button");
    btnDel.className = "btn btn-sm btn-danger";
    btnDel.innerHTML = "🗑️";
    btnDel.title = `Delete state '${state}'`;
    btnDel.addEventListener("click", () => {
      currentDFA.states = currentDFA.states.filter(s => s !== state);
      if (currentDFA.initialState === state) currentDFA.initialState = currentDFA.states[0] || "";
      currentDFA.finalStates = currentDFA.finalStates.filter(s => s !== state);
      delete currentDFA.transitions[state];
      for (const src of Object.keys(currentDFA.transitions)) {
        for (const sym of Object.keys(currentDFA.transitions[src])) {
          if (currentDFA.transitions[src][sym] === state) delete currentDFA.transitions[src][sym];
        }
      }
      syncAllInputsToModel();
    });
    tdAction.appendChild(btnDel);
    row.appendChild(tdAction);

    tbody.appendChild(row);
  });
}

function setupTransitionTableListeners() {
  // Add Symbol from Table tab
  document.getElementById("tt-btn-add-sym").addEventListener("click", () => {
    const input = document.getElementById("tt-new-sym");
    const sym = input.value.trim();
    if (sym && !currentDFA.alphabet.includes(sym)) {
      currentDFA.alphabet.push(sym);
      input.value = "";
      syncAllInputsToModel();
    }
  });

  // Add State from Table tab
  document.getElementById("tt-btn-add-state").addEventListener("click", () => {
    const input = document.getElementById("tt-new-state");
    const state = input.value.trim();
    if (state && !currentDFA.states.includes(state)) {
      currentDFA.states.push(state);
      currentDFA.transitions[state] = {};
      if (!currentDFA.initialState) currentDFA.initialState = state;
      input.value = "";
      syncAllInputsToModel();
    }
  });

  // Validate DFA button
  document.getElementById("tt-btn-validate").addEventListener("click", () => {
    const validation = DFAValidator.validate(currentDFA);
    showValidationAlerts(validation);
  });

  // Minimize DFA (Table Tab)
  document.getElementById("tt-btn-minimize").addEventListener("click", handleMinimization);
}

// =============================================================================
// 3. JSON Input Controller
// =============================================================================
function renderJSONEditor() {
  if (!currentDFA) return;
  const textarea = document.getElementById("json-textarea");
  textarea.value = currentDFA.toJSON(2);
}

function setupJSONEditorListeners() {
  const textarea = document.getElementById("json-textarea");

  // Format JSON
  document.getElementById("json-btn-format").addEventListener("click", () => {
    try {
      const parsed = JSON.parse(textarea.value);
      textarea.value = JSON.stringify(parsed, null, 2);
    } catch (e) {
      alert(`Invalid JSON format: ${e.message}`);
    }
  });

  // Validate JSON DFA
  document.getElementById("json-btn-validate").addEventListener("click", () => {
    try {
      const parsedDFA = DFA.fromJSON(textarea.value);
      currentDFA = parsedDFA;
      syncAllInputsToModel();
      const validation = DFAValidator.validate(currentDFA);
      showValidationAlerts(validation);
    } catch (e) {
      showValidationAlerts({ isValid: false, errors: [`JSON Parse Error: ${e.message}`], warnings: [] });
    }
  });

  // Minimize DFA (JSON Tab)
  document.getElementById("json-btn-minimize").addEventListener("click", () => {
    try {
      currentDFA = DFA.fromJSON(textarea.value);
      syncAllInputsToModel();
      handleMinimization();
    } catch (e) {
      showValidationAlerts({ isValid: false, errors: [`JSON Parse Error: ${e.message}`], warnings: [] });
    }
  });
}

// =============================================================================
// Validation Alerts Display
// =============================================================================
function clearValidationAlerts() {
  const container = document.getElementById("validation-container");
  container.innerHTML = "";
  container.style.display = "none";
}

function showValidationAlerts(validation) {
  const container = document.getElementById("validation-container");
  container.innerHTML = "";
  container.style.display = "block";

  if (validation.isValid) {
    const alert = document.createElement("div");
    alert.className = "alert alert-success";
    alert.innerHTML = "<b>✅ Valid DFA:</b> The automaton satisfies all completeness and determinism requirements.";
    container.appendChild(alert);
  } else {
    const alert = document.createElement("div");
    alert.className = "alert alert-error";
    let html = "<b>❌ DFA Incomplete or Invalid:</b><ul style='margin-left:1.5rem; margin-top:0.3rem;'>";
    validation.errors.forEach(err => {
      html += `<li>${err}</li>`;
    });
    html += "</ul>";
    alert.innerHTML = html;
    container.appendChild(alert);
  }

  if (validation.warnings && validation.warnings.length > 0) {
    const warnAlert = document.createElement("div");
    warnAlert.className = "alert alert-warning";
    let html = "<b>⚠️ Warnings:</b><ul style='margin-left:1.5rem; margin-top:0.3rem;'>";
    validation.warnings.forEach(w => {
      html += `<li>${w}</li>`;
    });
    html += "</ul>";
    warnAlert.innerHTML = html;
    container.appendChild(warnAlert);
  }
}

// =============================================================================
// Minimization Trigger & Results Handler
// =============================================================================
function handleMinimization() {
  clearValidationAlerts();
  const validation = DFAValidator.validate(currentDFA);

  if (!validation.isValid) {
    showValidationAlerts(validation);
    return;
  }

  // Execute Partition Refinement Algorithm
  minimizationResult = DFAMinimizer.minimize(currentDFA);
  currentStepIndex = 0;
  showSteps = false;

  renderResults();
  document.getElementById("results-section").style.display = "block";
  document.getElementById("results-section").scrollIntoView({ behavior: "smooth" });
}

function hideResults() {
  const sec = document.getElementById("results-section");
  if (sec) sec.style.display = "none";
}

// =============================================================================
// Results View Rendering
// =============================================================================
function renderResults() {
  if (!minimizationResult) return;

  const res = minimizationResult;

  // 1. Metric Stat Cards
  document.getElementById("stat-orig-states").textContent = res.originalStateCount;
  document.getElementById("stat-reach-states").textContent = res.reachableStateCount;
  document.getElementById("stat-dead-states").textContent = res.unreachableStatesRemoved.length;
  document.getElementById("stat-min-states").textContent = res.minimizedStateCount;
  document.getElementById("stat-merged-states").textContent = res.mergedStatesCount;

  // 2. Equivalent State Groups
  const equivContainer = document.getElementById("equiv-groups-container");
  if (res.equivalentGroups.length > 0) {
    let html = `
      <div class="alert alert-info">
        <b>Equivalent states identified:</b> States within each bracket exhibit identical future behavior under all possible input sequences. They were merged into unified states.
      </div>
      <div style="margin-top:0.75rem;">
    `;
    res.equivalentGroups.forEach((group, idx) => {
      const groupStr = `{${group.join(", ")}}`;
      const newState = `[${group.join(",")}]`;
      html += `
        <div style="margin-bottom:0.4rem;">
          • <b>Equivalence Class ${idx + 1}:</b> <span class="chip">${groupStr}</span>
          ──➔ Synthesized State <code><b>${newState}</b></code>
        </div>
      `;
    });
    html += `</div>`;
    equivContainer.innerHTML = html;
  } else {
    equivContainer.innerHTML = `
      <div class="alert alert-success">
        <b>Already Minimal:</b> No two states in the reachable DFA were equivalent. Every state represents a distinct language equivalence class under the Myhill-Nerode theorem.
      </div>
    `;
  }

  // 3. Automata Comparison Diagrams
  const origFrame = document.getElementById("orig-dfa-svg-frame");
  const minFrame = document.getElementById("min-dfa-svg-frame");
  const origCaption = document.getElementById("orig-dfa-caption");

  DFAVisualizer.render(res.originalDfa, origFrame, {
    width: 600,
    height: 340,
    dimStates: res.unreachableStatesRemoved
  });

  if (res.unreachableStatesRemoved.length > 0) {
    origCaption.innerHTML = `⚠️ <b>Unreachable states (red dashed):</b> ${res.unreachableStatesRemoved.join(", ")}`;
    origCaption.style.color = "#DC2626";
  } else {
    origCaption.textContent = "All states in the original automaton are reachable from the start state.";
    origCaption.style.color = "#64748B";
  }

  DFAVisualizer.render(res.minimizedDfa, minFrame, {
    width: 600,
    height: 340
  });

  // Step Explainer Reset
  updateStepExplainerUI();
}

function setupResultsListeners() {
  // Export Minimized JSON
  document.getElementById("btn-export-min-json").addEventListener("click", () => {
    if (!minimizationResult) return;
    downloadFile("minimized_dfa.json", minimizationResult.minimizedDfa.toJSON(2), "application/json");
  });

  // Export Original JSON
  document.getElementById("btn-export-orig-json").addEventListener("click", () => {
    if (!minimizationResult) return;
    downloadFile("original_dfa.json", minimizationResult.originalDfa.toJSON(2), "application/json");
  });

  // Export Minimized SVG
  document.getElementById("btn-export-min-svg").addEventListener("click", () => {
    if (!minimizationResult) return;
    const svgMarkup = DFAVisualizer.generateSVG(minimizationResult.minimizedDfa, { width: 800, height: 450 });
    downloadFile("minimized_dfa.svg", svgMarkup, "image/svg+xml");
  });

  // Reset Results
  document.getElementById("btn-reset-results").addEventListener("click", () => {
    hideResults();
    loadSampleDFA("classic_equivalent");
  });

  // Toggle Step Explainer
  document.getElementById("btn-toggle-steps").addEventListener("click", () => {
    showSteps = !showSteps;
    const btn = document.getElementById("btn-toggle-steps");
    const container = document.getElementById("step-explainer-section");

    if (showSteps) {
      btn.textContent = "🔼 Hide Algorithm Steps";
      btn.className = "btn";
      container.style.display = "block";
      updateStepExplainerUI();
      container.scrollIntoView({ behavior: "smooth" });
    } else {
      btn.textContent = "📖 View Minimization Steps";
      btn.className = "btn btn-primary";
      container.style.display = "none";
    }
  });
}

function downloadFile(filename, content, mimeType) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

// =============================================================================
// Step-by-Step Educational Stepper Controller
// =============================================================================
function setupStepExplainerListeners() {
  const prevBtn = document.getElementById("step-btn-prev");
  const nextBtn = document.getElementById("step-btn-next");
  const slider = document.getElementById("step-range-slider");

  prevBtn.addEventListener("click", () => {
    if (currentStepIndex > 0) {
      currentStepIndex--;
      updateStepExplainerUI();
    }
  });

  nextBtn.addEventListener("click", () => {
    if (minimizationResult && currentStepIndex < minimizationResult.steps.length - 1) {
      currentStepIndex++;
      updateStepExplainerUI();
    }
  });

  slider.addEventListener("input", (e) => {
    currentStepIndex = parseInt(e.target.value, 10) - 1;
    updateStepExplainerUI();
  });
}

function updateStepExplainerUI() {
  if (!minimizationResult || !showSteps) return;

  const steps = minimizationResult.steps;
  const total = steps.length;
  if (total === 0) return;

  if (currentStepIndex < 0) currentStepIndex = 0;
  if (currentStepIndex >= total) currentStepIndex = total - 1;

  const step = steps[currentStepIndex];

  // Navigation state
  document.getElementById("step-btn-prev").disabled = (currentStepIndex === 0);
  document.getElementById("step-btn-next").disabled = (currentStepIndex === total - 1);
  document.getElementById("step-range-slider").min = 1;
  document.getElementById("step-range-slider").max = total;
  document.getElementById("step-range-slider").value = currentStepIndex + 1;
  document.getElementById("step-counter-label").textContent = `Step ${currentStepIndex + 1} of ${total}: ${step.title}`;

  // Step Content Rendering
  const card = document.getElementById("step-content-card");
  let contentHTML = `
    <h4 style="font-size:1.15rem; color:#0F172A; margin-bottom:0.4rem;">${step.title}</h4>
    <p style="color:#334155; line-height:1.6; font-size:0.95rem; margin-bottom:1rem;">${step.explanation}</p>
  `;

  if (step.stepType === "unreachable_removal") {
    contentHTML += `
      <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(200px, 1fr)); gap:1rem;">
        <div class="academic-card" style="margin:0;">
          <div class="stat-label">Original States (${step.metadata.originalStates.length})</div>
          <div style="margin-top:0.4rem;">
            ${step.metadata.originalStates.map(s => `<span class="state-badge">${s}</span>`).join(" ")}
          </div>
        </div>
        <div class="academic-card" style="margin:0;">
          <div class="stat-label">Reachable States (${step.metadata.reachableStates.length})</div>
          <div style="margin-top:0.4rem;">
            ${step.metadata.reachableStates.map(s => `<span class="state-badge state-badge-initial">${s}</span>`).join(" ")}
          </div>
        </div>
        <div class="academic-card" style="margin:0;">
          <div class="stat-label">Eliminated Dead States (${step.statesRemoved.length})</div>
          <div style="margin-top:0.4rem;">
            ${step.statesRemoved.length > 0
              ? step.statesRemoved.map(s => `<span class="state-badge state-badge-danger">${s}</span>`).join(" ")
              : "<span style='color:#64748B; font-size:0.85rem;'>None (All states reachable)</span>"}
          </div>
        </div>
      </div>
    `;
  } else if (step.stepType === "initial_partition") {
    contentHTML += `
      <div style="display:grid; grid-template-columns:1fr 1fr; gap:1rem;">
        <div class="academic-card" style="margin:0;">
          <div class="card-title">Non-Final States Partition (P₀,₁)</div>
          <p style="color:#64748B; font-size:0.85rem; margin-bottom:0.4rem;">States that reject the empty string:</p>
          <div>${step.metadata.nonFinal.map(s => `<span class="chip">${s}</span>`).join(" ") || "<i>None</i>"}</div>
        </div>
        <div class="academic-card" style="margin:0;">
          <div class="card-title">Final States Partition (P₀,₂)</div>
          <p style="color:#64748B; font-size:0.85rem; margin-bottom:0.4rem;">States that accept the empty string:</p>
          <div>${step.metadata.final.map(s => `<span class="chip" style="background:#DCFCE7; border-color:#86EFAC; color:#166534;">${s}</span>`).join(" ") || "<i>None</i>"}</div>
        </div>
      </div>
    `;
  } else if (step.stepType === "refinement_round") {
    contentHTML += `
      <div style="margin-bottom:0.8rem;">
        <b>Current Partition Formula:</b> <span class="chip">${step.metadata.formula}</span>
      </div>
    `;

    // Signature Table
    if (step.signatureTable && step.signatureTable.length > 0) {
      contentHTML += `
        <div style="font-size:0.9rem; font-weight:600; color:#1E293B; margin-bottom:0.4rem;">State Transition Signatures Table</div>
        <div class="matrix-table-wrapper" style="margin-bottom:1rem;">
          <table class="academic-table">
            <thead>
              <tr>
                <th>State</th>
                <th>Group</th>
                ${step.metadata.alphabet.map(sym => `<th>Input '${sym}'</th>`).join("")}
                <th>Signature Vector</th>
              </tr>
            </thead>
            <tbody>
              ${step.signatureTable.map(row => `
                <tr>
                  <td><b>${row.state}</b></td>
                  <td>${row.currentGroup}</td>
                  ${step.metadata.alphabet.map(sym => `<td>${row.transitions[sym]}</td>`).join("")}
                  <td><code>${row.signature}</code></td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        </div>
      `;
    }

    // Split Details
    if (step.splitDetails) {
      contentHTML += `<div style="font-size:0.9rem; font-weight:600; color:#1E293B; margin-bottom:0.4rem;">Partition Split Rationale</div>`;
      step.splitDetails.forEach(detail => {
        const isNone = detail.includes("No partitions were split");
        contentHTML += `
          <div class="alert ${isNone ? 'alert-success' : 'alert-warning'}" style="margin:0.3rem 0;">
            ${isNone ? '✓' : '✂️'} ${detail}
          </div>
        `;
      });
    }
  } else if (step.stepType === "final_equivalence") {
    contentHTML += `
      <div style="font-size:0.92rem; font-weight:600; color:#1E293B; margin-bottom:0.4rem;">Final Stable Equivalence Classes</div>
    `;
    step.partitions.forEach((group, idx) => {
      const isMulti = group.length > 1;
      const status = isMulti ? "✨ Equivalent States Merged" : "Singleton Class (Distinct)";
      contentHTML += `
        <div style="margin-bottom:0.4rem;">
          • <b>Equivalence Class ${idx + 1}:</b> <span class="chip" style="${isMulti ? 'background:#EEF2FF; border-color:#C7D2FE; color:#3730A3;' : ''}">{${group.join(", ")}}</span> ── <i>${status}</i>
        </div>
      `;
    });
  } else if (step.stepType === "dfa_construction") {
    contentHTML += `
      <div style="display:grid; grid-template-columns:1fr 1fr; gap:1rem;">
        <div class="academic-card" style="margin:0;">
          <div class="card-title">Synthesized Automaton Specification</div>
          <p style="margin-bottom:0.5rem;">
            <b>States (${step.metadata.minimizedStates.length}):</b>
            ${step.metadata.minimizedStates.map(s => `<span class="state-badge">${s}</span>`).join(" ")}
          </p>
          <p style="margin-bottom:0.5rem;">
            <b>Initial Start State:</b>
            <span class="state-badge state-badge-initial">${step.metadata.minimizedInitial}</span>
          </p>
          <p>
            <b>Final Accepting States:</b>
            ${step.metadata.minimizedFinals.map(f => `<span class="state-badge state-badge-final">${f}</span>`).join(" ")}
          </p>
        </div>
        <div id="step-intermediate-canvas" class="canvas-frame"></div>
      </div>
    `;
    // Defer rendering intermediate SVG
    setTimeout(() => {
      const subCanvas = document.getElementById("step-intermediate-canvas");
      if (subCanvas && step.intermediateDfa) {
        DFAVisualizer.render(step.intermediateDfa, subCanvas, { width: 500, height: 260 });
      }
    }, 10);
  }

  card.innerHTML = contentHTML;
}
