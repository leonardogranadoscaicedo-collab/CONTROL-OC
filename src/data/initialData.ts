import { Area, CompanyProfile, GeneralDocument, PurchaseOrder, Supplier, Voucher } from '../types';

export const INITIAL_COMPANY_PROFILE: CompanyProfile = {
  name: 'Molino Don Julio S.A.C.',
  taxId: 'RUC: 20480185995',
  legalRepresentative: 'Evelyn Yuliana Rubio Mejía',
  address: 'Car. Panamericana Norte Km. 783 – Mocce',
  city: 'Lambayeque, Perú',
  phone: '950948473',
  email: 'mdjlogistica@gmail.com',
  website: 'www.molinodonjulio.pe',
  defaultCurrency: 'PEN',
  defaultTaxRate: 18,
  defaultPaymentTerms: 'Contado',
  defaultDeliveryAddress: 'Car. Panamericana Norte Km. 783 – Mocce – Lambayeque'
};

export const INITIAL_AREAS: Area[] = [
  {
    id: 'area-mantenimiento',
    name: 'Mantenimiento e Infraestructura',
    code: 'MNT-01',
    description: 'Materiales de construcción, ferretería, repuestos mecánicos y obras civiles de planta',
    manager: 'Ing. Evelyn Yuliana Rubio Mejía',
    budgetTotal: 35000,
    budgetPeriod: '2026 - Trimestre 1',
    color: '#0284c7'
  },
  {
    id: 'area-planta',
    name: 'Planta de Molinería y Producción',
    code: 'PLT-02',
    description: 'Molienda de arroz, silos, envasado, bandas transportadoras y maquinaria pesada',
    manager: 'Ing. Carlos Távara Benites',
    budgetTotal: 75000,
    budgetPeriod: '2026 - Trimestre 1',
    color: '#059669'
  },
  {
    id: 'area-logistica',
    name: 'Logística y Almacén de Granos',
    code: 'LOG-03',
    description: 'Sacos de polipropileno, transporte de carga, montacargas y almacenamiento',
    manager: 'Área de Logística MDJ',
    budgetTotal: 50000,
    budgetPeriod: '2026 - Trimestre 1',
    color: '#6366f1'
  },
  {
    id: 'area-admin',
    name: 'Administración y Finanzas',
    code: 'ADM-04',
    description: 'Papelería, suministros contables, servicios generales y tesorería',
    manager: 'Lic. Fernando Requejo',
    budgetTotal: 25000,
    budgetPeriod: '2026 - Trimestre 1',
    color: '#d97706'
  }
];

export const INITIAL_SUPPLIERS: Supplier[] = [
  {
    id: 'sup-gonzales',
    name: 'DELGADO MONTENEGRO MARIA MARINA',
    taxId: 'RUC: 10165450740',
    contactPerson: 'Negocios "Gonzales"',
    phone: '953937315 / 978909835',
    email: 'contacto@negociosgonzales.pe',
    address: 'CARR.PAN. NORTE KM 779 MZA L LOTE 15 – PJ MOCCE ANTIGUO',
    city: 'Lambayeque',
    bankName: 'BCP Banco de Crédito',
    bankAccountType: 'Cuenta de Ahorros',
    bankAccountNumber: '305-20382834-0-08'
  },
  {
    id: 'sup-ferreteria-norte',
    name: 'CORPORACION FERRETERA DEL NORTE S.A.C.',
    taxId: 'RUC: 20601892811',
    contactPerson: 'Jaime Farro',
    phone: '979112445',
    email: 'ventas@ferreterianorte.com.pe',
    address: 'Av. Augusto B. Leguía 1420',
    city: 'Chiclayo',
    bankName: 'BBVA Perú',
    bankAccountType: 'Cuenta Corriente',
    bankAccountNumber: '0011-0281-9921829101'
  },
  {
    id: 'sup-sacos-peru',
    name: 'ENVASES Y SACOS INDUSTRIALES DEL PERU S.A.',
    taxId: 'RUC: 20491029381',
    contactPerson: 'Patricia Saldaña',
    phone: '974881920',
    email: 'pedidos@sacosindustriales.pe',
    address: 'Parque Industrial Mz. C Lote 4',
    city: 'Chiclayo',
    bankName: 'Interbank',
    bankAccountType: 'Cuenta Corriente',
    bankAccountNumber: '108-3001928491'
  }
];

