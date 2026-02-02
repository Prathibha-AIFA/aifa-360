/*************************************************
 * ENTERPRISE JSON-DRIVEN WORKFLOW ENGINE
 * Standalone | In-Memory | Testable
 *
 * Features:
 * - Entity lifecycle management with data persistence
 * - Role-based access control
 * - Condition-driven routing
 * - Wildcard transitions
 * - Comprehensive audit logging
 * - Error handling with structured responses
 *************************************************/

/* ---------------- WORKFLOW JSON ---------------- */

const workflow = {
  states: [
    "DRAFT",
    "SUBMITTED",
    "DELIVERY_REVIEW",
    "FINANCE_REVIEW",
    "CLARIFICATION_REQUESTED",
    "PROJECT_APPROVED",
    "RESOURCE_PLANNING",
    "RESOURCE_APPROVAL",
    "HIRING_REQUIRED",
    "FINAL_APPROVAL",
    "COMPLETED",
    "REJECTED"
  ],

  conditions: [
    { id: "HIGH_BUDGET", expression: "intake.budget > 1000000" },
    { id: "NEW_HIRING_REQUIRED", expression: "resource.unfilledCount > 0" }
  ],

  transitions: [
    { from: "DRAFT", to: "SUBMITTED", action: "SUBMIT", roles: ["BUSINESS_OWNER"] },

    { from: "SUBMITTED", to: "DELIVERY_REVIEW", action: "AUTO_ROUTE" },

    { from: "DELIVERY_REVIEW", to: "FINANCE_REVIEW", action: "APPROVE", roles: ["GLOBAL_DELIVERY_HEAD"], condition: "HIGH_BUDGET" },
    { from: "DELIVERY_REVIEW", to: "PROJECT_APPROVED", action: "APPROVE", roles: ["GLOBAL_DELIVERY_HEAD"], condition: "NOT HIGH_BUDGET" },

    { from: "DELIVERY_REVIEW", to: "CLARIFICATION_REQUESTED", action: "SEEK_CLARIFICATION", roles: ["GLOBAL_DELIVERY_HEAD"] },
    { from: "CLARIFICATION_REQUESTED", to: "DELIVERY_REVIEW", action: "RESPOND_CLARIFICATION", roles: ["BUSINESS_OWNER"] },

    { from: "FINANCE_REVIEW", to: "PROJECT_APPROVED", action: "APPROVE", roles: ["FINANCE_HEAD"] },

    { from: "PROJECT_APPROVED", to: "RESOURCE_PLANNING", action: "START_PLANNING", roles: ["PROJECT_MANAGER"] },

    { from: "RESOURCE_PLANNING", to: "RESOURCE_APPROVAL", action: "SUBMIT_RESOURCES", roles: ["RESOURCE_MANAGER"] },

    { from: "RESOURCE_APPROVAL", to: "HIRING_REQUIRED", action: "APPROVE", condition: "NEW_HIRING_REQUIRED" },
    { from: "RESOURCE_APPROVAL", to: "FINAL_APPROVAL", action: "APPROVE", condition: "NOT NEW_HIRING_REQUIRED" },

    { from: "HIRING_REQUIRED", to: "FINAL_APPROVAL", action: "HIRING_CONFIRMED", roles: ["HR_HEAD"] },

    { from: "FINAL_APPROVAL", to: "COMPLETED", action: "APPROVE", roles: ["GLOBAL_DELIVERY_HEAD"] },

    { from: "*", to: "REJECTED", action: "REJECT", roles: ["GLOBAL_DELIVERY_HEAD", "FINANCE_HEAD", "HR_HEAD"] }
  ]
};

/* ---------------- IN-MEMORY STORE ---------------- */

const stateStore = {};      // entityId -> currentState
const entityData = {};      // entityId -> { intake, resource, ...context }
const auditLogs = [];

/* ---------------- UTILITIES ---------------- */

