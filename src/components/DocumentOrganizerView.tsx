import React, { useState, useMemo } from 'react';
import { GeneralDocument, PurchaseOrder, Voucher, Area, DocumentType, DocumentStatus } from '../types';
import { formatCurrency } from '../data/initialData';
import { Search, Filter, Plus, FileText, Download, Printer, Eye, Tag, Trash2, CheckCircle2, ArrowUpDown, UploadCloud, FileCheck, Layers } from 'lucide-react';

interface DocumentOrganizerViewProps {
  documents: GeneralDocument[];
  purchaseOrders: PurchaseOrder[];
  vouchers: Voucher[];
  areas: Area[];
  currency: string;
  onOpenOrder: (order: PurchaseOrder) => void;
  onOpenVoucher: (voucher: Voucher) => void;
  onNewOrder: () => void;
  onNewVoucher: () => void;
  onRegisterExternalDoc: (doc: GeneralDocument) => void;
  onDeleteDoc: (docId: string) => void;
  onExportBackup: () => void;
  onImportBackup: (file: File) => void;
}

export const DocumentOrganizerView: React.FC<DocumentOrganizerViewProps> = ({
  documents,
  purchaseOrders,
  vouchers,
  areas,
  currency,
  onOpenOrder,
  onOpenVoucher,
  onNewOrder,
  onNewVoucher,
  onRegisterExternalDoc,
  onDeleteDoc,
  onExportBackup,
  onImportBackup,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedType, setSelectedType] = useState<string>('all');
  const [selectedArea, setSelectedArea] = useState<string>('all');
  const [selectedStatus, setSelectedStatus] = useState<string>('all');
  const [selectedTag, setSelectedTag] = useState<string>('all');

  // Modal to register external document
  const [isRegisterModalOpen, setIsRegisterModalOpen] = useState(false);
  const [newDocData, setNewDocData] = useState<Partial<GeneralDocument>>({
    docType: 'factura_proveedor',
    areaId: areas[0]?.id || '',
    amount: 0,
    status: 'aprobado',
    tags: ['Factura'],
    title: '',
    supplierName: '',
    notes: '',
    fileAttachmentName: ''
  });

  // Extract all unique tags
  const allTags = useMemo(() => {
    const tagsSet = new Set<string>();
    documents.forEach((d) => {
      d.tags?.forEach((t) => tagsSet.add(t));
    });
    return Array.from(tagsSet);
  }, [documents]);

  // Filtered documents
  const filteredDocs = useMemo(() => {
    return documents.filter((doc) => {
      // Search term in folio, title, supplier, notes
      const matchSearch =
        !searchTerm.trim() ||
        doc.folio.toLowerCase().includes(searchTerm.toLowerCase()) ||
        doc.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
        doc.supplierName.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (doc.notes && doc.notes.toLowerCase().includes(searchTerm.toLowerCase()));

      const matchType = selectedType === 'all' || doc.docType === selectedType;
      const matchArea = selectedArea === 'all' || doc.areaId === selectedArea;
      const matchStatus = selectedStatus === 'all' || doc.status === selectedStatus;
      const matchTag = selectedTag === 'all' || (doc.tags && doc.tags.includes(selectedTag));

      return matchSearch && matchType && matchArea && matchStatus && matchTag;
    });
  }, [documents, searchTerm, selectedType, selectedArea, selectedStatus, selectedTag]);

  // Handle clicking on a document to view
  const handleViewDocument = (doc: GeneralDocument) => {
    if (doc.referenceType === 'purchase_order' && doc.referenceId) {
      const order = purchaseOrders.find((o) => o.id === doc.referenceId || o.folio === doc.folio);
      if (order) {
        onOpenOrder(order);
        return;
      }
    }

    if (doc.referenceType === 'voucher' && doc.referenceId) {
      const voucher = vouchers.find((v) => v.id === doc.referenceId || v.folio === doc.folio);
      if (voucher) {
        onOpenVoucher(voucher);
        return;
      }
    }

    // Fallback: check if an order matches the folio
    const orderMatch = purchaseOrders.find((o) => o.folio === doc.folio);
    if (orderMatch) {
      onOpenOrder(orderMatch);
      return;
    }

    const voucherMatch = vouchers.find((v) => v.folio === doc.folio);
    if (voucherMatch) {
      onOpenVoucher(voucherMatch);
      return;
    }

    alert(`Detalle del documento registrado:
Folio: ${doc.folio}
Título: ${doc.title}
Tipo: ${doc.docType}
Área: ${doc.areaName}
Tercero: ${doc.supplierName}
Monto: ${formatCurrency(doc.amount, doc.currency)}
Notas: ${doc.notes || 'Sin notas adicionales'}`);
  };

  const getDocTypeBadge = (type: DocumentType) => {
    switch (type) {
      case 'orden_compra':
        return { label: 'Orden de Compra', color: 'bg-indigo-50 text-indigo-700 border-indigo-200' };
      case 'comprobante_pago':
        return { label: 'Comprobante de Pago', color: 'bg-emerald-50 text-emerald-700 border-emerald-200' };
      case 'factura_proveedor':
        return { label: 'Factura Externa', color: 'bg-purple-50 text-purple-700 border-purple-200' };
      case 'solicitud_compra':
        return { label: 'Solicitud Compra', color: 'bg-blue-50 text-blue-700 border-blue-200' };
      case 'contrato':
        return { label: 'Contrato', color: 'bg-amber-50 text-amber-700 border-amber-200' };
      default:
        return { label: 'Documento', color: 'bg-slate-50 text-slate-700 border-slate-200' };
    }
  };

  const getStatusBadge = (status: DocumentStatus) => {
    switch (status) {
      case 'pagado':
        return 'text-emerald-700 bg-emerald-50 border-emerald-200';
      case 'aprobado':
        return 'text-blue-700 bg-blue-50 border-blue-200';
      case 'pendiente':
        return 'text-amber-700 bg-amber-50 border-amber-200';
      case 'borrador':
        return 'text-slate-600 bg-slate-100 border-slate-300';
      case 'anulado':
        return 'text-rose-700 bg-rose-50 border-rose-200';
      default:
        return 'text-slate-600 bg-slate-100 border-slate-300';
    }
  };

  const handleCreateExternalDoc = (e: React.FormEvent) => {
    e.preventDefault();
    const area = areas.find((a) => a.id === newDocData.areaId) || areas[0];
    const doc: GeneralDocument = {
      id: `doc-${Date.now()}`,
      folio: newDocData.folio || `DOC-${Math.floor(1000 + Math.random() * 9000)}`,
      title: newDocData.title || 'Documento soporte',
      docType: (newDocData.docType as DocumentType) || 'factura_proveedor',
      areaId: area.id,
      areaName: area.name,
      supplierName: newDocData.supplierName || 'Proveedor no especificado',
      issueDate: new Date().toISOString().split('T')[0],
      amount: Number(newDocData.amount) || 0,
      currency,
      status: (newDocData.status as DocumentStatus) || 'aprobado',
      tags: typeof newDocData.tags === 'string' ? (newDocData.tags as string).split(',').map((t) => t.trim()) : newDocData.tags || [],
      notes: newDocData.notes || '',
      fileAttachmentName: newDocData.fileAttachmentName || 'archivo_adjunto.pdf',
      createdAt: new Date().toISOString()
    };

    onRegisterExternalDoc(doc);
    setIsRegisterModalOpen(false);
  };

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight">
            Organizador y Archivo Documental
          </h1>
          <p className="text-xs text-slate-500">
            Repositorio centralizado de Órdenes de Compra, Comprobantes de Pago, Facturas radicadas y Soportes contables.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setIsRegisterModalOpen(true)}
            className="flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors cursor-pointer shadow-xs"
          >
            <UploadCloud className="w-4 h-4 text-slate-500" />
            Radicar Factura / Doc
          </button>
          <button
            onClick={onNewVoucher}
            className="flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-lg hover:bg-emerald-100 transition-colors cursor-pointer shadow-xs"
          >
            <Plus className="w-4 h-4" />
            Nuevo Comprobante
          </button>
          <button
            onClick={onNewOrder}
            className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-indigo-600 rounded-lg hover:bg-indigo-500 transition-colors cursor-pointer shadow-xs"
          >
            <Plus className="w-4 h-4" />
            Nueva Orden de Compra
          </button>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs space-y-3">
        <div className="flex flex-col md:flex-row items-stretch md:items-center gap-3">
          {/* Search Input */}
          <div className="relative flex-1">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Buscar por folio (OC-2026-..., CP-...), descripción, proveedor o palabras clave..."
              className="w-full pl-9 pr-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-indigo-500 text-slate-800"
            />
          </div>

          {/* Quick Clear */}
          {(searchTerm || selectedType !== 'all' || selectedArea !== 'all' || selectedStatus !== 'all' || selectedTag !== 'all') && (
            <button
              onClick={() => {
                setSearchTerm('');
                setSelectedType('all');
                setSelectedArea('all');
                setSelectedStatus('all');
                setSelectedTag('all');
              }}
              className="text-xs text-indigo-600 hover:text-indigo-800 font-semibold px-2 py-1"
            >
              Limpiar Filtros
            </button>
          )}
        </div>

        {/* Dropdown Filters Row */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2 border-t border-slate-100 text-xs">
          <div>
            <label className="block text-[11px] font-medium text-slate-500 mb-1">Tipo Documento</label>
            <select
              value={selectedType}
              onChange={(e) => setSelectedType(e.target.value)}
              className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg text-slate-700 bg-white"
            >
              <option value="all">Todos los Tipos</option>
              <option value="orden_compra">Órdenes de Compra</option>
              <option value="comprobante_pago">Comprobantes de Pago</option>
              <option value="factura_proveedor">Facturas de Proveedor</option>
              <option value="solicitud_compra">Solicitudes de Compra</option>
              <option value="contrato">Contratos</option>
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-medium text-slate-500 mb-1">Área / Depto</label>
            <select
              value={selectedArea}
              onChange={(e) => setSelectedArea(e.target.value)}
              className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg text-slate-700 bg-white"
            >
              <option value="all">Todas las Áreas</option>
              {areas.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name} ({a.code})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-medium text-slate-500 mb-1">Estado</label>
            <select
              value={selectedStatus}
              onChange={(e) => setSelectedStatus(e.target.value)}
              className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg text-slate-700 bg-white"
            >
              <option value="all">Todos los Estados</option>
              <option value="borrador">Borrador</option>
              <option value="pendiente">Pendiente</option>
              <option value="aprobado">Aprobado</option>
              <option value="pagado">Pagado</option>
              <option value="anulado">Anulado</option>
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-medium text-slate-500 mb-1">Etiqueta</label>
            <select
              value={selectedTag}
              onChange={(e) => setSelectedTag(e.target.value)}
              className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg text-slate-700 bg-white"
            >
              <option value="all">Todas las Etiquetas</option>
              {allTags.map((t) => (
                <option key={t} value={t}>
                  #{t}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Documents Table List */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-xs">
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-200 bg-slate-50/50 text-xs">
          <div className="font-semibold text-slate-700">
            Documentos Encontrados ({filteredDocs.length})
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={onExportBackup}
              className="flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-indigo-600 cursor-pointer"
              title="Descargar respaldo completo en archivo JSON"
            >
              <Download className="w-3.5 h-3.5" />
              Respaldar Datos
            </button>
          </div>
        </div>

        {filteredDocs.length === 0 ? (
          <div className="text-center py-12 px-4 space-y-2">
            <FileText className="w-10 h-10 text-slate-300 mx-auto" />
            <p className="text-sm font-semibold text-slate-700">No se encontraron documentos</p>
            <p className="text-xs text-slate-400 max-w-sm mx-auto">
              Intente ajustar los filtros de búsqueda o cree una nueva orden de compra o comprobante.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="bg-slate-100/70 text-slate-600 font-semibold border-b border-slate-200">
                  <th className="py-3 px-4 w-32">Folio</th>
                  <th className="py-3 px-4">Título / Concepto</th>
                  <th className="py-3 px-4 w-40">Tipo</th>
                  <th className="py-3 px-4">Área Imputada</th>
                  <th className="py-3 px-4">Tercero / Proveedor</th>
                  <th className="py-3 px-4 w-28">Fecha</th>
                  <th className="py-3 px-4 text-right w-32">Monto</th>
                  <th className="py-3 px-4 text-center w-24">Estado</th>
                  <th className="py-3 px-4 text-center w-24">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredDocs.map((doc) => {
                  const typeBadge = getDocTypeBadge(doc.docType);
                  const statusStyle = getStatusBadge(doc.status);

                  return (
                    <tr
                      key={doc.id}
                      className="hover:bg-slate-50/70 transition-colors group cursor-pointer"
                      onClick={() => handleViewDocument(doc)}
                    >
                      {/* Folio */}
                      <td className="py-3 px-4 font-mono font-bold text-indigo-950">
                        {doc.folio}
                      </td>

                      {/* Title & Tags */}
                      <td className="py-3 px-4">
                        <div className="font-semibold text-slate-900 group-hover:text-indigo-600 transition-colors">
                          {doc.title}
                        </div>
                        {doc.tags && doc.tags.length > 0 && (
                          <div className="flex flex-wrap gap-1 mt-1">
                            {doc.tags.map((t) => (
                              <span
                                key={t}
                                className="text-[10px] text-slate-500 bg-slate-100 px-1.5 py-0.2 rounded"
                              >
                                #{t}
                              </span>
                            ))}
                          </div>
                        )}
                      </td>

                      {/* Doc Type */}
                      <td className="py-3 px-4">
                        <span className={`inline-block px-2 py-0.5 rounded text-[11px] font-medium border ${typeBadge.color}`}>
                          {typeBadge.label}
                        </span>
                      </td>

                      {/* Area */}
                      <td className="py-3 px-4 text-slate-700">
                        <span className="font-medium text-slate-800">{doc.areaName}</span>
                      </td>

                      {/* Supplier */}
                      <td className="py-3 px-4 text-slate-600 truncate max-w-xs">
                        {doc.supplierName}
                      </td>

                      {/* Date */}
                      <td className="py-3 px-4 font-mono text-slate-500 whitespace-nowrap">
                        {doc.issueDate}
                      </td>

                      {/* Amount */}
                      <td className="py-3 px-4 text-right font-mono font-bold text-slate-900 tabular-nums">
                        {formatCurrency(doc.amount, doc.currency)}
                      </td>

                      {/* Status */}
                      <td className="py-3 px-4 text-center">
                        <span className={`inline-block px-2 py-0.5 rounded text-[10px] font-bold uppercase border ${statusStyle}`}>
                          {doc.status}
                        </span>
                      </td>

                      {/* Actions */}
                      <td className="py-3 px-4 text-center" onClick={(e) => e.stopPropagation()}>
                        <div className="flex items-center justify-center gap-1.5">
                          <button
                            onClick={() => handleViewDocument(doc)}
                            className="p-1 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded transition-colors"
                            title="Ver e Imprimir Documento"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => {
                              if (confirm(`¿Desea eliminar el registro del documento ${doc.folio}?`)) {
                                onDeleteDoc(doc.id);
                              }
                            }}
                            className="p-1 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded transition-colors"
                            title="Eliminar registro"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal to Register External Document / Invoice */}
      {isRegisterModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-lg p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h2 className="text-base font-bold text-slate-900">
                Radicar Documento Externo / Factura de Proveedor
              </h2>
              <button
                onClick={() => setIsRegisterModalOpen(false)}
                className="text-slate-400 hover:text-slate-700"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleCreateExternalDoc} className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 font-medium mb-1">Folio / Número Factura</label>
                  <input
                    type="text"
                    value={newDocData.folio || ''}
                    onChange={(e) => setNewDocData({ ...newDocData, folio: e.target.value })}
                    placeholder="Ej: FE-9821 o CT-2026"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono text-xs"
                    required
                  />
                </div>
                <div>
                  <label className="block text-slate-700 font-medium mb-1">Tipo de Documento</label>
                  <select
                    value={newDocData.docType}
                    onChange={(e) => setNewDocData({ ...newDocData, docType: e.target.value as any })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs bg-white"
                  >
                    <option value="factura_proveedor">Factura Electrónica de Proveedor</option>
                    <option value="solicitud_compra">Requisición / Solicitud</option>
                    <option value="contrato">Contrato de Prestación de Servicios</option>
                    <option value="otro">Otro Documento Legal / Comercial</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-slate-700 font-medium mb-1">Título / Asunto</label>
                <input
                  type="text"
                  value={newDocData.title || ''}
                  onChange={(e) => setNewDocData({ ...newDocData, title: e.target.value })}
                  placeholder="Ej: Factura de Servicios de Limpieza Febrero"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 font-medium mb-1">Área Imputada</label>
                  <select
                    value={newDocData.areaId}
                    onChange={(e) => setNewDocData({ ...newDocData, areaId: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs bg-white"
                  >
                    {areas.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.name} ({a.code})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-slate-700 font-medium mb-1">Monto Total ({currency})</label>
                  <input
                    type="number"
                    min="0"
                    step="any"
                    value={newDocData.amount || ''}
                    onChange={(e) => setNewDocData({ ...newDocData, amount: Number(e.target.value) })}
                    placeholder="0"
                    className="w-full px-3 py-2 font-mono border border-slate-300 rounded-lg text-xs"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-700 font-medium mb-1">Nombre del Proveedor o Tercero</label>
                <input
                  type="text"
                  value={newDocData.supplierName || ''}
                  onChange={(e) => setNewDocData({ ...newDocData, supplierName: e.target.value })}
                  placeholder="Razón Social del Proveedor"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs"
                  required
                />
              </div>

              <div>
                <label className="block text-slate-700 font-medium mb-1">Etiquetas (separadas por coma)</label>
                <input
                  type="text"
                  value={Array.isArray(newDocData.tags) ? newDocData.tags.join(', ') : newDocData.tags || ''}
                  onChange={(e) => setNewDocData({ ...newDocData, tags: e.target.value as any })}
                  placeholder="Ej: Factura, Urgente, Febrero"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs"
                />
              </div>

              <div>
                <label className="block text-slate-700 font-medium mb-1">Notas Contables / Observaciones</label>
                <textarea
                  value={newDocData.notes || ''}
                  onChange={(e) => setNewDocData({ ...newDocData, notes: e.target.value })}
                  rows={2}
                  placeholder="Observaciones de recepción, cuenta bancaria, etc."
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsRegisterModalOpen(false)}
                  className="px-3 py-1.5 border border-slate-300 rounded-lg text-slate-700 font-medium cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg font-medium cursor-pointer"
                >
                  Radicar y Archivar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
