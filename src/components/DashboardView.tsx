import React from 'react';
import { Area, CompanyProfile, GeneralDocument, PurchaseOrder, Supplier, Voucher } from '../types';
import { formatCurrency } from '../data/initialData';
import { ShoppingCart, Receipt, Building2, FileText, ArrowUpRight, TrendingUp, AlertTriangle, CheckCircle2, Clock, Users, ArrowRight, Camera, Sparkles } from 'lucide-react';

interface DashboardViewProps {
  areas: Area[];
  purchaseOrders: PurchaseOrder[];
  vouchers: Voucher[];
  documents: GeneralDocument[];
  suppliers: Supplier[];
  companyProfile: CompanyProfile;
  currency: string;
  onNavigate: (view: 'dashboard' | 'areas' | 'orders' | 'vouchers' | 'organizer' | 'suppliers') => void;
  onNewOrder: (areaId?: string) => void;
  onNewVoucher: (orderId?: string) => void;
  onViewOrder: (order: PurchaseOrder) => void;
  onViewVoucher: (voucher: Voucher) => void;
  onOpenScanner?: () => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  areas,
  purchaseOrders,
  vouchers,
  documents,
  suppliers,
  companyProfile,
  currency,
  onNavigate,
  onNewOrder,
  onNewVoucher,
  onViewOrder,
  onViewVoucher,
  onOpenScanner,
}) => {
  // Global calculations
  const totalBudget = areas.reduce((sum, a) => sum + a.budgetTotal, 0);
  const totalSpent = vouchers
    .filter((v) => v.status !== 'anulado')
    .reduce((sum, v) => sum + (v.grossAmount || 0), 0);
  const totalCommitted = purchaseOrders
    .filter((o) => o.status !== 'anulado' && o.status !== 'pagado')
    .reduce((sum, o) => sum + (o.totalAmount || 0), 0);
  const totalAvailable = Math.max(0, totalBudget - (totalSpent + totalCommitted));
  const usagePercentage = totalBudget > 0 ? Math.round(((totalSpent + totalCommitted) / totalBudget) * 100) : 0;

  // Counts
  const pendingOrdersCount = purchaseOrders.filter((o) => o.status === 'pendiente' || o.status === 'borrador').length;
  const approvedOrdersCount = purchaseOrders.filter((o) => o.status === 'aprobado').length;
  const paidOrdersCount = purchaseOrders.filter((o) => o.status === 'pagado').length;

  // Recent activity (latest 5 orders or vouchers)
  const recentOrders = [...purchaseOrders].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()).slice(0, 4);
  const recentVouchers = [...vouchers].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()).slice(0, 4);

  return (
    <div className="space-y-6">
      {/* Top Banner / Welcome */}
      <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 rounded-2xl p-6 text-white shadow-md relative overflow-hidden">
        <div className="relative z-10 max-w-2xl space-y-2">
          <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded bg-white/10 text-xs font-medium backdrop-blur-xs text-indigo-200">
            <span>Sistema Central de Compras & Control Presupuestal</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-white">
            {companyProfile.name}
          </h1>
          <p className="text-xs text-slate-300 leading-relaxed">
            Plataforma operativa para organizar documentos, controlar la ejecución de compras por área y generar Órdenes de Compra y Comprobantes de Pago oficiales.
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-3">
            {onOpenScanner && (
              <button
                onClick={onOpenScanner}
                className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-indigo-500 via-purple-500 to-indigo-600 hover:opacity-90 text-white rounded-lg text-xs font-bold transition-all cursor-pointer shadow-md"
                title="Tomar foto a la factura para extraer datos automáticamente"
              >
                <Camera className="w-4 h-4" />
                📸 Tomar Foto a Factura (IA)
              </button>
            )}
            <button
              onClick={() => onNewOrder()}
              className="flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-xs font-semibold transition-colors cursor-pointer shadow-sm"
            >
              <ShoppingCart className="w-3.5 h-3.5" />
              Nueva Orden de Compra
            </button>
            <button
              onClick={() => onNewVoucher()}
              className="flex items-center gap-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-xs font-semibold transition-colors cursor-pointer shadow-sm"
            >
              <Receipt className="w-3.5 h-3.5" />
              Nuevo Comprobante (CP)
            </button>
          </div>
        </div>
      </div>

      {/* Primary KPI Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Presupuesto Total */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-semibold">Presupuesto Global Asignado</span>
            <Building2 className="w-4 h-4 text-slate-400" />
          </div>
          <div className="text-2xl font-bold font-mono text-slate-900 tabular-nums">
            {formatCurrency(totalBudget, currency)}
          </div>
          <p className="text-[11px] text-slate-400 mt-1">
            Asignado entre {areas.length} departamentos activos
          </p>
        </div>

        {/* Total Ejecutado / Pagado */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-semibold">Total Pagado / Ejecutado</span>
            <Receipt className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-2xl font-bold font-mono text-emerald-700 tabular-nums">
            {formatCurrency(totalSpent, currency)}
          </div>
          <p className="text-[11px] text-emerald-700 mt-1">
            Respaldado en {vouchers.length} Comprobantes de Pago
          </p>
        </div>

        {/* Comprometido en OCs */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-semibold">Comprometido en Órdenes</span>
            <ShoppingCart className="w-4 h-4 text-amber-600" />
          </div>
          <div className="text-2xl font-bold font-mono text-amber-700 tabular-nums">
            {formatCurrency(totalCommitted, currency)}
          </div>
          <p className="text-[11px] text-amber-700 mt-1">
            {approvedOrdersCount} órdenes aprobadas en despacho
          </p>
        </div>

        {/* Saldo Disponible */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-semibold">Saldo Disponible Libre</span>
            <span className="text-xs font-mono font-bold text-indigo-900">{usagePercentage}% usado</span>
          </div>
          <div className="text-2xl font-bold font-mono text-indigo-950 tabular-nums">
            {formatCurrency(totalAvailable, currency)}
          </div>
          <div className="w-full bg-slate-100 rounded-full h-1.5 overflow-hidden mt-2">
            <div
              className={`h-full ${
                usagePercentage > 90 ? 'bg-rose-500' : usagePercentage > 70 ? 'bg-amber-500' : 'bg-emerald-500'
              }`}
              style={{ width: `${usagePercentage}%` }}
            />
          </div>
        </div>
      </div>

      {/* Middle Section: Department Purchasing Consumption & Quick Shortcuts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 Cols: Department Purchasing Progress */}
        <div className="lg:col-span-2 bg-white border border-slate-200 rounded-xl p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <div>
              <h2 className="text-sm font-bold text-slate-900">
                Control de Compras por Área (Consumo Presupuestal)
              </h2>
              <p className="text-xs text-slate-500">
                Seguimiento en tiempo real del saldo disponible y compromisos por departamento.
              </p>
            </div>
            <button
              onClick={() => onNavigate('areas')}
              className="text-xs text-indigo-600 hover:text-indigo-800 font-semibold flex items-center gap-1 cursor-pointer"
            >
              Ver Detalle Completo <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="space-y-4">
            {areas.map((area) => {
              const areaVouchers = vouchers.filter((v) => v.areaId === area.id && v.status !== 'anulado');
              const spent = areaVouchers.reduce((sum, v) => sum + (v.grossAmount || 0), 0);
              const areaOrders = purchaseOrders.filter(
                (o) => o.areaId === area.id && o.status !== 'anulado' && o.status !== 'pagado'
              );
              const committed = areaOrders.reduce((sum, o) => sum + (o.totalAmount || 0), 0);
              const available = Math.max(0, area.budgetTotal - (spent + committed));
              const percent = area.budgetTotal > 0 ? Math.min(100, Math.round(((spent + committed) / area.budgetTotal) * 100)) : 0;

              return (
                <div key={area.id} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-[10px] bg-slate-100 px-1.5 py-0.5 rounded text-slate-700 font-semibold">
                        {area.code}
                      </span>
                      <span className="font-bold text-slate-800">{area.name}</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="text-slate-500">
                        Disp: <span className="font-mono font-semibold text-slate-900">{formatCurrency(available, currency)}</span>
                      </span>
                      <span className="font-mono text-slate-600 font-semibold w-10 text-right">
                        {percent}%
                      </span>
                    </div>
                  </div>

                  {/* Dual color progress bar */}
                  <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden flex">
                    <div
                      className="bg-emerald-500 h-full"
                      style={{ width: `${Math.min(100, (spent / area.budgetTotal) * 100)}%` }}
                      title="Pagado"
                    />
                    <div
                      className="bg-amber-400 h-full"
                      style={{ width: `${Math.min(100, (committed / area.budgetTotal) * 100)}%` }}
                      title="Comprometido"
                    />
                  </div>

                  <div className="flex justify-between text-[11px] text-slate-400">
                    <span>Líder: {area.manager}</span>
                    <span>
                      Presupuesto total: <span className="font-mono text-slate-600">{formatCurrency(area.budgetTotal, currency)}</span>
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right Col: Document Distribution & Status */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs space-y-4 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-4">
              <h2 className="text-sm font-bold text-slate-900">
                Resumen de Documentos
              </h2>
              <button
                onClick={() => onNavigate('organizer')}
                className="text-xs text-indigo-600 hover:text-indigo-800 font-semibold cursor-pointer"
              >
                Archivo
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div
                onClick={() => onNavigate('orders')}
                className="p-3 rounded-lg border border-slate-200 bg-slate-50/50 hover:bg-slate-100 transition-colors cursor-pointer flex items-center justify-between"
              >
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded bg-indigo-100 text-indigo-700 flex items-center justify-center font-bold">
                    <ShoppingCart className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="font-bold text-slate-900">Órdenes de Compra</div>
                    <div className="text-[11px] text-slate-500">
                      {pendingOrdersCount} pendientes · {paidOrdersCount} pagadas
                    </div>
                  </div>
                </div>
                <div className="font-mono font-bold text-base text-indigo-900">
                  {purchaseOrders.length}
                </div>
              </div>

              <div
                onClick={() => onNavigate('vouchers')}
                className="p-3 rounded-lg border border-slate-200 bg-slate-50/50 hover:bg-slate-100 transition-colors cursor-pointer flex items-center justify-between"
              >
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded bg-emerald-100 text-emerald-700 flex items-center justify-center font-bold">
                    <Receipt className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="font-bold text-slate-900">Comprobantes de Pago</div>
                    <div className="text-[11px] text-slate-500">
                      Soportes de egreso y transferencias
                    </div>
                  </div>
                </div>
                <div className="font-mono font-bold text-base text-emerald-800">
                  {vouchers.length}
                </div>
              </div>

              <div
                onClick={() => onNavigate('organizer')}
                className="p-3 rounded-lg border border-slate-200 bg-slate-50/50 hover:bg-slate-100 transition-colors cursor-pointer flex items-center justify-between"
              >
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded bg-purple-100 text-purple-700 flex items-center justify-center font-bold">
                    <FileText className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="font-bold text-slate-900">Total Archivo Documental</div>
                    <div className="text-[11px] text-slate-500">
                      Facturas, contratos y soportes
                    </div>
                  </div>
                </div>
                <div className="font-mono font-bold text-base text-purple-900">
                  {documents.length}
                </div>
              </div>

              <div
                onClick={() => onNavigate('suppliers')}
                className="p-3 rounded-lg border border-slate-200 bg-slate-50/50 hover:bg-slate-100 transition-colors cursor-pointer flex items-center justify-between"
              >
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded bg-slate-200 text-slate-700 flex items-center justify-center font-bold">
                    <Users className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="font-bold text-slate-900">Directorio de Proveedores</div>
                    <div className="text-[11px] text-slate-500">
                      Terceros homologados
                    </div>
                  </div>
                </div>
                <div className="font-mono font-bold text-base text-slate-800">
                  {suppliers.length}
                </div>
              </div>
            </div>
          </div>

          <div className="pt-3 border-t border-slate-100 text-center">
            <span className="text-[11px] text-slate-400">
              Todos los documentos están respaldados localmente en su navegador
            </span>
          </div>
        </div>
      </div>

      {/* Bottom Stream: Recent Orders & Recent Vouchers */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Purchase Orders */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <div className="flex items-center gap-2">
              <ShoppingCart className="w-4 h-4 text-indigo-600" />
              <h2 className="text-sm font-bold text-slate-900">Últimas Órdenes de Compra</h2>
            </div>
            <button
              onClick={() => onNavigate('orders')}
              className="text-xs text-indigo-600 hover:text-indigo-800 font-semibold cursor-pointer"
            >
              Ver todas ({purchaseOrders.length})
            </button>
          </div>

          <div className="divide-y divide-slate-100">
            {recentOrders.map((order) => (
              <div
                key={order.id}
                onClick={() => onViewOrder(order)}
                className="py-3 flex items-center justify-between gap-3 text-xs hover:bg-slate-50 rounded px-2 transition-colors cursor-pointer"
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
                  <p className="font-medium text-slate-800 line-clamp-1">{order.supplierName}</p>
                  <p className="text-[11px] text-slate-400">
                    Área: {order.areaName} · Emisión: {order.issueDate}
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
        </div>

        {/* Recent Payment Vouchers */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <div className="flex items-center gap-2">
              <Receipt className="w-4 h-4 text-emerald-600" />
              <h2 className="text-sm font-bold text-slate-900">Últimos Comprobantes de Pago</h2>
            </div>
            <button
              onClick={() => onNavigate('vouchers')}
              className="text-xs text-emerald-700 hover:text-emerald-900 font-semibold cursor-pointer"
            >
              Ver todos ({vouchers.length})
            </button>
          </div>

          <div className="divide-y divide-slate-100">
            {recentVouchers.map((voucher) => (
              <div
                key={voucher.id}
                onClick={() => onViewVoucher(voucher)}
                className="py-3 flex items-center justify-between gap-3 text-xs hover:bg-slate-50 rounded px-2 transition-colors cursor-pointer"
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
                  <p className="font-medium text-slate-800 line-clamp-1">{voucher.supplierName}</p>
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
        </div>
      </div>
    </div>
  );
};
