import { EMPLOYEE_STATUSES, EMPLOYEE_TYPES, type EmployeeStatus, type EmployeeType } from '@lab/shared';
import type { RecordData } from '../adapters/types.js';

const RESOURCE_NAMESPACES: Readonly<Record<string, string>> = {
  ticket: 'game',
  incident: 'game',
  player: 'game',
  compensation: 'game',
  task: 'work',
  leave: 'hr',
  employee: 'hr',
};

export function namespaceOfResource(type: string): string {
  return RESOURCE_NAMESPACES[type] ?? type;
}

export function employeeStatusOf(record: RecordData | undefined): EmployeeStatus {
  if (record === undefined) return 'resigned';
  const raw = record['status'];
  if (raw === undefined || raw === '') return 'active';
  if (typeof raw === 'string' && (EMPLOYEE_STATUSES as readonly string[]).includes(raw)) {
    return raw as EmployeeStatus;
  }
  return 'frozen';
}

export function isEmployeeActive(record: RecordData | undefined): boolean {
  return employeeStatusOf(record) === 'active';
}

export function employeeDepartmentsOf(record: RecordData | undefined): readonly string[] {
  if (record === undefined) return [];
  const departments = new Set<string>();
  const primary = record['department'];
  if (typeof primary === 'string' && primary !== '') {
    departments.add(primary);
  }
  const raw = record['department_ids'];
  if (typeof raw === 'string' && raw !== '') {
    try {
      const parsed: unknown = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        for (const item of parsed) {
          if (typeof item === 'string' && item !== '') departments.add(item);
        }
      }
    } catch {
      return [...departments];
    }
  }
  return [...departments];
}

export function employeeCompanyOf(record: RecordData | undefined): string | undefined {
  const raw = record?.['company'];
  return typeof raw === 'string' && raw !== '' ? raw : undefined;
}

export function employeeLeaderOf(record: RecordData | undefined): string | null {
  const raw = record?.['leader_id'];
  return typeof raw === 'string' && raw !== '' ? raw : null;
}

export function employeeTypeOf(record: RecordData | undefined): EmployeeType | undefined {
  const raw = record?.['employee_type'];
  if (typeof raw === 'string' && (EMPLOYEE_TYPES as readonly string[]).includes(raw)) {
    return raw as EmployeeType;
  }
  return undefined;
}

export function isPhoneVisible(record: RecordData | undefined): boolean {
  const raw = record?.['phone_visible'];
  return raw !== 'false';
}
