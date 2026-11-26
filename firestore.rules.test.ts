/**
 * Security Rules Specification & Verification Matrix for DocuCompras Firestore Rules.
 * Covers all 12 "Dirty Dozen" adversarial payloads defined in security_spec.md.
 */

export interface DirtyDozenScenario {
  id: number;
  name: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  path: string;
  auth: { uid: string; email_verified: boolean } | null;
  payload?: Record<string, unknown>;
  expectedResult: 'PERMISSION_DENIED';
  enforcedByRule: string;
}

export const DIRTY_DOZEN_TESTS: DirtyDozenScenario[] = [
  {
    id: 1,
    name: 'Unauthenticated Access',
    operation: 'get',
    path: '/users/userA/purchaseOrders/oc-1',
    auth: null,
    expectedResult: 'PERMISSION_DENIED',
    enforcedByRule: 'isOwner(userId) -> request.auth != null'
  },
  {
    id: 2,
    name: 'Unverified Email Spoof',
    operation: 'create',
    path: '/users/userA',
    auth: { uid: 'userA', email_verified: false },
    payload: { ownerId: 'userA', displayName: 'Test', seeded: false },
    expectedResult: 'PERMISSION_DENIED',
    enforcedByRule: 'isVerified() -> request.auth.token.email_verified == true'
  },
  {
    id: 3,
    name: 'Cross-Tenant Ownership Spoof',
    operation: 'create',
    path: '/users/userB/areas/area-1',
    auth: { uid: 'userB', email_verified: true },
    payload: { id: 'area-1', ownerId: 'userA', name: 'Spoofed Area' },
    expectedResult: 'PERMISSION_DENIED',
    enforcedByRule: 'isValidArea() -> data.ownerId == userId && data.ownerId == request.auth.uid'
  },
  {
    id: 4,
    name: 'Ghost / Shadow Field Injection',
    operation: 'create',
    path: '/users/userA/areas/area-ghost',
    auth: { uid: 'userA', email_verified: true },
    payload: { id: 'area-ghost', ownerId: 'userA', isAdmin: true },
    expectedResult: 'PERMISSION_DENIED',
    enforcedByRule: 'data.keys().hasOnly([...]) rejects undeclared ghost keys'
  },
  {
    id: 5,
    name: 'ID Poisoning (Invalid Characters or Length)',
    operation: 'create',
    path: '/users/userA/areas/bad$id..script',
    auth: { uid: 'userA', email_verified: true },
    payload: { id: 'bad$id..script', ownerId: 'userA' },
    expectedResult: 'PERMISSION_DENIED',
    enforcedByRule: 'isValidId(areaId) matches ^[a-zA-Z0-9_\\-]+$ and <= 128 chars'
  },
  {
    id: 6,
    name: 'Client Timestamp Forgery',
    operation: 'create',
    path: '/users/userA/purchaseOrders/oc-time',
    auth: { uid: 'userA', email_verified: true },
    payload: { id: 'oc-time', ownerId: 'userA', createdAt: '2020-01-01T00:00:00Z' },
    expectedResult: 'PERMISSION_DENIED',
    enforcedByRule: 'incoming().createdAt == request.time && incoming().updatedAt == request.time'
  },
  {
    id: 7,
    name: 'Immortal Field Tampering (createdAt / ownerId)',
    operation: 'update',
    path: '/users/userA/areas/area-1',
    auth: { uid: 'userA', email_verified: true },
    payload: { ownerId: 'userB', createdAt: '2020-01-01T00:00:00Z' },
    expectedResult: 'PERMISSION_DENIED',
    enforcedByRule: 'incoming().ownerId == existing().ownerId && incoming().createdAt == existing().createdAt'
  },
  {
    id: 8,
    name: 'Orphaned Relational Write (Missing Area/Supplier)',
    operation: 'create',
    path: '/users/userA/purchaseOrders/oc-orphan',
    auth: { uid: 'userA', email_verified: true },
    payload: { id: 'oc-orphan', ownerId: 'userA', areaId: 'missing-area', supplierId: 'missing-sup' },
    expectedResult: 'PERMISSION_DENIED',
    enforcedByRule: 'exists(/users/$(userId)/areas/$(incoming().areaId)) && exists(/users/$(userId)/suppliers/$(incoming().supplierId))'
  },
  {
    id: 9,
    name: 'Terminal State Bypass (Editing Paid Order)',
    operation: 'update',
    path: '/users/userA/purchaseOrders/oc-283-mdj-2026',
    auth: { uid: 'userA', email_verified: true },
    payload: { status: 'borrador', totalAmount: 999999 },
    expectedResult: 'PERMISSION_DENIED',
    enforcedByRule: "existing().status != 'pagado' && existing().status != 'anulado'"
  },
  {
    id: 10,
    name: 'Unbounded Array / Oversized Payload Exhaustion',
    operation: 'create',
    path: '/users/userA/purchaseOrders/oc-huge',
    auth: { uid: 'userA', email_verified: true },
    payload: { id: 'oc-huge', ownerId: 'userA', items: [], invoicePhotoUrl: 'x'.repeat(600000) },
    expectedResult: 'PERMISSION_DENIED',
    enforcedByRule: 'data.items.size() >= 1 && data.items.size() <= 50 && data.invoicePhotoUrl.size() <= 500000'
  },
  {
    id: 11,
    name: 'Value Poisoning on Update (Invalid Status Enum / Type)',
    operation: 'update',
    path: '/users/userA/purchaseOrders/oc-draft',
    auth: { uid: 'userA', email_verified: true },
    payload: { status: 'hacked_status', totalAmount: 'not-a-number' },
    expectedResult: 'PERMISSION_DENIED',
    enforcedByRule: 'isValidPurchaseOrder(incoming(), userId) runs before affectedKeys().hasOnly()'
  },
  {
    id: 12,
    name: 'Blanket List Scraping Across Workspaces',
    operation: 'list',
    path: '/users/userA/purchaseOrders',
    auth: { uid: 'userB', email_verified: true },
    expectedResult: 'PERMISSION_DENIED',
    enforcedByRule: 'allow list: if isOwner(userId) && existing().ownerId == request.auth.uid'
  }
];
