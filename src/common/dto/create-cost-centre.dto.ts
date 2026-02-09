export class CreateCostCentreDto {
  code: string;
  name: string;
  description?: string;
  annualBudget?: number;
  budgetCurrency?: string;
  managerId?: number;
  parentCostCentreId?: number;
  displayOrder?: number;
}
