import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  MotionValue,
  animate,
  motion,
  useInView,
  useMotionValue,
  useReducedMotion,
  useScroll,
  useTransform,
} from 'framer-motion';
import { QuoteIcon, Star } from 'lucide-react';
import { Review } from '../types';
import { useLanguage } from '../context/LanguageContext';
import {
  TestimonialScrollWindow,
  getTestimonialScrollWindows,
  getTestimonialWordRange,
} from '../utils/logic';

const NORMALIZED_AUTO_WINDOW: TestimonialScrollWindow = {
  index: 0,
  start: 0,
  end: 1,
  linesStart: 0,
  linesEnd: 0.35,
  textStart: 0.35,
  textEnd: 0.75,
  profileStart: 0.75,
  profileEnd: 1,
};

function getInitials(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');
}

interface ScrollRevealWordProps {
  word: string;
  progress: MotionValue<number>;
  range: [number, number];
  isLast: boolean;
}

function ScrollRevealWord({
  word,
  progress,
  range,
  isLast,
}: ScrollRevealWordProps) {
  const opacity = useTransform(progress, range, [0, 1]);
  const y = useTransform(progress, range, [4, 0]);

  return (
    <>
      <motion.span
        style={{ opacity, y }}
        className="inline-block will-change-transform"
      >
        {word}
      </motion.span>
      {!isLast ? ' ' : null}
    </>
  );
}

interface ArchitecturalTestimonialCardProps {
  review: Review;
  columnIndex: number;
  progress: MotionValue<number>;
  windowRange: TestimonialScrollWindow;
  cardIndex: number;
}

