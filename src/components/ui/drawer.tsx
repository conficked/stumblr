import * as React from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";

type DrawerProps = {
  title: string;
  description?: string;
  trigger: React.ReactNode;
  children: React.ReactNode;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
};

export function Drawer({
  title,
  description,
  trigger,
  children,
  open,
  onOpenChange,
}: DrawerProps) {
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Trigger asChild>{trigger}</Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="fx-fade-in fixed inset-0 z-40 bg-black/45 backdrop-blur-[2px]" />
        <Dialog.Content
          className={cn(
            "fx-modal fixed left-1/2 top-1/2 z-50 flex max-h-[min(82dvh,38rem)] w-[min(calc(100vw-1.5rem),32rem)] -translate-x-1/2 -translate-y-1/2 flex-col",
            "rounded-lg border border-[color:var(--ui-border)] bg-[color:var(--surface)]",
            "text-[var(--text-main)] shadow-[0_20px_50px_-12px_rgba(0,0,0,0.35)] focus:outline-none",
          )}
        >
          <div className="flex items-start justify-between gap-3 border-b border-[color:var(--ui-border)]/70 px-4 py-3.5 sm:px-5 sm:py-4">
            <div className="min-w-0">
              <Dialog.Title className="text-base font-semibold tracking-tight">{title}</Dialog.Title>
              {description ? (
                <Dialog.Description className="mt-0.5 text-xs text-[var(--ui-muted)]">
                  {description}
                </Dialog.Description>
              ) : null}
            </div>
            <Dialog.Close asChild>
              <button
                type="button"
                className="inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-md text-[var(--ui-muted)] transition hover:bg-[color:var(--surface-soft)] hover:text-[var(--text-main)] active:scale-95"
                aria-label={`Close ${title}`}
              >
                <X className="h-4 w-4" />
              </button>
            </Dialog.Close>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-3.5 sm:px-5 sm:py-4">{children}</div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
