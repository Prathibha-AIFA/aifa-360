/*************************************************
 * RESOURCE INTAKE WORKFLOW ENGINE
 * 
 * Standalone workflow for resource/talent acquisition
 * Triggered by Project Workflow at RESOURCE_PLANNING stage
 * 
 * Linkage: Each intake instance stores parentProjectId
 * for correlation back to the parent project workflow.
 *************************************************/

const resourceIntakeWorkflow = {
  id: "resource-intake",
  version: "1.0.0",
  description: "Resource intake and talent acquisition workflow",

  states: [
    "INTAKE_DRAFT",
    "INTAKE_SUBMITTED",
    "RESOURCE_MANAGER_REVIEW",
    "CLARIFICATION_REQUESTED",
    
    // Internal allocation path
    "INTERNAL_ALLOCATION",
    "ALLOCATION_CONFIRMED",
    
    // External hiring path
    "TALENT_ACQUISITION",
    "SOURCING",
    "SHORTLISTED",
    "INTERVIEW_SCHEDULED",
    "INTERVIEW_COMPLETED",
    "OFFER_EXTENDED",
    "OFFER_ACCEPTED",
    "OFFER_DECLINED",
    
    // Terminal states
    "INTAKE_COMPLETED",
    "INTAKE_CANCELLED",
    "INTAKE_ON_HOLD"
  ],

  conditions: [
    { 
      id: "BENCH_AVAILABLE", 
      expression: "resource.benchCount >= intake.requiredCount" 
    },
    { 
      id: "SKILL_MATCH_FOUND", 
      expression: "resource.matchedSkillsPercent >= 80" 
    },
    { 
      id: "MULTIPLE_CANDIDATES", 
      expression: "intake.shortlistedCount > 1" 
    },
    { 
      id: "URGENT_REQUIREMENT", 
      expression: "intake.priority === 'CRITICAL' || intake.priority === 'HIGH'" 
    },
    { 
      id: "BUDGET_APPROVED", 
      expression: "intake.budgetApproved === true" 
    },
    {
      id: "OFFER_WITHIN_BAND",
      expression: "offer.amount <= intake.maxCompensation"
    }
  ],

  transitions: [
    /*****************************************
     * SUBMISSION & INITIAL REVIEW
     *****************************************/
    { 
      from: "INTAKE_DRAFT", 
      to: "INTAKE_SUBMITTED", 
      action: "SUBMIT_INTAKE", 
      roles: ["PROJECT_MANAGER", "RESOURCE_MANAGER"] 
    },
    { 
      from: "INTAKE_SUBMITTED", 
      to: "RESOURCE_MANAGER_REVIEW", 
      action: "AUTO_ROUTE" 
    },

    /*****************************************
     * CLARIFICATION LOOP
     *****************************************/
    { 
      from: "RESOURCE_MANAGER_REVIEW", 
      to: "CLARIFICATION_REQUESTED", 
      action: "SEEK_CLARIFICATION", 
      roles: ["RESOURCE_MANAGER"] 
    },
    { 
      from: "CLARIFICATION_REQUESTED", 
      to: "RESOURCE_MANAGER_REVIEW", 
      action: "RESPOND_CLARIFICATION", 
      roles: ["PROJECT_MANAGER"] 
    },

    /*****************************************
     * ROUTING: INTERNAL vs EXTERNAL
     *****************************************/
    { 
      from: "RESOURCE_MANAGER_REVIEW", 
      to: "INTERNAL_ALLOCATION", 
      action: "APPROVE", 
      roles: ["RESOURCE_MANAGER"], 
      condition: "BENCH_AVAILABLE" 
    },
    { 
      from: "RESOURCE_MANAGER_REVIEW", 
      to: "TALENT_ACQUISITION", 
      action: "APPROVE", 
      roles: ["RESOURCE_MANAGER"], 
      condition: "NOT BENCH_AVAILABLE" 
    },

    /*****************************************
     * INTERNAL ALLOCATION PATH
     *****************************************/
    { 
      from: "INTERNAL_ALLOCATION", 
      to: "ALLOCATION_CONFIRMED", 
      action: "CONFIRM_ALLOCATION", 
      roles: ["RESOURCE_MANAGER", "PROJECT_MANAGER"] 
    },
    { 
      from: "ALLOCATION_CONFIRMED", 
      to: "INTAKE_COMPLETED", 
      action: "COMPLETE", 
      roles: ["RESOURCE_MANAGER"] 
    },
    // Fallback: Internal allocation fails, move to external
    { 
      from: "INTERNAL_ALLOCATION", 
      to: "TALENT_ACQUISITION", 
      action: "ESCALATE_TO_HIRING", 
      roles: ["RESOURCE_MANAGER"] 
    },

    /*****************************************
     * TALENT ACQUISITION PATH
     *****************************************/
    { 
      from: "TALENT_ACQUISITION", 
      to: "SOURCING", 
      action: "START_SOURCING", 
      roles: ["TALENT_ACQUISITION"] 
    },
    { 
      from: "SOURCING", 
      to: "SHORTLISTED", 
      action: "SHORTLIST_CANDIDATES", 
      roles: ["TALENT_ACQUISITION", "HIRING_MANAGER"] 
    },
    { 
      from: "SHORTLISTED", 
      to: "INTERVIEW_SCHEDULED", 
      action: "SCHEDULE_INTERVIEW", 
      roles: ["TALENT_ACQUISITION", "HIRING_MANAGER"] 
    },
    { 
      from: "INTERVIEW_SCHEDULED", 
      to: "INTERVIEW_COMPLETED", 
      action: "COMPLETE_INTERVIEW", 
      roles: ["HIRING_MANAGER"] 
    },

    /*****************************************
     * POST-INTERVIEW DECISIONS
     *****************************************/
    // More candidates to interview
    { 
      from: "INTERVIEW_COMPLETED", 
      to: "INTERVIEW_SCHEDULED", 
      action: "SCHEDULE_NEXT_INTERVIEW", 
      roles: ["HIRING_MANAGER", "TALENT_ACQUISITION"],
      condition: "MULTIPLE_CANDIDATES"
    },
    // Proceed to offer
    { 
      from: "INTERVIEW_COMPLETED", 
      to: "OFFER_EXTENDED", 
      action: "EXTEND_OFFER", 
      roles: ["HR_HEAD", "HIRING_MANAGER"] 
    },
    // No suitable candidate, back to sourcing
    { 
      from: "INTERVIEW_COMPLETED", 
      to: "SOURCING", 
      action: "RESTART_SOURCING", 
      roles: ["HIRING_MANAGER", "TALENT_ACQUISITION"] 
    },

    /*****************************************
     * OFFER HANDLING
     *****************************************/
    { 
      from: "OFFER_EXTENDED", 
      to: "OFFER_ACCEPTED", 
      action: "ACCEPT_OFFER", 
      roles: ["HR_HEAD", "TALENT_ACQUISITION"] 
    },
    { 
      from: "OFFER_EXTENDED", 
      to: "OFFER_DECLINED", 
      action: "DECLINE_OFFER", 
      roles: ["HR_HEAD", "TALENT_ACQUISITION"] 
    },
    // Offer accepted → complete intake
    { 
      from: "OFFER_ACCEPTED", 
      to: "INTAKE_COMPLETED", 
      action: "COMPLETE", 
      roles: ["HR_HEAD", "RESOURCE_MANAGER"] 
    },
    // Offer declined → back to sourcing or shortlist
    { 
      from: "OFFER_DECLINED", 
      to: "SHORTLISTED", 
      action: "SELECT_NEXT_CANDIDATE", 
      roles: ["HIRING_MANAGER", "TALENT_ACQUISITION"],
      condition: "MULTIPLE_CANDIDATES"
    },
    { 
      from: "OFFER_DECLINED", 
      to: "SOURCING", 
      action: "RESTART_SOURCING", 
      roles: ["TALENT_ACQUISITION"] 
    },

    /*****************************************
     * WILDCARD TRANSITIONS (from any state)
     *****************************************/
    { 
      from: "*", 
      to: "INTAKE_CANCELLED", 
      action: "CANCEL", 
      roles: ["RESOURCE_MANAGER", "PROJECT_MANAGER", "HR_HEAD"] 
    },
    { 
      from: "*", 
      to: "INTAKE_ON_HOLD", 
      action: "PUT_ON_HOLD", 
      roles: ["RESOURCE_MANAGER", "PROJECT_MANAGER"] 
    },
    // Resume from hold
    { 
      from: "INTAKE_ON_HOLD", 
      to: "RESOURCE_MANAGER_REVIEW", 
      action: "RESUME", 
      roles: ["RESOURCE_MANAGER", "PROJECT_MANAGER"] 
    }
  ]
};


