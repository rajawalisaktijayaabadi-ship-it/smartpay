import React, { useState, useEffect } from 'react';
import { UserRole } from './constants/roles';
import { AppShell } from './components/layout/AppShell';
import { ErrorBoundary } from './components/ui/error-boundary';
import { ThemeProvider } from './context/ThemeContext';
import { AuthProvider, useAuth } from './context/AuthContext';
import { CustomerDashboardView } from './features/customer/CustomerDashboardView';
import { PpobView } from './features/customer/PpobView';
import { WalletView } from './features/customer/WalletView';
import { TravelView } from './features/customer/TravelView';
import { MerchantDashboardView } from './features/merchant/MerchantDashboardView';
import { ResellerDashboardView } from './features/reseller/ResellerDashboardView';
import { AdminDashboardView } from './features/admin/AdminDashboardView';
import { SecurityDashboardView } from './features/admin/SecurityDashboardView';
import { AdminKycManagementView } from './features/admin/AdminKycManagementView';
import { DoubleEntryLedgerView } from './features/admin/DoubleEntryLedgerView';
import { TransactionEngineView } from './features/admin/TransactionEngineView';
import { PaymentGatewayView } from './features/admin/PaymentGatewayView';
import { PaymentMethodAdminView } from './features/admin/PaymentMethodAdminView';
import { ProviderGatewayAdminView } from './features/admin/ProviderGatewayAdminView';
import { PaymentRoutingAdminView } from './features/admin/PaymentRoutingAdminView';
import { PpobAdminView } from './features/admin/PpobAdminView';
import { MobileTelcoAdminView } from './features/admin/MobileTelcoAdminView';
import { PlnManagementView } from './features/admin/PlnManagementView';
import { MobileServicesView } from './features/customer/MobileServicesView';
import { PlnServicesView } from './features/customer/PlnServicesView';
import { PublicPaymentLinkView } from './features/payment-link/PublicPaymentLinkView';
import { ProfileDashboardView } from './features/profile/ProfileDashboardView';
import { AiAssistantModal } from './features/ai-assistant/AiAssistantModal';
import { TopUpModal } from './features/wallet/TopUpModal';
import { Modal } from './components/ui/modal';
import { Button } from './components/ui/button';
import { emitToast } from './hooks/use-toast';
import { formatRupiah } from './utils/formatting/currency';

// Auth Views
import {
  LoginView,
  RegisterView,
  OtpVerificationView,
  EmailVerificationView,
  ForgotPasswordView,
  ResetPasswordView,
  DeviceManagementView,
  SuspendedAccountView,
} from './features/auth';

// Repositories & Services
import { walletRepository } from './repositories/wallet.repository';
import { transactionRepository } from './repositories/transaction.repository';
import { ledgerRepository } from './repositories/ledger.repository';
import { productRepository } from './repositories/product.repository';
import { providerRepository } from './repositories/provider.repository';
import { walletService } from './services/wallet/wallet.service';
import { transactionService } from './services/transaction/transaction.service';

import { Transaction, TransactionCategory } from './types/transaction';
import { PPOBProduct } from './types/product';
import { LedgerEntry, LedgerReferenceType } from './types/wallet';
import { Provider } from './types/provider';
import { PaymentMethodType } from './constants/payment-status';
import { TransactionStatus } from './constants/transaction-status';
import { CheckCircle2, ShieldCheck, Zap } from 'lucide-react';

