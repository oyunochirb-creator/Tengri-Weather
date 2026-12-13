'use client';

import Image from 'next/image';
import { Check, ShoppingBag, X } from 'lucide-react';
import { APP_ASSETS } from '@/lib/assets';
import {
  RECOMMENDED_PRODUCTS,
  type LangCode,
  type ProductItem,
} from '@/lib/weather-data';

interface ProductsModalProps {
  isOpen: boolean;
  onClose: () => void;
  highlightedProduct: ProductItem | null;
  savedIds: string[];
  onToggleSave: (productId: string) => void;
  lang: LangCode;
}

export function ProductsModal({
  isOpen,
  onClose,
  highlightedProduct,
  savedIds,
  onToggleSave,
  lang,
}: ProductsModalProps) {
  if (!isOpen) return null;

  const products = highlightedProduct
    ? [
        highlightedProduct,
        ...RECOMMENDED_PRODUCTS.filter((p) => p.id !== highlightedProduct.id),
      ]
    : RECOMMENDED_PRODUCTS;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/45 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl bg-surface-container-lowest dark:bg-slate-900 border border-outline-variant/35 dark:border-slate-700 rounded-2xl shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between p-5 border-b border-outline-variant/20 dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="w-5 h-5 text-primary dark:text-blue-400" aria-hidden="true" />
            <h2 className="text-lg font-bold text-on-surface dark:text-slate-100">
              {lang === 'mn' ? 'Хамгаалалт ба агаар цэвэршүүлэгч' : 'Air Quality Protection Gear'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={lang === 'mn' ? 'Хаах' : 'Close'}
            className="p-2 rounded-full hover:bg-surface-container dark:hover:bg-slate-800 text-on-surface-variant cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="max-h-[480px] overflow-y-auto p-5 space-y-4 scrollbar-thin">
          {/* Featured 4:5 Store Poster */}
          <div className="p-4 rounded-xl bg-white dark:bg-slate-950 border border-outline-variant/25 dark:border-slate-800 flex flex-col sm:flex-row items-center gap-4">
            <div className="relative w-36 aspect-[4/5] rounded-lg overflow-hidden shrink-0 border border-outline-variant/20 bg-white">
              <Image
                src={APP_ASSETS.tseverAgaarKn95Poster}
                alt="Цэвэр Агаар KN95 маскны зар постер"
                fill
                sizes="144px"
                className="object-cover"
                referrerPolicy="no-referrer"
              />
            </div>
            <div className="text-center sm:text-left space-y-1.5">
              <p className="text-xs font-semibold text-primary dark:text-blue-400">
                {lang === 'mn' ? 'Цэвэр Агаар дэлгүүр' : 'Tsever Agaar Store'}
              </p>
              <h3 className="text-base font-bold text-on-surface dark:text-slate-100">
                {lang === 'mn'
                  ? 'Утаатай өдөр гэр бүлээ хамгаал'
                  : 'Protect Your Family on Smoky Days'}
              </h3>
              <p className="text-xs text-on-surface-variant dark:text-slate-400">
                {lang === 'mn'
                  ? 'KN95 стандарт хамгаалалтын амны хаалт'
                  : 'Certified KN95 Particulate Respirator'}
              </p>
            </div>
          </div>

          {products.map((product) => {
            const isSaved = savedIds.includes(product.id);
            const isHighlighted = highlightedProduct?.id === product.id;

            return (
              <div
                key={product.id}
                className={`p-4 rounded-xl border flex flex-col sm:flex-row gap-4 transition-colors ${
                  isHighlighted
                    ? 'bg-primary-fixed/25 dark:bg-blue-950/40 border-primary/40'
                    : 'bg-surface-container-low dark:bg-slate-800/60 border-outline-variant/25 dark:border-slate-700'
                }`}
              >
                <div className="relative w-full sm:w-28 h-28 rounded-lg overflow-hidden shrink-0 bg-surface-variant">
                  <Image
                    src={product.image}
                    alt={lang === 'mn' ? product.nameMn : product.nameEn}
                    fill
                    sizes="112px"
                    className="object-cover"
                    referrerPolicy="no-referrer"
                  />
                </div>

                <div className="flex-1 flex flex-col justify-between gap-2">
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-xs text-on-surface-variant dark:text-slate-400">
                          {lang === 'mn' ? product.categoryMn : product.categoryEn} · {product.rating}
                        </p>
                        <h3 className="text-base font-semibold text-on-surface dark:text-slate-100 mt-0.5">
                          {lang === 'mn' ? product.nameMn : product.nameEn}
                        </h3>
                      </div>
                      <span className="text-sm font-bold text-primary dark:text-blue-400 tabular-nums shrink-0">
                        {product.priceMnt.toLocaleString('en-US')} ₮
                      </span>
                    </div>
                    <p className="text-xs text-on-surface-variant dark:text-slate-300 mt-1.5 leading-relaxed">
                      {lang === 'mn' ? product.descriptionMn : product.descriptionEn}
                    </p>
                  </div>

                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={() => onToggleSave(product.id)}
                      className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                        isSaved
                          ? 'bg-emerald-600 text-white'
                          : 'bg-primary text-on-primary hover:bg-primary-container'
                      }`}
                    >
                      {isSaved && <Check className="w-3.5 h-3.5" aria-hidden="true" />}
                      <span>
                        {isSaved
                          ? lang === 'mn'
                            ? 'Жагсаалтад нэмэгдсэн'
                            : 'Saved to List'
                          : lang === 'mn'
                            ? 'Хадгалах'
                            : 'Save Item'}
                      </span>
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
