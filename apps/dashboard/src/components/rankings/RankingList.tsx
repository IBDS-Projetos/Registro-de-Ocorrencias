interface RankingItem {
  name: string;
  value: number;
}

interface RankingListProps {
  items: RankingItem[];
}

export function RankingList({ items }: RankingListProps) {
  const sorted = [...items].sort((a, b) => b.value - a.value);

  return (
    <div className="max-h-[400px] overflow-y-auto custom-scroll space-y-3">
      {sorted.map((item, i) => (
        <div
          key={item.name}
          className="flex items-center justify-between p-3 bg-slate-50 dark:bg-slate-800/50 rounded-xl border border-slate-100 dark:border-slate-700"
        >
          <div className="flex items-center gap-2 truncate w-3/4">
            <span className="text-[9px] font-bold text-slate-400 dark:text-slate-500 w-5 text-right shrink-0">
              {i + 1}°
            </span>
            <span className="text-[10px] font-bold text-slate-700 dark:text-slate-200 uppercase truncate">
              {item.name}
            </span>
          </div>
          <span className="text-[10px] bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 px-2 py-1 rounded-lg font-bold text-blue-600 shrink-0">
            {item.value}
          </span>
        </div>
      ))}
    </div>
  );
}
