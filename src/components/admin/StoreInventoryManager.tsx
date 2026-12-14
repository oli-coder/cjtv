import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { Product } from '../../types';
import { Package, Truck, Check, AlertCircle, RefreshCw, Download, ExternalLink } from 'lucide-react';

export const StoreInventoryManager: React.FC = () => {
  const { products, transactions, formatMoney, setActiveTaxReceipt } = useApp();

  const [activeSubTab, setActiveSubTab] = useState<'inventory' | 'orders'>('inventory');
  const [stockState, setStockState] = useState<Record<string, number>>(() => {
    const map: Record<string, number> = {};
    products.forEach((p) => {
      map[p.id] = p.stockQuantity;
    });
    return map;
  });

  const [orderStatuses, setOrderStatuses] = useState<Record<string, string>>({
    tx_905: 'SHIPPED',
  });

  const storeOrders = transactions.filter((t) => t.type === 'STORE_PURCHASE');

  const handleUpdateStock = (productId: string, delta: number) => {
    setStockState((prev) => ({
      ...prev,
      [productId]: Math.max(0, (prev[productId] || 0) + delta),
    }));
  };

  const handleToggleShip = (txId: string) => {
    setOrderStatuses((prev) => ({
      ...prev,
      [txId]: prev[txId] === 'SHIPPED' ? 'PENDING_DISPATCH' : 'SHIPPED',
    }));
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <span className="text-xs uppercase font-semibold text-indigo-600 dark:text-indigo-400 tracking-wider">
            E-Commerce &amp; Media Fulfillment
          </span>
          <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white mt-0.5">
            Store Inventory &amp; Order Operations
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Manage physical book stocks, digital asset delivery links, and parcel fulfillment workflows.
          </p>
        </div>

        {/* Sub Tabs */}
        <div className="flex items-center gap-1.5 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl">
          <button
            onClick={() => setActiveSubTab('inventory')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors ${
              activeSubTab === 'inventory'
                ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
            }`}
          >
            Product Catalog ({products.length})
          </button>
          <button
            onClick={() => setActiveSubTab('orders')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors ${
              activeSubTab === 'orders'
                ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
            }`}
          >
            Fulfillment Orders ({storeOrders.length})
          </button>
        </div>
      </div>

      {/* Tab 1: Product Inventory */}
      {activeSubTab === 'inventory' && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 text-slate-400 uppercase tracking-wider text-[10px]">
                  <th className="py-3 px-4">Item &amp; Title</th>
                  <th className="py-3 px-4">Media Classification</th>
                  <th className="py-3 px-4">Retail Price</th>
                  <th className="py-3 px-4">Stock Level</th>
                  <th className="py-3 px-4">Digital Asset Route</th>
                  <th className="py-3 px-4 text-right">Adjust Inventory</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {products.map((prod) => {
                  const currentQty = stockState[prod.id] ?? prod.stockQuantity;
                  const isDigital = prod.type === 'DIGITAL_EBOOK' || prod.type === 'AUDIO_SERMON';

                  return (
                    <tr key={prod.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-3">
                          <img
                            src={prod.coverImage}
                            alt={prod.title}
                            referrerPolicy="no-referrer"
                            className="w-10 h-12 object-cover rounded-lg border border-slate-200 dark:border-slate-700 shrink-0"
                          />
                          <div>
                            <span className="font-semibold text-slate-900 dark:text-white block line-clamp-1">
                              {prod.title}
                            </span>
                            <span className="text-[11px] text-slate-400 font-mono">
                              {prod.isbnOrSku}
                            </span>
                          </div>
                        </div>
                      </td>

                      <td className="py-3.5 px-4">
                        <span className="px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-[11px] font-semibold text-slate-700 dark:text-slate-300">
                          {prod.type.replace('_', ' ')}
                        </span>
                      </td>

                      <td className="py-3.5 px-4 font-mono font-bold text-slate-900 dark:text-white">
                        {formatMoney(prod.price)}
                      </td>

                      <td className="py-3.5 px-4">
                        {isDigital ? (
                          <span className="text-emerald-600 font-medium text-[11px]">
                            Cloud Scalable (Infinite)
                          </span>
                        ) : (
                          <span
                            className={`font-mono font-bold ${
                              currentQty < 500 ? 'text-amber-600' : 'text-slate-800 dark:text-slate-200'
                            }`}
                          >
                            {currentQty.toLocaleString()} units
                          </span>
                        )}
                      </td>

                      <td className="py-3.5 px-4">
                        {isDigital ? (
                          <span className="text-indigo-600 dark:text-indigo-400 font-mono text-[11px] flex items-center gap-1">
                            <Download className="w-3.5 h-3.5" />
                            <span>Signed URL Configured</span>
                          </span>
                        ) : (
                          <span className="text-slate-400 text-[11px]">Physical Warehouse</span>
                        )}
                      </td>

                      <td className="py-3.5 px-4 text-right">
                        {!isDigital ? (
                          <div className="inline-flex items-center border border-slate-200 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800">
                            <button
                              onClick={() => handleUpdateStock(prod.id, -25)}
                              className="px-2 py-1 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-l"
                              title="Decrease 25"
                            >
                              -25
                            </button>
                            <span className="px-2 font-mono font-semibold text-[11px]">
                              {currentQty}
                            </span>
                            <button
                              onClick={() => handleUpdateStock(prod.id, 50)}
                              className="px-2 py-1 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-r"
                              title="Add 50"
                            >
                              +50
                            </button>
                          </div>
                        ) : (
                          <span className="text-slate-400 text-[11px]">Auto Managed</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tab 2: Orders Fulfillment */}
      {activeSubTab === 'orders' && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl shadow-sm overflow-hidden">
          {storeOrders.length === 0 ? (
            <div className="p-12 text-center text-xs text-slate-400">
              No store orders recorded yet. Place an order from the member bookstore!
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 text-slate-400 uppercase tracking-wider text-[10px]">
                    <th className="py-3 px-4">Order Ref</th>
                    <th className="py-3 px-4">Customer &amp; Email</th>
                    <th className="py-3 px-4">Items Ordered</th>
                    <th className="py-3 px-4">Destination Address</th>
                    <th className="py-3 px-4">Total Paid</th>
                    <th className="py-3 px-4">Fulfillment Status</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {storeOrders.map((ord) => {
                    const status = orderStatuses[ord.id] || 'PENDING_DISPATCH';
                    const isShipped = status === 'SHIPPED';

                    return (
                      <tr key={ord.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                        <td className="py-3.5 px-4 font-mono font-bold text-indigo-600 dark:text-indigo-400">
                          {ord.taxReceiptNumber}
                        </td>

                        <td className="py-3.5 px-4">
                          <span className="font-semibold text-slate-900 dark:text-white block">
                            {ord.userName}
                          </span>
                          <span className="text-[11px] text-slate-400 font-mono">
                            {ord.userEmail}
                          </span>
                        </td>

                        <td className="py-3.5 px-4">
                          <div className="space-y-0.5">
                            {ord.orderDetails?.items.map((it, idx) => (
                              <span key={idx} className="block text-slate-700 dark:text-slate-300">
                                {it.quantity}x {it.title}
                              </span>
                            ))}
                          </div>
                        </td>

                        <td className="py-3.5 px-4 text-slate-500 max-w-xs truncate">
                          {ord.orderDetails?.shippingAddress || 'Digital Delivery'}
                        </td>

                        <td className="py-3.5 px-4 font-mono font-bold text-slate-900 dark:text-white">
                          {formatMoney(ord.amount, ord.currency)}
                        </td>

                        <td className="py-3.5 px-4">
                          <span
                            className={`px-2.5 py-1 rounded-md text-[11px] font-semibold flex items-center gap-1 w-fit ${
                              isShipped
                                ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400'
                                : 'bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-400'
                            }`}
                          >
                            <Truck className="w-3.5 h-3.5" />
                            <span>{isShipped ? 'Dispatched / In Transit' : 'Pending Warehouse Packing'}</span>
                          </span>
                        </td>

                        <td className="py-3.5 px-4 text-right space-x-2">
                          <button
                            onClick={() => handleToggleShip(ord.id)}
                            className="px-2.5 py-1 rounded bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-700 dark:text-slate-200 text-xs font-medium"
                          >
                            {isShipped ? 'Undo Shipped' : 'Mark Dispatched'}
                          </button>
                          <button
                            onClick={() => setActiveTaxReceipt(ord)}
                            className="px-2.5 py-1 rounded bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-400 text-xs font-semibold hover:bg-indigo-100"
                          >
                            Invoice
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