function ArchitecturalTestimonialCard({
  review,
  columnIndex,
  progress,
  windowRange,
  cardIndex,
}: ArchitecturalTestimonialCardProps) {
  const initials = getInitials(review.authorName);
  const words = useMemo(
    () => review.comment.trim().split(/\s+/).filter(Boolean),
    [review.comment]
  );

  const {
    linesStart,
    linesEnd,
    textStart,
    textEnd,
    profileStart,
    profileEnd,
  } = windowRange;

  const linesSpan = Math.max(0.001, linesEnd - linesStart);
  const textSpan = Math.max(0.001, textEnd - textStart);

  // Step A (0%–35%): 4 independent architectural lines growing & crossing at corners (+10px overhang)
  const topLineScaleX = useTransform(progress, [linesStart, linesEnd], [0, 1]);
  const bottomLineScaleX = useTransform(progress, [linesStart, linesEnd], [0, 1]);
  const leftLineScaleY = useTransform(progress, [linesStart, linesEnd], [0, 1]);
  const rightLineScaleY = useTransform(progress, [linesStart, linesEnd], [0, 1]);

  // Top-left "+" mark (#14452F) & crisp #FFFFFF surface complete as the lines close the frame
  const plusOpacity = useTransform(
    progress,
    [linesStart + linesSpan * 0.35, linesEnd],
    [0, 1]
  );
  const plusScale = useTransform(
    progress,
    [linesStart + linesSpan * 0.35, linesEnd],
    [0.4, 1]
  );
  const surfaceOpacity = useTransform(
    progress,
    [linesStart + linesSpan * 0.4, linesEnd],
    [0, 1]
  );

  // Step B (35%–75%): Star rating, date & quote icon appear, then quote writes word-by-word
  const metaEnd = textStart + textSpan * 0.2;
  const wordsStart = textStart + textSpan * 0.14;
  const metaOpacity = useTransform(progress, [textStart, metaEnd], [0, 1]);
  const metaY = useTransform(progress, [textStart, metaEnd], [6, 0]);

  const wordRanges = useMemo(
    () =>
      words.map((_, idx) =>
        getTestimonialWordRange(wordsStart, textEnd, idx, words.length)
      ),
    [words, wordsStart, textEnd]
  );

  // Step C (75%–100%): Client profile rises smoothly from below (y: 24 -> 0, opacity: 0 -> 1)
  const profileOpacity = useTransform(
    progress,
    [profileStart, profileEnd],
    [0, 1]
  );
  const profileY = useTransform(progress, [profileStart, profileEnd], [24, 0]);

  return (
    <figure
      data-testid={`testimonial-card-${cardIndex}`}
      className="group relative flex flex-col justify-between gap-6 px-7 pt-7 pb-6 md:translate-y-[calc(1rem*var(--t-card-index))]"
      style={
        {
          '--t-card-index': columnIndex,
        } as React.CSSProperties
      }
    >
      {/* Crisp #FFFFFF Card Surface fading in cleanly inside the drawn square */}
      <motion.div
        aria-hidden="true"
        style={{ opacity: surfaceOpacity }}
        className="pointer-events-none absolute inset-0 bg-[#FFFFFF] shadow-[0_6px_24px_rgba(35,33,30,0.04)] will-change-transform"
      />

      {/* Step A: 4 Independent Overhanging Architectural Lines (+10px past corners) */}
      {/* Top line: left -> right */}
      <motion.div
        aria-hidden="true"
        data-testid={`testimonial-line-top-${cardIndex}`}
        style={{ scaleX: topLineScaleX, transformOrigin: 'left' }}
        className="pointer-events-none absolute -inset-x-[10px] -top-px z-10 h-px bg-[#23211E]/15 will-change-transform"
      />
      {/* Bottom line: right -> left */}
      <motion.div
        aria-hidden="true"
        data-testid={`testimonial-line-bottom-${cardIndex}`}
        style={{ scaleX: bottomLineScaleX, transformOrigin: 'right' }}
        className="pointer-events-none absolute -inset-x-[10px] -bottom-px z-10 h-px bg-[#23211E]/15 will-change-transform"
      />
      {/* Left line: top -> bottom */}
      <motion.div
        aria-hidden="true"
        data-testid={`testimonial-line-left-${cardIndex}`}
        style={{ scaleY: leftLineScaleY, transformOrigin: 'top' }}
        className="pointer-events-none absolute -inset-y-[10px] -left-px z-10 w-px bg-[#23211E]/15 will-change-transform"
      />
      {/* Right line: bottom -> top */}
      <motion.div
        aria-hidden="true"
        data-testid={`testimonial-line-right-${cardIndex}`}
        style={{ scaleY: rightLineScaleY, transformOrigin: 'bottom' }}
        className="pointer-events-none absolute -inset-y-[10px] -right-px z-10 w-px bg-[#23211E]/15 will-change-transform"
      />

      {/* Slate-Blue "+" Architectural Corner Marker */}
      <motion.svg
        aria-hidden="true"
        viewBox="0 0 16 16"
        fill="none"
        style={{ opacity: plusOpacity, scale: plusScale }}
        className="pointer-events-none absolute -top-px -left-px z-20 size-3.5 -translate-x-1/2 -translate-y-1/2 text-[#14452F] will-change-transform"
      >
        <path
          d="M8 1.5V14.5M1.5 8H14.5"
          stroke="currentColor"
          strokeWidth="1.45"
          strokeLinecap="round"
        />
      </motion.svg>

      {/* Step B: Meta Row + Quote Mark + Word-by-Word Progressive Writing */}
      <div className="relative z-10 space-y-4">
        <motion.div
          style={{ opacity: metaOpacity, y: metaY }}
          className="flex items-center justify-between gap-2 text-xs text-[#68635C] will-change-transform"
        >
          <span className="inline-flex items-center gap-1.5 font-mono tabular-nums font-semibold text-[#23211E]">
            <Star
              className="w-3.5 h-3.5 fill-[#14452F] text-[#14452F]"
              aria-hidden="true"
            />
            {review.rating.toFixed(1)}
          </span>
          <span className="font-mono tabular-nums">{review.dateISO}</span>
        </motion.div>

        <blockquote className="flex gap-3.5">
          <motion.span
            aria-hidden="true"
            style={{ opacity: metaOpacity, y: metaY }}
            className="shrink-0 mt-0.5 will-change-transform"
          >
            <QuoteIcon className="size-6 stroke-1 text-[#14452F]/85" />
          </motion.span>
          <p className="flex-1 font-normal text-[14.5px] lg:text-[15px] text-[#23211E]/85 leading-[1.66]">
            {words.map((word, wordIdx) => (
              <ScrollRevealWord
                key={`${review.id}-w-${wordIdx}`}
                word={word}
                progress={progress}
                range={wordRanges[wordIdx]}
                isLast={wordIdx === words.length - 1}
              />
            ))}
          </p>
        </blockquote>
      </div>

      {/* Step C: Client Profile Rising from Below */}
      <motion.figcaption
        data-testid={`testimonial-profile-${cardIndex}`}
        style={{ opacity: profileOpacity, y: profileY }}
        className="relative z-10 flex items-center gap-3.5 pt-2 will-change-transform"
      >
        <div
          aria-hidden="true"
          className="size-10 rounded-full bg-[#EAF3EE] text-[#0D3322] border border-[#C5DDD0] ring-2 ring-[#E2DDD5] ring-offset-2 ring-offset-[#FFFFFF] flex items-center justify-center text-xs font-semibold tracking-wide shrink-0 transition-shadow group-hover:ring-[#14452F]/35"
        >
          {initials}
        </div>
        <div className="flex flex-col min-w-0">
          <cite className="font-semibold text-[#23211E] text-sm not-italic truncate">
            {review.authorName}
          </cite>
          <p className="text-[#68635C] text-xs truncate">
            {review.serviceName} ·{' '}
            <span className="text-[#23211E]/80">{review.authorLocation}</span>
          </p>
        </div>
      </motion.figcaption>
    </figure>
  );
}

