import { useState, useRef, useEffect, useCallback } from 'react';
import { LayoutChangeEvent, Platform, ScrollView } from 'react-native';

interface WebScrollableRef {
  getScrollableNode?: () => HTMLElement;
  scrollBy?: (opts: ScrollToOptions) => void;
  scrollTo?: (opts: ScrollToOptions) => void;
}

export function useHorizontalDragScroll(active: boolean) {
  const scrollRef = useRef<ScrollView>(null);
  const isDraggingRef = useRef(false);
  const hasMovedRef = useRef(false);
  const scrollXRef = useRef(0);
  const contentWidthRef = useRef(0);
  const layoutWidthRef = useRef(0);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);

  const updateScrollIndicators = useCallback(() => {
    const x = scrollXRef.current;
    const contentWidth = contentWidthRef.current;
    const layoutWidth = layoutWidthRef.current;
    const hasOverflow = layoutWidth > 0 && contentWidth > layoutWidth + 6;
    setCanScrollLeft(hasOverflow && x > 6);
    setCanScrollRight(hasOverflow && x < contentWidth - layoutWidth - 6);
  }, []);

  useEffect(() => {
    if (Platform.OS !== 'web' || !active) return;

    const getScrollNode = (): HTMLElement | null => {
      const scrollEl = scrollRef.current as unknown as WebScrollableRef | null;
      if (!scrollEl) return null;
      if (typeof scrollEl.getScrollableNode === 'function') {
        return scrollEl.getScrollableNode();
      }
      return scrollEl as unknown as HTMLElement;
    };

    const node = getScrollNode();
    if (!node) return;

    if (node.clientWidth > 0) {
      layoutWidthRef.current = node.clientWidth;
      contentWidthRef.current = node.scrollWidth;
      scrollXRef.current = node.scrollLeft;
      updateScrollIndicators();
    }

    let isDown = false;
    let startX = 0;
    let scrollStart = 0;

    const handleMouseDown = (e: MouseEvent) => {
      if (e.button !== 0) return;
      isDown = true;
      isDraggingRef.current = true;
      hasMovedRef.current = false;
      startX = e.pageX - node.offsetLeft;
      scrollStart = node.scrollLeft;
      node.style.cursor = 'grabbing';
      node.style.userSelect = 'none';
    };

    const handleMouseMove = (e: MouseEvent) => {
      if (!isDown) return;
      const currentX = e.pageX - node.offsetLeft;
      const walk = (currentX - startX) * 1.25;
      if (Math.abs(walk) > 4) {
        hasMovedRef.current = true;
      }
      node.scrollLeft = scrollStart - walk;
    };

    const handleMouseUp = () => {
      if (!isDown) return;
      isDown = false;
      isDraggingRef.current = false;
      node.style.cursor = 'grab';
      node.style.removeProperty('user-select');
      setTimeout(() => {
        hasMovedRef.current = false;
      }, 60);
    };

    const handleWheel = (e: WheelEvent) => {
      if (Math.abs(e.deltaY) > 0 && Math.abs(e.deltaY) >= Math.abs(e.deltaX)) {
        const maxScroll = node.scrollWidth - node.clientWidth;
        if (maxScroll <= 2) return;
        const scrollingRight = e.deltaY > 0;
        const canMove = scrollingRight
          ? node.scrollLeft < maxScroll - 1
          : node.scrollLeft > 1;
        if (!canMove) return;
        e.preventDefault();
        node.scrollLeft += e.deltaY;
      }
    };

    node.style.cursor = 'grab';
    node.addEventListener('mousedown', handleMouseDown);
    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
    node.addEventListener('wheel', handleWheel, { passive: false });

    return () => {
      node.removeEventListener('mousedown', handleMouseDown);
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
      node.removeEventListener('wheel', handleWheel);
    };
  }, [active, updateScrollIndicators]);

  const handleLayout = useCallback(
    (event: LayoutChangeEvent) => {
      layoutWidthRef.current = event.nativeEvent.layout.width;
      updateScrollIndicators();
    },
    [updateScrollIndicators]
  );

  const handleContentSizeChange = useCallback(
    (contentWidth: number) => {
      contentWidthRef.current = contentWidth;
      updateScrollIndicators();
    },
    [updateScrollIndicators]
  );

  const handleScroll = useCallback(
    (event: {
      nativeEvent: {
        contentOffset: { x: number };
        contentSize: { width: number };
        layoutMeasurement: { width: number };
      };
    }) => {
      scrollXRef.current = event.nativeEvent.contentOffset.x;
      contentWidthRef.current = event.nativeEvent.contentSize.width;
      layoutWidthRef.current = event.nativeEvent.layoutMeasurement.width;
      updateScrollIndicators();
    },
    [updateScrollIndicators]
  );

  const scrollBy = useCallback((offset: number) => {
    if (Platform.OS === 'web') {
      const scrollEl = scrollRef.current as unknown as WebScrollableRef | null;
      const node = scrollEl?.getScrollableNode?.() || (scrollEl as unknown as HTMLElement);
      if (node && typeof node.scrollBy === 'function') {
        node.scrollBy({ left: offset, behavior: 'smooth' });
        return;
      }
    }
    const hasMeasurements = contentWidthRef.current > 0 && layoutWidthRef.current > 0;
    const maxScroll = hasMeasurements
      ? Math.max(0, contentWidthRef.current - layoutWidthRef.current)
      : Number.POSITIVE_INFINITY;
    const targetX = Math.max(0, Math.min(maxScroll, scrollXRef.current + offset));
    scrollXRef.current = targetX;
    scrollRef.current?.scrollTo({ x: targetX, animated: true });
  }, []);

  const scrollToTarget = useCallback((targetX: number) => {
    if (Platform.OS === 'web') {
      const scrollEl = scrollRef.current as unknown as WebScrollableRef | null;
      const node = scrollEl?.getScrollableNode?.() || (scrollEl as unknown as HTMLElement);
      if (node && typeof node.scrollTo === 'function') {
        node.scrollTo({ left: targetX, behavior: 'smooth' });
        return;
      }
    }
    scrollXRef.current = targetX;
    scrollRef.current?.scrollTo({ x: targetX, animated: true });
  }, []);

  return {
    scrollRef,
    hasMovedRef,
    canScrollLeft,
    canScrollRight,
    handleLayout,
    handleContentSizeChange,
    handleScroll,
    scrollBy,
    scrollToTarget,
  };
}
