import type { ReactNode } from 'react';

interface SectionHeaderProps {
  eyebrow: string;
  title: string;
  description: string;
  rightSlot?: ReactNode;
}

export function SectionHeader({ eyebrow, title, description, rightSlot }: SectionHeaderProps) {
  return (
    <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between mb-10">
      <div className="max-w-2xl">
        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-blue-600 mb-2">
          {eyebrow}
        </p>
        <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#0B1F3A]">
          {title}
        </h2>
        <p className="mt-2.5 text-sm sm:text-base text-slate-600 leading-relaxed">
          {description}
        </p>
      </div>
      {rightSlot && <div className="shrink-0">{rightSlot}</div>}
    </div>
  );
}
