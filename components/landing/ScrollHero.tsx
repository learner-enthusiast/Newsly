"use client";

import { LandingNavbar } from "@/components/landing/LandingNavbar";
import { HeroCta } from "@/components/landing/sections/HeroCta";
import { HeroIntro } from "@/components/landing/sections/HeroIntro";
import { HeroMission } from "@/components/landing/sections/HeroMission";
import { CTA_PROGRESS, useHeroTimeline } from "@/components/landing/useHeroTimeline";
import { useImageSequence } from "@/hooks/useImageSequence";
import { MOBILE_FRAMES_QUERY, POSTER } from "@/lib/landing/frames";
import { useCallback } from "react";

export function ScrollHero() {
  const {
    containerRef,
    canvasRef,
    posterRef,
    canvasLive,
  } = useImageSequence();
  const phase = useHeroTimeline(containerRef);

  const scrollToProgress = useCallback((target: number) => {
    const el = containerRef.current;
    if (!el) return;
    const span = el.offsetHeight - window.innerHeight;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({ top: target * span, behavior: reduce ? "auto" : "smooth" });
  }, [containerRef]);
  const toSection3 = useCallback(() => scrollToProgress(CTA_PROGRESS), [scrollToProgress]);
  const toTop = useCallback(() => scrollToProgress(0), [scrollToProgress]);

  return (
    <main data-landing>
      <div ref={containerRef} className="relative h-[500vh]">
        <div className="sticky top-0 h-screen w-full overflow-hidden">
          {/* Frame 0 as a plain image so the first screen paints from SSR. */}
          <picture>
            <source media={MOBILE_FRAMES_QUERY} srcSet={POSTER.mobile} />
            <img
              ref={posterRef}
              src={POSTER.desktop}
              alt=""
              aria-hidden="true"
              fetchPriority="high"
              className="absolute inset-0 h-full w-full object-cover"
            />
          </picture>
          <canvas
            ref={canvasRef}
            aria-hidden="true"
            className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-300 ${
              canvasLive ? "opacity-100" : "opacity-0"
            }`}
          />
          <div className="pointer-events-none absolute inset-0">
            <LandingNavbar isLight={phase.isLight} />
            <HeroIntro {...phase.intro} />
            <HeroMission {...phase.mission} onNext={toSection3} onTop={toTop} />
            <HeroCta {...phase.cta} />
          </div>
        </div>
      </div>
    </main>
  );
}
