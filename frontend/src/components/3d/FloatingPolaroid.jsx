import React, { useRef, useState } from 'react';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import { WashiTape } from '../vintage/ScrapbookDecor';

export function FloatingPolaroid({
  src,
  alt,
  caption,
  dateLabel,
  tilt = -2,
  tapeVariant = 'gold',
  showTape = true,
  floatDelay = 0,
  onClick,
  badge,
  children,
  className = '',
}) {
  const cardRef = useRef(null);
  const reducedMotion = useReducedMotion();
  const [tiltStyle, setTiltStyle] = useState({ rotateX: 0, rotateY: 0, scale: 1 });

  const handleMouseMove = (e) => {
    if (reducedMotion || !cardRef.current) return;
    if (window.innerWidth < 768) return; // Simplified 3D on mobile
    const rect = cardRef.current.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width - 0.5;
    const y = (e.clientY - rect.top) / rect.height - 0.5;
    setTiltStyle({
      rotateX: -y * 11,
      rotateY: x * 11,
      scale: 1.03,
    });
  };

  const handleMouseLeave = () => {
    setTiltStyle({ rotateX: 0, rotateY: 0, scale: 1 });
  };

  return (
    <div
      style={{
        animationDelay: `${floatDelay}s`,
      }}
      className={`${!reducedMotion ? 'animate-gentle-float' : ''} ${className}`}
    >
      <div
        ref={cardRef}
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
        onClick={onClick}
        role={onClick ? 'button' : undefined}
        tabIndex={onClick ? 0 : undefined}
        onKeyDown={(e) => {
          if (onClick && (e.key === 'Enter' || e.key === ' ')) {
            e.preventDefault();
            onClick();
          }
        }}
        style={{
          transform: `perspective(900px) rotate(${tilt}deg) rotateX(${tiltStyle.rotateX}deg) rotateY(${tiltStyle.rotateY}deg) scale(${tiltStyle.scale})`,
        }}
        className={`polaroid-frame relative select-none ${onClick ? 'cursor-pointer' : ''}`}
      >
        {showTape && (
          <WashiTape
            variant={tapeVariant}
            rotate={`${tilt > 0 ? -4 : 4}deg`}
            className="absolute -top-2.5 left-1/2 z-10 -translate-x-1/2"
          />
        )}

        {badge && (
          <div className="absolute right-4 top-4 z-10 rounded-sm bg-dark-brown/85 px-2 py-0.5 font-ui text-[10px] font-medium uppercase tracking-wider text-cream">
            {badge}
          </div>
        )}

        <div className="relative aspect-[4/3] w-full overflow-hidden bg-dark-brown/15">
          {children ? (
            children
          ) : src ? (
            <img
              src={src}
              alt={alt || caption || 'Memory photo'}
              loading="lazy"
              className="h-full w-full object-cover sepia-[0.14] contrast-[1.03] transition-transform duration-500 hover:scale-105"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center bg-old-paper text-walnut-brown/60 font-decorative italic">
              No image attached
            </div>
          )}
          <div className="pointer-events-none absolute inset-0 shadow-[inset_0_0_24px_rgba(33,27,23,0.22)]" />
        </div>

        <div className="mt-3 flex items-baseline justify-between gap-2 px-1">
          <p className="truncate font-hand text-xl leading-tight text-text-dark">
            {caption || 'Untitled memory'}
          </p>
          {dateLabel && (
            <span className="shrink-0 font-ui text-[11px] tracking-wider text-walnut-brown">
              {dateLabel}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