interface AutoAnimatedTestimonialCardProps {
  review: Review;
  columnIndex: number;
  cardIndex: number;
  staggerDelay?: number;
}

function AutoAnimatedTestimonialCard({
  review,
  columnIndex,
  cardIndex,
  staggerDelay = 0,
}: AutoAnimatedTestimonialCardProps) {
  const triggerRef = useRef<HTMLDivElement | null>(null);
  const isInView = useInView(triggerRef, { once: true, amount: 0.25 });
  const prefersReducedMotion = useReducedMotion();
  const autoProgress = useMotionValue(prefersReducedMotion ? 1 : 0);

  useEffect(() => {
    if (prefersReducedMotion) {
      autoProgress.set(1);
      return;
    }
    if (!isInView) return;

    const controls = animate(autoProgress, 1, {
      duration: 1.45,
      delay: staggerDelay,
      ease: 'linear',
    });
    return () => controls.stop();
  }, [isInView, autoProgress, staggerDelay, prefersReducedMotion]);

  return (
    <div ref={triggerRef} className="w-full">
      <ArchitecturalTestimonialCard
        review={review}
        columnIndex={columnIndex}
        progress={autoProgress}
        windowRange={NORMALIZED_AUTO_WINDOW}
        cardIndex={cardIndex}
      />
    </div>
  );
}

interface TestimonialsSectionProps {
  reviews: Review[];
  averageRating: number;
  reviewCount: number;
  isSignedIn: boolean;
  onActionClick: () => void;
}

