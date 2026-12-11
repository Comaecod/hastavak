type Variant = "ok" | "warn" | "error" | "idle";

const dotColors: Record<Variant, string> = {
  ok: "bg-green-400",
  warn: "bg-amber-400",
  error: "bg-rose-400",
  idle: "bg-white/30",
};

const borderColors: Record<Variant, string> = {
  ok: "border-green-400/20",
  warn: "border-amber-400/20",
  error: "border-rose-400/20",
  idle: "border-white/10",
};

const textColors: Record<Variant, string> = {
  ok: "text-green-400",
  warn: "text-amber-400",
  error: "text-rose-400",
  idle: "text-white/60",
};

export default function StatusBadge({
  label,
  variant = "idle",
}: {
  label: string;
  variant?: Variant;
}) {
  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border ${borderColors[variant]} ${textColors[variant]} text-[10px] md:text-xs font-medium uppercase tracking-wider`}>
      <span className={`w-2 h-2 rounded-full ${dotColors[variant]} animate-pulse`} />
      {label}
    </span>
  );
}
