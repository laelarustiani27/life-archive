import React, { useEffect, useRef, useState } from 'react';
import { PageFlip } from 'page-flip';
import { ChevronLeft, ChevronRight, BookOpen } from 'lucide-react';
import { useReducedMotion } from '../../hooks/useReducedMotion';

/**
 * Interactive 3D Page-Turning Scrapbook powered by StPageFlip.
 * Renders children (pages) as realistic turning scrapbook spreads on desktop/tablet
 * and adapts gracefully to single-page mode on smartphones.
 */
export function FlipBook3D({ pages = [], className = '', height = 520 }) {
  const containerRef = useRef(null);
  const pageFlipRef = useRef(null);
  const [currentPage, setCurrentPage] = useState(0);
  const [totalPages, setTotalPages] = useState(pages.length);
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    const el = containerRef.current;
    if (!el || pages.length === 0) return;

    const isMobile = window.innerWidth < 768;
    const width = isMobile ? Math.min(window.innerWidth - 40, 360) : 450;
    const pageHeight = isMobile ? 460 : height;

    const flip = new PageFlip(el, {
      width,
      height: pageHeight,
      size: 'stretch',
      minWidth: 280,
      maxWidth: 520,
      minHeight: 380,
      maxHeight: 650,
      maxShadowOpacity: 0.45,
      showCover: true,
      mobileScrollSupport: true,
      usePortrait: isMobile,
      flippingTime: reducedMotion ? 10 : 750,
      drawShadow: true,
      autoSize: true,
    });

    const pageNodes = el.querySelectorAll('.flipbook-page-item');
    if (pageNodes.length > 0) {
      flip.loadFromHTML(pageNodes);
      setTotalPages(pageNodes.length);
    }

    flip.on('flip', (e) => {
      setCurrentPage(e.data);
    });

    pageFlipRef.current = flip;

    return () => {
      try {
        flip.destroy();
      } catch {
        // Ignore cleanup race if DOM unmounted
      }
      pageFlipRef.current = null;
    };
  }, [pages.length, height, reducedMotion]);

  const handlePrev = () => {
    pageFlipRef.current?.flipPrev();
  };

  const handleNext = () => {
    pageFlipRef.current?.flipNext();
  };

  return (
    <div className={`flex flex-col items-center ${className}`}>
      <div className="book-perspective relative w-full max-w-[960px] rounded-lg bg-dark-brown/45 p-3 sm:p-5 shadow-book border border-vintage-gold/25">
        <div
          ref={containerRef}
          className="mx-auto flex items-center justify-center overflow-hidden"
        >
          {pages.map((pageContent, index) => (
            <div
              key={index}
              data-density={index === 0 || index === pages.length - 1 ? 'hard' : 'soft'}
              className="flipbook-page-item paper-sheet relative overflow-y-auto border border-walnut-brown/25 p-5 sm:p-8 text-text-dark"
            >
              {pageContent}
              <div className="mt-4 flex items-center justify-between border-t border-walnut-brown/20 pt-2 font-ui text-[11px] uppercase tracking-widest text-walnut-brown/75">
                <span>Life Archive</span>
                <span>Page {index + 1}</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="mt-5 flex items-center gap-4">
        <button
          type="button"
          onClick={handlePrev}
          className="inline-flex items-center gap-1.5 rounded-sm border border-vintage-gold/40 bg-walnut-brown/80 px-4 py-2 font-ui text-xs font-medium uppercase tracking-wider text-cream transition hover:bg-sepia"
        >
          <ChevronLeft className="h-4 w-4" />
          Previous Page
        </button>

        <span className="inline-flex items-center gap-2 font-decorative text-base italic text-old-paper">
          <BookOpen className="h-4 w-4 text-vintage-gold" />
          Leaf {currentPage + 1} of {totalPages}
        </span>

        <button
          type="button"
          onClick={handleNext}
          className="inline-flex items-center gap-1.5 rounded-sm border border-vintage-gold/40 bg-walnut-brown/80 px-4 py-2 font-ui text-xs font-medium uppercase tracking-wider text-cream transition hover:bg-sepia"
        >
          Next Page
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
