import React, { useState } from 'react';
import { ChevronRight, ChevronDown, X, Search } from 'lucide-react';

// ---------------------------------------------------------------------------
// 1. iOS Large Navigation Header (Human Interface Guidelines Style)
// ---------------------------------------------------------------------------
interface IosLargeHeaderProps {
  kicker?: string;
  title: string;
  subtitle?: string;
  rightAction?: React.ReactNode;
}

export const IosLargeHeader: React.FC<IosLargeHeaderProps> = ({
  kicker,
  title,
  subtitle,
  rightAction,
}) => {
  return (
    <div className="pt-2 pb-4 flex flex-col sm:flex-row sm:items-end justify-between gap-3">
      <div className="space-y-0.5">
        {kicker && (
          <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 tracking-tight">
            {kicker}
          </p>
        )}
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
          {title}
        </h1>
        {subtitle && (
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 max-w-xl leading-relaxed">
            {subtitle}
          </p>
        )}
      </div>
      {rightAction && <div className="shrink-0">{rightAction}</div>}
    </div>
  );
};

// ---------------------------------------------------------------------------
// 2. iOS Native Segmented Control
// ---------------------------------------------------------------------------
export interface IosSegmentOption<T extends string> {
  value: T;
  label: string;
  count?: number;
}

interface IosSegmentedControlProps<T extends string> {
  options: IosSegmentOption<T>[];
  value: T;
  onChange: (val: T) => void;
  ariaLabel?: string;
}