/*************************************************
 * WORKFLOW ENGINE
 *************************************************/

const stateStore = {};      // entityId -> currentState
const entityData = {};      // entityId -> { parentProjectId, intake, resource, offer }
const auditLogs = [];       // Array of audit entries
const clarificationStore = {}; // entityId -> [{ question, response, timestamp }]

/**
 * Evaluate a condition against the entity context
 */
function evaluateCondition(conditionId, context) {
  if (!conditionId || conditionId === "true") return true;
  
  if (conditionId.startsWith("NOT ")) {
    return !evaluateCondition(conditionId.replace("NOT ", ""), context);
  }
  
  const condition = resourceIntakeWorkflow.conditions.find(c => c.id === conditionId);
  if (!condition) return false;

  try {
    return Function(
      "intake", "resource", "offer",
      `return ${condition.expression}`
    )(
      context.intake || {}, 
      context.resource || {}, 
      context.offer || {}
    );
  } catch (e) {
    console.error(`Condition evaluation error [${conditionId}]:`, e.message);
    return false;
  }
}

/**
 * Log an audit entry
 */
function logAudit(entityId, from, to, action, role, metadata = {}) {
  auditLogs.push({ 
    entityId, 
    from, 
    to, 
    action, 
    role, 
    timestamp: new Date().toISOString(),
    ...metadata
  });
}

