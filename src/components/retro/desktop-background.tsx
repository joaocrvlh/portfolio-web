const svg = (d: string) =>
  `url("data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 1200 500' preserveAspectRatio='none'><path d='${d}'/></svg>`,
  )}")`;

const FAR =
  "M0 250L70 215L130 232L210 140L250 162L330 70L372 112L425 95L495 180L560 160L640 222L715 150L780 172L860 88L905 112L965 52L1025 130L1085 112L1145 170L1200 150V500H0Z";
const NEAR =
  "M0 370L85 322L165 345L255 268L318 292L398 228L468 282L540 260L618 322L700 292L778 336L858 270L928 302L1010 240L1080 292L1150 280L1200 312V500H0Z";
const GROUND =
  "M0 448L190 428L410 452L640 422L860 448L1060 426L1200 442V500H0Z";

const layers = [
  { d: FAR, className: "dither-25" },
  { d: NEAR, className: "dither-50" },
  { d: GROUND, className: "dither-solid" },
];

export function DesktopBackground() {
  return (
    <div
      aria-hidden
      className="pointer-events-none fixed inset-0 -z-10 overflow-hidden bg-desktop"
    >
      {layers.map(({ d, className }) => (
        <div
          key={d}
          className={`absolute inset-x-0 bottom-0 h-[min(62%,75vw)] ${className}`}
          style={{
            maskImage: svg(d),
            maskSize: "100% 100%",
            WebkitMaskImage: svg(d),
            WebkitMaskSize: "100% 100%",
          }}
        />
      ))}
    </div>
  );
}