function SmartPayApp() {
  const { user, role, switchRoleDemo, isAuthenticated, status } = useAuth();
  const [currentRole, setCurrentRole] = useState<UserRole>(role || UserRole.CUSTOMER);
  const [currentRoute, setCurrentRoute] = useState<string>('/customer');

  // Core Data States
  const [balance, setBalance] = useState<number>(1750000);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [ledgerEntries, setLedgerEntries] = useState<LedgerEntry[]>([]);
  const [products, setProducts] = useState<PPOBProduct[]>([]);
  const [providers, setProviders] = useState<Provider[]>([]);

  // Modals
  const [isTopUpOpen, setIsTopUpOpen] = useState(false);
  const [isAiOpen, setIsAiOpen] = useState(false);
  const [activePurchaseProduct, setActivePurchaseProduct] = useState<{
    product: PPOBProduct;
    destination: string;
  } | null>(null);
  const [isProcessingPurchase, setIsProcessingPurchase] = useState(false);

  // Sync role with auth user
  useEffect(() => {
    if (user?.role) {
      setCurrentRole(user.role);
    }
  }, [user?.role]);

  // Load Initial Repositories Data
  useEffect(() => {
    async function loadData() {
      const trxRes = await transactionRepository.findMany({ limit: 10 });
      setTransactions(trxRes.data);

      const ledRes = await ledgerRepository.findMany({ limit: 15 });
      setLedgerEntries(ledRes.data);

      const prodRes = await productRepository.findMany({ limit: 20 });
      setProducts(prodRes.data);

      const prvRes = await providerRepository.findMany();
      setProviders(prvRes.data);

      const wal = await walletRepository.findById('wal_cust_01');
      if (wal) setBalance(wal.balance);
    }
    loadData();
  }, []);

  // Handle Role Switching
  const handleRoleChange = (newRole: UserRole) => {
    setCurrentRole(newRole);
    switchRoleDemo(newRole);

    if (newRole === UserRole.MERCHANT) setCurrentRoute('/merchant');
    else if (newRole === UserRole.RESELLER) setCurrentRoute('/reseller');
    else if (newRole === UserRole.SUPER_ADMIN || newRole === UserRole.ADMIN) setCurrentRoute('/admin');
    else setCurrentRoute('/customer');

    emitToast({
      title: `Mode Akses Diubah`,
      description: `Beralih ke tampilan role ${newRole}`,
      type: 'info',
    });
  };

  // Handle Top-Up Simulation
  const handleDepositSuccess = async (amount: number, method: PaymentMethodType) => {
    try {
      const { wallet } = await walletService.credit(
        'usr_cust_01',
        amount,
        LedgerReferenceType.DEPOSIT,
        `DEP-${Date.now()}`,
        `Deposit Saldo via ${method}`
      );
      setBalance(wallet.balance);

      // Record transaction
      const newTrx = await transactionService.createTransaction({
        userId: 'usr_cust_01',
        category: TransactionCategory.DEPOSIT,
        amount,
        paymentMethod: method,
      });
      await transactionService.updateStatus(newTrx.id, TransactionStatus.SUCCESS);

      // Refresh Ledger & Transactions
      const updatedLed = await ledgerRepository.findMany({ limit: 15 });
      setLedgerEntries(updatedLed.data);
      const updatedTrx = await transactionRepository.findMany({ limit: 10 });
      setTransactions(updatedTrx.data);

      emitToast({
        title: 'Deposit Berhasil!',
        description: `Saldo sebesar ${formatRupiah(amount)} telah ditambahkan ke dompet Anda.`,
        type: 'success',
      });
    } catch (err: any) {
      emitToast({
        title: 'Deposit Gagal',
        description: err.message,
        type: 'error',
      });
    }
  };

  // Handle PPOB Purchase Execution
  const handleExecutePurchase = async () => {
    if (!activePurchaseProduct) return;
    const { product, destination } = activePurchaseProduct;

    if (balance < product.customerPrice) {
      emitToast({
        title: 'Saldo Tidak Cukup',
        description: 'Silakan isi saldo Anda terlebih dahulu untuk melanjutkan.',
        type: 'warning',
      });
      return;
    }

    setIsProcessingPurchase(true);
    try {
      // 1. Atomic Wallet Debit with Ledger Posting
      const { wallet } = await walletService.debit(
        'usr_cust_01',
        product.customerPrice,
        LedgerReferenceType.PPOB_PURCHASE,
        `PPOB-${Date.now()}`,
        `Pembelian ${product.name} ke ${destination}`
      );
      setBalance(wallet.balance);

      // 2. Create and complete transaction
      const trx = await transactionService.createTransaction({
        userId: 'usr_cust_01',
        category: TransactionCategory.PPOB_PLN,
        amount: product.customerPrice,
        paymentMethod: PaymentMethodType.WALLET_BALANCE,
        productCode: product.code,
        productName: product.name,
        customerAccountNo: destination,
      });
      await transactionService.updateStatus(trx.id, TransactionStatus.SUCCESS, 'IAK-SUCCESS-7711');

      // Refresh data
      const updatedLed = await ledgerRepository.findMany({ limit: 15 });
      setLedgerEntries(updatedLed.data);
      const updatedTrx = await transactionRepository.findMany({ limit: 10 });
      setTransactions(updatedTrx.data);

      setActivePurchaseProduct(null);
      emitToast({
        title: 'Transaksi Berhasil!',
        description: `${product.name} untuk nomor ${destination} telah berhasil diproses.`,
        type: 'success',
      });
    } catch (err: any) {
      emitToast({
        title: 'Transaksi Gagal',
        description: err.message,
        type: 'error',
      });
    } finally {
      setIsProcessingPurchase(false);
    }
  };

  // Check Suspended State
  if (status === 'suspended' || status === 'blocked' || currentRoute === '/auth/suspended') {
    return <SuspendedAccountView onNavigate={setCurrentRoute} />;
  }

  // Standalone Auth Routes (Direct full-screen layout for focused entry)
  if (currentRoute === '/auth/login') {
    return (
      <div className="min-h-screen bg-slate-100 dark:bg-slate-950 flex flex-col justify-center">
        <LoginView
          onNavigate={setCurrentRoute}
          onSuccess={() => {
            setCurrentRoute('/customer');
            emitToast({
              title: 'Selamat Datang',
              description: 'Berhasil masuk ke akun SmartPay.',
              type: 'success',
            });
          }}
        />
      </div>
    );
  }

  if (currentRoute === '/auth/register') {
    return (
      <div className="min-h-screen bg-slate-100 dark:bg-slate-950 flex flex-col justify-center">
        <RegisterView
          onNavigate={setCurrentRoute}
          onSuccess={() => {
            setCurrentRoute('/customer');
            emitToast({
              title: 'Pendaftaran Berhasil',
              description: 'Akun SmartPay Anda siap digunakan.',
              type: 'success',
            });
          }}
        />
      </div>
    );
  }

  if (currentRoute === '/auth/verify-otp') {
    return (
      <div className="min-h-screen bg-slate-100 dark:bg-slate-950 flex flex-col justify-center">
        <OtpVerificationView
          onNavigate={setCurrentRoute}
          onSuccess={() => {
            setCurrentRoute('/customer');
            emitToast({
              title: 'Verifikasi Berhasil',
              description: 'Nomor telepon Anda telah terverifikasi.',
              type: 'success',
            });
          }}
        />
      </div>
    );
  }

  if (currentRoute === '/auth/verify-email') {
    return (
      <div className="min-h-screen bg-slate-100 dark:bg-slate-950 flex flex-col justify-center">
        <EmailVerificationView
          onNavigate={setCurrentRoute}
          onSuccess={() => {
            setCurrentRoute('/customer');
          }}
        />
      </div>
    );
  }

  if (currentRoute === '/auth/forgot-password') {
    return (
      <div className="min-h-screen bg-slate-100 dark:bg-slate-950 flex flex-col justify-center">
        <ForgotPasswordView onNavigate={setCurrentRoute} />
      </div>
    );
  }

  if (currentRoute === '/auth/reset-password') {
    return (
      <div className="min-h-screen bg-slate-100 dark:bg-slate-950 flex flex-col justify-center">
        <ResetPasswordView onNavigate={setCurrentRoute} />
      </div>
    );
  }

  // Public Checkout Payment Link View (Stand-alone without dashboard shell if opened directly)
  if (window.location.pathname.startsWith('/pay') || currentRoute.startsWith('/pay')) {
    return <PublicPaymentLinkView />;
  }

  // View Router inside AppShell
  const renderCurrentView = () => {
    // Device Management View
    if (
      currentRoute === '/settings/devices' ||
      currentRoute === '/customer/devices' ||
      currentRoute === '/merchant/devices' ||
      currentRoute === '/reseller/devices' ||
      currentRoute === '/admin/devices'
    ) {
      return <DeviceManagementView onNavigate={setCurrentRoute} />;
    }

    // Payment Link Public View in App
    if (currentRoute === '/pay' || currentRoute.startsWith('/pay/')) {
      return <PublicPaymentLinkView />;
    }

    // Customer Routes
    if (
      currentRoute === '/customer/pln' ||
      currentRoute === '/pln' ||
      currentRoute === '/listrik' ||
      currentRoute === '/token-pln'
    ) {
      return <PlnServicesView />;
    }
    if (currentRoute === '/customer/mobile' || currentRoute === '/customer/pulsa' || currentRoute === '/pulsa' || currentRoute === '/data') {
      return <MobileServicesView />;
    }
    if (currentRoute === '/customer') {
      return (
        <CustomerDashboardView
          walletBalance={balance}
          recentTransactions={transactions}
          popularProducts={products.slice(0, 4)}
          onNavigate={setCurrentRoute}
          onTopUpClick={() => setIsTopUpOpen(true)}
          onProductClick={(p) => setActivePurchaseProduct({ product: p, destination: '542109876543' })}
        />
      );
    }
    if (currentRoute === '/customer/ppob') {
      return (
        <PpobView
          products={products}
          onInitiatePurchase={(product, destination) =>
            setActivePurchaseProduct({ product, destination })
          }
        />
      );
    }
    if (currentRoute === '/customer/wallet' || currentRoute === '/wallet') {
      return (
        <WalletView
          balance={balance}
          ledgerEntries={ledgerEntries}
          userId={user?.id || 'usr_cust_01'}
          userRole={currentRole}
          onTopUpClick={() => setIsTopUpOpen(true)}
        />
      );
    }
    if (currentRoute === '/customer/travel') {
      return <TravelView />;
    }
    if (currentRoute === '/customer/transactions') {
      return (
        <WalletView
          balance={balance}
          ledgerEntries={ledgerEntries}
          userId={user?.id || 'usr_cust_01'}
          userRole={currentRole}
          onTopUpClick={() => setIsTopUpOpen(true)}
        />
      );
    }

    // Merchant Routes
    if (currentRoute.startsWith('/merchant')) {
      return <MerchantDashboardView />;
    }

    // Reseller Routes
    if (currentRoute.startsWith('/reseller')) {
      return <ResellerDashboardView />;
    }

    // Profile & Security & KYC Views
    if (currentRoute === '/profile') {
      return <ProfileDashboardView currentUserId={user?.id || 'usr_cust_01'} initialTab="overview" />;
    }
    if (currentRoute === '/account/personal' || currentRoute === '/profile/personal') {
      return <ProfileDashboardView currentUserId={user?.id || 'usr_cust_01'} initialTab="personal" />;
    }
    if (currentRoute === '/account/security' || currentRoute === '/profile/security') {
      return <ProfileDashboardView currentUserId={user?.id || 'usr_cust_01'} initialTab="security" />;
    }
    if (currentRoute === '/account/verification' || currentRoute === '/kyc' || currentRoute === '/profile/kyc') {
      return <ProfileDashboardView currentUserId={user?.id || 'usr_cust_01'} initialTab="kyc" />;
    }

    // Admin KYC Compliance Review
    if (currentRoute === '/admin/kyc' || currentRoute === '/admin/users') {
      return <AdminKycManagementView adminUserId={user?.id || 'usr_admin_01'} adminName={user?.fullName || 'Super Administrator'} />;
    }

    // Security & RBAC Dedicated Route
    if (currentRoute === '/admin/security' || currentRoute === '/security') {
      return <SecurityDashboardView />;
    }

    // Double-Entry Ledger & Chart of Accounts Audit Route
    if (currentRoute === '/admin/ledger-audit' || currentRoute === '/admin/ledger' || currentRoute === '/ledger') {
      return <DoubleEntryLedgerView />;
    }

    // Core Transaction Engine Route
    if (currentRoute === '/admin/transactions' || currentRoute === '/admin/transaction-engine' || currentRoute === '/transaction-engine') {
      return <TransactionEngineView />;
    }

    // Payment Gateway & Multi-Provider Hub Route
    if (currentRoute === '/admin/payment-gateway' || currentRoute === '/payment-gateway') {
      return <PaymentGatewayView />;
    }

    // Payment Method Engine (Prompt 12)
    if (
      currentRoute === '/admin/payment-methods' ||
      currentRoute === '/admin/methods' ||
      currentRoute === '/payment-methods'
    ) {
      return <PaymentMethodAdminView />;
    }

    // Provider Gateway Engine (Prompt 13)
    if (
      currentRoute === '/admin/providers' ||
      currentRoute === '/admin/provider-gateway' ||
      currentRoute === '/providers'
    ) {
      return <ProviderGatewayAdminView />;
    }

    // Payment Routing & Failover Engine (Prompt 14)
    if (
      currentRoute === '/admin/routing' ||
      currentRoute === '/admin/payment-routing' ||
      currentRoute === '/routing'
    ) {
      return <PaymentRoutingAdminView />;
    }

    // Pulsa & Paket Data Telco Engine (Prompt 16)
    if (
      currentRoute === '/admin/mobile' ||
      currentRoute === '/admin/telco' ||
      currentRoute === '/admin/pulsa' ||
      currentRoute === '/admin/pulsa-data'
    ) {
      return <MobileTelcoAdminView />;
    }

    // PLN Listrik Engine (Prompt 17)
    if (
      currentRoute === '/admin/pln' ||
      currentRoute === '/admin/pln-engine' ||
      currentRoute === '/admin/listrik'
    ) {
      return <PlnManagementView />;
    }

    // PPOB Core Engine & Catalog Master (Prompt 15)
    if (
      currentRoute === '/admin/ppob' ||
      currentRoute === '/admin/products' ||
      currentRoute === '/admin/ppob/categories' ||
      currentRoute === '/admin/ppob/pricing'
    ) {
      return <PpobAdminView />;
    }

    // Admin Routes
    if (currentRoute.startsWith('/admin')) {
      return <AdminDashboardView providers={providers} />;
    }

    return (
      <CustomerDashboardView
        walletBalance={balance}
        recentTransactions={transactions}
        popularProducts={products.slice(0, 4)}
        onNavigate={setCurrentRoute}
        onTopUpClick={() => setIsTopUpOpen(true)}
        onProductClick={(p) => setActivePurchaseProduct({ product: p, destination: '542109876543' })}
      />
    );
  };

  return (
    <AppShell
      currentRole={currentRole}
      onRoleChange={handleRoleChange}
      currentRoute={currentRoute}
      onNavigate={(route) => {
        if (route === '/customer/ai-assistant') {
          setIsAiOpen(true);
        } else {
          setCurrentRoute(route);
        }
      }}
      walletBalance={balance}
      onOpenAiAssistant={() => setIsAiOpen(true)}
      onOpenTopUp={() => setIsTopUpOpen(true)}
    >
      {renderCurrentView()}

      {/* Top Up Modal */}
      <TopUpModal
        isOpen={isTopUpOpen}
        onClose={() => setIsTopUpOpen(false)}
        onSuccessDeposit={handleDepositSuccess}
      />

      {/* Smart AI Modal */}
      <AiAssistantModal
        isOpen={isAiOpen}
        onClose={() => setIsAiOpen(false)}
        onNavigate={(r) => {
          setCurrentRoute(r);
          setIsAiOpen(false);
        }}
      />

      {/* PPOB Purchase Confirmation Modal */}
      {activePurchaseProduct && (
        <Modal
          isOpen={Boolean(activePurchaseProduct)}
          onClose={() => setActivePurchaseProduct(null)}
          title="Konfirmasi Pembayaran PPOB"
          description="Periksa detail tagihan sebelum menyelesaikan transaksi"
          maxWidth="sm"
        >
          <div className="space-y-4 text-left">
            <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 space-y-2">
              <div className="text-xs text-slate-500">Layanan:</div>
              <div className="text-sm font-bold text-slate-900 dark:text-slate-100">
                {activePurchaseProduct.product.name}
              </div>
              <div className="text-xs text-slate-500 pt-1">Nomor Tujuan:</div>
              <div className="text-sm font-mono font-bold text-slate-800 dark:text-slate-200">
                {activePurchaseProduct.destination}
              </div>
              <div className="pt-2 border-t border-slate-200 dark:border-slate-700 flex items-center justify-between">
                <span className="text-xs text-slate-500">Total Harga:</span>
                <span className="text-base font-black text-emerald-600 dark:text-emerald-400 font-mono">
                  {formatRupiah(activePurchaseProduct.product.customerPrice)}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2 text-xs text-slate-500">
              <ShieldCheck className="w-4 h-4 text-emerald-500 shrink-0" />
              Diproses melalui double-entry ledger deduction instan
            </div>

            <div className="flex items-center gap-2 pt-2">
              <Button
                variant="outline"
                className="w-1/2"
                onClick={() => setActivePurchaseProduct(null)}
                disabled={isProcessingPurchase}
              >
                Batal
              </Button>
              <Button
                className="w-1/2 bg-emerald-600 hover:bg-emerald-500"
                isLoading={isProcessingPurchase}
                onClick={handleExecutePurchase}
                leftIcon={<Zap className="w-4 h-4" />}
              >
                Bayar Sekarang
              </Button>
            </div>
          </div>
        </Modal>
      )}
    </AppShell>
  );
}

export default function App() {
  return (
    <ThemeProvider defaultTheme="system">
      <ErrorBoundary>
        <AuthProvider>
          <SmartPayApp />
        </AuthProvider>
      </ErrorBoundary>
    </ThemeProvider>
  );
}
