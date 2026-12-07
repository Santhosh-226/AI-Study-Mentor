export default function SegmentedControl({ options, value, onChange, className = '' }) {
  return (
    <div className={`flex gap-2 ${className}`}>
      {options.map((opt) => {
        const active = value === opt.value;
        return (
          <button
            key={opt.value}
            type="button"
            onClick={() => onChange(opt.value)}
            aria-pressed={active}
            className={`flex-1 rounded-xl px-3 py-2 text-sm font-medium transition-all ${
              active
                ? 'bg-[var(--accent)] text-[var(--accent-foreground)] shadow-sm shadow-accent/25 hover:bg-[var(--accent-hover)]'
                : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50 dark:bg-[#172338] dark:text-[#A8B4C7] dark:border-[#334155] dark:hover:bg-[#26354B] dark:hover:text-[#F8FAFC]'
            }`}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}
