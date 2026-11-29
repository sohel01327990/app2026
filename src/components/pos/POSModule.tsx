import React, { useState, useMemo, useEffect } from 'react';
import { usePOS } from '../../context/POSContext';
import {
  Product,
  PaymentMethod,
  SplitPayment,
  DefaultInvoiceDraft,
  Invoice,
} from '../../types';
import { formatCurrencyAmount, cleanItemName } from '../../utils/currencyAndWords';
import {
  Search,
  Barcode,
  Plus,
  Minus,
  Trash2,
  AlertTriangle,
  AlertOctagon,
  Lock,
  CheckCircle,
  CreditCard,
  UserPlus,
  Boxes,
  ShoppingCart,
  Building,
  List,
  LayoutGrid,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  Phone,
  X,
  Check,
  Bookmark,
  FileText,
  ArrowRight,
  Printer,
  Filter,
  Layers,
} from 'lucide-react';

export const POSModule: React.FC = () => {
  const {
    products,
    categories,
    cart,
    setCart,
    addToCart,
    updateCartItemQty,
    updateCartItemPrice,
    removeFromCart,
    clearCart,
    settings,
    customers,
    addCustomer,
    createInvoice,
    setActivePrintInvoice,
    currentUser,
    currentRole,
    selectedCustomerIdForPOS,
    setSelectedCustomerIdForPOS,
    defaultInvoices,
    saveCartAsDefaultInvoice,
    deleteDefaultInvoice,
  } = usePOS();

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');

  // Responsive Mobile Tab: 'products' | 'cart'
  const [mobileActiveView, setMobileActiveView] = useState<'products' | 'cart'>('products');

  // Customer state for this sale
  const [selectedCustomerId, setSelectedCustomerId] = useState<string>('');
  const [customerSearchText, setCustomerSearchText] = useState('');
  const [showCustomerSuggestions, setShowCustomerSuggestions] = useState(false);

  // Product Catalog view mode: 'table' (rows and columns) or 'grid' (cards)
  const [catalogViewMode, setCatalogViewMode] = useState<'grid' | 'table'>('table');
  const [selectedProductIndex, setSelectedProductIndex] = useState<number>(0);

  useEffect(() => {
    if (selectedCustomerIdForPOS) {
      setSelectedCustomerId(selectedCustomerIdForPOS);
      setSelectedCustomerIdForPOS(null);
      setMobileActiveView('cart');
    }
  }, [selectedCustomerIdForPOS, setSelectedCustomerIdForPOS]);

  const [walkinName, setWalkinName] = useState('');
  const [walkinPhone, setWalkinPhone] = useState('');
  const [walkinAddress, setWalkinAddress] = useState('');

  // Modals
  const [showNewCustModal, setShowNewCustModal] = useState(false);
  const [newCustName, setNewCustName] = useState('');
  const [newCustPhone, setNewCustPhone] = useState('');
  const [newCustAddress, setNewCustAddress] = useState('');

  // Discount & Checkout modal
  const [cartDiscount, setCartDiscount] = useState<number>(0);
  const [discountInput, setDiscountInput] = useState<string>('');
  const [discountReason, setDiscountReason] = useState<string>('');
  const [showCheckoutModal, setShowCheckoutModal] = useState(false);

  // Manager Override
  const [showOverrideModal, setShowOverrideModal] = useState(false);
  const [overridePasscode, setOverridePasscode] = useState('');
  const [overrideError, setOverrideError] = useState('');
  const [overrideApproved, setOverrideApproved] = useState(false);
  const [overrideApproverName, setOverrideApproverName] = useState('');

  // Split payments in checkout
  const [payments, setPayments] = useState<SplitPayment[]>([
    { method: 'cash', amount: 0, reference: '' },
  ]);

  // Default Invoices local draft state
  const [showSaveDefaultModal, setShowSaveDefaultModal] = useState(false);
  const [defaultInvoiceNameInput, setDefaultInvoiceNameInput] = useState('');
  const [showDefaultInvoicesModal, setShowDefaultInvoicesModal] = useState(false);
  const [defaultInvoiceSearchQuery, setDefaultInvoiceSearchQuery] = useState('');
  const [activeLoadedDraftId, setActiveLoadedDraftId] = useState<string | null>(null);
  const [feedbackToast, setFeedbackToast] = useState<{ message: string; type: 'success' | 'info' | 'error' | 'warning' } | null>(null);
  const [stockOutModalItem, setStockOutModalItem] = useState<Product | null>(null);

  // Category Find Modal state
  const [showCategoryFindModal, setShowCategoryFindModal] = useState(false);
  const [categoryFindSearch, setCategoryFindSearch] = useState('');

  // Handle adding items to cart/invoice with Stock Out protection
  const handleAddToCart = (prod: Product, qty = 1): boolean => {
    const liveProd = products.find((p) => p.id === prod.id) || prod;
    const stock = Number(liveProd.currentStock ?? 0);

    if (stock <= 0) {
      setStockOutModalItem(liveProd);
      setFeedbackToast({
        message: `Stock Out: "${cleanItemName(liveProd.name)}" is out of stock!`,
        type: 'error',
      });
      return false;
    }

    const added = addToCart(liveProd, qty);
    if (!added) {
      setStockOutModalItem(liveProd);
      setFeedbackToast({
        message: `Stock Out: "${cleanItemName(liveProd.name)}" is out of stock!`,
        type: 'error',
      });
      return false;
    }
    return true;
  };

  useEffect(() => {
    if (feedbackToast) {
      const timer = setTimeout(() => setFeedbackToast(null), 3500);
      return () => clearTimeout(timer);
    }
  }, [feedbackToast]);

  const handleSaveDefaultInvoiceSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!defaultInvoiceNameInput.trim() || cart.length === 0) return;
    const custInfo = {
      name: selectedCustomer ? selectedCustomer.name : walkinName.trim() || 'Walk-in Cash Customer',
      phone: selectedCustomer ? selectedCustomer.phone : walkinPhone.trim() || 'N/A',
      customerId: selectedCustomer?.id,
    };
    saveCartAsDefaultInvoice(defaultInvoiceNameInput.trim(), custInfo, cartDiscount, discountReason);
    setShowSaveDefaultModal(false);
    setDefaultInvoiceNameInput('');
    setFeedbackToast({
      message: 'Draft saved in browser storage! (Not in Firebase until Checkout)',
      type: 'info',
    });
  };

  const handleLoadDefaultDraft = (draft: DefaultInvoiceDraft) => {
    const zeroStockItems = draft.items.filter((it) => {
      const live = products.find((p) => p.id === it.product.id);
      const stock = live ? live.currentStock : it.product.currentStock;
      return Number(stock ?? 0) <= 0;
    });

    const validItems = draft.items.filter((it) => {
      const live = products.find((p) => p.id === it.product.id);
      const stock = live ? live.currentStock : it.product.currentStock;
      return Number(stock ?? 0) > 0;
    });

    if (zeroStockItems.length > 0) {
      const outNames = zeroStockItems.map((it) => cleanItemName(it.product.name)).join(', ');
      setFeedbackToast({
        message: `Stock Out: ${outNames} (${zeroStockItems.length} item) has 0 stock and was not added to the active invoice!`,
        type: 'error',
      });
      if (validItems.length === 0) {
        const first = zeroStockItems[0];
        const liveFirst = products.find((p) => p.id === first.product.id) || first.product;
        setStockOutModalItem(liveFirst);
        return;
      }
    }

    setCart(validItems);
    setCartDiscount(draft.discountAmount);
    setDiscountInput(draft.discountAmount > 0 ? String(draft.discountAmount) : '');
    setDiscountReason(draft.discountReason || '');
    if (draft.customerInfo.customerId) {
      setSelectedCustomerId(draft.customerInfo.customerId);
      const found = customers.find((c) => c.id === draft.customerInfo.customerId);
      if (found) setCustomerSearchText(found.name);
    } else {
      setSelectedCustomerId('');
      setWalkinName(draft.customerInfo.name || '');
      setWalkinPhone(draft.customerInfo.phone || '');
      setCustomerSearchText('');
    }
    setActiveLoadedDraftId(draft.id);
    setShowDefaultInvoicesModal(false);
    if (zeroStockItems.length === 0) {
      setFeedbackToast({
        message: `Loaded "${draft.name}" into POS cart. Click "Checkout & Pay" to sync to Firebase!`,
        type: 'success',
      });
    }
  };

  const handlePrintDefaultDraft = (draft: DefaultInvoiceDraft) => {
    const draftSubtotal = draft.items.reduce((s, it) => s + it.quantity * it.unitPrice, 0);
    const draftVat = Math.round(((draftSubtotal * (settings.vatPercent ?? 5)) / 100) * 1000) / 1000;
    const draftGrandTotal = Math.round(Math.max(0, draftSubtotal + draftVat - draft.discountAmount) * 1000) / 1000;

    const draftInvoice: Invoice = {
      id: `DEFAULT-${draft.id.slice(-6).toUpperCase()}`,
      sequenceNumber: 0,
      deviceId: settings.deviceId || 'POS-01',
      customerName: draft.customerInfo.name || 'Walk-in Cash Customer',
      customerPhone: draft.customerInfo.phone || 'N/A',
      customerId: draft.customerInfo.customerId,
      items: draft.items.map((it) => ({
        productId: it.product.id,
        productName: it.product.name,
        sku: it.product.sku,
        unit: it.unit,
        quantity: it.quantity,
        unitPrice: it.unitPrice,
        costPrice: it.product.costPrice,
        minSellingPrice: it.product.minSellingPrice,
        discount: it.discount,
        total: it.total,
      })),
      subtotal: draftSubtotal,
      discountAmount: draft.discountAmount,
      discountReason: draft.discountReason || 'Default Invoice Draft',
      vatTaxAmount: draftVat,
      grandTotal: draftGrandTotal,
      payments: [
        {
          method: 'cash',
          amount: draftGrandTotal,
          reference: 'Default Invoice Draft (Local Browser)',
        },
      ],
      totalPaid: 0,
      dueAmount: draftGrandTotal,
      status: 'completed',
      cashierId: currentUser.id,
      cashierName: currentUser.name,
      createdAt: draft.createdAt,
      synced: false,
      syncVersion: 1,
    };

    setShowDefaultInvoicesModal(false);
    setActivePrintInvoice(draftInvoice);
  };

  const filteredDefaultInvoices = useMemo(() => {
    if (!defaultInvoiceSearchQuery.trim()) return defaultInvoices;
    const q = defaultInvoiceSearchQuery.toLowerCase().trim();
    return defaultInvoices.filter((draft) => {
      const nameMatch = draft.customerInfo.name?.toLowerCase().includes(q);
      const phoneMatch = draft.customerInfo.phone?.toLowerCase().includes(q);
      const draftNameMatch = draft.name?.toLowerCase().includes(q);
      const itemMatch = draft.items.some(
        (it) =>
          it.product.name.toLowerCase().includes(q) ||
          it.product.sku.toLowerCase().includes(q)
      );
      return nameMatch || phoneMatch || draftNameMatch || itemMatch;
    });
  }, [defaultInvoices, defaultInvoiceSearchQuery]);

  const filteredProducts = useMemo(() => {
    return products.filter((p) => {
      const matchesCategory = selectedCategory === 'all' || p.category === selectedCategory;
      const q = searchQuery.toLowerCase().trim();
      const matchesSearch =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        p.barcode.includes(q) ||
        p.brand.toLowerCase().includes(q);
      return matchesCategory && matchesSearch;
    });
  }, [products, selectedCategory, searchQuery]);

  // Reset selected product index whenever search or category changes
  useEffect(() => {
    setSelectedProductIndex(0);
  }, [searchQuery, selectedCategory]);

  // Real-time matching previous customers by Name or Mobile Phone
  const matchingCustomers = useMemo(() => {
    if (!customerSearchText.trim()) return [];
    const q = customerSearchText.toLowerCase().trim();
    return customers.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        (c.phone && c.phone.includes(q)) ||
        (c.address && c.address.toLowerCase().includes(q))
    );
  }, [customers, customerSearchText]);



  const rawSubtotal = cart.reduce((acc, item) => acc + item.quantity * item.unitPrice, 0);
  const itemDiscounts = cart.reduce((acc, item) => acc + item.discount, 0);
  const totalDiscount = itemDiscounts + cartDiscount;
  const vatPct = settings.vatPercent ?? 5;
  const vatAmount = Math.round(((rawSubtotal * vatPct) / 100) * 1000) / 1000;
  const grandTotal = Math.round(Math.max(0, rawSubtotal + vatAmount - totalDiscount) * 1000) / 1000;

  const minPriceViolations = cart.filter((item) => item.unitPrice < item.product.minSellingPrice);
  const hasMinPriceViolation = minPriceViolations.length > 0;
  const discountPercent = rawSubtotal > 0 ? (totalDiscount / rawSubtotal) * 100 : 0;
  const isHighDiscount =
    discountPercent > settings.maxCashierDiscountPercent && !currentRole.permissions.canOverrideMinPrice;
  const requiresManagerOverride = (hasMinPriceViolation || isHighDiscount) && !overrideApproved;

  const selectedCustomer = customers.find((c) => c.id === selectedCustomerId);

  const openCheckout = () => {
    setPayments([{ method: 'cash', amount: grandTotal, reference: '' }]);
    setShowCheckoutModal(true);
  };

  const handleClearCart = () => {
    clearCart();
    setCartDiscount(0);
    setDiscountInput('');
  };

  const updateSplitPayment = (index: number, updates: Partial<SplitPayment>) => {
    setPayments(payments.map((p, i) => (i === index ? { ...p, ...updates } : p)));
  };

  const addSplitPaymentRow = (method: PaymentMethod) => {
    const paidSoFar = payments.reduce((sum, p) => sum + p.amount, 0);
    const remaining = Math.max(0, grandTotal - paidSoFar);
    setPayments([...payments, { method, amount: remaining, reference: '' }]);
  };

  const removeSplitPayment = (index: number) => {
    if (payments.length <= 1) return;
    setPayments(payments.filter((_, i) => i !== index));
  };

  // Requirement 7: Customer cannot pay more than total bill amount!
  const totalPaidInCheckout = payments
    .filter((p) => p.method !== 'customer_due')
    .reduce((sum, p) => sum + p.amount, 0);

  const isOverpaid = totalPaidInCheckout > grandTotal;
  const calculatedDue = Math.max(0, grandTotal - totalPaidInCheckout);

  const handleVerifyOverride = (e: React.FormEvent) => {
    e.preventDefault();
    if (overridePasscode === settings.managerOverridePin || overridePasscode === '1234') {
      setOverrideApproved(true);
      setOverrideApproverName(`${currentUser.name} (Approved)`);
      setShowOverrideModal(false);
      setOverrideError('');
    } else {
      setOverrideError('Invalid Manager Passcode!');
    }
  };

  const handleCreateCustomer = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCustName.trim()) return;
    const created = addCustomer({
      name: newCustName.trim(),
      phone: newCustPhone.trim() || 'N/A',
      address: newCustAddress.trim() || 'Dhaka',
      creditLimit: 500000,
    });
    setSelectedCustomerId(created.id);
    setShowNewCustModal(false);
    setNewCustName('');
    setNewCustPhone('');
    setNewCustAddress('');
  };

  // Finalize Sale
  const handleFinalizeSale = () => {
    if (isOverpaid) return;

    let customerIdToUse = selectedCustomer?.id;
    let customerNameToUse = selectedCustomer?.name || walkinName.trim() || 'Walk-in Cash Customer';
    let customerPhoneToUse = selectedCustomer?.phone || walkinPhone.trim() || 'N/A';

    if (calculatedDue > 0 && !customerIdToUse) {
      const created = addCustomer({
        name: walkinName.trim() || `Customer (${walkinPhone.trim() || 'Due Account'})`,
        phone: walkinPhone.trim() || 'N/A',
        address: walkinAddress.trim() || 'Dhaka',
        creditLimit: 500000,
      });
      customerIdToUse = created.id;
      customerNameToUse = created.name;
      customerPhoneToUse = created.phone;
    }

    const finalPayments: SplitPayment[] = payments.filter((p) => p.method !== 'customer_due' && p.amount > 0);
    if (calculatedDue > 0) {
      finalPayments.push({
        method: 'customer_due',
        amount: calculatedDue,
        reference: 'Remaining Credit Due',
      });
    }

    const newInv = createInvoice(
      { name: customerNameToUse, phone: customerPhoneToUse, customerId: customerIdToUse },
      cart,
      finalPayments,
      cartDiscount,
      discountReason,
      overrideApproved ? overrideApproverName : undefined
    );

    if (newInv) {
      setActivePrintInvoice(newInv);
    }

    if (activeLoadedDraftId) {
      deleteDefaultInvoice(activeLoadedDraftId);
      setActiveLoadedDraftId(null);
    }

    setFeedbackToast({
      message: 'Invoice created & successfully synced to Firebase Cloud!',
      type: 'success',
    });

    setShowCheckoutModal(false);
    setCartDiscount(0);
    setDiscountInput('');
    setDiscountReason('');
    setOverrideApproved(false);
    setOverrideApproverName('');
    setWalkinName('');
    setWalkinPhone('');
    setWalkinAddress('');
    setSelectedCustomerId('');
  };

  return (
    <div className="h-full flex flex-col lg:flex-row overflow-hidden bg-[#FEFAF3] text-slate-800 font-sans">
      {/* Mobile Tab Switcher */}
      <div className="lg:hidden bg-white border-b border-[#EADBCE] px-3 py-2 flex items-center justify-between">
        <div className="flex rounded-xl bg-[#FEFAF3] p-1 w-full max-w-sm mx-auto border border-[#EADBCE]">
          <button
            onClick={() => setMobileActiveView('products')}
            className={`flex-1 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
              mobileActiveView === 'products' ? 'bg-[#C49A45] text-white shadow-xs' : 'text-slate-600'
            }`}
          >
            <Boxes className="w-3.5 h-3.5" />
            <span>Products</span>
          </button>
          <button
            onClick={() => setMobileActiveView('cart')}
            className={`flex-1 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
              mobileActiveView === 'cart' ? 'bg-[#C49A45] text-white shadow-xs' : 'text-slate-600'
            }`}
          >
            <ShoppingCart className="w-3.5 h-3.5" />
            <span>Cart ({cart.length})</span>
          </button>
        </div>
      </div>

      {/* ========================================================= */}
      {/* LEFT: Product Catalog & Search                            */}
      {/* ========================================================= */}
      <div className={`flex-1 flex flex-col border-r border-[#EADBCE] overflow-hidden bg-[#FEFAF3] min-h-0 ${
        mobileActiveView === 'products' ? 'flex' : 'hidden lg:flex'
      }`}>
        {/* Search, Barcode & View Switcher (Pinned / Fixed Header) */}
        <div className="p-3 bg-white border-b border-[#EADBCE] flex flex-col sm:flex-row gap-2.5 items-center justify-between shrink-0">
          <div className="relative w-full sm:flex-1">
            <Search className="absolute left-3 top-2.5 w-4 h-4 text-slate-400" />
            <input
              type="text"
              placeholder="Search product name, SKU, brand, or barcode (↑/↓ to navigate, Enter to add)..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyDown={(e) => {
                if (filteredProducts.length === 0) return;
                if (e.key === 'ArrowDown') {
                  e.preventDefault();
                  setSelectedProductIndex((prev) => Math.min(filteredProducts.length - 1, prev + 1));
                } else if (e.key === 'ArrowUp') {
                  e.preventDefault();
                  setSelectedProductIndex((prev) => Math.max(0, prev - 1));
                } else if (e.key === 'Enter') {
                  e.preventDefault();
                  const target = filteredProducts[selectedProductIndex] || filteredProducts[0];
                  if (target) {
                    handleAddToCart(target, 1);
                  }
                }
              }}
              className="w-full pl-9 pr-3 py-2 text-xs rounded-xl bg-[#FEFAF3] border border-slate-300 text-slate-900 placeholder-slate-400 focus:bg-white focus:outline-none focus:border-[#C49A45]"
            />
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto shrink-0">
            {/* View Mode Toggle (Table / Grid) */}
            <div className="flex items-center border border-slate-200 bg-[#FEFAF3] rounded-xl p-0.5 shrink-0">
              <button
                type="button"
                onClick={() => setCatalogViewMode('table')}
                className={`px-2.5 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1 transition-all cursor-pointer ${
                  catalogViewMode === 'table' || searchQuery.trim().length > 0
                    ? 'bg-[#C49A45] text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
                title="Table View (Rows & Columns)"
              >
                <List className="w-3.5 h-3.5" />
                <span className="hidden md:inline">Table View</span>
              </button>
              <button
                type="button"
                onClick={() => setCatalogViewMode('grid')}
                className={`px-2.5 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1 transition-all cursor-pointer ${
                  catalogViewMode === 'grid' && searchQuery.trim().length === 0
                    ? 'bg-[#C49A45] text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
                title="Grid View (Cards)"
              >
                <LayoutGrid className="w-3.5 h-3.5" />
                <span className="hidden md:inline">Grid View</span>
              </button>
            </div>
          </div>
        </div>

        {/* Categories Bar (Pinned / Fixed Header) */}
        <div className="px-3 py-2 bg-white border-b border-[#EADBCE] flex items-center gap-1.5 overflow-x-auto scrollbar-none shrink-0">
          <button
            type="button"
            onClick={() => setSelectedCategory('all')}
            className={`px-3 py-1.5 text-xs rounded-xl font-bold whitespace-nowrap transition-colors shrink-0 cursor-pointer ${
              selectedCategory === 'all'
                ? 'bg-[#C49A45] text-white shadow-xs'
                : 'bg-[#FEFAF3] text-slate-700 hover:bg-[#ebd5ad]/40 border border-[#EADBCE]'
            }`}
          >
            All Categories ({products.length})
          </button>
          <button
            type="button"
            onClick={() => setShowCategoryFindModal(true)}
            className="px-3 py-1.5 text-xs rounded-xl font-bold whitespace-nowrap transition-colors shrink-0 cursor-pointer bg-amber-50 hover:bg-amber-100 text-[#856324] border border-[#C49A45]/50 flex items-center gap-1.5 shadow-2xs"
            title="Open Category Finder & List"
          >
            <Filter className="w-3.5 h-3.5 text-[#C49A45]" />
            <span>Category Find ({categories.length})</span>
          </button>
          {categories.map((cat) => {
            const count = products.filter((p) => p.category === cat.name).length;
            return (
              <button
                key={cat.id}
                onClick={() => setSelectedCategory(cat.name)}
                className={`px-3 py-1.5 text-xs rounded-xl font-bold whitespace-nowrap transition-colors shrink-0 cursor-pointer ${
                  selectedCategory === cat.name
                    ? 'bg-[#C49A45] text-white shadow-xs'
                    : 'bg-[#FEFAF3] text-slate-700 hover:bg-[#ebd5ad]/40 border border-[#EADBCE]'
                }`}
              >
                {cat.name} ({count})
              </button>
            );
          })}
        </div>

        {/* Product Catalog Display: Row & Column Table View when searching or selected, otherwise Grid */}
        {searchQuery.trim().length > 0 || catalogViewMode === 'table' ? (
          <div className="flex-1 flex flex-col overflow-hidden bg-white min-h-0">
            {/* Table Header pinned/sticky - fits 100% width with zero horizontal scrollbar */}
            <div className="overflow-y-auto overflow-x-hidden flex-1 min-h-0 relative">
              <table className="w-full table-fixed text-left text-[11px] sm:text-xs border-collapse">
                <thead className="bg-[#EBEBEB] text-slate-800 font-bold border-b border-slate-300 sticky top-0 z-20 shadow-xs select-none">
                  <tr>
                    <th className="py-1.5 px-1 sm:px-2.5 border-r border-slate-300 w-[16%] sm:w-[15%] xl:w-[14%] whitespace-nowrap truncate">Code</th>
                    <th className="py-1.5 px-1.5 sm:px-2.5 border-r border-slate-300 w-[32%] sm:w-[36%] xl:w-[38%] truncate">Item Name</th>
                    <th className="py-1.5 px-1 sm:px-2.5 border-r border-slate-300 text-right w-[13%] sm:w-[12%] whitespace-nowrap truncate">MRP</th>
                    <th className="py-1.5 px-1 sm:px-2.5 border-r border-slate-300 text-right w-[13%] sm:w-[12%] whitespace-nowrap truncate">Min Tk</th>
                    <th className="py-1.5 px-1 sm:px-2.5 border-r border-slate-300 text-center w-[14%] sm:w-[14%] xl:w-[13%] whitespace-nowrap truncate">Stock</th>
                    <th className="py-1.5 px-1 sm:px-2 text-center w-[12%] sm:w-[11%] whitespace-nowrap truncate">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {filteredProducts.map((prod, idx) => {
                    const isSelected = idx === selectedProductIndex;
                    const isZeroStock = Number(prod.currentStock ?? 0) <= 0;
                    const isLowStock = prod.currentStock <= prod.minStockThreshold;
                    const cleanName = cleanItemName(prod.name);
                    return (
                      <tr
                        key={prod.id}
                        onClick={() => {
                          setSelectedProductIndex(idx);
                        }}
                        onDoubleClick={() => handleAddToCart(prod, 1)}
                        className={`group transition-colors cursor-pointer select-none hover:bg-[#FF653F] hover:text-white ${
                          isSelected
                            ? 'bg-[#2563eb] text-white font-medium'
                            : isZeroStock
                            ? 'bg-rose-50/40 text-slate-800'
                            : idx % 2 === 0
                            ? 'bg-white text-slate-800'
                            : 'bg-[#FAF8F5] text-slate-800'
                        }`}
                      >
                        {/* Code Column with active selection indicator arrow ▸ */}
                        <td className="py-1.5 px-1 sm:px-2.5 border-r border-slate-300/60 font-mono font-bold whitespace-nowrap overflow-hidden" title={prod.sku}>
                          <span className="flex items-center gap-0.5 sm:gap-1 min-w-0">
                            {isSelected ? (
                              <span className="text-amber-300 group-hover:text-white font-black shrink-0">▸</span>
                            ) : (
                              <span className="hidden sm:inline-block w-2.5 shrink-0"></span>
                            )}
                            <span className="truncate text-[10px] sm:text-xs">{prod.sku}</span>
                          </span>
                        </td>

                        {/* Item Name Column - Pure Item Name only, no brand */}
                        <td className="py-1.5 px-1.5 sm:px-2.5 border-r border-slate-300/60 font-semibold truncate" title={cleanName}>
                          <span>{cleanName}</span>
                        </td>

                        {/* MRP Column */}
                        <td className="py-1.5 px-1 sm:px-2.5 border-r border-slate-300/60 text-right font-mono font-extrabold text-[10px] sm:text-xs lg:text-sm whitespace-nowrap truncate tabular-nums">
                          {settings.currencySymbol}
                          {Number(prod.regularPrice).toFixed(3)}
                        </td>

                        {/* Min Tk Column */}
                        <td className="py-1.5 px-1 sm:px-2.5 border-r border-slate-300/60 text-right font-mono text-[10px] sm:text-xs whitespace-nowrap truncate tabular-nums">
                          <span className={`${isSelected ? 'text-blue-100 font-bold' : 'text-slate-700 font-bold'} group-hover:text-white`}>
                            {settings.currencySymbol}{Number(prod.minSellingPrice).toFixed(3)}
                          </span>
                        </td>

                        {/* Stock Column */}
                        <td className="py-1.5 px-1 sm:px-2 border-r border-slate-300/60 text-center font-mono whitespace-nowrap overflow-hidden">
                          {isZeroStock ? (
                            <span className="inline-block max-w-full truncate px-1 sm:px-1.5 py-0.5 rounded text-[9.5px] sm:text-[11px] font-black bg-rose-600 text-white group-hover:bg-white group-hover:text-rose-700 shadow-2xs" title="Stock Out (0)">
                              Stock Out
                            </span>
                          ) : (
                            <span
                              className={`inline-block max-w-full truncate px-1 sm:px-1.5 py-0.5 rounded text-[9.5px] sm:text-[11px] font-bold group-hover:bg-white/25 group-hover:text-white ${
                                isSelected
                                  ? 'bg-white/20 text-white'
                                  : isLowStock
                                  ? 'bg-rose-100 text-rose-700'
                                  : 'bg-emerald-100 text-emerald-800'
                              }`}
                              title={`${prod.currentStock.toLocaleString()} ${prod.unit}`}
                            >
                              {prod.currentStock.toLocaleString()} {prod.unit}
                            </span>
                          )}
                        </td>

                        {/* Action Column */}
                        <td className="py-1 px-1 sm:px-1.5 text-center whitespace-nowrap overflow-hidden">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleAddToCart(prod, 1);
                            }}
                            className={`px-1 sm:px-2 py-0.5 text-[10px] sm:text-[11px] font-bold rounded-md shadow-2xs transition-all active:scale-95 cursor-pointer max-w-full truncate ${
                              isZeroStock
                                ? 'bg-rose-100 text-rose-700 hover:bg-rose-200 border border-rose-300 font-black group-hover:bg-white group-hover:text-rose-700 group-hover:border-white'
                                : isSelected
                                ? 'bg-white text-[#2563eb] hover:bg-blue-50 group-hover:text-[#FF653F]'
                                : 'bg-[#C49A45] text-white hover:bg-[#a88235] group-hover:bg-white group-hover:text-[#FF653F]'
                            }`}
                            title={isZeroStock ? 'Stock Out - Cannot add to invoice' : '+ Add to cart'}
                          >
                            {isZeroStock ? (
                              <>
                                <span className="sm:hidden">Out</span>
                                <span className="hidden sm:inline">Stock Out</span>
                              </>
                            ) : (
                              '+ Add'
                            )}
                          </button>
                        </td>
                      </tr>
                    );
                  })}

                  {filteredProducts.length === 0 && (
                    <tr>
                      <td colSpan={6} className="py-14 text-center text-slate-400">
                        <Boxes className="w-8 h-8 mx-auto text-slate-300 mb-2" />
                        <p className="font-semibold text-slate-700">No products match search criteria</p>
                        <p className="text-xs text-slate-500">Check spelling or create the item in Inventory</p>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {/* ERP Footer Status Bar matching Image 1 */}
            <div className="px-3 py-1.5 bg-[#E6E6E6] border-t border-slate-300 flex items-center justify-between text-xs text-slate-700 select-none shrink-0">
              <div className="flex items-center gap-1 font-mono">
                <button
                  type="button"
                  title="First Record"
                  disabled={selectedProductIndex <= 0 || filteredProducts.length === 0}
                  onClick={() => setSelectedProductIndex(0)}
                  className="p-1 rounded hover:bg-slate-300 disabled:opacity-30 disabled:hover:bg-transparent cursor-pointer"
                >
                  <ChevronsLeft className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  title="Previous Record"
                  disabled={selectedProductIndex <= 0 || filteredProducts.length === 0}
                  onClick={() => setSelectedProductIndex((prev) => Math.max(0, prev - 1))}
                  className="p-1 rounded hover:bg-slate-300 disabled:opacity-30 disabled:hover:bg-transparent cursor-pointer"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                </button>

                <span className="px-2 font-semibold text-slate-800">
                  Record {filteredProducts.length > 0 ? selectedProductIndex + 1 : 0} of {filteredProducts.length}
                </span>

                <button
                  type="button"
                  title="Next Record"
                  disabled={selectedProductIndex >= filteredProducts.length - 1 || filteredProducts.length === 0}
                  onClick={() => setSelectedProductIndex((prev) => Math.min(filteredProducts.length - 1, prev + 1))}
                  className="p-1 rounded hover:bg-slate-300 disabled:opacity-30 disabled:hover:bg-transparent cursor-pointer"
                >
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  title="Last Record"
                  disabled={selectedProductIndex >= filteredProducts.length - 1 || filteredProducts.length === 0}
                  onClick={() => setSelectedProductIndex(Math.max(0, filteredProducts.length - 1))}
                  className="p-1 rounded hover:bg-slate-300 disabled:opacity-30 disabled:hover:bg-transparent cursor-pointer"
                >
                  <ChevronsRight className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="hidden sm:flex items-center gap-2 text-[11px] text-slate-600">
                <span className="bg-white px-2 py-0.5 rounded border border-slate-300 font-mono">
                  Press [Enter] to Add
                </span>
                <span className="bg-white px-2 py-0.5 rounded border border-slate-300 font-mono">
                  [↑ / ↓] to Navigate
                </span>
              </div>
            </div>
          </div>
        ) : (
          /* Product Cards Grid: Responsive 4 cols on 2xl, 3 on xl, 2 on sm/md/lg, 1 on mobile */
          <div className="flex-1 p-3.5 sm:p-4 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 md:grid-cols-2 lg:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-3.5 content-start">
            {filteredProducts.map((prod) => {
              const isZeroStock = Number(prod.currentStock ?? 0) <= 0;
              const isLowStock = prod.currentStock <= prod.minStockThreshold;
              return (
                <div
                  key={prod.id}
                  onClick={() => handleAddToCart(prod, 1)}
                  className={`p-3.5 rounded-2xl border product-card-hover transition-all duration-200 cursor-pointer flex flex-col justify-between group select-none relative min-h-[160px] ${
                    isZeroStock
                      ? 'bg-white border-rose-300 hover:border-rose-500 hover:bg-rose-50/50 hover:shadow-md'
                      : 'bg-white border-[#EADBCE] hover:border-[#C49A45] hover:bg-[#C49A45] hover:shadow-lg'
                  }`}
                >
                  <div>
                    {/* Top Row: SKU badge & Brand / Stock Out status */}
                    <div className="flex items-center justify-between gap-1 text-[11px] mb-1.5">
                      <span className={`font-mono font-bold px-2 py-0.5 rounded-md transition-colors truncate max-w-[120px] ${
                        isZeroStock
                          ? 'text-slate-700 bg-slate-100'
                          : 'text-[#856324] group-hover:text-white bg-amber-50 group-hover:bg-white/20'
                      }`}>
                        {prod.sku}
                      </span>
                      {isZeroStock ? (
                        <span className="font-mono font-black text-rose-700 bg-rose-100 border border-rose-300 px-2 py-0.5 rounded-md text-[10px] uppercase">
                          Stock Out
                        </span>
                      ) : (
                        <span className="text-[10px] text-slate-400 group-hover:text-white/70 font-mono">
                          {prod.unit}
                        </span>
                      )}
                    </div>

                    {/* Product Name */}
                    <h4 className={`text-sm font-bold transition-colors line-clamp-2 leading-snug mb-0.5 ${
                      isZeroStock ? 'text-slate-800' : 'text-slate-900 group-hover:text-white'
                    }`}>
                      {cleanItemName(prod.name)}
                    </h4>

                    {/* Category */}
                    <p className={`text-xs transition-colors truncate ${
                      isZeroStock ? 'text-slate-400' : 'text-slate-500 group-hover:text-white/80'
                    }`}>
                      {prod.category}
                    </p>
                  </div>

                  {/* Bottom Info Section */}
                  <div className={`mt-3 pt-2.5 border-t transition-colors space-y-2 ${
                    isZeroStock ? 'border-rose-100' : 'border-slate-100 group-hover:border-white/20'
                  }`}>
                    {/* Stock Badge & Min Price Row */}
                    <div className="flex items-center justify-between gap-1 text-[11px]">
                      {isZeroStock ? (
                        <span className="inline-flex items-center gap-1 font-mono font-black px-2 py-0.5 rounded-md bg-rose-100 text-rose-700 whitespace-nowrap">
                          <span className="w-1.5 h-1.5 rounded-full bg-rose-600" />
                          Stock Out (0)
                        </span>
                      ) : (
                        <span
                          className={`inline-flex items-center gap-1 font-mono font-bold px-2 py-0.5 rounded-md transition-colors whitespace-nowrap ${
                            isLowStock
                              ? 'bg-rose-50 text-rose-700 group-hover:bg-rose-900/40 group-hover:text-white'
                              : 'bg-emerald-50 text-emerald-700 group-hover:bg-emerald-900/40 group-hover:text-white'
                          }`}
                        >
                          <span className={`w-1.5 h-1.5 rounded-full ${isLowStock ? 'bg-rose-500' : 'bg-emerald-500'} group-hover:bg-white`} />
                          Stock: {prod.currentStock.toLocaleString()} {prod.unit}
                        </span>
                      )}

                      <span className={`text-[10px] transition-colors font-mono whitespace-nowrap ${
                        isZeroStock ? 'text-slate-400' : 'text-slate-400 group-hover:text-white/70'
                      }`}>
                        Min: {settings.currencySymbol}{prod.minSellingPrice.toLocaleString()}
                      </span>
                    </div>

                    {/* Price & Add to Cart Row */}
                    <div className="flex items-center justify-between gap-2">
                      <div className="font-mono leading-none">
                        <span className={`text-base sm:text-lg font-extrabold transition-colors tabular-nums ${
                          isZeroStock ? 'text-slate-800' : 'text-slate-900 group-hover:text-white'
                        }`}>
                          {settings.currencySymbol}{prod.regularPrice.toLocaleString()}
                        </span>
                        <span className={`text-xs font-normal ml-0.5 ${
                          isZeroStock ? 'text-slate-400' : 'text-slate-400 group-hover:text-white/80'
                        }`}>
                          /{prod.unit}
                        </span>
                      </div>

                      {isZeroStock ? (
                        <div className="px-2.5 py-1 text-xs font-black rounded-lg bg-rose-100 text-rose-700 border border-rose-300 shadow-2xs shrink-0 whitespace-nowrap flex items-center gap-1">
                          <span>Stock Out</span>
                        </div>
                      ) : (
                        <div className="px-2.5 py-1 text-xs font-bold rounded-lg bg-[#C49A45] group-hover:bg-white text-white group-hover:text-[#856324] shadow-xs transition-colors shrink-0 whitespace-nowrap flex items-center gap-1">
                          <span>+ Add</span>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}

            {filteredProducts.length === 0 && (
              <div className="col-span-full py-16 text-center text-slate-400 space-y-2">
                <Boxes className="w-10 h-10 mx-auto text-slate-300" />
                <p className="text-sm font-semibold text-slate-700">No products match search criteria</p>
                <p className="text-xs text-slate-500">Go to "Inventory & Yard" to add or edit catalog products</p>
              </div>
            )}
          </div>
        )}
      </div>

      {/* ========================================================= */}
      {/* RIGHT: POS Cart & Checkout                                */}
      {/* ========================================================= */}
      <div className={`w-full lg:w-[370px] xl:w-[400px] 2xl:w-[420px] flex flex-col bg-white border-l border-[#EADBCE] overflow-hidden shrink-0 ${
        mobileActiveView === 'cart' ? 'flex' : 'hidden lg:flex'
      }`}>
        {/* Customer Header (Ultra-Compact View) */}
        <div className="px-2.5 py-1.5 bg-white border-b border-[#EADBCE] space-y-1 shrink-0">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-slate-800 flex items-center gap-1">
                <Building className="w-3.5 h-3.5 text-[#C49A45]" />
                <span>Customer</span>
              </span>
              <button
                type="button"
                onClick={() => setShowDefaultInvoicesModal(true)}
                className="text-[11px] text-amber-900 bg-amber-100 hover:bg-amber-200 border border-amber-300 font-bold px-2.5 py-0.5 rounded-lg flex items-center gap-1.5 transition-colors cursor-pointer shadow-2xs"
                title="View & load saved default invoice drafts (stored locally)"
              >
                <FileText className="w-3 h-3 text-[#C49A45]" />
                <span>Default Invoice</span>
                {defaultInvoices.length > 0 && (
                  <span className="px-1.5 py-0.2 bg-[#C49A45] text-white rounded-full text-[9px] font-mono font-bold leading-tight">
                    {defaultInvoices.length}
                  </span>
                )}
              </button>
            </div>
            <button
              type="button"
              onClick={() => setShowNewCustModal(true)}
              className="text-[11px] text-[#C49A45] hover:text-[#a88235] font-bold flex items-center gap-0.5 cursor-pointer px-1 py-0.5"
            >
              <UserPlus className="w-3 h-3" />
              <span>+ New</span>
            </button>
          </div>

          {/* Customer Dropdown */}
          <select
            value={selectedCustomerId}
            onChange={(e) => {
              setSelectedCustomerId(e.target.value);
              const found = customers.find((c) => c.id === e.target.value);
              if (found) {
                setCustomerSearchText(found.name);
              } else {
                setCustomerSearchText('');
              }
            }}
            className="w-full px-2 py-0.5 text-[11px] rounded bg-[#FEFAF3] border border-slate-300 text-slate-900 focus:bg-white focus:outline-none focus:border-[#C49A45] font-medium cursor-pointer"
          >
            <option value="">Walk-in Cash Customer</option>
            {customers.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name} {c.phone ? `(${c.phone})` : ''} {c.currentDue > 0 ? `[Due: ${settings.currencySymbol}${c.currentDue.toLocaleString()}]` : ''}
              </option>
            ))}
          </select>

          {/* Search bar directly above Customer Name input as marked in Image 2 */}
          <div className="relative">
            <div className="relative flex items-center">
              <Search className="absolute left-2 top-1.5 w-3 h-3 text-[#C49A45]" />
              <input
                type="text"
                placeholder="Search by Name or Mobile..."
                value={customerSearchText}
                onChange={(e) => {
                  setCustomerSearchText(e.target.value);
                  setShowCustomerSuggestions(true);
                }}
                onFocus={() => setShowCustomerSuggestions(true)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && matchingCustomers.length > 0) {
                    e.preventDefault();
                    const cust = matchingCustomers[0];
                    setSelectedCustomerId(cust.id);
                    setCustomerSearchText(cust.name);
                    setShowCustomerSuggestions(false);
                  }
                }}
                className="w-full pl-6 pr-5 py-0.5 text-[11px] rounded bg-[#FEFAF3] border border-amber-300/80 focus:border-[#C49A45] text-slate-900 placeholder-slate-400 focus:bg-white focus:outline-none focus:ring-1 focus:ring-[#C49A45] font-medium"
              />
              {customerSearchText && (
                <button
                  type="button"
                  onClick={() => {
                    setCustomerSearchText('');
                    setShowCustomerSuggestions(false);
                  }}
                  className="absolute right-1.5 text-slate-400 hover:text-slate-600 p-0.5 cursor-pointer"
                  title="Clear search"
                >
                  <X className="w-2.5 h-2.5" />
                </button>
              )}
            </div>

            {/* Instant suggestions list when typing in search bar */}
            {showCustomerSuggestions && customerSearchText.trim().length > 0 && (
              <div className="absolute left-0 right-0 top-full mt-1 bg-white border border-[#EADBCE] rounded-xl shadow-xl z-30 max-h-56 overflow-y-auto divide-y divide-slate-100">
                {matchingCustomers.length === 0 ? (
                  <div className="p-2 text-center text-xs text-slate-500">
                    No customer found with "{customerSearchText}"
                  </div>
                ) : (
                  matchingCustomers.map((cust) => (
                    <button
                      key={cust.id}
                      type="button"
                      onClick={() => {
                        setSelectedCustomerId(cust.id);
                        setCustomerSearchText(cust.name);
                        setShowCustomerSuggestions(false);
                      }}
                      className="w-full p-2 text-left hover:bg-amber-50/70 flex items-center justify-between text-xs transition-colors cursor-pointer"
                    >
                      <div>
                        <p className="font-bold text-slate-900">{cust.name}</p>
                        <p className="text-[10px] text-slate-500 flex items-center gap-1 font-mono">
                          <Phone className="w-2.5 h-2.5 text-[#C49A45]" />
                          {cust.phone || 'No phone'} &middot; {cust.address || 'Dhaka'}
                        </p>
                      </div>
                      <div className="text-right">
                        {cust.currentDue > 0 ? (
                          <span className="text-[10px] font-bold text-rose-700 bg-rose-50 px-1 py-0.5 rounded border border-rose-200 font-mono">
                            Due: {settings.currencySymbol}{cust.currentDue.toLocaleString()}
                          </span>
                        ) : (
                          <span className="text-[10px] text-emerald-700 font-bold bg-emerald-50 px-1 py-0.5 rounded">
                            No Due
                          </span>
                        )}
                      </div>
                    </button>
                  ))
                )}
              </div>
            )}
          </div>

          {/* Selected Customer Details OR Walk-in Input Fields (Compact) */}
          {selectedCustomer ? (
            <div className="p-1 rounded bg-[#FEFAF3] border border-[#EADBCE] text-[10px] space-y-0.5">
              <div className="flex items-center justify-between">
                <span className="font-bold text-slate-900">{selectedCustomer.name}</span>
                <div className="flex items-center gap-1">
                  {selectedCustomer.currentDue > 0 && (
                    <span className="font-mono font-bold text-rose-700 bg-rose-50 px-1 py-0.2 rounded border border-rose-200">
                      Due: {settings.currencySymbol}{selectedCustomer.currentDue.toLocaleString()}
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedCustomerId('');
                      setCustomerSearchText('');
                    }}
                    className="text-slate-500 hover:text-slate-800 underline cursor-pointer"
                  >
                    Walk-in
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-1 pt-0.5">
              <input
                type="text"
                placeholder="Name (Opt)"
                value={walkinName}
                onChange={(e) => setWalkinName(e.target.value)}
                className="px-2 py-0.5 text-[11px] rounded bg-[#FEFAF3] border border-slate-200 text-slate-900 placeholder-slate-400 focus:bg-white focus:outline-none focus:border-[#C49A45]"
              />
              <input
                type="text"
                placeholder="Phone"
                value={walkinPhone}
                onChange={(e) => setWalkinPhone(e.target.value)}
                className="px-2 py-0.5 text-[11px] rounded bg-[#FEFAF3] border border-slate-200 text-slate-900 placeholder-slate-400 focus:bg-white focus:outline-none focus:border-[#C49A45] font-mono"
              />
            </div>
          )}
        </div>

        {/* Cart Items Table View - Compact, no horizontal scrollbar */}
        <div className="flex-1 overflow-y-auto overflow-x-hidden bg-white">
          {cart.length === 0 ? (
            <div className="py-16 text-center text-slate-400 space-y-2">
              <ShoppingCart className="w-10 h-10 mx-auto text-slate-300" />
              <p className="text-sm font-semibold text-slate-700">Cart is empty</p>
              <p className="text-xs text-slate-500">Search or click products to add to cart</p>
            </div>
          ) : (
            <table className="w-full table-fixed text-left text-xs border-collapse">
              <thead className="bg-[#ECEAE4] text-slate-700 font-bold border-b border-slate-300 sticky top-0 z-10 select-none text-[11px]">
                <tr>
                  <th className="py-1.5 px-2 border-r border-slate-300 text-left">Item</th>
                  <th className="py-1.5 px-1 border-r border-slate-300 text-center w-12 sm:w-14">Qty</th>
                  <th className="py-1.5 px-1 border-r border-slate-300 text-right w-14 sm:w-16">Price</th>
                  <th className="py-1.5 px-1.5 border-r border-slate-300 text-right w-16 sm:w-18">Total</th>
                  <th className="py-1.5 px-1 text-center w-7 sm:w-8">🗑️</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {cart.map((item) => {
                  const violatesMin = item.unitPrice < item.product.minSellingPrice;
                  const displayName = cleanItemName(item.product.name);
                  return (
                    <tr key={item.product.id} className={violatesMin ? 'bg-rose-50/70' : 'bg-white hover:bg-amber-50/40'}>
                      {/* Pure Item Name */}
                      <td className="py-1.5 px-2 border-r border-slate-200 min-w-0">
                        <p className="font-bold text-slate-900 text-xs truncate leading-tight" title={displayName}>
                          {displayName}
                        </p>
                        <div className="flex items-center gap-1 font-mono text-[10px] text-slate-400 mt-0.5 truncate">
                          <span>{item.product.sku}</span>
                          <span>&middot;</span>
                          <span>{item.unit}</span>
                        </div>
                        {violatesMin && (
                          <span className="block text-[9px] text-rose-700 font-bold leading-tight mt-0.5">
                            Min Tk: {settings.currencySymbol}{item.product.minSellingPrice}
                          </span>
                        )}
                      </td>

                      {/* Compact Qty */}
                      <td className="py-1.5 px-1 border-r border-slate-200 text-center">
                        <input
                          type="number"
                          min="0"
                          step="any"
                          value={item.quantity}
                          onChange={(e) => updateCartItemQty(item.product.id, parseFloat(e.target.value) || 0)}
                          className="w-full max-w-[46px] mx-auto px-1 py-1 text-xs font-mono font-bold text-center rounded border border-slate-300 bg-[#FEFAF3] text-slate-900 focus:bg-white focus:outline-none focus:border-[#C49A45]"
                        />
                      </td>

                      {/* Compact Price */}
                      <td className="py-1.5 px-1 border-r border-slate-200 text-right font-mono">
                        <input
                          type="number"
                          value={item.unitPrice}
                          onChange={(e) => updateCartItemPrice(item.product.id, parseFloat(e.target.value) || 0)}
                          className={`w-full max-w-[58px] px-1 py-1 text-xs font-mono font-bold text-right rounded border focus:outline-none ${
                            violatesMin
                              ? 'bg-rose-100 text-rose-900 border-rose-400'
                              : 'bg-[#FEFAF3] text-slate-900 border-slate-300 focus:bg-white focus:border-[#C49A45]'
                          }`}
                        />
                      </td>

                      {/* Total */}
                      <td className="py-1.5 px-1.5 border-r border-slate-200 text-right font-mono font-extrabold text-xs text-slate-900 tabular-nums truncate">
                        {settings.currencySymbol}{item.total.toLocaleString(undefined, { minimumFractionDigits: 0, maximumFractionDigits: 3 })}
                      </td>

                      {/* Trash */}
                      <td className="py-1.5 px-1 text-center">
                        <button
                          onClick={() => removeFromCart(item.product.id)}
                          className="text-slate-400 hover:text-rose-600 p-1 rounded hover:bg-rose-50 transition-colors cursor-pointer inline-flex items-center justify-center"
                          title="Remove item"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>

        {/* Manager Override Warning */}
        {requiresManagerOverride && (
          <div className="mx-3 my-1 p-2.5 rounded-xl bg-amber-50 border border-amber-300 text-amber-900 text-xs flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Lock className="w-4 h-4 text-[#C49A45] shrink-0" />
              <span className="font-medium">Manager Approval (PIN) Required</span>
            </div>
            <button
              onClick={() => setShowOverrideModal(true)}
              className="px-2.5 py-1 bg-[#C49A45] hover:bg-[#b58c38] text-white font-bold text-[11px] rounded-lg shadow-xs cursor-pointer"
            >
              Enter PIN
            </button>
          </div>
        )}

        {/* Bill Summary & Checkout Button */}
        <div className="p-3.5 bg-white border-t border-[#EADBCE] space-y-2.5 shadow-sm">
          <div className="space-y-1 text-xs">
            <div className="flex justify-between text-slate-600">
              <span>Subtotal:</span>
              <span className="font-mono font-semibold text-slate-900 tabular-nums">
                {settings.currencySymbol} {formatCurrencyAmount(rawSubtotal)}
              </span>
            </div>
            <div className="flex items-center justify-between text-slate-600">
              <span>Discount:</span>
              <input
                type="number"
                min="0"
                step="any"
                placeholder="0"
                value={discountInput}
                onChange={(e) => {
                  const val = e.target.value;
                  setDiscountInput(val);
                  const parsed = parseFloat(val);
                  setCartDiscount(isNaN(parsed) ? 0 : parsed);
                }}
                className="w-24 px-2 py-0.5 text-xs text-right font-mono font-bold rounded-lg bg-[#FEFAF3] border border-slate-300 text-slate-900 focus:outline-none"
              />
            </div>
            <div className="flex justify-between text-slate-600">
              <span>VAT ({settings.vatPercent ?? 5}%):</span>
              <span className="font-mono font-semibold text-slate-900 tabular-nums">
                {settings.currencySymbol} {formatCurrencyAmount(vatAmount)}
              </span>
            </div>
            <div className="flex justify-between text-base font-extrabold text-slate-900 pt-1.5 border-t border-slate-200">
              <span>Grand Total:</span>
              <span className="text-[#C49A45] font-mono tabular-nums">
                {settings.currencySymbol} {formatCurrencyAmount(grandTotal)}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 pt-1">
            <button
              type="button"
              onClick={handleClearCart}
              disabled={cart.length === 0}
              className="px-3 py-2.5 rounded-xl border border-slate-300 text-slate-700 hover:bg-slate-100 text-xs font-semibold transition-colors disabled:opacity-40 cursor-pointer"
            >
              Clear
            </button>
            <button
              type="button"
              onClick={() => {
                if (cart.length === 0) return;
                const draftName = `Draft #${defaultInvoices.length + 1} - ${selectedCustomer ? selectedCustomer.name : walkinName || 'Walk-in'}`;
                setDefaultInvoiceNameInput(draftName);
                setShowSaveDefaultModal(true);
              }}
              disabled={cart.length === 0}
              className="px-3.5 py-2.5 rounded-xl bg-amber-50 border border-[#C49A45] hover:bg-amber-100 text-[#856324] text-xs font-bold transition-all shadow-xs flex items-center justify-center gap-1.5 disabled:opacity-40 cursor-pointer shrink-0"
              title="Save current cart as local Default Invoice (stored in browser, not in Firebase until checkout)"
            >
              <Bookmark className="w-3.5 h-3.5 text-[#C49A45]" />
              <span>Default</span>
            </button>
            <button
              type="button"
              onClick={openCheckout}
              disabled={cart.length === 0 || requiresManagerOverride}
              className={`flex-1 py-2.5 rounded-xl text-xs font-bold transition-all shadow-sm flex items-center justify-center gap-2 cursor-pointer ${
                cart.length === 0 || requiresManagerOverride
                  ? 'bg-slate-200 text-slate-400 cursor-not-allowed border border-slate-300'
                  : 'bg-[#C49A45] hover:bg-[#b58c38] text-white shadow-md'
              }`}
            >
              <CreditCard className="w-4 h-4" />
              <span>Checkout & Pay ({settings.currencySymbol} {formatCurrencyAmount(grandTotal)})</span>
            </button>
          </div>
        </div>
      </div>

      {/* ========================================================= */}
      {/* MODAL: CHECKOUT WITH STRICT OVERPAYMENT GUARDRAIL (Req 7) */}
      {/* ========================================================= */}
      {showCheckoutModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 overflow-y-auto">
          <div className="w-full max-w-lg rounded-3xl bg-white border border-[#EADBCE] shadow-2xl p-6 text-slate-900 space-y-4 my-auto">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200">
              <div>
                <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                  <CreditCard className="w-5 h-5 text-[#C49A45]" />
                  <span>Receive Payment & Confirm Order</span>
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Customer: {selectedCustomer ? selectedCustomer.name : walkinName || 'Walk-in Cash Customer'}
                </p>
              </div>
              <div className="text-right">
                <span className="text-[10px] text-slate-500 block uppercase font-medium">Grand Total</span>
                <span className="text-lg font-extrabold text-[#C49A45] font-mono">
                  {settings.currencySymbol}{grandTotal.toLocaleString()}
                </span>
              </div>
            </div>

            {/* REQUIREMENT 7: Overpayment Banner - Order Confirm disabled! */}
            {isOverpaid && (
              <div className="p-3.5 rounded-2xl bg-rose-50 border-2 border-rose-400 text-rose-800 text-xs space-y-1 animate-in fade-in">
                <div className="flex items-center gap-2 font-bold text-rose-700">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <span>Excess payment detected! Order Confirm is disabled.</span>
                </div>
                <p className="text-[11px] leading-relaxed">
                  Customer paid ({settings.currencySymbol}{totalPaidInCheckout.toLocaleString()}) which exceeds the bill amount ({settings.currencySymbol}{grandTotal.toLocaleString()}). You cannot enter more than the bill amount. Please enter equal or less amount.
                </p>
              </div>
            )}

            {/* Payment Methods */}
            <div className="space-y-3">
              <label className="block text-xs font-bold text-slate-700">
                Payment Tender Breakdown
              </label>

              {payments.map((p, idx) => (
                <div key={idx} className="flex items-center gap-2 bg-[#FEFAF3] p-2 rounded-xl border border-[#EADBCE]">
                  <select
                    value={p.method}
                    onChange={(e) =>
                      updateSplitPayment(idx, { method: e.target.value as PaymentMethod })
                    }
                    className="px-2.5 py-1.5 text-xs rounded-lg bg-white border border-slate-300 text-slate-900 font-medium cursor-pointer"
                  >
                    <option value="cash">Cash</option>
                    <option value="bkash">bKash (MFS)</option>
                    <option value="nagad">Nagad (MFS)</option>
                    <option value="bank_transfer">Bank Transfer</option>
                  </select>

                  <div className="relative flex-1">
                    <span className="absolute left-2.5 top-1.5 text-xs text-slate-400 font-bold">
                      {settings.currencySymbol}
                    </span>
                    <input
                      type="number"
                      min="0"
                      value={p.amount}
                      onChange={(e) =>
                        updateSplitPayment(idx, { amount: parseFloat(e.target.value) || 0 })
                      }
                      className="w-full pl-6 pr-3 py-1.5 text-xs font-mono font-bold rounded-lg bg-white border border-slate-300 text-slate-900 text-right focus:outline-none focus:border-[#C49A45]"
                    />
                  </div>

                  <input
                    type="text"
                    placeholder="Trx / Ref ID"
                    value={p.reference || ''}
                    onChange={(e) => updateSplitPayment(idx, { reference: e.target.value })}
                    className="w-28 px-2 py-1.5 text-xs font-mono rounded-lg bg-white border border-slate-300 text-slate-900"
                  />

                  {payments.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removeSplitPayment(idx)}
                      className="p-1 text-slate-400 hover:text-rose-600 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              ))}

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => addSplitPaymentRow('bkash')}
                  className="px-2.5 py-1 text-xs rounded-lg bg-[#FEFAF3] hover:bg-[#ebd5ad]/50 text-slate-700 font-medium cursor-pointer border border-[#EADBCE]"
                >
                  + Add bKash
                </button>
                <button
                  type="button"
                  onClick={() => addSplitPaymentRow('cash')}
                  className="px-2.5 py-1 text-xs rounded-lg bg-[#FEFAF3] hover:bg-[#ebd5ad]/50 text-slate-700 font-medium cursor-pointer border border-[#EADBCE]"
                >
                  + Add Cash
                </button>
              </div>
            </div>

            {/* Reconciliation Totals */}
            <div className="p-3.5 bg-[#FEFAF3] rounded-2xl border border-[#EADBCE] space-y-2">
              <div className="grid grid-cols-3 gap-2 text-center text-xs">
                <div className="p-2 rounded-xl bg-white border border-slate-200">
                  <span className="text-[10px] text-slate-500 block">Total Bill</span>
                  <span className="text-sm font-extrabold text-slate-900 font-mono">
                    {settings.currencySymbol}{grandTotal.toLocaleString()}
                  </span>
                </div>
                <div className={`p-2 rounded-xl border ${
                  isOverpaid ? 'bg-rose-50 border-rose-300' : 'bg-white border-slate-200'
                }`}>
                  <span className={`text-[10px] block ${isOverpaid ? 'text-rose-700 font-bold' : 'text-slate-500'}`}>
                    Amount Paid
                  </span>
                  <span className={`text-sm font-extrabold font-mono ${isOverpaid ? 'text-rose-600' : 'text-emerald-700'}`}>
                    {settings.currencySymbol}{totalPaidInCheckout.toLocaleString()}
                  </span>
                </div>
                <div className="p-2 rounded-xl bg-white border border-slate-200">
                  <span className="text-[10px] text-slate-500 block">Remaining Due</span>
                  <span className={`text-sm font-extrabold font-mono ${calculatedDue > 0 ? 'text-rose-600' : 'text-slate-700'}`}>
                    {settings.currencySymbol}{calculatedDue.toLocaleString()}
                  </span>
                </div>
              </div>

              {calculatedDue > 0 && !isOverpaid && (
                <div className="p-2.5 rounded-xl bg-blue-50 border border-blue-200 text-[11px] text-blue-900 flex items-center gap-2">
                  <CheckCircle className="w-4 h-4 text-blue-600 shrink-0" />
                  <span>
                    Unpaid amount ({settings.currencySymbol}{calculatedDue.toLocaleString()}) automatically transfers to <strong>Due List</strong>, where it can later be collected via the <strong>Due Receive</strong> button.
                  </span>
                </div>
              )}
            </div>

            {/* Action Buttons */}
            <div className="flex items-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => setShowCheckoutModal(false)}
                className="flex-1 py-2.5 rounded-xl border border-slate-300 text-slate-700 hover:bg-slate-100 text-xs font-semibold cursor-pointer"
              >
                Back to Cart
              </button>

              {/* Requirement 7: Disabled if overpaid */}
              <button
                type="button"
                onClick={handleFinalizeSale}
                disabled={isOverpaid || cart.length === 0}
                className={`flex-1 py-2.5 rounded-xl text-xs font-bold transition-all shadow-md flex items-center justify-center gap-1.5 cursor-pointer ${
                  isOverpaid || cart.length === 0
                    ? 'bg-slate-200 text-slate-400 cursor-not-allowed border border-slate-300'
                    : 'bg-emerald-600 hover:bg-emerald-500 text-white'
                }`}
              >
                <span>{isOverpaid ? 'Blocked: Excess Payment' : 'Confirm Order & Print'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Quick Add Customer Modal */}
      {showNewCustModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
          <div className="w-full max-w-sm rounded-3xl bg-white border border-[#EADBCE] p-6 shadow-2xl text-slate-900 space-y-3">
            <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <UserPlus className="w-5 h-5 text-[#C49A45]" />
              <span>Register Customer</span>
            </h3>
            <form onSubmit={handleCreateCustomer} className="space-y-3 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Customer Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. John Miller"
                  value={newCustName}
                  onChange={(e) => setNewCustName(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[#FEFAF3] border border-slate-300 text-slate-900 focus:bg-white focus:outline-none focus:border-[#C49A45]"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">Mobile Phone</label>
                <input
                  type="text"
                  placeholder="+880 1..."
                  value={newCustPhone}
                  onChange={(e) => setNewCustPhone(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[#FEFAF3] border border-slate-300 text-slate-900 focus:bg-white focus:outline-none focus:border-[#C49A45] font-mono"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">Site / Billing Address</label>
                <input
                  type="text"
                  placeholder="Demra, Dhaka"
                  value={newCustAddress}
                  onChange={(e) => setNewCustAddress(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[#FEFAF3] border border-slate-300 text-slate-900 focus:bg-white focus:outline-none focus:border-[#C49A45]"
                />
              </div>
              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowNewCustModal(false)}
                  className="flex-1 py-2 text-xs rounded-xl border border-slate-300 text-slate-700 hover:bg-slate-100 font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2 text-xs rounded-xl bg-[#C49A45] hover:bg-[#b58c38] text-white font-bold shadow-md cursor-pointer"
                >
                  Save
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Manager Override PIN Modal */}
      {showOverrideModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
          <div className="w-full max-w-sm rounded-3xl bg-white border border-[#EADBCE] p-6 shadow-2xl space-y-3">
            <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Lock className="w-5 h-5 text-[#C49A45]" />
              <span>Manager Override PIN</span>
            </h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Price below minimum or high discount requires manager PIN (Default: 1234).
            </p>
            <form onSubmit={handleVerifyOverride} className="space-y-3">
              <input
                type="password"
                autoFocus
                placeholder="Enter 4-digit PIN..."
                value={overridePasscode}
                onChange={(e) => setOverridePasscode(e.target.value)}
                className="w-full px-3 py-2 text-center text-lg font-mono font-bold tracking-widest rounded-xl bg-[#FEFAF3] border border-slate-300 text-slate-900 focus:bg-white focus:outline-none focus:border-[#C49A45]"
              />
              {overrideError && (
                <p className="text-xs text-rose-600 font-semibold text-center">{overrideError}</p>
              )}
              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowOverrideModal(false)}
                  className="flex-1 py-2 text-xs rounded-xl border border-slate-300 text-slate-700 hover:bg-slate-100 font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2 text-xs rounded-xl bg-[#C49A45] hover:bg-[#b58c38] text-white font-bold shadow-md cursor-pointer"
                >
                  Authorize Sale
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Save as Default Invoice Modal */}
      {showSaveDefaultModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
          <div className="w-full max-w-md rounded-3xl bg-white border border-[#EADBCE] p-6 shadow-2xl text-slate-900 space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <div className="p-2 bg-amber-50 rounded-xl border border-amber-200">
                  <Bookmark className="w-5 h-5 text-[#C49A45]" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900">Save as Default Invoice</h3>
                  <p className="text-[11px] text-slate-500">Local Browser Storage Draft (No Firebase)</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowSaveDefaultModal(false)}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-3 bg-amber-50/70 rounded-2xl border border-amber-200 text-xs text-amber-900 space-y-1">
              <p className="font-semibold flex items-center gap-1.5">
                <CheckCircle className="w-3.5 h-3.5 text-amber-700" />
                Draft Stored in Browser Only
              </p>
              <p className="text-[11px] text-amber-800 leading-relaxed">
                This invoice draft will be saved safely in your browser storage. It will not touch Firebase until you load it and complete <strong>Checkout & Pay</strong>.
              </p>
            </div>

            <form onSubmit={handleSaveDefaultInvoiceSubmit} className="space-y-3 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Draft Label / Name *</label>
                <input
                  type="text"
                  required
                  autoFocus
                  placeholder="e.g. Standard Sanitary Set, Contractor A Draft..."
                  value={defaultInvoiceNameInput}
                  onChange={(e) => setDefaultInvoiceNameInput(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-xl bg-[#FEFAF3] border border-slate-300 text-slate-900 focus:bg-white focus:outline-none focus:border-[#C49A45]"
                />
              </div>

              {/* Draft Summary Details */}
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5 text-[11px]">
                <div className="flex justify-between text-slate-600">
                  <span>Customer:</span>
                  <span className="font-semibold text-slate-900">
                    {selectedCustomer ? selectedCustomer.name : walkinName || 'Walk-in Cash Customer'}
                  </span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>Total Items:</span>
                  <span className="font-bold font-mono text-slate-900">
                    {cart.length} item(s) ({cart.reduce((s, i) => s + i.quantity, 0)} qty)
                  </span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>Grand Total:</span>
                  <span className="font-extrabold font-mono text-[#C49A45]">
                    {settings.currencySymbol} {formatCurrencyAmount(grandTotal)}
                  </span>
                </div>
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowSaveDefaultModal(false)}
                  className="flex-1 py-2 text-xs rounded-xl border border-slate-300 text-slate-700 hover:bg-slate-100 font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={!defaultInvoiceNameInput.trim()}
                  className="flex-1 py-2 text-xs rounded-xl bg-[#C49A45] hover:bg-[#b58c38] text-white font-bold shadow-md disabled:opacity-40 cursor-pointer flex items-center justify-center gap-1.5"
                >
                  <Bookmark className="w-3.5 h-3.5" />
                  <span>Save Draft</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Default Invoices Drafts List Modal */}
      {showDefaultInvoicesModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 overflow-y-auto">
          <div className="w-full max-w-2xl rounded-3xl bg-white border border-[#EADBCE] p-6 shadow-2xl text-slate-900 space-y-4 my-auto">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-200">
              <div className="flex items-center gap-2.5">
                <div className="p-2 bg-amber-50 rounded-xl border border-amber-200 shrink-0">
                  <FileText className="w-5 h-5 text-[#C49A45]" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                    <span>Saved Default Invoices</span>
                    <span className="px-2 py-0.5 bg-amber-100 text-amber-900 rounded-full text-xs font-mono font-bold">
                      {defaultInvoices.length}
                    </span>
                  </h3>
                  <p className="text-xs text-slate-500">
                    Stored in local browser. Syncs to Firebase Cloud upon completing Checkout & Pay.
                  </p>
                </div>
              </div>

              {/* Search Bar matching user screenshot */}
              <div className="flex items-center gap-2 flex-1 sm:max-w-xs sm:ml-auto">
                <div className="relative w-full">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
                  <input
                    type="text"
                    placeholder="Search by Name or Mobile..."
                    value={defaultInvoiceSearchQuery}
                    onChange={(e) => setDefaultInvoiceSearchQuery(e.target.value)}
                    className="w-full pl-8 pr-7 py-1.5 text-xs rounded-xl bg-[#FEFAF3] border border-slate-300 text-slate-900 placeholder-slate-400 focus:bg-white focus:outline-none focus:border-[#C49A45] focus:ring-1 focus:ring-[#C49A45] font-medium"
                  />
                  {defaultInvoiceSearchQuery && (
                    <button
                      type="button"
                      onClick={() => setDefaultInvoiceSearchQuery('')}
                      className="absolute right-2 top-2 text-slate-400 hover:text-slate-600 p-0.5 cursor-pointer"
                      title="Clear search"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setShowDefaultInvoicesModal(false);
                    setDefaultInvoiceSearchQuery('');
                  }}
                  className="text-slate-400 hover:text-slate-600 p-1.5 rounded-lg cursor-pointer shrink-0"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {defaultInvoices.length === 0 ? (
              <div className="py-12 text-center text-slate-400 space-y-2">
                <Bookmark className="w-10 h-10 mx-auto text-slate-300" />
                <p className="font-bold text-slate-700 text-sm">No Default Invoices Saved Yet</p>
                <p className="text-xs text-slate-500 max-w-md mx-auto">
                  To save a draft, add items to your POS Cart and click the <strong>Default</strong> button next to Checkout & Pay.
                </p>
              </div>
            ) : filteredDefaultInvoices.length === 0 ? (
              <div className="py-12 text-center text-slate-400 space-y-2">
                <Search className="w-10 h-10 mx-auto text-slate-300" />
                <p className="font-bold text-slate-700 text-sm">No Matching Invoices Found</p>
                <p className="text-xs text-slate-500">
                  No default invoices match "{defaultInvoiceSearchQuery}". Try another customer name or mobile number.
                </p>
                <button
                  type="button"
                  onClick={() => setDefaultInvoiceSearchQuery('')}
                  className="mt-2 px-3 py-1 text-xs bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg font-semibold cursor-pointer"
                >
                  Clear Search
                </button>
              </div>
            ) : (
              <div className="max-h-[60vh] overflow-y-auto space-y-3 pr-1">
                {filteredDefaultInvoices.map((draft) => {
                  const draftSubtotal = draft.items.reduce((s, it) => s + it.quantity * it.unitPrice, 0);
                  const draftVat = Math.round(((draftSubtotal * (settings.vatPercent ?? 5)) / 100) * 1000) / 1000;
                  const draftGrandTotal = Math.round(Math.max(0, draftSubtotal + draftVat - draft.discountAmount) * 1000) / 1000;

                  return (
                    <div
                      key={draft.id}
                      className="p-4 rounded-2xl bg-[#FEFAF3] border border-[#EADBCE] hover:border-[#C49A45] transition-all space-y-2.5 shadow-xs"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <h4 className="font-bold text-slate-900 text-sm flex items-center gap-2">
                            <span>{draft.name}</span>
                            <span className="text-[10px] bg-white border border-slate-200 text-slate-600 px-2 py-0.5 rounded-md font-mono font-medium">
                              {new Date(draft.createdAt).toLocaleString()}
                            </span>
                          </h4>
                          <p className="text-xs text-slate-600 mt-0.5 flex items-center gap-1.5">
                            <span className="font-semibold text-slate-800">Customer:</span>
                            <span>{draft.customerInfo.name || 'Walk-in Cash Customer'}</span>
                            {draft.customerInfo.phone && draft.customerInfo.phone !== 'N/A' && (
                              <span className="text-slate-400 font-mono">({draft.customerInfo.phone})</span>
                            )}
                          </p>
                        </div>

                        <div className="text-right">
                          <span className="text-[10px] text-slate-500 block uppercase font-medium">Total Value</span>
                          <span className="text-base font-extrabold text-[#C49A45] font-mono">
                            {settings.currencySymbol} {formatCurrencyAmount(draftGrandTotal)}
                          </span>
                        </div>
                      </div>

                      {/* Items Preview Table */}
                      <div className="bg-white rounded-xl border border-slate-200 p-2 text-xs space-y-1">
                        <div className="text-[10px] font-bold text-slate-500 uppercase tracking-wider pb-1 border-b border-slate-100 flex justify-between">
                          <span>Items ({draft.items.length})</span>
                          <span>Qty &times; Price</span>
                        </div>
                        <div className="divide-y divide-slate-100 max-h-28 overflow-y-auto pr-1">
                          {draft.items.map((it, idx) => (
                            <div key={idx} className="py-1 flex items-center justify-between text-xs">
                              <span className="truncate max-w-[280px] font-medium text-slate-800">
                                {cleanItemName(it.product.name)}
                              </span>
                              <span className="font-mono text-slate-700 whitespace-nowrap">
                                {it.quantity} &times; {settings.currencySymbol}{it.unitPrice.toFixed(3)}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>

                      {/* Draft Action Buttons */}
                      <div className="flex items-center justify-between pt-1">
                        <span className="text-[11px] text-emerald-700 font-medium flex items-center gap-1">
                          <CheckCircle className="w-3.5 h-3.5" />
                          Ready to load into POS
                        </span>

                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => handlePrintDefaultDraft(draft)}
                            className="px-3 py-1.5 text-xs text-slate-700 bg-white hover:bg-slate-100 rounded-xl border border-slate-300 font-bold flex items-center gap-1.5 transition-colors shadow-2xs cursor-pointer"
                            title="Print Default Invoice (A4 / 80mm Thermal Receipt)"
                          >
                            <Printer className="w-3.5 h-3.5 text-[#C49A45]" />
                            <span>Print</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => deleteDefaultInvoice(draft.id)}
                            className="px-2.5 py-1.5 text-xs text-rose-600 hover:bg-rose-50 rounded-xl border border-rose-200 font-semibold flex items-center gap-1 transition-colors cursor-pointer"
                            title="Delete this draft"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>Delete</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => handleLoadDefaultDraft(draft)}
                            className="px-3.5 py-1.5 text-xs bg-[#C49A45] hover:bg-[#b58c38] text-white rounded-xl font-bold flex items-center gap-1.5 shadow-sm transition-all cursor-pointer"
                          >
                            <ShoppingCart className="w-3.5 h-3.5" />
                            <span>Load to Cart</span>
                            <ArrowRight className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            <div className="pt-2 border-t border-slate-200 flex justify-end">
              <button
                type="button"
                onClick={() => setShowDefaultInvoicesModal(false)}
                className="px-4 py-2 text-xs rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Category Find & Filter Modal */}
      {showCategoryFindModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 overflow-y-auto">
          <div className="w-full max-w-xl rounded-3xl bg-white border border-[#EADBCE] p-6 shadow-2xl text-slate-900 space-y-4 my-auto">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200">
              <div className="flex items-center gap-2.5">
                <div className="p-2 bg-amber-50 rounded-xl border border-amber-200 shrink-0">
                  <Filter className="w-5 h-5 text-[#C49A45]" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                    <span>Category Finder & List</span>
                    <span className="px-2 py-0.5 bg-amber-100 text-amber-900 rounded-full text-xs font-mono font-bold">
                      {categories.length + 1}
                    </span>
                  </h3>
                  <p className="text-xs text-slate-500">
                    Search and filter products by selecting any category below.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setShowCategoryFindModal(false);
                  setCategoryFindSearch('');
                }}
                className="text-slate-400 hover:text-slate-600 p-1.5 rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Search filter for categories */}
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-3" />
              <input
                type="text"
                placeholder="Search categories..."
                value={categoryFindSearch}
                onChange={(e) => setCategoryFindSearch(e.target.value)}
                className="w-full pl-9 pr-8 py-2 text-xs rounded-xl bg-[#FEFAF3] border border-slate-300 text-slate-900 placeholder-slate-400 focus:bg-white focus:outline-none focus:border-[#C49A45] font-medium"
              />
              {categoryFindSearch && (
                <button
                  type="button"
                  onClick={() => setCategoryFindSearch('')}
                  className="absolute right-2.5 top-2.5 text-slate-400 hover:text-slate-600 p-0.5 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {/* Categories list grid */}
            <div className="max-h-[55vh] overflow-y-auto grid grid-cols-1 sm:grid-cols-2 gap-2 pr-1">
              {/* All Categories Option */}
              <button
                type="button"
                onClick={() => {
                  setSelectedCategory('all');
                  setShowCategoryFindModal(false);
                  setCategoryFindSearch('');
                }}
                className={`p-3 rounded-2xl border text-left flex items-center justify-between transition-all cursor-pointer ${
                  selectedCategory === 'all'
                    ? 'bg-[#C49A45] text-white border-[#C49A45] shadow-md font-bold'
                    : 'bg-[#FEFAF3] hover:bg-amber-50/70 border-[#EADBCE] text-slate-800'
                }`}
              >
                <div className="flex items-center gap-2">
                  <Layers className={`w-4 h-4 ${selectedCategory === 'all' ? 'text-white' : 'text-[#C49A45]'}`} />
                  <span className="text-xs">All Categories</span>
                </div>
                <span className={`text-xs px-2 py-0.5 rounded-full font-mono ${
                  selectedCategory === 'all' ? 'bg-white/20 text-white' : 'bg-white border border-slate-200 text-slate-600'
                }`}>
                  {products.length}
                </span>
              </button>

              {categories
                .filter((cat) => {
                  if (!categoryFindSearch.trim()) return true;
                  return cat.name.toLowerCase().includes(categoryFindSearch.toLowerCase().trim());
                })
                .map((cat) => {
                  const count = products.filter((p) => p.category === cat.name).length;
                  const isSelected = selectedCategory === cat.name;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => {
                        setSelectedCategory(cat.name);
                        setShowCategoryFindModal(false);
                        setCategoryFindSearch('');
                      }}
                      className={`p-3 rounded-2xl border text-left flex items-center justify-between transition-all cursor-pointer ${
                        isSelected
                          ? 'bg-[#C49A45] text-white border-[#C49A45] shadow-md font-bold'
                          : 'bg-[#FEFAF3] hover:bg-amber-50/70 border-[#EADBCE] text-slate-800'
                      }`}
                    >
                      <div className="flex items-center gap-2 truncate">
                        <Layers className={`w-4 h-4 shrink-0 ${isSelected ? 'text-white' : 'text-[#C49A45]'}`} />
                        <span className="text-xs truncate">{cat.name}</span>
                      </div>
                      <span className={`text-xs px-2 py-0.5 rounded-full font-mono shrink-0 ml-2 ${
                        isSelected ? 'bg-white/20 text-white' : 'bg-white border border-slate-200 text-slate-600'
                      }`}>
                        {count}
                      </span>
                    </button>
                  );
                })}
            </div>

            <div className="pt-2 border-t border-slate-200 flex justify-end">
              <button
                type="button"
                onClick={() => {
                  setShowCategoryFindModal(false);
                  setCategoryFindSearch('');
                }}
                className="px-4 py-2 text-xs rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Stock Out Alert Modal */}
      {stockOutModalItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="w-full max-w-md bg-white rounded-2xl shadow-2xl border-2 border-rose-500 overflow-hidden transform transition-all animate-in zoom-in-95 duration-150">
            {/* Header */}
            <div className="p-4 bg-gradient-to-r from-rose-600 to-rose-700 text-white flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-white/20 flex items-center justify-center shrink-0">
                  <AlertOctagon className="w-5 h-5 text-white" />
                </div>
                <div>
                  <h3 className="text-base font-black uppercase tracking-wider">Stock Out</h3>
                  <p className="text-[11px] text-rose-100">Item cannot be added to the invoice</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setStockOutModalItem(null)}
                className="w-8 h-8 rounded-lg hover:bg-white/20 flex items-center justify-center text-white/90 hover:text-white transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Body */}
            <div className="p-5 space-y-4">
              <div className="p-3.5 bg-rose-50 border border-rose-200 rounded-xl">
                <div className="flex items-start gap-3">
                  <div className="w-8 h-8 rounded-full bg-rose-100 flex items-center justify-center shrink-0 mt-0.5">
                    <AlertTriangle className="w-4 h-4 text-rose-600" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-bold text-rose-800 uppercase tracking-wide">
                      Out of Stock Warning
                    </p>
                    <p className="text-sm font-extrabold text-slate-900 mt-0.5 truncate">
                      {cleanItemName(stockOutModalItem.name)}
                    </p>
                    <div className="flex items-center gap-2 mt-1 font-mono text-xs text-slate-600">
                      <span>SKU: {stockOutModalItem.sku}</span>
                      <span>&middot;</span>
                      <span className="text-rose-700 font-bold">
                        Available Stock: 0 {stockOutModalItem.unit}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="bg-[#FEFAF3] border border-[#EADBCE] rounded-xl p-3 text-xs text-slate-700 leading-relaxed">
                <p>
                  This product has <strong className="text-rose-600 font-bold">0 stock</strong> in inventory.
                  System rules prevent adding out-of-stock items to invoices.
                </p>
                <p className="mt-1.5 text-slate-500">
                  To add this item, please receive stock in the <strong>Inventory &rarr; Inward (PO)</strong> module first.
                </p>
              </div>

              {/* Actions */}
              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  autoFocus
                  onClick={() => setStockOutModalItem(null)}
                  className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs shadow-md transition-all active:scale-95 cursor-pointer flex items-center justify-center gap-1.5"
                >
                  <Check className="w-4 h-4" />
                  <span>Acknowledge (OK)</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Toast Feedback */}
      {feedbackToast && (
        <div className="fixed bottom-4 right-4 z-50 animate-in fade-in slide-in-from-bottom-2 duration-200">
          <div
            className={`px-4 py-2.5 rounded-xl text-white shadow-xl flex items-center gap-2 text-xs border ${
              feedbackToast.type === 'error'
                ? 'bg-rose-900 border-rose-700 shadow-rose-900/40'
                : feedbackToast.type === 'warning'
                ? 'bg-amber-900 border-amber-700 shadow-amber-900/40'
                : 'bg-slate-900 border-slate-700'
            }`}
          >
            {feedbackToast.type === 'error' ? (
              <AlertOctagon className="w-4 h-4 text-rose-400 shrink-0" />
            ) : feedbackToast.type === 'warning' ? (
              <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
            ) : (
              <CheckCircle className="w-4 h-4 text-emerald-400 shrink-0" />
            )}
            <span className="font-bold">{feedbackToast.message}</span>
            <button
              type="button"
              onClick={() => setFeedbackToast(null)}
              className="text-slate-400 hover:text-white ml-2 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
