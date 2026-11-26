import React, { useState } from 'react';
import { Supplier, PurchaseOrder, Voucher } from '../types';
import { formatCurrency } from '../data/initialData';
import { Users, Plus, Search, Mail, Phone, MapPin, Building, CreditCard, ShoppingBag, Edit2, Trash2 } from 'lucide-react';

interface SuppliersViewProps {
  suppliers: Supplier[];
  purchaseOrders: PurchaseOrder[];
  vouchers: Voucher[];
  currency: string;
  onSaveSupplier: (supplier: Supplier) => void;
  onDeleteSupplier: (id: string) => void;
  onNewOrderForSupplier: (supplierId: string) => void;
}

export const SuppliersView: React.FC<SuppliersViewProps> = ({
  suppliers,
  purchaseOrders,
  vouchers,
  currency,
  onSaveSupplier,
  onDeleteSupplier,
  onNewOrderForSupplier,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingSupplier, setEditingSupplier] = useState<Supplier | null>(null);

  const filteredSuppliers = suppliers.filter(
    (s) =>
      s.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      s.taxId.toLowerCase().includes(searchTerm.toLowerCase()) ||
      s.contactPerson.toLowerCase().includes(searchTerm.toLowerCase()) ||
      s.city.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleOpenModal = (sup: Supplier | null) => {
    if (sup) {
      setEditingSupplier(sup);
    } else {
      setEditingSupplier({
        id: `sup-${Date.now()}`,
        name: '',
        taxId: 'NIT ',
        contactPerson: '',
        phone: '',
        email: '',
        address: '',
        city: 'Bogotá',
        bankName: 'Bancolombia',
        bankAccountType: 'Cuenta Corriente',
        bankAccountNumber: ''
      });
    }
    setIsModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingSupplier || !editingSupplier.name.trim()) return;
    onSaveSupplier(editingSupplier);
    setIsModalOpen(false);
  };

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight">
            Directorio de Proveedores y Terceros
          </h1>
          <p className="text-xs text-slate-500">
            Administre la base de datos de proveedores homologados, información tributaria y cuentas bancarias.
          </p>
        </div>

        <button
          onClick={() => handleOpenModal(null)}
          className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-indigo-600 rounded-lg hover:bg-indigo-500 transition-colors cursor-pointer shadow-xs"
        >
          <Plus className="w-4 h-4" />
          Registrar Proveedor
        </button>
      </div>

      {/* Search */}
      <div className="relative max-w-md">
        <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
        <input
          type="text"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          placeholder="Buscar por razón social, NIT/RUT o contacto..."
          className="w-full pl-9 pr-3 py-2 text-xs border border-slate-300 rounded-lg bg-white focus:outline-hidden focus:ring-2 focus:ring-indigo-500 text-slate-800"
        />
      </div>

      {/* Grid of Suppliers */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredSuppliers.map((supplier) => {
          const supOrders = purchaseOrders.filter((o) => o.supplierId === supplier.id);
          const totalOrdered = supOrders.reduce((sum, o) => sum + o.totalAmount, 0);

          return (
            <div
              key={supplier.id}
              className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs hover:border-slate-300 transition-colors flex flex-col justify-between space-y-4"
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="font-bold text-slate-900 text-sm leading-snug">
                      {supplier.name}
                    </h3>
                    <p className="text-xs font-mono text-slate-500 mt-0.5">{supplier.taxId}</p>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => handleOpenModal(supplier)}
                      className="p-1 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded"
                      title="Editar"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => {
                        if (confirm(`¿Eliminar proveedor ${supplier.name}?`)) {
                          onDeleteSupplier(supplier.id);
                        }
                      }}
                      className="p-1 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded"
                      title="Eliminar"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <div className="space-y-1.5 text-xs text-slate-600">
                  <div className="flex items-center gap-2">
                    <Users className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <span className="truncate">{supplier.contactPerson || 'Contacto comercial'}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Phone className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <span>{supplier.phone || 'Sin teléfono'}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Mail className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <span className="truncate">{supplier.email || 'Sin correo'}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <span className="truncate">{supplier.address}, {supplier.city}</span>
                  </div>
                </div>

                {supplier.bankName && (
                  <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-100 text-[11px] text-slate-600 space-y-0.5">
                    <div className="font-semibold text-slate-700 flex items-center gap-1.5">
                      <CreditCard className="w-3 h-3 text-slate-500" />
                      Datos Bancarios
                    </div>
                    <div>{supplier.bankName} - {supplier.bankAccountType}</div>
                    <div className="font-mono text-slate-800">{supplier.bankAccountNumber}</div>
                  </div>
                )}
              </div>

              <div className="border-t border-slate-100 pt-3 flex items-center justify-between text-xs">
                <div>
                  <span className="text-[10px] text-slate-400 block uppercase">Total Comprado</span>
                  <span className="font-mono font-bold text-slate-900 tabular-nums">
                    {formatCurrency(totalOrdered, currency)}
                  </span>
                </div>
                <button
                  onClick={() => onNewOrderForSupplier(supplier.id)}
                  className="px-2.5 py-1 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-semibold rounded text-xs transition-colors cursor-pointer"
                >
                  + Orden de Compra
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Add / Edit Supplier Modal */}
      {isModalOpen && editingSupplier && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-lg p-6 space-y-4">
            <h2 className="text-base font-bold text-slate-900 border-b border-slate-100 pb-3">
              {suppliers.some((s) => s.id === editingSupplier.id) ? 'Editar Proveedor' : 'Nuevo Proveedor'}
            </h2>

            <form onSubmit={handleSave} className="space-y-3 text-xs">
              <div>
                <label className="block text-slate-700 font-medium mb-1">Razón Social / Nombre Comercial</label>
                <input
                  type="text"
                  value={editingSupplier.name}
                  onChange={(e) => setEditingSupplier({ ...editingSupplier, name: e.target.value })}
                  placeholder="Ej: Suministros Industriales S.A.S."
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 font-medium mb-1">Identificación Fiscal (NIT / RUT / RFC)</label>
                  <input
                    type="text"
                    value={editingSupplier.taxId}
                    onChange={(e) => setEditingSupplier({ ...editingSupplier, taxId: e.target.value })}
                    placeholder="NIT 900.000.000-0"
                    className="w-full px-3 py-2 font-mono border border-slate-300 rounded-lg text-xs"
                    required
                  />
                </div>
                <div>
                  <label className="block text-slate-700 font-medium mb-1">Persona de Contacto</label>
                  <input
                    type="text"
                    value={editingSupplier.contactPerson}
                    onChange={(e) => setEditingSupplier({ ...editingSupplier, contactPerson: e.target.value })}
                    placeholder="Ej: Carlos Silva"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 font-medium mb-1">Teléfono</label>
                  <input
                    type="text"
                    value={editingSupplier.phone}
                    onChange={(e) => setEditingSupplier({ ...editingSupplier, phone: e.target.value })}
                    placeholder="+57 300 000 0000"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 font-medium mb-1">Correo Electrónico</label>
                  <input
                    type="email"
                    value={editingSupplier.email}
                    onChange={(e) => setEditingSupplier({ ...editingSupplier, email: e.target.value })}
                    placeholder="facturacion@proveedor.com"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 font-medium mb-1">Dirección</label>
                  <input
                    type="text"
                    value={editingSupplier.address}
                    onChange={(e) => setEditingSupplier({ ...editingSupplier, address: e.target.value })}
                    placeholder="Calle 100 # 15-20"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 font-medium mb-1">Ciudad</label>
                  <input
                    type="text"
                    value={editingSupplier.city}
                    onChange={(e) => setEditingSupplier({ ...editingSupplier, city: e.target.value })}
                    placeholder="Bogotá"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs"
                  />
                </div>
              </div>

              {/* Bank Details */}
              <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg space-y-2">
                <div className="font-semibold text-slate-800 text-[11px] uppercase">Datos Bancarios para Pagos</div>
                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <label className="block text-slate-500 text-[10px] mb-0.5">Banco</label>
                    <input
                      type="text"
                      value={editingSupplier.bankName}
                      onChange={(e) => setEditingSupplier({ ...editingSupplier, bankName: e.target.value })}
                      placeholder="Bancolombia"
                      className="w-full px-2 py-1.5 border border-slate-300 rounded text-xs bg-white"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-500 text-[10px] mb-0.5">Tipo Cuenta</label>
                    <input
                      type="text"
                      value={editingSupplier.bankAccountType}
                      onChange={(e) => setEditingSupplier({ ...editingSupplier, bankAccountType: e.target.value })}
                      placeholder="Corriente / Ahorros"
                      className="w-full px-2 py-1.5 border border-slate-300 rounded text-xs bg-white"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-500 text-[10px] mb-0.5">N° Cuenta</label>
                    <input
                      type="text"
                      value={editingSupplier.bankAccountNumber}
                      onChange={(e) => setEditingSupplier({ ...editingSupplier, bankAccountNumber: e.target.value })}
                      placeholder="031-000000-00"
                      className="w-full px-2 py-1.5 font-mono border border-slate-300 rounded text-xs bg-white"
                    />
                  </div>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-3 py-1.5 border border-slate-300 rounded-lg text-slate-700 font-medium cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg font-medium cursor-pointer"
                >
                  Guardar Proveedor
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
