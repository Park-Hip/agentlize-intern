import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { DATA_DIR_ENV, realClock, SERVICE_KEY_ENV, TEST_HOOKS_ENV, type Clock } from '@lab/shared';
import { createGameAdapters } from './adapters/index.js';
import { openGatewayDatabase } from './database.js';
import { StubSystems } from './fixture.js';
import { UserRoleStore } from './identity/index.js';
import {
  createPolicyEngine,
  DEFAULT_RULES_PATH,
  RULE_IDS,
  type PersonRef,
  type Rules,
} from './policy/index.js';
import { startGateway } from './server.js';

function shippedRulesCopy(): Rules {
  return JSON.parse(readFileSync(DEFAULT_RULES_PATH, 'utf8')) as Rules;
}

function withTempRules(mutate: (rules: Rules) => void): {
  readonly path: string;
  readonly engine: ReturnType<typeof createPolicyEngine>;
  readonly cleanup: () => void;
} {
  const dir = mkdtempSync(join(tmpdir(), 'lab-rbac-rules-'));
  const path = join(dir, 'rules.json');
  const rules = shippedRulesCopy();
  mutate(rules);
  writeFileSync(path, JSON.stringify(rules, null, 2), 'utf8');
  return {
    path,
    engine: createPolicyEngine({ rulesPath: path }),
    cleanup: () => rmSync(dir, { recursive: true, force: true }),
  };
}

test('user role store: assigns scoped temporary roles, respects expiry and revocation', () => {
  const dir = mkdtempSync(join(tmpdir(), 'lab-role-store-'));
  let now = new Date('2026-12-05T08:00:00.000Z');
  const db = openGatewayDatabase(dir);
  try {
    const store = new UserRoleStore(db, () => now);
    const gameRole = store.assign({
      employeeId: 'NV-02',
      role: 'shift_lead',
      namespace: 'game',
      scopeCompany: 'Gamota',
      expiresAt: new Date('2026-12-05T09:00:00.000Z'),
    });
    const hrRole = store.assign({
      employeeId: 'NV-02',
      role: 'hr',
      namespace: 'hr',
      scopeDepartment: 'Vận hành',
    });

    assert.deepEqual(store.activeRolesFor('NV-02', { namespace: 'game', company: 'Gamota' }), ['shift_lead']);
    assert.deepEqual(store.activeRolesFor('NV-02', { namespace: 'game', company: 'Appota' }), []);
    assert.deepEqual(store.activeRolesFor('NV-02', { namespace: 'hr', department: 'Vận hành' }), ['hr']);
    assert.deepEqual(store.activeRolesFor('NV-02', { namespace: 'hr', department: 'Kinh doanh' }), []);

    now = new Date('2026-12-05T09:00:00.000Z');
    assert.deepEqual(store.activeRolesFor('NV-02', { namespace: 'game', company: 'Gamota' }), []);
    assert.deepEqual(store.activeRolesFor('NV-02', { namespace: 'hr', department: 'Vận hành' }), ['hr']);
    assert.equal(store.listForEmployee('NV-02').length, 1);
    assert.equal(store.listForEmployee('NV-02', { includeInactive: true }).length, 2);

    assert.equal(store.revoke(hrRole.assignmentId), true);
    assert.equal(store.revoke(hrRole.assignmentId), false);
    assert.deepEqual(store.activeRolesFor('NV-02', { namespace: 'hr', department: 'Vận hành' }), []);
    assert.equal(gameRole.role, 'shift_lead');
  } finally {
    db.close();
    rmSync(dir, { recursive: true, force: true });
  }
});

