"use client";

import { Bargad } from "@/components/mascots/Bargad";
import { Dabba } from "@/components/mascots/Dabba";
import { Gendas } from "@/components/mascots/Genda";
import { Megha } from "@/components/mascots/Megha";
import { LandingNavbar } from "@/components/landing/LandingNavbar";
import { BriefingActions } from "@/components/landing/story/BriefingActions";
import { CheckedStory } from "@/components/landing/story/CheckedStory";
import { Mina, MinaPaint } from "@/components/landing/story/Mina";
import { Scenery } from "@/components/landing/story/Scenery";
import { Slip } from "@/components/landing/story/Slip";
import { useStory } from "@/components/landing/story/useStory";
import { ASK, CHECK, DELIVER, HERO, RANK } from "@/lib/landing/content";
import { cn } from "@/lib/utils";
import { useRef, type ReactNode } from "react";

const PAGE = "mx-auto w-full max-w-7xl px-5 sm:px-8";
const TITLE = "font-brand text-[clamp(2.1rem,5.2vw,4rem)] leading-[1.12]! text-balance!";
const BODY = "mt-3 max-w-[34rem] text-base leading-relaxed sm:mt-4 sm:text-xl";

/** Where the headlines that do not matter lie about, as a share of the stage. */
const DROPPED_AT = [
  "top-[3%] left-0 -rotate-6",
  "top-[17%] right-0 rotate-6",
  "top-[39%] left-[4%] rotate-3",
  "top-[52%] right-[3%] -rotate-3",
  "top-[72%] left-[10%] -rotate-6",
  "top-[84%] right-[12%] rotate-6",
];

