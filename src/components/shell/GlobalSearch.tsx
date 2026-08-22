import React, { useState, useEffect, useRef } from 'react';
import {
  Search,
  Zap,
  Wallet,
  LayoutDashboard,
  Plane,
  Store,
  Award,
  Smartphone,
  Droplet,
  Shield,
  Bot,
  HelpCircle,
  ArrowRight,
  Sparkles,
  Command,
  X,
} from 'lucide-react';
import { GLOBAL_SEARCH_ITEMS } from '../../config/navigation.config';
import { SearchIndexItem } from '../../types/navigation';
import { Badge } from '../ui/badge';

export interface GlobalSearchProps {
  isOpen: boolean;
  onClose: () => void;
  onNavigate: (href: string) => void;
}

export function GlobalSearch({ isOpen, onClose, onNavigate }: GlobalSearchProps) {
  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  // Focus input when opened
  useEffect(() => {
    if (isOpen) {
      setTimeout(() => {
        inputRef.current?.focus();
      }, 50);
      setQuery('');
      setSelectedIndex(0);
    }
  }, [isOpen]);

  // Filter items based on query
  const filteredResults = React.useMemo(() => {
    const cleanQuery = query.trim().toLowerCase();
    if (!cleanQuery) {
      // Default recommended items
      return GLOBAL_SEARCH_ITEMS.slice(0, 6);
    }

    return GLOBAL_SEARCH_ITEMS.filter((item) => {
      const matchTitle = item.title.toLowerCase().includes(cleanQuery);
      const matchSubtitle = item.subtitle.toLowerCase().includes(cleanQuery);
      const matchKeywords = item.keywords.some((kw) => kw.toLowerCase().includes(cleanQuery));
      return matchTitle || matchSubtitle || matchKeywords;
    });
  }, [query]);

  // Handle keyboard navigation (Arrow Up, Arrow Down, Enter, Escape)
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIndex((prev) => (prev < filteredResults.length - 1 ? prev + 1 : 0));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex((prev) => (prev > 0 ? prev - 1 : filteredResults.length - 1));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (filteredResults[selectedIndex]) {
        handleSelectItem(filteredResults[selectedIndex]);
      }
    } else if (e.key === 'Escape') {
      e.preventDefault();
      onClose();
    }
  };

  const handleSelectItem = (item: SearchIndexItem) => {
    onNavigate(item.href);
    onClose();
  };

  const getIcon = (iconName: string) => {
    switch (iconName) {
      case 'LayoutDashboard':
        return <LayoutDashboard className="w-4 h-4 text-indigo-500" />;
      case 'Wallet':
        return <Wallet className="w-4 h-4 text-emerald-500" />;
      case 'Zap':
        return <Zap className="w-4 h-4 text-amber-500" />;
      case 'Plane':
        return <Plane className="w-4 h-4 text-sky-500" />;
      case 'Store':
        return <Store className="w-4 h-4 text-emerald-600" />;
      case 'Award':
        return <Award className="w-4 h-4 text-amber-600" />;
      case 'Smartphone':
        return <Smartphone className="w-4 h-4 text-indigo-500" />;
      case 'Droplet':
        return <Droplet className="w-4 h-4 text-cyan-500" />;
      case 'Shield':
        return <Shield className="w-4 h-4 text-emerald-500" />;
      case 'Bot':
        return <Bot className="w-4 h-4 text-indigo-500" />;
      case 'HelpCircle':
        return <HelpCircle className="w-4 h-4 text-slate-400" />;
      default:
        return <Search className="w-4 h-4 text-slate-400" />;
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center p-3 sm:p-6 sm:pt-20">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs animate-in fade-in duration-150"
        onClick={onClose}
      />

      {/* Modal Container */}
      <div
        className="relative w-full max-w-2xl rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 shadow-2xl overflow-hidden z-10 animate-in zoom-in-95 duration-150 flex flex-col max-h-[85vh]"
        onKeyDown={handleKeyDown}
      >
        {/* Search Input Bar */}
        <div className="p-3 sm:p-4 border-b border-slate-200 dark:border-slate-800 flex items-center gap-3 bg-slate-50/50 dark:bg-slate-800/30">
          <Search className="w-5 h-5 text-slate-400 shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setSelectedIndex(0);
            }}
            placeholder="Cari transaksi, produk PPOB, pulsa, token PLN, atau bantuan AI..."
            className="flex-1 bg-transparent text-sm sm:text-base font-medium text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              className="p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-lg cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
          <kbd className="hidden sm:inline-flex items-center gap-0.5 px-2 py-1 text-[10px] font-mono font-bold text-slate-400 bg-slate-100 dark:bg-slate-800 rounded-md border border-slate-200 dark:border-slate-700">
            ESC
          </kbd>
        </div>

        {/* Results List */}
        <div className="p-2 sm:p-3 overflow-y-auto flex-1 divide-y divide-slate-100 dark:divide-slate-800/60">
          {filteredResults.length === 0 ? (
            <div className="py-12 text-center">
              <Search className="w-8 h-8 text-slate-300 dark:text-slate-600 mx-auto mb-2" />
              <p className="text-xs sm:text-sm font-semibold text-slate-700 dark:text-slate-300">
                Tidak ditemukan hasil untuk "{query}"
              </p>
              <p className="text-xs text-slate-400 mt-1">
                Coba gunakan kata kunci seperti: Pulsa, PLN, Deposit, Tiket, atau AI.
              </p>
            </div>
          ) : (
            <div className="space-y-1">
              <div className="px-2 py-1 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                {query ? 'Hasil Pencarian' : 'Rekomendasi Pintar'}
              </div>
              {filteredResults.map((item, idx) => {
                const isSelected = idx === selectedIndex;
                return (
                  <div
                    key={item.id}
                    onClick={() => handleSelectItem(item)}
                    onMouseEnter={() => setSelectedIndex(idx)}
                    className={`flex items-center justify-between p-2.5 sm:p-3 rounded-xl transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-200 dark:border-indigo-800/80 shadow-xs'
                        : 'hover:bg-slate-50 dark:hover:bg-slate-800/50 border border-transparent'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="p-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700 shrink-0 shadow-xs">
                        {getIcon(item.iconName)}
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span
                            className={`text-xs sm:text-sm truncate ${
                              isSelected
                                ? 'font-bold text-indigo-950 dark:text-indigo-200'
                                : 'font-semibold text-slate-900 dark:text-slate-100'
                            }`}
                          >
                            {item.title}
                          </span>
                          {item.badge && (
                            <Badge variant="ai" size="sm">
                              {item.badge}
                            </Badge>
                          )}
                        </div>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                          {item.subtitle}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <span className="hidden sm:inline-block text-[10px] font-mono text-slate-400 px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800">
                        {item.category}
                      </span>
                      <ArrowRight
                        className={`w-4 h-4 transition-transform ${
                          isSelected
                            ? 'text-indigo-600 dark:text-indigo-400 translate-x-0.5'
                            : 'text-slate-300 dark:text-slate-600'
                        }`}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Footer shortcuts helper */}
        <div className="p-3 bg-slate-50 dark:bg-slate-800/50 border-t border-slate-200/80 dark:border-slate-800 flex items-center justify-between text-[11px] text-slate-400">
          <div className="flex items-center gap-3">
            <span className="flex items-center gap-1">
              <kbd className="px-1.5 py-0.5 font-mono text-[10px] bg-white dark:bg-slate-900 rounded border border-slate-200 dark:border-slate-700 font-bold">
                ↑↓
              </kbd>
              Pilih
            </span>
            <span className="flex items-center gap-1">
              <kbd className="px-1.5 py-0.5 font-mono text-[10px] bg-white dark:bg-slate-900 rounded border border-slate-200 dark:border-slate-700 font-bold">
                ↵
              </kbd>
              Buka
            </span>
          </div>

          <div className="flex items-center gap-1 text-slate-500">
            <Sparkles className="w-3.5 h-3.5 text-indigo-500" />
            <span>Pencarian Cepat SmartPay</span>
          </div>
        </div>
      </div>
    </div>
  );
}
