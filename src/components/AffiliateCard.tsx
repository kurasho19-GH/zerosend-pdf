import React, { useMemo, useState } from 'react';
import { Calculator, ExternalLink, HardDrive, RefreshCw, ScanLine } from 'lucide-react';
import { IS_PRO_EDITION } from '../config/edition';
import {
  AFFILIATE_ITEMS,
  AFFILIATE_SECTION_ENABLED,
  isSafeProductionAffiliateUrl,
  type AffiliateIconType,
} from '../data/affiliates';

function renderCategoryIcon(type: AffiliateIconType) {
  switch (type) {
    case 'scanner':
      return <ScanLine className="w-5 h-5 text-slate-700" aria-hidden="true" />;
    case 'accounting':
      return <Calculator className="w-5 h-5 text-slate-700" aria-hidden="true" />;
    case 'security':
      return <HardDrive className="w-5 h-5 text-slate-700" aria-hidden="true" />;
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

  if (IS_PRO_EDITION || !AFFILIATE_SECTION_ENABLED || enabledItems.length === 0) {
    return null;
  }

  const item = enabledItems[currentIndex % enabledItems.length];

  const handleNext = () => {
    setCurrentIndex((prev) => (prev + 1) % enabledItems.length);
  };

  return (
    <aside
      aria-label="関連ツールのご紹介（PR）"
      className="rounded-xl bg-white border border-slate-200 p-4"
    >
      <div className="flex items-center justify-between gap-2 mb-2.5">
        <span className="text-xs font-semibold text-slate-600">
          関連アイテム • {item.category}
        </span>
        <div className="flex items-center gap-1.5 shrink-0">
          {enabledItems.length > 1 && (
            <button
              type="button"
              onClick={handleNext}
              title="別の紹介アイテムを表示"
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
            >
              <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
              切替
            </button>
          )}
          <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold bg-slate-100 text-slate-700">
            PR
          </span>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start gap-3 min-w-0">
          <div className="w-10 h-10 rounded-lg bg-slate-100 flex items-center justify-center shrink-0 mt-0.5">
            {renderCategoryIcon(item.iconType)}
          </div>
          <div className="space-y-1 min-w-0">
            <h4 className="text-xs sm:text-sm font-bold text-slate-900 leading-snug">
              {item.title}
            </h4>
            <p className="text-xs text-slate-600 leading-relaxed">{item.description}</p>
          </div>
        </div>

        <a
          href={item.url}
          target="_blank"
          rel="noopener noreferrer sponsored"
          className="shrink-0 inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold text-blue-700 bg-white hover:bg-blue-50 border border-blue-200 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
        >
          <span>{item.ctaLabel}</span>
          <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
        </a>
      </div>
    </aside>
  );
};