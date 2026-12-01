import React, { useRef, useState, useEffect } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { BookOpen } from 'lucide-react';

/**
 * ReactBits-inspired SpotlightCard:
 * Renders a smooth pointer-tracking radial spotlight glow on desktop hover
 * while preserving clean touch ergonomics on mobile & tablet.
 */
interface SpotlightCardProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode;
  spotlightColor?: string;
  className?: string;
}

export const SpotlightCard: React.FC<SpotlightCardProps> = ({
  children,
  spotlightColor = 'rgba(217, 119, 6, 0.14)',
  className = '',
  onMouseMove,
  onMouseEnter,
  onMouseLeave,
  ...rest
}) => {
  const cardRef = useRef<HTMLDivElement>(null);
  const [coords, setCoords] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [opacity, setOpacity] = useState(0);
  const shouldReduceMotion = useReducedMotion();

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!shouldReduceMotion && cardRef.current) {
      const rect = cardRef.current.getBoundingClientRect();
      setCoords({ x: e.clientX - rect.left, y: e.clientY - rect.top });
    }
    onMouseMove?.(e);
  };

  const handleMouseEnter = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!shouldReduceMotion) setOpacity(1);
    onMouseEnter?.(e);
  };

  const handleMouseLeave = (e: React.MouseEvent<HTMLDivElement>) => {
    setOpacity(0);
    onMouseLeave?.(e);
  };

  return (
    <div
      ref={cardRef}
      onMouseMove={handleMouseMove}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      className={`relative overflow-hidden ${className}`}
      {...rest}
    >
      {!shouldReduceMotion && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -inset-px transition-opacity duration-300 z-0"
          style={{
            opacity,
            background: `radial-gradient(360px circle at ${coords.x}px ${coords.y}px, ${spotlightColor}, transparent 65%)`
          }}
        />
      )}
      <div className="relative z-10 h-full flex flex-col">{children}</div>
    </div>
  );
};

/**
 * ReactBits-inspired BlurText:
 * Smoothly animates headline words from subtle blur & translateY into sharp focus.
 */
interface BlurTextProps {
  text: string;
  className?: string;
  delayStep?: number;
}

export const BlurText: React.FC<BlurTextProps> = ({
  text,
  className = '',
  delayStep = 0.045
}) => {
  const shouldReduceMotion = useReducedMotion();
  const words = text.split(' ');

  if (shouldReduceMotion) {
    return <span className={className}>{text}</span>;
  }

  return (
    <span className={`inline-flex flex-wrap gap-x-[0.26em] ${className}`}>
      {words.map((word, idx) => (
        <motion.span
          key={`${word}-${idx}`}
          initial={{ opacity: 0, y: 10, filter: 'blur(6px)' }}
          animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
          transition={{
            duration: 0.38,
            delay: Math.min(idx * delayStep, 0.4),
            ease: [0.16, 1, 0.3, 1]
          }}
          className="inline-block will-change-transform"
        >
          {word}
        </motion.span>
      ))}
    </span>
  );
};

/**
 * ReactBits-inspired AnimatedContent:
 * Smooth GPU-composited container reveal for sections & cards.
 */
interface AnimatedContentProps {
  children: React.ReactNode;
  className?: string;
  delay?: number;
  yOffset?: number;
}

export const AnimatedContent: React.FC<AnimatedContentProps> = ({
  children,
  className = '',
  delay = 0,
  yOffset = 14
}) => {
  const shouldReduceMotion = useReducedMotion();

  if (shouldReduceMotion) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: yOffset }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.08 }}
      transition={{
        duration: 0.36,
        delay,
        ease: [0.16, 1, 0.3, 1]
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
};

/**
 * ReactBits-inspired CountUp:
 * Animates numeric KPI figures smoothly while maintaining tabular-nums alignment.
 */
interface CountUpProps {
  to?: number;
  value?: number;
  durationMs?: number;
  formatter?: (val: number) => string;
  className?: string;
}

export const CountUp: React.FC<CountUpProps> = ({
  to,
  value,
  durationMs = 550,
  formatter = (v) => v.toLocaleString('id-ID'),
  className = ''
}) => {
  const targetValue = value ?? to ?? 0;
  const shouldReduceMotion = useReducedMotion();
  const [displayValue, setDisplayValue] = useState<number>(targetValue);
  const prevRef = useRef<number>(targetValue);

  useEffect(() => {
    if (shouldReduceMotion) {
      setDisplayValue(targetValue);
      prevRef.current = targetValue;
      return;
    }

    const from = prevRef.current === targetValue ? 0 : prevRef.current;
    const start = performance.now();
    let frameId = 0;

    const tick = (now: number) => {
      const elapsed = now - start;
      const progress = Math.min(1, elapsed / durationMs);
      // Cubic ease out
      const eased = 1 - Math.pow(1 - progress, 3);
      const current = Math.round(from + (targetValue - from) * eased);
      setDisplayValue(current);
      if (progress < 1) {
        frameId = requestAnimationFrame(tick);
      } else {
        prevRef.current = targetValue;
      }
    };

    frameId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frameId);
  }, [targetValue, durationMs, shouldReduceMotion]);

  return <span className={`tabular-nums ${className}`}>{formatter(displayValue)}</span>;
};

/**
 * Resilient book cover image with styled CSS/Lucide fallback (Zero-Broken-Image Policy).
 */
interface ResilientCoverProps {
  src?: string;
  alt: string;
  className?: string;
  iconClassName?: string;
  fallbackLabel?: string;
}

export const ResilientCover: React.FC<ResilientCoverProps> = ({
  src,
  alt,
  className = 'w-full h-full object-cover',
  iconClassName,
  fallbackLabel
}) => {
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    setHasError(false);
  }, [src]);

  if (!src || hasError) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-stone-200 via-stone-100 to-amber-100/60 dark:from-stone-800 dark:via-stone-900 dark:to-amber-950/40 text-stone-500 dark:text-stone-400 p-2 text-center select-none ${className}`}
      >
        <BookOpen className={`${iconClassName || 'w-5 h-5 sm:w-6 sm:h-6'} text-amber-600/80 dark:text-amber-400/80 shrink-0 ${fallbackLabel ? 'mb-1' : ''}`} />
        {fallbackLabel && (
          <span className="text-[10px] font-serif font-semibold line-clamp-2 leading-tight text-stone-700 dark:text-stone-300">
            {fallbackLabel}
          </span>
        )}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      loading="lazy"
      onError={() => setHasError(true)}
      className={className}
    />
  );
};
