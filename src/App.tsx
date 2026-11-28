import React, { useState, useEffect } from 'react';
import { Area, CompanyProfile, GeneralDocument, PurchaseOrder, Supplier, Voucher } from './types';
import {
  INITIAL_AREAS,
  INITIAL_COMPANY_PROFILE,
  INITIAL_DOCUMENTS,
  INITIAL_PURCHASE_ORDERS,
  INITIAL_SUPPLIERS,
  INITIAL_VOUCHERS,
  STORAGE_KEYS,
  loadStoredData,
  saveStoredData,
  formatCurrency,
} from './data/initialData';
import { Sidebar, NavigationTab } from './components/Sidebar';
import { Header } from './components/Header';
import { DashboardView } from './components/DashboardView';
import { AreasControlView } from './components/AreasControlView';
import { PurchaseOrderForm } from './components/PurchaseOrderForm';
import { VoucherForm } from './components/VoucherForm';
import { DocumentOrganizerView } from './components/DocumentOrganizerView';
import { DocumentPrintModal } from './components/DocumentPrintModal';
import { SuppliersView } from './components/SuppliersView';
import { SettingsModal } from './components/SettingsModal';
import { InvoiceScannerModal } from './components/InvoiceScannerModal';
import { useFirebase } from './context/FirebaseContext';
import { FIREBASE_AUTH_SETTINGS_URL } from './firebase';
import {
  deleteDocumentFromFirestore,
  deletePurchaseOrderFromFirestore,
  deleteSupplierFromFirestore,
  deleteVoucherFromFirestore,
  ensureUserWorkspaceAndSeed,
  importBackupToFirestore,
  resetWorkspaceToDemoFirestore,
  saveAreaToFirestore,
  saveCompanyProfileToFirestore,
  saveDocumentToFirestore,
  savePurchaseOrderToFirestore,
  saveSupplierToFirestore,
  saveVoucherToFirestore,
  subscribeWorkspaceData,
} from './services/firestoreService';
import {
  Receipt,
  Plus,
  Eye,
  Edit,
  Trash2,
  Camera,
  Loader2,
  ShieldCheck,
  FileText,
  Building2,
  CheckCircle2,
  AlertCircle,
  ExternalLink,
  HardDrive,
} from 'lucide-react';