/**
 * Create a new resource intake instance
 */
function createIntake(entityId, parentProjectId, intakeData = {}) {
  if (stateStore[entityId]) {
    return { success: false, error: "Entity already exists" };
  }
  
  stateStore[entityId] = "INTAKE_DRAFT";
  entityData[entityId] = {
    parentProjectId,
    intake: intakeData,
    resource: {},
    offer: {},
    createdAt: new Date().toISOString()
  };
  
  logAudit(entityId, null, "INTAKE_DRAFT", "CREATE", "SYSTEM", { parentProjectId });
  return { success: true, state: "INTAKE_DRAFT" };
}

/**
 * Get current state and data for an entity
 */
function getIntakeStatus(entityId) {
  if (!stateStore[entityId]) {
    return null;
  }
  return {
    entityId,
    state: stateStore[entityId],
    data: entityData[entityId],
    clarifications: clarificationStore[entityId] || []
  };
}

/**
 * Update entity context data
 */
function updateContext(entityId, contextUpdates) {
  if (!entityData[entityId]) {
    return false;
  }
  entityData[entityId] = {
    ...entityData[entityId],
    ...contextUpdates
  };
  return true;
}

/**
 * Execute a state transition
 */
function transition(entityId, action, role, context = {}) {
  const currentState = stateStore[entityId];
  if (!currentState) {
    return { success: false, error: "Entity not found" };
  }

  // Merge stored context with provided context
  const fullContext = {
    ...entityData[entityId],
    ...context
  };

  // Find matching transitions
  const possible = resourceIntakeWorkflow.transitions.filter(t =>
    (t.from === currentState || t.from === "*") &&
    t.action === action
  );

  for (const t of possible) {
    // Role check (skip if no roles defined - auto transitions)
    if (t.roles && !t.roles.includes(role)) continue;
    
    // Condition check
    if (t.condition && !evaluateCondition(t.condition, fullContext)) continue;

    // Execute transition
    const previousState = currentState;
    stateStore[entityId] = t.to;
    
    // Update stored context
    if (context.intake) entityData[entityId].intake = { ...entityData[entityId].intake, ...context.intake };
    if (context.resource) entityData[entityId].resource = { ...entityData[entityId].resource, ...context.resource };
    if (context.offer) entityData[entityId].offer = { ...entityData[entityId].offer, ...context.offer };
    
    logAudit(entityId, previousState, t.to, action, role);
    
    return { 
      success: true, 
      from: previousState, 
      to: t.to,
      action 
    };
  }

  return { 
    success: false, 
    error: "No valid transition found",
    currentState,
    attemptedAction: action,
    role
  };
}

