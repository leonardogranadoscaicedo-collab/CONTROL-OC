import React, { useState, useEffect } from 'react';
import { Area, CompanyProfile, PaymentMethod, PurchaseOrder, RetentionDetail, Supplier, Voucher } from '../types';
import { formatCurrency } from '../data/initialData';
import { ArrowLeft, Save, Send, Receipt, FileText, Building2, User, CreditCard, Plus, Trash2, CheckCircle2 } from 'lucide-react';

interface VoucherFormProps {
  areas: Area[];
  suppliers: Supplier[];
  purchaseOrders: PurchaseOrder[];
  companyProfile: CompanyProfile;
  initialVoucher?: Voucher | null;
  preSelectedOrderId?: string;
  onSave: (voucher: Voucher, linkedOrderId?: string) => void;
  onCancel: () => void;
}

export const VoucherForm: React.FC<VoucherFormProps> = ({
  areas,
  suppliers,
  purchaseOrders,
  companyProfile,
  initialVoucher,
  preSelectedOrderId,
  onSave,
  onCancel,
}) => {
  const defaultFolio = initialVoucher?.folio || `CP-2026-${String(Math.floor(100 + Math.random() * 900))}`;
  const today = new Date().toISOString().split('T')[0];

  const [folio, setFolio] = useState(defaultFolio);
  const [voucherType, setVoucherType] = useState<'pago_orden' | 'gasto_directo' | 'recepcion_bienes'>(
    initialVoucher?.voucherType || (preSelectedOrderId ? 'pago_orden' : 'pago_orden')
  );
  const [issueDate, setIssueDate] = useState(initialVoucher?.issueDate || today);
  const [paymentDate, setPaymentDate] = useState(initialVoucher?.paymentDate || today);
  const [selectedOrderId, setSelectedOrderId] = useState<string>(
    initialVoucher?.relatedPurchaseOrderId || preSelectedOrderId || ''
  );

  const [areaId, setAreaId] = useState(initialVoucher?.areaId || (areas[0]?.id || ''));
  const [supplierId, setSupplierId] = useState(initialVoucher?.supplierId || (suppliers[0]?.id || ''));
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>(initialVoucher?.paymentMethod || 'transferencia');
  const [bankOrigin, setBankOrigin] = useState(initialVoucher?.bankOrigin || 'Bancolombia - Cta Corriente #031-992819-12');
  const [transactionReference, setTransactionReference] = useState(
    initialVoucher?.transactionReference || `TR-${Math.floor(1000000000 + Math.random() * 9000000000)}`
  );
  const [grossAmount, setGrossAmount] = useState<number>(initialVoucher?.grossAmount || 0);
  const [concept, setConcept] = useState(initialVoucher?.concept || '');
  const [currency, setCurrency] = useState(initialVoucher?.currency || companyProfile.defaultCurrency);
  const [preparedBy, setPreparedBy] = useState(initialVoucher?.preparedBy || 'Dra. Marcela Restrepo (Tesorería)');
  const [approvedBy, setApprovedBy] = useState(initialVoucher?.approvedBy || companyProfile.legalRepresentative);
  const [receivedBy, setReceivedBy] = useState(initialVoucher?.receivedBy || '');
  const [notes, setNotes] = useState(initialVoucher?.notes || '');

  // Retentions list
  const [retentions, setRetentions] = useState<RetentionDetail[]>(
    initialVoucher?.retentions || [
      {
        id: 'ret-1',
        name: 'Retención en la Fuente (Compras 2.5%)',
        rate: 2.5,
        amount: 0
      }
    ]
  );

  // When an order is selected, populate defaults
  useEffect(() => {
    if (selectedOrderId) {
      const order = purchaseOrders.find((o) => o.id === selectedOrderId);
      if (order) {
        setAreaId(order.areaId);
        setSupplierId(order.supplierId);
        setGrossAmount(order.totalAmount);
        setCurrency(order.currency);
        setConcept(
          `Pago de suministros/servicios correspondientes a la Orden de Compra ${order.folio} emitida para el área de ${order.areaName}.`
        );
        // Recalculate retentions on gross amount
        setRetentions((prev) =>
          prev.map((r) => ({
            ...r,
            amount: Math.round((order.subtotal || order.totalAmount) * (r.rate / 100))
          }))
        );
      }
    }
  }, [selectedOrderId, purchaseOrders]);

  // Recalculate retention amount when rate or gross amount changes
  const handleRetentionRateChange = (id: string, rate: number) => {
    setRetentions((prev) =>
      prev.map((r) => {
        if (r.id !== id) return r;
        const amount = Math.round(grossAmount * (rate / 100));
        return { ...r, rate, amount };
      })
    );
  };

  const handleAddRetention = () => {
    const newRet: RetentionDetail = {
      id: 'ret-' + Date.now(),
      name: 'ReteICA (Tarifa 11.04 x mil)',
      rate: 1.104,
      amount: Math.round(grossAmount * (1.104 / 100))
    };
    setRetentions([...retentions, newRet]);
  };

  const handleRemoveRetention = (id: string) => {
    setRetentions(retentions.filter((r) => r.id !== id));
  };

  const retentionsTotal = retentions.reduce((sum, r) => sum + (r.amount || 0), 0);
  const netPaidAmount = Math.max(0, grossAmount - retentionsTotal);

  const selectedArea = areas.find((a) => a.id === areaId);
  const selectedSupplier = suppliers.find((s) => s.id === supplierId);
  const selectedOrder = purchaseOrders.find((o) => o.id === selectedOrderId);

  const handleSubmit = (status: 'borrador' | 'pagado') => {
    if (!selectedArea) return;
    if (!selectedSupplier) return;
    if (grossAmount <= 0) {
      alert('Por favor ingrese un monto bruto mayor a 0');
      return;
    }
    if (!concept.trim()) {
      alert('Por favor detalle el concepto del comprobante');
      return;
    }

    const voucher: Voucher = {
      id: initialVoucher?.id || `cp-${Date.now()}`,
      folio,
      voucherType,
      issueDate,
      paymentDate,
      areaId,
      areaName: selectedArea.name,
      supplierId,
      supplierName: selectedSupplier.name,
      supplierTaxId: selectedSupplier.taxId,
      relatedPurchaseOrderId: selectedOrderId || undefined,
      relatedPurchaseOrderFolio: selectedOrder?.folio || undefined,
      paymentMethod,
      bankOrigin,
      transactionReference,
      concept,
      grossAmount,
      retentions,
      retentionsTotal,
      netPaidAmount,
      currency,
      beneficiaryName: selectedSupplier.name,
      beneficiaryTaxId: selectedSupplier.taxId,
      preparedBy,
      approvedBy,
      receivedBy: receivedBy || selectedSupplier.contactPerson,
      status,
      notes,
      itemsSummary: selectedOrder
        ? selectedOrder.items.map((i) => ({ description: i.description, amount: i.total }))
        : [{ description: concept, amount: grossAmount }],
      createdAt: initialVoucher?.createdAt || new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    onSave(voucher, selectedOrderId || undefined);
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
              {initialVoucher ? 'Editar Comprobante de Pago' : 'Generar Comprobante de Pago / Egreso'}
            </h1>
            <p className="text-xs text-slate-500">
              Registre el soporte contable, vinculación con la Orden de Compra, deducciones y medio de pago bancario.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => handleSubmit('borrador')}
            className="flex items-center gap-2 px-4 py-2 border border-slate-300 rounded-lg text-xs font-semibold text-slate-700 bg-white hover:bg-slate-50 transition-colors cursor-pointer shadow-xs"
          >
            <Save className="w-4 h-4 text-slate-500" />
            Guardar Borrador
          </button>
          <button
            type="button"
            onClick={() => handleSubmit('pagado')}
            className="flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-500 transition-colors cursor-pointer shadow-xs"
          >
            <Send className="w-4 h-4" />
            Emitir Comprobante (Pagado)
          </button>
        </div>
      </div>

      {/* Mode selection: Link to OC or Direct Expense */}
      <div className="bg-indigo-50/50 border border-indigo-100 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-indigo-600 text-white flex items-center justify-center shrink-0">
            <Receipt className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs font-bold text-indigo-950 uppercase tracking-wide">
              Vincular a Orden de Compra Existente
            </p>
            <p className="text-xs text-indigo-700">
              Si se vincula a una OC, el comprobante cargará automáticamente valores y marcará la orden como Pagada.
            </p>
          </div>
        </div>

        <div className="w-full sm:w-80">
          <select
            value={selectedOrderId}
            onChange={(e) => setSelectedOrderId(e.target.value)}
            className="w-full text-xs px-3 py-2 border border-indigo-200 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-indigo-500 text-slate-800 bg-white font-medium"
          >
            <option value="">-- Sin Vincular (Gasto Directo / Caja) --</option>
            {purchaseOrders.map((po) => (
              <option key={po.id} value={po.id}>
                {po.folio} - {po.supplierName} ({formatCurrency(po.totalAmount, po.currency)})
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Basic Voucher Info */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Folio & Dates */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4 shadow-xs">
          <div className="flex items-center gap-2 text-xs font-bold text-slate-800 uppercase tracking-wider pb-2 border-b border-slate-100">
            <FileText className="w-4 h-4 text-emerald-600" />
            Identificación del Comprobante
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Consecutivo / Folio
            </label>
            <input
              type="text"
              value={folio}
              onChange={(e) => setFolio(e.target.value)}
              className="w-full text-xs font-mono font-semibold px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 bg-slate-50 text-slate-900"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Tipo de Soporte
            </label>
            <select
              value={voucherType}
              onChange={(e) => setVoucherType(e.target.value as any)}
              className="w-full text-xs px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 bg-white text-slate-800"
            >
              <option value="pago_orden">Comprobante de Egreso / Pago a OC</option>
              <option value="gasto_directo">Comprobante de Gasto Directo</option>
              <option value="recepcion_bienes">Acta / Comprobante de Recepción</option>
            </select>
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
                className="w-full text-xs px-2 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 text-slate-800"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Fecha de Pago
              </label>
              <input
                type="date"
                value={paymentDate}
                onChange={(e) => setPaymentDate(e.target.value)}
                className="w-full text-xs px-2 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 text-slate-800"
              />
            </div>
          </div>
        </div>

        {/* Area / Budget Control */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4 shadow-xs">
          <div className="flex items-center gap-2 text-xs font-bold text-slate-800 uppercase tracking-wider pb-2 border-b border-slate-100">
            <Building2 className="w-4 h-4 text-indigo-600" />
            Área y Presupuesto Imputado
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Área Contable
            </label>
            <select
              value={areaId}
              onChange={(e) => setAreaId(e.target.value)}
              className="w-full text-xs px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 bg-white text-slate-800 font-medium"
            >
              {areas.map((area) => (
                <option key={area.id} value={area.id}>
                  {area.name} ({area.code})
                </option>
              ))}
            </select>
          </div>

          {selectedArea && (
            <div className="p-3 rounded-lg bg-indigo-50/60 border border-indigo-100 text-xs space-y-1 text-indigo-950">
              <div className="flex justify-between items-center">
                <span className="text-[11px] font-semibold text-indigo-800">Presupuesto Vigente:</span>
                <span className="font-mono font-bold text-indigo-900">
                  {formatCurrency(selectedArea.budgetTotal, currency)}
                </span>
              </div>
              <p className="text-[10px] text-indigo-700">
                Líder de Área: {selectedArea.manager}
              </p>
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Revisó y Aprobó Pago
            </label>
            <input
              type="text"
              value={approvedBy}
              onChange={(e) => setApprovedBy(e.target.value)}
              className="w-full text-xs px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 text-slate-800"
            />
          </div>
        </div>

        {/* Banking and Method */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4 shadow-xs">
          <div className="flex items-center gap-2 text-xs font-bold text-slate-800 uppercase tracking-wider pb-2 border-b border-slate-100">
            <CreditCard className="w-4 h-4 text-emerald-600" />
            Medio de Pago & Banco
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Método de Desembolso
            </label>
            <select
              value={paymentMethod}
              onChange={(e) => setPaymentMethod(e.target.value as any)}
              className="w-full text-xs px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 bg-white text-slate-800"
            >
              <option value="transferencia">Transferencia Bancaria Electrónica</option>
              <option value="cheque">Cheque de Gerencia / Cheque Comercial</option>
              <option value="tarjeta_corporativa">Tarjeta de Crédito Corporativa</option>
              <option value="efectivo">Efectivo / Caja Menor</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Banco y Cuenta Origen
            </label>
            <input
              type="text"
              value={bankOrigin}
              onChange={(e) => setBankOrigin(e.target.value)}
              placeholder="Ej: Bancolombia Cta Cte 031-992..."
              className="w-full text-xs px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 text-slate-800"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Número de Transacción / Soporte
            </label>
            <input
              type="text"
              value={transactionReference}
              onChange={(e) => setTransactionReference(e.target.value)}
              placeholder="Ej: TR-98219482 o Cheque #492"
              className="w-full text-xs font-mono px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 text-slate-800"
            />
          </div>
        </div>
      </div>

      {/* Supplier & Concept */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4 shadow-xs">
          <div className="flex items-center gap-2 text-xs font-bold text-slate-800 uppercase tracking-wider pb-2 border-b border-slate-100">
            <User className="w-4 h-4 text-indigo-600" />
            Beneficiario del Pago
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Proveedor o Tercero
            </label>
            <select
              value={supplierId}
              onChange={(e) => setSupplierId(e.target.value)}
              className="w-full text-xs px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 bg-white text-slate-800"
            >
              {suppliers.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} ({s.taxId})
                </option>
              ))}
            </select>
          </div>

          {selectedSupplier && (
            <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200 text-xs space-y-1">
              <p className="font-semibold text-slate-900">{selectedSupplier.name}</p>
              <p className="font-mono text-slate-500">{selectedSupplier.taxId}</p>
              <p className="text-[11px] text-slate-600">
                Banco destino: {selectedSupplier.bankName} - {selectedSupplier.bankAccountType} {selectedSupplier.bankAccountNumber}
              </p>
            </div>
          )}
        </div>

        <div className="md:col-span-2 bg-white border border-slate-200 rounded-xl p-5 space-y-4 shadow-xs">
          <div className="flex items-center justify-between pb-2 border-b border-slate-100">
            <span className="text-xs font-bold text-slate-800 uppercase tracking-wider">
              Concepto y Detalle del Gasto
            </span>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Concepto Principal de Pago
            </label>
            <textarea
              value={concept}
              onChange={(e) => setConcept(e.target.value)}
              rows={3}
              placeholder="Especifique con exactitud la causa del desembolso..."
              className="w-full text-xs px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 text-slate-800"
              required
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Monto Bruto Causado ({currency})
              </label>
              <input
                type="number"
                min="0"
                step="any"
                value={grossAmount}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  setGrossAmount(val);
                  setRetentions((prev) =>
                    prev.map((r) => ({
                      ...r,
                      amount: Math.round(val * (r.rate / 100))
                    }))
                  );
                }}
                className="w-full text-sm font-mono font-bold px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 text-slate-900"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Elaborado por (Tesorería)
              </label>
              <input
                type="text"
                value={preparedBy}
                onChange={(e) => setPreparedBy(e.target.value)}
                className="w-full text-xs px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 text-slate-800"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Retentions / Deductions Section */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs">
        <div className="flex items-center justify-between mb-4 pb-2 border-b border-slate-100">
          <div>
            <h2 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
              Deducciones y Retenciones Tributarias
            </h2>
            <p className="text-xs text-slate-500">
              Configure las retenciones de ley (Retefuente, ReteICA, ReteIVA) para determinar el valor neto a transferir.
            </p>
          </div>
          <button
            type="button"
            onClick={handleAddRetention}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 rounded-lg transition-colors cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            Añadir Retención
          </button>
        </div>

        <div className="space-y-3">
          {retentions.map((ret) => (
            <div key={ret.id} className="grid grid-cols-12 gap-3 items-center bg-slate-50 p-2.5 rounded-lg border border-slate-200 text-xs">
              <div className="col-span-6 sm:col-span-5">
                <input
                  type="text"
                  value={ret.name}
                  onChange={(e) =>
                    setRetentions((prev) =>
                      prev.map((r) => (r.id === ret.id ? { ...r, name: e.target.value } : r))
                    )
                  }
                  placeholder="Nombre de la retención"
                  className="w-full px-2.5 py-1.5 border border-slate-300 rounded bg-white text-slate-800"
                />
              </div>
              <div className="col-span-3 sm:col-span-2 flex items-center gap-1">
                <input
                  type="number"
                  step="any"
                  value={ret.rate}
                  onChange={(e) => handleRetentionRateChange(ret.id, Number(e.target.value))}
                  className="w-16 px-2 py-1.5 font-mono text-center border border-slate-300 rounded bg-white"
                />
                <span className="text-slate-500">%</span>
              </div>
              <div className="col-span-3 sm:col-span-4 text-right font-mono font-semibold text-rose-600 tabular-nums">
                -{formatCurrency(ret.amount, currency)}
              </div>
              <div className="col-span-12 sm:col-span-1 text-right">
                <button
                  type="button"
                  onClick={() => handleRemoveRetention(ret.id)}
                  className="p-1 text-slate-400 hover:text-rose-600 transition-colors"
                  title="Eliminar"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>

        {/* Financial Summary */}
        <div className="flex justify-end mt-6">
          <div className="w-full sm:w-80 border border-slate-200 rounded-xl p-4 bg-slate-50/70 space-y-2 text-xs">
            <div className="flex justify-between text-slate-600">
              <span>Valor Bruto Total:</span>
              <span className="font-mono tabular-nums font-semibold">{formatCurrency(grossAmount, currency)}</span>
            </div>
            <div className="flex justify-between text-rose-600">
              <span>Total Retenciones:</span>
              <span className="font-mono tabular-nums font-semibold">-{formatCurrency(retentionsTotal, currency)}</span>
            </div>
            <div className="border-t border-slate-200 pt-2 flex justify-between items-baseline font-bold text-slate-900 text-sm">
              <span className="text-emerald-950">NETO A PAGAR:</span>
              <span className="font-mono tabular-nums text-emerald-700 text-base">
                {formatCurrency(netPaidAmount, currency)}
              </span>
            </div>
          </div>
        </div>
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
          onClick={() => handleSubmit('borrador')}
          className="flex items-center gap-2 px-4 py-2 border border-slate-300 rounded-lg text-xs font-semibold text-slate-700 bg-white hover:bg-slate-50 transition-colors cursor-pointer"
        >
          <Save className="w-4 h-4 text-slate-500" />
          Guardar como Borrador
        </button>
        <button
          type="button"
          onClick={() => handleSubmit('pagado')}
          className="flex items-center gap-2 px-5 py-2 rounded-lg text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-500 transition-colors cursor-pointer shadow-sm"
        >
          <Send className="w-4 h-4" />
          Emitir Comprobante Oficial
        </button>
      </div>
    </div>
  );
};
