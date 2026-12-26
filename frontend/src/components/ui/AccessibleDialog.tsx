'use client';

import type { ReactNode } from 'react';
import {
  Description,
  Dialog,
  DialogBackdrop,
  DialogPanel,
  DialogTitle,
} from '@headlessui/react';
import { X } from 'lucide-react';
import { cn } from '@/lib/utils';
import { FOCUS_RING } from './a11y';

export type AccessibleDialogSize = 'sm' | 'md' | 'lg' | 'xl' | '2xl' | '4xl' | '5xl';

const SIZE_CLASSES: Record<AccessibleDialogSize, string> = {
  sm: 'max-w-sm',
  md: 'max-w-md',
  lg: 'max-w-lg',
  xl: 'max-w-xl',
  '2xl': 'max-w-2xl',
  '4xl': 'max-w-4xl',
  '5xl': 'max-w-5xl',
};

export interface AccessibleDialogProps {
  open: boolean;
  onClose: () => void;
  title: ReactNode;
  description?: ReactNode;
  icon?: ReactNode;
  size?: AccessibleDialogSize;
  closeLabel?: string;
  showCloseButton?: boolean;
  zIndexClassName?: string;
  overlayClassName?: string;
  panelClassName?: string;
  headerClassName?: string;
  bodyClassName?: string;
  footer?: ReactNode;
  initialFocus?: React.MutableRefObject<HTMLElement | null>;
  children: ReactNode;
}

/**
 * Reusable dark-glass modal built on Headless UI Dialog.
 * Provides role="dialog", aria-labelledby, backdrop click, Escape close,
 * focus trapping, and focus restoration automatically.
 */
export function AccessibleDialog({
  open,
  onClose,
  title,
  description,
  icon,
  size = 'lg',
  closeLabel = 'Close dialog',
  showCloseButton = true,
  zIndexClassName = 'z-50',
  overlayClassName,
  panelClassName,
  headerClassName,
  bodyClassName,
  footer,
  initialFocus,
  children,
}: AccessibleDialogProps) {
  return (
    <Dialog
      open={open}
      onClose={onClose}
      initialFocus={initialFocus}
      className={cn('relative', zIndexClassName)}
    >
      <DialogBackdrop
        transition
        className={cn(
          'fixed inset-0 bg-black/70 backdrop-blur-sm transition-opacity duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] data-[closed]:opacity-0 motion-reduce:transition-none',
          overlayClassName,
        )}
      />

      <div className="fixed inset-0 flex items-center justify-center overflow-y-auto p-4 sm:p-6">
        <DialogPanel
          transition
          className={cn(
            'relative flex max-h-[90vh] w-full flex-col overflow-hidden rounded-2xl border border-white/15 bg-[#001D58]/95 text-white shadow-2xl backdrop-blur-xl transition-[opacity,transform] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] data-[closed]:scale-95 data-[closed]:opacity-0 motion-reduce:transition-none',
            SIZE_CLASSES[size],
            panelClassName,
          )}
        >
          <div
            className={cn(
              'flex shrink-0 items-start justify-between gap-3 border-b border-white/10 px-5 py-4',
              headerClassName,
            )}
          >
            <div className="flex min-w-0 items-start gap-3">
              {icon && <div className="mt-0.5 shrink-0">{icon}</div>}
              <div className="min-w-0">
                <DialogTitle className="text-lg font-semibold leading-snug text-white">
                  {title}
                </DialogTitle>
                {description && (
                  <Description className="mt-1 text-sm text-white/65">
                    {description}
                  </Description>
                )}
              </div>
            </div>

            {showCloseButton && (
              <button
                type="button"
                onClick={onClose}
                aria-label={closeLabel}
                className={cn(
                  'inline-flex shrink-0 items-center justify-center rounded-lg border border-white/15 p-2 text-white/70 transition-[color,background-color,border-color] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] hover:border-white/30 hover:bg-white/10 hover:text-white motion-reduce:transition-none',
                  FOCUS_RING,
                )}
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            )}
          </div>

          <div className={cn('min-h-0 flex-1 overflow-y-auto px-5 py-5', bodyClassName)}>
            {children}
          </div>

          {footer && (
            <div className="flex shrink-0 flex-wrap items-center justify-end gap-2 border-t border-white/10 px-5 py-4">
              {footer}
            </div>
          )}
        </DialogPanel>
      </div>
    </Dialog>
  );
}