/**
 * Add a clarification question
 */
function addClarification(entityId, question, askedBy) {
  if (!clarificationStore[entityId]) {
    clarificationStore[entityId] = [];
  }
  clarificationStore[entityId].push({
    question,
    askedBy,
    askedAt: new Date().toISOString(),
    response: null,
    respondedAt: null
  });
}

/**
 * Respond to the latest clarification
 */
function respondToClarification(entityId, response, respondedBy) {
  const clarifications = clarificationStore[entityId];
  if (!clarifications || clarifications.length === 0) {
    return false;
  }
  const pending = clarifications.find(c => c.response === null);
  if (pending) {
    pending.response = response;
    pending.respondedBy = respondedBy;
    pending.respondedAt = new Date().toISOString();
    return true;
  }
  return false;
}

/**
 * Get all intakes linked to a parent project
 */
function getIntakesByProject(parentProjectId) {
  return Object.entries(entityData)
    .filter(([_, data]) => data.parentProjectId === parentProjectId)
    .map(([entityId, data]) => ({
      entityId,
      state: stateStore[entityId],
      data
    }));
}

/**
 * Check if all intakes for a project are completed
 */
function areAllIntakesCompleted(parentProjectId) {
  const intakes = getIntakesByProject(parentProjectId);
  if (intakes.length === 0) return false;
  return intakes.every(i => 
    i.state === "INTAKE_COMPLETED" || i.state === "INTAKE_CANCELLED"
  );
}


/*************************************************
 * TEST UTILITIES
 *************************************************/

let passed = 0;
let failed = 0;

function reset() {
  for (const k in stateStore) delete stateStore[k];
  for (const k in entityData) delete entityData[k];
  for (const k in clarificationStore) delete clarificationStore[k];
  auditLogs.length = 0;
}

function assert(testName, condition) {
  if (condition) {
    console.log(`✅ PASS: ${testName}`);
    passed++;
  } else {
    console.error(`❌ FAIL: ${testName}`);
    failed++;
  }
}


/*************************************************
 * TEST CASES
 *************************************************/

console.log("\n========================================");
console.log("RESOURCE INTAKE WORKFLOW - TEST SUITE");
console.log("========================================\n");

// ─────────────────────────────────────────────────
// SECTION 1: Basic Lifecycle Tests
// ─────────────────────────────────────────────────

console.log("--- Section 1: Basic Lifecycle ---\n");

// 1️⃣ Create intake
reset();
const createResult = createIntake("RI-001", "PROJ-001", { 
  role: "Java Developer", 
  requiredCount: 2,
  priority: "HIGH" 
});
assert("Create intake initializes to DRAFT", 
  createResult.success && stateStore["RI-001"] === "INTAKE_DRAFT");

// 2️⃣ Submit intake
reset();
createIntake("RI-002", "PROJ-001", { role: "DevOps Engineer" });
transition("RI-002", "SUBMIT_INTAKE", "PROJECT_MANAGER");
assert("Submit intake moves to SUBMITTED", 
  stateStore["RI-002"] === "INTAKE_SUBMITTED");

// 3️⃣ Auto-route to review
reset();
createIntake("RI-003", "PROJ-001", {});
transition("RI-003", "SUBMIT_INTAKE", "PROJECT_MANAGER");
transition("RI-003", "AUTO_ROUTE", "SYSTEM");
assert("Auto-route moves to RESOURCE_MANAGER_REVIEW", 
  stateStore["RI-003"] === "RESOURCE_MANAGER_REVIEW");

