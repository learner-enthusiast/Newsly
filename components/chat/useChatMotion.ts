"use client";

import { prefersReducedMotion } from "@/lib/motion";
import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import type { RefObject } from "react";

gsap.registerPlugin(useGSAP);

export type ScrollToBottomMode = "instant" | "smooth";

/** Scroll a overflow container to its bottom (respects reduced motion). */
export function scrollElementToBottom(
  element: HTMLElement,
  mode: ScrollToBottomMode = "instant",
) {
  const behavior =
    mode === "smooth" && !prefersReducedMotion() ? "smooth" : "auto";
  element.scrollTo({ top: element.scrollHeight, behavior });
  return behavior;
}

export function useChatEntrance(
  containerRef: RefObject<HTMLElement | null>,
  selector: string,
  deps: unknown[] = [],
) {
  useGSAP(
    () => {
      const items = containerRef.current?.querySelectorAll(selector);
      if (!items?.length || prefersReducedMotion()) {
        return;
      }
      gsap.fromTo(
        items,
        { opacity: 0, y: 12 },
        { opacity: 1, y: 0, duration: 0.45, stagger: 0.07, ease: "power2.out" },
      );
    },
    { scope: containerRef, dependencies: deps, revertOnUpdate: true },
  );
}

export function animateNewMessage(element: HTMLElement | null) {
  if (!element || prefersReducedMotion()) {
    return;
  }
  gsap.fromTo(
    element,
    { opacity: 0, y: 10 },
    { opacity: 1, y: 0, duration: 0.35, ease: "power2.out" },
  );
}

/** Stagger refresh for sidebar quick actions / suggested questions. */
export function animateSuggestionRefresh(container: HTMLElement | null) {
  if (!container || prefersReducedMotion()) {
    return;
  }
  const items = container.querySelectorAll("[data-suggestion-item]");
  if (items.length === 0) {
    return;
  }
  gsap.fromTo(
    items,
    { opacity: 0, y: 10, scale: 0.97 },
    {
      opacity: 1,
      y: 0,
      scale: 1,
      duration: 0.42,
      stagger: 0.055,
      ease: "back.out(1.35)",
    },
  );
}
