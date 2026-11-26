import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  Unsubscribe,
} from 'firebase/firestore';
import { User } from 'firebase/auth';
import { db } from '../firebase';
import {
  Area,
  CompanyProfile,
  DocumentStatus,
  DocumentType,
  GeneralDocument,
  PaymentMethod,
  PurchaseOrder,
  Supplier,
  Voucher,
} from '../types';
import {
  INITIAL_AREAS,
  INITIAL_COMPANY_PROFILE,
  INITIAL_DOCUMENTS,
  INITIAL_PURCHASE_ORDERS,
  INITIAL_SUPPLIERS,
  INITIAL_VOUCHERS,
} from '../data/initialData';
import { handleFirestoreError, OperationType } from './firestoreError';

// ============================================================================
// Defensive Payload Sanitization & Blueprint Boundary Helpers
// ============================================================================
const ALLOWED_CURRENCIES = ['PEN', 'USD', 'COP', 'MXN', 'EUR'] as const;
const ALLOWED_STATUSES: DocumentStatus[] = ['borrador', 'pendiente', 'aprobado', 'pagado', 'anulado'];
const ALLOWED_DOC_TYPES: DocumentType[] = [
  'orden_compra',
  'comprobante_pago',
  'factura_proveedor',
  'solicitud_compra',
  'contrato',
  'otro',
];
const ALLOWED_PAYMENT_METHODS: PaymentMethod[] = [
  'transferencia',
  'cheque',
  'tarjeta_corporativa',
  'efectivo',
];

function clampStr(val: unknown, maxLen: number, fallback = ''): string {
  const s = typeof val === 'string' ? val : val == null ? fallback : String(val);
  return s.length > maxLen ? s.slice(0, maxLen) : s;
}

function clampNonEmptyStr(val: unknown, maxLen: number, fallback: string): string {
  const s = clampStr(val, maxLen, fallback).trim();
  return s.length > 0 ? s.slice(0, maxLen) : fallback.slice(0, maxLen);
}

export function sanitizeFirestoreId(raw: unknown, prefix = 'id'): string {
  const cleaned = String(raw || '')
    .replace(/[^a-zA-Z0-9_\-]/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 128);
  return cleaned.length > 0 ? cleaned : `${prefix}-${Date.now()}`;
}

function clampCurrency(val: unknown, fallback = 'PEN'): string {
  const s = String(val || fallback).toUpperCase();
  return (ALLOWED_CURRENCIES as readonly string[]).includes(s) ? s : fallback;
}

function clampStatus(val: unknown): DocumentStatus {
  const s = String(val || 'borrador') as DocumentStatus;
  return ALLOWED_STATUSES.includes(s) ? s : 'borrador';
}

function clampNonNegNum(val: unknown, fallback = 0): number {
  const n = Number(val);
  if (!Number.isFinite(n) || n < 0) return fallback;
  return n;
}

function clampDateStr(val: unknown): string {
  const today = new Date().toISOString().split('T')[0];
  const s = clampStr(val, 32, today).trim();
  return s.length >= 8 ? s : today;
}

function timestampToIso(val: unknown): string {
  if (val instanceof Timestamp) {
    return val.toDate().toISOString();
  }
  if (val && typeof val === 'object' && 'toDate' in val && typeof (val as { toDate: () => Date }).toDate === 'function') {
    return (val as { toDate: () => Date }).toDate().toISOString();
  }
  if (typeof val === 'string' && val.length > 0) {
    return val;
  }
  return new Date().toISOString();
}

// ============================================================================
// Payload Builders (Strict Keys matching firebase-blueprint.json & rules)
// ============================================================================
function buildCompanyProfileFields(userId: string, profile: CompanyProfile) {
  return {
    ownerId: userId,
    name: clampNonEmptyStr(profile.name, 200, 'Molino Don Julio S.A.C.'),
    taxId: clampNonEmptyStr(profile.taxId, 64, 'RUC Pendiente'),
    legalRepresentative: clampNonEmptyStr(profile.legalRepresentative, 150, 'Gerencia General'),
    address: clampStr(profile.address, 300),
    city: clampStr(profile.city, 120),
    phone: clampStr(profile.phone, 64),
    email: clampStr(profile.email, 150),
    website: clampStr(profile.website, 200),
    defaultCurrency: clampCurrency(profile.defaultCurrency, 'PEN'),
    defaultTaxRate: Math.min(100, clampNonNegNum(profile.defaultTaxRate, 18)),
    defaultPaymentTerms: clampStr(profile.defaultPaymentTerms, 150),
    defaultDeliveryAddress: clampStr(profile.defaultDeliveryAddress, 300),
  };
}