export const INITIAL_PURCHASE_ORDERS: PurchaseOrder[] = [
  {
    id: 'oc-283-mdj-2026',
    folio: '283-MDJ-2026',
    issueDate: '2026-10-23',
    deliveryDate: '2026-10-23',
    areaId: 'area-mantenimiento',
    areaName: 'Mantenimiento e Infraestructura',
    requester: 'Área de Mantenimiento / Obras Civiles',
    approver: 'Evelyn Yuliana Rubio Mejía',
    supplierId: 'sup-gonzales',
    supplierName: 'DELGADO MONTENEGRO MARIA MARINA',
    supplierTaxId: 'RUC: 10165450740',
    supplierContact: 'Negocios "Gonzales" - Venta de maderas y ferretería',
    supplierPhone: '953937315',
    supplierEmail: '-',
    supplierAddress: 'CARR.PAN. NORTE KM 779 MZA L LOTE 15 – PJ MOCCE ANTIGUO – LAMBAYEQUE',
    paymentCondition: 'Contado',
    deliveryAddress: 'Car. Panamericana Norte Km. 783 – Mocce – Lambayeque',
    currency: 'PEN',
    invoiceNumber: 'F050-0009622',
    invoicePhotoUrl: '/public/assets/aistudio/FACT_F050-9622_328d070a.pdf',
    items: [
      {
        id: 'item-cemento-1',
        code: 'CEM-PAC-MS',
        description: 'CEMENTO PACASMAYO ANTISALITE MS',
        quantity: 4,
        unit: 'BOL',
        unitPrice: 30.0847, // 120.34 / 4
        taxRate: 18,
        discountPercent: 0,
        subtotal: 120.34,
        taxAmount: 21.66,
        total: 142.00
      }
    ],
    subtotal: 120.34,
    totalTax: 21.66,
    totalDiscount: 0,
    totalAmount: 142.00,
    status: 'pagado',
    notes: 'Compra de 4 bolsas de cemento para reparación de losa en muelle de recepción de arroz.',
    termsAndConditions: 'Por medio de la presente es grato dirigirnos a usted a fin de expresarle nuestro cordial saludo y a la vez hacerle llegar nuestra orden de compra.',
    signatures: {
      requesterSigned: true,
      requesterName: 'Área de Mantenimiento',
      approverSigned: true,
      approverName: 'Evelyn Yuliana Rubio Mejía',
      dateSigned: '2026-10-23'
    },
    relatedVoucherId: 'cp-283-mdj',
    relatedVoucherFolio: 'CP-283-2026',
    createdAt: '2026-10-23T09:48:00Z',
    updatedAt: '2026-10-23T10:15:00Z'
  }
];

export const INITIAL_VOUCHERS: Voucher[] = [
  {
    id: 'cp-283-mdj',
    folio: 'CP-283-2026',
    voucherType: 'pago_orden',
    issueDate: '2026-10-23',
    paymentDate: '2026-10-23',
    areaId: 'area-mantenimiento',
    areaName: 'Mantenimiento e Infraestructura',
    supplierId: 'sup-gonzales',
    supplierName: 'DELGADO MONTENEGRO MARIA MARINA',
    supplierTaxId: 'RUC: 10165450740',
    relatedPurchaseOrderId: 'oc-283-mdj-2026',
    relatedPurchaseOrderFolio: '283-MDJ-2026',
    paymentMethod: 'transferencia',
    bankOrigin: 'BCP Cta Ahorros #305-20382834-0-08',
    transactionReference: 'OP-49102839-BCP',
    concept: 'Cancelación de Factura Electrónica F050-0009622 correspondiente a la Orden de Compra 283-MDJ-2026 por 4 bolsas de Cemento Pacasmayo Antisalite MS.',
    grossAmount: 142.00,
    retentions: [],
    retentionsTotal: 0,
    netPaidAmount: 142.00,
    currency: 'PEN',
    beneficiaryName: 'DELGADO MONTENEGRO MARIA MARINA',
    beneficiaryTaxId: 'RUC: 10165450740',
    preparedBy: 'Lic. Fernando Requejo (Tesorería)',
    approvedBy: 'Evelyn Yuliana Rubio Mejía (Gerente General)',
    receivedBy: 'Negocios Gonzales (Confirmado)',
    status: 'pagado',
    notes: 'Pago cancelado de contado según condición de venta de la factura.',
    itemsSummary: [
      { description: '4 Bolsas Cemento Pacasmayo Antisalite MS', amount: 142.00 }
    ],
    createdAt: '2026-10-23T10:00:00Z',
    updatedAt: '2026-10-23T10:15:00Z'
  }
];

