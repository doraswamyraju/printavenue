'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { AuthUser } from '@/lib/auth';
import { Product, Order } from '@/types';
import { DashboardSidebar, DashboardView } from '@/components/dashboard/DashboardSidebar';
import { CatalogView } from '@/components/dashboard/CatalogView';
import { StudioView } from '@/components/dashboard/StudioView';
import { OrdersView } from '@/components/dashboard/OrdersView';
import { ProductsManagementView } from '@/components/dashboard/ProductsManagementView';
import { DemoLoginModal } from '@/components/auth/DemoLoginModal';
import { CalendarWizardView } from '@/components/calendar-studio/CalendarWizardView';
import { CalendarAssetsMgmtView } from '@/components/calendar-studio/CalendarAssetsMgmtView';
import { VisitingCardsHubView } from '@/components/visiting-cards/VisitingCardsHubView';
import { GigWorkerPortalView } from '@/components/visiting-cards/GigWorkerPortalView';
import { VisitingCardsAdminView } from '@/components/visiting-cards/VisitingCardsAdminView';

export const MainAppLayout: React.FC = () => {
  const [currentUser, setCurrentUser] = useState<AuthUser | null>(null);
  const [currentView, setCurrentView] = useState<DashboardView>('catalog');
  const [products, setProducts] = useState<Product[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [ordersLoading, setOrdersLoading] = useState(false);

  const fetchProducts = useCallback(async (userRole?: string) => {
    try {
      const roleParam = userRole ? `?role=${userRole}` : '';
      const prodRes = await fetch(`/api/products${roleParam}`);
      const prodData = await prodRes.json();

      if (prodData.products) {
        setProducts(prodData.products);
        try {
          localStorage.setItem(
            `printavenue_products_cache_${userRole || 'default'}`,
            JSON.stringify(prodData.products)
          );
        } catch {
          // Ignore quota errors if local cache exceeds browser storage limit
        }
      }
    } catch (e) {
      console.error('Failed to load products', e);
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchOrders = useCallback(async () => {
    setOrdersLoading(true);
    try {
      const ordRes = await fetch('/api/orders');
      const ordData = await ordRes.json();
      if (ordData.orders) {
        setOrders(ordData.orders);
      }
    } catch (e) {
      console.error('Failed to load orders', e);
    } finally {
      setOrdersLoading(false);
    }
  }, []);

  const fetchData = useCallback(
    async (userRole?: string) => {
      await fetchProducts(userRole);
      fetchOrders();
    },
    [fetchProducts, fetchOrders]
  );

  useEffect(() => {
    let effectiveUser: AuthUser;
    const stored = localStorage.getItem('printavenue_session');
    if (stored) {
      try {
        effectiveUser = JSON.parse(stored);
      } catch {
        effectiveUser = {
          id: 'usr_admin',
          email: 'admin@printavenue.com',
          name: 'Admin',
          role: 'admin',
        };
      }
    } else {
      effectiveUser = {
        id: 'usr_admin',
        email: 'admin@printavenue.com',
        name: 'Admin',
        role: 'admin',
      };
      localStorage.setItem('printavenue_session', JSON.stringify(effectiveUser));
    }

    setCurrentUser(effectiveUser);

    // Instant cache-first hydration so catalog shows immediately without waiting for network
    try {
      const cached = localStorage.getItem(`printavenue_products_cache_${effectiveUser.role}`);
      if (cached) {
        const parsed = JSON.parse(cached);
        if (Array.isArray(parsed) && parsed.length > 0) {
          setProducts(parsed);
          setLoading(false);
        }
      }
    } catch {
      // Ignore corrupt cache
    }

    // Load fresh products immediately; fetch orders in background without blocking UI
    fetchProducts(effectiveUser.role);
    fetchOrders();
  }, [fetchProducts, fetchOrders]);

  const handleLoginSuccess = (user: AuthUser, options?: { isNewSignup?: boolean }) => {
    setCurrentUser(user);
    localStorage.setItem('printavenue_session', JSON.stringify(user));
    if (options?.isNewSignup && user.role === 'customer') {
      setCurrentView('visiting_cards');
    } else if (user.role === 'gig_worker') {
      setCurrentView('gig_portal');
    } else {
      setCurrentView('catalog');
    }
    setLoading(true);
    fetchData(user.role);
  };

  const handleLogout = () => {
    localStorage.removeItem('printavenue_session');
    setCurrentUser(null);
  };

  if (!currentUser) {
    return <DemoLoginModal onSuccess={handleLoginSuccess} />;
  }

  return (
    <div className="flex h-screen bg-slate-950 text-slate-100 overflow-hidden font-sans">
      {/* 1. Sidebar Navigation */}
      <DashboardSidebar
        user={currentUser}
        currentView={currentView}
        onSelectView={(v) => {
          setCurrentView(v);
          if (v !== 'studio') setSelectedProduct(null);
          if (v === 'orders') fetchOrders();
        }}
        onLogout={handleLogout}
      />

      {/* 2. Main SPA Viewport */}
      <main className="flex-1 overflow-y-auto bg-slate-950">
        {loading ? (
          <div className="h-full flex items-center justify-center text-xs font-mono text-slate-500">
            Connecting to PrintAvenue database...
          </div>
        ) : currentView === 'studio' && selectedProduct ? (
          <StudioView
            product={selectedProduct}
            user={currentUser}
            onBack={() => {
              setSelectedProduct(null);
              setCurrentView('catalog');
            }}
            onOrderPlaced={() => {
              fetchData(currentUser.role);
              setCurrentView('orders');
            }}
          />
        ) : currentView === 'calendar_wizard' ? (
          <CalendarWizardView
            user={currentUser}
            onOrderPlaced={() => {
              fetchOrders();
              setCurrentView('orders');
            }}
          />
        ) : currentView === 'visiting_cards' ? (
          <VisitingCardsHubView
            user={currentUser}
            onOrderPlaced={() => {
              fetchOrders();
              setCurrentView('orders');
            }}
          />
        ) : currentView === 'gig_portal' &&
          (currentUser.role === 'gig_worker' ||
            currentUser.role === 'admin' ||
            currentUser.role === 'superadmin') ? (
          <GigWorkerPortalView user={currentUser} />
        ) : currentView === 'vc_admin' &&
          (currentUser.role === 'admin' || currentUser.role === 'superadmin') ? (
          <VisitingCardsAdminView />
        ) : currentView === 'calendar_assets' &&
          (currentUser.role === 'staff' ||
            currentUser.role === 'admin' ||
            currentUser.role === 'superadmin') ? (
          <CalendarAssetsMgmtView user={currentUser} />
        ) : currentView === 'orders' ? (
          <OrdersView
            orders={orders}
            user={currentUser}
            loading={ordersLoading && orders.length === 0}
            onRefresh={() => fetchOrders()}
          />
        ) : currentView === 'products_mgmt' &&
          (currentUser.role === 'admin' || currentUser.role === 'superadmin') ? (
          <ProductsManagementView
            products={products}
            user={currentUser}
            onRefresh={() => fetchProducts(currentUser.role)}
            onSelectProduct={(p) => {
              setSelectedProduct(p);
              setCurrentView('studio');
            }}
          />
        ) : (
          <CatalogView
            products={products}
            user={currentUser}
            onSelectProduct={(p) => {
              setSelectedProduct(p);
              setCurrentView('studio');
            }}
            onRefresh={() => fetchProducts(currentUser.role)}
          />
        )}
      </main>
    </div>
  );
};
