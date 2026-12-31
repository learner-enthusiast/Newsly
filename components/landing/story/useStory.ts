"use client";

import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import type { RefObject } from "react";

gsap.registerPlugin(useGSAP, ScrollTrigger);

/** Where each kept headline waits before it is ranked: share of the stage, and tilt. */
const LOOSE = [
  { x: 0.12, y: 0.56, rotation: 7 },
  { x: -0.06, y: -0.3, rotation: -8 },
  { x: 0.1, y: -0.34, rotation: 6 },
];

/** Every scroll-tied movement on the landing page, driven from one place. */
export function useStory(root: RefObject<HTMLElement | null>) {
  useGSAP(
    () => {
      const media = gsap.matchMedia();

      // The time of day follows the scenes. It stays with reduced motion, because
      // the night scene's light text needs the night sky.
      for (const sky of ["day", "dusk", "night"]) {
        const targets =
          sky === "night"
            ? "[data-sky=night], [data-night]"
            : `[data-sky=${sky}]`;
        const change = gsap.timeline({
          scrollTrigger: {
            trigger: `[data-scene=${sky}]`,
            start: "top 95%",
            end: "top 35%",
            scrub: true,
          },
        });
        change.fromTo(targets, { opacity: 0 }, { opacity: 1, ease: "none" }, 0);
        if (sky === "night") {
          change.to("[data-sky=dusk]", { opacity: 0, ease: "none", immediateRender: false }, 0);
          change.to("[data-clouds]", { opacity: 0.1, ease: "none" }, 0);
        }
      }

      media.add("(prefers-reduced-motion: no-preference)", () => {
        // The camera travels across the country while you read down the page.
        const travel = gsap.timeline({
          defaults: { ease: "none" },
          scrollTrigger: { trigger: root.current, start: "top top", end: "bottom bottom", scrub: 0.6 },
        });
        travel
          .to("[data-land=far]", { xPercent: -10 }, 0)
          .to("[data-land=town]", { xPercent: -20 }, 0)
          .to("[data-land=meadow]", { xPercent: -32 }, 0)
          .to("[data-cloud]", { x: (_i, cloud: HTMLElement) => -260 * Number(cloud.dataset.cloud) }, 0);

        // Mina arrives, then leads the way as you start to scroll.
        gsap.from("[data-arrive]", { x: "-70vw", y: 140, rotation: -14, duration: 1.7, ease: "power3.out" });
        gsap.from("[data-crew] > *", { y: 90, opacity: 0, duration: 0.7, stagger: 0.12, delay: 0.5, ease: "back.out(1.6)" });
        gsap.to("[data-lead]", {
          x: "24vw",
          y: "-26vh",
          rotation: -10,
          ease: "none",
          scrollTrigger: { trigger: "[data-scene=dawn]", start: "top top", end: "bottom top", scrub: 0.6 },
        });

      });

      // Pinned only where the whole scene fits; elsewhere the sorted list simply shows.
      media.add("(prefers-reduced-motion: no-preference) and (min-height: 620px)", () => {
        // Loose headlines sort themselves; the ones that do not matter drop away.
        const stage = root.current!.querySelector<HTMLElement>("[data-stage]")!;
        const sort = gsap.timeline({
          scrollTrigger: {
            trigger: "[data-scene=day]",
            start: "top top",
            end: "bottom bottom",
            scrub: 0.5,
            invalidateOnRefresh: true,
          },
        });
        sort
          .fromTo("[data-dropped]", { opacity: 1 }, { opacity: 1, duration: 0.05 }, 0)
          .to(
            "[data-dropped]",
            {
              y: () => stage.offsetHeight * 0.9,
              rotation: (i: number) => (i % 2 ? 50 : -50),
              opacity: 0,
              ease: "power2.in",
              duration: 0.35,
              stagger: 0.045,
            },
            0.08,
          )
          .fromTo("[data-detail]", { opacity: 0 }, { opacity: 1, duration: 0.12 }, 0.8)
          .set({}, {}, 1);
        gsap.utils.toArray<HTMLElement>("[data-kept]", stage).forEach((slip, i) => {
          const loose = LOOSE[i]!;
          sort.fromTo(
            slip,
            {
              x: () => loose.x * stage.offsetWidth,
              y: () => loose.y * stage.offsetHeight,
              rotation: loose.rotation,
              scale: 0.82,
            },
            { x: 0, y: 0, rotation: 0, scale: 1, ease: "power2.inOut", duration: 0.4, immediateRender: true },
            0.16 + i * 0.12,
          );
        });

      });

      media.add("(prefers-reduced-motion: no-preference)", () => {
        gsap.fromTo(
          "[data-chart]",
          { strokeDashoffset: 1 },
          {
            strokeDashoffset: 0,
            ease: "none",
            scrollTrigger: { trigger: "[data-chart]", start: "top 88%", end: "top 40%", scrub: 0.5 },
          },
        );

        gsap.from("[data-deliver]", {
          x: "-45vw",
          y: -90,
          rotation: -12,
          ease: "power1.out",
          scrollTrigger: { trigger: "[data-scene=night]", start: "top 70%", end: "top 5%", scrub: 0.8 },
        });
      });

      // Her eyes follow the cursor, where there is one.
      media.add("(prefers-reduced-motion: no-preference) and (pointer: fine)", () => {
        const eyes = gsap.utils.toArray<SVGGElement>("[data-mina-pupils]", root.current);
        const movers = eyes.map((eye) => ({
          eye,
          x: gsap.quickTo(eye, "x", { duration: 0.35, ease: "power2.out" }),
          y: gsap.quickTo(eye, "y", { duration: 0.35, ease: "power2.out" }),
        }));
        const look = (event: PointerEvent) => {
          for (const { eye, x, y } of movers) {
            const box = eye.getBoundingClientRect();
            if (box.bottom < 0 || box.top > window.innerHeight) {
              continue;
            }
            const dx = event.clientX - (box.left + box.width / 2);
            const dy = event.clientY - (box.top + box.height / 2);
            const reach = Math.min(1, Math.hypot(dx, dy) / 260);
            const angle = Math.atan2(dy, dx);
            x(Math.cos(angle) * reach * 6);
            y(Math.sin(angle) * reach * 7);
          }
        };
        window.addEventListener("pointermove", look, { passive: true });
        return () => window.removeEventListener("pointermove", look);
      });
    },
    { scope: root },
  );
}
