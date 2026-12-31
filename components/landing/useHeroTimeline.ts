"use client";

import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useState, type RefObject } from "react";

gsap.registerPlugin(useGSAP, ScrollTrigger);

/** Scroll progress (0–1) at which each section fades. Each is gone before the next appears. */
const FADE = 0.08;
const INTRO_OUT = 0.2;
const MISSION_IN = 0.32;
const MISSION_OUT = 0.55;
const CTA_IN = 0.67;
/** The section's children animate in once it is this far through its fade. */
const REVEAL = 0.3 * FADE;

/** Progress at which the last section is fully visible. */
export const CTA_PROGRESS = CTA_IN + FADE;

export type SectionPhase = {
  /** Any part of the section is on screen (otherwise it is inert). */
  active: boolean;
  /** Its children should be revealed. */
  visible: boolean;
};

export type HeroPhase = {
  isLight: boolean;
  intro: SectionPhase;
  mission: SectionPhase;
  cta: SectionPhase;
};

export function heroPhase(p: number): HeroPhase {
  return {
    isLight: p > MISSION_OUT,
    intro: { active: p < INTRO_OUT + FADE, visible: p < INTRO_OUT + FADE - REVEAL },
    mission: {
      active: p > MISSION_IN && p < MISSION_OUT + FADE,
      visible: p > MISSION_IN + REVEAL && p < MISSION_OUT + FADE - REVEAL,
    },
    cta: { active: p > CTA_IN, visible: p > CTA_IN + REVEAL },
  };
}

/**
 * Fades the three hero sections with scroll. Opacity is written by GSAP, so React
 * renders only when a section crosses a threshold, not on every scroll frame.
 */
export function useHeroTimeline(trackRef: RefObject<HTMLElement | null>): HeroPhase {
  const [phase, setPhase] = useState(() => heroPhase(0));

  useGSAP(
    () => {
      let key = JSON.stringify(heroPhase(0));
      const sync = (self: ScrollTrigger) => {
        const next = heroPhase(self.progress);
        const nextKey = JSON.stringify(next);
        if (nextKey !== key) {
          key = nextKey;
          setPhase(next);
        }
      };
      const fade = { duration: FADE, ease: "none" };
      gsap
        .timeline({
          scrollTrigger: {
            trigger: trackRef.current,
            start: "top top",
            end: "bottom bottom",
            scrub: true,
            onUpdate: sync,
            onRefresh: sync,
          },
        })
        .fromTo("[data-hero=intro]", { opacity: 1 }, { opacity: 0, ...fade }, INTRO_OUT)
        .fromTo("[data-hero=mission]", { opacity: 0 }, { opacity: 1, ...fade }, MISSION_IN)
        .to("[data-hero=mission]", { opacity: 0, ...fade }, MISSION_OUT)
        .fromTo("[data-hero=cta]", { opacity: 0 }, { opacity: 1, ...fade }, CTA_IN)
        // Pads the timeline to 1, so positions above equal scroll progress.
        .set({}, {}, 1);
    },
    { scope: trackRef },
  );

  return phase;
}