// 4️⃣ Unauthorized submit blocked
reset();
createIntake("RI-004", "PROJ-001", {});
transition("RI-004", "SUBMIT_INTAKE", "TALENT_ACQUISITION");
assert("Unauthorized submit blocked", 
  stateStore["RI-004"] === "INTAKE_DRAFT");


// ─────────────────────────────────────────────────
// SECTION 2: Clarification Loop
// ─────────────────────────────────────────────────

console.log("\n--- Section 2: Clarification Loop ---\n");

// 5️⃣ Seek clarification
reset();
createIntake("RI-005", "PROJ-001", {});
stateStore["RI-005"] = "RESOURCE_MANAGER_REVIEW";
transition("RI-005", "SEEK_CLARIFICATION", "RESOURCE_MANAGER");
assert("Seek clarification transitions state", 
  stateStore["RI-005"] === "CLARIFICATION_REQUESTED");

// 6️⃣ Respond to clarification
reset();
createIntake("RI-006", "PROJ-001", {});
stateStore["RI-006"] = "CLARIFICATION_REQUESTED";
addClarification("RI-006", "What is the expected start date?", "RESOURCE_MANAGER");
respondToClarification("RI-006", "Q2 2025", "PROJECT_MANAGER");
transition("RI-006", "RESPOND_CLARIFICATION", "PROJECT_MANAGER");
assert("Respond clarification returns to review", 
  stateStore["RI-006"] === "RESOURCE_MANAGER_REVIEW");


// ─────────────────────────────────────────────────
// SECTION 3: Internal Allocation Path
// ─────────────────────────────────────────────────

console.log("\n--- Section 3: Internal Allocation Path ---\n");

// 7️⃣ Bench available → Internal allocation
reset();
createIntake("RI-007", "PROJ-001", { requiredCount: 2 });
stateStore["RI-007"] = "RESOURCE_MANAGER_REVIEW";
const internalResult = transition("RI-007", "APPROVE", "RESOURCE_MANAGER", {
  resource: { benchCount: 3 }
});
assert("Bench available routes to INTERNAL_ALLOCATION", 
  stateStore["RI-007"] === "INTERNAL_ALLOCATION");

// 8️⃣ Confirm allocation
reset();
createIntake("RI-008", "PROJ-001", {});
stateStore["RI-008"] = "INTERNAL_ALLOCATION";
transition("RI-008", "CONFIRM_ALLOCATION", "RESOURCE_MANAGER");
assert("Confirm allocation works", 
  stateStore["RI-008"] === "ALLOCATION_CONFIRMED");

// 9️⃣ Complete internal allocation
reset();
createIntake("RI-009", "PROJ-001", {});
stateStore["RI-009"] = "ALLOCATION_CONFIRMED";
transition("RI-009", "COMPLETE", "RESOURCE_MANAGER");
assert("Internal allocation completes intake", 
  stateStore["RI-009"] === "INTAKE_COMPLETED");

// 🔟 Escalate to hiring when internal fails
reset();
createIntake("RI-010", "PROJ-001", {});
stateStore["RI-010"] = "INTERNAL_ALLOCATION";
transition("RI-010", "ESCALATE_TO_HIRING", "RESOURCE_MANAGER");
assert("Escalate moves to TALENT_ACQUISITION", 
  stateStore["RI-010"] === "TALENT_ACQUISITION");


// ─────────────────────────────────────────────────
// SECTION 4: External Hiring Path
// ─────────────────────────────────────────────────

console.log("\n--- Section 4: External Hiring Path ---\n");

// 1️⃣1️⃣ No bench → Talent acquisition
reset();
createIntake("RI-011", "PROJ-001", { requiredCount: 2 });
stateStore["RI-011"] = "RESOURCE_MANAGER_REVIEW";
transition("RI-011", "APPROVE", "RESOURCE_MANAGER", {
  resource: { benchCount: 0 }
});
assert("No bench routes to TALENT_ACQUISITION", 
  stateStore["RI-011"] === "TALENT_ACQUISITION");

