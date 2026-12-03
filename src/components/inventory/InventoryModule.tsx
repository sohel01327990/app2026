import React, { useState, useMemo, useEffect, useRef } from 'react';
import { usePOS } from '../../context/POSContext';
import { Product, MaterialUnit, StockAdjustment } from '../../types';
import { printProductSticker, downloadStickerHTML } from '../../utils/printProductSticker';
import { cleanItemName, formatCurrencyAmount } from '../../utils/currencyAndWords';
import { BarcodeSVG } from './BarcodeSVG';
import {
  Boxes,
  Plus,
  AlertTriangle,
  ArrowDownToLine,
  Trash2,
  Search,
  Calculator,
  Edit2,
  Tag,
  Printer,
  X,
  Ruler,
  CheckCircle2,
} from 'lucide-react';

export const InventoryModule: React.FC = () => {
  const {
    products,
    categories,
    addCategory,
    units,
    addUnit,
    updateUnit,
    deleteUnit,
    addProduct,
    updateProduct,
    deleteProduct,
    logStockAdjustment,
    stockAdjustments,
    currentRole,
    settings,
  } = usePOS();

  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [lowStockOnly, setLowStockOnly] = useState(false);

  // Modals
  const [showProductModal, setShowProductModal] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [showCategoryModal, setShowCategoryModal] = useState(false);
  const [newCatName, setNewCatName] = useState('');
  const [showUnitModal, setShowUnitModal] = useState(false);
  const [newUnitName, setNewUnitName] = useState('');
  const [newUnitDesc, setNewUnitDesc] = useState('');
  const [editingUnitId, setEditingUnitId] = useState<string | null>(null);
  const [showInlineAddUnit, setShowInlineAddUnit] = useState(false);
  const [inlineNewUnitName, setInlineNewUnitName] = useState('');
  const [unitSavedToast, setUnitSavedToast] = useState('');
  const [showInwardModal, setShowInwardModal] = useState(false);
  const [showWasteModal, setShowWasteModal] = useState(false);
  const [showCalcModal, setShowCalcModal] = useState(false);
  const [productToDelete, setProductToDelete] = useState<Product | null>(null);
  const [selectedStickerProduct, setSelectedStickerProduct] = useState<Product | null>(null);
  const [stickerCopies, setStickerCopies] = useState<number>(1);

  const canManageUnits =
    currentRole.permissions.canManageSettings || currentRole.permissions.canManageCategories;

  // Product Form state
  const [formName, setFormName] = useState('');
  const [formSku, setFormSku] = useState('');
  const [formBarcode, setFormBarcode] = useState('');
  const [formCategory, setFormCategory] = useState('');
  const [formUnit, setFormUnit] = useState<MaterialUnit>(() => units[0]?.name || 'Bag');
  const [formCost, setFormCost] = useState(400);
  const [formRegular, setFormRegular] = useState(460);
  const [formMin, setFormMin] = useState(430);
  const [formStock, setFormStock] = useState(100);
  const [formThreshold, setFormThreshold] = useState(20);
  const [formBrand, setFormBrand] = useState('');
  const [nameError, setNameError] = useState('');

  const isDuplicateName = useMemo(() => {
    const clean = formName.trim().toLowerCase();
    if (!clean) return false;
    return products.some((p) => {
      if (editingProduct && p.id === editingProduct.id) return false;
      return p.name.trim().toLowerCase() === clean;
    });
  }, [products, formName, editingProduct]);

  // Inward PO Form
  const [inwardProductId, setInwardProductId] = useState('');
  const [inwardQty, setInwardQty] = useState(50);
  const [inwardSupplier, setInwardSupplier] = useState('');
  const [inwardTruckNumber, setInwardTruckNumber] = useState('');
  const [inwardSearchQuery, setInwardSearchQuery] = useState('');
  const inwardQtyInputRef = useRef<HTMLInputElement>(null);

  const filteredInwardProducts = useMemo(() => {
    const q = inwardSearchQuery.toLowerCase().trim();
    if (!q) return products;
    return products.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        p.barcode.includes(q) ||
        p.brand.toLowerCase().includes(q)
    );
  }, [products, inwardSearchQuery]);

  // Automatically select the first matching product when searching
  useEffect(() => {
    if (showInwardModal && filteredInwardProducts.length > 0) {
      const isCurrentInFiltered = filteredInwardProducts.some((p) => p.id === inwardProductId);
      if (!isCurrentInFiltered) {
        setInwardProductId(filteredInwardProducts[0].id);
      }
    }
  }, [filteredInwardProducts, showInwardModal, inwardProductId]);

  const selectedInwardProd = useMemo(() => {
    return products.find((p) => p.id === inwardProductId) || filteredInwardProducts[0];
  }, [products, inwardProductId, filteredInwardProducts]);

  // Waste Form
  const [wasteProductId, setWasteProductId] = useState('');
  const [wasteQty, setWasteQty] = useState(1);
  const [wasteType, setWasteType] = useState<StockAdjustment['type']>('damage');
  const [wasteReason, setWasteReason] = useState('Damaged during rain/unloading');
  const [wasteSearchQuery, setWasteSearchQuery] = useState('');
  const wasteQtyInputRef = useRef<HTMLInputElement>(null);

  const filteredWasteProducts = useMemo(() => {
    const q = wasteSearchQuery.toLowerCase().trim();
    if (!q) return products;
    return products.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        p.barcode.includes(q) ||
        p.brand.toLowerCase().includes(q)
    );
  }, [products, wasteSearchQuery]);

  useEffect(() => {
    if (showWasteModal && filteredWasteProducts.length > 0) {
      const isCurrentInFiltered = filteredWasteProducts.some((p) => p.id === wasteProductId);
      if (!isCurrentInFiltered) {
        setWasteProductId(filteredWasteProducts[0].id);
      }
    }
  }, [filteredWasteProducts, showWasteModal, wasteProductId]);

  const selectedWasteProd = useMemo(() => {
    return products.find((p) => p.id === wasteProductId) || filteredWasteProducts[0];
  }, [products, wasteProductId, filteredWasteProducts]);

  const handleWasteSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const targetId = wasteProductId || filteredWasteProducts[0]?.id;
    if (!targetId) return;
    const prod = products.find((p) => p.id === targetId);
    if (!prod) return;
    const qtyToDeduct = Number(wasteQty);
    if (isNaN(qtyToDeduct) || qtyToDeduct <= 0) return;

    logStockAdjustment(
      targetId,
      wasteType,
      qtyToDeduct,
      prod.unit,
      wasteReason.trim() || 'Damage / Waste deduction'
    );
    setShowWasteModal(false);
    setWasteSearchQuery('');
  };

  // Calculator
  const [calcInputVal, setCalcInputVal] = useState(1);
  const [calcType, setCalcType] = useState<'ton_to_bags' | 'ton_to_kg' | 'cft_to_truck'>('ton_to_bags');

  const filteredProducts = useMemo(() => {
    return products.filter((p) => {
      const matchCat = categoryFilter === 'all' || p.category === categoryFilter;
      const matchLow = !lowStockOnly || p.currentStock <= p.minStockThreshold;
      const q = search.toLowerCase().trim();
      const matchSearch =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        p.brand.toLowerCase().includes(q) ||
        p.barcode.includes(q);
      return matchCat && matchLow && matchSearch;
    });
  }, [products, categoryFilter, lowStockOnly, search]);

  const handleOpenAdd = () => {
    setEditingProduct(null);
    setFormName('');
    setNameError('');
    setFormSku(`SKU-${Date.now().toString().slice(-5)}`);
    setFormBarcode(`${Date.now()}`.slice(-12));
    setFormCategory(categories[0]?.name || 'General');
    setFormUnit(units[0]?.name || 'Bag');
    setShowInlineAddUnit(false);
    setInlineNewUnitName('');
    setUnitSavedToast('');
    setFormCost(400);
    setFormRegular(460);
    setFormMin(430);
    setFormStock(100);
    setFormThreshold(20);
    setFormBrand('General');
    setShowProductModal(true);
  };

  const handleOpenEdit = (prod: Product) => {
    setEditingProduct(prod);
    setFormName(prod.name);
    setNameError('');
    setFormSku(prod.sku);
    setFormBarcode(prod.barcode);
    setFormCategory(prod.category);
    setFormUnit(prod.unit);
    setShowInlineAddUnit(false);
    setInlineNewUnitName('');
    setUnitSavedToast('');
    setFormCost(prod.costPrice);
    setFormRegular(prod.regularPrice);
    setFormMin(prod.minSellingPrice);
    setFormStock(prod.currentStock);
    setFormThreshold(prod.minStockThreshold);
    setFormBrand(prod.brand);
    setShowProductModal(true);
  };

  const handleQuickAddUnit = () => {
    const clean = inlineNewUnitName.trim();
    if (!clean) return;
    const created = addUnit(clean);
    if (created) {
      setFormUnit(created.name as MaterialUnit);
      setUnitSavedToast(`"${created.name}" saved to database`);
      setTimeout(() => setUnitSavedToast(''), 3000);
    }
    setInlineNewUnitName('');
    setShowInlineAddUnit(false);
  };

  const handleSaveProduct = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = formName.trim();
    if (!cleanName) return;

    if (isDuplicateName) {
      setNameError('All Ready Add This Product / Material Name');
      return;
    }

    setNameError('');
    let effectiveUnit = formUnit;
    if (showInlineAddUnit && inlineNewUnitName.trim() && canManageUnits) {
      const createdUnit = addUnit(inlineNewUnitName.trim());
      if (createdUnit) {
        effectiveUnit = createdUnit.name as MaterialUnit;
        setFormUnit(effectiveUnit);
      }
      setInlineNewUnitName('');
      setShowInlineAddUnit(false);
    }

    if (editingProduct) {
      updateProduct(editingProduct.id, {
        name: cleanName,
        sku: formSku.trim().toUpperCase(),
        barcode: formBarcode.trim(),
        category: formCategory,
        unit: effectiveUnit,
        costPrice: Number(formCost),
        regularPrice: Number(formRegular),
        minSellingPrice: Number(formMin),
        currentStock: Number(formStock),
        minStockThreshold: Number(formThreshold),
        brand: formBrand.trim() || 'General',
      });
    } else {
      addProduct({
        name: cleanName,
        sku: formSku.trim().toUpperCase(),
        barcode: formBarcode.trim() || `${Date.now()}`.slice(-12),
        category: formCategory,
        unit: effectiveUnit,
        costPrice: Number(formCost),
        regularPrice: Number(formRegular),
        minSellingPrice: Number(formMin),
        currentStock: Number(formStock),
        minStockThreshold: Number(formThreshold),
        warehouse: settings.defaultWarehouse,
        brand: formBrand.trim() || 'General',
      });
    }
    setShowProductModal(false);
  };

  const handleInwardSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const targetId = inwardProductId || filteredInwardProducts[0]?.id;
    if (!targetId) return;
    const prod = products.find((p) => p.id === targetId);
    if (!prod) return;
    const qtyToAdd = Number(inwardQty);
    if (isNaN(qtyToAdd) || qtyToAdd <= 0) return;

    logStockAdjustment(
      targetId,
      'inward_purchase',
      qtyToAdd,
      prod.unit,
      `Inward PO delivery: ${inwardSupplier || 'Factory Direct'} (Truck: ${inwardTruckNumber || 'N/A'})`
    );
    setShowInwardModal(false);
    setInwardSearchQuery('');
  };

  return (
    <div className="p-4 sm:p-6 pb-28 space-y-6 max-w-7xl mx-auto font-sans text-slate-800 bg-[#FEFAF3]">
      {/* Top Header & Actions */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pb-4 border-b border-[#EADBCE]">
        <div>
          <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
            <Boxes className="w-5 h-5 text-[#C49A45]" />
            <span>Inventory & Yard Stock Management</span>
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Monitor real-time warehouse stock, edit products, adjust delivery inwards, and log damage
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => setShowCalcModal(true)}
            className="flex items-center gap-1.5 px-3 py-2 text-xs rounded-xl bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 font-semibold cursor-pointer shadow-xs"
          >
            <Calculator className="w-3.5 h-3.5 text-[#C49A45]" />
            <span>Unit Converter</span>
          </button>

          {currentRole.permissions.canManageCategories && (
            <button
              onClick={() => setShowCategoryModal(true)}
              className="flex items-center gap-1.5 px-3 py-2 text-xs rounded-xl bg-white hover:bg-slate-50 text-slate-800 border border-slate-300 font-semibold cursor-pointer shadow-xs"
            >
              <Tag className="w-3.5 h-3.5 text-[#C49A45]" />
              <span>Categories</span>
            </button>
          )}

          {canManageUnits && (
            <button
              onClick={() => setShowUnitModal(true)}
              className="flex items-center gap-1.5 px-3 py-2 text-xs rounded-xl bg-white hover:bg-slate-50 text-slate-800 border border-slate-300 font-semibold cursor-pointer shadow-xs"
            >
              <Ruler className="w-3.5 h-3.5 text-[#C49A45]" />
              <span>Units</span>
            </button>
          )}

          {currentRole.permissions.canAdjustStock && (
            <>
              <button
                onClick={() => {
                  setInwardProductId(products[0]?.id || '');
                  setShowInwardModal(true);
                }}
                className="flex items-center gap-1.5 px-3 py-2 text-xs rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-300 font-bold cursor-pointer"
              >
                <ArrowDownToLine className="w-3.5 h-3.5 text-emerald-600" />
                <span>+ Stock In (Inward)</span>
              </button>
              <button
                onClick={() => {
                  setWasteProductId(products[0]?.id || '');
                  setWasteSearchQuery('');
                  setWasteQty(1);
                  setShowWasteModal(true);
                }}
                className="flex items-center gap-1.5 px-3 py-2 text-xs rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-800 border border-rose-300 font-bold cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5 text-rose-600" />
                <span>Log Damage / Waste</span>
              </button>
            </>
          )}

          {/* REQUIREMENT 4: Edit & Add items strictly from Inventory & Yard */}
          {currentRole.permissions.canManageSettings && (
            <button
              onClick={handleOpenAdd}
              className="flex items-center gap-1.5 px-4 py-2 text-xs rounded-xl bg-[#C49A45] hover:bg-[#b58c38] text-white font-bold shadow-sm transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>+ Add Product</span>
            </button>
          )}
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 p-3 rounded-2xl bg-white border border-[#EADBCE] shadow-xs">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="absolute left-3 top-2.5 w-4 h-4 text-slate-400" />
          <input
            type="text"
            placeholder="Search material name, SKU, brand, barcode..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-3 py-2 text-xs rounded-xl bg-[#FEFAF3] border border-slate-300 text-slate-900 placeholder-slate-400 focus:bg-white focus:outline-none focus:border-[#C49A45]"
          />
        </div>

        <div className="flex items-center gap-2">
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="px-3 py-2 text-xs rounded-xl bg-[#FEFAF3] border border-slate-300 text-slate-900 cursor-pointer"
          >
            <option value="all">All Categories</option>
            {categories.map((c) => (
              <option key={c.id} value={c.name}>
                {c.name}
              </option>
            ))}
          </select>

          <button
            onClick={() => setLowStockOnly(!lowStockOnly)}
            className={`px-3 py-2 text-xs rounded-xl font-bold border transition-colors flex items-center gap-1.5 cursor-pointer ${
              lowStockOnly
                ? 'bg-rose-600 text-white border-rose-600'
                : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
            }`}
          >
            <AlertTriangle className="w-3.5 h-3.5" />
            <span>Low Stock Filter</span>
          </button>
        </div>
      </div>

      {/* Products Table with Edit and Delete Buttons (Requirement 4) */}
      <div className="rounded-2xl bg-white border border-[#EADBCE] overflow-hidden shadow-xs">
        <div className="overflow-x-auto overflow-y-auto max-h-[65vh]">
          <table className="w-full text-left text-xs border-collapse">
            <thead className="bg-[#EBEBEB] text-slate-800 font-bold border-b border-slate-300 sticky top-0 z-20 shadow-xs select-none">
              <tr>
                <th className="py-3 px-4 border-r border-slate-300">Material / SKU</th>
                <th className="py-3 px-4 border-r border-slate-300">Category</th>
                {currentRole.permissions.canViewPurchasePrice && (
                  <th className="py-3 px-4 border-r border-slate-300 text-right">Cost Price</th>
                )}
                <th className="py-3 px-4 border-r border-slate-300 text-right">Selling Price</th>
                <th className="py-3 px-4 border-r border-slate-300 text-right">Min Selling Price</th>
                <th className="py-3 px-4 border-r border-slate-300 text-right">Stock Level</th>
                <th className="py-3 px-4 border-r border-slate-300 text-center">Status</th>
                <th className="py-3 px-4 text-right">Actions (Print / Edit / Delete)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {filteredProducts.map((prod, idx) => {
                const isLowStock = prod.currentStock <= prod.minStockThreshold;
                return (
                  <tr
                    key={prod.id}
                    className={`group table-row-hover ${
                      idx % 2 === 0 ? 'bg-white' : 'bg-[#FAF8F5]'
                    }`}
                  >
                    <td className="py-3 px-4">
                      <span className="font-bold text-slate-900 group-hover:text-white block text-xs">
                        {cleanItemName(prod.name)}
                      </span>
                      <span className="text-[10px] text-[#C49A45] group-hover:text-white/90 font-mono font-bold">
                        {prod.sku} &middot; Barcode: {prod.barcode}
                      </span>
                    </td>
                    <td className="py-3 px-4 font-medium text-slate-800 group-hover:text-white">
                      {prod.category}
                    </td>
                    {currentRole.permissions.canViewPurchasePrice && (
                      <td className="py-3 px-4 text-right font-mono text-slate-500 group-hover:text-white/95 tabular-nums">
                        {settings.currencySymbol}{prod.costPrice.toLocaleString()}
                      </td>
                    )}
                    <td className="py-3 px-4 text-right font-mono font-bold text-slate-900 group-hover:text-white tabular-nums">
                      {settings.currencySymbol}{prod.regularPrice.toLocaleString()}
                      <span className="text-[10px] text-slate-400 group-hover:text-white/85 font-normal ml-0.5">
                        /{prod.unit}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-rose-700 group-hover:text-white tabular-nums font-semibold">
                      {settings.currencySymbol}{prod.minSellingPrice.toLocaleString()}
                    </td>
                    <td className="py-3 px-4 text-right font-mono font-bold tabular-nums">
                      <span
                        className={`${
                          isLowStock ? 'text-rose-600 font-extrabold' : 'text-emerald-700'
                        } group-hover:text-white`}
                      >
                        {prod.currentStock.toLocaleString()} {prod.unit}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-center">
                      <span
                        className={`inline-block px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                          isLowStock
                            ? 'bg-rose-50 text-rose-700 border border-rose-200 group-hover:bg-white group-hover:text-rose-700 group-hover:border-white'
                            : 'bg-emerald-50 text-emerald-700 border border-emerald-200 group-hover:bg-white/25 group-hover:text-white group-hover:border-white/50'
                        }`}
                      >
                        {isLowStock ? 'Low Stock' : 'Sufficient'}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right">
                      {/* Actions: Print Sticker, Edit, and Delete */}
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedStickerProduct(prod);
                            setStickerCopies(1);
                          }}
                          className="p-1.5 rounded-lg bg-amber-50 group-hover:bg-white group-hover:text-[#FF653F] group-hover:border-white hover:bg-[#C49A45] hover:text-white text-[#C49A45] border border-[#C49A45]/30 transition-colors cursor-pointer flex items-center gap-1"
                          title="Print Product Sticker Label (Material Name, SKU, Price)"
                        >
                          <Printer className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleOpenEdit(prod)}
                          className="p-1.5 rounded-lg bg-slate-100 group-hover:bg-white group-hover:text-[#FF653F] hover:bg-[#C49A45] hover:text-white text-slate-700 transition-colors cursor-pointer"
                          title="Edit Product"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setProductToDelete(prod)}
                          className="p-1.5 rounded-lg bg-rose-50 group-hover:bg-white group-hover:text-rose-600 group-hover:border-white hover:bg-rose-600 hover:text-white text-rose-600 border border-rose-200 transition-colors cursor-pointer"
                          title="Delete Product"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
              {filteredProducts.length === 0 && (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-slate-400">
                    <Boxes className="w-9 h-9 mx-auto text-slate-300 mb-2" />
                    <p className="text-sm font-semibold text-slate-600">No products found</p>
                    <button
                      onClick={handleOpenAdd}
                      className="mt-3 inline-flex items-center gap-1.5 px-3 py-1.5 text-xs rounded-xl bg-[#C49A45] hover:bg-[#b58c38] text-white font-bold cursor-pointer"
                    >
                      <Plus className="w-4 h-4" />
                      <span>Add First Product</span>
                    </button>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Damage & Waste Audit History Table */}
      <div className="rounded-2xl bg-white border border-[#EADBCE] overflow-hidden shadow-xs mt-6">
        <div className="p-4 bg-[#FEFAF3] border-b border-[#EADBCE] flex items-center justify-between">
          <div>
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Trash2 className="w-4 h-4 text-rose-600" />
              <span>Damage, Breakage & Waste Loss History Log</span>
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Historical record of stock deductions due to damage, rain, breakage, and audit losses
            </p>
          </div>
        </div>
        <div className="overflow-x-auto overflow-y-auto max-h-[60vh]">
          <table className="w-full text-left text-xs border-collapse">
            <thead className="bg-[#EBEBEB] text-slate-800 font-bold border-b border-slate-300 sticky top-0 z-20 shadow-xs">
              <tr>
                <th className="py-2.5 px-3 border-r border-slate-300">Date & Time</th>
                <th className="py-2.5 px-3 border-r border-slate-300">Material Name</th>
                <th className="py-2.5 px-3 border-r border-slate-300 text-center">Loss Type</th>
                <th className="py-2.5 px-3 border-r border-slate-300 text-right">Deducted Qty</th>
                <th className="py-2.5 px-3 border-r border-slate-300">Reason / Narration</th>
                <th className="py-2.5 px-3 text-center">Logged By</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {stockAdjustments
                .filter((adj) => adj.type !== 'inward_purchase')
                .map((adj) => (
                  <tr key={adj.id} className="hover:bg-rose-50/30 transition-colors">
                    <td className="py-2 px-3 font-mono text-[11px] text-slate-500 whitespace-nowrap">
                      {new Date(adj.date).toLocaleString()}
                    </td>
                    <td className="py-2 px-3 font-bold text-slate-900">{adj.productName}</td>
                    <td className="py-2 px-3 text-center">
                      <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase bg-rose-100 text-rose-800 border border-rose-300">
                        {adj.type.replace('_', ' ')}
                      </span>
                    </td>
                    <td className="py-2 px-3 text-right font-mono font-bold text-rose-700 tabular-nums">
                      -{adj.quantity.toLocaleString()} {adj.unit}
                    </td>
                    <td className="py-2 px-3 text-slate-600 font-medium">{adj.reason}</td>
                    <td className="py-2 px-3 text-center text-slate-500 text-[11px]">{adj.loggedBy}</td>
                  </tr>
                ))}
              {stockAdjustments.filter((adj) => adj.type !== 'inward_purchase').length === 0 && (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-slate-400">
                    No damage or waste stock deductions logged yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Product Add / Edit Modal */}
      {showProductModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 overflow-y-auto">
          <div className="w-full max-w-lg rounded-3xl bg-white border border-[#EADBCE] shadow-2xl p-6 text-slate-900 space-y-4 my-auto">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200">
              <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <Edit2 className="w-5 h-5 text-[#C49A45]" />
                <span>{editingProduct ? 'Edit Product Details' : 'Add New Inventory Material'}</span>
              </h3>
              <button
                type="button"
                onClick={() => setShowProductModal(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveProduct} className="space-y-3 text-xs">
              {(isDuplicateName || nameError) && (
                <div className="p-3 rounded-2xl bg-rose-50 border-2 border-rose-300 text-rose-700 text-xs font-bold flex items-center gap-2 animate-in fade-in">
                  <AlertTriangle className="w-4 h-4 shrink-0 text-rose-600" />
                  <span>All Ready Add This Product / Material Name</span>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 font-bold mb-1">Product / Material Name *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Shah Cement 50kg"
                    value={formName}
                    onChange={(e) => {
                      setFormName(e.target.value);
                      if (nameError) setNameError('');
                    }}
                    className={`w-full px-3 py-2 rounded-xl bg-[#FEFAF3] border text-slate-900 focus:bg-white focus:outline-none transition-all ${
                      isDuplicateName || nameError
                        ? 'border-rose-500 ring-2 ring-rose-200'
                        : 'border-slate-300 focus:border-[#C49A45]'
                    }`}
                  />
                  {(isDuplicateName || nameError) && (
                    <p className="mt-1 text-[11px] font-bold text-rose-600 flex items-center gap-1">
                      <AlertTriangle className="w-3 h-3 shrink-0" />
                      <span>All Ready Add This Product / Material Name</span>
                    </p>
                  )}
                </div>
                <div>
                  <label className="block text-slate-700 font-bold mb-1">SKU Code *</label>
                  <input
                    type="text"
                    required
                    value={formSku}
                    onChange={(e) => setFormSku(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-[#FEFAF3] border border-slate-300 text-slate-900 focus:bg-white focus:outline-none focus:border-[#C49A45] font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-slate-700 font-bold mb-1">Category</label>
                  <select
                    value={formCategory}
                    onChange={(e) => setFormCategory(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-[#FEFAF3] border border-slate-300 text-slate-900 focus:bg-white focus:outline-none focus:border-[#C49A45]"
                  >
                    {categories.length === 0 ? (
                      <option value="General">General</option>
                    ) : (
                      categories.map((c) => (
                        <option key={c.id} value={c.name}>
                          {c.name}
                        </option>
                      ))
                    )}
                  </select>
                </div>
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-slate-700 font-bold">Unit of Measure</label>
                    {canManageUnits && (
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setShowInlineAddUnit((prev) => !prev);
                            setInlineNewUnitName('');
                          }}
                          className="text-[11px] font-bold text-[#C49A45] hover:text-[#97732a] hover:underline flex items-center gap-0.5 cursor-pointer"
                          title="Add new unit of measure (Auto-saved to database)"
                        >
                          <Plus className="w-3 h-3" />
                          <span>Add</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setShowUnitModal(true)}
                          className="text-[11px] font-semibold text-slate-500 hover:text-slate-800 hover:underline cursor-pointer"
                          title="Manage all units of measure"
                        >
                          Manage
                        </button>
                      </div>
                    )}
                  </div>
                  <select
                    value={formUnit}
                    onChange={(e) => {
                      const val = e.target.value;
                      if (val === '__ADD_NEW_UNIT__') {
                        setShowInlineAddUnit(true);
                        setInlineNewUnitName('');
                      } else {
                        setFormUnit(val as MaterialUnit);
                      }
                    }}
                    className="w-full px-3 py-2 rounded-xl bg-[#FEFAF3] border border-slate-300 text-slate-900 focus:bg-white focus:outline-none focus:border-[#C49A45]"
                  >
                    {units.map((u) => (
                      <option key={u.id} value={u.name}>
                        {u.name}
                      </option>
                    ))}
                    {formUnit && !units.some((u) => u.name === formUnit) && (
                      <option value={formUnit}>{formUnit}</option>
                    )}
                    {canManageUnits && (
                      <option value="__ADD_NEW_UNIT__">+ Add New Unit...</option>
                    )}
                  </select>

                  {showInlineAddUnit && canManageUnits && (
                    <div className="mt-1.5 p-2 rounded-xl bg-[#FEFAF3] border border-[#C49A45]/50 space-y-1.5">
                      <input
                        type="text"
                        autoFocus
                        placeholder="New unit (e.g. Roll, Carton, Liter)"
                        value={inlineNewUnitName}
                        onChange={(e) => setInlineNewUnitName(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            handleQuickAddUnit();
                          } else if (e.key === 'Escape') {
                            setShowInlineAddUnit(false);
                          }
                        }}
                        className="w-full px-2.5 py-1.5 text-xs rounded-lg bg-white border border-slate-300 text-slate-900 focus:outline-none focus:border-[#C49A45]"
                      />
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={handleQuickAddUnit}
                          disabled={!inlineNewUnitName.trim()}
                          className="flex-1 py-1 px-2 text-[11px] font-bold rounded-lg bg-[#C49A45] hover:bg-[#b58c38] disabled:opacity-50 text-white cursor-pointer"
                        >
                          Save Unit
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setShowInlineAddUnit(false);
                            setInlineNewUnitName('');
                          }}
                          className="py-1 px-2 text-[11px] font-semibold rounded-lg border border-slate-300 text-slate-600 hover:bg-slate-100 cursor-pointer"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  )}

                  {unitSavedToast && (
                    <p className="mt-1 text-[10px] font-bold text-emerald-700 flex items-center gap-1">
                      <CheckCircle2 className="w-3 h-3 text-emerald-600 shrink-0" />
                      <span>{unitSavedToast}</span>
                    </p>
                  )}
                </div>
                <div>
                  <label className="block text-slate-700 font-bold mb-1">Brand Name</label>
                  <input
                    type="text"
                    value={formBrand}
                    onChange={(e) => setFormBrand(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-[#FEFAF3] border border-slate-300 text-slate-900 focus:bg-white focus:outline-none focus:border-[#C49A45]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 p-3 rounded-2xl bg-[#FEFAF3] border border-[#EADBCE]">
                <div>
                  <label className="block text-[10px] text-slate-600 font-semibold mb-0.5">Cost Price</label>
                  <input
                    type="number"
                    min="0"
                    step="0.001"
                    value={formCost}
                    onChange={(e) => setFormCost(parseFloat(e.target.value) || 0)}
                    className="w-full px-2 py-1.5 text-xs font-mono rounded-lg bg-white border border-slate-300 text-slate-900"
                  />
                </div>
                <div>
                  <label className="block text-[10px] text-slate-800 font-bold mb-0.5">Selling Price</label>
                  <input
                    type="number"
                    min="0"
                    step="0.001"
                    value={formRegular}
                    onChange={(e) => setFormRegular(parseFloat(e.target.value) || 0)}
                    className="w-full px-2 py-1.5 text-xs font-mono font-bold rounded-lg bg-white border border-slate-300 text-[#C49A45]"
                  />
                </div>
                <div>
                  <label className="block text-[10px] text-rose-700 font-semibold mb-0.5">Min Price Guard</label>
                  <input
                    type="number"
                    min="0"
                    step="0.001"
                    value={formMin}
                    onChange={(e) => setFormMin(parseFloat(e.target.value) || 0)}
                    className="w-full px-2 py-1.5 text-xs font-mono rounded-lg bg-white border border-slate-300 text-rose-700"
                  />
                </div>
                <div>
                  <label className="block text-[10px] text-slate-800 font-bold mb-0.5">Current Stock</label>
                  <input
                    type="number"
                    min="0"
                    value={formStock}
                    onChange={(e) => setFormStock(parseFloat(e.target.value) || 0)}
                    className="w-full px-2 py-1.5 text-xs font-mono font-bold rounded-lg bg-white border border-slate-300 text-emerald-700"
                  />
                </div>
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setShowProductModal(false);
                    setNameError('');
                  }}
                  className="flex-1 py-2 rounded-xl border border-slate-300 text-slate-700 hover:bg-slate-100 font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isDuplicateName}
                  className={`flex-1 py-2 rounded-xl text-white font-bold shadow-md cursor-pointer transition-all ${
                    isDuplicateName
                      ? 'bg-rose-400 opacity-60 cursor-not-allowed'
                      : 'bg-[#C49A45] hover:bg-[#b58c38]'
                  }`}
                >
                  Save Product
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Dynamic Category Modal */}
      {showCategoryModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 overflow-y-auto">
          <div className="w-full max-w-md rounded-3xl bg-white border border-[#EADBCE] shadow-2xl p-6 text-slate-900 space-y-4 my-auto">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200">
              <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <Tag className="w-5 h-5 text-[#C49A45]" />
                <span>Categories Management</span>
              </h3>
              <button
                type="button"
                onClick={() => setShowCategoryModal(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!newCatName.trim()) return;
                addCategory(newCatName.trim());
                setNewCatName('');
              }}
              className="space-y-3 text-xs"
            >
              <div>
                <label className="block text-slate-700 font-bold mb-1">
                  New Category Name *
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    required
                    placeholder="e.g. Glass & Aluminum"
                    value={newCatName}
                    onChange={(e) => setNewCatName(e.target.value)}
                    className="flex-1 px-3 py-2 text-xs rounded-xl bg-[#FEFAF3] border border-slate-300 text-slate-900 focus:bg-white focus:outline-none focus:border-[#C49A45]"
                  />
                  <button
                    type="submit"
                    className="px-4 py-2 text-xs font-bold rounded-xl bg-[#C49A45] hover:bg-[#b58c38] text-white cursor-pointer shrink-0"
                  >
                    + Add
                  </button>
                </div>
              </div>
            </form>

            <div className="space-y-1.5 pt-2">
              <span className="text-xs font-bold text-slate-700 block">Existing Categories:</span>
              <div className="max-h-52 overflow-y-auto space-y-1">
                {categories.map((c) => (
                  <div key={c.id} className="p-2.5 rounded-xl bg-[#FEFAF3] border border-[#EADBCE] flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-800">{c.name}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Dynamic Unit of Measure Management Modal */}
      {showUnitModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 overflow-y-auto">
          <div className="w-full max-w-md rounded-3xl bg-white border border-[#EADBCE] shadow-2xl p-6 text-slate-900 space-y-4 my-auto">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200">
              <div>
                <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                  <Ruler className="w-5 h-5 text-[#C49A45]" />
                  <span>Unit of Measure Management</span>
                </h3>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Custom units auto-save to Firebase Firestore & appear in product forms
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setShowUnitModal(false);
                  setEditingUnitId(null);
                  setNewUnitName('');
                  setNewUnitDesc('');
                }}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!newUnitName.trim()) return;
                if (editingUnitId) {
                  updateUnit(editingUnitId, newUnitName.trim(), newUnitDesc.trim());
                  setEditingUnitId(null);
                } else {
                  const created = addUnit(newUnitName.trim(), newUnitDesc.trim());
                  if (created && showProductModal) {
                    setFormUnit(created.name as MaterialUnit);
                  }
                }
                setNewUnitName('');
                setNewUnitDesc('');
              }}
              className="space-y-2.5 p-3.5 rounded-2xl bg-[#FEFAF3] border border-[#EADBCE] text-xs"
            >
              <div>
                <label className="block text-slate-700 font-bold mb-1">
                  {editingUnitId ? 'Edit Unit Name *' : 'New Unit Name *'}
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Roll, Carton, Liter, Feet, Sheet"
                  value={newUnitName}
                  onChange={(e) => setNewUnitName(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-xl bg-white border border-slate-300 text-slate-900 focus:outline-none focus:border-[#C49A45]"
                />
              </div>
              <div>
                <label className="block text-slate-700 font-bold mb-1">
                  Description (Optional)
                </label>
                <input
                  type="text"
                  placeholder="e.g. Standard 50m pipe roll"
                  value={newUnitDesc}
                  onChange={(e) => setNewUnitDesc(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-xl bg-white border border-slate-300 text-slate-900 focus:outline-none focus:border-[#C49A45]"
                />
              </div>
              <div className="flex gap-2 pt-1">
                {editingUnitId && (
                  <button
                    type="button"
                    onClick={() => {
                      setEditingUnitId(null);
                      setNewUnitName('');
                      setNewUnitDesc('');
                    }}
                    className="px-3 py-2 text-xs rounded-xl border border-slate-300 text-slate-700 hover:bg-slate-100 font-semibold cursor-pointer"
                  >
                    Cancel
                  </button>
                )}
                <button
                  type="submit"
                  className="flex-1 px-4 py-2 text-xs font-bold rounded-xl bg-[#C49A45] hover:bg-[#b58c38] text-white cursor-pointer"
                >
                  {editingUnitId ? 'Update Unit' : '+ Add & Auto-Save Unit'}
                </button>
              </div>
            </form>

            <div className="space-y-1.5 pt-1">
              <span className="text-xs font-bold text-slate-700 block">
                Saved Units ({units.length}):
              </span>
              <div className="max-h-56 overflow-y-auto space-y-1.5 pr-1">
                {units.map((u) => (
                  <div
                    key={u.id}
                    className="p-2.5 rounded-xl bg-[#FEFAF3] border border-[#EADBCE] flex items-center justify-between gap-2 text-xs"
                  >
                    <div className="min-w-0">
                      <span className="font-bold text-slate-900 block truncate">{u.name}</span>
                      {u.description && (
                        <span className="text-[11px] text-slate-500 block truncate">{u.description}</span>
                      )}
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingUnitId(u.id);
                          setNewUnitName(u.name);
                          setNewUnitDesc(u.description || '');
                        }}
                        className="p-1.5 rounded-lg text-slate-600 hover:text-slate-900 hover:bg-white cursor-pointer"
                        title="Edit Unit"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteUnit(u.id)}
                        className="p-1.5 rounded-lg text-rose-500 hover:text-rose-700 hover:bg-white cursor-pointer"
                        title="Delete Unit"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {productToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
          <div className="w-full max-w-sm rounded-3xl bg-white border border-rose-200 p-6 shadow-2xl space-y-3">
            <h3 className="text-base font-bold text-rose-700 flex items-center gap-2">
              <Trash2 className="w-5 h-5 text-rose-600" />
              <span>Delete Product from Inventory?</span>
            </h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Are you sure you want to permanently delete <strong className="text-slate-900">"{productToDelete.name}"</strong>?
            </p>
            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={() => setProductToDelete(null)}
                className="flex-1 py-2 text-xs rounded-xl border border-slate-300 text-slate-700 hover:bg-slate-100 font-semibold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  deleteProduct(productToDelete.id);
                  setProductToDelete(null);
                }}
                className="flex-1 py-2 text-xs rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold cursor-pointer"
              >
                Yes, Delete
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Inward Modal */}
      {showInwardModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
          <div className="w-full max-w-md rounded-3xl bg-white border border-slate-200 p-6 shadow-2xl space-y-3">
            <h3 className="text-base font-bold text-emerald-800 flex items-center gap-2">
              <ArrowDownToLine className="w-5 h-5 text-emerald-600" />
              <span>Receive Inward Stock Delivery</span>
            </h3>
            <form onSubmit={handleInwardSubmit} className="space-y-3 text-xs">
              <div>
                <label className="block text-slate-700 font-bold mb-1">Select Material * (Code | Item Name | Stock | MRP)</label>
                <div className="mb-2 relative">
                  <Search className="absolute left-2.5 top-2.5 w-3.5 h-3.5 text-slate-400" />
                  <input
                    type="text"
                    placeholder="Search material by name, SKU, barcode (Press Enter to select)..."
                    value={inwardSearchQuery}
                    onChange={(e) => setInwardSearchQuery(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        if (filteredInwardProducts.length > 0) {
                          setInwardProductId(filteredInwardProducts[0].id);
                          inwardQtyInputRef.current?.focus();
                          inwardQtyInputRef.current?.select();
                        }
                      }
                    }}
                    className="w-full pl-8 pr-2.5 py-1.5 text-xs rounded-xl bg-[#FEFAF3] border border-slate-300 text-slate-900 placeholder-slate-400 focus:bg-white focus:outline-none focus:border-emerald-500 font-medium"
                  />
                </div>

                {/* ERP Row & Column Table for Material Selection matching Image 1 */}
                <div className="border border-slate-200 rounded-xl overflow-hidden max-h-48 overflow-y-auto mb-2">
                  <table className="w-full text-left text-[11px] border-collapse">
                    <thead className="bg-[#EBEBEB] text-slate-700 font-bold border-b border-slate-300 sticky top-0 z-10">
                      <tr>
                        <th className="py-1 px-2 border-r border-slate-300 w-24">Code</th>
                        <th className="py-1 px-2 border-r border-slate-300">Item Name</th>
                        <th className="py-1 px-2 border-r border-slate-300 text-center w-20">Stock</th>
                        <th className="py-1 px-2 text-right w-20">MRP</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredInwardProducts.slice(0, 50).map((p) => {
                        const isSelected = p.id === inwardProductId;
                        return (
                          <tr
                            key={p.id}
                            onClick={() => {
                              setInwardProductId(p.id);
                              inwardQtyInputRef.current?.focus();
                              inwardQtyInputRef.current?.select();
                            }}
                            className={`cursor-pointer transition-colors select-none ${
                              isSelected
                                ? 'bg-[#2563eb] text-white font-bold'
                                : 'hover:bg-amber-50 text-slate-800'
                            }`}
                          >
                            <td className="py-1 px-2 border-r border-slate-200/50 font-mono whitespace-nowrap">
                              <span className="flex items-center gap-1">
                                {isSelected ? (
                                  <span className="text-amber-300">▸</span>
                                ) : (
                                  <span className="inline-block w-2"></span>
                                )}
                                <span>{p.sku}</span>
                              </span>
                            </td>
                            <td className="py-1 px-2 border-r border-slate-200/50 truncate max-w-[150px]">
                              {p.name}
                            </td>
                            <td className="py-1 px-2 border-r border-slate-200/50 text-center font-mono whitespace-nowrap">
                              {p.currentStock} {p.unit}
                            </td>
                            <td className="py-1 px-2 text-right font-mono font-bold whitespace-nowrap">
                              {settings.currencySymbol}{Number(p.regularPrice).toFixed(3)}
                            </td>
                          </tr>
                        );
                      })}
                      {filteredInwardProducts.length === 0 && (
                        <tr>
                          <td colSpan={4} className="py-4 text-center text-slate-400">
                            No materials found
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              {selectedInwardProd && (
                <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-950 flex items-center justify-between">
                  <div>
                    <span className="text-[10px] text-slate-500 block uppercase font-bold">Selected Material</span>
                    <strong className="text-slate-900 text-xs block font-bold">{selectedInwardProd.name}</strong>
                    <span className="text-[10px] text-slate-500 font-mono">SKU: {selectedInwardProd.sku}</span>
                  </div>
                  <div className="text-right font-mono">
                    <span className="text-[10px] text-slate-500 block">Stock Auto-Addition</span>
                    <span className="text-slate-700">{selectedInwardProd.currentStock}</span>
                    <span className="text-emerald-700 font-bold"> + {Number(inwardQty) || 0}</span>
                    <span className="font-extrabold text-emerald-800 block text-xs">
                      = {(Number(selectedInwardProd.currentStock) + (Number(inwardQty) || 0)).toLocaleString()} {selectedInwardProd.unit}
                    </span>
                  </div>
                </div>
              )}

              <div>
                <label className="block text-slate-700 font-bold mb-1">Quantity *</label>
                <input
                  ref={inwardQtyInputRef}
                  type="number"
                  min="1"
                  required
                  value={inwardQty}
                  onChange={(e) => setInwardQty(parseFloat(e.target.value) || 0)}
                  className="w-full px-3 py-2 rounded-xl bg-[#FEFAF3] border border-slate-300 text-slate-900 font-mono font-bold focus:bg-white focus:outline-none focus:border-emerald-500"
                />
              </div>
              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowInwardModal(false)}
                  className="flex-1 py-2 rounded-xl border border-slate-300 text-slate-700 hover:bg-slate-100 font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold cursor-pointer"
                >
                  Add to Yard Stock
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Waste / Damage Modal */}
      {showWasteModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
          <div className="w-full max-w-md rounded-3xl bg-white border border-rose-200 p-6 shadow-2xl space-y-3">
            <h3 className="text-base font-bold text-rose-700 flex items-center gap-2">
              <Trash2 className="w-5 h-5 text-rose-600" />
              <span>Log Damage, Breakage or Waste</span>
            </h3>
            <form onSubmit={handleWasteSubmit} className="space-y-3 text-xs">
              <div>
                <label className="block text-slate-700 font-bold mb-1">Select Material * (Code | Item Name | Stock)</label>
                <div className="mb-2 relative">
                  <Search className="absolute left-2.5 top-2.5 w-3.5 h-3.5 text-slate-400" />
                  <input
                    type="text"
                    placeholder="Search material by name, SKU, barcode..."
                    value={wasteSearchQuery}
                    onChange={(e) => setWasteSearchQuery(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        if (filteredWasteProducts.length > 0) {
                          setWasteProductId(filteredWasteProducts[0].id);
                          wasteQtyInputRef.current?.focus();
                          wasteQtyInputRef.current?.select();
                        }
                      }
                    }}
                    className="w-full pl-8 pr-2.5 py-1.5 text-xs rounded-xl bg-[#FEFAF3] border border-slate-300 text-slate-900 placeholder-slate-400 focus:bg-white focus:outline-none focus:border-rose-500 font-medium"
                  />
                </div>

                <div className="border border-slate-200 rounded-xl overflow-hidden max-h-48 overflow-y-auto mb-2">
                  <table className="w-full text-left text-[11px] border-collapse">
                    <thead className="bg-[#EBEBEB] text-slate-700 font-bold border-b border-slate-300 sticky top-0 z-10">
                      <tr>
                        <th className="py-1 px-2 border-r border-slate-300 w-24">Code</th>
                        <th className="py-1 px-2 border-r border-slate-300">Item Name</th>
                        <th className="py-1 px-2 border-r border-slate-300 text-center w-20">Stock</th>
                        <th className="py-1 px-2 text-right w-20">MRP</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredWasteProducts.slice(0, 50).map((p) => {
                        const isSelected = p.id === wasteProductId;
                        return (
                          <tr
                            key={p.id}
                            onClick={() => {
                              setWasteProductId(p.id);
                              wasteQtyInputRef.current?.focus();
                              wasteQtyInputRef.current?.select();
                            }}
                            className={`cursor-pointer transition-colors select-none ${
                              isSelected
                                ? 'bg-rose-600 text-white font-bold'
                                : 'hover:bg-amber-50 text-slate-800'
                            }`}
                          >
                            <td className="py-1 px-2 border-r border-slate-200/50 font-mono whitespace-nowrap">
                              <span className="flex items-center gap-1">
                                {isSelected ? (
                                  <span className="text-amber-300">▸</span>
                                ) : (
                                  <span className="inline-block w-2"></span>
                                )}
                                <span>{p.sku}</span>
                              </span>
                            </td>
                            <td className="py-1 px-2 border-r border-slate-200/50 truncate max-w-[150px]">
                              {p.name}
                            </td>
                            <td className="py-1 px-2 border-r border-slate-200/50 text-center font-mono whitespace-nowrap">
                              {p.currentStock} {p.unit}
                            </td>
                            <td className="py-1 px-2 text-right font-mono font-bold whitespace-nowrap">
                              {settings.currencySymbol}{Number(p.regularPrice).toFixed(3)}
                            </td>
                          </tr>
                        );
                      })}
                      {filteredWasteProducts.length === 0 && (
                        <tr>
                          <td colSpan={4} className="py-4 text-center text-slate-400">
                            No materials found
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              {selectedWasteProd && (
                <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-950 flex items-center justify-between">
                  <div>
                    <span className="text-[10px] text-slate-500 block uppercase font-bold">Selected Material</span>
                    <strong className="text-slate-900 text-xs block font-bold">{selectedWasteProd.name}</strong>
                    <span className="text-[10px] text-slate-500 font-mono">SKU: {selectedWasteProd.sku}</span>
                  </div>
                  <div className="text-right font-mono">
                    <span className="text-[10px] text-slate-500 block">Stock Deduction Preview</span>
                    <span className="text-slate-700">{selectedWasteProd.currentStock}</span>
                    <span className="text-rose-700 font-bold"> - {Number(wasteQty) || 0}</span>
                    <span className="font-extrabold text-rose-800 block text-xs">
                      = {Math.max(0, Number(selectedWasteProd.currentStock) - (Number(wasteQty) || 0)).toLocaleString()} {selectedWasteProd.unit}
                    </span>
                  </div>
                </div>
              )}

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-slate-700 font-bold mb-1">Loss Type</label>
                  <select
                    value={wasteType}
                    onChange={(e) => setWasteType(e.target.value as StockAdjustment['type'])}
                    className="w-full px-3 py-2 rounded-xl bg-[#FEFAF3] border border-slate-300 text-slate-900 cursor-pointer"
                  >
                    <option value="damage">Damage</option>
                    <option value="breakage">Breakage</option>
                    <option value="waste">Waste</option>
                    <option value="yard_audit_loss">Yard Audit Loss</option>
                  </select>
                </div>
                <div>
                  <label className="block text-slate-700 font-bold mb-1">Quantity to Deduct *</label>
                  <input
                    ref={wasteQtyInputRef}
                    type="number"
                    min="1"
                    required
                    value={wasteQty}
                    onChange={(e) => setWasteQty(parseFloat(e.target.value) || 0)}
                    className="w-full px-3 py-2 rounded-xl bg-[#FEFAF3] border border-slate-300 text-slate-900 font-mono font-bold focus:bg-white focus:outline-none focus:border-rose-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-700 font-bold mb-1">Reason / Explanation *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Damaged during rain / broken during unloading"
                  value={wasteReason}
                  onChange={(e) => setWasteReason(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[#FEFAF3] border border-slate-300 text-slate-900 focus:bg-white focus:outline-none focus:border-rose-500"
                />
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowWasteModal(false)}
                  className="flex-1 py-2 rounded-xl border border-slate-300 text-slate-700 hover:bg-slate-100 font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold cursor-pointer shadow-md"
                >
                  Confirm & Deduct Stock
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Unit Converter */}
      {showCalcModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
          <div className="w-full max-w-sm rounded-3xl bg-white border border-[#EADBCE] p-6 shadow-2xl space-y-3 text-slate-900">
            <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Calculator className="w-5 h-5 text-[#C49A45]" />
              <span>Building Materials Unit Converter</span>
            </h3>
            <div className="space-y-3 text-xs">
              <div>
                <label className="block text-slate-700 font-bold mb-1">Conversion Formula</label>
                <select
                  value={calcType}
                  onChange={(e) => setCalcType(e.target.value as any)}
                  className="w-full px-3 py-2 rounded-xl bg-[#FEFAF3] border border-slate-300 text-slate-900"
                >
                  <option value="ton_to_bags">Cement: Ton to Bags (1 Ton = 20 Bags @ 50kg)</option>
                  <option value="ton_to_kg">Steel Rebar: Ton to Kg (1 Ton = 1,000 Kg)</option>
                  <option value="cft_to_truck">Sand: CFT to Dump Truck (1 Truck ≈ 480 CFT)</option>
                </select>
              </div>
              <div>
                <label className="block text-slate-700 font-bold mb-1">Quantity</label>
                <input
                  type="number"
                  min="0"
                  step="any"
                  value={calcInputVal}
                  onChange={(e) => setCalcInputVal(parseFloat(e.target.value) || 0)}
                  className="w-full px-3 py-2 rounded-xl bg-[#FEFAF3] border border-slate-300 text-slate-900 font-mono font-bold text-sm"
                />
              </div>
              <div className="p-3 bg-[#FEFAF3] rounded-2xl text-center font-mono border border-[#C49A45]/30">
                <span className="text-[11px] text-slate-500 block mb-0.5">Equivalence:</span>
                <span className="text-base font-extrabold text-[#C49A45]">
                  {calcType === 'ton_to_bags' && `${(calcInputVal * 20).toFixed(1)} Bags (50kg)`}
                  {calcType === 'ton_to_kg' && `${(calcInputVal * 1000).toLocaleString()} Kg`}
                  {calcType === 'cft_to_truck' && `${(calcInputVal / 480).toFixed(2)} Trucks`}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setShowCalcModal(false)}
                className="w-full py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 font-semibold rounded-xl text-xs cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Product Sticker Label Print Modal */}
      {selectedStickerProduct && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 overflow-y-auto">
          <div className="w-full max-w-md rounded-3xl bg-white border border-[#EADBCE] shadow-2xl p-6 text-slate-900 space-y-4 my-auto">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200">
              <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <Printer className="w-5 h-5 text-[#C49A45]" />
                <span>Print Product Sticker Label</span>
              </h3>
              <button
                type="button"
                onClick={() => setSelectedStickerProduct(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Live Sticker Preview Card */}
            <div className="p-4 bg-[#FEFAF3] border border-[#EADBCE] rounded-2xl flex flex-col items-center justify-center">
              <span className="text-[10px] uppercase font-bold text-slate-400 mb-2">
                Live Sticker Preview (38mm &times; 25mm)
              </span>

              <div className="w-[250px] bg-white border-2 border-slate-800 rounded-xl px-2.5 py-2 shadow-md flex flex-col justify-between text-left space-y-1 overflow-hidden">
                <div className="border-b border-slate-200 pb-1">
                  <span
                    className={`font-extrabold uppercase text-slate-800 tracking-tight block leading-tight break-words ${
                      (settings.businessName || '').trim().length > 42
                        ? 'text-[7.5px]'
                        : (settings.businessName || '').trim().length > 24
                        ? 'text-[8.5px]'
                        : 'text-[9.5px]'
                    }`}
                  >
                    {settings.businessName || 'STORE LABEL'}
                  </span>
                </div>

                <div>
                  <strong className="text-[11px] font-extrabold text-slate-900 block leading-snug line-clamp-2">
                    {cleanItemName(selectedStickerProduct.name)}
                  </strong>
                </div>

                <div className="space-y-0.5">
                  <div className="font-sans font-black text-[13px] text-slate-900 leading-tight break-words">
                    SKU: {selectedStickerProduct.sku}
                  </div>
                  <div className="font-sans font-black text-[16px] text-slate-900 leading-tight whitespace-nowrap">
                    {settings.currencySymbol}
                    {formatCurrencyAmount(selectedStickerProduct.regularPrice)}
                    {selectedStickerProduct.unit ? (
                      <span className="text-[11px] text-slate-700 font-bold">/{selectedStickerProduct.unit}</span>
                    ) : (
                      ''
                    )}
                  </div>
                </div>

                <div className="pt-1 border-t border-slate-200 bg-white flex items-center justify-center">
                  <BarcodeSVG
                    value={(selectedStickerProduct.barcode || selectedStickerProduct.sku || '').trim()}
                    height={24}
                    fontSize={9.5}
                    marginLeft={6}
                    marginRight={6}
                  />
                </div>
              </div>
            </div>

            {/* Copies Selection & Print Trigger */}
            <div className="space-y-3 text-xs">
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-slate-700 font-bold block">
                    Number of Sticker Copies to Print
                  </label>
                  <span className="text-[11px] text-slate-500 font-mono font-bold">
                    Preset:
                  </span>
                </div>
                <input
                  type="number"
                  min="1"
                  max="500"
                  value={stickerCopies}
                  onChange={(e) => setStickerCopies(Math.max(1, parseInt(e.target.value) || 1))}
                  className="w-full px-3 py-2 rounded-xl bg-[#FEFAF3] border border-slate-300 text-slate-900 font-mono font-bold text-base focus:bg-white focus:outline-none focus:border-[#C49A45]"
                />
                <div className="flex gap-1.5 mt-2">
                  {[1, 5, 10, 50, 100].map((num) => (
                    <button
                      key={num}
                      type="button"
                      onClick={() => setStickerCopies(num)}
                      className={`flex-1 py-1 rounded-lg text-xs font-mono font-bold border cursor-pointer transition-all ${
                        stickerCopies === num
                          ? 'bg-[#C49A45] text-white border-[#C49A45] shadow-xs'
                          : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-100'
                      }`}
                    >
                      {num} {num === 1 ? 'Copy' : 'Pcs'}
                    </button>
                  ))}
                </div>
              </div>

              <div className="pt-2 space-y-2">
                <button
                  type="button"
                  onClick={() => {
                    printProductSticker(selectedStickerProduct, settings, stickerCopies);
                  }}
                  className="w-full py-3 rounded-xl bg-[#C49A45] hover:bg-[#b58c38] text-white font-extrabold shadow-md cursor-pointer transition-colors flex items-center justify-center gap-2 text-sm"
                >
                  <Printer className="w-4 h-4" />
                  <span>Print {stickerCopies} Sticker{stickerCopies > 1 ? 's' : ''} Now</span>
                </button>

                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      downloadStickerHTML(selectedStickerProduct, settings, stickerCopies);
                    }}
                    className="flex-1 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold border border-slate-300 cursor-pointer text-xs"
                  >
                    📥 Download Printable HTML
                  </button>

                  <button
                    type="button"
                    onClick={() => setSelectedStickerProduct(null)}
                    className="py-2 px-4 rounded-xl border border-slate-300 text-slate-700 hover:bg-slate-100 font-semibold cursor-pointer text-xs"
                  >
                    Close
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Hidden DOM Printable Sticker Area for instant window.print() fallback */}
      {selectedStickerProduct && (
        <div id="printable-sticker-area" className="hidden print:block p-0">
          {Array.from({ length: Math.max(1, Math.min(stickerCopies, 100)) }).map((_, idx) => (
            <div
              key={idx}
              className="w-[38mm] h-[25mm] px-[1.3mm] pt-[0.7mm] pb-[0.6mm] bg-white flex flex-col justify-between text-left box-border font-sans overflow-hidden break-inside-avoid break-after-page last:break-after-auto"
            >
              <div
                className={`font-extrabold text-slate-900 uppercase border-b border-slate-300 pb-[0.25mm] leading-[1.05] break-words ${
                  (settings.businessName || '').trim().length > 42
                    ? 'text-[4.1pt]'
                    : (settings.businessName || '').trim().length > 24
                    ? 'text-[4.6pt]'
                    : 'text-[5.3pt]'
                }`}
              >
                {settings.businessName || 'STORE LABEL'}
              </div>
              <div className="text-[6.2pt] font-extrabold text-black leading-[1.08] max-h-[4.8mm] line-clamp-2 overflow-hidden">
                {cleanItemName(selectedStickerProduct.name)}
              </div>
              <div className="text-[7.6pt] font-sans font-black text-black leading-[1.08] tracking-tight break-words">
                SKU: {selectedStickerProduct.sku}
              </div>
              <div className="text-[9.2pt] font-sans font-black text-black leading-[1.05] whitespace-nowrap">
                {settings.currencySymbol}
                {formatCurrencyAmount(selectedStickerProduct.regularPrice)}
                {selectedStickerProduct.unit ? (
                  <span className="text-[6.6pt] font-bold text-slate-800">/{selectedStickerProduct.unit}</span>
                ) : (
                  ''
                )}
              </div>
              <div className="w-full h-[7.8mm] flex items-center justify-center bg-white overflow-hidden">
                <BarcodeSVG
                  value={(selectedStickerProduct.barcode || selectedStickerProduct.sku || '').trim()}
                  width={1.2}
                  height={18}
                  fontSize={8}
                  marginLeft={6}
                  marginRight={6}
                />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
