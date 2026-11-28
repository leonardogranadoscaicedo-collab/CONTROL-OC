import { LayoutDashboard, Building2, ShoppingCart, Receipt, FolderKanban, Users, Settings, Plus, FileText, Camera, Sparkles, LogOut } from 'lucide-react';
import { Area, CompanyProfile, PurchaseOrder, Voucher } from '../types';
import { formatCurrency } from '../data/initialData';

export type NavigationTab = 
  | 'dashboard' 
  | 'areas' 
  | 'orders' 
  | 'vouchers' 
  | 'organizer' 
  | 'suppliers';

interface SidebarProps {
  currentTab: NavigationTab;
  onNavigate: (tab: NavigationTab) => void;
  areas: Area[];
  purchaseOrders: PurchaseOrder[];
  vouchers: Voucher[];
  companyProfile: CompanyProfile;
  currency: string;
  onOpenSettings: () => void;
  onNewOrder: () => void;
  onNewVoucher: () => void;
  onOpenScanner?: () => void;
  userDisplayName?: string;
  userEmail?: string;
  userPhotoUrl?: string;
  onLogout?: () => void;
  isLocalMode?: boolean;
  onConnectGoogle?: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  currentTab,
  onNavigate,
  areas,
  purchaseOrders,
  vouchers,
  companyProfile,
  currency,
  onOpenSettings,
  onNewOrder,
  onNewVoucher,
  onOpenScanner,
  userDisplayName,
  userEmail,
  userPhotoUrl,
  onLogout,
  isLocalMode,
  onConnectGoogle,
}) => {
  // Calculate budget utilization
  const totalBudget = areas.reduce((sum, a) => sum + a.budgetTotal, 0);
  const totalSpent = vouchers
    .filter((v) => v.status !== 'anulado')
    .reduce((sum, v) => sum + (v.grossAmount || 0), 0);
  const totalCommitted = purchaseOrders
    .filter((o) => o.status !== 'anulado' && o.status !== 'pagado')
    .reduce((sum, o) => sum + (o.totalAmount || 0), 0);
  const percentUsed = totalBudget > 0 ? Math.round(((totalSpent + totalCommitted) / totalBudget) * 100) : 0;

  const navItems = [
    {
      id: 'dashboard' as NavigationTab,
      label: 'Vista General & Métricas',
      icon: LayoutDashboard,
      badge: null
    },
    {
      id: 'areas' as NavigationTab,
      label: 'Control por Áreas',
      icon: Building2,
      badge: `${areas.length}`
    },
    {
      id: 'orders' as NavigationTab,
      label: 'Órdenes de Compra (OC)',
      icon: ShoppingCart,
      badge: `${purchaseOrders.length}`
    },
    {
      id: 'vouchers' as NavigationTab,
      label: 'Comprobantes de Pago (CP)',
      icon: Receipt,
      badge: `${vouchers.length}`
    },
    {
      id: 'organizer' as NavigationTab,
      label: 'Organizador Documental',
      icon: FolderKanban,
      badge: null
    },
    {
      id: 'suppliers' as NavigationTab,
      label: 'Directorio de Proveedores',
      icon: Users,
      badge: null
    }
  ];

  return (
    <aside className="w-64 bg-slate-900 text-slate-300 flex flex-col justify-between shrink-0 min-h-screen border-r border-slate-800 no-print">
      {/* Top Brand section */}
      <div>
        <div className="px-6 py-5 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-indigo-600 text-white flex items-center justify-center font-bold text-sm shadow-sm">
              DC
            </div>
            <div>
              <span className="text-base font-bold text-white tracking-tight block">
                DocuCompras
              </span>
              <span className="text-[10px] text-slate-400 font-mono block">
                Control & Documentos
              </span>
            </div>
          </div>
        </div>

        {/* Quick action buttons */}
        <div className="px-4 py-3 space-y-2 border-b border-slate-800/60">
          {onOpenScanner && (
            <button
              onClick={onOpenScanner}
              className="w-full flex items-center justify-center gap-2 py-2 px-3 bg-gradient-to-r from-indigo-600 via-indigo-500 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white text-xs font-bold rounded-lg transition-all shadow-md cursor-pointer whitespace-nowrap"
              title="Tomar foto a una factura física o digital para que la IA genere la Orden de Compra"
            >
              <Camera className="w-3.5 h-3.5" />
              <span>Tomar Foto Factura (IA)</span>
            </button>
          )}
          <button
            onClick={onNewOrder}
            className="w-full flex items-center justify-center gap-2 py-1.5 px-3 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium rounded-lg transition-colors cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5 text-indigo-400" />
            Nueva Orden Manual
          </button>
          <button
            onClick={onNewVoucher}
            className="w-full flex items-center justify-center gap-2 py-1.5 px-3 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium rounded-lg transition-colors cursor-pointer whitespace-nowrap"
          >
            <Receipt className="w-3.5 h-3.5 text-emerald-400" />
            Nuevo Comprobante
          </button>
        </div>

        {/* Navigation Links */}
        <nav className="p-3 space-y-1">
          <div className="px-3 py-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
            Navegación Principal
          </div>
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = currentTab === item.id;

            return (
              <button
                key={item.id}
                onClick={() => onNavigate(item.id)}
                className={`w-full flex items-center justify-between px-3 py-2 text-xs font-medium rounded-lg transition-colors cursor-pointer ${
                  isActive
                    ? 'bg-indigo-600/20 text-white font-semibold border-l-2 border-indigo-500'
                    : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <Icon className={`w-4 h-4 ${isActive ? 'text-indigo-400' : 'text-slate-400'}`} />
                  <span className="truncate">{item.label}</span>
                </div>
                {item.badge && (
                  <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-slate-800 text-slate-300">
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Bottom Budget Health Box & Settings */}
      <div className="p-4 border-t border-slate-800 space-y-3">
        {/* Presupuesto Global Widget */}
        <div className="p-3 bg-slate-800/80 rounded-lg text-xs space-y-2">
          <div className="flex justify-between items-center text-[11px]">
            <span className="text-slate-400">Ejecución Global</span>
            <span className="font-mono font-bold text-slate-200">{percentUsed}%</span>
          </div>
          <div className="w-full bg-slate-700 rounded-full h-1.5 overflow-hidden">
            <div
              className={`h-full ${
                percentUsed > 90 ? 'bg-rose-500' : percentUsed > 70 ? 'bg-amber-400' : 'bg-emerald-500'
              }`}
              style={{ width: `${percentUsed}%` }}
            />
          </div>
          <div className="flex justify-between text-[10px] text-slate-400 pt-0.5">
            <span>Presupuesto:</span>
            <span className="font-mono text-slate-300">{formatCurrency(totalBudget, currency)}</span>
          </div>
        </div>

        {/* Company Settings Button */}
        <button
          onClick={onOpenSettings}
          className="w-full flex items-center gap-2 px-3 py-2 text-xs font-medium text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
        >
          <Settings className="w-4 h-4 text-slate-400" />
          <span className="truncate">Configuración Empresa</span>
        </button>

        {/* Authenticated User & Sign Out or Local Mode Connect */}
        {onLogout ? (
          <div className="pt-2 border-t border-slate-800 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              {userPhotoUrl ? (
                <img
                  src={userPhotoUrl}
                  alt={userDisplayName || 'Usuario'}
                  className="w-7 h-7 rounded-full border border-slate-700 shrink-0"
                  referrerPolicy="no-referrer"
                />
              ) : (
                <div className="w-7 h-7 rounded-full bg-indigo-600/30 text-indigo-300 flex items-center justify-center text-[11px] font-bold shrink-0">
                  {(userDisplayName || userEmail || 'U').charAt(0).toUpperCase()}
                </div>
              )}
              <div className="min-w-0">
                <p className="text-[11px] font-semibold text-slate-200 truncate">
                  {userDisplayName || 'Cuenta Conectada'}
                </p>
                {userEmail && (
                  <p className="text-[10px] text-slate-400 truncate">{userEmail}</p>
                )}
              </div>
            </div>
            <button
              onClick={onLogout}
              className="p-1.5 text-slate-400 hover:text-rose-400 hover:bg-slate-800 rounded-lg transition-colors cursor-pointer shrink-0"
              title="Cerrar sesión"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        ) : isLocalMode && onConnectGoogle ? (
          <div className="pt-2 border-t border-slate-800 space-y-2">
            <div className="text-[10px] text-amber-300 font-medium px-1">
              Modo Local (guardado en este navegador)
            </div>
            <button
              onClick={onConnectGoogle}
              className="w-full py-1.5 px-3 bg-indigo-600/90 hover:bg-indigo-500 text-white text-xs font-semibold rounded-lg transition-colors cursor-pointer"
            >
              Conectar con Google (Nube)
            </button>
          </div>
        ) : null}
      </div>
    </aside>
  );
};