// 1️⃣2️⃣ Start sourcing
reset();
createIntake("RI-012", "PROJ-001", {});
stateStore["RI-012"] = "TALENT_ACQUISITION";
transition("RI-012", "START_SOURCING", "TALENT_ACQUISITION");
assert("Start sourcing works", 
  stateStore["RI-012"] === "SOURCING");

// 1️⃣3️⃣ Shortlist candidates
reset();
createIntake("RI-013", "PROJ-001", {});
stateStore["RI-013"] = "SOURCING";
transition("RI-013", "SHORTLIST_CANDIDATES", "TALENT_ACQUISITION");
assert("Shortlist candidates works", 
  stateStore["RI-013"] === "SHORTLISTED");

// 1️⃣4️⃣ Schedule interview
reset();
createIntake("RI-014", "PROJ-001", {});
stateStore["RI-014"] = "SHORTLISTED";
transition("RI-014", "SCHEDULE_INTERVIEW", "HIRING_MANAGER");
assert("Schedule interview works", 
  stateStore["RI-014"] === "INTERVIEW_SCHEDULED");

// 1️⃣5️⃣ Complete interview
reset();
createIntake("RI-015", "PROJ-001", {});
stateStore["RI-015"] = "INTERVIEW_SCHEDULED";
transition("RI-015", "COMPLETE_INTERVIEW", "HIRING_MANAGER");
assert("Complete interview works", 
  stateStore["RI-015"] === "INTERVIEW_COMPLETED");


// ─────────────────────────────────────────────────
// SECTION 5: Offer Handling
// ─────────────────────────────────────────────────

console.log("\n--- Section 5: Offer Handling ---\n");

// 1️⃣6️⃣ Extend offer
reset();
createIntake("RI-016", "PROJ-001", {});
stateStore["RI-016"] = "INTERVIEW_COMPLETED";
transition("RI-016", "EXTEND_OFFER", "HR_HEAD");
assert("Extend offer works", 
  stateStore["RI-016"] === "OFFER_EXTENDED");

// 1️⃣7️⃣ Accept offer
reset();
createIntake("RI-017", "PROJ-001", {});
stateStore["RI-017"] = "OFFER_EXTENDED";
transition("RI-017", "ACCEPT_OFFER", "HR_HEAD");
assert("Accept offer works", 
  stateStore["RI-017"] === "OFFER_ACCEPTED");

// 1️⃣8️⃣ Complete after offer accepted
reset();
createIntake("RI-018", "PROJ-001", {});
stateStore["RI-018"] = "OFFER_ACCEPTED";
transition("RI-018", "COMPLETE", "HR_HEAD");
assert("Offer accepted completes intake", 
  stateStore["RI-018"] === "INTAKE_COMPLETED");

// 1️⃣9️⃣ Decline offer
reset();
createIntake("RI-019", "PROJ-001", {});
stateStore["RI-019"] = "OFFER_EXTENDED";
transition("RI-019", "DECLINE_OFFER", "HR_HEAD");
assert("Decline offer works", 
  stateStore["RI-019"] === "OFFER_DECLINED");

// 2️⃣0️⃣ Offer declined → back to shortlist (multiple candidates)
reset();
createIntake("RI-020", "PROJ-001", { shortlistedCount: 3 });
stateStore["RI-020"] = "OFFER_DECLINED";
transition("RI-020", "SELECT_NEXT_CANDIDATE", "HIRING_MANAGER", {
  intake: { shortlistedCount: 3 }
});
assert("Declined offer with candidates → SHORTLISTED", 
  stateStore["RI-020"] === "SHORTLISTED");

// 2️⃣1️⃣ Offer declined → back to sourcing (no more candidates)
reset();
createIntake("RI-021", "PROJ-001", { shortlistedCount: 0 });
stateStore["RI-021"] = "OFFER_DECLINED";
transition("RI-021", "RESTART_SOURCING", "TALENT_ACQUISITION");
assert("Declined offer no candidates → SOURCING", 
  stateStore["RI-021"] === "SOURCING");


// ─────────────────────────────────────────────────
// SECTION 6: Wildcard Transitions
// ─────────────────────────────────────────────────

