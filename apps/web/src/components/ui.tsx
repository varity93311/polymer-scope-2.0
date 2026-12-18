import type { ReactNode } from "react";
import { ArrowUpRight, Minus } from "lucide-react";
import { cn } from "@/lib/utils";

export function Panel({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={cn("overflow-hidden rounded-lg border border-[#dedfd9] bg-white", className)}>
      {children}
    </section>
  );
}

export function PanelHeader({
  eyebrow,
  title,
  description,
  action,
  className,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex items-start justify-between gap-5 border-b border-[#ecece7] px-5 py-4", className)}>
      <div className="min-w-0">
        {eyebrow && (
          <p className="mb-1 text-[10px] font-semibold uppercase tracking-[0.16em] text-[#8a8e87]">
            {eyebrow}
          </p>
        )}
        <h2 className="text-[15px] font-semibold text-[#18201e]">{title}</h2>
        {description && <p className="mt-1 text-xs leading-5 text-[#777b75]">{description}</p>}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}

export function SectionIntro({
  index,
  title,
  description,
  action,
}: {
  index: string;
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className="mb-5 flex flex-col justify-between gap-4 border-b border-[#d9dad4] pb-5 sm:flex-row sm:items-end">
      <div>
        <p className="mb-2 font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-[#0b766d]">
          {index}
        </p>
        <h2 className="text-[22px] font-semibold text-[#16201d]">{title}</h2>
        <p className="mt-1.5 max-w-3xl text-sm leading-6 text-[#6f746d]">{description}</p>
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}

export function Delta({
  value,
  trend = "up",
}: {
  value: string;
  trend?: "up" | "flat";
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 text-[11px] font-medium",
        trend === "up" ? "text-[#08786f]" : "text-[#80847e]",
      )}
    >
      {trend === "up" ? <ArrowUpRight size={12} strokeWidth={2} /> : <Minus size={12} />}
      {value}
    </span>
  );
}

export function StatusDot({
  tone,
  label,
}: {
  tone: "green" | "amber" | "red" | "blue" | "slate";
  label: string;
}) {
  const toneClass = {
    green: "bg-[#0c8f7e]",
    amber: "bg-[#c9832f]",
    red: "bg-[#c75c4b]",
    blue: "bg-[#4c7db4]",
    slate: "bg-[#8e938d]",
  }[tone];

  return (
    <span className="inline-flex items-center gap-1.5 whitespace-nowrap text-[11px] font-medium text-[#5d625c]">
      <i className={cn("h-1.5 w-1.5 rounded-full", toneClass)} />
      {label}
    </span>
  );
}

export function SegmentedControl<T extends string>({
  value,
  options,
  onChange,
  ariaLabel,
}: {
  value: T;
  options: { value: T; label: string }[];
  onChange: (value: T) => void;
  ariaLabel: string;
}) {
  return (
    <div
      className="inline-flex items-center rounded-md border border-[#dfe0db] bg-[#f5f5f1] p-0.5"
      role="group"
      aria-label={ariaLabel}
    >
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          onClick={() => onChange(option.value)}
          className={cn(
            "h-7 rounded-[5px] px-2.5 text-[11px] font-medium transition",
            value === option.value
              ? "bg-white text-[#1b2421] shadow-[0_1px_2px_rgba(0,0,0,0.08)]"
              : "text-[#7b7f79] hover:text-[#313936]",
          )}
          aria-pressed={value === option.value}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}

export function ProgressBar({
  value,
  tone = "teal",
  className,
}: {
  value: number;
  tone?: "teal" | "amber" | "blue" | "slate";
  className?: string;
}) {
  const color = {
    teal: "bg-[#0e8b7e]",
    amber: "bg-[#c9832f]",
    blue: "bg-[#4c7db4]",
    slate: "bg-[#8e938d]",
  }[tone];

  return (
    <div className={cn("h-1.5 overflow-hidden rounded-full bg-[#e8e9e4]", className)}>
      <div
        className={cn("h-full rounded-full transition-[width] duration-500", color)}
        style={{ width: `${Math.min(100, Math.max(0, value))}%` }}
      />
    </div>
  );
}

export function ConfidenceRing({ value }: { value: number }) {
  const percentage = Math.round(value * 100);
  return (
    <div
      className="grid h-12 w-12 shrink-0 place-items-center rounded-full"
      style={{
        background: `conic-gradient(#0f8b80 ${percentage}%, #e9eae5 ${percentage}% 100%)`,
      }}
      aria-label={`置信度 ${percentage}%`}
    >
      <div className="grid h-9 w-9 place-items-center rounded-full bg-white text-[11px] font-semibold text-[#1b2723]">
        {percentage}%
      </div>
    </div>
  );
}

export function IconButton({
  label,
  children,
  onClick,
  className,
}: {
  label: string;
  children: ReactNode;
  onClick?: () => void;
  className?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      className={cn(
        "grid h-8 w-8 place-items-center rounded-md border border-transparent text-[#646a64] transition hover:border-[#dedfd9] hover:bg-white hover:text-[#18201e]",
        className,
      )}
    >
      {children}
    </button>
  );
}

export function Toggle({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className="flex items-center gap-2 text-[11px] font-medium text-[#616761]"
    >
      <span
        className={cn(
          "relative h-4 w-7 rounded-full transition-colors",
          checked ? "bg-[#0f8b80]" : "bg-[#cfd1cb]",
        )}
      >
        <span
          className={cn(
            "absolute top-0.5 h-3 w-3 rounded-full bg-white shadow-sm transition-transform",
            checked ? "translate-x-3.5" : "translate-x-0.5",
          )}
        />
      </span>
      {label}
    </button>
  );
}
