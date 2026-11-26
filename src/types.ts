export type DocumentType = 
  | 'orden_compra' 
  | 'comprobante_pago' 
  | 'factura_proveedor' 
  | 'solicitud_compra' 
  | 'contrato' 
  | 'otro';

export type DocumentStatus = 
  | 'borrador' 
  | 'pendiente' 
  | 'aprobado' 
  | 'pagado' 
  | 'anulado';

export type PaymentMethod = 
  | 'transferencia' 
  | 'cheque' 
  | 'tarjeta_corporativa' 
  | 'efectivo';

export interface Area {
  id: string;
  name: string;
  code: string;
  description: string;
  manager: string;
  budgetTotal: number;
  budgetPeriod: string;
  color: string;
}

export interface Supplier {
  id: string;
  name: string;
  taxId: string; // RUT, NIT, RFC, etc.
  contactPerson: string;
  phone: string;
  email: string;
  address: string;
  city: string;
  bankName: string;
  bankAccountType: string;
  bankAccountNumber: string;
}

export interface LineItem {
  id: string;
  code: string;
  description: string;
  quantity: number;
  unit: string;
  unitPrice: number;
  taxRate: number; // e.g. 19%, 16%, 0%
  discountPercent: number;
  subtotal: number;
  taxAmount: number;
  total: number;
}

export interface PurchaseOrder {
  id: string;
  folio: string; // e.g. OC-2026-001
  issueDate: string;
  deliveryDate: string;
  areaId: string;
  areaName: string;
  requester: string;
  approver: string;
  supplierId: string;
  supplierName: string;
  supplierTaxId: string;
  supplierContact: string;
  supplierPhone: string;
  supplierEmail: string;
  supplierAddress: string;
  paymentCondition: string; // "Contado", "Crédito 30 días", etc.
  deliveryAddress: string;
  currency: string; // COP, USD, MXN, EUR
  items: LineItem[];
  subtotal: number;
  totalTax: number;
  totalDiscount: number;
  totalAmount: number;
  status: DocumentStatus;
  notes: string;
  termsAndConditions: string;
  invoicePhotoUrl?: string; // Captured / uploaded photo of the invoice
  invoiceNumber?: string;   // Reference to the original supplier invoice
  signatures: {
    requesterSigned: boolean;
    requesterName: string;
    approverSigned: boolean;
    approverName: string;
    dateSigned?: string;
  };
  relatedVoucherId?: string;
  relatedVoucherFolio?: string;
  createdAt: string;
  updatedAt: string;
}

export interface RetentionDetail {
  id: string;
  name: string; // e.g. Retefuente, ReteICA, Retención IVA
  rate: number; // percentage
  amount: number;
}

export interface Voucher {
  id: string;
  folio: string; // e.g. CP-2026-001
  voucherType: 'pago_orden' | 'gasto_directo' | 'recepcion_bienes';
  issueDate: string;
  paymentDate: string;
  areaId: string;
  areaName: string;
  supplierId: string;
  supplierName: string;
  supplierTaxId: string;
  relatedPurchaseOrderId?: string;
  relatedPurchaseOrderFolio?: string;
  paymentMethod: PaymentMethod;
  bankOrigin: string;
  transactionReference: string;
  concept: string;
  grossAmount: number;
  retentions: RetentionDetail[];
  retentionsTotal: number;
  netPaidAmount: number;
  currency: string;
  beneficiaryName: string;
  beneficiaryTaxId: string;
  preparedBy: string;
  approvedBy: string;
  receivedBy: string;
  status: DocumentStatus;
  notes: string;
  itemsSummary: { description: string; amount: number }[];
  createdAt: string;
  updatedAt: string;
}

export interface GeneralDocument {
  id: string;
  folio: string;
  title: string;
  docType: DocumentType;
  areaId: string;
  areaName: string;
  supplierName: string;
  issueDate: string;
  amount: number;
  currency: string;
  status: DocumentStatus;
  tags: string[];
  notes: string;
  referenceId?: string;
  referenceType?: 'purchase_order' | 'voucher';
  invoicePhotoUrl?: string;
  fileAttachmentName?: string;
  fileAttachmentSize?: string;
  createdAt: string;
}

export interface CompanyProfile {
  name: string;
  taxId: string; // NIT / RUT / RFC
  legalRepresentative: string;
  address: string;
  city: string;
  phone: string;
  email: string;
  website: string;
  defaultCurrency: string;
  defaultTaxRate: number;
  defaultPaymentTerms: string;
  defaultDeliveryAddress: string;
}
