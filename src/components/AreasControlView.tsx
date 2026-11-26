import React, { useState } from 'react';
import { Area, PurchaseOrder, Voucher, GeneralDocument } from '../types';
import { formatCurrency } from '../data/initialData';
import { Building2, Plus, ShoppingCart, Receipt, ArrowUpRight, TrendingUp, AlertTriangle, CheckCircle, FileText, Edit2, ShieldAlert } from 'lucide-react';

interface AreasControlViewProps {
  areas: Area[];
  purchaseOrders: PurchaseOrder[];
  vouchers: Voucher[];
  documents: GeneralDocument[];
  currency: string;
  onSelectAreaForPurchase: (areaId: string) => void;
  onSelectAreaForVoucher: (areaId: string) => void;
  onViewOrder: (order: PurchaseOrder) => void;
  onViewVoucher: (voucher: Voucher) => void;
  onSaveArea: (area: Area) => void;
}

export const AreasControlView: React.FC<AreasControlViewProps> = ({
  areas,
  purchaseOrders,
  vouchers,
  documents,
  currency,
  onSelectAreaForPurchase,
  onSelectAreaForVoucher,
  onViewOrder,
  onViewVoucher,
  onSaveArea,
}) => {
  const [selectedAreaId, setSelectedAreaId] = useState<string>('all');
  const [isEditingAreaModal, setIsEditingAreaModal] = useState<boolean>(false);
  const [areaToEdit, setAreaToEdit] = useState<Area | null>(null);

  // Area stats calculation
  const getAreaStats = (areaId: string) => {
    const area = areas.find((a) => a.id === areaId);
    const budgetTotal = area ? area.budgetTotal : 0;

    // Vouchers paid or approved
    const areaVouchers = vouchers.filter((v) => v.areaId === areaId && v.status !== 'anulado');
    const spentAmount = areaVouchers.reduce((acc, v) => acc + (v.grossAmount || 0), 0);

    // Orders approved or pending that are not yet paid
    const areaOrders = purchaseOrders.filter(
      (o) => o.areaId === areaId && o.status !== 'anulado' && o.status !== 'pagado'
    );
    const committedAmount = areaOrders.reduce((acc, o) => acc + (o.totalAmount || 0), 0);

    const availableAmount = Math.max(0, budgetTotal - (spentAmount + committedAmount));
    const totalOccupied = spentAmount + committedAmount;
    const usagePercent = budgetTotal > 0 ? Math.min(100, Math.round((totalOccupied / budgetTotal) * 100)) : 0;

    return {
      budgetTotal,
      spentAmount,
      committedAmount,
      availableAmount,
      usagePercent,
      ordersCount: purchaseOrders.filter((o) => o.areaId === areaId).length,
      vouchersCount: areaVouchers.length
    };
  };

  // Grand totals across all areas
  const totalBudget = areas.reduce((sum, a) => sum + a.budgetTotal, 0);
  const totalSpent = vouchers
    .filter((v) => v.status !== 'anulado')
    .reduce((sum, v) => sum + v.grossAmount, 0);
  const totalCommitted = purchaseOrders
    .filter((o) => o.status !== 'anulado' && o.status !== 'pagado')
    .reduce((sum, o) => sum + o.totalAmount, 0);
  const totalAvailable = Math.max(0, totalBudget - (totalSpent + totalCommitted));
  const globalUsagePercent = totalBudget > 0 ? Math.round(((totalSpent + totalCommitted) / totalBudget) * 100) : 0;

  // Filtered orders & vouchers based on selected area tab
  const activeArea = selectedAreaId !== 'all' ? areas.find((a) => a.id === selectedAreaId) : null;
  const filteredOrders = purchaseOrders.filter((o) => selectedAreaId === 'all' || o.areaId === selectedAreaId);
  const filteredVouchers = vouchers.filter((v) => selectedAreaId === 'all' || v.areaId === selectedAreaId);

  const handleOpenEditArea = (area: Area | null) => {
    if (area) {
      setAreaToEdit(area);
    } else {
      setAreaToEdit({
        id: `area-${Date.now()}`,
        name: '',
        code: `AR-0${areas.length + 1}`,
        description: '',
        manager: '',
        budgetTotal: 10000000,
        budgetPeriod: '2026 - Trimestre 1',
        color: '#6366f1'
      });
    }
    setIsEditingAreaModal(true);
  };

  const handleSaveModal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!areaToEdit || !areaToEdit.name.trim()) return;
    onSaveArea(areaToEdit);
    setIsEditingAreaModal(false);
  };

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight">
            Control de Compras y Presupuesto por Área
          </h1>
          <p className="text-xs text-slate-500">
            Supervise la ejecución presupuestal, compras comprometidas y saldos disponibles por cada departamento.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => handleOpenEditArea(null)}
            className="flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors cursor-pointer shadow-xs"
          >
            <Plus className="w-4 h-4 text-slate-500" />
            Nueva Área
          </button>
          <button
            onClick={() => onSelectAreaForPurchase(selectedAreaId !== 'all' ? selectedAreaId : areas[0]?.id || '')}
            className="flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-indigo-600 rounded-lg hover:bg-indigo-500 transition-colors cursor-pointer shadow-xs"
          >
            <ShoppingCart className="w-4 h-4" />
            Generar Orden de Compra
          </button>
        </div>
      </div>

      {/* Global Summary Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs">
          <div className="text-xs font-semibold text-slate-500 mb-1">Presupuesto Global Asignado</div>
          <div className="text-xl font-bold font-mono text-slate-900 tabular-nums">
            {formatCurrency(totalBudget, currency)}
          </div>
          <div className="text-[11px] text-slate-400 mt-1">
            Distribuido en {areas.length} áreas operativas
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs">
          <div className="text-xs font-semibold text-slate-500 mb-1">Total Pagado / Ejecutado</div>
          <div className="text-xl font-bold font-mono text-emerald-700 tabular-nums">
            {formatCurrency(totalSpent, currency)}
          </div>
          <div className="text-[11px] text-slate-400 mt-1">
            Con soporte en Comprobantes de Pago
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs">
          <div className="text-xs font-semibold text-slate-500 mb-1">Comprometido en Órdenes Abiertas</div>
          <div className="text-xl font-bold font-mono text-amber-700 tabular-nums">
            {formatCurrency(totalCommitted, currency)}
          </div>
          <div className="text-[11px] text-slate-400 mt-1">
            Órdenes en trámite / entrega
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs">
          <div className="text-xs font-semibold text-slate-500 mb-1">Saldo Disponible Corporativo</div>
          <div className="text-xl font-bold font-mono text-indigo-900 tabular-nums">
            {formatCurrency(totalAvailable, currency)}
          </div>
          <div className="flex items-center gap-2 mt-1">
            <div className="flex-1 bg-slate-100 rounded-full h-1.5 overflow-hidden">
              <div
                className={`h-full ${
                  globalUsagePercent > 90
                    ? 'bg-rose-500'
                    : globalUsagePercent > 70
                    ? 'bg-amber-500'
                    : 'bg-emerald-500'
                }`}
                style={{ width: `${globalUsagePercent}%` }}
              />
            </div>
            <span className="text-[11px] font-mono font-medium text-slate-600">{globalUsagePercent}% usado</span>
          </div>
        </div>
      </div>

      {/* Area Department Cards Grid */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-sm font-bold text-slate-900">
            Desglose Presupuestal por Departamento
          </h2>
          <span className="text-xs text-slate-500">
            Haga clic en un área para filtrar compras y comprobantes
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {areas.map((area) => {
            const stats = getAreaStats(area.id);
            const isSelected = selectedAreaId === area.id;

            return (
              <div
                key={area.id}
                onClick={() => setSelectedAreaId(isSelected ? 'all' : area.id)}
                className={`bg-white border rounded-xl p-5 transition-all cursor-pointer shadow-xs hover:border-indigo-400 relative ${
                  isSelected ? 'ring-2 ring-indigo-500 border-indigo-500 bg-indigo-50/20' : 'border-slate-200'
                }`}
              >
                <div className="flex items-start justify-between gap-3 mb-3">
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-mono font-semibold px-1.5 py-0.5 bg-slate-100 text-slate-700 rounded">
                        {area.code}
                      </span>
                      <h3 className="text-sm font-bold text-slate-900 leading-tight">
                        {area.name}
                      </h3>
                    </div>
                    <p className="text-[11px] text-slate-500">
                      Líder: <span className="text-slate-700 font-medium">{area.manager}</span>
                    </p>
                  </div>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      handleOpenEditArea(area);
                    }}
                    className="p-1 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded transition-colors"
                    title="Editar Presupuesto y Datos de Área"
                  >
                    <Edit2 className="w-3.5 h-3.5" />
                  </button>
                </div>

                <p className="text-xs text-slate-600 line-clamp-1 mb-4">
                  {area.description}
                </p>

                {/* Progress bar */}
                <div className="space-y-1.5 mb-4">
                  <div className="flex justify-between text-xs">
                    <span className="text-slate-500 font-medium">Ejecución del Presupuesto</span>
                    <span className="font-mono font-semibold text-slate-800">{stats.usagePercent}%</span>
                  </div>
                  <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden flex">
                    <div
                      className="bg-emerald-500 h-full transition-all"
                      style={{ width: `${Math.min(100, (stats.spentAmount / stats.budgetTotal) * 100)}%` }}
                      title="Pagado"
                    />
                    <div
                      className="bg-amber-400 h-full transition-all"
                      style={{ width: `${Math.min(100, (stats.committedAmount / stats.budgetTotal) * 100)}%` }}
                      title="Comprometido"
                    />
                  </div>
                </div>

                {/* Numbers */}
                <div className="grid grid-cols-2 gap-2 text-xs border-t border-slate-100 pt-3">
                  <div>
                    <span className="text-[10px] text-slate-400 block uppercase">Presupuesto</span>
                    <span className="font-mono font-semibold text-slate-800 tabular-nums">
                      {formatCurrency(stats.budgetTotal, currency)}
                    </span>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-400 block uppercase">Disponible</span>
                    <span
                      className={`font-mono font-bold tabular-nums ${
                        stats.availableAmount < stats.budgetTotal * 0.15 ? 'text-rose-600' : 'text-indigo-900'
                      }`}
                    >
                      {formatCurrency(stats.availableAmount, currency)}
                    </span>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-400 block uppercase">Pagado</span>
                    <span className="font-mono text-emerald-700 tabular-nums font-medium">
                      {formatCurrency(stats.spentAmount, currency)}
                    </span>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-400 block uppercase">Comprometido</span>
                    <span className="font-mono text-amber-700 tabular-nums font-medium">
                      {formatCurrency(stats.committedAmount, currency)}
                    </span>
                  </div>
                </div>

                {/* Quick actions for this area */}
                <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
                  <span className="text-[11px] text-slate-500">
                    {stats.ordersCount} órdenes · {stats.vouchersCount} comprobantes
                  </span>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      onSelectAreaForPurchase(area.id);
                    }}
                    className="flex items-center gap-1 font-semibold text-indigo-600 hover:text-indigo-800 text-[11px] cursor-pointer"
                  >
                    + Comprar <ArrowUpRight className="w-3 h-3" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Filter Tabs for Orders & Vouchers by Area */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
          <div>
            <h2 className="text-sm font-bold text-slate-900">
              {activeArea ? `Movimientos de ${activeArea.name}` : 'Todas las Compras y Comprobantes por Área'}
            </h2>
            <p className="text-xs text-slate-500">
              Listado consolidado de Órdenes de Compra y Comprobantes de Pago emitidos para control fiscal.
            </p>
          </div>

          {/* Area Filter Segmented Control */}
          <div className="flex flex-wrap items-center gap-1.5 p-1 bg-slate-100 rounded-lg text-xs">
            <button
              onClick={() => setSelectedAreaId('all')}
              className={`px-3 py-1.5 font-medium rounded-md transition-colors cursor-pointer ${
                selectedAreaId === 'all'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Todas las Áreas
            </button>
            {areas.map((a) => (
              <button
                key={a.id}
                onClick={() => setSelectedAreaId(a.id)}
                className={`px-2.5 py-1.5 font-medium rounded-md transition-colors cursor-pointer ${
                  selectedAreaId === a.id
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {a.code}
              </button>
            ))}
          </div>
        </div>

        {/* Two-Column Breakdown: Left Orders, Right Vouchers */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Purchase Orders Table */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-2 text-xs font-bold text-slate-800 uppercase tracking-wide">
                <ShoppingCart className="w-4 h-4 text-indigo-600" />
                Órdenes de Compra ({filteredOrders.length})
              </span>
              <button
                onClick={() => onSelectAreaForPurchase(selectedAreaId !== 'all' ? selectedAreaId : areas[0]?.id || '')}
                className="text-xs text-indigo-600 hover:text-indigo-800 font-semibold cursor-pointer"
              >
                + Nueva OC
              </button>
            </div>

            {filteredOrders.length === 0 ? (
              <div className="text-center py-8 border border-dashed border-slate-200 rounded-lg text-xs text-slate-400">
                No hay órdenes de compra registradas para esta área.
              </div>
            ) : (
              <div className="divide-y divide-slate-100 border border-slate-200 rounded-lg overflow-hidden">
                {filteredOrders.map((order) => (
                  <div
                    key={order.id}
                    onClick={() => onViewOrder(order)}
                    className="p-3 bg-white hover:bg-slate-50 transition-colors flex items-center justify-between gap-3 text-xs cursor-pointer"
                  >
                    <div className="space-y-0.5">
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-bold text-indigo-950">{order.folio}</span>
                        <span
                          className={`text-[10px] font-semibold uppercase px-1.5 py-0.5 rounded ${
                            order.status === 'pagado'
                              ? 'bg-emerald-50 text-emerald-700'
                              : order.status === 'aprobado'
                              ? 'bg-blue-50 text-blue-700'
                              : 'bg-amber-50 text-amber-700'
                          }`}
                        >
                          {order.status}
                        </span>
                      </div>
                      <p className="text-slate-700 font-medium line-clamp-1">{order.supplierName}</p>
                      <p className="text-[11px] text-slate-400">
                        {order.areaName} · Emisión: {order.issueDate}
                      </p>
                    </div>

                    <div className="text-right shrink-0">
                      <div className="font-mono font-bold text-slate-900 tabular-nums">
                        {formatCurrency(order.totalAmount, order.currency)}
                      </div>
                      <span className="text-[11px] text-indigo-600 hover:underline">Ver / Imprimir</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Vouchers Table */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-2 text-xs font-bold text-slate-800 uppercase tracking-wide">
                <Receipt className="w-4 h-4 text-emerald-600" />
                Comprobantes de Pago ({filteredVouchers.length})
              </span>
              <button
                onClick={() => onSelectAreaForVoucher(selectedAreaId !== 'all' ? selectedAreaId : areas[0]?.id || '')}
                className="text-xs text-emerald-700 hover:text-emerald-900 font-semibold cursor-pointer"
              >
                + Nuevo Comprobante
              </button>
            </div>

            {filteredVouchers.length === 0 ? (
              <div className="text-center py-8 border border-dashed border-slate-200 rounded-lg text-xs text-slate-400">
                No hay comprobantes de pago registrados para esta área.
              </div>
            ) : (
              <div className="divide-y divide-slate-100 border border-slate-200 rounded-lg overflow-hidden">
                {filteredVouchers.map((voucher) => (
                  <div
                    key={voucher.id}
                    onClick={() => onViewVoucher(voucher)}
                    className="p-3 bg-white hover:bg-slate-50 transition-colors flex items-center justify-between gap-3 text-xs cursor-pointer"
                  >
                    <div className="space-y-0.5">
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-bold text-emerald-950">{voucher.folio}</span>
                        <span className="text-[10px] font-semibold uppercase px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700">
                          {voucher.status}
                        </span>
                        {voucher.relatedPurchaseOrderFolio && (
                          <span className="text-[10px] font-mono text-indigo-600">
                            {voucher.relatedPurchaseOrderFolio}
                          </span>
                        )}
                      </div>
                      <p className="text-slate-700 font-medium line-clamp-1">{voucher.supplierName}</p>
                      <p className="text-[11px] text-slate-400">
                        {voucher.paymentMethod} · Ref: {voucher.transactionReference}
                      </p>
                    </div>

                    <div className="text-right shrink-0">
                      <div className="font-mono font-bold text-emerald-800 tabular-nums">
                        {formatCurrency(voucher.netPaidAmount, voucher.currency)}
                      </div>
                      <span className="text-[11px] text-emerald-700 hover:underline">Ver / Imprimir</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Edit / Create Area Modal */}
      {isEditingAreaModal && areaToEdit && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-lg p-6 space-y-4">
            <h2 className="text-base font-bold text-slate-900 border-b border-slate-100 pb-3">
              {areas.some((a) => a.id === areaToEdit.id) ? 'Editar Presupuesto de Área' : 'Registrar Nueva Área'}
            </h2>

            <form onSubmit={handleSaveModal} className="space-y-3 text-xs">
              <div>
                <label className="block text-slate-700 font-medium mb-1">Nombre del Área / Departamento</label>
                <input
                  type="text"
                  value={areaToEdit.name}
                  onChange={(e) => setAreaToEdit({ ...areaToEdit, name: e.target.value })}
                  placeholder="Ej: Operaciones y Mantenimiento"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 font-medium mb-1">Código Identificador</label>
                  <input
                    type="text"
                    value={areaToEdit.code}
                    onChange={(e) => setAreaToEdit({ ...areaToEdit, code: e.target.value })}
                    className="w-full px-3 py-2 font-mono border border-slate-300 rounded-lg text-xs"
                    required
                  />
                </div>
                <div>
                  <label className="block text-slate-700 font-medium mb-1">Periodo Presupuestal</label>
                  <input
                    type="text"
                    value={areaToEdit.budgetPeriod}
                    onChange={(e) => setAreaToEdit({ ...areaToEdit, budgetPeriod: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs"
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-700 font-medium mb-1">Responsable / Gerente de Área</label>
                <input
                  type="text"
                  value={areaToEdit.manager}
                  onChange={(e) => setAreaToEdit({ ...areaToEdit, manager: e.target.value })}
                  placeholder="Nombre y cargo"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs"
                />
              </div>

              <div>
                <label className="block text-slate-700 font-medium mb-1">Presupuesto Asignado ({currency})</label>
                <input
                  type="number"
                  min="0"
                  step="any"
                  value={areaToEdit.budgetTotal}
                  onChange={(e) => setAreaToEdit({ ...areaToEdit, budgetTotal: Number(e.target.value) })}
                  className="w-full px-3 py-2 font-mono font-bold border border-slate-300 rounded-lg text-xs"
                  required
                />
              </div>

              <div>
                <label className="block text-slate-700 font-medium mb-1">Descripción del Alcance</label>
                <textarea
                  value={areaToEdit.description}
                  onChange={(e) => setAreaToEdit({ ...areaToEdit, description: e.target.value })}
                  rows={2}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsEditingAreaModal(false)}
                  className="px-3.5 py-2 border border-slate-300 text-slate-700 rounded-lg font-medium cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg font-medium cursor-pointer"
                >
                  Guardar Área
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