function evaluateCondition(conditionId, context) {
  if (!conditionId || conditionId === "true") return true;

  if (conditionId.startsWith("NOT ")) {
    return !evaluateCondition(conditionId.replace("NOT ", ""), context);
  }

  const condition = workflow.conditions.find(c => c.id === conditionId);
  if (!condition) return false;

  try {
    return Function(
      "intake",
      "resource",
      `return ${condition.expression}`
    )(context.intake || {}, context.resource || {});
  } catch (e) {
    console.error(`Condition evaluation error [${conditionId}]:`, e.message);
    return false;
  }
}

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

/* ---------------- ENTITY MANAGEMENT ---------------- */

function createEntity(entityId, initialData = {}) {
  if (stateStore[entityId]) {
    return { success: false, error: "Entity already exists" };
  }

  stateStore[entityId] = "DRAFT";
  entityData[entityId] = {
    ...initialData,
    createdAt: new Date().toISOString()
  };

  logAudit(entityId, null, "DRAFT", "CREATE", "SYSTEM");
  return { success: true, state: "DRAFT" };
}

function getEntityStatus(entityId) {
  if (!stateStore[entityId]) {
    return null;
  }
  return {
    entityId,
    state: stateStore[entityId],
    data: entityData[entityId]
  };
}

function updateEntityData(entityId, dataUpdates) {
  if (!entityData[entityId]) {
    return false;
  }
  entityData[entityId] = {
    ...entityData[entityId],
    ...dataUpdates
  };
  return true;
}