export function TestimonialsSection({
  reviews,
  averageRating,
  reviewCount,
  isSignedIn,
  onActionClick,
}: TestimonialsSectionProps) {
  const { t } = useLanguage();
  const sectionRef = useRef<HTMLDivElement | null>(null);
  const prefersReducedMotion = useReducedMotion();
  const [isDesktop, setIsDesktop] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 768 : true
  );

  useEffect(() => {
    const mq = window.matchMedia('(min-width: 768px)');
    const sync = () => setIsDesktop(mq.matches);
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);

  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ['start start', 'end end'],
  });

  const featuredReviews = useMemo(() => reviews.slice(0, 3), [reviews]);
  const extraReviews = useMemo(() => reviews.slice(3, 6), [reviews]);

  const scrollWindows = useMemo(
    () => getTestimonialScrollWindows(featuredReviews.length),
    [featuredReviews.length]
  );

  const staticCompleteProgress = useMotionValue(1);
  const effectiveDesktopProgress = prefersReducedMotion
    ? staticCompleteProgress
    : scrollYProgress;

  return (
    <div
      id="client-impressions"
      ref={sectionRef}
      className="relative mt-16 sm:mt-24 border-t border-[#23211E]/10 md:min-h-[260vh] pb-16 md:pb-24 overflow-x-clip"
    >
      {/* Desktop Sticky Choreography Stage (mobile flows naturally and triggers per-card on viewport entry) */}
      <div className="py-14 md:py-0 md:sticky md:top-0 md:min-h-screen flex flex-col justify-center md:pt-[84px] md:pb-20">
        <div className="max-w-[1360px] w-full mx-auto px-6 lg:px-10">
          {/* Editorial Header + Live Verified Rating */}
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-5 mb-8 md:mb-10">
            <div>
              <p className="text-xs font-medium tracking-[0.14em] uppercase text-[#68635C]">
                {t.testimonials.eyebrow}
              </p>
              <div className="mt-2 flex flex-wrap items-baseline gap-4">
                <h3 className="text-[clamp(1.65rem,2.7vw,2.35rem)] font-semibold tracking-[-0.03em] text-[#23211E]">
                  {t.testimonials.heading}
                </h3>
                <div
                  aria-label={t.testimonials.avgAria(
                    averageRating.toFixed(1),
                    reviewCount
                  )}
                  className="inline-flex items-center gap-2 text-[15px] font-semibold font-mono tabular-nums text-[#23211E]"
                >
                  <Star
                    className="w-4 h-4 fill-[#14452F] text-[#14452F]"
                    aria-hidden="true"
                  />
                  <span>{averageRating.toFixed(1)}</span>
                  <span className="text-xs font-sans font-normal text-[#68635C]">
                    · {reviewCount}{' '}
                    {reviewCount === 1
                      ? t.testimonials.verifiedSingular
                      : t.testimonials.verifiedPlural}
                  </span>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={onActionClick}
              className="h-10 px-4 rounded-xl bg-white border border-[#23211E]/12 hover:bg-[#EFECE6] text-[#23211E] text-[13px] font-semibold transition-colors self-start sm:self-auto whitespace-nowrap"
            >
              {isSignedIn
                ? t.testimonials.writeReview
                : t.testimonials.signInReview}
            </button>
          </div>

          {/* 3-Column Architectural Staggered Grid */}
          <div className="mx-auto w-full pt-3 pb-4 md:pb-12">
            <div className="grid w-full grid-cols-1 gap-10 md:grid-cols-3 md:gap-8">
              {featuredReviews.map((review, index) =>
                isDesktop ? (
                  <ArchitecturalTestimonialCard
                    key={review.id}
                    review={review}
                    columnIndex={index % 3}
                    progress={effectiveDesktopProgress}
                    windowRange={scrollWindows[index] ?? NORMALIZED_AUTO_WINDOW}
                    cardIndex={index}
                  />
                ) : (
                  <AutoAnimatedTestimonialCard
                    key={review.id}
                    review={review}
                    columnIndex={index % 3}
                    cardIndex={index}
                    staggerDelay={index * 0.1}
                  />
                )
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Additional Submitted Reviews (when user posts new reviews beyond the 3 featured cards) */}
      {extraReviews.length > 0 && (
        <div className="max-w-[1360px] w-full mx-auto px-6 lg:px-10 pt-8 pb-20 md:pb-24">
          <div className="grid w-full grid-cols-1 gap-10 md:grid-cols-3 md:gap-8">
            {extraReviews.map((review, idx) => (
              <AutoAnimatedTestimonialCard
                key={review.id}
                review={review}
                columnIndex={idx % 3}
                cardIndex={idx + 3}
                staggerDelay={idx * 0.1}
              />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
