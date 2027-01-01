import { ReactNode, useCallback, useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

interface DragScrollBarProps {
  children: ReactNode;
  className?: string;
  innerClassName?: string;
  ariaLabel?: string;
}

/**
 * Horizontal scroll bar with pointer drag-to-scroll, thin visual affordance,
 * and subtle chevron buttons when items overflow on small screens.
 */
export function DragScrollBar({
  children,
  className = '',
  innerClassName = 'flex gap-1.5',
  ariaLabel,
}: DragScrollBarProps) {
  const scrollerRef = useRef<HTMLDivElement | null>(null);
  const dragRef = useRef({ active: false, startX: 0, startScrollLeft: 0, moved: false });
  const [canLeft, setCanLeft] = useState(false);
  const [canRight, setCanRight] = useState(false);

  const updateEdges = useCallback(() => {
    const el = scrollerRef.current;
    if (!el) return;
    setCanLeft(el.scrollLeft > 4);
    setCanRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 4);
  }, []);

  useEffect(() => {
    updateEdges();
    const el = scrollerRef.current;
    if (!el) return;
    const ro = new ResizeObserver(updateEdges);
    ro.observe(el);
    window.addEventListener('resize', updateEdges);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', updateEdges);
    };
  }, [updateEdges, children]);

  const scrollByAmount = (delta: number) => {
    scrollerRef.current?.scrollBy({ left: delta, behavior: 'smooth' });
  };

  return (
    <div className={`relative flex items-center ${className}`}>
      {canLeft && (
        <button
          type="button"
          onClick={() => scrollByAmount(-160)}
          aria-label="Rolar para a esquerda"
          className="absolute left-1 z-10 flex h-8 w-8 items-center justify-center rounded-full bg-[#070A11]/90 border border-white/15 text-[#F4F6FA] shadow-lg cursor-pointer"
        >
          <ChevronLeft className="h-4 w-4" />
        </button>
      )}

      <div
        ref={scrollerRef}
        aria-label={ariaLabel}
        onScroll={updateEdges}
        onPointerDown={(e) => {
          if (e.pointerType !== 'mouse') return;
          const el = scrollerRef.current;
          if (!el) return;
          dragRef.current = {
            active: true,
            startX: e.clientX,
            startScrollLeft: el.scrollLeft,
            moved: false,
          };
        }}
        onPointerMove={(e) => {
          if (!dragRef.current.active || e.pointerType !== 'mouse') return;
          const el = scrollerRef.current;
          if (!el) return;
          const dx = e.clientX - dragRef.current.startX;
          if (Math.abs(dx) > 4) dragRef.current.moved = true;
          el.scrollLeft = dragRef.current.startScrollLeft - dx;
        }}
        onPointerUp={() => {
          dragRef.current.active = false;
        }}
        onPointerLeave={() => {
          dragRef.current.active = false;
        }}
        onClickCapture={(e) => {
          if (dragRef.current.moved) {
            e.preventDefault();
            e.stopPropagation();
            dragRef.current.moved = false;
          }
        }}
        className={`w-full overflow-x-auto scroll-smooth cursor-grab active:cursor-grabbing ${innerClassName} ${
          canLeft ? 'pl-9' : ''
        } ${canRight ? 'pr-9' : ''}`}
      >
        {children}
      </div>

      {canRight && (
        <button
          type="button"
          onClick={() => scrollByAmount(160)}
          aria-label="Rolar para a direita"
          className="absolute right-1 z-10 flex h-8 w-8 items-center justify-center rounded-full bg-[#070A11]/90 border border-white/15 text-[#F4F6FA] shadow-lg cursor-pointer"
        >
          <ChevronRight className="h-4 w-4" />
        </button>
      )}
    </div>
  );
}
