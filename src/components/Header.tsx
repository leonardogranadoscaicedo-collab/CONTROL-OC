import React from 'react';
import { NavigationTab } from './Sidebar';
import { CompanyProfile } from '../types';
import { ShoppingCart, Receipt, Plus, Settings, FolderKanban, Camera, Sparkles } from 'lucide-react';

interface HeaderProps {
  currentTab: NavigationTab;
  onNavigate: (tab: NavigationTab) => void;
  companyProfile: CompanyProfile;
  currency: string;
  onCurrencyChange: (c: string) => void;
  onNewOrder: () => void;
  onNewVoucher: () => void;
  onOpenSettings: () => void;
  onOpenScanner?: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  currentTab,
  onNavigate,
  companyProfile,
  currency,
  onCurrencyChange,
  onNewOrder,
  onNewVoucher,
  onOpenSettings,
  onOpenScanner,
}) => {
  const getTabTitle = (tab: NavigationTab) => {
    switch (tab) {
      case 'dashboard':
        return 'Vista General';
      case 'areas':
        return 'Control de Compras por Área';
      case 'orders':
        return 'Órdenes de Compra';
      case 'vouchers':
        return 'Comprobantes de Pago';
      case 'organizer':
        return 'Organizador Documental';
      case 'suppliers':
        return 'Directorio de Proveedores';
      default:
        return 'DocuCompras';
    }
  };

  return (
    <header className="h-16 bg-white border-b border-slate-200 px-6 flex items-center justify-between gap-8 shrink-0 no-print">
      {/* Zone 1: Breadcrumb wordmark */}
      <div className="flex items-center gap-2 text-sm whitespace-nowrap shrink-0">
        <span className="font-bold text-slate-900 tracking-tight">DocuCompras</span>
        <span className="text-slate-400">/</span>
        <span className="font-medium text-slate-600">{getTabTitle(currentTab)}</span>
      </div>

      {/* Zone 2: 4-5 clean single-line nav links */}
      <nav className="hidden lg:flex items-center gap-6 text-xs font-medium text-slate-600">
        <button
          onClick={() => onNavigate('dashboard')}
          className={`transition-colors whitespace-nowrap shrink-0 hover:text-slate-900 cursor-pointer ${
            currentTab === 'dashboard' ? 'text-indigo-600 font-semibold' : ''
          }`}
        >
          Métricas
        </button>
        <button
          onClick={() => onNavigate('areas')}
          className={`transition-colors whitespace-nowrap shrink-0 hover:text-slate-900 cursor-pointer ${
            currentTab === 'areas' ? 'text-indigo-600 font-semibold' : ''
          }`}
        >
          Presupuesto por Área
        </button>
        <button
          onClick={() => onNavigate('orders')}
          className={`transition-colors whitespace-nowrap shrink-0 hover:text-slate-900 cursor-pointer ${
            currentTab === 'orders' ? 'text-indigo-600 font-semibold' : ''
          }`}
        >
          Órdenes de Compra
        </button>
        <button
          onClick={() => onNavigate('vouchers')}
          className={`transition-colors whitespace-nowrap shrink-0 hover:text-slate-900 cursor-pointer ${
            currentTab === 'vouchers' ? 'text-indigo-600 font-semibold' : ''
          }`}
        >
          Comprobantes
        </button>
        <button
          onClick={() => onNavigate('organizer')}
          className={`transition-colors whitespace-nowrap shrink-0 hover:text-slate-900 cursor-pointer ${
            currentTab === 'organizer' ? 'text-indigo-600 font-semibold' : ''
          }`}
        >
          Archivo
        </button>
      </nav>

      {/* Zone 3: Currency selector and 1 primary action */}
      <div className="flex items-center gap-3 shrink-0">
        {/* Currency Switcher */}
        <select
          value={currency}
          onChange={(e) => onCurrencyChange(e.target.value)}
          className="text-xs px-2.5 py-1.5 border border-slate-300 rounded-lg text-slate-700 bg-white hover:border-slate-400 transition-colors cursor-pointer font-mono font-medium"
          title="Cambiar moneda de visualización"
        >
          <option value="PEN">PEN (S/.)</option>
          <option value="USD">USD ($)</option>
          <option value="COP">COP ($)</option>
          <option value="MXN">MXN ($)</option>
          <option value="EUR">EUR (€)</option>
        </select>

        {/* Primary Action Buttons */}
        {onOpenScanner && (
          <button
            onClick={onOpenScanner}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 rounded-lg transition-colors whitespace-nowrap shrink-0 shadow-xs cursor-pointer"
            title="Tomar foto a la factura para generar la Orden de Compra automáticamente"
          >
            <Camera className="w-3.5 h-3.5 text-indigo-600" />
            <span className="hidden sm:inline">Escanear Factura</span>
            <span className="sm:hidden">Escanear</span>
          </button>
        )}
        <button
          onClick={onNewOrder}
          className="flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-500 rounded-lg transition-colors whitespace-nowrap shrink-0 shadow-xs cursor-pointer"
        >
          <ShoppingCart className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Nueva Orden</span>
          <span className="sm:hidden">+ OC</span>
        </button>
      </div>
    </header>
  );
};
