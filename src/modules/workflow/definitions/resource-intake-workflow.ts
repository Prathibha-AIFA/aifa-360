export const resourceIntakeWorkflow = {
  id: 'resource-intake',
  version: '1.0.0',
  description: 'Resource intake and talent acquisition workflow',

  states: [
    'INTAKE_DRAFT',
    'RESOURCE_MANAGER_REVIEW',
    'CLARIFICATION_REQUESTED',
    'INTERNAL_ALLOCATION',
    'ALLOCATION_CONFIRMED',
    'TALENT_ACQUISITION',
    'SOURCING',
    'SHORTLISTED',
    'INTERVIEW_SCHEDULED',
    'INTERVIEW_COMPLETED',
    'OFFER_EXTENDED',
    'OFFER_ACCEPTED',
    'OFFER_DECLINED',
    'INTAKE_COMPLETED',
    'INTAKE_CANCELLED',
    'INTAKE_ON_HOLD',
  ],

  conditions: [
    {
      id: 'BENCH_AVAILABLE',
      expression: 'resource.benchCount >= intake.requiredCount',
    },
    {
      id: 'SKILL_MATCH_FOUND',
      expression: 'resource.matchedSkillsPercent >= 80',
    },
    {
      id: 'MULTIPLE_CANDIDATES',
      expression: 'intake.shortlistedCount > 1',
    },
    {
      id: 'URGENT_REQUIREMENT',
      expression: "intake.priority === 'CRITICAL' || intake.priority === 'HIGH'",
    },
    {
      id: 'BUDGET_APPROVED',
      expression: 'intake.budgetApproved === true',
    },
    {
      id: 'OFFER_WITHIN_BAND',
      expression: 'offer.amount <= intake.maxCompensation',
    },
  ],

  transitions: [
    // Submission & Initial Review
    {
      from: 'INTAKE_DRAFT',
      to: 'RESOURCE_MANAGER_REVIEW',
      action: 'SUBMIT_INTAKE',
      roles: ['PROJECT_MANAGER', 'RESOURCE_MANAGER'],
    },

    // Clarification Loop
    {
      from: 'RESOURCE_MANAGER_REVIEW',
      to: 'CLARIFICATION_REQUESTED',
      action: 'SEEK_CLARIFICATION',
      roles: ['RESOURCE_MANAGER'],
    },
    {
      from: 'CLARIFICATION_REQUESTED',
      to: 'RESOURCE_MANAGER_REVIEW',
      action: 'RESPOND_CLARIFICATION',
      roles: ['PROJECT_MANAGER'],
    },

    // Routing: Internal vs External
    {
      from: 'RESOURCE_MANAGER_REVIEW',
      to: 'INTERNAL_ALLOCATION',
      action: 'APPROVE',
      roles: ['RESOURCE_MANAGER'],
      condition: 'BENCH_AVAILABLE',
    },
    {
      from: 'RESOURCE_MANAGER_REVIEW',
      to: 'TALENT_ACQUISITION',
      action: 'APPROVE',
      roles: ['RESOURCE_MANAGER'],
      condition: 'NOT BENCH_AVAILABLE',
    },

    // Internal Allocation Path
    {
      from: 'INTERNAL_ALLOCATION',
      to: 'ALLOCATION_CONFIRMED',
      action: 'CONFIRM_ALLOCATION',
      roles: ['RESOURCE_MANAGER', 'PROJECT_MANAGER'],
    },
    {
      from: 'ALLOCATION_CONFIRMED',
      to: 'INTAKE_COMPLETED',
      action: 'COMPLETE',
      roles: ['RESOURCE_MANAGER'],
    },
    {
      from: 'INTERNAL_ALLOCATION',
      to: 'TALENT_ACQUISITION',
      action: 'ESCALATE_TO_HIRING',
      roles: ['RESOURCE_MANAGER'],
    },

    // Talent Acquisition Path
    {
      from: 'TALENT_ACQUISITION',
      to: 'SOURCING',
      action: 'START_SOURCING',
      roles: ['TALENT_ACQUISITION'],
    },
    {
      from: 'SOURCING',
      to: 'SHORTLISTED',
      action: 'SHORTLIST_CANDIDATES',
      roles: ['TALENT_ACQUISITION', 'HIRING_MANAGER'],
    },
    {
      from: 'SHORTLISTED',
      to: 'INTERVIEW_SCHEDULED',
      action: 'SCHEDULE_INTERVIEW',
      roles: ['TALENT_ACQUISITION', 'HIRING_MANAGER'],
    },
    {
      from: 'INTERVIEW_SCHEDULED',
      to: 'INTERVIEW_COMPLETED',
      action: 'COMPLETE_INTERVIEW',
      roles: ['HIRING_MANAGER'],
    },

    // Post-Interview Decisions
    {
      from: 'INTERVIEW_COMPLETED',
      to: 'INTERVIEW_SCHEDULED',
      action: 'SCHEDULE_NEXT_INTERVIEW',
      roles: ['HIRING_MANAGER', 'TALENT_ACQUISITION'],
      condition: 'MULTIPLE_CANDIDATES',
    },
    {
      from: 'INTERVIEW_COMPLETED',
      to: 'OFFER_EXTENDED',
      action: 'EXTEND_OFFER',
      roles: ['HR_HEAD', 'HIRING_MANAGER'],
    },
    {
      from: 'INTERVIEW_COMPLETED',
      to: 'SOURCING',
      action: 'RESTART_SOURCING',
      roles: ['HIRING_MANAGER', 'TALENT_ACQUISITION'],
    },

    // Offer Handling
    {
      from: 'OFFER_EXTENDED',
      to: 'OFFER_ACCEPTED',
      action: 'ACCEPT_OFFER',
      roles: ['HR_HEAD', 'TALENT_ACQUISITION'],
    },
    {
      from: 'OFFER_EXTENDED',
      to: 'OFFER_DECLINED',
      action: 'DECLINE_OFFER',
      roles: ['HR_HEAD', 'TALENT_ACQUISITION'],
    },
    {
      from: 'OFFER_ACCEPTED',
      to: 'INTAKE_COMPLETED',
      action: 'COMPLETE',
      roles: ['HR_HEAD', 'RESOURCE_MANAGER'],
    },
    {
      from: 'OFFER_DECLINED',
      to: 'SHORTLISTED',
      action: 'SELECT_NEXT_CANDIDATE',
      roles: ['HIRING_MANAGER', 'TALENT_ACQUISITION'],
      condition: 'MULTIPLE_CANDIDATES',
    },
    {
      from: 'OFFER_DECLINED',
      to: 'SOURCING',
      action: 'RESTART_SOURCING',
      roles: ['TALENT_ACQUISITION'],
    },

    // Wildcard Transitions
    {
      from: '*',
      to: 'INTAKE_CANCELLED',
      action: 'CANCEL',
      roles: ['RESOURCE_MANAGER', 'PROJECT_MANAGER', 'HR_HEAD'],
    },
    {
      from: '*',
      to: 'INTAKE_ON_HOLD',
      action: 'PUT_ON_HOLD',
      roles: ['RESOURCE_MANAGER', 'PROJECT_MANAGER'],
    },
    {
      from: 'INTAKE_ON_HOLD',
      to: 'RESOURCE_MANAGER_REVIEW',
      action: 'RESUME',
      roles: ['RESOURCE_MANAGER', 'PROJECT_MANAGER'],
    },
  ],
};
