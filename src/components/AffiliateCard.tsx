import React, { useMemo, useState } from 'react';
import { Calculator, ExternalLink, HardDrive, RefreshCw, ScanLine } from 'lucide-react';
import {
  AFFILIATE_ITEMS,
  AFFILIATE_SECTION_ENABLED,
  isSafeProductionAffiliateUrl,
  type AffiliateIconType,
} from '../data/affiliates';

function renderCategoryIcon(type: AffiliateIconType) {
  switch (type) {
    case 'scanner':
      return <ScanLine className="w-5 h-5 text-blue-600" />;
    case 'accounting':
      return <Calculator className="w-5 h-5 text-emerald-600" />;
    case 'security':
      return <HardDrive className="w-5 h-5 text-indigo-600" />;
  }
}

export const AffiliateCard: React.FC = () => {
  const enabledItems = useMemo(
    () =>
      AFFILIATE_ITEMS.filter(
        (item) => item.enabled && isSafeProductionAffiliateUrl(item.url)
      ),
    []
  );

  const [currentIndex, setCurrentIndex] = useState<number>(() =>
    enabledItems.length > 0 ? Math.floor(Math.random() * enabledItems.length) : 0
  );

  if (!AFFILIATE_SECTION_ENABLED || enabledItems.length === 0) {
    return null;
  }

  const item = enabledItems[currentIndex % enabledItems.length];

  const handleNext = () => {
    setCurrentIndex((prev) => (prev + 1) % enabledItems.length);
  };

  return (
    <aside
      aria-label="関連ツールのご紹介（PR）"
      className="rounded-xl bg-slate-50/90 border border-slate-200 p-4 relative"
    >
      <div className="flex items-center justify-between gap-2 mb-2">
        <span className="text-[11px] font-semibold text-slate-500">
          事務効率化のおすすめ関連アイテム • {item.category}
        </span>
        <div className="flex items-center gap-1.5 shrink-0">
          {enabledItems.length > 1 && (
            <button
              type="button"
              onClick={handleNext}
              title="別の紹介アイテムを表示"
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] text-slate-500 hover:text-slate-700 hover:bg-slate-200/70 transition-colors"
            >
              <RefreshCw className="w-3 h-3" />
              切替
            </button>
          )}
          <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-bold bg-slate-200 text-slate-700 tracking-wider">
            PR
          </span>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start gap-3 min-w-0">
          <div className="w-10 h-10 rounded-lg bg-white border border-slate-200 flex items-center justify-center shrink-0 mt-0.5 shadow-sm">
            {renderCategoryIcon(item.iconType)}
          </div>
          <div className="space-y-1 min-w-0">
            <h4 className="text-xs sm:text-sm font-bold text-slate-800 leading-snug">
              {item.title}
            </h4>
            <p className="text-xs text-slate-600 leading-relaxed">{item.description}</p>
          </div>
        </div>

        <a
          href={item.url}
          target="_blank"
          rel="noopener noreferrer sponsored"
          className="shrink-0 inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg text-xs font-bold text-blue-700 bg-white hover:bg-blue-50 border border-blue-200 shadow-sm transition-colors"
        >
          <span>{item.ctaLabel}</span>
          <ExternalLink className="w-3.5 h-3.5" />
        </a>
      </div>
    </aside>
  );
};