import React from 'react';
import { BookOpen, Sparkles, Newspaper, Feather, ArrowUpRight } from 'lucide-react';
import { ProductCategory, CategoryInfo } from '../../types';
import { SpotlightCard, ResilientCover } from '../reactbits/ReactBitsUI';

interface CategoryStripProps {
  categories: CategoryInfo[];
  onSelectCategory: (cat: ProductCategory) => void;
}

export const CategoryStrip: React.FC<CategoryStripProps> = ({ categories, onSelectCategory }) => {
  const getIcon = (cat: ProductCategory) => {
    switch (cat) {
      case 'novel':
        return Feather;
      case 'komik':
        return Sparkles;
      case 'buku':
        return BookOpen;
      case 'majalah':
        return Newspaper;
    }
  };

  return (
    <section className="my-6 sm:my-10">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h2 className="text-lg sm:text-2xl font-bold font-serif text-stone-900 dark:text-stone-100 text-balance">
            Kategori Koleksi Pilihan
          </h2>
          <p className="text-xs text-stone-500 mt-0.5">
            Pilih genre favorit Anda dari puluhan judul terkurasi berkualitas tinggi.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {categories.map((c) => {
          const IconComp = getIcon(c.id);
          return (
            <SpotlightCard
              key={c.id}
              onClick={() => onSelectCategory(c.id)}
              className="group p-3.5 sm:p-5 bg-white dark:bg-stone-900 rounded-2xl border border-stone-200/80 dark:border-stone-800 hover:border-amber-600/40 hover:shadow-md cursor-pointer transition-all duration-200 hover:-translate-y-0.5"
            >
              <div className="flex items-start justify-between mb-2.5 sm:mb-3">
                <div className="flex items-center gap-2 sm:gap-2.5">
                  <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-amber-500/10 text-amber-700 dark:text-amber-400 flex items-center justify-center transition-transform group-hover:scale-105 shrink-0">
                    <IconComp className="w-4 h-4 sm:w-5 sm:h-5" />
                  </div>
                  {c.thumbnail && (
                    <ResilientCover
                      src={c.thumbnail}
                      alt={c.name}
                      className="hidden sm:block w-8 h-11 object-cover rounded shadow-sm border border-stone-200/60 dark:border-stone-700 transition-transform group-hover:scale-105 shrink-0"
                    />
                  )}
                </div>
                <ArrowUpRight className="w-4 h-4 text-stone-300 dark:text-stone-600 group-hover:text-amber-600 transition-colors shrink-0" />
              </div>

              <h3 className="text-sm sm:text-base font-bold text-stone-900 dark:text-stone-100 group-hover:text-amber-700 dark:group-hover:text-amber-400 transition-colors">
                {c.name}
              </h3>
              <p className="text-[11px] sm:text-xs text-stone-500 mt-1 line-clamp-2 leading-relaxed">
                {c.description}
              </p>

              <div className="mt-3 pt-2.5 sm:pt-3 border-t border-stone-100 dark:border-stone-800 text-[11px] font-semibold text-stone-500 dark:text-stone-400 group-hover:text-amber-600 dark:group-hover:text-amber-400 transition-colors tabular-nums">
                Jelajahi {c.count} Judul →
              </div>
            </SpotlightCard>
          );
        })}
      </div>
    </section>
  );
};
