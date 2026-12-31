const PAINTED = "/landing/painted/v1";

/** Fixed positions, so server and browser render the same sky. */
const STARS = Array.from({ length: 46 }, (_, i) => ({
  x: (i * 61.8) % 100,
  y: (i * 37.7) % 58,
  r: 0.7 + ((i * 13) % 10) / 9,
}));

/** A strip of land wide enough to pan across, in daylight and moonlight. */
function Land({
  plane,
  day,
  night,
  top,
  height,
}: {
  plane: string;
  day: string;
  night: string;
  top: string;
  height: number;
}) {
  const image = "absolute inset-0 size-full max-w-none";
  return (
    <div
      data-land={plane}
      className="absolute left-0 w-[max(150vw,1500px)] will-change-transform"
      style={{ top, aspectRatio: `2400 / ${height}` }}
    >
      <img src={`${PAINTED}/${day}.webp`} alt="" className={image} />
      <img
        src={`${PAINTED}/${night}.webp`}
        alt=""
        fetchPriority="low"
        data-night
        className={`${image} opacity-0`}
      />
    </div>
  );
}

/**
 * One painted landscape behind the whole page. `useStory` pans it and moves the
 * time of day as you scroll; it holds no content.
 */
export function Scenery() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none sticky top-0 z-0 -mb-[100lvh] h-lvh overflow-hidden bg-[#a9d9f0]"
    >
      <div className="absolute inset-0 bg-linear-to-b from-[#86c8ec] via-[#c9e8f2] via-45% to-[#fff0cf] to-75%" />
      <div data-sky="day" className="absolute inset-0 bg-linear-to-b from-[#62b4e6] to-[#d5effa] to-75% opacity-0" />
      <div data-sky="dusk" className="absolute inset-0 bg-linear-to-b from-[#f6b98a] via-[#fbd3a0] via-40% to-[#fff0c9] to-75% opacity-0" />
      <div data-sky="night" className="absolute inset-0 bg-linear-to-b from-[#0f1c3d] to-[#35538a] to-80% opacity-0">
        <svg className="absolute inset-0 size-full" fill="#fff6dc">
          {STARS.map((star) => (
            <circle key={star.x} cx={`${star.x}%`} cy={`${star.y}%`} r={star.r} />
          ))}
        </svg>
        <div className="absolute top-[12%] right-[9%] size-20 rounded-full bg-[#fff3cf] shadow-[0_0_70px_22px_rgb(255_243_207/.35)] sm:size-28" />
      </div>
      <div data-clouds className="absolute inset-0">
        <img src={`${PAINTED}/cloud-tall.webp`} alt="" data-cloud="0.5" className="absolute top-[17%] right-[-8%] w-[min(82vw,620px)] max-w-none" />
        <img src={`${PAINTED}/cloud-wide.webp`} alt="" data-cloud="0.9" className="absolute top-[42%] left-[-16%] w-[min(90vw,600px)] max-w-none" />
        <img src={`${PAINTED}/cloud-small.webp`} alt="" data-cloud="1.4" className="absolute top-[6%] left-[38%] w-[min(38vw,250px)] max-w-none" />
      </div>
      {/* Lower on landscape phones, so text stays over the sky. */}
      <div className="absolute inset-0 [@media(max-height:500px)]:translate-y-[24%]">
      <Land plane="far" day="hills-far" night="hills-far-night" top="57%" height={560} />
      <Land plane="town" day="hills-town" night="town-night" top="60%" height={620} />
      <Land plane="meadow" day="meadow" night="meadow-night" top="77%" height={520} />
      </div>
      <div data-sky="dusk" className="absolute inset-x-0 bottom-0 h-1/2 bg-linear-to-t from-[#e8743b]/45 to-transparent opacity-0" />
    </div>
  );
}
