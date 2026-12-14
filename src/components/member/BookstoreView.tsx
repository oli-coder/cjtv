import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { ProductType, Product } from '../../types';
import { ShoppingCart, BookOpen, Volume2, Star, Check, Sparkles, Download, Layers } from 'lucide-react';

export const BookstoreView: React.FC = () => {
  const { products, addToCart, formatMoney, setActiveDigitalReader, setIsCartOpen } = useApp();
  const [selectedType, setSelectedType] = useState<string>('ALL');
  const [addedNotice, setAddedNotice] = useState<string | null>(null);

  const filteredProducts = products.filter((prod) => {
    if (selectedType === 'ALL') return true;
    return prod.type === selectedType;
  });

  const handleAddToCart = (product: Product) => {
    addToCart(product, 1);
    setAddedNotice(product.id);
    setTimeout(() => setAddedNotice(null), 2500);
  };

  return (
    <div className="space-y-6">
      {/* Header & Filter Controls */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <span className="text-xs uppercase font-semibold tracking-wider text-indigo-600 dark:text-indigo-400">
            Agape Publishing &amp; Media Hub
          </span>
          <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white mt-0.5">
            Church Bookstore &amp; Digital Store
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Official field manuals for the 300,000 evangelist force, spiritual masterworks, and MP3 sermon archives.
          </p>
        </div>

        {/* Filter Tabs */}
        <div className="flex items-center gap-1.5 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl overflow-x-auto max-w-full">
          {[
            { id: 'ALL', label: 'All Catalog' },
            { id: 'PHYSICAL_BOOK', label: 'Hardcover Books' },
            { id: 'DIGITAL_EBOOK', label: 'Digital eBooks' },
            { id: 'AUDIO_SERMON', label: 'Audio Sermons' },
            { id: 'APPAREL', label: 'Field Gear' },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setSelectedType(tab.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg whitespace-nowrap transition-colors ${
                selectedType === tab.id
                  ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Digital Instant Delivery Banner */}
      <div className="p-4 rounded-2xl bg-gradient-to-r from-indigo-900 via-indigo-950 to-slate-900 text-white flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border border-indigo-800/50 shadow-md">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-indigo-600/50 flex items-center justify-center shrink-0 border border-indigo-400/30">
            <Sparkles className="w-5 h-5 text-indigo-200" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-white">Instant Digital Fulfillment</h3>
            <p className="text-xs text-indigo-200 mt-0.5 max-w-xl">
              All digital eBooks (PDF/ePub) and Audio Sermons unlock immediately in your in-app library with offline audio player and reading companion.
            </p>
          </div>
        </div>
        <button
          onClick={() => setSelectedType('DIGITAL_EBOOK')}
          className="px-3.5 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white text-xs font-medium border border-white/20 whitespace-nowrap transition-colors"
        >
          View Digital Media
        </button>
      </div>

      {/* Products Catalog Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredProducts.map((prod) => (
          <div
            key={prod.id}
            className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden shadow-sm hover:shadow-md transition-shadow flex flex-col justify-between"
          >
            {/* Image & Type Badge */}
            <div className="relative aspect-[3/4] bg-slate-100 dark:bg-slate-800 overflow-hidden group">
              <img
                src={prod.coverImage}
                alt={prod.title}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
              />
              <div className="absolute top-3 left-3">
                <span className="px-2.5 py-1 rounded bg-black/75 backdrop-blur-md text-white text-[10px] font-semibold tracking-wide uppercase">
                  {prod.type.replace('_', ' ')}
                </span>
              </div>
              {prod.type === 'AUDIO_SERMON' && (
                <button
                  onClick={() => setActiveDigitalReader(prod)}
                  className="absolute bottom-3 right-3 px-3 py-1.5 rounded-lg bg-indigo-600 text-white text-xs font-semibold shadow-lg flex items-center gap-1.5 hover:bg-indigo-700 transition-colors"
                >
                  <Volume2 className="w-3.5 h-3.5" />
                  <span>Preview Audio</span>
                </button>
              )}
              {prod.type === 'DIGITAL_EBOOK' && (
                <button
                  onClick={() => setActiveDigitalReader(prod)}
                  className="absolute bottom-3 right-3 px-3 py-1.5 rounded-lg bg-indigo-600 text-white text-xs font-semibold shadow-lg flex items-center gap-1.5 hover:bg-indigo-700 transition-colors"
                >
                  <BookOpen className="w-3.5 h-3.5" />
                  <span>Read Excerpt</span>
                </button>
              )}
            </div>

            {/* Content Details */}
            <div className="p-5 space-y-3 flex-1 flex flex-col justify-between">
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs text-slate-400">
                  <span className="truncate">{prod.author}</span>
                  <div className="flex items-center gap-1 text-amber-500 font-medium shrink-0">
                    <Star className="w-3.5 h-3.5 fill-current" />
                    <span>{prod.rating}</span>
                  </div>
                </div>

                <h3 className="text-sm font-bold text-slate-900 dark:text-white leading-snug line-clamp-2">
                  {prod.title}
                </h3>

                <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2 leading-relaxed">
                  {prod.description}
                </p>

                <div className="pt-1 text-[11px] text-slate-400 font-mono">
                  {prod.pagesOrDuration} · {prod.stockQuantity > 5000 ? 'Digital Unlimited' : `${prod.stockQuantity} in stock`}
                </div>
              </div>

              {/* Price & Action Row */}
              <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3">
                <div>
                  <span className="text-[10px] text-slate-400 uppercase tracking-wider block">Price</span>
                  <span className="font-mono text-base font-bold text-slate-900 dark:text-white">
                    {formatMoney(prod.price)}
                  </span>
                </div>

                <button
                  onClick={() => handleAddToCart(prod)}
                  className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold transition-all ${
                    addedNotice === prod.id
                      ? 'bg-emerald-600 text-white'
                      : 'bg-indigo-600 hover:bg-indigo-700 text-white shadow-sm'
                  }`}
                >
                  {addedNotice === prod.id ? (
                    <>
                      <Check className="w-3.5 h-3.5" />
                      <span>Added!</span>
                    </>
                  ) : (
                    <>
                      <ShoppingCart className="w-3.5 h-3.5" />
                      <span>Add to Cart</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
