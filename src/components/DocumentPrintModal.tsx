import React from 'react';
import { PurchaseOrder, Voucher, CompanyProfile } from '../types';
import { formatCurrency } from '../data/initialData';
import { Printer, X, Download, Eye, FileText, CheckCircle2 } from 'lucide-react';

interface DocumentPrintModalProps {
  document: PurchaseOrder | Voucher | null;
  type: 'order' | 'voucher';
  companyProfile: CompanyProfile;
  onClose: () => void;
}

export const DocumentPrintModal: React.FC<DocumentPrintModalProps> = ({
  document,
  type,
  companyProfile,
  onClose,
}) => {
  if (!document) return null;

  const handlePrint = () => {
    window.print();
  };

  const isOrder = type === 'order';
  const order = isOrder ? (document as PurchaseOrder) : null;
  const voucher = !isOrder ? (document as Voucher) : null;

  // Format date like "23 de octubre del 2026"
  const formatDateSpanish = (dateStr: string) => {
    try {
      const parts = dateStr.split('-');
      if (parts.length === 3) {
        const year = parts[0];
        const monthNum = parseInt(parts[1], 10);
        const day = parseInt(parts[2], 10);
        const months = [
          'enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio',
          'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'
        ];
        return `${day} de ${months[monthNum - 1] || 'octubre'} del ${year}`;
      }
      return dateStr;
    } catch {
      return dateStr;
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-xs p-4 overflow-y-auto no-print">
      <div className="relative w-full max-w-4xl bg-white rounded-2xl shadow-2xl my-8 overflow-hidden flex flex-col max-h-[94vh]">
        {/* Top Control Bar (Hidden on print) */}
        <div className="flex items-center justify-between px-6 py-3.5 bg-slate-900 text-white shrink-0">
          <div className="flex items-center gap-3">
            <span className="font-bold text-sm">
              {isOrder ? `Orden de Compra: ${document.folio}` : `Comprobante de Pago: ${document.folio}`}
            </span>
            <span className="text-xs text-slate-400 font-mono">
              Modelo Oficial Molino Don Julio S.A.C.
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handlePrint}
              className="flex items-center gap-2 px-4 py-1.5 bg-red-600 hover:bg-red-500 text-white text-xs font-bold rounded-lg transition-colors cursor-pointer shadow-sm"
              title="Imprimir documento o exportar en PDF"
            >
              <Printer className="w-3.5 h-3.5" />
              Imprimir / Guardar en PDF
            </button>
            <button
              onClick={onClose}
              className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Document Sheet Body (Printable Container matching user's exact PDF model) */}
        <div className="p-8 sm:p-14 overflow-y-auto bg-white text-slate-900 print-container">
          {/* Exact Model for Purchase Order */}
          {isOrder && order && (
            <div className="max-w-3xl mx-auto space-y-6 text-[13px] text-slate-800 relative">
              {/* Logo Header */}
              <div className="flex items-start justify-between">
                <div>
                  <div className="text-2xl font-black tracking-tight text-red-600 leading-none">
                    MOLINO
                  </div>
                  <div className="text-3xl font-bold italic tracking-tight text-red-600 -mt-1 font-serif">
                    Don Julio
                  </div>
                </div>

                <div className="text-right text-xs space-y-1 pt-4">
                  <div className="font-sans">
                    <span className="font-semibold text-slate-800">Fecha: </span>
                    <span className="text-slate-800">{formatDateSpanish(order.issueDate)}</span>
                  </div>
                  <div className="font-sans">
                    <span className="font-semibold text-slate-800">Nº de orden: </span>
                    <span className="font-bold text-slate-900 font-mono">{order.folio}</span>
                  </div>
                </div>
              </div>

              {/* Title Centered & Underlined */}
              <div className="text-center pt-2 pb-2">
                <h1 className="text-lg font-bold text-slate-950 uppercase tracking-wide inline-block border-b-2 border-slate-900 pb-0.5">
                  ORDEN DE COMPRA
                </h1>
              </div>

              {/* Two Column Grid: DATOS DEL PROVEEDOR vs DATOS DEL CLIENTE */}
              <div className="border border-slate-300 rounded-xs overflow-hidden text-xs">
                <div className="grid grid-cols-2 divide-x divide-slate-300">
                  {/* Left Column: PROVEEDOR */}
                  <div>
                    <div className="bg-slate-200/90 text-slate-800 font-bold px-3 py-1.5 text-center uppercase text-[11px] border-b border-slate-300">
                      DATOS DEL PROVEEDOR
                    </div>
                    <div className="p-3 space-y-2 leading-snug">
                      <div>
                        <span className="font-bold block text-slate-900">Razón Social:</span>
                        <span className="text-slate-800 uppercase font-medium">{order.supplierName}</span>
                      </div>
                      <div>
                        <span className="font-bold block text-slate-900">RUC:</span>
                        <span className="font-mono text-slate-800">{order.supplierTaxId.replace(/[^0-9]/g, '') || order.supplierTaxId}</span>
                      </div>
                      <div>
                        <span className="font-bold block text-slate-900">Dirección:</span>
                        <span className="text-slate-700 uppercase">{order.supplierAddress || '-'}</span>
                      </div>
                      <div>
                        <span className="font-bold block text-slate-900">Teléfono:</span>
                        <span className="text-slate-700">{order.supplierPhone || '-'}</span>
                      </div>
                      <div>
                        <span className="font-bold block text-slate-900">Correo Electrónico:</span>
                        <span className="text-slate-700">{order.supplierEmail || '-'}</span>
                      </div>
                    </div>
                  </div>

                  {/* Right Column: CLIENTE */}
                  <div>
                    <div className="bg-slate-200/90 text-slate-800 font-bold px-3 py-1.5 text-center uppercase text-[11px] border-b border-slate-300">
                      DATOS DEL CLIENTE
                    </div>
                    <div className="p-3 space-y-2 leading-snug">
                      <div>
                        <span className="font-bold block text-slate-900">Razón Social:</span>
                        <span className="text-slate-800 font-medium">{companyProfile.name}</span>
                      </div>
                      <div>
                        <span className="font-bold block text-slate-900">RUC:</span>
                        <span className="font-mono text-slate-800">{companyProfile.taxId.replace(/[^0-9]/g, '') || companyProfile.taxId}</span>
                      </div>
                      <div>
                        <span className="font-bold block text-slate-900">Dirección:</span>
                        <span className="text-slate-700">{companyProfile.address} – {companyProfile.city.split(',')[0]}</span>
                      </div>
                      <div>
                        <span className="font-bold block text-slate-900">Teléfono:</span>
                        <span className="text-slate-700">{companyProfile.phone}</span>
                      </div>
                      <div>
                        <span className="font-bold block text-slate-900">Correo Electrónico:</span>
                        <span className="text-slate-700 font-medium">{companyProfile.email}</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Cordial greeting with watermark */}
              <div className="relative py-4 my-2 text-center text-xs leading-relaxed text-slate-800">
                {/* Background faint watermark */}
                <div className="absolute inset-0 flex items-center justify-center opacity-10 pointer-events-none select-none">
                  <span className="text-5xl font-black font-serif italic text-red-600 tracking-wider">
                    MOLINO Don Julio
                  </span>
                </div>
                <p className="relative z-10 px-4">
                  Por medio de la presente es grato dirigirnos a usted a fin de expresarle nuestro cordial saludo y a la vez hacerle llegar nuestra orden de compra.
                </p>
              </div>

              {/* Items Table with exact columns from user model */}
              <div className="border border-slate-300 rounded-xs overflow-hidden text-xs">
                <table className="w-full text-left">
                  <thead>
                    <tr className="bg-slate-300/80 text-slate-800 font-bold border-b border-slate-300 text-[11px]">
                      <th className="py-2 px-3 text-center w-24">CANTIDAD</th>
                      <th className="py-2 px-3 text-center w-28">UNIDAD DE MEDIDA</th>
                      <th className="py-2 px-3">DESCRIPCION</th>
                      <th className="py-2 px-3 text-right w-40">VALOR CON IGV (SOLES)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {order.items.map((item) => (
                      <tr key={item.id}>
                        <td className="py-2.5 px-3 text-center font-mono font-medium">{item.quantity}</td>
                        <td className="py-2.5 px-3 text-center uppercase font-medium text-slate-700">{item.unit || 'UNID'}</td>
                        <td className="py-2.5 px-3 uppercase font-medium text-slate-900">{item.description}</td>
                        <td className="py-2.5 px-3 text-right font-mono font-bold text-slate-950 tabular-nums">
                          {item.total.toFixed(2)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot>
                    <tr className="bg-slate-200 font-bold border-t border-slate-300 text-xs text-slate-900">
                      <td colSpan={3} className="py-2 px-3 text-right uppercase tracking-wider">
                        TOTAL
                      </td>
                      <td className="py-2 px-3 text-right font-mono text-slate-950 tabular-nums">
                        {order.totalAmount.toFixed(2)}
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </div>

              {/* Reference to original supplier invoice if provided */}
              {order.invoiceNumber && (
                <div className="text-[11px] text-slate-500 pt-1 flex justify-between items-center border-t border-slate-100">
                  <span>Factura de Referencia Proveedor: <strong className="text-slate-800 font-mono">{order.invoiceNumber}</strong></span>
                  <span>Condición: <strong>{order.paymentCondition || 'Contado'}</strong></span>
                </div>
              )}

              {/* Exact Signature Block */}
              <div className="pt-16 pb-8 text-center flex flex-col items-center justify-center">
                <div className="text-xs font-bold text-slate-900 tracking-wide uppercase">
                  MOLINO DON JULIO S.A.C.
                </div>

                {/* Signature facsimile */}
                <div className="h-14 flex items-center justify-center my-1 select-none">
                  <svg width="180" height="48" viewBox="0 0 180 48" fill="none" className="stroke-indigo-900">
                    <path
                      d="M15 32 C30 10, 45 42, 60 18 C75 35, 90 12, 110 28 C125 15, 140 38, 165 20"
                      strokeWidth="1.8"
                      strokeLinecap="round"
                    />
                    <path
                      d="M25 38 C60 38, 110 38, 155 37"
                      strokeWidth="1.2"
                    />
                  </svg>
                </div>

                <div className="w-64 border-t border-dotted border-slate-400 pt-1 text-center">
                  <div className="font-bold text-xs text-slate-900 font-serif italic">
                    {order.approver || companyProfile.legalRepresentative}
                  </div>
                  <div className="text-[10px] uppercase font-bold text-slate-600 tracking-wider">
                    GERENTE GENERAL
                  </div>
                </div>
              </div>

              {/* Attached Invoice Photo preview block if available */}
              {order.invoicePhotoUrl && (
                <div className="mt-8 pt-4 border-t border-slate-200 bg-slate-50 p-4 rounded-xl space-y-2 text-xs">
                  <div className="flex items-center justify-between font-bold text-slate-800 text-[11px] uppercase">
                    <span>Soporte Digital Adjunto: Factura {order.invoiceNumber || ''}</span>
                    <span className="text-[10px] text-emerald-700 font-normal">Verificada con IA</span>
                  </div>
                  <div className="flex items-center gap-4">
                    <div className="w-24 h-28 border border-slate-300 rounded overflow-hidden bg-white shrink-0">
                      <img
                        src={order.invoicePhotoUrl}
                        alt="Factura original escaneada"
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="text-slate-600 text-[11px] space-y-1">
                      <p>
                        Esta orden de compra fue generada a partir de la fotografía de la factura física recibida de <strong>{order.supplierName}</strong>.
                      </p>
                      <p className="text-slate-400 font-mono">
                        R.U.C. {order.supplierTaxId} · Total: {formatCurrency(order.totalAmount, order.currency)}
                      </p>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Comprobante de Pago format */}
          {!isOrder && voucher && (
            <div className="max-w-3xl mx-auto space-y-6 text-xs text-slate-800">
              {/* Header */}
              <div className="flex justify-between items-start border-b border-slate-200 pb-4">
                <div>
                  <div className="text-xl font-black text-red-600">MOLINO</div>
                  <div className="text-2xl font-bold italic text-red-600 -mt-1 font-serif">Don Julio S.A.C.</div>
                  <div className="text-xs text-slate-500 font-mono mt-1">{companyProfile.taxId}</div>
                  <div className="text-[11px] text-slate-500">{companyProfile.address} · {companyProfile.city}</div>
                </div>

                <div className="text-right border border-slate-200 rounded-lg p-3 bg-slate-50/70 w-64">
                  <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wide">COMPROBANTE DE PAGO</div>
                  <div className="text-lg font-mono font-bold text-emerald-950 mt-0.5">{voucher.folio}</div>
                  <div className="text-xs text-slate-600 mt-1">
                    Fecha: <span className="font-mono text-slate-900">{formatDateSpanish(voucher.paymentDate)}</span>
                  </div>
                  {voucher.relatedPurchaseOrderFolio && (
                    <div className="text-xs text-indigo-700 font-medium">
                      OC: <span className="font-mono">{voucher.relatedPurchaseOrderFolio}</span>
                    </div>
                  )}
                </div>
              </div>

              {/* Beneficiary & Payment Details */}
              <div className="grid grid-cols-2 gap-4 border border-slate-200 rounded-lg p-4 bg-slate-50/40 text-xs">
                <div className="space-y-1">
                  <span className="font-bold text-slate-700 uppercase block text-[10px]">Beneficiario</span>
                  <div className="font-bold text-slate-900 text-sm">{voucher.supplierName}</div>
                  <div className="font-mono text-slate-600">{voucher.supplierTaxId}</div>
                </div>
                <div className="space-y-1">
                  <span className="font-bold text-slate-700 uppercase block text-[10px]">Datos de Desembolso</span>
                  <div>Método: <strong className="uppercase">{voucher.paymentMethod}</strong></div>
                  <div>Banco / Origen: <strong className="font-mono">{voucher.bankOrigin}</strong></div>
                  <div>Ref. Transacción: <strong className="font-mono">{voucher.transactionReference}</strong></div>
                </div>
              </div>

              {/* Concept */}
              <div className="border border-slate-200 rounded-lg p-4 space-y-2">
                <div className="font-bold text-slate-800 uppercase text-[11px]">Concepto del Pago</div>
                <p className="text-slate-800 leading-relaxed bg-slate-50 p-2.5 rounded border border-slate-200">
                  {voucher.concept}
                </p>
              </div>

              {/* Total Box */}
              <div className="flex justify-end">
                <div className="w-72 border border-slate-200 rounded-lg p-3 bg-slate-50 space-y-1.5 text-xs">
                  <div className="flex justify-between text-slate-600">
                    <span>Monto Bruto:</span>
                    <span className="font-mono tabular-nums font-medium">{formatCurrency(voucher.grossAmount, voucher.currency)}</span>
                  </div>
                  <div className="border-t border-slate-300 pt-1.5 flex justify-between font-bold text-slate-900 text-sm">
                    <span className="text-emerald-950">TOTAL CANCELADO:</span>
                    <span className="font-mono tabular-nums text-emerald-800">
                      {formatCurrency(voucher.netPaidAmount, voucher.currency)}
                    </span>
                  </div>
                </div>
              </div>

              {/* Signatures */}
              <div className="mt-12 pt-6 border-t border-slate-200 grid grid-cols-2 gap-6 text-center text-xs">
                <div className="space-y-1">
                  <div className="h-12 flex items-end justify-center pb-2">
                    <span className="font-serif italic text-slate-700 text-sm">{voucher.preparedBy}</span>
                  </div>
                  <div className="border-t border-slate-300 pt-1">
                    <p className="font-semibold text-slate-900">{voucher.preparedBy}</p>
                    <p className="text-[10px] text-slate-500">Tesorería / Pagaduría</p>
                  </div>
                </div>

                <div className="space-y-1">
                  <div className="h-12 flex items-end justify-center pb-2">
                    <span className="font-serif italic text-slate-700 text-sm">{voucher.approvedBy}</span>
                  </div>
                  <div className="border-t border-slate-300 pt-1">
                    <p className="font-semibold text-slate-900">{voucher.approvedBy}</p>
                    <p className="text-[10px] text-slate-500">Gerencia General</p>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