export const INITIAL_DOCUMENTS: GeneralDocument[] = [
  {
    id: 'doc-283',
    folio: '283-MDJ-2026',
    title: 'Orden de Compra: 4 Bolsas Cemento Pacasmayo Antisalite MS',
    docType: 'orden_compra',
    areaId: 'area-mantenimiento',
    areaName: 'Mantenimiento e Infraestructura',
    supplierName: 'DELGADO MONTENEGRO MARIA MARINA',
    issueDate: '2026-10-23',
    amount: 142.00,
    currency: 'PEN',
    status: 'pagado',
    tags: ['Ferretería', 'Cemento', 'Obras Civiles', 'Factura F050-0009622'],
    notes: 'Soporte con Factura Electrónica F050-0009622 adjunta.',
    referenceId: 'oc-283-mdj-2026',
    referenceType: 'purchase_order',
    invoicePhotoUrl: '/public/assets/aistudio/FACT_F050-9622_328d070a.pdf',
    fileAttachmentName: 'FACT_F050-9622.pdf',
    createdAt: '2026-10-23T09:48:00Z'
  },
  {
    id: 'doc-cp-283',
    folio: 'CP-283-2026',
    title: 'Comprobante de Pago: Factura F050-0009622 (Negocios Gonzales)',
    docType: 'comprobante_pago',
    areaId: 'area-mantenimiento',
    areaName: 'Mantenimiento e Infraestructura',
    supplierName: 'DELGADO MONTENEGRO MARIA MARINA',
    issueDate: '2026-10-23',
    amount: 142.00,
    currency: 'PEN',
    status: 'pagado',
    tags: ['Pago BCP', 'Contado', 'Cancelado'],
    notes: 'Abono en Cta Ahorros BCP 30520382834008.',
    referenceId: 'cp-283-mdj',
    referenceType: 'voucher',
    createdAt: '2026-10-23T10:00:00Z'
  }
];

// LocalStorage Keys
const STORAGE_KEYS = {
  AREAS: 'docucompras_mdj_areas_v2',
  SUPPLIERS: 'docucompras_mdj_suppliers_v2',
  PURCHASE_ORDERS: 'docucompras_mdj_orders_v2',
  VOUCHERS: 'docucompras_mdj_vouchers_v2',
  DOCUMENTS: 'docucompras_mdj_documents_v2',
  COMPANY_PROFILE: 'docucompras_mdj_company_v2'
};

export function loadStoredData<T>(key: string, defaultData: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return defaultData;
    return JSON.parse(raw);
  } catch (e) {
    console.error(`Error loading stored data for ${key}:`, e);
    return defaultData;
  }
}

export function saveStoredData<T>(key: string, data: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(data));
  } catch (e) {
    console.error(`Error saving data for ${key}:`, e);
  }
}

export { STORAGE_KEYS };

// Format Currency supporting Peruvian Soles S/.
export function formatCurrency(amount: number, currency = 'PEN'): string {
  if (isNaN(amount)) return 'S/ 0.00';

  if (currency === 'PEN' || currency === 'SOLES' || currency === 'SOL') {
    return `S/ ${amount.toLocaleString('es-PE', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    })}`;
  }

  if (currency === 'USD') {
    return `$ ${amount.toLocaleString('en-US', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    })}`;
  }

  if (currency === 'COP') {
    return `$ ${Math.round(amount).toLocaleString('es-CO')}`;
  }

  return `${currency} ${amount.toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  })}`;
}
