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
                ? 'bg-violet-600 text-white shadow-sm shadow-violet-600/20'
                : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50 dark:bg-navy-800 dark:text-slate-300 dark:border-navy-700 dark:hover:bg-navy-700'
            }`}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}