/** The public landing page: one day with Mina and her crew, from the first headline to your inbox. */
export function LandingStory() {
  const root = useRef<HTMLElement>(null);
  useStory(root);

  return (
    <main ref={root} data-landing className="relative overflow-x-clip text-[#17304a]">
      <MinaPaint />
      <Scenery />
      <div className="relative z-10">
        <LandingNavbar />

        <section
          data-scene="dawn"
          className={cn(
            PAGE,
            "grid min-h-svh content-start gap-6 pt-28 pb-16 sm:pt-36 lg:grid-cols-[1.15fr_1fr] lg:content-center lg:items-center lg:pt-24",
          )}
        >
          <div>
            <h1 className="font-brand text-[clamp(2.6rem,7vw,5.6rem)] leading-[1.04]! text-balance!">
              {HERO.title}
            </h1>
            <p className={BODY}>{HERO.body}</p>
            <div className="mt-7">
              <BriefingActions brief={HERO.brief} read={HERO.read} />
            </div>
          </div>
          <div data-lead className="justify-self-center lg:justify-self-end">
            <div data-arrive>
              <Mina pose="fly" className="w-[clamp(11rem,34vw,25rem)] max-lg:h-[25svh] max-lg:w-auto" />
            </div>
          </div>
          <div data-crew className="flex items-end justify-between gap-2 max-lg:mt-auto lg:col-span-2 lg:-mb-6">
            <Bargad className="w-[24%] max-w-44" />
            <Gendas className="mb-1 w-[27%] max-w-52" />
            <Dabba className="mb-1 w-[15%] max-w-28" />
            <Megha className="mb-[7%] w-[28%] max-w-60 lg:mb-10" />
          </div>
        </section>

        <section data-scene="day" className="h-[280svh] motion-reduce:h-auto [@media(max-height:619px)]:h-auto">
          <div className="sticky top-0 flex min-h-svh items-center overflow-hidden py-6 motion-reduce:static sm:py-10 [@media(max-height:619px)]:static">
            <div className={cn(PAGE, "grid gap-4 md:grid-cols-[1fr_1.1fr] md:items-center md:gap-10 lg:gap-16")}>
              <div>
                <h2 className={TITLE}>{RANK.title}</h2>
                <p className={BODY}>{RANK.body}</p>
                <Gendas className="mt-6 w-[clamp(9rem,28vw,23rem)]" />
              </div>
              <div data-stage className="relative flex min-h-[21rem] flex-col justify-center gap-5 sm:min-h-[32rem]">
                <ul aria-hidden="true">
                  {RANK.dropped.map((text, index) => (
                    <li key={text} data-dropped className={cn("absolute w-44 opacity-0 sm:w-52", DROPPED_AT[index])}>
                      <Slip>
                        <span className="text-sm leading-snug">{text}</span>
                      </Slip>
                    </li>
                  ))}
                </ul>
                <ol className="relative flex flex-col gap-5 sm:gap-6">
                  {RANK.kept.map((item, index) => (
                    <li key={item.text} data-kept>
                      <Slip className={index === 0 ? "bg-[#ffe9a3]" : undefined}>
                        <p className="text-lg leading-snug font-semibold sm:text-xl">{item.text}</p>
                        <p data-detail className="mt-1 text-sm">
                          {item.detail}
                        </p>
                      </Slip>
                    </li>
                  ))}
                </ol>
                <Note>{RANK.note}</Note>
              </div>
            </div>
          </div>
        </section>

        <section
          className={cn(PAGE, "grid min-h-svh items-center gap-8 py-20 md:grid-cols-[1.15fr_1fr] md:gap-10 lg:gap-16")}
        >
          <div className="md:order-2">
            <h2 className={TITLE}>{CHECK.title}</h2>
            <p className={BODY}>{CHECK.body}</p>
            <Bargad className="mt-6 w-[clamp(11rem,28vw,23rem)] max-md:mx-auto" />
          </div>
          <CheckedStory />
        </section>

        <section data-scene="dusk" className={cn(PAGE, "grid min-h-svh content-center gap-10 py-20")}>
          <div className="max-w-2xl">
            <h2 className={TITLE}>{ASK.title}</h2>
            <p className={BODY}>{ASK.body}</p>
          </div>
          <div className="grid items-end gap-x-8 gap-y-10 md:grid-cols-2 lg:grid-cols-[1fr_1.05fr_auto]">
            <div className="flex flex-col gap-3 text-base sm:text-lg">
              <p className="ml-auto max-w-[85%] rounded-3xl rounded-br-md bg-[#17304a] px-5 py-3 text-white">
                {ASK.question}
              </p>
              <p className="max-w-[92%] rounded-3xl rounded-bl-md bg-[#fffaf0] px-5 py-3">{ASK.answer}</p>
              <Alert>
                <strong className="text-[#a83120] tabular-nums">{ASK.alert.change}</strong> {ASK.alert.text}
              </Alert>
            </div>
            <Report />
            <Dabba thinking className="w-[clamp(9rem,19vw,15rem)] max-lg:mx-auto md:max-lg:col-span-2" />
          </div>
          <Note>{ASK.note}</Note>
        </section>

        <section data-scene="night" className="overflow-x-clip text-white">
          <div
            className={cn(
              PAGE,
              "grid min-h-svh content-start gap-10 pt-24 pb-[38svh] md:grid-cols-[1.2fr_1fr] md:items-center md:pt-32",
            )}
          >
            <div>
              <h2 className={TITLE}>{DELIVER.title}</h2>
              <p className={BODY}>{DELIVER.body}</p>
              <div className="mt-7">
                <BriefingActions brief={DELIVER.brief} read={DELIVER.read} night />
              </div>
            </div>
            <div data-deliver className="justify-self-center">
              <Megha className="w-[clamp(17rem,42vw,34rem)]" />
              <Mina prop="letter" className="mx-auto -mt-2 w-[clamp(7rem,13vw,10rem)]" />
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}

/** Says that the sample content is made up. */
function Note({ children }: { children: ReactNode }) {
  return <p className="relative w-fit rounded-sm bg-[#fffaf0]/85 px-2 py-0.5 text-sm">{children}</p>;
}

function Alert({ children }: { children: ReactNode }) {
  return (
    <p className="mt-2 rounded-md border-l-4 border-[#f4c94f] bg-[#fffaf0]/90 px-4 py-3 text-base">
      {children}
    </p>
  );
}

function Report() {
  return (
    <div className="rounded-[6px_24px_6px_8px] bg-[#fffaf0] p-5 shadow-[0_24px_50px_-28px_rgb(23_48_74/.7)] sm:p-6">
      <p className="text-lg font-semibold">{ASK.report.title}</p>
      <p className="text-sm text-[#17304a]/75">{ASK.report.detail}</p>
      <svg viewBox="0 0 320 130" aria-hidden="true" className="mt-4 w-full">
        <path d="M0 128h320M0 86h320M0 44h320" stroke="#17304a" strokeOpacity=".14" />
        <path
          data-chart
          d="M4 84C24 78 34 58 54 62s26 26 46 20 24-46 46-46 28 22 48 16 26-34 44-28 26 78 44 84 24-8 34-12"
          pathLength={1}
          strokeDasharray={1}
          fill="none"
          stroke="#bf3b28"
          strokeWidth="4"
          strokeLinecap="round"
        />
      </svg>
    </div>
  );
}