console.log("\n--- Section 6: Wildcard Transitions ---\n");

// 2️⃣2️⃣ Cancel from any state
reset();
createIntake("RI-022", "PROJ-001", {});
stateStore["RI-022"] = "SOURCING";
transition("RI-022", "CANCEL", "RESOURCE_MANAGER");
assert("Cancel from SOURCING works", 
  stateStore["RI-022"] === "INTAKE_CANCELLED");

// 2️⃣3️⃣ Put on hold
reset();
createIntake("RI-023", "PROJ-001", {});
stateStore["RI-023"] = "INTERVIEW_SCHEDULED";
transition("RI-023", "PUT_ON_HOLD", "PROJECT_MANAGER");
assert("Put on hold works", 
  stateStore["RI-023"] === "INTAKE_ON_HOLD");

// 2️⃣4️⃣ Resume from hold
reset();
createIntake("RI-024", "PROJ-001", {});
stateStore["RI-024"] = "INTAKE_ON_HOLD";
transition("RI-024", "RESUME", "RESOURCE_MANAGER");
assert("Resume from hold works", 
  stateStore["RI-024"] === "RESOURCE_MANAGER_REVIEW");

// 2️⃣5️⃣ Unauthorized cancel blocked
reset();
createIntake("RI-025", "PROJ-001", {});
stateStore["RI-025"] = "SOURCING";
transition("RI-025", "CANCEL", "TALENT_ACQUISITION");
assert("Unauthorized cancel blocked", 
  stateStore["RI-025"] === "SOURCING");


// ─────────────────────────────────────────────────
// SECTION 7: Project Linkage
// ─────────────────────────────────────────────────

console.log("\n--- Section 7: Project Linkage ---\n");

// 2️⃣6️⃣ Multiple intakes per project
reset();
createIntake("RI-026A", "PROJ-002", { role: "Java Dev" });
createIntake("RI-026B", "PROJ-002", { role: "QA Engineer" });
createIntake("RI-026C", "PROJ-002", { role: "DevOps" });
const projectIntakes = getIntakesByProject("PROJ-002");
assert("Multiple intakes linked to project", 
  projectIntakes.length === 3);

// 2️⃣7️⃣ Check all intakes completed
reset();
createIntake("RI-027A", "PROJ-003", {});
createIntake("RI-027B", "PROJ-003", {});
stateStore["RI-027A"] = "INTAKE_COMPLETED";
stateStore["RI-027B"] = "INTAKE_COMPLETED";
assert("All intakes completed check", 
  areAllIntakesCompleted("PROJ-003") === true);

// 2️⃣8️⃣ Not all intakes completed
reset();
createIntake("RI-028A", "PROJ-004", {});
createIntake("RI-028B", "PROJ-004", {});
stateStore["RI-028A"] = "INTAKE_COMPLETED";
stateStore["RI-028B"] = "SOURCING";
assert("Not all intakes completed check", 
  areAllIntakesCompleted("PROJ-004") === false);


// ─────────────────────────────────────────────────
// SECTION 8: Audit & Integrity
// ─────────────────────────────────────────────────

console.log("\n--- Section 8: Audit & Integrity ---\n");

// 2️⃣9️⃣ Audit log captures all transitions
reset();
createIntake("RI-029", "PROJ-005", {});
transition("RI-029", "SUBMIT_INTAKE", "PROJECT_MANAGER");
transition("RI-029", "AUTO_ROUTE", "SYSTEM");
// 1 CREATE + 2 transitions = 3 entries
assert("Audit log captures all actions", 
  auditLogs.filter(a => a.entityId === "RI-029").length === 3);

// 3️⃣0️⃣ Failed transition does not create audit
reset();
createIntake("RI-030", "PROJ-005", {});
const initialAuditCount = auditLogs.length;
transition("RI-030", "APPROVE", "TALENT_ACQUISITION"); // unauthorized
assert("Failed transition no audit entry", 
  auditLogs.length === initialAuditCount);

// 3️⃣1️⃣ Duplicate entity creation blocked
reset();
createIntake("RI-031", "PROJ-006", {});
const dupResult = createIntake("RI-031", "PROJ-006", {});
assert("Duplicate entity creation blocked", 
  dupResult.success === false);