/* ---------------- WORKFLOW ENGINE ---------------- */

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

  const possibleTransitions = workflow.transitions.filter(t =>
    (t.from === currentState || t.from === "*") &&
    t.action === action
  );

  for (const t of possibleTransitions) {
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

/* ---------------- TEST UTILITIES ---------------- */

let passed = 0;
let failed = 0;

function reset() {
  for (const k in stateStore) delete stateStore[k];
  for (const k in entityData) delete entityData[k];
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

/* ---------------- TEST SCENARIOS ---------------- */

console.log("\n========================================");
console.log("WORKFLOW ENGINE - TEST SUITE");
console.log("========================================\n");

// ─────────────────────────────────────────────────
// SECTION 1: Entity Management Tests
// ─────────────────────────────────────────────────

console.log("--- Section 1: Entity Management ---\n");

// 1. Create entity
reset();
const createResult = createEntity("P1", { intake: { budget: 500000 } });
assert("Create entity initializes to DRAFT",
  createResult.success && stateStore["P1"] === "DRAFT");

// 2. Duplicate entity creation blocked
reset();
createEntity("P2", {});
const dupResult = createEntity("P2", {});
assert("Duplicate entity creation blocked",
  dupResult.success === false);

// 3. Get entity status
reset();
createEntity("P3", { intake: { budget: 100000 } });
const status = getEntityStatus("P3");
assert("Get entity status returns correct data",
  status !== null && status.state === "DRAFT");

// 4. Transition on non-existent entity
reset();
const noEntityResult = transition("P-NONEXISTENT", "SUBMIT", "BUSINESS_OWNER");
assert("Transition on missing entity fails gracefully",
  noEntityResult.success === false);

// ─────────────────────────────────────────────────
// SECTION 2: Basic Workflow Tests
// ─────────────────────────────────────────────────

console.log("\n--- Section 2: Basic Workflow ---\n");

// 5. Submit transition
reset();
createEntity("P5", {});
const submitResult = transition("P5", "SUBMIT", "BUSINESS_OWNER");
assert("Submit moves DRAFT to SUBMITTED",
  submitResult.success && stateStore["P5"] === "SUBMITTED");

// 6. Auto-route transition
reset();
createEntity("P6", {});
transition("P6", "SUBMIT", "BUSINESS_OWNER");
transition("P6", "AUTO_ROUTE", "SYSTEM");
assert("Auto-route moves to DELIVERY_REVIEW",
  stateStore["P6"] === "DELIVERY_REVIEW");

// 7. Unauthorized submit blocked
reset();
createEntity("P7", {});
transition("P7", "SUBMIT", "FINANCE_HEAD");
assert("Unauthorized submit blocked",
  stateStore["P7"] === "DRAFT");

// ─────────────────────────────────────────────────
// SECTION 3: Condition-Based Routing
// ─────────────────────────────────────────────────

console.log("\n--- Section 3: Condition-Based Routing ---\n");

// 8. High budget routes to FINANCE_REVIEW
reset();
createEntity("P8", {});
stateStore["P8"] = "DELIVERY_REVIEW";
entityData["P8"] = {};
transition("P8", "APPROVE", "GLOBAL_DELIVERY_HEAD", { intake: { budget: 2000000 } });
assert("High budget routes to FINANCE_REVIEW",
  stateStore["P8"] === "FINANCE_REVIEW");

// 9. Low budget skips FINANCE_REVIEW
reset();
createEntity("P9", {});
stateStore["P9"] = "DELIVERY_REVIEW";
entityData["P9"] = {};
transition("P9", "APPROVE", "GLOBAL_DELIVERY_HEAD", { intake: { budget: 500000 } });
assert("Low budget routes directly to PROJECT_APPROVED",
  stateStore["P9"] === "PROJECT_APPROVED");

// 10. Hiring required routes correctly
reset();
createEntity("P10", {});
stateStore["P10"] = "RESOURCE_APPROVAL";
entityData["P10"] = {};
transition("P10", "APPROVE", "SYSTEM", { resource: { unfilledCount: 3 } });
assert("Unfilled resources routes to HIRING_REQUIRED",
  stateStore["P10"] === "HIRING_REQUIRED");

// 11. No hiring required routes correctly
reset();
createEntity("P11", {});
stateStore["P11"] = "RESOURCE_APPROVAL";
entityData["P11"] = {};
transition("P11", "APPROVE", "SYSTEM", { resource: { unfilledCount: 0 } });
assert("No unfilled resources routes to FINAL_APPROVAL",
  stateStore["P11"] === "FINAL_APPROVAL");

// ─────────────────────────────────────────────────
// SECTION 4: Clarification Loop
// ─────────────────────────────────────────────────

console.log("\n--- Section 4: Clarification Loop ---\n");

// 12. Seek clarification
reset();
createEntity("P12", {});
stateStore["P12"] = "DELIVERY_REVIEW";
entityData["P12"] = {};
transition("P12", "SEEK_CLARIFICATION", "GLOBAL_DELIVERY_HEAD");
assert("Seek clarification transitions correctly",
  stateStore["P12"] === "CLARIFICATION_REQUESTED");

// 13. Respond to clarification
reset();
createEntity("P13", {});
stateStore["P13"] = "CLARIFICATION_REQUESTED";
entityData["P13"] = {};
transition("P13", "RESPOND_CLARIFICATION", "BUSINESS_OWNER");
assert("Respond clarification returns to DELIVERY_REVIEW",
  stateStore["P13"] === "DELIVERY_REVIEW");

// ─────────────────────────────────────────────────
// SECTION 5: Wildcard Transitions
// ─────────────────────────────────────────────────

console.log("\n--- Section 5: Wildcard Transitions ---\n");

// 14. Reject from DELIVERY_REVIEW
reset();
createEntity("P14", {});
stateStore["P14"] = "DELIVERY_REVIEW";
entityData["P14"] = {};
transition("P14", "REJECT", "GLOBAL_DELIVERY_HEAD");
assert("Reject from DELIVERY_REVIEW works",
  stateStore["P14"] === "REJECTED");

// 15. Reject from FINANCE_REVIEW
reset();
createEntity("P15", {});
stateStore["P15"] = "FINANCE_REVIEW";
entityData["P15"] = {};
transition("P15", "REJECT", "FINANCE_HEAD");
assert("Reject from FINANCE_REVIEW works",
  stateStore["P15"] === "REJECTED");

// 16. Unauthorized reject blocked
reset();
createEntity("P16", {});
stateStore["P16"] = "DELIVERY_REVIEW";
entityData["P16"] = {};
transition("P16", "REJECT", "BUSINESS_OWNER");
assert("Unauthorized reject blocked",
  stateStore["P16"] === "DELIVERY_REVIEW");

// ─────────────────────────────────────────────────
// SECTION 6: Full Workflow Scenarios
// ─────────────────────────────────────────────────

console.log("\n--- Section 6: Full Workflow Scenarios ---\n");

// 17. Complete high-budget flow
reset();
createEntity("P17", { intake: { budget: 2000000 } });
transition("P17", "SUBMIT", "BUSINESS_OWNER");
transition("P17", "AUTO_ROUTE", "SYSTEM");
transition("P17", "APPROVE", "GLOBAL_DELIVERY_HEAD", { intake: { budget: 2000000 } });
transition("P17", "APPROVE", "FINANCE_HEAD");
transition("P17", "START_PLANNING", "PROJECT_MANAGER");
transition("P17", "SUBMIT_RESOURCES", "RESOURCE_MANAGER");
transition("P17", "APPROVE", "SYSTEM", { resource: { unfilledCount: 0 } });
transition("P17", "APPROVE", "GLOBAL_DELIVERY_HEAD");
assert("Complete high-budget flow ends at COMPLETED",
  stateStore["P17"] === "COMPLETED");

// 18. Complete hiring-required flow
reset();
createEntity("P18", { intake: { budget: 500000 } });
transition("P18", "SUBMIT", "BUSINESS_OWNER");
transition("P18", "AUTO_ROUTE", "SYSTEM");
transition("P18", "APPROVE", "GLOBAL_DELIVERY_HEAD", { intake: { budget: 500000 } });
transition("P18", "START_PLANNING", "PROJECT_MANAGER");
transition("P18", "SUBMIT_RESOURCES", "RESOURCE_MANAGER");
transition("P18", "APPROVE", "SYSTEM", { resource: { unfilledCount: 2 } });
transition("P18", "HIRING_CONFIRMED", "HR_HEAD");
transition("P18", "APPROVE", "GLOBAL_DELIVERY_HEAD");
assert("Complete hiring-required flow ends at COMPLETED",
  stateStore["P18"] === "COMPLETED");

// ─────────────────────────────────────────────────
// SECTION 7: Audit & Integrity
// ─────────────────────────────────────────────────

console.log("\n--- Section 7: Audit & Integrity ---\n");

// 19. Audit log captures all transitions
reset();
createEntity("P19", {});
transition("P19", "SUBMIT", "BUSINESS_OWNER");
transition("P19", "AUTO_ROUTE", "SYSTEM");
// 1 CREATE + 2 transitions = 3 entries
assert("Audit log captures all actions",
  auditLogs.filter(a => a.entityId === "P19").length === 3);

// 20. Failed transition does not create audit
reset();
createEntity("P20", {});
const initialAuditCount = auditLogs.length;
transition("P20", "APPROVE", "FINANCE_HEAD"); // unauthorized from DRAFT
assert("Failed transition creates no audit entry",
  auditLogs.length === initialAuditCount);

// 21. Update entity data
reset();
createEntity("P21", { intake: { budget: 100000 } });
updateEntityData("P21", { intake: { budget: 200000, notes: "Updated" } });
const updated = getEntityStatus("P21");
assert("Update entity data works",
  updated.data.intake.budget === 200000);

/* ---------------- TEST SUMMARY ---------------- */

console.log("\n========================================");
console.log(`TOTAL PASSED: ${passed}`);
console.log(`TOTAL FAILED: ${failed}`);
console.log("========================================\n");

if (failed > 0) {
  process.exit(1);
}

/* ---------------- EXPORTS ---------------- */

export {
  workflow,
  createEntity,
  transition,
  getEntityStatus,
  updateEntityData,
  auditLogs,
  stateStore,
  entityData
};
