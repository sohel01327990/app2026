import {
  collection,
  doc,
  getDocs,
  setDoc,
  deleteDoc,
  onSnapshot,
  writeBatch,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase/config';
import {
  CompanySettings,
  Category,
  Product,
  Customer,
  Invoice,
  CustomerLedgerTransaction,
  Expense,
  Supplier,
  DynamicRole,
  User,
  StockAdjustment,
  AuditLog,
  DailyFinancialReportRecord,
  DueRecord,
  ProfitAnalyticsRecord,
  CashWithdrawal,
  VendorCategory,
  UnitOfMeasure,
} from '../types';

export interface CloudSyncStatus {
  isConnected: boolean;
  lastSyncedAt: string | null;
  pendingSyncCount: number;
  freeTierStatus: 'Lifetime Free Active' | 'Offline Cache Mode' | 'Syncing';
}

const recentlyDeletedIds = new Set<string>();

export function markAsRecentlyDeleted(id: string) {
  if (!id) return;
  recentlyDeletedIds.add(id);
  setTimeout(() => {
    recentlyDeletedIds.delete(id);
  }, 20000);
}

export function isRecentlyDeleted(id: string): boolean {
  return recentlyDeletedIds.has(id);
}

export function cleanForFirestore<T>(data: T): any {
  if (data === null || data === undefined) return null;
  if (typeof data !== 'object') return data;
  if (Array.isArray(data)) {
    return data.map((item) => cleanForFirestore(item));
  }
  const cleanObj: Record<string, any> = {};
  for (const [key, val] of Object.entries(data)) {
    if (val === undefined) {
      continue; // completely drop undefined fields!
    }
    cleanObj[key] = cleanForFirestore(val);
  }
  return cleanObj;
}

function sanitizeId(id: string): string {
  if (!id) return `id_${Date.now()}`;
  return id.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 120);
}

