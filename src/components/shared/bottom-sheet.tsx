"use client";

import { motion, useReducedMotion, type PanInfo } from "motion/react";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { cn } from "@/lib/utils";

const DISMISS_OFFSET_PX = 80;
const DISMISS_VELOCITY = 600;

/**
 * A mobile bottom sheet with a drag handle — drag it down (or flick down)
 * to dismiss. Only the handle is a drag target, so the sheet's own content
 * (sliders, buttons, scrollable lists) keeps normal pointer behaviour.
 */
export function BottomSheet({
  open,
  onOpenChange,
  title,
  children,
  className,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  children: React.ReactNode;
  className?: string;
}) {
  const reduced = useReducedMotion();

  function handleDragEnd(_: unknown, info: PanInfo) {
    if (info.offset.y > DISMISS_OFFSET_PX || info.velocity.y > DISMISS_VELOCITY) {
      onOpenChange(false);
    }
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="bottom"
        showCloseButton={false}
        className={cn("max-h-[85vh] overscroll-contain rounded-t-2xl pt-0", className)}
      >
        <motion.div
          drag={reduced ? false : "y"}
          dragDirectionLock
          dragConstraints={{ top: 0, bottom: 0 }}
          dragElastic={{ top: 0, bottom: 0.5 }}
          onDragEnd={handleDragEnd}
          className="flex shrink-0 cursor-grab touch-none justify-center py-2.5 active:cursor-grabbing"
        >
          <div className="h-1.5 w-10 rounded-full bg-muted-foreground/30" aria-hidden="true" />
        </motion.div>
        <SheetTitle className="px-4 pb-2 text-base font-medium text-foreground">{title}</SheetTitle>
        <div className="overflow-y-auto overscroll-contain px-4 pb-4">{children}</div>
      </SheetContent>
    </Sheet>
  );
}