// 3️⃣2️⃣ Transition on non-existent entity
reset();
const noEntityResult = transition("RI-NONEXISTENT", "SUBMIT_INTAKE", "PROJECT_MANAGER");
assert("Transition on missing entity fails gracefully", 
  noEntityResult.success === false);


// ─────────────────────────────────────────────────
// SECTION 9: Full Workflow Scenarios
// ─────────────────────────────────────────────────

console.log("\n--- Section 9: Full Workflow Scenarios ---\n");

// 3️⃣3️⃣ Complete internal allocation flow
reset();
createIntake("RI-033", "PROJ-007", { role: "Senior Java Developer", requiredCount: 1 });
transition("RI-033", "SUBMIT_INTAKE", "PROJECT_MANAGER");
transition("RI-033", "AUTO_ROUTE", "SYSTEM");
transition("RI-033", "APPROVE", "RESOURCE_MANAGER", { resource: { benchCount: 2 } });
transition("RI-033", "CONFIRM_ALLOCATION", "RESOURCE_MANAGER");
transition("RI-033", "COMPLETE", "RESOURCE_MANAGER");
assert("Full internal allocation flow", 
  stateStore["RI-033"] === "INTAKE_COMPLETED");

// 3️⃣4️⃣ Complete external hiring flow
reset();
createIntake("RI-034", "PROJ-008", { role: "ML Engineer", requiredCount: 1 });
transition("RI-034", "SUBMIT_INTAKE", "PROJECT_MANAGER");
transition("RI-034", "AUTO_ROUTE", "SYSTEM");
transition("RI-034", "APPROVE", "RESOURCE_MANAGER", { resource: { benchCount: 0 } });
transition("RI-034", "START_SOURCING", "TALENT_ACQUISITION");
transition("RI-034", "SHORTLIST_CANDIDATES", "TALENT_ACQUISITION");
transition("RI-034", "SCHEDULE_INTERVIEW", "HIRING_MANAGER");
transition("RI-034", "COMPLETE_INTERVIEW", "HIRING_MANAGER");
transition("RI-034", "EXTEND_OFFER", "HR_HEAD");
transition("RI-034", "ACCEPT_OFFER", "HR_HEAD");
transition("RI-034", "COMPLETE", "HR_HEAD");
assert("Full external hiring flow", 
  stateStore["RI-034"] === "INTAKE_COMPLETED");

// 3️⃣5️⃣ Offer declined loop then success
reset();
createIntake("RI-035", "PROJ-009", { shortlistedCount: 2 });
stateStore["RI-035"] = "OFFER_EXTENDED";
transition("RI-035", "DECLINE_OFFER", "HR_HEAD");
transition("RI-035", "SELECT_NEXT_CANDIDATE", "HIRING_MANAGER", { intake: { shortlistedCount: 2 } });
transition("RI-035", "SCHEDULE_INTERVIEW", "HIRING_MANAGER");
transition("RI-035", "COMPLETE_INTERVIEW", "HIRING_MANAGER");
transition("RI-035", "EXTEND_OFFER", "HR_HEAD");
transition("RI-035", "ACCEPT_OFFER", "HR_HEAD");
transition("RI-035", "COMPLETE", "HR_HEAD");
assert("Offer declined loop then success", 
  stateStore["RI-035"] === "INTAKE_COMPLETED");


/*************************************************
 * TEST SUMMARY
 *************************************************/

console.log("\n========================================");
console.log(`TOTAL PASSED: ${passed}`);
console.log(`TOTAL FAILED: ${failed}`);
console.log("========================================\n");

if (failed > 0) {
  process.exit(1);
}


/*************************************************
 * EXPORTS (for integration with project workflow)
 *************************************************/

export {
  resourceIntakeWorkflow,
  createIntake,
  transition,
  getIntakeStatus,
  getIntakesByProject,
  areAllIntakesCompleted,
  updateContext,
  addClarification,
  respondToClarification,
  auditLogs,
  stateStore,
  entityData
};
