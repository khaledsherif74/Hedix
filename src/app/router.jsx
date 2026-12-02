import { lazy } from 'react';
import { Navigate, createBrowserRouter } from 'react-router-dom';
import AuthBootstrap from '../features/auth/components/AuthBootstrap';
import RequireAuth from '../features/auth/components/RequireAuth';
import RequireRefillAccess from '../features/refillApp/RequireRefillAccess';
import RefillLayout from '../features/refillApp/RefillLayout';
import RequirePermission from '../features/auth/components/RequirePermission';
import LoginPage from '../features/auth/pages/LoginPage';
import AdminLayout from '../layouts/AdminLayout';
import NotFoundPage from '../features/admin/pages/NotFoundPage';
import StoreLayout from '../features/storefront/StoreLayout';

const StoreHomePage = lazy(() => import('../features/storefront/pages/StoreHomePage'));
const StoreProductPage = lazy(() => import('../features/storefront/pages/ProductPage'));
const StoreMachinesPage = lazy(() => import('../features/storefront/pages/MachinesPage'));
const StoreMachinePage = lazy(() => import('../features/storefront/pages/MachinePage'));
const StoreCheckoutPage = lazy(() => import('../features/storefront/pages/CheckoutPage'));
const StoreOrderPage = lazy(() => import('../features/storefront/pages/OrderPage'));
const StoreMockPayPage = lazy(() => import('../features/storefront/pages/MockPayPage'));
const StorePickupPage = lazy(() => import('../features/storefront/pages/PickupPage'));
const OrdersPage = lazy(() => import('../features/orders/pages/OrdersPage'));
const OrderDetailPage = lazy(() => import('../features/orders/pages/OrderDetailPage'));
const NotificationsPage = lazy(() => import('../features/notifications/pages/NotificationsPage'));
const PromotionsPage = lazy(() => import('../features/promotions/pages/PromotionsPage'));
const OperationsPage = lazy(() => import('../features/operations/pages/OperationsPage'));
const ReportsPage = lazy(() => import('../features/reports/pages/ReportsPage'));
const WalletsPage = lazy(() => import('../features/orders/pages/WalletsPage'));
const WalletDetailPage = lazy(() => import('../features/orders/pages/WalletDetailPage'));
const StoreAccountPage = lazy(() => import('../features/storefront/pages/AccountPage'));
const OverviewPage = lazy(() => import('../features/admin/pages/OverviewPage'));
const ProfilePage = lazy(() => import('../features/admin/pages/ProfilePage'));
const FinancePage = lazy(() => import('../features/finance/pages/FinancePage'));
const CountriesPage = lazy(() => import('../features/countries/pages/CountriesPage'));
const PartnersPage = lazy(() => import('../features/partners/pages/PartnersPage'));
const LocationsPage = lazy(() => import('../features/locations/pages/LocationsPage'));
const UsersPage = lazy(() => import('../features/users/pages/UsersPage'));
const RolesPage = lazy(() => import('../features/roles/pages/RolesPage'));
const SettingsPage = lazy(() => import('../features/settings/pages/SettingsPage'));
const AuditPage = lazy(() => import('../features/audit/pages/AuditPage'));
const CategoriesPage = lazy(() => import('../features/categories/pages/CategoriesPage'));
const ProductsPage = lazy(() => import('../features/products/pages/ProductsPage'));
const ProductDetailPage = lazy(() => import('../features/products/pages/ProductDetailPage'));
const WarehousesPage = lazy(() => import('../features/warehouses/pages/WarehousesPage'));
const StockPage = lazy(() => import('../features/inventory/pages/StockPage'));
const UnitsPage = lazy(() => import('../features/inventory/pages/UnitsPage'));
const ReceivePage = lazy(() => import('../features/inventory/pages/ReceivePage'));
const MovementsPage = lazy(() => import('../features/inventory/pages/MovementsPage'));
const QrSheetPage = lazy(() => import('../features/inventory/pages/QrSheetPage'));
const MachinesPage = lazy(() => import('../features/machines/pages/MachinesPage'));
const MachineDetailPage = lazy(() => import('../features/machines/pages/MachineDetailPage'));
const MachineLabelsPage = lazy(() => import('../features/machines/pages/MachineLabelsPage'));
const RefillHomePage = lazy(() => import('../features/refillApp/pages/RefillHomePage'));
const RefillSessionPage = lazy(() => import('../features/refillApp/pages/RefillSessionPage'));
const RefillSessionsPage = lazy(() => import('../features/refill/pages/RefillSessionsPage'));
const RefillSessionDetailPage = lazy(
  () => import('../features/refill/pages/RefillSessionDetailPage'),
);

const guarded = (permission, page) => (
  <RequirePermission permission={permission}>{page}</RequirePermission>
);

