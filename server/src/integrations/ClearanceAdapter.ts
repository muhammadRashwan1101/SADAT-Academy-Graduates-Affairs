import { ClearanceDepartment, ClearanceStageStatus } from '../../../shared/types';

export interface DepartmentClearanceCheckResult {
  department: ClearanceDepartment;
  status: ClearanceStageStatus;
  externalNotes?: string;
  hasOutstandingObligations: boolean;
}

export interface IClearanceAdapter {
  queryExternalDepartmentStatus(studentId: string, department: ClearanceDepartment): Promise<DepartmentClearanceCheckResult>;
}

/**
 * Mock / Development Adapter for institutional departmental systems:
 * - Library system (KOHA/Integrated Library)
 * - Financial Accounts (SAP / Banner / Oracle)
 * - Military Directorate
 */
export class MockClearanceAdapter implements IClearanceAdapter {
  async queryExternalDepartmentStatus(studentId: string, department: ClearanceDepartment): Promise<DepartmentClearanceCheckResult> {
    // For local dev/demo, defaults to no outstanding holds unless special student test ID
    if (studentId === 'STD-HOLD-TEST') {
      if (department === 'finance') {
        return {
          department,
          status: 'action_required',
          externalNotes: 'رسوم تدريب ميداني متبقية (500 ج.م)',
          hasOutstandingObligations: true,
        };
      }
    }

    return {
      department,
      status: 'pending',
      externalNotes: 'جاهز للمراجعة الإدارية المعتمدة',
      hasOutstandingObligations: false,
    };
  }
}

