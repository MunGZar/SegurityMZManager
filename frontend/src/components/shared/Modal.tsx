import React from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';

export interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string | React.ReactNode;
  children: React.ReactNode;
  maxWidth?: string; // e.g. "max-w-md", "max-w-2xl", "max-w-4xl"
}

const MAX_WIDTH_CLASSES: Record<string, string> = {
  'max-w-sm': 'sm:max-w-sm',
  'max-w-md': 'sm:max-w-md',
  'max-w-lg': 'sm:max-w-lg',
  'max-w-xl': 'sm:max-w-xl',
  'max-w-2xl': 'sm:max-w-2xl',
  'max-w-3xl': 'sm:max-w-3xl',
  'max-w-4xl': 'sm:max-w-4xl',
};

export function Modal({ isOpen, onClose, title, children, maxWidth = 'max-w-md' }: ModalProps) {
  const responsiveMaxWidth = MAX_WIDTH_CLASSES[maxWidth] || 'sm:max-w-md';
  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className={`${responsiveMaxWidth} border-zinc-800/90 bg-zinc-900 text-zinc-100 max-h-[88dvh] sm:max-h-[90vh] overflow-y-auto shadow-2xl`}>
        <DialogHeader>
          <DialogTitle className="text-zinc-100 text-base font-semibold flex items-center gap-2 border-b border-zinc-800/80 pb-3 pr-9">
            {title}
          </DialogTitle>
        </DialogHeader>
        <div className="py-1 min-w-0">
          {children}
        </div>
      </DialogContent>
    </Dialog>
  );
}
