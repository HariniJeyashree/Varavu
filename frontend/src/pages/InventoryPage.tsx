import React, { useState, useEffect } from 'react';
import { api } from '../api/client';
import { Product } from '../types';
import { useApp } from '../context/AppContext';

export const InventoryPage: React.FC = () => {
  const { business, showToast, refreshData } = useApp();

  const [products, setProducts] = useState<Product[]>([]);
  const [search, setSearch] = useState<string>('');
  const [filterCategory, setFilterCategory] = useState<string>('all');
  const [isLoading, setIsLoading] = useState<boolean>(true);

  // Modals
  const [showAddModal, setShowAddModal] = useState<boolean>(false);
  const [restockProduct, setRestockProduct] = useState<Product | null>(null);
  const [restockQty, setRestockQty] = useState<number>(10);
  const [restockCost, setRestockCost] = useState<number>(0);
  const [movementProduct, setMovementProduct] = useState<Product | null>(null);
  const [movements, setMovements] = useState<any[]>([]);

  // Add Product form state
  const [newProdName, setNewProdName] = useState('');
  const [newProdCategory, setNewProdCategory] = useState('General');
  const [newProdSellingPrice, setNewProdSellingPrice] = useState(20);
  const [newProdPurchasePrice, setNewProdPurchasePrice] = useState(15);
  const [newProdStock, setNewProdStock] = useState(50);
  const [newProdThreshold, setNewProdThreshold] = useState(10);
  const [newProdUnit, setNewProdUnit] = useState('piece');

  const loadProducts = async () => {
    setIsLoading(true);
    try {
      const data = await api.getInventory();
      setProducts(data);
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadProducts();
  }, []);

  const handleRestockSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!restockProduct) return;
    try {
      await api.restockProduct(restockProduct.id, {
        quantity: restockQty,
        purchase_price: restockCost || restockProduct.purchase_price,
        notes: `Manual inventory restock`
      });
      showToast(`Restocked ${restockQty} ${restockProduct.unit} of ${restockProduct.name}`, 'success');
      setRestockProduct(null);
      loadProducts();
      refreshData();
    } catch (err: any) {
      showToast(err.message || 'Restock failed', 'error');
    }
  };

  const handleAddProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newProdName.trim()) return;
    try {
      await api.addProduct({
        name: newProdName.trim(),
        category: newProdCategory,
        selling_price: newProdSellingPrice,
        purchase_price: newProdPurchasePrice,
        current_stock: newProdStock,
        low_stock_threshold: newProdThreshold,
        unit: newProdUnit
      });
      showToast(`Added ${newProdName} to catalog`, 'success');
      setShowAddModal(false);
      setNewProdName('');
      loadProducts();
      refreshData();
    } catch (err: any) {
      showToast(err.message || 'Failed to add product', 'error');
    }
  };

  const openMovements = async (p: Product) => {
    setMovementProduct(p);
    try {
      const movs = await api.getProductMovements(p.id);
      setMovements(movs);
    } catch (err) {
      setMovements([]);
    }
  };

  const filteredProducts = products.filter((p) => {
    const matchSearch = p.name.toLowerCase().includes(search.toLowerCase()) || p.category.toLowerCase().includes(search.toLowerCase());
    const matchCat = filterCategory === 'all' || p.category === filterCategory;
    return matchSearch && matchCat;
  });

  const lowStockItems = products.filter((p) => p.current_stock <= p.low_stock_threshold);
  const categories = Array.from(new Set(products.map((p) => p.category)));

  return (
    <div className="flex flex-col gap-5 pb-24 max-w-4xl mx-auto">
      {/* Top Banner: Low-Stock Intelligence Alert */}
      {lowStockItems.length > 0 && (
        <div className="p-4 rounded-2xl bg-tertiary-fixed/60 border border-tertiary-fixed flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-xs">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-surface-container-lowest text-tertiary flex items-center justify-center shrink-0">
              <span className="material-symbols-outlined text-[22px]">notification_important</span>
            </div>
            <div className="flex flex-col">
              <span className="font-bold text-sm text-on-tertiary-fixed">
                {lowStockItems.length} items below re-order threshold
              </span>
              <span className="text-xs text-on-tertiary-fixed-variant">
                {lowStockItems.map((p) => `${p.name} (${p.current_stock} ${p.unit})`).join(', ')}
              </span>
            </div>
          </div>
          <button
            onClick={() => setRestockProduct(lowStockItems[0])}
            className="px-3.5 py-2 rounded-xl bg-tertiary-container text-on-tertiary-container text-xs font-bold hover:bg-tertiary transition-colors"
          >
            Restock Priority
          </button>
        </div>
      )}

      {/* Search and Filters */}
      <div className="flex flex-col sm:flex-row gap-2.5">
        <div className="relative flex-1 flex items-center bg-surface-container-lowest rounded-2xl border border-surface-container-high/60 shadow-xs px-3.5 min-h-[48px]">
          <span className="material-symbols-outlined text-on-surface-variant text-[20px] mr-2">search</span>
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search items or categories..."
            className="w-full bg-transparent text-sm text-on-surface placeholder:text-outline focus:outline-none"
          />
        </div>

        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          <button
            onClick={() => setFilterCategory('all')}
            className={`shrink-0 px-3.5 py-2 rounded-xl text-xs font-bold transition-all ${
              filterCategory === 'all'
                ? 'bg-primary text-on-primary'
                : 'bg-surface-container-low text-on-surface-variant hover:bg-surface-container'
            }`}
          >
            All
          </button>
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => setFilterCategory(cat)}
              className={`shrink-0 px-3.5 py-2 rounded-xl text-xs font-bold transition-all ${
                filterCategory === cat
                  ? 'bg-primary text-on-primary'
                  : 'bg-surface-container-low text-on-surface-variant hover:bg-surface-container'
              }`}
            >
              {cat}
            </button>
          ))}
          <button
            onClick={() => setShowAddModal(true)}
            className="shrink-0 min-h-[40px] px-3.5 rounded-xl bg-primary-container text-on-primary text-xs font-bold flex items-center gap-1.5 shadow-xs"
          >
            <span className="material-symbols-outlined text-[18px]">add</span>
            <span>Add Item</span>
          </button>
        </div>
      </div>

      {/* Product List Cards */}
      <div className="flex flex-col gap-2.5">
        <div className="flex items-center justify-between px-1">
          <span className="font-headline font-bold text-sm text-on-surface">Product Catalog & Stock</span>
          <span className="text-xs font-semibold text-on-surface-variant">
            {filteredProducts.length} items
          </span>
        </div>

        {filteredProducts.map((p) => {
          const isLow = p.current_stock <= p.low_stock_threshold;
          return (
            <div
              key={p.id}
              className="p-4 rounded-2xl bg-surface-container-lowest border border-surface-container-high/60 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div className="flex items-start gap-3 min-w-0">
                <div
                  className={`w-10 h-10 rounded-2xl flex items-center justify-center font-bold text-sm shrink-0 ${
                    isLow ? 'bg-tertiary-fixed text-on-tertiary-fixed' : 'bg-primary/10 text-primary'
                  }`}
                >
                  <span className="material-symbols-outlined text-[22px]">
                    {p.category === 'Beverages' ? 'local_cafe' : p.category === 'Dairy' ? 'water_drop' : 'inventory_2'}
                  </span>
                </div>
                <div className="flex flex-col min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-headline font-bold text-base text-on-surface truncate">{p.name}</span>
                    <span className="text-[10px] font-semibold text-on-surface-variant px-2 py-0.5 rounded-full bg-surface-container">
                      {p.category}
                    </span>
                  </div>
                  <div className="flex items-center gap-3 text-xs text-on-surface-variant mt-0.5">
                    <span>
                      Selling: <strong className="text-on-surface">₹{p.selling_price}</strong>
                    </span>
                    <span>•</span>
                    <span>
                      Cost: <strong className="text-on-surface">₹{p.purchase_price}</strong>
                    </span>
                  </div>
                </div>
              </div>

              {/* Stock status and actions */}
              <div className="flex items-center justify-between sm:justify-end gap-3 pt-2 sm:pt-0 border-t sm:border-t-0 border-surface-container-high/40">
                <div className="flex flex-col items-start sm:items-end">
                  <div className="flex items-center gap-1.5">
                    <span className={`w-2 h-2 rounded-full ${isLow ? 'bg-error animate-pulse' : 'bg-secondary'}`}></span>
                    <span className="font-headline font-bold text-base text-on-surface tabular-nums">
                      {p.current_stock} {p.unit}
                    </span>
                  </div>
                  <span className="text-[10px] text-on-surface-variant">
                    Min safety: {p.low_stock_threshold} {p.unit}
                  </span>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() => {
                      setRestockProduct(p);
                      setRestockCost(p.purchase_price);
                    }}
                    className="px-3 py-1.5 rounded-xl bg-primary-container text-on-primary text-xs font-bold hover:bg-primary transition-colors flex items-center gap-1"
                  >
                    <span className="material-symbols-outlined text-[16px]">add_shopping_cart</span>
                    <span>Restock</span>
                  </button>
                  <button
                    onClick={() => openMovements(p)}
                    className="w-8 h-8 rounded-xl bg-surface-container flex items-center justify-center text-on-surface-variant hover:text-on-surface transition-colors"
                    title="View History"
                  >
                    <span className="material-symbols-outlined text-[18px]">history</span>
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Restock Modal */}
      {restockProduct && (
        <div className="fixed inset-0 z-50 bg-on-surface/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-surface-container-lowest rounded-3xl p-6 shadow-2xl flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <h3 className="font-headline font-bold text-base text-on-surface">
                Restock {restockProduct.name}
              </h3>
              <button onClick={() => setRestockProduct(null)} className="text-on-surface-variant">
                <span className="material-symbols-outlined text-[20px]">close</span>
              </button>
            </div>

            <form onSubmit={handleRestockSubmit} className="flex flex-col gap-3">
              <div className="flex flex-col gap-1">
                <label className="text-xs font-semibold text-on-surface-variant">
                  Quantity to Add ({restockProduct.unit})
                </label>
                <input
                  type="number"
                  min="1"
                  value={restockQty}
                  onChange={(e) => setRestockQty(Number(e.target.value))}
                  className="bg-surface-container-low border border-surface-container-high rounded-xl px-3 py-2 text-sm font-bold text-on-surface"
                />
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-xs font-semibold text-on-surface-variant">
                  Purchase Cost Per Unit (₹)
                </label>
                <input
                  type="number"
                  step="0.5"
                  value={restockCost}
                  onChange={(e) => setRestockCost(Number(e.target.value))}
                  className="bg-surface-container-low border border-surface-container-high rounded-xl px-3 py-2 text-sm font-bold text-on-surface"
                />
              </div>

              <div className="p-3 rounded-xl bg-surface-container-low flex items-center justify-between text-xs">
                <span>Total Wholesale Expense:</span>
                <span className="font-bold text-sm text-primary tabular-nums">
                  ₹{Math.round(restockQty * (restockCost || restockProduct.purchase_price))}
                </span>
              </div>

              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setRestockProduct(null)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-on-surface-variant"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl bg-primary text-on-primary text-xs font-bold shadow-xs hover:bg-primary-container"
                >
                  Confirm Restock
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Product Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 bg-on-surface/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-surface-container-lowest rounded-3xl p-6 shadow-2xl flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <h3 className="font-headline font-bold text-base text-on-surface">Add New Product</h3>
              <button onClick={() => setShowAddModal(false)} className="text-on-surface-variant">
                <span className="material-symbols-outlined text-[20px]">close</span>
              </button>
            </div>

            <form onSubmit={handleAddProduct} className="flex flex-col gap-3">
              <div className="flex flex-col gap-1">
                <label className="text-xs font-semibold text-on-surface-variant">Product Name</label>
                <input
                  type="text"
                  required
                  value={newProdName}
                  onChange={(e) => setNewProdName(e.target.value)}
                  placeholder="e.g. Masala Chai, Jaggery, Samosa"
                  className="bg-surface-container-low border border-surface-container-high rounded-xl px-3 py-2 text-sm text-on-surface"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div className="flex flex-col gap-1">
                  <label className="text-xs font-semibold text-on-surface-variant">Category</label>
                  <input
                    type="text"
                    value={newProdCategory}
                    onChange={(e) => setNewProdCategory(e.target.value)}
                    className="bg-surface-container-low border border-surface-container-high rounded-xl px-3 py-2 text-sm text-on-surface"
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <label className="text-xs font-semibold text-on-surface-variant">Unit</label>
                  <input
                    type="text"
                    value={newProdUnit}
                    onChange={(e) => setNewProdUnit(e.target.value)}
                    placeholder="cup, packet, kg"
                    className="bg-surface-container-low border border-surface-container-high rounded-xl px-3 py-2 text-sm text-on-surface"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div className="flex flex-col gap-1">
                  <label className="text-xs font-semibold text-on-surface-variant">Selling Price (₹)</label>
                  <input
                    type="number"
                    value={newProdSellingPrice}
                    onChange={(e) => setNewProdSellingPrice(Number(e.target.value))}
                    className="bg-surface-container-low border border-surface-container-high rounded-xl px-3 py-2 text-sm text-on-surface font-bold"
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <label className="text-xs font-semibold text-on-surface-variant">Purchase Cost (₹)</label>
                  <input
                    type="number"
                    value={newProdPurchasePrice}
                    onChange={(e) => setNewProdPurchasePrice(Number(e.target.value))}
                    className="bg-surface-container-low border border-surface-container-high rounded-xl px-3 py-2 text-sm text-on-surface font-bold"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div className="flex flex-col gap-1">
                  <label className="text-xs font-semibold text-on-surface-variant">Initial Stock</label>
                  <input
                    type="number"
                    value={newProdStock}
                    onChange={(e) => setNewProdStock(Number(e.target.value))}
                    className="bg-surface-container-low border border-surface-container-high rounded-xl px-3 py-2 text-sm text-on-surface"
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <label className="text-xs font-semibold text-on-surface-variant">Safety Threshold</label>
                  <input
                    type="number"
                    value={newProdThreshold}
                    onChange={(e) => setNewProdThreshold(Number(e.target.value))}
                    className="bg-surface-container-low border border-surface-container-high rounded-xl px-3 py-2 text-sm text-on-surface"
                  />
                </div>
              </div>

              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-on-surface-variant"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl bg-primary text-on-primary text-xs font-bold shadow-xs hover:bg-primary-container"
                >
                  Save Product
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Movement History Modal */}
      {movementProduct && (
        <div className="fixed inset-0 z-50 bg-on-surface/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-lg bg-surface-container-lowest rounded-3xl p-6 shadow-2xl flex flex-col gap-4 max-h-[85vh]">
            <div className="flex items-center justify-between border-b border-surface-container-high/40 pb-3">
              <div className="flex flex-col">
                <h3 className="font-headline font-bold text-base text-on-surface">
                  Stock Movements: {movementProduct.name}
                </h3>
                <span className="text-xs text-on-surface-variant">
                  Current Stock: {movementProduct.current_stock} {movementProduct.unit}
                </span>
              </div>
              <button onClick={() => setMovementProduct(null)} className="text-on-surface-variant">
                <span className="material-symbols-outlined text-[20px]">close</span>
              </button>
            </div>

            <div className="overflow-y-auto flex flex-col gap-2">
              {movements.length === 0 ? (
                <div className="p-6 text-center text-xs text-on-surface-variant">
                  No stock movements recorded yet.
                </div>
              ) : (
                movements.map((m) => (
                  <div
                    key={m.id}
                    className="p-3 rounded-xl bg-surface-container-low flex items-center justify-between text-xs"
                  >
                    <div className="flex items-center gap-2.5">
                      <span
                        className={`w-7 h-7 rounded-lg flex items-center justify-center font-bold text-[14px] ${
                          m.quantity > 0
                            ? 'bg-secondary-container text-on-secondary-container'
                            : 'bg-error-container text-on-error-container'
                        }`}
                      >
                        {m.quantity > 0 ? '+' : ''}
                      </span>
                      <div className="flex flex-col">
                        <span className="font-semibold text-on-surface capitalize">
                          {m.movement_type.replace('_', ' ')}
                        </span>
                        <span className="text-[11px] text-on-surface-variant">
                          {new Date(m.created_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}
                        </span>
                      </div>
                    </div>
                    <span className={`font-headline font-bold text-sm tabular-nums ${m.quantity > 0 ? 'text-secondary' : 'text-error'}`}>
                      {m.quantity > 0 ? `+${m.quantity}` : m.quantity} {movementProduct.unit}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