test('policy engine: blocks inactive actor, merges multi-role permissions, enforces explicit deny and intern guardrail', () => {
  const engine = createPolicyEngine();

  const frozen = engine.decide({
    actor: { id: 'NV-02', role: 'staff', department: 'Vận hành', status: 'frozen' },
    action: 'change_task_status',
    object: { kind: 'task', department: 'Vận hành', taskCount: 1 },
    context: { scope: 'read_write', caller: 'tho-than-web' },
  });
  assert.equal(frozen.effect, 'deny');
  assert.equal(frozen.ruleId, RULE_IDS.actorInactive);

  const unionFields = engine.allowedFields(['staff', 'hr'], 'employee', 'tho-than-desktop');
  assert.equal(unionFields.effect, 'allow');
  assert.equal(unionFields.fields.includes('personal_phone'), true);

  const unionCapped = engine.allowedFields(['staff', 'hr'], 'employee', 'user_device');
  assert.equal(unionCapped.fields.includes('personal_phone'), false);
  assert.equal(unionCapped.droppedByClient.includes('personal_phone'), true);

  const compDirect = engine.decide({
    actor: {
      id: 'NV-02',
      role: 'staff',
      roles: ['staff', 'shift_lead'],
      department: 'Vận hành',
      employeeType: 'full_time',
    },
    action: 'propose_compensation',
    object: { kind: 'compensation', department: 'Vận hành', taskCount: 1 },
    context: { scope: 'read_write', caller: 'tho-than-web' },
  });
  assert.equal(compDirect.effect, 'allow_direct');

  const internGuardrail = engine.decide({
    actor: {
      id: 'NV-05',
      role: 'on_duty',
      roles: ['on_duty'],
      department: 'Vận hành',
      employeeType: 'intern',
    },
    action: 'propose_compensation',
    object: { kind: 'compensation', department: 'Vận hành', taskCount: 1 },
    context: { scope: 'read_write', caller: 'tho-than-web' },
  });
  assert.equal(internGuardrail.effect, 'needs_approval');
  assert.match(internGuardrail.ruleId, /\.employee_type$/);

  const explicitDeny = engine.decide({
    actor: {
      id: 'NV-05',
      role: 'intern',
      roles: ['intern', 'staff'],
      department: 'Vận hành',
    },
    action: 'change_task_assignee_or_due',
    object: { kind: 'task', department: 'Vận hành', taskCount: 1 },
    context: { scope: 'read_write', caller: 'tho-than-web' },
  });
  assert.equal(explicitDeny.effect, 'deny');

  const multiDept = engine.decide({
    actor: {
      id: 'NV-02',
      role: 'staff',
      department: 'Vận hành',
      departments: ['Vận hành', 'Kinh doanh'],
    },
    action: 'change_task_status',
    object: { kind: 'task', department: 'Kinh doanh', taskCount: 1 },
    context: { scope: 'read_write', caller: 'tho-than-web' },
  });
  assert.equal(multiDept.effect, 'allow');
});

test('policy engine: enforces own_company, self scope, direct_manager approval and active-only approvers', () => {
  const { engine, cleanup } = withTempRules((rules) => {
    const taskResource = rules.resources['task'];
    const leaveResource = rules.resources['leave'];
    assert.ok(taskResource !== undefined && leaveResource !== undefined);
    taskResource.actions['change_task_status']!['staff'] = { effect: 'allow', scope: 'own_company', bulk: 'needs_approval' };
    leaveResource.actions['create_leave_request']!['staff'] = { effect: 'needs_approval', scope: 'self', bulk: 'needs_approval' };
    leaveResource.approver = 'direct_manager';
    rules.approval.same_company = true;
  });
  try {
    const sameCompany = engine.decide({
      actor: { id: 'NV-02', role: 'staff', department: 'Vận hành', company: 'Appota' },
      action: 'change_task_status',
      object: { kind: 'task', department: 'Kinh doanh', company: 'Appota', taskCount: 1 },
      context: { scope: 'read_write', caller: 'tho-than-web' },
    });
    assert.equal(sameCompany.effect, 'allow');

    const crossCompany = engine.decide({
      actor: { id: 'NV-02', role: 'staff', department: 'Vận hành', company: 'Appota' },
      action: 'change_task_status',
      object: { kind: 'task', department: 'Vận hành', company: 'Gamota', taskCount: 1 },
      context: { scope: 'read_write', caller: 'tho-than-web' },
    });
    assert.equal(crossCompany.effect, 'deny');

    const selfOk = engine.decide({
      actor: { id: 'NV-02', role: 'staff', department: 'Vận hành' },
      action: 'create_leave_request',
      object: { kind: 'leave', department: 'Vận hành', ownerId: 'NV-02', taskCount: 1 },
      context: { scope: 'read_write', caller: 'tho-than-web' },
    });
    assert.equal(selfOk.effect, 'needs_approval');

    const otherUser = engine.decide({
      actor: { id: 'NV-02', role: 'staff', department: 'Vận hành' },
      action: 'create_leave_request',
      object: { kind: 'leave', department: 'Vận hành', ownerId: 'NV-04', taskCount: 1 },
      context: { scope: 'read_write', caller: 'tho-than-web' },
    });
    assert.equal(otherUser.effect, 'deny');

    const people: PersonRef[] = [
      { id: 'NV-01', name: 'Quang', role: 'lead', department: 'Vận hành', company: 'Appota', status: 'active' },
      { id: 'NV-21', name: 'Thu', role: 'shift_lead', department: 'Vận hành', company: 'Gamota', status: 'active' },
      { id: 'NV-22', name: 'Nam', role: 'lead', department: 'Vận hành', company: 'Gamota', status: 'resigned' },
    ];

    const dmActive = engine.approversFor(
      { id: 'NV-23', department: 'Vận hành', company: 'Gamota', leaderId: 'NV-21', kind: 'leave' },
      people,
    );
    assert.deepEqual(dmActive.approvers.map((person) => person.id), ['NV-21']);

    const dmResigned = engine.approversFor(
      { id: 'NV-21', department: 'Vận hành', company: 'Gamota', leaderId: 'NV-22', kind: 'leave' },
      people,
    );
    assert.deepEqual(dmResigned.approvers, []);

    const sameCompanyLeads = engine.approversFor(
      { id: 'NV-02', department: 'Vận hành', company: 'Appota', kind: 'task' },
      people,
    );
    assert.deepEqual(sameCompanyLeads.approvers.map((person) => person.id), ['NV-01']);
  } finally {
    cleanup();
  }
});

