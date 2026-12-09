import { randomBytes } from 'node:crypto';
import { EMPLOYEE_ID_PATTERN } from '@lab/shared';
import type { GatewayDatabase } from '../database.js';

export interface RoleAssignment {
  readonly assignmentId: string;
  readonly employeeId: string;
  readonly role: string;
  readonly namespace: string | null;
  readonly scopeCompany: string | null;
  readonly scopeDepartment: string | null;
  readonly expiresAt: string | null;
  readonly revokedAt: string | null;
  readonly createdAt: string;
}

export interface AssignRoleInput {
  readonly employeeId: string;
  readonly role: string;
  readonly namespace?: string | null;
  readonly scopeCompany?: string | null;
  readonly scopeDepartment?: string | null;
  readonly expiresAt?: Date | string | null;
}

export interface RoleScopeFilter {
  readonly namespace?: string | undefined;
  readonly company?: string | undefined;
  readonly department?: string | undefined;
}

interface RoleRow {
  assignment_id: string;
  employee_id: string;
  role: string;
  namespace: string | null;
  scope_company: string | null;
  scope_department: string | null;
  expires_at: string | null;
  revoked_at: string | null;
  created_at: string;
}

const SCHEMA = `
CREATE TABLE IF NOT EXISTS user_roles (
  assignment_id TEXT PRIMARY KEY,
  employee_id TEXT NOT NULL,
  role TEXT NOT NULL,
  namespace TEXT,
  scope_company TEXT,
  scope_department TEXT,
  expires_at TEXT,
  revoked_at TEXT,
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS user_roles_employee ON user_roles (employee_id);
CREATE INDEX IF NOT EXISTS user_roles_role ON user_roles (role);
`;

function toAssignment(row: RoleRow): RoleAssignment {
  return {
    assignmentId: row.assignment_id,
    employeeId: row.employee_id,
    role: row.role,
    namespace: row.namespace,
    scopeCompany: row.scope_company,
    scopeDepartment: row.scope_department,
    expiresAt: row.expires_at,
    revokedAt: row.revoked_at,
    createdAt: row.created_at,
  };
}

function normalizeNullable(value: string | null | undefined): string | null {
  if (value === undefined || value === null) return null;
  const trimmed = value.trim();
  return trimmed === '' ? null : trimmed;
}

function isAssignmentActive(assignment: RoleAssignment, now: Date): boolean {
  if (assignment.revokedAt !== null) return false;
  if (assignment.expiresAt !== null && new Date(assignment.expiresAt).getTime() <= now.getTime()) return false;
  return true;
}

export function matchesRoleScope(assignment: RoleAssignment, filter?: RoleScopeFilter): boolean {
  if (filter === undefined) return true;
  if (
    assignment.namespace !== null &&
    filter.namespace !== undefined &&
    assignment.namespace !== filter.namespace
  ) {
    return false;
  }
  if (
    assignment.scopeCompany !== null &&
    filter.company !== undefined &&
    assignment.scopeCompany !== filter.company
  ) {
    return false;
  }
  if (
    assignment.scopeDepartment !== null &&
    filter.department !== undefined &&
    assignment.scopeDepartment !== filter.department
  ) {
    return false;
  }
  return true;
}

export class UserRoleStore {
  private readonly db: GatewayDatabase;
  private readonly now: () => Date;

  constructor(db: GatewayDatabase, now: () => Date = () => new Date()) {
    this.db = db;
    this.now = now;
    this.db.exec(SCHEMA);
  }

  assign(input: AssignRoleInput): RoleAssignment {
    if (!EMPLOYEE_ID_PATTERN.test(input.employeeId)) {
      throw new Error(`invalid employeeId: ${input.employeeId}`);
    }
    const role = input.role.trim();
    if (role === '') {
      throw new Error('role must not be empty');
    }
    const assignmentId = `ur_${randomBytes(8).toString('hex')}`;
    const createdAt = this.now().toISOString();
    const expiresAt =
      input.expiresAt === undefined || input.expiresAt === null
        ? null
        : input.expiresAt instanceof Date
          ? input.expiresAt.toISOString()
          : input.expiresAt;
    const namespace = normalizeNullable(input.namespace);
    const scopeCompany = normalizeNullable(input.scopeCompany);
    const scopeDepartment = normalizeNullable(input.scopeDepartment);
    this.db
      .prepare(
        'INSERT INTO user_roles (assignment_id, employee_id, role, namespace, scope_company, scope_department, expires_at, revoked_at, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, NULL, ?)',
      )
      .run(assignmentId, input.employeeId, role, namespace, scopeCompany, scopeDepartment, expiresAt, createdAt);
    return {
      assignmentId,
      employeeId: input.employeeId,
      role,
      namespace,
      scopeCompany,
      scopeDepartment,
      expiresAt,
      revokedAt: null,
      createdAt,
    };
  }

  revoke(assignmentId: string): boolean {
    const result = this.db
      .prepare('UPDATE user_roles SET revoked_at = ? WHERE assignment_id = ? AND revoked_at IS NULL')
      .run(this.now().toISOString(), assignmentId);
    return result.changes > 0;
  }

  revokeAllForEmployee(employeeId: string): number {
    const result = this.db
      .prepare('UPDATE user_roles SET revoked_at = ? WHERE employee_id = ? AND revoked_at IS NULL')
      .run(this.now().toISOString(), employeeId);
    return result.changes;
  }

  listForEmployee(employeeId: string, options: { readonly includeInactive?: boolean } = {}): readonly RoleAssignment[] {
    const rows = this.db
      .prepare('SELECT * FROM user_roles WHERE employee_id = ? ORDER BY created_at, assignment_id')
      .all(employeeId) as RoleRow[];
    const assignments = rows.map(toAssignment);
    if (options.includeInactive === true) return assignments;
    const now = this.now();
    return assignments.filter((assignment) => isAssignmentActive(assignment, now));
  }

  activeRolesFor(employeeId: string, filter?: RoleScopeFilter): readonly string[] {
    const active = this.listForEmployee(employeeId);
    return [...new Set(active.filter((assignment) => matchesRoleScope(assignment, filter)).map((assignment) => assignment.role))];
  }

  listAllActive(): readonly RoleAssignment[] {
    const rows = this.db
      .prepare('SELECT * FROM user_roles WHERE revoked_at IS NULL ORDER BY created_at, assignment_id')
      .all() as RoleRow[];
    const now = this.now();
    return rows.map(toAssignment).filter((assignment) => isAssignmentActive(assignment, now));
  }
}
