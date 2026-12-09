import { useRef } from 'react';
import type { KeyboardEvent, ReactNode } from 'react';
import { cn } from '@/lib/utils';

export interface TabItem {
  key: string;
  label: string;
  count?: number;
  disabled?: boolean;
}

interface TabsProps {
  items: TabItem[];
  value: string;
  onChange: (key: string) => void;
  label: string;
  children?: ReactNode;
  className?: string;
  panelId?: string;
}

export function Tabs({ items, value, onChange, label, children, className, panelId }: TabsProps) {
  const refs = useRef<Array<HTMLButtonElement | null>>([]);
  const activeIndex = Math.max(0, items.findIndex((item) => item.key === value));

  const focusTab = (index: number) => {
    const clamped = (index + items.length) % items.length;
    refs.current[clamped]?.focus();
    if (!items[clamped].disabled) onChange(items[clamped].key);
  };

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'ArrowRight') {
      event.preventDefault();
      focusTab(activeIndex + 1);
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault();
      focusTab(activeIndex - 1);
    } else if (event.key === 'Home') {
      event.preventDefault();
      focusTab(0);
    } else if (event.key === 'End') {
      event.preventDefault();
      focusTab(items.length - 1);
    }
  };

  return (
    <div className={className}>
      <div role="tablist" aria-label={label} onKeyDown={onKeyDown} className="flex gap-1 overflow-x-auto border-b border-line">
        {items.map((item, index) => {
          const selected = item.key === value;
          return (
            <button
              key={item.key}
              ref={(node) => { refs.current[index] = node; }}
              role="tab"
              type="button"
              id={`tab-${item.key}`}
              aria-selected={selected}
              aria-controls={panelId ? `${panelId}-${item.key}` : undefined}
              tabIndex={selected ? 0 : -1}
              disabled={item.disabled}
              onClick={() => onChange(item.key)}
              className={cn(
                'relative shrink-0 border-b-2 px-3 py-2.5 text-sm font-medium transition-colors duration-150 focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-700 disabled:cursor-not-allowed disabled:text-ink-muted',
                selected ? 'border-brand-700 text-brand-700' : 'border-transparent text-ink-secondary hover:text-ink',
              )}
            >
              {item.label}
              {typeof item.count === 'number' ? (
                <span className={cn('ml-1.5 rounded-full px-1.5 py-0.5 text-xs tabular', selected ? 'bg-info-bg text-brand-700' : 'bg-neutral-bg text-ink-secondary')}>{item.count}</span>
              ) : null}
            </button>
          );
        })}
      </div>
      {children ? (
        <div role="tabpanel" id={panelId ? `${panelId}-${value}` : undefined} aria-labelledby={`tab-${value}`} className="pt-4">
          {children}
        </div>
      ) : null}
    </div>
  );
}