test('gateway integration: inactive status blocks calls, scoped temporary role grants and expires, and phone_visible hides phone', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'lab-rbac-e2e-'));
  const serviceKey = randomBytes(32).toString('hex');
  let now = new Date('2026-12-05T08:00:00.000Z');
  const systems = new StubSystems();
  systems.employees = systems.employees.map((employee) => ({
    ...employee,
    status: 'active',
    company: ['NV-21', 'NV-22', 'NV-23'].includes(String(employee['employee_id'])) ? 'Gamota' : 'Appota',
    leader_id:
      employee['employee_id'] === 'NV-23'
        ? 'NV-21'
        : employee['employee_id'] === 'NV-02'
          ? 'NV-01'
          : '',
    employee_type: employee['role'] === 'intern' ? 'intern' : 'full_time',
    phone_visible: employee['employee_id'] === 'NV-04' ? 'false' : 'true',
  }));

  const gameModule = (await import(new URL('../../fake-game/dist/server.js', import.meta.url).href)) as {
    startGameServer(options: {
      port: number;
      dbPath: string;
      env: NodeJS.ProcessEnv;
      clock: Clock;
    }): Promise<{ url: string; close(): Promise<void> }>;
  };
  const game = await gameModule.startGameServer({
    port: 0,
    dbPath: join(dir, 'game.sqlite'),
    env: { [SERVICE_KEY_ENV]: serviceKey, [TEST_HOOKS_ENV]: '1' },
    clock: { ...realClock(), isFake: true, now: () => now },
  });
  const rulesPath = join(dir, 'rules.json');
  const customRules = shippedRulesCopy();
  customRules.resources['leave']!.approver = 'direct_manager';
  customRules.resources['employee']!.fields['lead'] = [
    ...customRules.resources['employee']!.fields['lead']!,
    'personal_phone',
  ];
  writeFileSync(rulesPath, JSON.stringify(customRules, null, 2), 'utf8');

  const gateway = await startGateway({
    port: 0,
    env: {
      ...process.env,
      [SERVICE_KEY_ENV]: serviceKey,
      [DATA_DIR_ENV]: join(dir, 'gateway'),
    },
    rulesPath,
    adapters: [...systems.adapters, ...createGameAdapters({ url: game.url, serviceKey })],
    now: () => now,
  });

  const callTool = async (tool: string, body: unknown, rawKey: string) => {
    const response = await fetch(`${gateway.url}/v1/tools/${tool}`, {
      method: 'POST',
      headers: { authorization: `Bearer ${rawKey}`, 'content-type': 'application/json' },
      body: JSON.stringify(body),
    });
    return {
      status: response.status,
      body: (await response.json()) as { text: string; reason_code: string | null },
    };
  };

  try {
    const hoaKey = gateway.keys.issue({ employeeId: 'NV-02', caller: 'tho-than-web' }).rawKey;
    const quangKey = gateway.keys.issue({ employeeId: 'NV-01', caller: 'tho-than-web' }).rawKey;
    const minhKey = gateway.keys.issue({ employeeId: 'NV-04', caller: 'tho-than-web' }).rawKey;
    const nhungKey = gateway.keys.issue({ employeeId: 'NV-06', caller: 'tho-than-web' }).rawKey;
    const onDutyKey = gateway.keys.issue({ employeeId: 'NV-23', caller: 'tho-than-web' }).rawKey;

    const hrReadMinh = await callTool('find_employee', { name: 'Vũ Quốc Minh' }, nhungKey);
    assert.equal(hrReadMinh.status, 200);
    assert.match(hrReadMinh.body.text, /0900 555 004/);

    const leadReadMinhHiddenPhone = await callTool('find_employee', { name: 'Vũ Quốc Minh' }, quangKey);
    assert.equal(leadReadMinhHiddenPhone.status, 200);
    assert.doesNotMatch(leadReadMinhHiddenPhone.body.text, /0900 555 004/);

    const leadReadHoaVisiblePhone = await callTool('find_employee', { name: 'Nguyễn Thị Hoa' }, quangKey);
    assert.equal(leadReadHoaVisiblePhone.status, 200);
    assert.match(leadReadHoaVisiblePhone.body.text, /0900 555 002/);

    gateway.userRoles.assign({ employeeId: 'NV-04', role: 'lead', namespace: 'hr' });
    const selfReadOwnHiddenPhone = await callTool('find_employee', { name: 'Vũ Quốc Minh' }, minhKey);
    assert.equal(selfReadOwnHiddenPhone.status, 200);
    assert.match(selfReadOwnHiddenPhone.body.text, /0900 555 004/);

    const hoaScopedHr = gateway.userRoles.assign({
      employeeId: 'NV-02',
      role: 'hr',
      namespace: 'game',
    });
    const hoaReadMinhWrongNs = await callTool('find_employee', { name: 'Vũ Quốc Minh' }, hoaKey);
    assert.equal(hoaReadMinhWrongNs.status, 200);
    assert.doesNotMatch(hoaReadMinhWrongNs.body.text, /0900 555 004/);
    gateway.userRoles.revoke(hoaScopedHr.assignmentId);

    const hoaGameRole = gateway.userRoles.assign({
      employeeId: 'NV-02',
      role: 'shift_lead',
      namespace: 'game',
      scopeCompany: 'Appota',
      expiresAt: new Date('2026-12-05T08:30:00.000Z'),
    });
    const directGrant = await callTool(
      'propose_compensation',
      { player_id: 'P-104', incident_id: 'S-12', ticket_id: 'T-1001', diamonds: 30 },
      hoaKey,
    );
    assert.equal(directGrant.status, 200);
    assert.equal(directGrant.body.reason_code, null);
    assert.match(directGrant.body.text, /Đã phát 30 kim cương/);

    now = new Date('2026-12-05T08:31:00.000Z');
    const afterExpiry = await callTool(
      'propose_compensation',
      { player_id: 'P-108', incident_id: 'S-12', ticket_id: 'T-1002', diamonds: 30 },
      hoaKey,
    );
    assert.equal(afterExpiry.status, 200);
    assert.equal(afterExpiry.body.reason_code, 'NEEDS_APPROVAL');
    assert.equal(hoaGameRole.role, 'shift_lead');

    gateway.userRoles.assign({ employeeId: 'NV-23', role: 'staff', namespace: 'hr' });
    const leaveDraft = await callTool(
      'propose_leave_request',
      { leave_type: 'annual', from_date: '2026-12-10', to_date: '2026-12-10', reason: 'Nghỉ việc gia đình' },
      onDutyKey,
    );
    assert.equal(leaveDraft.status, 200);
    assert.match(leaveDraft.body.text, /Người duyệt: Chị Thu\./);

    systems.employees = systems.employees.map((employee) =>
      employee['employee_id'] === 'NV-02' ? { ...employee, status: 'resigned' } : employee,
    );
    const resignedCall = await callTool('find_employee', { name: 'Hoa' }, hoaKey);
    assert.equal(resignedCall.status, 403);
    assert.equal(resignedCall.body.reason_code, 'NOT_PERMITTED');
    assert.match(resignedCall.body.text, /đã nghỉ việc/);
  } finally {
    await gateway.close();
    await game.close();
    rmSync(dir, { recursive: true, force: true });
  }
});