function buildAreaFields(userId: string, area: Area) {
  const id = sanitizeFirestoreId(area.id, 'area');
  return {
    id,
    ownerId: userId,
    name: clampNonEmptyStr(area.name, 150, 'Área Sin Nombre'),
    code: clampNonEmptyStr(area.code, 32, 'AR-01'),
    description: clampStr(area.description, 500),
    manager: clampStr(area.manager, 150),
    budgetTotal: clampNonNegNum(area.budgetTotal, 0),
    budgetPeriod: clampNonEmptyStr(area.budgetPeriod, 100, '2026'),
    color: clampNonEmptyStr(area.color, 32, '#6366f1'),
  };
}

function buildSupplierFields(userId: string, supplier: Supplier) {
  const id = sanitizeFirestoreId(supplier.id, 'sup');
  return {
    id,
    ownerId: userId,
    name: clampNonEmptyStr(supplier.name, 200, 'Proveedor'),
    taxId: clampNonEmptyStr(supplier.taxId, 64, 'RUC/NIT Pendiente'),
    contactPerson: clampStr(supplier.contactPerson, 150),
    phone: clampStr(supplier.phone, 64),
    email: clampStr(supplier.email, 150),
    address: clampStr(supplier.address, 300),
    city: clampStr(supplier.city, 100),
    bankName: clampStr(supplier.bankName, 120),
    bankAccountType: clampStr(supplier.bankAccountType, 80),
    bankAccountNumber: clampStr(supplier.bankAccountNumber, 80),
  };
}

function buildPurchaseOrderFields(userId: string, order: PurchaseOrder) {
  const id = sanitizeFirestoreId(order.id, 'oc');
  const boundedItems = (order.items && order.items.length > 0 ? order.items : [
    {
      id: `item-${Date.now()}`,
      code: 'ITEM-01',
      description: 'Suministro general',
      quantity: 1,
      unit: 'UNID',
      unitPrice: 0,
      taxRate: 18,
      discountPercent: 0,
      subtotal: 0,
      taxAmount: 0,
      total: 0,
    },
  ]).slice(0, 50);

  const signatures: {
    requesterSigned: boolean;
    requesterName: string;
    approverSigned: boolean;
    approverName: string;
    dateSigned?: string;
  } = {
    requesterSigned: Boolean(order.signatures?.requesterSigned),
    requesterName: clampStr(order.signatures?.requesterName, 150),
    approverSigned: Boolean(order.signatures?.approverSigned),
    approverName: clampStr(order.signatures?.approverName, 150),
  };
  if (order.signatures?.dateSigned) {
    signatures.dateSigned = clampStr(order.signatures.dateSigned, 32);
  }

  const base: Record<string, unknown> = {
    id,
    ownerId: userId,
    folio: clampNonEmptyStr(order.folio, 64, 'OC-SIN-FOLIO'),
    issueDate: clampDateStr(order.issueDate),
    deliveryDate: clampStr(order.deliveryDate, 32),
    areaId: sanitizeFirestoreId(order.areaId, 'area'),
    areaName: clampNonEmptyStr(order.areaName, 150, 'Área General'),
    requester: clampStr(order.requester, 150),
    approver: clampStr(order.approver, 150),
    supplierId: sanitizeFirestoreId(order.supplierId, 'sup'),
    supplierName: clampNonEmptyStr(order.supplierName, 200, 'Proveedor'),
    supplierTaxId: clampStr(order.supplierTaxId, 64),
    supplierContact: clampStr(order.supplierContact, 150),
    supplierPhone: clampStr(order.supplierPhone, 64),
    supplierEmail: clampStr(order.supplierEmail, 150),
    supplierAddress: clampStr(order.supplierAddress, 300),
    paymentCondition: clampStr(order.paymentCondition, 150),
    deliveryAddress: clampStr(order.deliveryAddress, 300),
    currency: clampCurrency(order.currency, 'PEN'),
    items: boundedItems,
    subtotal: clampNonNegNum(order.subtotal, 0),
    totalTax: clampNonNegNum(order.totalTax, 0),
    totalDiscount: clampNonNegNum(order.totalDiscount, 0),
    totalAmount: clampNonNegNum(order.totalAmount, 0),
    status: clampStatus(order.status),
    notes: clampStr(order.notes, 2000),
    termsAndConditions: clampStr(order.termsAndConditions, 2000),
    signatures,
  };

  if (order.invoicePhotoUrl && order.invoicePhotoUrl.length <= 500000) {
    base.invoicePhotoUrl = order.invoicePhotoUrl;
  }
  if (order.invoiceNumber !== undefined && order.invoiceNumber !== null) {
    base.invoiceNumber = clampStr(order.invoiceNumber, 64);
  }
  if (order.relatedVoucherId) {
    base.relatedVoucherId = clampStr(order.relatedVoucherId, 128);
  }
  if (order.relatedVoucherFolio) {
    base.relatedVoucherFolio = clampStr(order.relatedVoucherFolio, 64);
  }

  return base;
}