export function IosSegmentedControl<T extends string>({
  options,
  value,
  onChange,
  ariaLabel = 'View selector',
}: IosSegmentedControlProps<T>) {
  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className="inline-flex items-center p-1 bg-slate-200/75 dark:bg-slate-800/90 rounded-xl w-full sm:w-auto overflow-x-auto border border-transparent dark:border-slate-700/60"
    >
      {options.map((opt) => {
        const active = opt.value === value;
        return (
          <button
            key={opt.value}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(opt.value)}
            className={`flex-1 sm:flex-initial min-h-[36px] px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer whitespace-nowrap flex items-center justify-center gap-1.5 ${
              active
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs dark:border dark:border-slate-700/60'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <span>{opt.label}</span>
            {typeof opt.count === 'number' && opt.count > 0 && (
              <span className="text-[11px] font-mono tabular-nums text-emerald-700 dark:text-emerald-400">
                ({opt.count})
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

// ---------------------------------------------------------------------------
// 3. iOS Inset Grouped List & Row
// ---------------------------------------------------------------------------
interface IosGroupedSectionProps {
  header?: string;
  footer?: string;
  rightHeaderAction?: React.ReactNode;
  children: React.ReactNode;
}

export const IosGroupedSection: React.FC<IosGroupedSectionProps> = ({
  header,
  footer,
  rightHeaderAction,
  children,
}) => {
  return (
    <div className="space-y-1.5">
      {(header || rightHeaderAction) && (
        <div className="px-1 flex items-center justify-between">
          {header && (
            <h2 className="text-xs font-semibold text-slate-500 dark:text-slate-400 tracking-tight">
              {header}
            </h2>
          )}
          {rightHeaderAction}
        </div>
      )}
      <div className="bg-[#FAF9F5] dark:bg-[#0F1420] rounded-2xl border border-stone-200/90 dark:border-slate-800 divide-y divide-stone-200/60 dark:divide-slate-800/80 overflow-hidden shadow-2xs transition-colors">
        {children}
      </div>
      {footer && (
        <p className="px-2 text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">{footer}</p>
      )}
    </div>
  );
};

interface IosListRowProps {
  icon?: React.ReactNode;
  title: string;
  subtitle?: string;
  meta?: string;
  value?: React.ReactNode;
  onClick?: () => void;
  showChevron?: boolean;
  destructive?: boolean;
}

export const IosListRow: React.FC<IosListRowProps> = ({
  icon,
  title,
  subtitle,
  meta,
  value,
  onClick,
  showChevron = false,
  destructive = false,
}) => {
  const Wrapper = onClick ? 'button' : 'div';
  return (
    <Wrapper
      type={onClick ? 'button' : undefined}
      onClick={onClick}
      className={`w-full min-h-[58px] px-4 py-3 flex items-center justify-between gap-3 text-left transition-colors ${
        onClick ? 'hover:bg-slate-50/90 dark:hover:bg-slate-800/60 active:bg-slate-100/70 dark:active:bg-slate-800 cursor-pointer' : ''
      }`}
    >
      <div className="flex items-center gap-3 min-w-0">
        {icon && (
          <div className="w-9 h-9 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 flex items-center justify-center shrink-0">
            {icon}
          </div>
        )}
        <div className="min-w-0">
          <p
            className={`text-sm font-semibold truncate ${
              destructive ? 'text-rose-600' : 'text-slate-900 dark:text-slate-100'
            }`}
          >
            {title}
          </p>
          {subtitle && (
            <p className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">{subtitle}</p>
          )}
          {meta && (
            <p className="text-[11px] text-slate-400 dark:text-slate-500 truncate mt-0.5">{meta}</p>
          )}
        </div>
      </div>

      <div className="flex items-center gap-2 shrink-0">
        {value && (
          <div className="text-xs font-semibold text-slate-700 dark:text-slate-300 tabular-nums text-right">
            {value}
          </div>
        )}
        {showChevron && <ChevronRight className="w-4 h-4 text-slate-400 dark:text-slate-500" />}
      </div>
    </Wrapper>
  );
};

// ---------------------------------------------------------------------------
// 4. iOS Search Field
// ---------------------------------------------------------------------------
interface IosSearchBarProps {
  value: string;
  onChange: (val: string) => void;
  placeholder?: string;
  rightSlot?: React.ReactNode;
  onFocus?: () => void;
  onBlur?: () => void;
  onKeyDown?: (e: React.KeyboardEvent<HTMLInputElement>) => void;
  inputRef?: React.RefObject<HTMLInputElement | null>;
  id?: string;
}

export const IosSearchBar: React.FC<IosSearchBarProps> = ({
  value,
  onChange,
  placeholder = 'Search services, providers, or neighborhood...',
  rightSlot,
  onFocus,
  onBlur,
  onKeyDown,
  inputRef,
  id,
}) => {
  return (
    <div className="flex items-center gap-2">
      <div className="relative flex-1">
        <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          id={id}
          ref={inputRef}
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onFocus={onFocus}
          onBlur={onBlur}
          onKeyDown={onKeyDown}
          placeholder={placeholder}
          autoComplete="off"
          className="w-full min-h-[44px] pl-10 pr-9 py-2 bg-slate-200/70 dark:bg-slate-800/90 focus:bg-white dark:focus:bg-slate-900 rounded-xl border border-transparent dark:border-slate-700/60 focus:border-emerald-600 dark:focus:border-emerald-500 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-500 dark:placeholder:text-slate-400 focus:outline-none transition-all"
        />
        {value && (
          <button
            type="button"
            onClick={() => onChange('')}
            aria-label="Clear search"
            className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>
      {rightSlot}
    </div>
  );
};

// ---------------------------------------------------------------------------
// 5. iOS Bottom Sheet Modal
// ---------------------------------------------------------------------------
interface IosBottomSheetProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  maxWidth?: string;
}

export const IosBottomSheet: React.FC<IosBottomSheetProps> = ({
  isOpen,
  onClose,
  title,
  subtitle,
  children,
  maxWidth = 'max-w-lg',
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div
        className={`w-full ${maxWidth} bg-white dark:bg-[#0F1420] rounded-t-3xl sm:rounded-3xl border border-slate-200/80 dark:border-slate-800 shadow-2xl overflow-hidden max-h-[90vh] flex flex-col transition-colors`}
      >
        {/* iOS Grabber Handle */}
        <div className="pt-2.5 pb-1 flex justify-center sm:hidden">
          <div className="w-10 h-1.5 rounded-full bg-slate-300 dark:bg-slate-700" />
        </div>

        {/* Sheet Header */}
        <div className="px-5 py-3.5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">{title}</h3>
            {subtitle && <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close sheet"
            className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 flex items-center justify-center cursor-pointer transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Sheet Content */}
        <div className="p-5 overflow-y-auto flex-1">{children}</div>
      </div>
    </div>
  );
};

// ---------------------------------------------------------------------------
// 6. iOS Empty State Card
// ---------------------------------------------------------------------------
interface IosEmptyStateProps {
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}

export const IosEmptyState: React.FC<IosEmptyStateProps> = ({
  title,
  description,
  actionLabel,
  onAction,
}) => {
  return (
    <div className="bg-white dark:bg-[#0F1420] rounded-2xl border border-slate-200/80 dark:border-slate-800 p-8 text-center space-y-3 transition-colors">
      <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">{title}</h3>
      <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm mx-auto leading-relaxed">
        {description}
      </p>
      {actionLabel && onAction && (
        <div className="pt-1">
          <button
            type="button"
            onClick={onAction}
            className="min-h-[40px] px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl text-xs font-semibold transition-colors cursor-pointer ios-press"
          >
            {actionLabel}
          </button>
        </div>
      )}
    </div>
  );
};

// ---------------------------------------------------------------------------
// 7. iOS Native 8-Spoke Activity Spinner (UIActivityIndicatorView Style)
// ---------------------------------------------------------------------------
interface IosActivitySpinnerProps {
  progress?: number; // 0 to 1 during pull gesture
  spinning?: boolean;
  size?: number;
}

export const IosActivitySpinner: React.FC<IosActivitySpinnerProps> = ({
  progress = 1,
  spinning = false,
  size = 22,
}) => {
  const spokes = 8;
  const visibleSpokes = spinning
    ? spokes
    : Math.max(1, Math.min(spokes, Math.ceil(progress * spokes)));

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      aria-hidden="true"
      className={spinning ? 'animate-spin text-slate-600' : 'text-slate-500 transition-transform duration-150'}
      style={!spinning ? { transform: `rotate(${Math.round(progress * 180)}deg)` } : undefined}
    >
      {Array.from({ length: spokes }).map((_, idx) => {
        const angle = idx * (360 / spokes);
        const active = idx < visibleSpokes;
        const spokeOpacity = spinning
          ? 0.25 + ((idx + 1) / spokes) * 0.75
          : active
          ? 0.35 + (idx / spokes) * 0.65
          : 0.12;
        return (
          <line
            key={idx}
            x1="12"
            y1="2.5"
            x2="12"
            y2="6.5"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            opacity={spokeOpacity}
            transform={`rotate(${angle} 12 12)`}
          />
        );
      })}
    </svg>
  );
};

// ---------------------------------------------------------------------------
// 8. iOS Native Disclosure Accordion Group & Collapsible Cards (Reduces Text Density)
// ---------------------------------------------------------------------------
export interface IosAccordionEntry {
  id: string;
  index?: string;
  emoji?: string;
  icon?: React.ReactNode;
  iconBg?: string;
  title: string;
  subheading: string;
  description: string;
  details?: string[];
  actionLabel?: string;
  onAction?: () => void;
}

interface IosDisclosureGroupProps {
  items: IosAccordionEntry[];
  defaultOpenId?: string | null;
  variant?: 'cards' | 'grouped';
}

export const IosDisclosureGroup: React.FC<IosDisclosureGroupProps> = ({
  items,
  defaultOpenId = null,
  variant = 'cards',
}) => {
  const [openId, setOpenId] = useState<string | null>(defaultOpenId);

  if (variant === 'grouped') {
    return (
      <div className="bg-[#FAF9F5] dark:bg-[#0F1420] rounded-3xl border border-stone-200/90 dark:border-slate-800 divide-y divide-stone-200/70 dark:divide-slate-800 overflow-hidden shadow-xs transition-colors">
        {items.map((item) => {
          const isOpen = openId === item.id;
          return (
            <div key={item.id} className="transition-colors">
              <button
                type="button"
                aria-expanded={isOpen}
                onClick={() => setOpenId(isOpen ? null : item.id)}
                className={`w-full min-h-[68px] px-5 py-4 flex items-center justify-between gap-3.5 text-left transition-colors cursor-pointer ${
                  isOpen ? 'bg-[#122B23] text-white' : 'hover:bg-stone-100/80 dark:hover:bg-slate-800/60 text-slate-900 dark:text-slate-100'
                }`}
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  {item.icon && (
                    <div
                      className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 text-white shadow-xs ${
                        item.iconBg || 'bg-[#183A2F]'
                      }`}
                    >
                      {item.icon}
                    </div>
                  )}
                  <div className="min-w-0">
                    {item.index && (
                      <span
                        className={`text-[11px] font-mono font-semibold block ${
                          isOpen ? 'text-[#E5B869]' : 'text-[#9A5B25] dark:text-amber-400'
                        }`}
                      >
                        {item.index}
                      </span>
                    )}
                    <h3
                      className={`text-sm sm:text-base font-bold truncate flex items-center gap-2 ${
                        isOpen ? 'text-white' : 'text-slate-900 dark:text-slate-100'
                      }`}
                    >
                      {item.emoji && <span aria-hidden="true">{item.emoji}</span>}
                      <span>{item.title}</span>
                    </h3>
                  </div>
                </div>

                <div
                  className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 transition-transform duration-200 ${
                    isOpen
                      ? 'bg-[#C87D3B] text-white rotate-180'
                      : 'bg-stone-200/80 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  <ChevronDown className="w-4 h-4" />
                </div>
              </button>

              {isOpen && (
                <div className="px-5 pb-5 pt-3.5 bg-[#F4F1EA] dark:bg-[#0B1522] border-t border-stone-200/80 dark:border-slate-800 space-y-2.5">
                  <div className="pl-0 sm:pl-13.5 space-y-2.5">
                    <p className="text-xs sm:text-sm font-bold text-[#122B23] dark:text-emerald-400">
                      {item.subheading}
                    </p>
                    <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 leading-relaxed max-w-2xl">
                      {item.description}
                    </p>
                    {item.details && item.details.length > 0 && (
                      <div className="pt-1 flex flex-wrap gap-2">
                        {item.details.map((detail, idx) => (
                          <span
                            key={idx}
                            className="px-2.5 py-1 rounded-lg bg-[#E6E2D6] dark:bg-slate-800 text-[#122B23] dark:text-slate-200 text-[11px] font-semibold"
                          >
                            {detail}
                          </span>
                        ))}
                      </div>
                    )}
                    {item.actionLabel && item.onAction && (
                      <div className="pt-1.5">
                        <button
                          type="button"
                          onClick={item.onAction}
                          className="min-h-[38px] px-4 py-2 bg-[#16382D] hover:bg-[#0F2920] dark:bg-emerald-600 dark:hover:bg-emerald-500 text-[#F7F4EB] rounded-xl text-xs font-semibold transition-colors cursor-pointer ios-press inline-flex items-center gap-1.5"
                        >
                          <span>{item.actionLabel}</span>
                          <ChevronRight className="w-3.5 h-3.5 text-[#E5B869]" />
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    );
  }

  // Default: Series of Interactive Collapsible Cards ('cards' variant)
  return (
    <div className="space-y-3">
      {items.map((item) => {
        const isOpen = openId === item.id;
        return (
          <div
            key={item.id}
            className={`rounded-2xl border transition-all overflow-hidden ${
              isOpen
                ? 'bg-[#122B23] border-[#264E40] text-white shadow-md'
                : 'bg-[#FAF9F5] hover:bg-[#F3F0E6] dark:bg-[#0F1420] dark:hover:bg-[#161F30] border-stone-300/80 dark:border-slate-800 text-slate-900 dark:text-slate-100 shadow-2xs'
            }`}
          >
            {/* Card Header Dropdown Trigger */}
            <button
              type="button"
              aria-expanded={isOpen}
              onClick={() => setOpenId(isOpen ? null : item.id)}
              className="w-full min-h-[72px] px-5 py-4 flex items-center justify-between gap-4 text-left cursor-pointer"
            >
              <div className="flex items-center gap-3.5 min-w-0">
                {item.icon && (
                  <div
                    className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 text-white shadow-xs ${
                      item.iconBg || 'bg-[#1F4E3E]'
                    }`}
                  >
                    {item.icon}
                  </div>
                )}
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    {item.index && (
                      <span
                        className={`text-[11px] font-mono font-bold tracking-wider uppercase ${
                          isOpen ? 'text-[#E5B869]' : 'text-[#9A5B25] dark:text-amber-400'
                        }`}
                      >
                        Step {item.index}
                      </span>
                    )}
                    <span
                      className={`text-[11px] font-medium ${
                        isOpen ? 'text-emerald-200/80' : 'text-slate-500 dark:text-slate-400'
                      }`}
                    >
                      · {isOpen ? 'Tap to collapse' : 'Tap to view details'}
                    </span>
                  </div>
                  <h3
                    className={`text-base sm:text-lg font-bold tracking-tight truncate mt-0.5 flex items-center gap-2 ${
                      isOpen ? 'text-white' : 'text-slate-900 dark:text-slate-100'
                    }`}
                  >
                    {item.emoji && <span aria-hidden="true">{item.emoji}</span>}
                    <span>{item.title}</span>
                  </h3>
                </div>
              </div>

              <div
                className={`px-3 py-1.5 rounded-xl flex items-center gap-1.5 text-xs font-semibold shrink-0 transition-colors ${
                  isOpen
                    ? 'bg-[#C87D3B] text-white'
                    : 'bg-[#E6E2D6] dark:bg-slate-800 text-[#16382D] dark:text-slate-200'
                }`}
              >
                <span className="hidden sm:inline">{isOpen ? 'Hide' : 'Details'}</span>
                <ChevronDown
                  className={`w-4 h-4 transition-transform duration-200 ${
                    isOpen ? 'rotate-180' : ''
                  }`}
                />
              </div>
            </button>

            {/* Expanded Card Body with Description, Details & CTA */}
            {isOpen && (
              <div className="px-5 pb-5 pt-3 border-t border-white/10 bg-[#0D211B] space-y-3.5">
                <div className="pl-0 sm:pl-14.5 space-y-3">
                  <p className="text-sm sm:text-base font-bold text-[#E5B869]">
                    {item.subheading}
                  </p>
                  <p className="text-xs sm:text-sm text-stone-200 leading-relaxed max-w-2xl">
                    {item.description}
                  </p>

                  {item.details && item.details.length > 0 && (
                    <div className="pt-1 flex flex-wrap gap-2">
                      {item.details.map((detail, idx) => (
                        <span
                          key={idx}
                          className="px-3 py-1 rounded-xl bg-white/10 border border-white/10 text-stone-100 text-xs font-medium"
                        >
                          {detail}
                        </span>
                      ))}
                    </div>
                  )}

                  {item.actionLabel && item.onAction && (
                    <div className="pt-1.5">
                      <button
                        type="button"
                        onClick={item.onAction}
                        className="min-h-[40px] px-4 py-2 bg-[#C87D3B] hover:bg-[#B56D2E] text-white rounded-xl text-xs font-bold transition-colors cursor-pointer ios-press inline-flex items-center gap-1.5 shadow-xs"
                      >
                        <span>{item.actionLabel}</span>
                        <ChevronRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
};


