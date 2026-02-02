export const projectIntakeWorkflow = {
  id: 'project-intake',
  version: '1.0.0',
  description: 'Project intake and approval workflow',

  states: [
    'DRAFT',
    'DELIVERY_REVIEW',
    'FINANCE_REVIEW',
    'CLARIFICATION_REQUESTED',
    'PROJECT_APPROVED',
    'RESOURCE_PLANNING',
    'RESOURCE_APPROVAL',
    'INTERNAL_ALLOCATION',
    'HIRING_REQUIRED',
    'FINAL_APPROVAL',
    'COMPLETED',
    'REJECTED',
  ],

  conditions: [
    { id: 'HIGH_BUDGET', expression: 'intake.budget > 1000000' },
    { id: 'NEW_HIRING_REQUIRED', expression: 'resource.unfilledCount > 0' },
  ],

  transitions: [
    {
      from: 'DRAFT',
      to: 'DELIVERY_REVIEW',
      action: 'SUBMIT',
      roles: ['BUSINESS_OWNER'],
    },

    {
      from: 'DELIVERY_REVIEW',
      to: 'FINANCE_REVIEW',
      action: 'APPROVE',
      roles: ['GLOBAL_DELIVERY_HEAD'],
      condition: 'HIGH_BUDGET',
    },
    {
      from: 'DELIVERY_REVIEW',
      to: 'PROJECT_APPROVED',
      action: 'APPROVE',
      roles: ['GLOBAL_DELIVERY_HEAD'],
      condition: 'NOT HIGH_BUDGET',
    },

    {
      from: 'DELIVERY_REVIEW',
      to: 'CLARIFICATION_REQUESTED',
      action: 'SEEK_CLARIFICATION',
      roles: ['GLOBAL_DELIVERY_HEAD'],
    },
    {
      from: 'CLARIFICATION_REQUESTED',
      to: 'DELIVERY_REVIEW',
      action: 'RESPOND_CLARIFICATION',
      roles: ['BUSINESS_OWNER'],
    },

    {
      from: 'FINANCE_REVIEW',
      to: 'PROJECT_APPROVED',
      action: 'APPROVE',
      roles: ['FINANCE_HEAD'],
    },

    {
      from: 'PROJECT_APPROVED',
      to: 'RESOURCE_PLANNING',
      action: 'START_PLANNING',
      roles: ['PROJECT_MANAGER'],
    },

    {
      from: 'RESOURCE_PLANNING',
      to: 'RESOURCE_APPROVAL',
      action: 'SUBMIT_RESOURCES',
      roles: ['RESOURCE_MANAGER'],
    },

    {
      from: 'RESOURCE_APPROVAL',
      to: 'INTERNAL_ALLOCATION',
      action: 'APPROVE',
      roles: ['RESOURCE_MANAGER', 'PROJECT_MANAGER'],
    },

    {
      from: 'INTERNAL_ALLOCATION',
      to: 'HIRING_REQUIRED',
      action: 'PROCEED_TO_HIRING',
      roles: ['RESOURCE_MANAGER', 'PROJECT_MANAGER'],
    },
    {
      from: 'INTERNAL_ALLOCATION',
      to: 'FINAL_APPROVAL',
      action: 'COMPLETE_ALLOCATION',
      roles: ['RESOURCE_MANAGER', 'PROJECT_MANAGER'],
    },

    {
      from: 'HIRING_REQUIRED',
      to: 'FINAL_APPROVAL',
      action: 'HIRING_CONFIRMED',
      roles: ['HR_HEAD'],
    },

    {
      from: 'FINAL_APPROVAL',
      to: 'COMPLETED',
      action: 'APPROVE',
      roles: ['GLOBAL_DELIVERY_HEAD'],
    },

    {
      from: '*',
      to: 'REJECTED',
      action: 'REJECT',
      roles: ['GLOBAL_DELIVERY_HEAD', 'FINANCE_HEAD', 'HR_HEAD'],
    },
  ],
};