function buildVoucherFields(userId: string, voucher: Voucher) {
  const id = sanitizeFirestoreId(voucher.id, 'cp');
  const voucherType = ['pago_orden', 'gasto_directo', 'recepcion_bienes'].includes(voucher.voucherType)
    ? voucher.voucherType
    : 'pago_orden';
  const paymentMethod = ALLOWED_PAYMENT_METHODS.includes(voucher.paymentMethod)
    ? voucher.paymentMethod
    : 'transferencia';

  const base: Record<string, unknown> = {
    id,
    ownerId: userId,
    folio: clampNonEmptyStr(voucher.folio, 64, 'CP-SIN-FOLIO'),
    voucherType,
    issueDate: clampDateStr(voucher.issueDate),
    paymentDate: clampStr(voucher.paymentDate, 32),
    areaId: sanitizeFirestoreId(voucher.areaId, 'area'),
    areaName: clampNonEmptyStr(voucher.areaName, 150, 'Área General'),
    supplierId: sanitizeFirestoreId(voucher.supplierId, 'sup'),
    supplierName: clampNonEmptyStr(voucher.supplierName, 200, 'Proveedor'),
    supplierTaxId: clampStr(voucher.supplierTaxId, 64),
    paymentMethod,
    bankOrigin: clampStr(voucher.bankOrigin, 150),
    transactionReference: clampStr(voucher.transactionReference, 120),
    concept: clampNonEmptyStr(voucher.concept, 1000, 'Pago de suministro o servicio'),
    grossAmount: clampNonNegNum(voucher.grossAmount, 0),
    retentions: Array.isArray(voucher.retentions) ? voucher.retentions.slice(0, 20) : [],
    retentionsTotal: clampNonNegNum(voucher.retentionsTotal, 0),
    netPaidAmount: clampNonNegNum(voucher.netPaidAmount, 0),
    currency: clampCurrency(voucher.currency, 'PEN'),
    beneficiaryName: clampNonEmptyStr(voucher.beneficiaryName, 200, 'Beneficiario'),
    beneficiaryTaxId: clampStr(voucher.beneficiaryTaxId, 64),
    preparedBy: clampStr(voucher.preparedBy, 150),
    approvedBy: clampStr(voucher.approvedBy, 150),
    receivedBy: clampStr(voucher.receivedBy, 150),
    status: clampStatus(voucher.status),
    notes: clampStr(voucher.notes, 2000),
    itemsSummary: Array.isArray(voucher.itemsSummary) ? voucher.itemsSummary.slice(0, 50) : [],
  };

  if (voucher.relatedPurchaseOrderId) {
    base.relatedPurchaseOrderId = clampStr(voucher.relatedPurchaseOrderId, 128);
  }
  if (voucher.relatedPurchaseOrderFolio) {
    base.relatedPurchaseOrderFolio = clampStr(voucher.relatedPurchaseOrderFolio, 64);
  }

  return base;
}

function buildDocumentFields(userId: string, docItem: GeneralDocument) {
  const id = sanitizeFirestoreId(docItem.id, 'doc');
  const docType = ALLOWED_DOC_TYPES.includes(docItem.docType) ? docItem.docType : 'otro';
  const tags = Array.isArray(docItem.tags)
    ? docItem.tags.slice(0, 10).map((t) => clampStr(t, 64)).filter(Boolean)
    : [];

  const base: Record<string, unknown> = {
    id,
    ownerId: userId,
    folio: clampNonEmptyStr(docItem.folio, 64, 'DOC-001'),
    title: clampNonEmptyStr(docItem.title, 250, 'Documento Registrado'),
    docType,
    areaId: sanitizeFirestoreId(docItem.areaId, 'area'),
    areaName: clampNonEmptyStr(docItem.areaName, 150, 'Área General'),
    supplierName: clampStr(docItem.supplierName, 200),
    issueDate: clampDateStr(docItem.issueDate),
    amount: clampNonNegNum(docItem.amount, 0),
    currency: clampCurrency(docItem.currency, 'PEN'),
    status: clampStatus(docItem.status),
    tags,
    notes: clampStr(docItem.notes, 2000),
  };

  if (docItem.referenceId) {
    base.referenceId = clampStr(docItem.referenceId, 128);
  }
  if (docItem.referenceType === 'purchase_order' || docItem.referenceType === 'voucher') {
    base.referenceType = docItem.referenceType;
  }
  if (docItem.invoicePhotoUrl && docItem.invoicePhotoUrl.length <= 500000) {
    base.invoicePhotoUrl = docItem.invoicePhotoUrl;
  }
  if (docItem.fileAttachmentName) {
    base.fileAttachmentName = clampStr(docItem.fileAttachmentName, 250);
  }
  if (docItem.fileAttachmentSize) {
    base.fileAttachmentSize = clampStr(docItem.fileAttachmentSize, 64);
  }

  return base;
}

