import { GUEST, PERSONAS } from '@lab/shared';

/** Every identity that gets a key: the six named characters, then the guest. */
export const SEED_IDENTITIES: readonly { readonly name: string; readonly employeeId: string }[] = [
  ...Object.entries(PERSONAS).map(([name, persona]) => ({ name, employeeId: persona.employeeId })),
  { name: 'thu', employeeId: 'NV-21' },
  { name: 'nam-ops', employeeId: 'NV-22' },
  { name: 'on-duty', employeeId: 'NV-23' },
  GUEST,
];
