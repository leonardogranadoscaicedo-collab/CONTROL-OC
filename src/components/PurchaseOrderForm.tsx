import React, { useState } from 'react';
import { Area, CompanyProfile, LineItem, PurchaseOrder, Supplier } from '../types';
import { formatCurrency } from '../data/initialData';
import { Plus, Trash2, ArrowLeft, Save, Send, Building2, User, Calendar, FileText, CheckCircle2, AlertTriangle, Camera, Sparkles, Image as ImageIcon, Eye, X } from 'lucide-react';

interface PurchaseOrderFormProps {
  areas: Area[];
  suppliers: Supplier[];
  companyProfile: CompanyProfile;
  initialOrder?: PurchaseOrder | null;
  selectedAreaId?: string;
  initialInvoicePhotoUrl?: string;
  initialInvoiceNumber?: string;
  onSave: (order: PurchaseOrder, emitImmediately: boolean) => void;
  onCancel: () => void;
  onOpenScanner?: () => void;
  onQuickAddSupplier?: (supplier: Supplier) => void;
}

export const PurchaseOrderForm: React.FC<PurchaseOrderFormProps> = ({
  areas,
  suppliers,
  companyProfile,
  initialOrder,
  selectedAreaId,
  initialInvoicePhotoUrl,
  initialInvoiceNumber,
  onSave,
  onCancel,
  onOpenScanner,
}) => {
  // Generate a consecutive folio if new, following MDJ format (ej. 284-MDJ-2026)
  const isMDJ = companyProfile.name.toLowerCase().includes('julio') || companyProfile.name.toLowerCase().includes('molino');
  const defaultFolio = initialOrder?.folio || (isMDJ ? `${Math.floor(284 + Math.random() * 50)}-MDJ-2026` : `OC-2026-${String(Math.floor(100 + Math.random() * 900))}`);

  const today = new Date().toISOString().split('T')[0];
  const nextWeek = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];

  const [folio, setFolio] = useState(defaultFolio);
  const [issueDate, setIssueDate] = useState(initialOrder?.issueDate || today);
  const [deliveryDate, setDeliveryDate] = useState(initialOrder?.deliveryDate || nextWeek);
  const [areaId, setAreaId] = useState(initialOrder?.areaId || selectedAreaId || (areas[0]?.id || ''));
  const [requester, setRequester] = useState(initialOrder?.requester || (areas[0]?.manager || 'Área de Mantenimiento'));
  const [approver, setApprover] = useState(initialOrder?.approver || companyProfile.legalRepresentative || 'Evelyn Yuliana Rubio Mejía');
  const [supplierId, setSupplierId] = useState(initialOrder?.supplierId || (suppliers[0]?.id || ''));
  const [paymentCondition, setPaymentCondition] = useState(initialOrder?.paymentCondition || companyProfile.defaultPaymentTerms || 'Contado');
  const [deliveryAddress, setDeliveryAddress] = useState(initialOrder?.deliveryAddress || companyProfile.defaultDeliveryAddress);
  const [currency, setCurrency] = useState(initialOrder?.currency || companyProfile.defaultCurrency || 'PEN');
  const [notes, setNotes] = useState(initialOrder?.notes || '');
  const [invoicePhotoUrl, setInvoicePhotoUrl] = useState<string | null>(
    initialOrder?.invoicePhotoUrl || initialInvoicePhotoUrl || null
  );
  const [invoiceNumber, setInvoiceNumber] = useState<string>(
    initialOrder?.invoiceNumber || initialInvoiceNumber || ''
  );
  const [isPreviewingPhoto, setIsPreviewingPhoto] = useState(false);
  const [termsAndConditions, setTermsAndConditions] = useState(
    initialOrder?.termsAndConditions ||
      'Por medio de la presente es grato dirigirnos a usted a fin de expresarle nuestro cordial saludo y a la vez hacerle llegar nuestra orden de compra.'
  );

  // Line items state
  const [items, setItems] = useState<LineItem[]>(
    initialOrder?.items || [
      {
        id: 'item-' + Date.now(),
        code: 'ART-01',
        description: 'Suministro / Servicio especializado',
        quantity: 1,
        unit: 'UNID',
        unitPrice: 1500000,
        taxRate: companyProfile.defaultTaxRate,
        discountPercent: 0,
        subtotal: 1500000,
        taxAmount: 285000,
        total: 1785000
      }
    ]
  );

  const selectedArea = areas.find((a) => a.id === areaId);
  const selectedSupplier = suppliers.find((s) => s.id === supplierId);

  // Calculations
  const calculateItemTotals = (
    quantity: number,
    unitPrice: number,
    discountPercent: number,
    taxRate: number
  ) => {
    const rawSubtotal = (quantity || 0) * (unitPrice || 0);
    const discountAmount = rawSubtotal * ((discountPercent || 0) / 100);
    const subtotal = rawSubtotal - discountAmount;
    const taxAmount = subtotal * ((taxRate || 0) / 100);
    const total = subtotal + taxAmount;
    return { subtotal, taxAmount, total };
  };

  const handleItemChange = (id: string, field: keyof LineItem, value: any) => {
    setItems((prev) =>
      prev.map((item) => {
        if (item.id !== id) return item;
        const updated = { ...item, [field]: value };
        const { subtotal, taxAmount, total } = calculateItemTotals(
          field === 'quantity' ? Number(value) : item.quantity,
          field === 'unitPrice' ? Number(value) : item.unitPrice,
          field === 'discountPercent' ? Number(value) : item.discountPercent,
          field === 'taxRate' ? Number(value) : item.taxRate
        );
        return {
          ...updated,
          subtotal,
          taxAmount,
          total
        };
      })
    );
  };

  const handleAddItem = () => {
    const newItem: LineItem = {
      id: 'item-' + Date.now(),
      code: `ART-0${items.length + 1}`,
      description: '',
      quantity: 1,
      unit: 'UNID',
      unitPrice: 0,
      taxRate: companyProfile.defaultTaxRate,
      discountPercent: 0,
      subtotal: 0,
      taxAmount: 0,
      total: 0
    };
    setItems([...items, newItem]);
  };

  const handleRemoveItem = (id: string) => {
    if (items.length <= 1) return;
    setItems(items.filter((item) => item.id !== id));
  };

  // Grand totals
  const subtotalSum = items.reduce((acc, it) => acc + (it.subtotal || 0), 0);
  const taxSum = items.reduce((acc, it) => acc + (it.taxAmount || 0), 0);
  const discountSum = items.reduce(
    (acc, it) => acc + ((it.quantity * it.unitPrice * (it.discountPercent || 0)) / 100),
    0
  );
  const grandTotal = items.reduce((acc, it) => acc + (it.total || 0), 0);

  const handleSubmit = (emitImmediately: boolean) => {
    if (!selectedArea) return;
    if (!selectedSupplier) return;
    if (items.some((i) => !i.description.trim())) {
      alert('Por favor ingrese la descripción de todos los ítems.');
      return;
    }

    const order: PurchaseOrder = {
      id: initialOrder?.id || `oc-${Date.now()}`,
      folio,
      issueDate,
      deliveryDate,
      areaId,
      areaName: selectedArea.name,
      requester,
      approver,
      supplierId,
      supplierName: selectedSupplier.name,
      supplierTaxId: selectedSupplier.taxId,
      supplierContact: selectedSupplier.contactPerson,
      supplierPhone: selectedSupplier.phone,
      supplierEmail: selectedSupplier.email,
      supplierAddress: `${selectedSupplier.address}, ${selectedSupplier.city}`,
      paymentCondition,
      deliveryAddress,
      currency,
      items,
      subtotal: subtotalSum,
      totalTax: taxSum,
      totalDiscount: discountSum,
      totalAmount: grandTotal,
      status: emitImmediately ? 'aprobado' : initialOrder?.status || 'borrador',
      notes,
      termsAndConditions,
      invoicePhotoUrl: invoicePhotoUrl || undefined,
      invoiceNumber: invoiceNumber || undefined,
      signatures: {
        requesterSigned: true,
        requesterName: requester,
        approverSigned: emitImmediately,
        approverName: approver,
        dateSigned: emitImmediately ? today : undefined
      },
      createdAt: initialOrder?.createdAt || new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    onSave(order, emitImmediately);
  };

  return (
    <div className="space-y-6 max-w-5xl mx-auto pb-16">
      {/* Top action header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-4">
        <div className="flex items-center gap-3">
          <button
            onClick={onCancel}
            className="p-2 text-slate-500 hover:text-slate-800 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
            title="Volver"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h1 className="text-xl font-bold text-slate-900 tracking-tight">
              {initialOrder ? 'Editar Orden de Compra' : 'Generar Nueva Orden de Compra (OC)'}
            </h1>
            <p className="text-xs text-slate-500">
              Complete los datos del proveedor, área solicitante y detalle de ítems para emitir el documento oficial.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {onOpenScanner && (
            <button
              type="button"
              onClick={onOpenScanner}
              className="flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-bold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 transition-all cursor-pointer shadow-xs"
              title="Tomar foto a la factura para extraer datos automáticamente"
            >
              <Camera className="w-4 h-4 text-indigo-600" />
              <span>Tomar Foto / Escanear Factura</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => handleSubmit(false)}
            className="flex items-center gap-2 px-4 py-2 border border-slate-300 rounded-lg text-xs font-semibold text-slate-700 bg-white hover:bg-slate-50 transition-colors cursor-pointer shadow-xs"
          >
            <Save className="w-4 h-4 text-slate-500" />
            Guardar Borrador
          </button>
          <button
            type="button"
            onClick={() => handleSubmit(true)}
            className="flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-500 transition-colors cursor-pointer shadow-xs"
          >
            <Send className="w-4 h-4" />
            Emitir y Aprobar Orden
          </button>
        </div>
      </div>

      {/* Attached Invoice Photo Card (if photo exists) */}
      {invoicePhotoUrl && (
        <div className="p-4 bg-indigo-50/60 border border-indigo-200 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div
              onClick={() => setIsPreviewingPhoto(true)}
              className="relative w-16 h-16 rounded-lg overflow-hidden border border-indigo-300 bg-slate-900 shrink-0 cursor-pointer group"
            >
              <img
                src={invoicePhotoUrl}
                alt="Factura original"
                className="w-full h-full object-cover group-hover:opacity-80 transition-opacity"
              />
              <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 bg-black/40 text-white transition-opacity">
                <Eye className="w-4 h-4" />
              </div>
            </div>
            <div className="space-y-0.5">
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-indigo-950 uppercase tracking-wide">
                  Factura de Proveedor Digitalizada y Almacenada
                </span>
                <span className="text-[10px] font-semibold text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded">
                  Vinculada
                </span>
              </div>
              <p className="text-xs text-indigo-700">
                {invoiceNumber ? `Folio Factura: ${invoiceNumber} · ` : ''}
                Esta imagen se conserva como soporte digital del expediente y se adjunta a la orden.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setIsPreviewingPhoto(true)}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-white border border-indigo-200 hover:bg-indigo-50 text-indigo-700 text-xs font-semibold rounded-lg transition-colors cursor-pointer"
            >
              <Eye className="w-3.5 h-3.5" />
              Ver Foto Completa
            </button>
            {onOpenScanner && (
              <button
                type="button"
                onClick={onOpenScanner}
                className="px-3 py-1.5 text-xs text-indigo-600 hover:text-indigo-800 font-semibold cursor-pointer"
              >
                Reemplazar Foto
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                if (confirm('¿Quitar la foto de factura adjunta?')) {
                  setInvoicePhotoUrl(null);
                }
              }}
              className="p-1.5 text-slate-400 hover:text-rose-600 rounded transition-colors"
              title="Quitar foto"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Image Preview Modal */}
      {isPreviewingPhoto && invoicePhotoUrl && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-3xl w-full max-h-[90vh] overflow-hidden flex flex-col">
            <div className="flex items-center justify-between px-6 py-3.5 bg-slate-900 text-white">
              <span className="font-bold text-sm">
                Fotografía de la Factura Original {invoiceNumber ? `(${invoiceNumber})` : ''}
              </span>
              <button
                onClick={() => setIsPreviewingPhoto(false)}
                className="p-1 text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-4 bg-slate-950 flex items-center justify-center overflow-auto max-h-[75vh]">
              <img
                src={invoicePhotoUrl}
                alt="Factura completa"
                className="max-h-[70vh] object-contain rounded"
              />
            </div>
            <div className="px-6 py-3 bg-slate-50 border-t border-slate-200 flex justify-end">
              <button
                onClick={() => setIsPreviewingPhoto(false)}
                className="px-4 py-1.5 bg-indigo-600 text-white rounded-lg text-xs font-semibold cursor-pointer"
              >
                Cerrar Visor
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main Grid: Order Folio, Dates, Area & Supplier */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Folio & Basic details */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4 shadow-xs">
          <div className="flex items-center gap-2 text-xs font-bold text-indigo-950 uppercase tracking-wider pb-2 border-b border-slate-100">
            <FileText className="w-4 h-4 text-indigo-600" />
            Identificación de la Orden
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Número de Folio / Consecutivo OC
            </label>
            <input
              type="text"
              value={folio}
              onChange={(e) => setFolio(e.target.value)}
              className="w-full text-xs font-mono font-semibold px-3 py-2 border border-slate-300 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-indigo-500 bg-slate-50 text-slate-900"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              N° Factura del Proveedor (Referencia)
            </label>
            <input
              type="text"
              value={invoiceNumber}
              onChange={(e) => setInvoiceNumber(e.target.value)}
              placeholder="Ej: FE-90218 o FAC-44102"
              className="w-full text-xs font-mono px-3 py-2 border border-slate-300 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-indigo-500 text-slate-800"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Fecha Emisión
              </label>
              <input
                type="date"
                value={issueDate}
                onChange={(e) => setIssueDate(e.target.value)}
                className="w-full text-xs px-2.5 py-2 border border-slate-300 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-indigo-500 text-slate-800"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Fecha Entrega Est.
              </label>
              <input
                type="date"
                value={deliveryDate}
                onChange={(e) => setDeliveryDate(e.target.value)}
                className="w-full text-xs px-2.5 py-2 border border-slate-300 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-indigo-500 text-slate-800"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Moneda de Facturación
            </label>
            <select
              value={currency}
              onChange={(e) => setCurrency(e.target.value)}
              className="w-full text-xs px-3 py-2 border border-slate-300 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-indigo-500 text-slate-800 bg-white"
            >
              <option value="PEN">PEN (S/. Soles Peruanos)</option>
              <option value="USD">USD ($ Dólares Americanos)</option>
              <option value="COP">COP ($ Pesos Colombianos)</option>
              <option value="EUR">EUR (€ Euros)</option>
              <option value="MXN">MXN ($ Pesos Mexicanos)</option>
            </select>
          </div>
        </div>

        {/* Area / Department Information */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4 shadow-xs">
          <div className="flex items-center gap-2 text-xs font-bold text-indigo-950 uppercase tracking-wider pb-2 border-b border-slate-100">
            <Building2 className="w-4 h-4 text-emerald-600" />
            Control por Área Solicitante
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Área o Departamento Imputado
            </label>
            <select
              value={areaId}
              onChange={(e) => {
                setAreaId(e.target.value);
                const found = areas.find((a) => a.id === e.target.value);
                if (found && found.manager) {
                  setRequester(found.manager);
                }
              }}
              className="w-full text-xs px-3 py-2 border border-slate-300 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-indigo-500 text-slate-800 bg-white font-medium"
            >
              {areas.map((area) => (
                <option key={area.id} value={area.id}>
                  {area.name} ({area.code})
                </option>
              ))}
            </select>
          </div>

          {selectedArea && (
            <div className="p-2.5 rounded-lg bg-emerald-50/60 border border-emerald-200 text-xs text-emerald-950 space-y-1">
              <div className="flex justify-between items-center">
                <span className="text-[11px] font-semibold text-emerald-800">Presupuesto del Área:</span>
                <span className="font-mono font-bold text-emerald-900">
                  {formatCurrency(selectedArea.budgetTotal, currency)}
                </span>
              </div>
              <p className="text-[10px] text-emerald-700">
                Periodo: {selectedArea.budgetPeriod} · Responsable: {selectedArea.manager}
              </p>
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Persona Solicitante
            </label>
            <input
              type="text"
              value={requester}
              onChange={(e) => setRequester(e.target.value)}
              className="w-full text-xs px-3 py-2 border border-slate-300 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-indigo-500 text-slate-800"
              placeholder="Nombre del solicitante"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Aprobador Autorizado
            </label>
            <input
              type="text"
              value={approver}
              onChange={(e) => setApprover(e.target.value)}
              className="w-full text-xs px-3 py-2 border border-slate-300 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-indigo-500 text-slate-800"
              placeholder="Gerente o director que autoriza"
            />
          </div>
        </div>

        {/* Supplier / Vendor Information */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4 shadow-xs">
          <div className="flex items-center justify-between pb-2 border-b border-slate-100">
            <span className="flex items-center gap-2 text-xs font-bold text-indigo-950 uppercase tracking-wider">
              <User className="w-4 h-4 text-indigo-600" />
              Proveedor Asignado
            </span>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Seleccionar Proveedor
            </label>
            <select
              value={supplierId}
              onChange={(e) => setSupplierId(e.target.value)}
              className="w-full text-xs px-3 py-2 border border-slate-300 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-indigo-500 text-slate-800 bg-white font-medium"
            >
              {suppliers.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} ({s.taxId})
                </option>
              ))}
            </select>
          </div>

          {selectedSupplier && (
            <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-700 space-y-1">
              <div className="font-semibold text-slate-900">{selectedSupplier.name}</div>
              <div className="text-[11px] text-slate-500 font-mono">{selectedSupplier.taxId}</div>
              <div className="text-[11px] text-slate-500">
                Contacto: {selectedSupplier.contactPerson} · Tel: {selectedSupplier.phone}
              </div>
              <div className="text-[11px] text-slate-500 truncate">
                Dirección: {selectedSupplier.address}, {selectedSupplier.city}
              </div>
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Condición de Pago
            </label>
            <input
              type="text"
              value={paymentCondition}
              onChange={(e) => setPaymentCondition(e.target.value)}
              className="w-full text-xs px-3 py-2 border border-slate-300 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-indigo-500 text-slate-800"
              placeholder="Ej: Contado, Crédito 30 días, 50% anticipo"
            />
          </div>
        </div>
      </div>

      {/* Dynamic Line Items Section */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs">
        <div className="flex items-center justify-between mb-4 pb-3 border-b border-slate-100">
          <div>
            <h2 className="text-sm font-bold text-slate-900">
              Detalle de Bienes y Servicios a Contratar
            </h2>
            <p className="text-xs text-slate-500">
              Agregue cada producto o servicio con sus cantidades, precios unitarios e impuestos.
            </p>
          </div>
          <button
            type="button"
            onClick={handleAddItem}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-indigo-600 bg-indigo-50 hover:bg-indigo-100 rounded-lg transition-colors cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            Añadir Ítem
          </button>
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="bg-slate-50 text-slate-600 border-y border-slate-200 font-semibold">
                <th className="py-2.5 px-2 w-12 text-center">#</th>
                <th className="py-2.5 px-2 w-28">Código</th>
                <th className="py-2.5 px-2">Descripción del Producto / Servicio</th>
                <th className="py-2.5 px-2 w-20 text-center">Cant.</th>
                <th className="py-2.5 px-2 w-20 text-center">Unidad</th>
                <th className="py-2.5 px-2 w-32 text-right">Precio Unit.</th>
                <th className="py-2.5 px-2 w-20 text-center">Desc. %</th>
                <th className="py-2.5 px-2 w-20 text-center">IVA %</th>
                <th className="py-2.5 px-2 w-32 text-right">Total</th>
                <th className="py-2.5 px-2 w-10 text-center"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {items.map((item, idx) => (
                <tr key={item.id} className="hover:bg-slate-50/60">
                  <td className="py-2 px-2 text-center font-mono text-slate-400">{idx + 1}</td>
                  <td className="py-2 px-2">
                    <input
                      type="text"
                      value={item.code}
                      onChange={(e) => handleItemChange(item.id, 'code', e.target.value)}
                      placeholder="Cód."
                      className="w-full px-2 py-1.5 text-xs font-mono border border-slate-200 rounded focus:ring-1 focus:ring-indigo-500 focus:outline-hidden"
                    />
                  </td>
                  <td className="py-2 px-2">
                    <input
                      type="text"
                      value={item.description}
                      onChange={(e) => handleItemChange(item.id, 'description', e.target.value)}
                      placeholder="Descripción detallada del bien o servicio..."
                      className="w-full px-2.5 py-1.5 text-xs border border-slate-200 rounded focus:ring-1 focus:ring-indigo-500 focus:outline-hidden"
                      required
                    />
                  </td>
                  <td className="py-2 px-2">
                    <input
                      type="number"
                      min="1"
                      step="any"
                      value={item.quantity}
                      onChange={(e) => handleItemChange(item.id, 'quantity', e.target.value)}
                      className="w-full px-1.5 py-1.5 text-xs font-mono text-center border border-slate-200 rounded focus:ring-1 focus:ring-indigo-500 focus:outline-hidden"
                    />
                  </td>
                  <td className="py-2 px-2">
                    <select
                      value={item.unit}
                      onChange={(e) => handleItemChange(item.id, 'unit', e.target.value)}
                      className="w-full px-1 py-1.5 text-xs border border-slate-200 rounded focus:ring-1 focus:ring-indigo-500 focus:outline-hidden bg-white"
                    >
                      <option value="UNID">UNID</option>
                      <option value="CAJA">CAJA</option>
                      <option value="KIT">KIT</option>
                      <option value="CAN">CAN</option>
                      <option value="SERV">SERV</option>
                      <option value="HORA">HORA</option>
                      <option value="MES">MES</option>
                      <option value="KG">KG</option>
                    </select>
                  </td>
                  <td className="py-2 px-2">
                    <input
                      type="number"
                      min="0"
                      step="any"
                      value={item.unitPrice}
                      onChange={(e) => handleItemChange(item.id, 'unitPrice', e.target.value)}
                      className="w-full px-2 py-1.5 text-xs font-mono text-right border border-slate-200 rounded focus:ring-1 focus:ring-indigo-500 focus:outline-hidden"
                    />
                  </td>
                  <td className="py-2 px-2">
                    <input
                      type="number"
                      min="0"
                      max="100"
                      value={item.discountPercent}
                      onChange={(e) => handleItemChange(item.id, 'discountPercent', e.target.value)}
                      className="w-full px-1 py-1.5 text-xs font-mono text-center border border-slate-200 rounded focus:ring-1 focus:ring-indigo-500 focus:outline-hidden"
                    />
                  </td>
                  <td className="py-2 px-2">
                    <select
                      value={item.taxRate}
                      onChange={(e) => handleItemChange(item.id, 'taxRate', Number(e.target.value))}
                      className="w-full px-1 py-1.5 text-xs font-mono text-center border border-slate-200 rounded focus:ring-1 focus:ring-indigo-500 focus:outline-hidden bg-white"
                    >
                      <option value={19}>19%</option>
                      <option value={16}>16%</option>
                      <option value={5}>5%</option>
                      <option value={0}>0%</option>
                    </select>
                  </td>
                  <td className="py-2 px-2 text-right font-mono font-semibold text-slate-800 tabular-nums">
                    {formatCurrency(item.total, currency)}
                  </td>
                  <td className="py-2 px-2 text-center">
                    <button
                      type="button"
                      onClick={() => handleRemoveItem(item.id)}
                      disabled={items.length <= 1}
                      className={`p-1 rounded text-slate-400 hover:text-rose-600 transition-colors ${
                        items.length <= 1 ? 'opacity-30 cursor-not-allowed' : 'cursor-pointer hover:bg-rose-50'
                      }`}
                      title="Eliminar fila"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Totals Summary Card */}
        <div className="flex flex-col sm:flex-row justify-between items-start gap-4 mt-6 pt-4 border-t border-slate-100">
          <div className="space-y-3 w-full sm:max-w-md text-xs">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Lugar de Entrega
              </label>
              <input
                type="text"
                value={deliveryAddress}
                onChange={(e) => setDeliveryAddress(e.target.value)}
                className="w-full text-xs px-3 py-1.5 border border-slate-300 rounded-lg focus:outline-hidden focus:ring-1 focus:ring-indigo-500"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Observaciones o Justificación del Gasto
              </label>
              <textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                rows={2}
                placeholder="Especifique el motivo de la compra, proyecto asociado o requerimiento especial..."
                className="w-full text-xs px-3 py-1.5 border border-slate-300 rounded-lg focus:outline-hidden focus:ring-1 focus:ring-indigo-500"
              />
            </div>
          </div>

          {/* Numerical Totals */}
          <div className="w-full sm:w-80 border border-slate-200 rounded-xl p-4 bg-slate-50/70 space-y-2 text-xs">
            <div className="flex justify-between text-slate-600">
              <span>Subtotal Bruto:</span>
              <span className="font-mono tabular-nums">{formatCurrency(subtotalSum + discountSum, currency)}</span>
            </div>
            {discountSum > 0 && (
              <div className="flex justify-between text-emerald-700">
                <span>Descuento Comercial:</span>
                <span className="font-mono tabular-nums">-{formatCurrency(discountSum, currency)}</span>
              </div>
            )}
            <div className="flex justify-between text-slate-600">
              <span>Subtotal Base:</span>
              <span className="font-mono tabular-nums">{formatCurrency(subtotalSum, currency)}</span>
            </div>
            <div className="flex justify-between text-slate-600">
              <span>IVA / Impuestos:</span>
              <span className="font-mono tabular-nums">{formatCurrency(taxSum, currency)}</span>
            </div>
            <div className="border-t border-slate-200 pt-2 flex justify-between items-baseline font-bold text-slate-900 text-sm">
              <span className="text-indigo-950">TOTAL ORDEN:</span>
              <span className="font-mono tabular-nums text-indigo-900 text-base">
                {formatCurrency(grandTotal, currency)}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Terms & Conditions Box */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs">
        <label className="block text-xs font-bold text-slate-800 uppercase tracking-wider mb-2">
          Términos Comerciales y Cláusulas de Compra
        </label>
        <textarea
          value={termsAndConditions}
          onChange={(e) => setTermsAndConditions(e.target.value)}
          rows={2}
          className="w-full text-xs px-3 py-2 border border-slate-300 rounded-lg focus:outline-hidden focus:ring-1 focus:ring-indigo-500 text-slate-700"
        />
      </div>

      {/* Bottom Sticky Action Bar */}
      <div className="flex items-center justify-end gap-3 pt-2">
        <button
          type="button"
          onClick={onCancel}
          className="px-4 py-2 border border-slate-300 rounded-lg text-xs font-semibold text-slate-700 bg-white hover:bg-slate-50 transition-colors cursor-pointer"
        >
          Cancelar
        </button>
        <button
          type="button"
          onClick={() => handleSubmit(false)}
          className="flex items-center gap-2 px-4 py-2 border border-slate-300 rounded-lg text-xs font-semibold text-slate-700 bg-white hover:bg-slate-50 transition-colors cursor-pointer"
        >
          <Save className="w-4 h-4 text-slate-500" />
          Guardar como Borrador
        </button>
        <button
          type="button"
          onClick={() => handleSubmit(true)}
          className="flex items-center gap-2 px-5 py-2 rounded-lg text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-500 transition-colors cursor-pointer shadow-sm"
        >
          <Send className="w-4 h-4" />
          Emitir y Autorizar OC
        </button>
      </div>
    </div>
  );
};