export default function App() {
  const {
    user,
    authReady,
    isSigningIn,
    authError,
    authErrorCode,
    signInWithGoogle,
    logout,
    clearAuthError,
  } = useFirebase();
  const [isLocalMode, setIsLocalMode] = useState(false);

  // Synchronized Firestore or Local state
  const [areas, setAreas] = useState<Area[]>(() =>
    loadStoredData(STORAGE_KEYS.AREAS, INITIAL_AREAS)
  );
  const [suppliers, setSuppliers] = useState<Supplier[]>(() =>
    loadStoredData(STORAGE_KEYS.SUPPLIERS, INITIAL_SUPPLIERS)
  );
  const [purchaseOrders, setPurchaseOrders] = useState<PurchaseOrder[]>(() =>
    loadStoredData(STORAGE_KEYS.PURCHASE_ORDERS, INITIAL_PURCHASE_ORDERS)
  );
  const [vouchers, setVouchers] = useState<Voucher[]>(() =>
    loadStoredData(STORAGE_KEYS.VOUCHERS, INITIAL_VOUCHERS)
  );
  const [documents, setDocuments] = useState<GeneralDocument[]>(() =>
    loadStoredData(STORAGE_KEYS.DOCUMENTS, INITIAL_DOCUMENTS)
  );
  const [companyProfile, setCompanyProfile] = useState<CompanyProfile>(() =>
    loadStoredData(STORAGE_KEYS.COMPANY_PROFILE, INITIAL_COMPANY_PROFILE)
  );

  // Sync & Error state
  const [isWorkspaceLoading, setIsWorkspaceLoading] = useState(false);
  const [fatalError, setFatalError] = useState<Error | null>(null);
  const [toast, setToast] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Global settings
  const [currency, setCurrency] = useState<string>(INITIAL_COMPANY_PROFILE.defaultCurrency || 'PEN');

  // Navigation and active views
  const [currentTab, setCurrentTab] = useState<NavigationTab>('dashboard');

  // Form states
  const [isCreatingOrder, setIsCreatingOrder] = useState(false);
  const [editingOrder, setEditingOrder] = useState<PurchaseOrder | null>(null);
  const [orderAreaPreset, setOrderAreaPreset] = useState<string | undefined>(undefined);

  const [isCreatingVoucher, setIsCreatingVoucher] = useState(false);
  const [editingVoucher, setEditingVoucher] = useState<Voucher | null>(null);
  const [voucherOrderPreset, setVoucherOrderPreset] = useState<string | undefined>(undefined);

  // Print/view document modal
  const [printDocument, setPrintDocument] = useState<{
    doc: PurchaseOrder | Voucher;
    type: 'order' | 'voucher';
  } | null>(null);

  // Settings modal
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);

  // Scanner modal
  const [isScannerOpen, setIsScannerOpen] = useState(false);

  if (fatalError) {
    throw fatalError;
  }

  const showToast = (type: 'success' | 'error', text: string) => {
    setToast({ type, text });
    setTimeout(() => {
      setToast((prev) => (prev?.text === text ? null : prev));
    }, 4500);
  };

  // Keep localStorage synced when working in Local Mode
  useEffect(() => {
    if (!user && isLocalMode) {
      saveStoredData(STORAGE_KEYS.AREAS, areas);
      saveStoredData(STORAGE_KEYS.SUPPLIERS, suppliers);
      saveStoredData(STORAGE_KEYS.PURCHASE_ORDERS, purchaseOrders);
      saveStoredData(STORAGE_KEYS.VOUCHERS, vouchers);
      saveStoredData(STORAGE_KEYS.DOCUMENTS, documents);
      saveStoredData(STORAGE_KEYS.COMPANY_PROFILE, companyProfile);
    }
  }, [user, isLocalMode, areas, suppliers, purchaseOrders, vouchers, documents, companyProfile]);

  // Initialize workspace & attach Firestore listeners once authenticated
  useEffect(() => {
    if (!authReady || !user) {
      setIsWorkspaceLoading(false);
      return;
    }

    setIsLocalMode(false);
    let cancelled = false;
    let unsubscribe: (() => void) | undefined;

    const init = async () => {
      setIsWorkspaceLoading(true);
      try {
        await ensureUserWorkspaceAndSeed(user);
        if (cancelled) return;

        unsubscribe = subscribeWorkspaceData(user.uid, {
          onCompanyProfile: (profile) => {
            setCompanyProfile(profile);
            if (profile.defaultCurrency) {
              setCurrency(profile.defaultCurrency);
            }
          },
          onAreas: (list) => setAreas(list),
          onSuppliers: (list) => setSuppliers(list),
          onPurchaseOrders: (list) => setPurchaseOrders(list),
          onVouchers: (list) => setVouchers(list),
          onDocuments: (list) => setDocuments(list),
          onError: (err) => setFatalError(err),
        });
      } catch (err) {
        if (!cancelled) {
          setFatalError(err instanceof Error ? err : new Error(String(err)));
        }
      } finally {
        if (!cancelled) {
          setIsWorkspaceLoading(false);
        }
      }
    };

    void init();

    return () => {
      cancelled = true;
      if (unsubscribe) {
        unsubscribe();
      }
    };
  }, [authReady, user]);

  // Handler: When an invoice is scanned/photographed
  const handleInvoiceExtracted = async (data: any, photoUrl: string) => {
    if (!user && !isLocalMode) return;

    try {
      let supplier = suppliers.find(
        (s) =>
          s.taxId.toLowerCase().trim() === data.supplierTaxId?.toLowerCase().trim() ||
          s.name.toLowerCase().trim() === data.supplierName?.toLowerCase().trim()
      );

      if (!supplier) {
        supplier = {
          id: `sup-${Date.now()}`,
          name: data.supplierName || 'Proveedor Nuevo',
          taxId: data.supplierTaxId || 'RUC Pendiente',
          contactPerson: data.supplierContact || 'Atención comercial',
          phone: data.supplierPhone || '',
          email: data.supplierEmail || '',
          address: data.supplierAddress || '',
          city: 'Lambayeque',
          bankName: 'BCP Banco de Crédito',
          bankAccountType: 'Cuenta de Ahorros',
          bankAccountNumber: '',
        };
        if (user) {
          await saveSupplierToFirestore(user.uid, supplier);
        } else {
          setSuppliers((prev) => [supplier!, ...prev]);
        }
      }

      const matchedArea =
        areas.find(
          (a) =>
            data.suggestedArea &&
            (a.name.toLowerCase().includes(data.suggestedArea.toLowerCase()) ||
              data.suggestedArea.toLowerCase().includes(a.name.toLowerCase()))
        ) || areas[0];

      const today = new Date().toISOString().split('T')[0];
      const nextWeek = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];

      const lineItems = (data.items || []).map((it: any, idx: number) => {
        const q = Number(it.quantity) || 1;
        const up = Number(it.unitPrice) || 0;
        const disc = Number(it.discountPercent) || 0;
        const taxR = it.taxRate !== undefined ? Number(it.taxRate) : companyProfile.defaultTaxRate;
        const sub = q * up * (1 - disc / 100);
        const taxAmt = sub * (taxR / 100);
        const tot = it.total ? Number(it.total) : sub + taxAmt;

        return {
          id: `item-${Date.now()}-${idx}`,
          code: it.code || `FAC-0${idx + 1}`,
          description: it.description || 'Ítem facturado',
          quantity: q,
          unit: it.unit || 'UNID',
          unitPrice: up,
          taxRate: taxR,
          discountPercent: disc,
          subtotal: sub,
          taxAmount: taxAmt,
          total: tot,
        };
      });

      const subSum = lineItems.reduce((acc: number, item: any) => acc + item.subtotal, 0);
      const taxSum = lineItems.reduce((acc: number, item: any) => acc + item.taxAmount, 0);
      const discSum = lineItems.reduce(
        (acc: number, item: any) => acc + (item.quantity * item.unitPrice * item.discountPercent) / 100,
        0
      );
      const totSum = lineItems.reduce((acc: number, item: any) => acc + item.total, 0);

      const generatedOrder: PurchaseOrder = {
        id: `oc-${Date.now()}`,
        folio: `${284 + purchaseOrders.length}-MDJ-2026`,
        issueDate: data.issueDate || today,
        deliveryDate: nextWeek,
        areaId: matchedArea.id,
        areaName: matchedArea.name,
        requester: matchedArea.manager || 'Responsable de Compras',
        approver: companyProfile.legalRepresentative,
        supplierId: supplier.id,
        supplierName: supplier.name,
        supplierTaxId: supplier.taxId,
        supplierContact: supplier.contactPerson,
        supplierPhone: supplier.phone,
        supplierEmail: supplier.email,
        supplierAddress: supplier.address,
        paymentCondition: data.paymentCondition || companyProfile.defaultPaymentTerms,
        deliveryAddress: companyProfile.defaultDeliveryAddress,
        currency: data.currency || currency,
        items:
          lineItems.length > 0
            ? lineItems
            : [
                {
                  id: `item-${Date.now()}`,
                  code: 'FAC-01',
                  description: 'Suministros según factura comercial',
                  quantity: 1,
                  unit: 'UNID',
                  unitPrice: data.subtotal || data.totalAmount || 0,
                  taxRate: companyProfile.defaultTaxRate,
                  discountPercent: 0,
                  subtotal: data.subtotal || data.totalAmount || 0,
                  taxAmount: data.totalTax || 0,
                  total: data.totalAmount || 0,
                },
              ],
        subtotal: subSum || data.subtotal || data.totalAmount || 0,
        totalTax: taxSum || data.totalTax || 0,
        totalDiscount: discSum,
        totalAmount: totSum || data.totalAmount || 0,
        status: 'borrador',
        notes: data.notes || `Generado a partir de la factura original ${data.invoiceNumber || ''}.`,
        termsAndConditions:
          'Por medio de la presente es grato dirigirnos a usted a fin de expresarle nuestro cordial saludo y a la vez hacerle llegar nuestra orden de compra.',
        invoicePhotoUrl: photoUrl,
        invoiceNumber: data.invoiceNumber || '',
        signatures: {
          requesterSigned: true,
          requesterName: matchedArea.manager || 'Responsable de Compras',
          approverSigned: false,
          approverName: companyProfile.legalRepresentative,
        },
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      setEditingOrder(generatedOrder);
      setIsCreatingOrder(true);
      setIsCreatingVoucher(false);
    } catch (err) {
      setFatalError(err instanceof Error ? err : new Error(String(err)));
    }
  };

  // Handler: Save Purchase Order
  const handleSavePurchaseOrder = async (order: PurchaseOrder, emitImmediately: boolean) => {
    if (!user && !isLocalMode) return;
    try {
      const docItem: GeneralDocument = {
        id: `doc-${order.id}`,
        folio: order.folio,
        title: `Orden de Compra: ${order.items[0]?.description || 'Suministro'} (${order.items.length} ítems)`,
        docType: 'orden_compra',
        areaId: order.areaId,
        areaName: order.areaName,
        supplierName: order.supplierName,
        issueDate: order.issueDate,
        amount: order.totalAmount,
        currency: order.currency,
        status: order.status,
        tags: ['Orden de Compra', order.areaName.split(' ')[0] || 'Compras', order.status],
        notes: order.notes,
        referenceId: order.id,
        referenceType: 'purchase_order',
        invoicePhotoUrl: order.invoicePhotoUrl,
        fileAttachmentName: order.invoicePhotoUrl ? 'foto_factura_soporte.jpg' : undefined,
        createdAt: order.createdAt,
      };

      if (user) {
        await savePurchaseOrderToFirestore(user.uid, order, docItem);
        showToast('success', `Orden de Compra ${order.folio} guardada en Firebase.`);
      } else {
        setPurchaseOrders((prev) =>
          prev.some((o) => o.id === order.id)
            ? prev.map((o) => (o.id === order.id ? order : o))
            : [order, ...prev]
        );
        setDocuments((prev) => [
          docItem,
          ...prev.filter((d) => d.referenceId !== order.id && d.folio !== order.folio),
        ]);
        showToast('success', `Orden de Compra ${order.folio} guardada localmente.`);
      }

      setIsCreatingOrder(false);
      setEditingOrder(null);
      setOrderAreaPreset(undefined);

      if (emitImmediately) {
        setPrintDocument({ doc: order, type: 'order' });
      }
    } catch (err) {
      setFatalError(err instanceof Error ? err : new Error(String(err)));
    }
  };

  // Handler: Save Voucher
  const handleSaveVoucher = async (voucher: Voucher, linkedOrderId?: string) => {
    if (!user && !isLocalMode) return;
    try {
      const docItem: GeneralDocument = {
        id: `doc-${voucher.id}`,
        folio: voucher.folio,
        title: `Comprobante de Egreso / Pago: ${voucher.supplierName}`,
        docType: 'comprobante_pago',
        areaId: voucher.areaId,
        areaName: voucher.areaName,
        supplierName: voucher.supplierName,
        issueDate: voucher.issueDate,
        amount: voucher.netPaidAmount,
        currency: voucher.currency,
        status: voucher.status,
        tags: ['Comprobante de Pago', voucher.paymentMethod, voucher.status],
        notes: voucher.concept,
        referenceId: voucher.id,
        referenceType: 'voucher',
        createdAt: voucher.createdAt,
      };

      if (user) {
        await saveVoucherToFirestore(user.uid, voucher, docItem, linkedOrderId);
        showToast('success', `Comprobante ${voucher.folio} registrado en Firebase.`);
      } else {
        setVouchers((prev) =>
          prev.some((v) => v.id === voucher.id)
            ? prev.map((v) => (v.id === voucher.id ? voucher : v))
            : [voucher, ...prev]
        );
        if (linkedOrderId) {
          setPurchaseOrders((prev) =>
            prev.map((o) =>
              o.id === linkedOrderId
                ? {
                    ...o,
                    status: 'pagado',
                    relatedVoucherId: voucher.id,
                    relatedVoucherFolio: voucher.folio,
                  }
                : o
            )
          );
        }
        setDocuments((prev) => [
          docItem,
          ...prev.filter((d) => d.referenceId !== voucher.id && d.folio !== voucher.folio),
        ]);
        showToast('success', `Comprobante ${voucher.folio} guardado localmente.`);
      }

      setIsCreatingVoucher(false);
      setEditingVoucher(null);
      setVoucherOrderPreset(undefined);

      setPrintDocument({ doc: voucher, type: 'voucher' });
    } catch (err) {
      setFatalError(err instanceof Error ? err : new Error(String(err)));
    }
  };

  // Handler: Save Area
  const handleSaveArea = async (area: Area) => {
    if (!user && !isLocalMode) return;
    try {
      if (user) {
        await saveAreaToFirestore(user.uid, area);
      } else {
        setAreas((prev) =>
          prev.some((a) => a.id === area.id)
            ? prev.map((a) => (a.id === area.id ? area : a))
            : [...prev, area]
        );
      }
      showToast('success', `Área "${area.name}" guardada.`);
    } catch (err) {
      setFatalError(err instanceof Error ? err : new Error(String(err)));
    }
  };

  // Handler: Save Supplier
  const handleSaveSupplier = async (supplier: Supplier) => {
    if (!user && !isLocalMode) return;
    try {
      if (user) {
        await saveSupplierToFirestore(user.uid, supplier);
      } else {
        setSuppliers((prev) =>
          prev.some((s) => s.id === supplier.id)
            ? prev.map((s) => (s.id === supplier.id ? supplier : s))
            : [...prev, supplier]
        );
      }
      showToast('success', `Proveedor "${supplier.name}" guardado.`);
    } catch (err) {
      setFatalError(err instanceof Error ? err : new Error(String(err)));
    }
  };

  // Handler: Delete Supplier
  const handleDeleteSupplier = async (id: string) => {
    if (!user && !isLocalMode) return;
    try {
      if (user) {
        await deleteSupplierFromFirestore(user.uid, id);
      } else {
        setSuppliers((prev) => prev.filter((s) => s.id !== id));
      }
      showToast('success', 'Proveedor eliminado.');
    } catch (err) {
      setFatalError(err instanceof Error ? err : new Error(String(err)));
    }
  };

  // Handler: Register External Doc
  const handleRegisterExternalDoc = async (docItem: GeneralDocument) => {
    if (!user && !isLocalMode) return;
    try {
      if (user) {
        await saveDocumentToFirestore(user.uid, docItem);
        showToast('success', `Documento ${docItem.folio} archivado en Firebase.`);
      } else {
        setDocuments((prev) => [docItem, ...prev]);
        showToast('success', `Documento ${docItem.folio} guardado localmente.`);
      }
    } catch (err) {
      setFatalError(err instanceof Error ? err : new Error(String(err)));
    }
  };

  // Handler: Delete Document
  const handleDeleteDocument = async (docId: string) => {
    if (!user && !isLocalMode) return;
    try {
      if (user) {
        await deleteDocumentFromFirestore(user.uid, docId);
      } else {
        setDocuments((prev) => prev.filter((d) => d.id !== docId));
      }
      showToast('success', 'Documento eliminado.');
    } catch (err) {
      setFatalError(err instanceof Error ? err : new Error(String(err)));
    }
  };

  // Handler: Save Company Profile
  const handleSaveCompanyProfile = async (profile: CompanyProfile) => {
    if (!user && !isLocalMode) return;
    try {
      if (user) {
        await saveCompanyProfileToFirestore(user.uid, profile);
        showToast('success', 'Configuración de empresa guardada en Firebase.');
      } else {
        setCompanyProfile(profile);
        showToast('success', 'Configuración guardada localmente.');
      }
      setCurrency(profile.defaultCurrency);
    } catch (err) {
      setFatalError(err instanceof Error ? err : new Error(String(err)));
    }
  };

  // Backup: Export JSON
  const handleExportBackup = () => {
    const backupData = {
      areas,
      suppliers,
      purchaseOrders,
      vouchers,
      documents,
      companyProfile,
      exportedAt: new Date().toISOString(),
    };

    const blob = new Blob([JSON.stringify(backupData, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `DocuCompras_Respaldo_${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // Backup: Import JSON
  const handleImportBackup = (file: File) => {
    if (!user && !isLocalMode) return;
    const reader = new FileReader();
    reader.onload = async (e) => {
      try {
        const parsed = JSON.parse(e.target?.result as string);
        if (parsed.areas && parsed.purchaseOrders) {
          if (user) {
            await importBackupToFirestore(user.uid, parsed);
            showToast('success', 'Respaldo importado y sincronizado con Firebase.');
          } else {
            setAreas(parsed.areas);
            setSuppliers(parsed.suppliers || []);
            setPurchaseOrders(parsed.purchaseOrders || []);
            setVouchers(parsed.vouchers || []);
            setDocuments(parsed.documents || []);
            if (parsed.companyProfile) setCompanyProfile(parsed.companyProfile);
            showToast('success', 'Respaldo importado localmente.');
          }
        } else {
          showToast('error', 'El archivo no tiene el formato válido de respaldo de DocuCompras.');
        }
      } catch (err) {
        console.error(err);
        showToast('error', 'Error al leer o importar el archivo JSON.');
      }
    };
    reader.readAsText(file);
  };

  // Reset Demo Data
  const handleResetDemoData = async () => {
    if (!user && !isLocalMode) return;
    setIsWorkspaceLoading(true);
    try {
      if (user) {
        await resetWorkspaceToDemoFirestore(user.uid);
      } else {
        setAreas(INITIAL_AREAS);
        setSuppliers(INITIAL_SUPPLIERS);
        setPurchaseOrders(INITIAL_PURCHASE_ORDERS);
        setVouchers(INITIAL_VOUCHERS);
        setDocuments(INITIAL_DOCUMENTS);
        setCompanyProfile(INITIAL_COMPANY_PROFILE);
      }
      setCurrency(INITIAL_COMPANY_PROFILE.defaultCurrency);
      showToast('success', 'Datos iniciales de Molino Don Julio S.A.C. restaurados.');
    } catch (err) {
      setFatalError(err instanceof Error ? err : new Error(String(err)));
    } finally {
      setIsWorkspaceLoading(false);
    }
  };

  // Navigation triggers
  const handleOpenNewOrder = (areaId?: string) => {
    setEditingOrder(null);
    setOrderAreaPreset(areaId);
    setIsCreatingOrder(true);
    setIsCreatingVoucher(false);
  };

  const handleOpenNewVoucher = (orderId?: string) => {
    setEditingVoucher(null);
    setVoucherOrderPreset(orderId);
    setIsCreatingVoucher(true);
    setIsCreatingOrder(false);
  };

  const handleOpenEditOrder = (order: PurchaseOrder) => {
    setEditingOrder(order);
    setIsCreatingOrder(true);
    setIsCreatingVoucher(false);
  };

  const handleOpenEditVoucher = (voucher: Voucher) => {
    setEditingVoucher(voucher);
    setIsCreatingVoucher(true);
    setIsCreatingOrder(false);
  };

  // 1. Auth loading gate
  if (!authReady) {
    return (
      <div className="min-h-screen bg-slate-900 flex flex-col items-center justify-center text-white gap-3">
        <Loader2 className="w-8 h-8 animate-spin text-indigo-400" />
        <p className="text-xs font-medium text-slate-300">Conectando con Firebase...</p>
      </div>
    );
  }

  // 2. Google Sign-In Screen (unless in Local Mode)
  if (!user && !isLocalMode) {
    const isInIframe = typeof window !== 'undefined' && window.self !== window.top;
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-white rounded-2xl shadow-2xl overflow-hidden border border-slate-200">
          <div className="bg-slate-900 px-8 py-7 text-white space-y-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-indigo-600 flex items-center justify-center font-bold text-base shadow-md">
                DC
              </div>
              <div>
                <h1 className="text-lg font-bold tracking-tight">DocuCompras</h1>
                <p className="text-xs text-slate-400">Molino Don Julio S.A.C. · Gestión Documental</p>
              </div>
            </div>
            <p className="text-xs text-slate-300 leading-relaxed pt-1">
              Inicia sesión con tu cuenta de Google para sincronizar tus órdenes de compra, facturas digitalizadas, comprobantes de pago y presupuestos por área en la nube.
            </p>
          </div>

          <div className="p-8 space-y-4">
            <div className="grid grid-cols-3 gap-3 text-center">
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                <Camera className="w-4 h-4 text-indigo-600 mx-auto" />
                <span className="text-[11px] font-semibold text-slate-700 block">Facturas IA</span>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                <FileText className="w-4 h-4 text-emerald-600 mx-auto" />
                <span className="text-[11px] font-semibold text-slate-700 block">Órdenes PDF</span>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                <Building2 className="w-4 h-4 text-amber-600 mx-auto" />
                <span className="text-[11px] font-semibold text-slate-700 block">Control Áreas</span>
              </div>
            </div>

            {authError && (
              <div className="p-3 bg-rose-50 border border-rose-200 rounded-lg text-xs text-rose-800 space-y-2">
                <div className="flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />
                  <span>{authError}</span>
                </div>
                {authErrorCode === 'auth/unauthorized-domain' && typeof window !== 'undefined' && (
                  <div className="bg-white/80 border border-rose-200 rounded p-2 space-y-1.5 text-[11px]">
                    <div className="text-slate-700 font-semibold">
                      Dominio a autorizar en Firebase:
                    </div>
                    <div className="font-mono bg-slate-100 px-2 py-1 rounded text-slate-900 select-all break-all">
                      {window.location.hostname}
                    </div>
                    <a
                      href={FIREBASE_AUTH_SETTINGS_URL}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 font-semibold text-indigo-700 hover:text-indigo-600 underline"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      Ir a Firebase Authentication &rarr; Authorized domains
                    </a>
                  </div>
                )}
                {authErrorCode !== 'auth/unauthorized-domain' && typeof window !== 'undefined' && (
                  <a
                    href={window.location.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 font-semibold text-indigo-700 hover:text-indigo-600 underline"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    Abrir aplicación en una pestaña nueva
                  </a>
                )}
              </div>
            )}

            <button
              type="button"
              onClick={signInWithGoogle}
              disabled={isSigningIn}
              className="w-full flex items-center justify-center gap-3 py-3 px-4 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-60 text-white font-semibold text-sm rounded-xl transition-all shadow-md cursor-pointer"
            >
              {isSigningIn ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <ShieldCheck className="w-4 h-4" />
              )}
              <span>{isSigningIn ? 'Iniciando sesión...' : 'Iniciar sesión con Google'}</span>
            </button>

            {isInIframe && !authError && typeof window !== 'undefined' && (
              <a
                href={window.location.href}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full flex items-center justify-center gap-2 py-2 px-3 text-xs font-medium text-indigo-700 bg-indigo-50 hover:bg-indigo-100 rounded-lg transition-colors"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                ¿No abre la ventana de Google? Abrir en pestaña nueva
              </a>
            )}

            <div className="relative flex py-1 items-center">
              <div className="flex-grow border-t border-slate-200" />
              <span className="shrink mx-3 text-[11px] text-slate-400">o si prefieres</span>
              <div className="flex-grow border-t border-slate-200" />
            </div>

            <button
              type="button"
              onClick={() => {
                clearAuthError();
                setIsLocalMode(true);
              }}
              className="w-full flex items-center justify-center gap-2 py-2.5 px-4 border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 font-semibold text-xs rounded-xl transition-colors cursor-pointer"
            >
              <HardDrive className="w-4 h-4 text-slate-500" />
              <span>Ingresar en Modo Local (este navegador)</span>
            </button>

            <p className="text-[11px] text-center text-slate-400">
              Tus datos en la nube están protegidos y aislados por cuenta mediante reglas de seguridad de Firestore.
            </p>
          </div>
        </div>
      </div>
    );
  }

  // 3. Initial Workspace Sync Screen
  if (isWorkspaceLoading) {
    return (
      <div className="min-h-screen bg-slate-100 flex flex-col items-center justify-center text-slate-700 gap-3">
        <Loader2 className="w-8 h-8 animate-spin text-indigo-600" />
        <p className="text-sm font-semibold text-slate-800">
          Sincronizando datos con Firebase Firestore...
        </p>
        <p className="text-xs text-slate-500">Cargando órdenes de compra, áreas y comprobantes.</p>
      </div>
    );
  }

  return (
    <div className="flex h-screen bg-slate-100 overflow-hidden text-slate-900 font-sans antialiased">
      {/* Non-blocking Toast Banner */}
      {toast && (
        <div
          className={`fixed bottom-5 right-5 z-50 flex items-center gap-2 px-4 py-3 rounded-xl shadow-lg border text-xs font-semibold no-print ${
            toast.type === 'success'
              ? 'bg-emerald-900 text-white border-emerald-700'
              : 'bg-rose-900 text-white border-rose-700'
          }`}
        >
          {toast.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-300 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 text-rose-300 shrink-0" />
          )}
          <span>{toast.text}</span>
        </div>
      )}

      {/* Sidebar Navigation */}
      <Sidebar
        currentTab={currentTab}
        onNavigate={(tab) => {
          setIsCreatingOrder(false);
          setIsCreatingVoucher(false);
          setCurrentTab(tab);
        }}
        areas={areas}
        purchaseOrders={purchaseOrders}
        vouchers={vouchers}
        companyProfile={companyProfile}
        currency={currency}
        onOpenSettings={() => setIsSettingsOpen(true)}
        onNewOrder={() => handleOpenNewOrder()}
        onNewVoucher={() => handleOpenNewVoucher()}
        onOpenScanner={() => setIsScannerOpen(true)}
        userDisplayName={user?.displayName || undefined}
        userEmail={user?.email || undefined}
        userPhotoUrl={user?.photoURL || undefined}
        onLogout={user ? logout : undefined}
        isLocalMode={isLocalMode && !user}
        onConnectGoogle={() => setIsLocalMode(false)}
      />

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 h-screen overflow-hidden">
        {/* Top Header */}
        <Header
          currentTab={currentTab}
          onNavigate={(tab) => {
            setIsCreatingOrder(false);
            setIsCreatingVoucher(false);
            setCurrentTab(tab);
          }}
          companyProfile={companyProfile}
          currency={currency}
          onCurrencyChange={setCurrency}
          onNewOrder={() => handleOpenNewOrder()}
          onNewVoucher={() => handleOpenNewVoucher()}
          onOpenSettings={() => setIsSettingsOpen(true)}
          onOpenScanner={() => setIsScannerOpen(true)}
        />

        {/* Dynamic Viewport */}
        <main className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8">
          {/* Form: Purchase Order */}
          {isCreatingOrder ? (
            <PurchaseOrderForm
              areas={areas}
              suppliers={suppliers}
              companyProfile={companyProfile}
              initialOrder={editingOrder}
              selectedAreaId={orderAreaPreset}
              onSave={handleSavePurchaseOrder}
              onCancel={() => {
                setIsCreatingOrder(false);
                setEditingOrder(null);
              }}
              onOpenScanner={() => setIsScannerOpen(true)}
            />
          ) : isCreatingVoucher ? (
            /* Form: Payment Voucher */
            <VoucherForm
              areas={areas}
              suppliers={suppliers}
              purchaseOrders={purchaseOrders}
              companyProfile={companyProfile}
              initialVoucher={editingVoucher}
              preSelectedOrderId={voucherOrderPreset}
              onSave={handleSaveVoucher}
              onCancel={() => {
                setIsCreatingVoucher(false);
                setEditingVoucher(null);
              }}
            />
          ) : currentTab === 'dashboard' ? (
            <DashboardView
              areas={areas}
              purchaseOrders={purchaseOrders}
              vouchers={vouchers}
              documents={documents}
              suppliers={suppliers}
              companyProfile={companyProfile}
              currency={currency}
              onNavigate={setCurrentTab}
              onNewOrder={handleOpenNewOrder}
              onNewVoucher={handleOpenNewVoucher}
              onOpenScanner={() => setIsScannerOpen(true)}
              onViewOrder={(order) => setPrintDocument({ doc: order, type: 'order' })}
              onViewVoucher={(voucher) => setPrintDocument({ doc: voucher, type: 'voucher' })}
            />
          ) : currentTab === 'areas' ? (
            <AreasControlView
              areas={areas}
              purchaseOrders={purchaseOrders}
              vouchers={vouchers}
              documents={documents}
              currency={currency}
              onSelectAreaForPurchase={(areaId) => handleOpenNewOrder(areaId)}
              onSelectAreaForVoucher={() => handleOpenNewVoucher()}
              onViewOrder={(order) => setPrintDocument({ doc: order, type: 'order' })}
              onViewVoucher={(voucher) => setPrintDocument({ doc: voucher, type: 'voucher' })}
              onSaveArea={handleSaveArea}
            />
          ) : currentTab === 'orders' ? (
            /* Purchase Orders Dedicated View */
            <div className="space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-4">
                <div>
                  <h1 className="text-xl font-bold text-slate-900 tracking-tight">
                    Órdenes de Compra (OC)
                  </h1>
                  <p className="text-xs text-slate-500">
                    Control de pedidos formales a proveedores, ítems contratados y autorizaciones por área.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setIsScannerOpen(true)}
                    className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-indigo-700 bg-indigo-50 border border-indigo-200 rounded-lg hover:bg-indigo-100 transition-colors cursor-pointer shadow-xs"
                    title="Tomar foto a una factura física o digital para que la IA genere la Orden de Compra"
                  >
                    <Camera className="w-4 h-4 text-indigo-600" />
                    Tomar Foto a Factura
                  </button>
                  <button
                    onClick={() => handleOpenNewOrder()}
                    className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-indigo-600 rounded-lg hover:bg-indigo-500 transition-colors cursor-pointer shadow-xs"
                  >
                    <Plus className="w-4 h-4" />
                    Nueva Orden Manual
                  </button>
                </div>
              </div>

              {/* Table */}
              <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-xs">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="bg-slate-100 text-slate-600 font-semibold border-b border-slate-200">
                        <th className="py-3 px-4 w-32">Folio</th>
                        <th className="py-3 px-4">Área Solicitante</th>
                        <th className="py-3 px-4">Proveedor</th>
                        <th className="py-3 px-4 w-28">Fecha Emisión</th>
                        <th className="py-3 px-4 w-28">Entrega Est.</th>
                        <th className="py-3 px-4 text-center w-20">Ítems</th>
                        <th className="py-3 px-4 text-right w-36">Total</th>
                        <th className="py-3 px-4 text-center w-24">Estado</th>
                        <th className="py-3 px-4 text-center w-36">Acciones</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {purchaseOrders.map((order) => {
                        const isLocked = order.status === 'pagado' || order.status === 'anulado';
                        return (
                          <tr key={order.id} className="hover:bg-slate-50/60 transition-colors">
                            <td className="py-3 px-4 font-mono font-bold text-indigo-950">
                              {order.folio}
                            </td>
                            <td className="py-3 px-4 font-medium text-slate-800">
                              {order.areaName}
                            </td>
                            <td className="py-3 px-4 text-slate-700 font-medium">
                              {order.supplierName}
                            </td>
                            <td className="py-3 px-4 font-mono text-slate-500">
                              {order.issueDate}
                            </td>
                            <td className="py-3 px-4 font-mono text-slate-500">
                              {order.deliveryDate || 'N/A'}
                            </td>
                            <td className="py-3 px-4 text-center font-mono">
                              {order.items.length}
                            </td>
                            <td className="py-3 px-4 text-right font-mono font-bold text-slate-900 tabular-nums">
                              {formatCurrency(order.totalAmount, order.currency)}
                            </td>
                            <td className="py-3 px-4 text-center">
                              <span
                                className={`inline-block px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                                  order.status === 'pagado'
                                    ? 'bg-emerald-50 text-emerald-700'
                                    : order.status === 'aprobado'
                                    ? 'bg-blue-50 text-blue-700'
                                    : 'bg-amber-50 text-amber-700'
                                }`}
                              >
                                {order.status}
                              </span>
                            </td>
                            <td className="py-3 px-4 text-center">
                              <div className="flex items-center justify-center gap-1.5">
                                <button
                                  onClick={() => setPrintDocument({ doc: order, type: 'order' })}
                                  className="p-1 text-slate-400 hover:text-indigo-600 rounded hover:bg-indigo-50 cursor-pointer"
                                  title="Ver / Imprimir Orden Oficial"
                                >
                                  <Eye className="w-4 h-4" />
                                </button>
                                {!isLocked && (
                                  <button
                                    onClick={() => handleOpenNewVoucher(order.id)}
                                    className="px-2 py-0.5 text-[11px] font-semibold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 rounded cursor-pointer"
                                    title="Generar Comprobante de Pago para esta orden"
                                  >
                                    Pagar
                                  </button>
                                )}
                                {!isLocked && (
                                  <button
                                    onClick={() => handleOpenEditOrder(order)}
                                    className="p-1 text-slate-400 hover:text-slate-700 rounded hover:bg-slate-100 cursor-pointer"
                                    title="Editar"
                                  >
                                    <Edit className="w-3.5 h-3.5" />
                                  </button>
                                )}
                                <button
                                  onClick={() => {
                                    if (user) {
                                      const relatedDocIds = documents
                                        .filter((d) => d.referenceId === order.id)
                                        .map((d) => d.id);
                                      void deletePurchaseOrderFromFirestore(
                                        user.uid,
                                        order.id,
                                        relatedDocIds
                                      ).catch((err) =>
                                        setFatalError(
                                          err instanceof Error ? err : new Error(String(err))
                                        )
                                      );
                                    } else {
                                      setPurchaseOrders((prev) =>
                                        prev.filter((o) => o.id !== order.id)
                                      );
                                      setDocuments((prev) =>
                                        prev.filter((d) => d.referenceId !== order.id)
                                      );
                                    }
                                  }}
                                  className="p-1 text-slate-400 hover:text-rose-600 rounded hover:bg-rose-50 cursor-pointer"
                                  title="Eliminar"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          ) : currentTab === 'vouchers' ? (
            /* Vouchers Dedicated View */
            <div className="space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-4">
                <div>
                  <h1 className="text-xl font-bold text-slate-900 tracking-tight">
                    Comprobantes de Pago y Egreso (CP)
                  </h1>
                  <p className="text-xs text-slate-500">
                    Registro de desembolsos bancarios, vinculación con órdenes de compra y cálculo de retenciones tributarias.
                  </p>
                </div>
                <button
                  onClick={() => handleOpenNewVoucher()}
                  className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-emerald-600 rounded-lg hover:bg-emerald-500 transition-colors cursor-pointer shadow-xs"
                >
                  <Plus className="w-4 h-4" />
                  Nuevo Comprobante de Pago
                </button>
              </div>

              {/* Table */}
              <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-xs">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="bg-slate-100 text-slate-600 font-semibold border-b border-slate-200">
                        <th className="py-3 px-4 w-32">Folio</th>
                        <th className="py-3 px-4">Beneficiario / Proveedor</th>
                        <th className="py-3 px-4">Área Imputada</th>
                        <th className="py-3 px-4 w-32">OC Vinculada</th>
                        <th className="py-3 px-4 w-32">Método</th>
                        <th className="py-3 px-4 w-28">Fecha Pago</th>
                        <th className="py-3 px-4 text-right w-32">Bruto</th>
                        <th className="py-3 px-4 text-right w-32">Retenciones</th>
                        <th className="py-3 px-4 text-right w-36">Neto Pagado</th>
                        <th className="py-3 px-4 text-center w-28">Acciones</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {vouchers.map((v) => {
                        const isLocked = v.status === 'pagado' || v.status === 'anulado';
                        return (
                          <tr key={v.id} className="hover:bg-slate-50/60 transition-colors">
                            <td className="py-3 px-4 font-mono font-bold text-emerald-950">
                              {v.folio}
                            </td>
                            <td className="py-3 px-4 font-semibold text-slate-900">
                              {v.supplierName}
                            </td>
                            <td className="py-3 px-4 text-slate-700">{v.areaName}</td>
                            <td className="py-3 px-4 font-mono text-indigo-700 font-medium">
                              {v.relatedPurchaseOrderFolio || '-'}
                            </td>
                            <td className="py-3 px-4 text-slate-600 capitalize">
                              {v.paymentMethod}
                            </td>
                            <td className="py-3 px-4 font-mono text-slate-500">
                              {v.paymentDate}
                            </td>
                            <td className="py-3 px-4 text-right font-mono text-slate-600 tabular-nums">
                              {formatCurrency(v.grossAmount, v.currency)}
                            </td>
                            <td className="py-3 px-4 text-right font-mono text-rose-600 tabular-nums">
                              -{formatCurrency(v.retentionsTotal, v.currency)}
                            </td>
                            <td className="py-3 px-4 text-right font-mono font-bold text-emerald-800 tabular-nums">
                              {formatCurrency(v.netPaidAmount, v.currency)}
                            </td>
                            <td className="py-3 px-4 text-center">
                              <div className="flex items-center justify-center gap-1.5">
                                <button
                                  onClick={() => setPrintDocument({ doc: v, type: 'voucher' })}
                                  className="p-1 text-slate-400 hover:text-emerald-700 rounded hover:bg-emerald-50 cursor-pointer"
                                  title="Ver / Imprimir Comprobante Oficial"
                                >
                                  <Eye className="w-4 h-4" />
                                </button>
                                {!isLocked && (
                                  <button
                                    onClick={() => handleOpenEditVoucher(v)}
                                    className="p-1 text-slate-400 hover:text-slate-700 rounded hover:bg-slate-100 cursor-pointer"
                                    title="Editar"
                                  >
                                    <Edit className="w-3.5 h-3.5" />
                                  </button>
                                )}
                                <button
                                  onClick={() => {
                                    if (user) {
                                      const relatedDocIds = documents
                                        .filter((d) => d.referenceId === v.id)
                                        .map((d) => d.id);
                                      void deleteVoucherFromFirestore(
                                        user.uid,
                                        v.id,
                                        relatedDocIds
                                      ).catch((err) =>
                                        setFatalError(
                                          err instanceof Error ? err : new Error(String(err))
                                        )
                                      );
                                    } else {
                                      setVouchers((prev) => prev.filter((item) => item.id !== v.id));
                                      setDocuments((prev) =>
                                        prev.filter((d) => d.referenceId !== v.id)
                                      );
                                    }
                                  }}
                                  className="p-1 text-slate-400 hover:text-rose-600 rounded hover:bg-rose-50 cursor-pointer"
                                  title="Eliminar"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          ) : currentTab === 'organizer' ? (
            <DocumentOrganizerView
              documents={documents}
              purchaseOrders={purchaseOrders}
              vouchers={vouchers}
              areas={areas}
              currency={currency}
              onOpenOrder={(order) => setPrintDocument({ doc: order, type: 'order' })}
              onOpenVoucher={(voucher) => setPrintDocument({ doc: voucher, type: 'voucher' })}
              onNewOrder={() => handleOpenNewOrder()}
              onNewVoucher={() => handleOpenNewVoucher()}
              onRegisterExternalDoc={handleRegisterExternalDoc}
              onDeleteDoc={handleDeleteDocument}
              onExportBackup={handleExportBackup}
              onImportBackup={handleImportBackup}
            />
          ) : currentTab === 'suppliers' ? (
            <SuppliersView
              suppliers={suppliers}
              purchaseOrders={purchaseOrders}
              vouchers={vouchers}
              currency={currency}
              onSaveSupplier={handleSaveSupplier}
              onDeleteSupplier={handleDeleteSupplier}
              onNewOrderForSupplier={() => {
                setEditingOrder(null);
                setIsCreatingOrder(true);
              }}
            />
          ) : null}
        </main>
      </div>

      {/* Official Print/Preview Modal */}
      {printDocument && (
        <DocumentPrintModal
          document={printDocument.doc}
          type={printDocument.type}
          companyProfile={companyProfile}
          onClose={() => setPrintDocument(null)}
        />
      )}

      {/* Settings Modal */}
      <SettingsModal
        companyProfile={companyProfile}
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        onSave={handleSaveCompanyProfile}
        onResetDemoData={handleResetDemoData}
      />

      {/* Invoice Scanner & Camera Modal */}
      <InvoiceScannerModal
        isOpen={isScannerOpen}
        onClose={() => setIsScannerOpen(false)}
        onInvoiceExtracted={handleInvoiceExtracted}
      />
    </div>
  );
}
