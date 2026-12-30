/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { AdminPanelView } from './components/AdminPanelView';
import { AppShell } from './components/AppShell';
import { AuthScreen } from './components/AuthScreen';
import { BackupSecurityView } from './components/BackupSecurityView';
import { BillHistoryView } from './components/BillHistoryView';
import { CustomersView } from './components/CustomersView';
import { DashboardView } from './components/DashboardView';
import { NewBillView } from './components/NewBillView';
import { PaymentModal } from './components/PaymentModal';
import { RatesView } from './components/RatesView';
import { ReceiptModal } from './components/ReceiptModal';
import { ReportsView } from './components/ReportsView';
import { SettingsView } from './components/SettingsView';
import { SubscriptionView } from './components/SubscriptionView';
import { AppProvider, useApp } from './context/AppContext';

const MainWorkspace: React.FC = () => {
  const { session, activeTab } = useApp();

  if (!session) {
    return <AuthScreen />;
  }

  const renderContent = () => {
    if (session.role === 'admin') {
      return <AdminPanelView />;
    }

    switch (activeTab) {
      case 'dashboard':
        return <DashboardView />;
      case 'new-bill':
        return <NewBillView />;
      case 'history':
        return <BillHistoryView />;
      case 'customers':
        return <CustomersView />;
      case 'rates':
        return <RatesView />;
      case 'reports':
        return <ReportsView />;
      case 'settings':
        return <SettingsView />;
      case 'subscription':
        return <SubscriptionView />;
      case 'backup':
        return <BackupSecurityView />;
      default:
        return <DashboardView />;
    }
  };

  return (
    <>
      <AppShell>{renderContent()}</AppShell>
      {session.role === 'owner' && (
        <>
          <PaymentModal />
          <ReceiptModal />
        </>
      )}
    </>
  );
};

export default function App() {
  return (
    <AppProvider>
      <MainWorkspace />
    </AppProvider>
  );
}