export const FirebaseSyncService = {
  // ==================== SETTINGS ====================
  async saveCompanySettings(settings: CompanySettings): Promise<void> {
    const path = 'settings';
    try {
      const payload = cleanForFirestore({
        ...settings,
        updatedAt: new Date().toISOString(),
      });
      await setDoc(doc(db, path, 'store_config'), payload);
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `${path}/store_config`);
    }
  },

  listenToCompanySettings(callback: (settings: CompanySettings) => void): () => void {
    const path = 'settings';
    return onSnapshot(
      doc(db, path, 'store_config'),
      (snapshot) => {
        if (snapshot.exists()) {
          callback(snapshot.data() as CompanySettings);
        }
      },
      (error) => {
        handleFirestoreError(error, OperationType.GET, `${path}/store_config`);
      }
    );
  },

  // ==================== CATEGORIES ====================
  async saveCategory(category: Category): Promise<void> {
    const path = 'categories';
    const cleanId = sanitizeId(category.id);
    try {
      const payload = cleanForFirestore({ ...category, id: cleanId });
      await setDoc(doc(db, path, cleanId), payload);
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `${path}/${cleanId}`);
    }
  },

  async deleteCategory(categoryId: string): Promise<void> {
    const path = 'categories';
    const cleanId = sanitizeId(categoryId);
    markAsRecentlyDeleted(cleanId);
    markAsRecentlyDeleted(categoryId);
    try {
      await deleteDoc(doc(db, path, cleanId));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `${path}/${cleanId}`);
    }
  },

  listenToCategories(callback: (categories: Category[]) => void): () => void {
    const path = 'categories';
    const legacyCatIds = ['cat_cement', 'cat_steel', 'cat_sand', 'cat_bricks', 'cat_pipes', 'cat_paints', 'cat_hardware'];
    return onSnapshot(
      collection(db, path),
      (snapshot) => {
        snapshot.docs.forEach((d) => {
          if (legacyCatIds.includes(d.id)) {
            deleteDoc(d.ref).catch(() => {});
          }
        });
        const items = snapshot.docs
          .map((d) => d.data() as Category)
          .filter((c) => !legacyCatIds.includes(c.id) && !isRecentlyDeleted(c.id));
        callback(items);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, path);
      }
    );
  },

  // ==================== UNITS OF MEASURE ====================
  async saveUnit(unit: UnitOfMeasure): Promise<void> {
    const path = 'units';
    const cleanId = sanitizeId(unit.id);
    try {
      const payload = cleanForFirestore({
        ...unit,
        id: cleanId,
        createdAt: unit.createdAt || new Date().toISOString(),
      });
      await setDoc(doc(db, path, cleanId), payload);
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `${path}/${cleanId}`);
    }
  },

  async deleteUnit(unitId: string): Promise<void> {
    const path = 'units';
    const cleanId = sanitizeId(unitId);
    markAsRecentlyDeleted(cleanId);
    markAsRecentlyDeleted(unitId);
    try {
      await deleteDoc(doc(db, path, cleanId));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `${path}/${cleanId}`);
    }
  },

  listenToUnits(callback: (units: UnitOfMeasure[]) => void): () => void {
    const path = 'units';
    return onSnapshot(
      collection(db, path),
      (snapshot) => {
        const items = snapshot.docs
          .map((d) => d.data() as UnitOfMeasure)
          .filter((u) => !isRecentlyDeleted(u.id));
        items.sort((a, b) => (a.name || '').localeCompare(b.name || ''));
        callback(items);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, path);
      }
    );
  },

  // ==================== PRODUCTS ====================
  async saveProduct(product: Product): Promise<void> {
    const path = 'products';
    const cleanId = sanitizeId(product.id);
    try {
      const payload = cleanForFirestore({ ...product, id: cleanId });
      await setDoc(doc(db, path, cleanId), payload);
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `${path}/${cleanId}`);
    }
  },

  async deleteProduct(productId: string): Promise<void> {
    const path = 'products';
    const cleanId = sanitizeId(productId);
    markAsRecentlyDeleted(cleanId);
    markAsRecentlyDeleted(productId);
    try {
      await deleteDoc(doc(db, path, cleanId));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `${path}/${cleanId}`);
    }
  },

  listenToProducts(callback: (products: Product[]) => void): () => void {
    const path = 'products';
    const legacyProdIds = ['prd_1', 'prd_2', 'prd_3', 'prd_4'];
    return onSnapshot(
      collection(db, path),
      (snapshot) => {
        snapshot.docs.forEach((d) => {
          if (legacyProdIds.includes(d.id)) {
            deleteDoc(d.ref).catch(() => {});
          }
        });
        const items = snapshot.docs
          .map((d) => d.data() as Product)
          .filter((p) => !legacyProdIds.includes(p.id) && !isRecentlyDeleted(p.id));
        items.sort((a, b) => (a.name || '').localeCompare(b.name || ''));
        callback(items);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, path);
      }
    );
  },

  // ==================== CUSTOMERS ====================
  async saveCustomer(customer: Customer): Promise<void> {
    const path = 'customers';
    const cleanId = sanitizeId(customer.id);
    try {
      const payload = cleanForFirestore({ ...customer, id: cleanId });
      await setDoc(doc(db, path, cleanId), payload);
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `${path}/${cleanId}`);
    }
  },

  async deleteCustomer(customerId: string): Promise<void> {
    const path = 'customers';
    const cleanId = sanitizeId(customerId);
    markAsRecentlyDeleted(cleanId);
    markAsRecentlyDeleted(customerId);
    try {
      await deleteDoc(doc(db, path, cleanId));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `${path}/${cleanId}`);
    }
  },

  listenToCustomers(callback: (customers: Customer[]) => void): () => void {
    const path = 'customers';
    return onSnapshot(
      collection(db, path),
      (snapshot) => {
        snapshot.docs.forEach((d) => {
          if (d.id === 'cst_1') {
            deleteDoc(d.ref).catch(() => {});
          }
        });
        const items = snapshot.docs
          .map((d) => d.data() as Customer)
          .filter((c) => c.id !== 'cst_1' && !isRecentlyDeleted(c.id));
        items.sort((a, b) => (a.name || '').localeCompare(b.name || ''));
        callback(items);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, path);
      }
    );
  },

  // ==================== INVOICES ====================
  async saveInvoice(invoice: Invoice): Promise<void> {
    const path = 'invoices';
    const cleanId = sanitizeId(invoice.id);
    try {
      const payload = cleanForFirestore({ ...invoice, id: cleanId, synced: true });
      await setDoc(doc(db, path, cleanId), payload);
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `${path}/${cleanId}`);
    }
  },

  async deleteInvoice(invoiceId: string): Promise<void> {
    const path = 'invoices';
    const cleanId = sanitizeId(invoiceId);
    markAsRecentlyDeleted(cleanId);
    markAsRecentlyDeleted(invoiceId);
    try {
      await deleteDoc(doc(db, path, cleanId));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `${path}/${cleanId}`);
    }
  },

  listenToInvoices(callback: (invoices: Invoice[]) => void): () => void {
    const path = 'invoices';
    return onSnapshot(
      collection(db, path),
      (snapshot) => {
        const items = snapshot.docs
          .map((d) => d.data() as Invoice)
          .filter((i) => !isRecentlyDeleted(i.id));
        // Sort descending by sequenceNumber or createdAt
        items.sort((a, b) => {
          const timeA = new Date(a.createdAt || 0).getTime();
          const timeB = new Date(b.createdAt || 0).getTime();
          return timeB - timeA;
        });
        callback(items);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, path);
      }
    );
  },

  // ==================== CUSTOMER TRANSACTIONS ====================
  async saveCustomerTransaction(tx: CustomerLedgerTransaction): Promise<void> {
    const path = 'customer_transactions';
    const cleanId = sanitizeId(tx.id);
    try {
      const payload = cleanForFirestore({ ...tx, id: cleanId });
      await setDoc(doc(db, path, cleanId), payload);
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `${path}/${cleanId}`);
    }
  },

  async deleteCustomerTransaction(txId: string): Promise<void> {
    const path = 'customer_transactions';
    const cleanId = sanitizeId(txId);
    markAsRecentlyDeleted(cleanId);
    markAsRecentlyDeleted(txId);
    try {
      await deleteDoc(doc(db, path, cleanId));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `${path}/${cleanId}`);
    }
  },

  listenToCustomerTransactions(callback: (txs: CustomerLedgerTransaction[]) => void): () => void {
    const path = 'customer_transactions';
    return onSnapshot(
      collection(db, path),
      (snapshot) => {
        const items = snapshot.docs
          .map((d) => d.data() as CustomerLedgerTransaction)
          .filter((t) => !isRecentlyDeleted(t.id));
        items.sort((a, b) => new Date(b.date || 0).getTime() - new Date(a.date || 0).getTime());
        callback(items);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, path);
      }
    );
  },

  // ==================== EXPENSES ====================
  async saveExpense(expense: Expense): Promise<void> {
    const path = 'expenses';
    const cleanId = sanitizeId(expense.id);
    try {
      const payload = cleanForFirestore({ ...expense, id: cleanId });
      await setDoc(doc(db, path, cleanId), payload);
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `${path}/${cleanId}`);
    }
  },

  async deleteExpense(expenseId: string): Promise<void> {
    const path = 'expenses';
    const cleanId = sanitizeId(expenseId);
    markAsRecentlyDeleted(cleanId);
    markAsRecentlyDeleted(expenseId);
    try {
      await deleteDoc(doc(db, path, cleanId));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `${path}/${cleanId}`);
    }
  },

  listenToExpenses(callback: (expenses: Expense[]) => void): () => void {
    const path = 'expenses';
    return onSnapshot(
      collection(db, path),
      (snapshot) => {
        snapshot.docs.forEach((d) => {
          if (d.id === 'exp_1') {
            deleteDoc(d.ref).catch(() => {});
          }
        });
        const items = snapshot.docs
          .map((d) => d.data() as Expense)
          .filter((e) => e.id !== 'exp_1' && !isRecentlyDeleted(e.id));
        items.sort((a, b) => new Date(b.date || 0).getTime() - new Date(a.date || 0).getTime());
        callback(items);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, path);
      }
    );
  },

  // ==================== SUPPLIERS ====================
  async saveSupplier(supplier: Supplier): Promise<void> {
    const path = 'suppliers';
    const cleanId = sanitizeId(supplier.id);
    try {
      const payload = cleanForFirestore({ ...supplier, id: cleanId });
      await setDoc(doc(db, path, cleanId), payload);
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `${path}/${cleanId}`);
    }
  },

  async deleteSupplier(supplierId: string): Promise<void> {
    const path = 'suppliers';
    const cleanId = sanitizeId(supplierId);
    markAsRecentlyDeleted(cleanId);
    markAsRecentlyDeleted(supplierId);
    try {
      await deleteDoc(doc(db, path, cleanId));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `${path}/${cleanId}`);
    }
  },

  listenToSuppliers(callback: (suppliers: Supplier[]) => void): () => void {
    const path = 'suppliers';
    return onSnapshot(
      collection(db, path),
      (snapshot) => {
        const items = snapshot.docs
          .map((d) => d.data() as Supplier)
          .filter((s) => !isRecentlyDeleted(s.id));
        items.sort((a, b) => (a.companyName || '').localeCompare(b.companyName || ''));
        callback(items);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, path);
      }
    );
  },

  // ==================== VENDOR CATEGORIES ====================
  async saveVendorCategory(category: VendorCategory): Promise<void> {
    const path = 'vendor_categories';
    const cleanId = sanitizeId(category.id);
    try {
      const payload = cleanForFirestore({
        ...category,
        id: cleanId,
        createdAt: category.createdAt || new Date().toISOString(),
      });
      await setDoc(doc(db, path, cleanId), payload);
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `${path}/${cleanId}`);
    }
  },

  async deleteVendorCategory(categoryId: string): Promise<void> {
    const path = 'vendor_categories';
    const cleanId = sanitizeId(categoryId);
    markAsRecentlyDeleted(cleanId);
    markAsRecentlyDeleted(categoryId);
    try {
      await deleteDoc(doc(db, path, cleanId));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `${path}/${cleanId}`);
    }
  },

  listenToVendorCategories(callback: (categories: VendorCategory[]) => void): () => void {
    const path = 'vendor_categories';
    return onSnapshot(
      collection(db, path),
      (snapshot) => {
        const items = snapshot.docs
          .map((d) => d.data() as VendorCategory)
          .filter((c) => !isRecentlyDeleted(c.id));
        items.sort((a, b) => (a.name || '').localeCompare(b.name || ''));
        callback(items);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, path);
      }
    );
  },

  // ==================== ROLES ====================
  async saveRole(role: DynamicRole): Promise<void> {
    const path = 'roles';
    const cleanId = sanitizeId(role.id);
    try {
      const payload = cleanForFirestore({ ...role, id: cleanId });
      await setDoc(doc(db, path, cleanId), payload);
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `${path}/${cleanId}`);
    }
  },

  async deleteRole(roleId: string): Promise<void> {
    const path = 'roles';
    const cleanId = sanitizeId(roleId);
    markAsRecentlyDeleted(cleanId);
    markAsRecentlyDeleted(roleId);
    try {
      await deleteDoc(doc(db, path, cleanId));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `${path}/${cleanId}`);
    }
  },

  listenToRoles(callback: (roles: DynamicRole[]) => void): () => void {
    const path = 'roles';
    return onSnapshot(
      collection(db, path),
      (snapshot) => {
        const items = snapshot.docs
          .map((d) => d.data() as DynamicRole)
          .filter((r) => !isRecentlyDeleted(r.id));
        callback(items);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, path);
      }
    );
  },

  // ==================== USERS ====================
  async saveUser(user: User): Promise<void> {
    const path = 'users';
    const cleanId = sanitizeId(user.id);
    try {
      const payload = cleanForFirestore({ ...user, id: cleanId });
      await setDoc(doc(db, path, cleanId), payload);
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `${path}/${cleanId}`);
    }
  },

  async deleteUser(userId: string): Promise<void> {
    const path = 'users';
    const cleanId = sanitizeId(userId);
    markAsRecentlyDeleted(cleanId);
    markAsRecentlyDeleted(userId);
    try {
      await deleteDoc(doc(db, path, cleanId));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `${path}/${cleanId}`);
    }
  },

  async ensureMasterAdminUser(adminUser: User): Promise<void> {
    const path = 'users';
    try {
      const snap = await getDocs(collection(db, path));
      const hasAdmin = snap.docs.some((d) => {
        const u = d.data() as User;
        return u.id === 'usr_admin' || u.username === 'admin' || u.roleId === 'role_admin';
      });
      if (!hasAdmin) {
        console.info('[FirebaseSync] Master Admin missing in Firestore, creating /users/usr_admin...');
        const payload = cleanForFirestore({
          ...adminUser,
          id: 'usr_admin',
          username: 'admin',
          roleId: 'role_admin',
          roleName: 'Owner / Super Admin',
          email: adminUser.email || 'admin@allnoor.com',
          password: 'Admin1234',
          pinCode: '1234',
          status: 'active',
        });
        await setDoc(doc(db, path, 'usr_admin'), payload);
      }
    } catch (e) {
      console.warn('[FirebaseSync] Could not ensure master admin user:', e);
    }
  },

  listenToUsers(callback: (users: User[]) => void): () => void {
    const path = 'users';
    return onSnapshot(
      collection(db, path),
      (snapshot) => {
        const items = snapshot.docs
          .map((d) => d.data() as User)
          .filter((u) => !isRecentlyDeleted(u.id));
        callback(items);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, path);
      }
    );
  },

  // ==================== STOCK ADJUSTMENTS ====================
  async saveStockAdjustment(adj: StockAdjustment): Promise<void> {
    const path = 'stock_adjustments';
    const cleanId = sanitizeId(adj.id);
    try {
      const payload = cleanForFirestore({ ...adj, id: cleanId });
      await setDoc(doc(db, path, cleanId), payload);
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `${path}/${cleanId}`);
    }
  },

  async deleteStockAdjustment(adjId: string): Promise<void> {
    const path = 'stock_adjustments';
    const cleanId = sanitizeId(adjId);
    markAsRecentlyDeleted(cleanId);
    markAsRecentlyDeleted(adjId);
    try {
      await deleteDoc(doc(db, path, cleanId));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `${path}/${cleanId}`);
    }
  },

  listenToStockAdjustments(callback: (adjs: StockAdjustment[]) => void): () => void {
    const path = 'stock_adjustments';
    return onSnapshot(
      collection(db, path),
      (snapshot) => {
        const items = snapshot.docs
          .map((d) => d.data() as StockAdjustment)
          .filter((a) => !isRecentlyDeleted(a.id));
        items.sort((a, b) => new Date(b.date || 0).getTime() - new Date(a.date || 0).getTime());
        callback(items);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, path);
      }
    );
  },

  // ==================== AUDIT LOGS ====================
  async saveAuditLog(log: AuditLog): Promise<void> {
    const path = 'audit_logs';
    const cleanId = sanitizeId(log.id);
    try {
      const payload = cleanForFirestore({ ...log, id: cleanId });
      await setDoc(doc(db, path, cleanId), payload);
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `${path}/${cleanId}`);
    }
  },

  listenToAuditLogs(callback: (logs: AuditLog[]) => void): () => void {
    const path = 'audit_logs';
    return onSnapshot(
      collection(db, path),
      (snapshot) => {
        const items = snapshot.docs.map((d) => d.data() as AuditLog);
        items.sort((a, b) => new Date(b.timestamp || 0).getTime() - new Date(a.timestamp || 0).getTime());
        callback(items.slice(0, 500));
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, path);
      }
    );
  },

  // ==================== DAILY FINANCIAL REPORTS ====================
  async saveDailyFinancialReport(report: DailyFinancialReportRecord): Promise<void> {
    const path = 'daily_financial_reports';
    const cleanId = sanitizeId(report.id || report.reportDate);
    try {
      const payload = cleanForFirestore({
        ...report,
        id: cleanId,
        updatedAt: new Date().toISOString(),
      });
      await setDoc(doc(db, path, cleanId), payload);
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `${path}/${cleanId}`);
    }
  },

  listenToDailyFinancialReports(callback: (reports: DailyFinancialReportRecord[]) => void): () => void {
    const path = 'daily_financial_reports';
    return onSnapshot(
      collection(db, path),
      (snapshot) => {
        const items = snapshot.docs.map((d) => d.data() as DailyFinancialReportRecord);
        items.sort((a, b) => (b.reportDate || '').localeCompare(a.reportDate || ''));
        callback(items);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, path);
      }
    );
  },

  // ==================== DUE MANAGEMENT (DEDICATED COLLECTION) ====================
  async saveDueRecord(due: DueRecord): Promise<void> {
    const path = 'due_management';
    const cleanId = sanitizeId(due.id || due.customerId);
    try {
      const payload = cleanForFirestore({
        ...due,
        id: cleanId,
        updatedAt: new Date().toISOString(),
      });
      await setDoc(doc(db, path, cleanId), payload);
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `${path}/${cleanId}`);
    }
  },

  async deleteDueRecord(dueId: string): Promise<void> {
    const path = 'due_management';
    const cleanId = sanitizeId(dueId);
    markAsRecentlyDeleted(cleanId);
    markAsRecentlyDeleted(dueId);
    try {
      await deleteDoc(doc(db, path, cleanId));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `${path}/${cleanId}`);
    }
  },

  listenToDueRecords(callback: (dues: DueRecord[]) => void): () => void {
    const path = 'due_management';
    return onSnapshot(
      collection(db, path),
      (snapshot) => {
        const items = snapshot.docs
          .map((d) => d.data() as DueRecord)
          .filter((d) => !isRecentlyDeleted(d.id));
        items.sort((a, b) => b.currentDue - a.currentDue);
        callback(items);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, path);
      }
    );
  },

  // ==================== PROFIT & ANALYTICS ====================
  async saveProfitAnalytics(analytics: ProfitAnalyticsRecord): Promise<void> {
    const path = 'profit_analytics';
    const cleanId = sanitizeId(analytics.id || analytics.period);
    try {
      const payload = cleanForFirestore({
        ...analytics,
        id: cleanId,
        updatedAt: new Date().toISOString(),
      });
      await setDoc(doc(db, path, cleanId), payload);
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `${path}/${cleanId}`);
    }
  },

  listenToProfitAnalytics(callback: (analyticsList: ProfitAnalyticsRecord[]) => void): () => void {
    const path = 'profit_analytics';
    return onSnapshot(
      collection(db, path),
      (snapshot) => {
        const items = snapshot.docs.map((d) => d.data() as ProfitAnalyticsRecord);
        callback(items);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, path);
      }
    );
  },

  // ==================== CASH WITHDRAWALS (DAILY FINANCIAL REPORT) ====================
  async saveCashWithdrawal(withdrawal: CashWithdrawal): Promise<void> {
    const path = 'cash_withdrawals';
    const cleanId = sanitizeId(withdrawal.id);
    try {
      const payload = cleanForFirestore({
        ...withdrawal,
        id: cleanId,
      });
      await setDoc(doc(db, path, cleanId), payload);
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `${path}/${cleanId}`);
    }
  },

  async deleteCashWithdrawal(withdrawalId: string): Promise<void> {
    const path = 'cash_withdrawals';
    const cleanId = sanitizeId(withdrawalId);
    markAsRecentlyDeleted(cleanId);
    markAsRecentlyDeleted(withdrawalId);
    try {
      await deleteDoc(doc(db, path, cleanId));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `${path}/${cleanId}`);
    }
  },

  listenToCashWithdrawals(callback: (withdrawals: CashWithdrawal[]) => void): () => void {
    const path = 'cash_withdrawals';
    return onSnapshot(
      collection(db, path),
      (snapshot) => {
        const items = snapshot.docs
          .map((d) => d.data() as CashWithdrawal)
          .filter((w) => !isRecentlyDeleted(w.id));
        items.sort((a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime());
        callback(items);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, path);
      }
    );
  },

  // ==================== BULK SEED & SYNC ====================
  async seedInitialDataIfEmpty(data: {
    settings: CompanySettings;
    categories?: Category[];
    units?: UnitOfMeasure[];
    vendorCategories?: VendorCategory[];
    products?: Product[];
    roles: DynamicRole[];
    users: User[];
    customers?: Customer[];
    suppliers?: Supplier[];
    expenses?: Expense[];
    invoices?: Invoice[];
    customerTransactions?: CustomerLedgerTransaction[];
  }): Promise<boolean> {
    try {
      const snapUsers = await getDocs(collection(db, 'users'));
      if (snapUsers.empty) {
        console.info('Seeding admin account and default roles to clean database...');
        await this.saveCompanySettings(data.settings);
        for (const role of data.roles) {
          await this.saveRole(role);
        }
        for (const user of data.users) {
          await this.saveUser(user);
        }
        if (data.units) {
          for (const u of data.units) {
            await this.saveUnit(u);
          }
        }
        if (data.vendorCategories) {
          for (const vc of data.vendorCategories) {
            await this.saveVendorCategory(vc);
          }
        }
        if (data.suppliers) {
          for (const sup of data.suppliers) {
            await this.saveSupplier(sup);
          }
        }
        return true;
      }

      // Check if units are empty in Firestore and seed them
      const snapUnits = await getDocs(collection(db, 'units'));
      if (snapUnits.empty && data.units && data.units.length > 0) {
        for (const u of data.units) {
          await this.saveUnit(u);
        }
      }

      // Check if vendor categories are empty in Firestore and seed them
      const snapVC = await getDocs(collection(db, 'vendor_categories'));
      if (snapVC.empty && data.vendorCategories && data.vendorCategories.length > 0) {
        for (const vc of data.vendorCategories) {
          await this.saveVendorCategory(vc);
        }
      }

      // Check if suppliers are empty in Firestore and seed initial ones
      const snapSuppliers = await getDocs(collection(db, 'suppliers'));
      if (snapSuppliers.empty && data.suppliers && data.suppliers.length > 0) {
        for (const sup of data.suppliers) {
          await this.saveSupplier(sup);
        }
      }

      return false;
    } catch (err) {
      console.warn('Initial admin seed check (offline/cached):', err);
      return false;
    }
  },

  async pushFullStoreToCloud(data: {
    settings: CompanySettings;
    categories: Category[];
    units?: UnitOfMeasure[];
    vendorCategories?: VendorCategory[];
    products: Product[];
    customers: Customer[];
    invoices: Invoice[];
    customerTransactions: CustomerLedgerTransaction[];
    expenses: Expense[];
    suppliers: Supplier[];
    roles: DynamicRole[];
    users: User[];
  }): Promise<{ success: boolean; count: number }> {
    let count = 0;
    try {
      await this.saveCompanySettings(data.settings);
      count++;

      for (const cat of data.categories) {
        await this.saveCategory(cat);
        count++;
      }
      if (data.units) {
        for (const u of data.units) {
          await this.saveUnit(u);
          count++;
        }
      }
      if (data.vendorCategories) {
        for (const vc of data.vendorCategories) {
          await this.saveVendorCategory(vc);
          count++;
        }
      }
      for (const prod of data.products) {
        await this.saveProduct(prod);
        count++;
      }
      for (const cust of data.customers) {
        await this.saveCustomer(cust);
        count++;
      }
      for (const inv of data.invoices) {
        await this.saveInvoice(inv);
        count++;
      }
      for (const tx of data.customerTransactions) {
        await this.saveCustomerTransaction(tx);
        count++;
      }
      for (const exp of data.expenses) {
        await this.saveExpense(exp);
        count++;
      }
      for (const sup of data.suppliers) {
        await this.saveSupplier(sup);
        count++;
      }
      for (const rol of data.roles) {
        await this.saveRole(rol);
        count++;
      }
      for (const usr of data.users) {
        await this.saveUser(usr);
        count++;
      }

      return { success: true, count };
    } catch (err) {
      console.error('Error during pushFullStoreToCloud:', err);
      return { success: false, count };
    }
  },

  async pullFullStoreFromCloud(): Promise<{
    settings?: CompanySettings;
    categories?: Category[];
    units?: UnitOfMeasure[];
    vendorCategories?: VendorCategory[];
    products?: Product[];
    customers?: Customer[];
    invoices?: Invoice[];
    customerTransactions?: CustomerLedgerTransaction[];
    expenses?: Expense[];
    suppliers?: Supplier[];
    roles?: DynamicRole[];
    users?: User[];
    stockAdjustments?: StockAdjustment[];
  }> {
    const result: {
      settings?: CompanySettings;
      categories?: Category[];
      units?: UnitOfMeasure[];
      vendorCategories?: VendorCategory[];
      products?: Product[];
      customers?: Customer[];
      invoices?: Invoice[];
      customerTransactions?: CustomerLedgerTransaction[];
      expenses?: Expense[];
      suppliers?: Supplier[];
      roles?: DynamicRole[];
      users?: User[];
      stockAdjustments?: StockAdjustment[];
    } = {};

    try {
      const snapCategories = await getDocs(collection(db, 'categories'));
      if (!snapCategories.empty) {
        result.categories = snapCategories.docs.map((d) => d.data() as Category);
      }

      const snapUnits = await getDocs(collection(db, 'units'));
      if (!snapUnits.empty) {
        result.units = snapUnits.docs.map((d) => d.data() as UnitOfMeasure);
      }

      const snapVendorCats = await getDocs(collection(db, 'vendor_categories'));
      if (!snapVendorCats.empty) {
        result.vendorCategories = snapVendorCats.docs.map((d) => d.data() as VendorCategory);
      }

      const snapProducts = await getDocs(collection(db, 'products'));
      if (!snapProducts.empty) {
        result.products = snapProducts.docs.map((d) => d.data() as Product);
      }

      const snapCustomers = await getDocs(collection(db, 'customers'));
      if (!snapCustomers.empty) {
        result.customers = snapCustomers.docs.map((d) => d.data() as Customer);
      }

      const snapInvoices = await getDocs(collection(db, 'invoices'));
      if (!snapInvoices.empty) {
        result.invoices = snapInvoices.docs.map((d) => d.data() as Invoice);
      }

      const snapTx = await getDocs(collection(db, 'customer_transactions'));
      if (!snapTx.empty) {
        result.customerTransactions = snapTx.docs.map(
          (d) => d.data() as CustomerLedgerTransaction
        );
      }

      const snapExpenses = await getDocs(collection(db, 'expenses'));
      if (!snapExpenses.empty) {
        result.expenses = snapExpenses.docs.map((d) => d.data() as Expense);
      }

      const snapSuppliers = await getDocs(collection(db, 'suppliers'));
      if (!snapSuppliers.empty) {
        result.suppliers = snapSuppliers.docs.map((d) => d.data() as Supplier);
      }

      const snapRoles = await getDocs(collection(db, 'roles'));
      if (!snapRoles.empty) {
        result.roles = snapRoles.docs.map((d) => d.data() as DynamicRole);
      }

      const snapUsers = await getDocs(collection(db, 'users'));
      if (!snapUsers.empty) {
        result.users = snapUsers.docs.map((d) => d.data() as User);
      }
    } catch (err) {
      console.warn('Error pulling full store from cloud:', err);
    }

    return result;
  },

  async purgeCloudStoreData(
    defaultSettings?: CompanySettings,
    defaultCategories?: Category[],
    defaultRoles?: DynamicRole[],
    defaultUsers?: User[],
    defaultUnits?: UnitOfMeasure[]
  ): Promise<{
    success: boolean;
    purgedCollections: string[];
    count: number;
  }> {
    const collectionsToPurge = [
      'products',
      'customers',
      'invoices',
      'customer_transactions',
      'expenses',
      'suppliers',
      'vendor_categories',
      'categories',
      'units',
      'stock_adjustments',
      'audit_logs',
      'daily_financial_reports',
      'due_management',
      'profit_analytics',
      'cash_withdrawals',
      'users',
      'roles',
      'settings',
    ];
    let totalDeleted = 0;
    const purged: string[] = [];

    try {
      for (const colName of collectionsToPurge) {
        try {
          const colRef = collection(db, colName);
          const snap = await getDocs(colRef);
          if (!snap.empty) {
            const docs = snap.docs;
            for (let i = 0; i < docs.length; i += 400) {
              const chunk = docs.slice(i, i + 400);
              const batch = writeBatch(db);
              chunk.forEach((d) => batch.delete(d.ref));
              await batch.commit();
            }
            totalDeleted += snap.size;
            purged.push(colName);
          }
        } catch (colErr) {
          console.warn(`Could not purge collection ${colName}:`, colErr);
        }
      }

      // Re-seed default categories if provided
      if (defaultCategories && defaultCategories.length > 0) {
        for (const cat of defaultCategories) {
          await this.saveCategory(cat);
        }
      }

      // Re-seed default units if provided
      if (defaultUnits && defaultUnits.length > 0) {
        for (const u of defaultUnits) {
          await this.saveUnit(u);
        }
      }

      // Re-seed default roles
      if (defaultRoles && defaultRoles.length > 0) {
        for (const role of defaultRoles) {
          await this.saveRole(role);
        }
      }

      // Re-seed default users (admin)
      if (defaultUsers && defaultUsers.length > 0) {
        for (const user of defaultUsers) {
          await this.saveUser(user);
        }
      }

      // Update store settings to default in cloud
      if (defaultSettings) {
        await this.saveCompanySettings(defaultSettings);
      }

      return { success: true, purgedCollections: purged, count: totalDeleted };
    } catch (err) {
      console.error('Error purging cloud store data:', err);
      return { success: false, purgedCollections: purged, count: totalDeleted };
    }
  },
};