export const routes = [
  {
    element: <StoreLayout />,
    children: [
      { path: '/', element: <StoreHomePage /> },
      { path: '/products/:id', element: <StoreProductPage /> },
      { path: '/machines', element: <StoreMachinesPage /> },
      { path: '/account', element: <StoreAccountPage /> },
      { path: '/m/:code', element: <StoreMachinePage /> },
      { path: '/m/:code/buy/:variantId', element: <StoreCheckoutPage /> },
      { path: '/orders/:code', element: <StoreOrderPage /> },
      { path: '/pay/mock/:providerRef', element: <StoreMockPayPage /> },
      { path: '/pickup', element: <StorePickupPage /> },
      { path: '/pickup/:token', element: <StorePickupPage /> },
    ],
  },
  {
    element: <AuthBootstrap />,
    children: [
      { path: '/login', element: <LoginPage /> },
      {
        path: '/admin',
        element: <RequireAuth />,
        children: [
          {
            element: <AdminLayout />,
            children: [
              { index: true, element: <OverviewPage /> },
              { path: 'profile', element: <ProfilePage /> },
              {
                path: 'countries',
                element: guarded('countries:read', <CountriesPage />),
              },
              {
                path: 'partners',
                element: guarded('partners:read', <PartnersPage />),
              },
              {
                path: 'locations',
                element: guarded('locations:read', <LocationsPage />),
              },
              { path: 'users', element: guarded('users:read', <UsersPage />) },
              { path: 'roles', element: guarded('roles:read', <RolesPage />) },
              {
                path: 'settings',
                element: guarded('settings:read', <SettingsPage />),
              },
              {
                path: 'audit-logs',
                element: guarded('audit:read', <AuditPage />),
              },
              {
                path: 'categories',
                element: guarded('products:read', <CategoriesPage />),
              },
              {
                path: 'products',
                element: guarded('products:read', <ProductsPage />),
              },
              {
                path: 'products/:id',
                element: guarded('products:read', <ProductDetailPage />),
              },
              // Phase 10c: Price Books became the Pricing tab of Products.
              {
                path: 'price-books/*',
                element: <Navigate to="/admin/products?tab=pricing" replace />,
              },
              {
                path: 'warehouses',
                element: guarded('inventory:read', <WarehousesPage />),
              },
              {
                path: 'inventory/stock',
                element: guarded('inventory:read', <StockPage />),
              },
              {
                path: 'inventory/units',
                element: guarded('inventory:read', <UnitsPage />),
              },
              {
                path: 'inventory/receive',
                element: guarded('inventory:write', <ReceivePage />),
              },
              {
                path: 'inventory/movements',
                element: guarded('inventory:read', <MovementsPage />),
              },
              {
                path: 'inventory/qr-sheet',
                element: guarded('inventory:read', <QrSheetPage />),
              },
              {
                path: 'machines',
                element: guarded('machines:read', <MachinesPage />),
              },
              {
                path: 'machines/:id',
                element: guarded('machines:read', <MachineDetailPage />),
              },
              {
                path: 'machines/:id/labels',
                element: guarded('machines:read', <MachineLabelsPage />),
              },
              {
                path: 'orders',
                element: guarded('orders:read', <OrdersPage />),
              },
              {
                path: 'orders/:id',
                element: guarded('orders:read', <OrderDetailPage />),
              },
              {
                path: 'notifications',
                element: guarded('settings:read', <NotificationsPage />),
              },
              {
                path: 'promotions',
                element: guarded('pricebooks:read', <PromotionsPage />),
              },
              { path: 'finance', element: guarded('finance:read', <FinancePage />) },
              {
                path: 'operations',
                element: guarded('machines:read', <OperationsPage />),
              },
              {
                path: 'reports',
                element: guarded('reports:read', <ReportsPage />),
              },
              {
                path: 'wallets',
                element: guarded('orders:read', <WalletsPage />),
              },
              {
                path: 'wallets/:id',
                element: guarded('orders:read', <WalletDetailPage />),
              },
              {
                path: 'refill',
                element: guarded('refill:read', <RefillSessionsPage />),
              },
              {
                path: 'refill/:id',
                element: guarded('refill:read', <RefillSessionDetailPage />),
              },
              { path: '*', element: <NotFoundPage /> },
            ],
          },
        ],
      },
      {
        path: '/refill',
        element: <RequireRefillAccess />,
        children: [
          {
            element: <RefillLayout />,
            children: [
              { index: true, element: <RefillHomePage /> },
              { path: 'session/:id', element: <RefillSessionPage /> },
              { path: '*', element: <Navigate to="/refill" replace /> },
            ],
          },
        ],
      },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
];

export const router = createBrowserRouter(routes);