// ============================================================================
// Workspace Initialization & Seeding
// ============================================================================
export async function ensureUserWorkspaceAndSeed(user: User): Promise<void> {
  const userId = user.uid;
  const userDocPath = `users/${userId}`;
  const userRef = doc(db, 'users', userId);

  let alreadySeeded = false;
  try {
    const snap = await getDoc(userRef);
    if (!snap.exists()) {
      await setDoc(userRef, {
        ownerId: userId,
        displayName: clampStr(user.displayName || user.email || 'Usuario', 150),
        seeded: false,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      alreadySeeded = Boolean(snap.data()?.seeded);
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, userDocPath);
  }

  if (alreadySeeded) return;

  await seedInitialWorkspaceData(userId);
}

async function seedInitialWorkspaceData(userId: string): Promise<void> {
  // 1. Seed Company Profile (isolated under /private)
  const profilePath = `users/${userId}/private/companyProfile`;
  try {
    const profileRef = doc(db, 'users', userId, 'private', 'companyProfile');
    const profileSnap = await getDoc(profileRef);
    if (!profileSnap.exists()) {
      await setDoc(profileRef, {
        ...buildCompanyProfileFields(userId, INITIAL_COMPANY_PROFILE),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, profilePath);
  }

  // 2. Seed Areas and Suppliers first (parent refs required by Orders & Vouchers)
  await Promise.all(
    INITIAL_AREAS.map(async (area) => {
      const path = `users/${userId}/areas/${area.id}`;
      try {
        const ref = doc(db, 'users', userId, 'areas', area.id);
        const snap = await getDoc(ref);
        if (!snap.exists()) {
          await setDoc(ref, {
            ...buildAreaFields(userId, area),
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, path);
      }
    })
  );

  await Promise.all(
    INITIAL_SUPPLIERS.map(async (supplier) => {
      const path = `users/${userId}/suppliers/${supplier.id}`;
      try {
        const ref = doc(db, 'users', userId, 'suppliers', supplier.id);
        const snap = await getDoc(ref);
        if (!snap.exists()) {
          await setDoc(ref, {
            ...buildSupplierFields(userId, supplier),
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, path);
      }
    })
  );

  // 3. Seed Purchase Orders, Vouchers, and Documents
  await Promise.all(
    INITIAL_PURCHASE_ORDERS.map(async (order) => {
      const path = `users/${userId}/purchaseOrders/${order.id}`;
      try {
        const ref = doc(db, 'users', userId, 'purchaseOrders', order.id);
        const snap = await getDoc(ref);
        if (!snap.exists()) {
          await setDoc(ref, {
            ...buildPurchaseOrderFields(userId, order),
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, path);
      }
    })
  );

  await Promise.all(
    INITIAL_VOUCHERS.map(async (voucher) => {
      const path = `users/${userId}/vouchers/${voucher.id}`;
      try {
        const ref = doc(db, 'users', userId, 'vouchers', voucher.id);
        const snap = await getDoc(ref);
        if (!snap.exists()) {
          await setDoc(ref, {
            ...buildVoucherFields(userId, voucher),
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, path);
      }
    })
  );

  await Promise.all(
    INITIAL_DOCUMENTS.map(async (docItem) => {
      const path = `users/${userId}/documents/${docItem.id}`;
      try {
        const ref = doc(db, 'users', userId, 'documents', docItem.id);
        const snap = await getDoc(ref);
        if (!snap.exists()) {
          await setDoc(ref, {
            ...buildDocumentFields(userId, docItem),
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, path);
      }
    })
  );

  // 4. Mark workspace as seeded
  const userPath = `users/${userId}`;
  try {
    await updateDoc(doc(db, 'users', userId), {
      seeded: true,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, userPath);
  }
}

// ============================================================================
// Real-time Listeners
// ============================================================================
export interface WorkspaceSubscriptionCallbacks {
  onCompanyProfile: (profile: CompanyProfile) => void;
  onAreas: (areas: Area[]) => void;
  onSuppliers: (suppliers: Supplier[]) => void;
  onPurchaseOrders: (orders: PurchaseOrder[]) => void;
  onVouchers: (vouchers: Voucher[]) => void;
  onDocuments: (documents: GeneralDocument[]) => void;
  onError: (err: Error) => void;
}

export function subscribeWorkspaceData(
  userId: string,
  callbacks: WorkspaceSubscriptionCallbacks
): () => void {
  const unsubscribers: Unsubscribe[] = [];

  const handleListenerError = (error: unknown, op: OperationType, path: string) => {
    try {
      handleFirestoreError(error, op, path);
    } catch (wrapped) {
      callbacks.onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
    }
  };

  // Company profile (private doc)
  const profilePath = `users/${userId}/private/companyProfile`;
  unsubscribers.push(
    onSnapshot(
      doc(db, 'users', userId, 'private', 'companyProfile'),
      (snap) => {
        if (snap.exists()) {
          const d = snap.data();
          callbacks.onCompanyProfile({
            name: d.name,
            taxId: d.taxId,
            legalRepresentative: d.legalRepresentative,
            address: d.address,
            city: d.city,
            phone: d.phone,
            email: d.email,
            website: d.website,
            defaultCurrency: d.defaultCurrency,
            defaultTaxRate: d.defaultTaxRate,
            defaultPaymentTerms: d.defaultPaymentTerms,
            defaultDeliveryAddress: d.defaultDeliveryAddress,
          });
        }
      },
      (error) => handleListenerError(error, OperationType.GET, profilePath)
    )
  );

  // Areas
  const areasPath = `users/${userId}/areas`;
  unsubscribers.push(
    onSnapshot(
      query(collection(db, 'users', userId, 'areas'), where('ownerId', '==', userId)),
      (snapshot) => {
        const list: Area[] = snapshot.docs.map((d) => {
          const data = d.data();
          return {
            id: data.id,
            name: data.name,
            code: data.code,
            description: data.description,
            manager: data.manager,
            budgetTotal: data.budgetTotal,
            budgetPeriod: data.budgetPeriod,
            color: data.color,
          };
        });
        callbacks.onAreas(list);
      },
      (error) => handleListenerError(error, OperationType.LIST, areasPath)
    )
  );

  // Suppliers
  const suppliersPath = `users/${userId}/suppliers`;
  unsubscribers.push(
    onSnapshot(
      query(collection(db, 'users', userId, 'suppliers'), where('ownerId', '==', userId)),
      (snapshot) => {
        const list: Supplier[] = snapshot.docs.map((d) => {
          const data = d.data();
          return {
            id: data.id,
            name: data.name,
            taxId: data.taxId,
            contactPerson: data.contactPerson,
            phone: data.phone,
            email: data.email,
            address: data.address,
            city: data.city,
            bankName: data.bankName,
            bankAccountType: data.bankAccountType,
            bankAccountNumber: data.bankAccountNumber,
          };
        });
        callbacks.onSuppliers(list);
      },
      (error) => handleListenerError(error, OperationType.LIST, suppliersPath)
    )
  );

  // Purchase Orders
  const ordersPath = `users/${userId}/purchaseOrders`;
  unsubscribers.push(
    onSnapshot(
      query(collection(db, 'users', userId, 'purchaseOrders'), where('ownerId', '==', userId)),
      (snapshot) => {
        const list: PurchaseOrder[] = snapshot.docs
          .map((d) => {
            const data = d.data();
            return {
              id: data.id,
              folio: data.folio,
              issueDate: data.issueDate,
              deliveryDate: data.deliveryDate,
              areaId: data.areaId,
              areaName: data.areaName,
              requester: data.requester,
              approver: data.approver,
              supplierId: data.supplierId,
              supplierName: data.supplierName,
              supplierTaxId: data.supplierTaxId,
              supplierContact: data.supplierContact,
              supplierPhone: data.supplierPhone,
              supplierEmail: data.supplierEmail,
              supplierAddress: data.supplierAddress,
              paymentCondition: data.paymentCondition,
              deliveryAddress: data.deliveryAddress,
              currency: data.currency,
              items: data.items || [],
              subtotal: data.subtotal,
              totalTax: data.totalTax,
              totalDiscount: data.totalDiscount,
              totalAmount: data.totalAmount,
              status: data.status,
              notes: data.notes,
              termsAndConditions: data.termsAndConditions,
              invoicePhotoUrl: data.invoicePhotoUrl,
              invoiceNumber: data.invoiceNumber,
              signatures: data.signatures,
              relatedVoucherId: data.relatedVoucherId,
              relatedVoucherFolio: data.relatedVoucherFolio,
              createdAt: timestampToIso(data.createdAt),
              updatedAt: timestampToIso(data.updatedAt),
            };
          })
          .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
        callbacks.onPurchaseOrders(list);
      },
      (error) => handleListenerError(error, OperationType.LIST, ordersPath)
    )
  );

  // Vouchers
  const vouchersPath = `users/${userId}/vouchers`;
  unsubscribers.push(
    onSnapshot(
      query(collection(db, 'users', userId, 'vouchers'), where('ownerId', '==', userId)),
      (snapshot) => {
        const list: Voucher[] = snapshot.docs
          .map((d) => {
            const data = d.data();
            return {
              id: data.id,
              folio: data.folio,
              voucherType: data.voucherType,
              issueDate: data.issueDate,
              paymentDate: data.paymentDate,
              areaId: data.areaId,
              areaName: data.areaName,
              supplierId: data.supplierId,
              supplierName: data.supplierName,
              supplierTaxId: data.supplierTaxId,
              relatedPurchaseOrderId: data.relatedPurchaseOrderId,
              relatedPurchaseOrderFolio: data.relatedPurchaseOrderFolio,
              paymentMethod: data.paymentMethod,
              bankOrigin: data.bankOrigin,
              transactionReference: data.transactionReference,
              concept: data.concept,
              grossAmount: data.grossAmount,
              retentions: data.retentions || [],
              retentionsTotal: data.retentionsTotal,
              netPaidAmount: data.netPaidAmount,
              currency: data.currency,
              beneficiaryName: data.beneficiaryName,
              beneficiaryTaxId: data.beneficiaryTaxId,
              preparedBy: data.preparedBy,
              approvedBy: data.approvedBy,
              receivedBy: data.receivedBy,
              status: data.status,
              notes: data.notes,
              itemsSummary: data.itemsSummary || [],
              createdAt: timestampToIso(data.createdAt),
              updatedAt: timestampToIso(data.updatedAt),
            };
          })
          .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
        callbacks.onVouchers(list);
      },
      (error) => handleListenerError(error, OperationType.LIST, vouchersPath)
    )
  );

  // Documents
  const docsPath = `users/${userId}/documents`;
  unsubscribers.push(
    onSnapshot(
      query(collection(db, 'users', userId, 'documents'), where('ownerId', '==', userId)),
      (snapshot) => {
        const list: GeneralDocument[] = snapshot.docs
          .map((d) => {
            const data = d.data();
            return {
              id: data.id,
              folio: data.folio,
              title: data.title,
              docType: data.docType,
              areaId: data.areaId,
              areaName: data.areaName,
              supplierName: data.supplierName,
              issueDate: data.issueDate,
              amount: data.amount,
              currency: data.currency,
              status: data.status,
              tags: data.tags || [],
              notes: data.notes,
              referenceId: data.referenceId,
              referenceType: data.referenceType,
              invoicePhotoUrl: data.invoicePhotoUrl,
              fileAttachmentName: data.fileAttachmentName,
              fileAttachmentSize: data.fileAttachmentSize,
              createdAt: timestampToIso(data.createdAt),
              updatedAt: timestampToIso(data.updatedAt),
            };
          })
          .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
        callbacks.onDocuments(list);
      },
      (error) => handleListenerError(error, OperationType.LIST, docsPath)
    )
  );

  return () => {
    unsubscribers.forEach((unsub) => unsub());
  };
}

// ============================================================================
// CRUD Operations
// ============================================================================
export async function saveCompanyProfileToFirestore(
  userId: string,
  profile: CompanyProfile
): Promise<void> {
  const path = `users/${userId}/private/companyProfile`;
  try {
    const ref = doc(db, 'users', userId, 'private', 'companyProfile');
    const snap = await getDoc(ref);
    const fields = buildCompanyProfileFields(userId, profile);
    if (snap.exists()) {
      const { ownerId: _ignored, ...updateFields } = fields;
      await updateDoc(ref, {
        ...updateFields,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        ...fields,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function saveAreaToFirestore(userId: string, area: Area): Promise<void> {
  const fields = buildAreaFields(userId, area);
  const path = `users/${userId}/areas/${fields.id}`;
  try {
    const ref = doc(db, 'users', userId, 'areas', fields.id);
    const snap = await getDoc(ref);
    if (snap.exists()) {
      const { id: _id, ownerId: _ownerId, ...updateFields } = fields;
      await updateDoc(ref, {
        ...updateFields,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        ...fields,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function saveSupplierToFirestore(userId: string, supplier: Supplier): Promise<void> {
  const fields = buildSupplierFields(userId, supplier);
  const path = `users/${userId}/suppliers/${fields.id}`;
  try {
    const ref = doc(db, 'users', userId, 'suppliers', fields.id);
    const snap = await getDoc(ref);
    if (snap.exists()) {
      const { id: _id, ownerId: _ownerId, ...updateFields } = fields;
      await updateDoc(ref, {
        ...updateFields,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        ...fields,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteSupplierFromFirestore(
  userId: string,
  supplierId: string
): Promise<void> {
  const safeId = sanitizeFirestoreId(supplierId, 'sup');
  const path = `users/${userId}/suppliers/${safeId}`;
  try {
    await deleteDoc(doc(db, 'users', userId, 'suppliers', safeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function savePurchaseOrderToFirestore(
  userId: string,
  order: PurchaseOrder,
  docItem: GeneralDocument
): Promise<void> {
  const orderFields = buildPurchaseOrderFields(userId, order);
  const orderId = orderFields.id as string;
  const orderPath = `users/${userId}/purchaseOrders/${orderId}`;

  try {
    const orderRef = doc(db, 'users', userId, 'purchaseOrders', orderId);
    const snap = await getDoc(orderRef);
    if (snap.exists()) {
      const {
        id: _id,
        ownerId: _ownerId,
        relatedVoucherId: _rvId,
        relatedVoucherFolio: _rvFolio,
        ...updateFields
      } = orderFields;
      await updateDoc(orderRef, {
        ...updateFields,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(orderRef, {
        ...orderFields,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, orderPath);
  }

  await saveDocumentToFirestore(userId, { ...docItem, referenceId: orderId });
}

export async function deletePurchaseOrderFromFirestore(
  userId: string,
  orderId: string,
  relatedDocIds: string[]
): Promise<void> {
  const safeId = sanitizeFirestoreId(orderId, 'oc');
  const path = `users/${userId}/purchaseOrders/${safeId}`;
  try {
    await deleteDoc(doc(db, 'users', userId, 'purchaseOrders', safeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }

  await Promise.all(relatedDocIds.map((docId) => deleteDocumentFromFirestore(userId, docId)));
}

export async function saveVoucherToFirestore(
  userId: string,
  voucher: Voucher,
  docItem: GeneralDocument,
  linkedOrderIdToMarkPaid?: string
): Promise<void> {
  const voucherFields = buildVoucherFields(userId, voucher);
  const voucherId = voucherFields.id as string;
  const voucherPath = `users/${userId}/vouchers/${voucherId}`;

  try {
    const voucherRef = doc(db, 'users', userId, 'vouchers', voucherId);
    const snap = await getDoc(voucherRef);
    if (snap.exists()) {
      const { id: _id, ownerId: _ownerId, ...updateFields } = voucherFields;
      await updateDoc(voucherRef, {
        ...updateFields,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(voucherRef, {
        ...voucherFields,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, voucherPath);
  }

  if (linkedOrderIdToMarkPaid) {
    const safeOrderId = sanitizeFirestoreId(linkedOrderIdToMarkPaid, 'oc');
    const orderPath = `users/${userId}/purchaseOrders/${safeOrderId}`;
    try {
      const orderRef = doc(db, 'users', userId, 'purchaseOrders', safeOrderId);
      const orderSnap = await getDoc(orderRef);
      if (
        orderSnap.exists() &&
        orderSnap.data()?.status !== 'pagado' &&
        orderSnap.data()?.status !== 'anulado'
      ) {
        await updateDoc(orderRef, {
          status: 'pagado',
          relatedVoucherId: voucherId,
          relatedVoucherFolio: voucherFields.folio,
          updatedAt: serverTimestamp(),
        });
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, orderPath);
    }
  }

  await saveDocumentToFirestore(userId, { ...docItem, referenceId: voucherId });
}

export async function deleteVoucherFromFirestore(
  userId: string,
  voucherId: string,
  relatedDocIds: string[]
): Promise<void> {
  const safeId = sanitizeFirestoreId(voucherId, 'cp');
  const path = `users/${userId}/vouchers/${safeId}`;
  try {
    await deleteDoc(doc(db, 'users', userId, 'vouchers', safeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }

  await Promise.all(relatedDocIds.map((docId) => deleteDocumentFromFirestore(userId, docId)));
}

export async function saveDocumentToFirestore(
  userId: string,
  docItem: GeneralDocument
): Promise<void> {
  const fields = buildDocumentFields(userId, docItem);
  const docId = fields.id as string;
  const path = `users/${userId}/documents/${docId}`;
  try {
    const ref = doc(db, 'users', userId, 'documents', docId);
    const snap = await getDoc(ref);
    if (snap.exists()) {
      const { id: _id, ownerId: _ownerId, ...updateFields } = fields;
      await updateDoc(ref, {
        ...updateFields,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        ...fields,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteDocumentFromFirestore(userId: string, docId: string): Promise<void> {
  const safeId = sanitizeFirestoreId(docId, 'doc');
  const path = `users/${userId}/documents/${safeId}`;
  try {
    await deleteDoc(doc(db, 'users', userId, 'documents', safeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

async function clearCollection(userId: string, collectionName: string): Promise<void> {
  const path = `users/${userId}/${collectionName}`;
  try {
    const q = query(collection(db, 'users', userId, collectionName), where('ownerId', '==', userId));
    const snap = await getDocs(q);
    await Promise.all(snap.docs.map((d) => deleteDoc(d.ref)));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function resetWorkspaceToDemoFirestore(userId: string): Promise<void> {
  await Promise.all([
    clearCollection(userId, 'documents'),
    clearCollection(userId, 'vouchers'),
    clearCollection(userId, 'purchaseOrders'),
  ]);
  await Promise.all([
    clearCollection(userId, 'areas'),
    clearCollection(userId, 'suppliers'),
  ]);

  await saveCompanyProfileToFirestore(userId, INITIAL_COMPANY_PROFILE);

  try {
    await updateDoc(doc(db, 'users', userId), {
      seeded: false,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `users/${userId}`);
  }

  await seedInitialWorkspaceData(userId);
}

export async function importBackupToFirestore(
  userId: string,
  parsed: {
    areas: Area[];
    suppliers?: Supplier[];
    purchaseOrders: PurchaseOrder[];
    vouchers?: Voucher[];
    documents?: GeneralDocument[];
    companyProfile?: CompanyProfile;
  }
): Promise<void> {
  if (parsed.companyProfile) {
    await saveCompanyProfileToFirestore(userId, parsed.companyProfile);
  }

  // Upsert areas and suppliers first so relational checks succeed
  await Promise.all((parsed.areas || []).map((a) => saveAreaToFirestore(userId, a)));
  await Promise.all((parsed.suppliers || []).map((s) => saveSupplierToFirestore(userId, s)));

  // Then purchase orders, vouchers, and documents
  for (const order of parsed.purchaseOrders || []) {
    const fields = buildPurchaseOrderFields(userId, order);
    const id = fields.id as string;
    const ref = doc(db, 'users', userId, 'purchaseOrders', id);
    const path = `users/${userId}/purchaseOrders/${id}`;
    try {
      const snap = await getDoc(ref);
      if (snap.exists()) {
        if (snap.data()?.status !== 'pagado' && snap.data()?.status !== 'anulado') {
          const { id: _id, ownerId: _o, relatedVoucherId: _rv, relatedVoucherFolio: _rf, ...u } = fields;
          await updateDoc(ref, { ...u, updatedAt: serverTimestamp() });
        }
      } else {
        await setDoc(ref, { ...fields, createdAt: serverTimestamp(), updatedAt: serverTimestamp() });
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, path);
    }
  }

  for (const voucher of parsed.vouchers || []) {
    const fields = buildVoucherFields(userId, voucher);
    const id = fields.id as string;
    const ref = doc(db, 'users', userId, 'vouchers', id);
    const path = `users/${userId}/vouchers/${id}`;
    try {
      const snap = await getDoc(ref);
      if (snap.exists()) {
        if (snap.data()?.status !== 'pagado' && snap.data()?.status !== 'anulado') {
          const { id: _id, ownerId: _o, ...u } = fields;
          await updateDoc(ref, { ...u, updatedAt: serverTimestamp() });
        }
      } else {
        await setDoc(ref, { ...fields, createdAt: serverTimestamp(), updatedAt: serverTimestamp() });
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, path);
    }
  }

  await Promise.all((parsed.documents || []).map((d) => saveDocumentToFirestore(userId, d)));
}
