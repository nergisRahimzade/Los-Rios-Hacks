import { roles } from "../../../content/roles";
import { cx } from "@/lib/cx";
import { RolePicture } from "./role-picture";
import { RolePrompt } from "./role-prompt";
import { Brush, Rocks } from "./scenery";

const leafCount = 18;
const leafColors = ["fill-moss", "fill-gold", "fill-glint"];

function LeafWreath() {
  return (
    <svg aria-hidden="true" viewBox="-120 -120 240 240" className="absolute inset-0 -z-10 size-full">
      {Array.from({ length: leafCount }, (_, i) => (
        <g key={i} transform={`rotate(${(i * 360) / leafCount})`}>
          <path
            className={cx(leafColors[i % leafColors.length], "stroke-night stroke-3")}
            d="M-14-78C-34-92-26-112 6-117C22-102 14-82-14-78Z"
          />
          <path className="fill-none stroke-night stroke-2" d="M-13-80C-8-94-2-104 5-115" />
        </g>
      ))}
      <circle className="fill-night stroke-gold stroke-4" r="84" />
    </svg>
  );
}

/** The tree on the left edge, where the cougar will climb down. */
function ClimbingTree() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 260 1200"
      preserveAspectRatio="xMinYMin slice"
      className="pointer-events-none absolute top-0 left-0 -z-10 h-full w-64 overflow-visible max-xl:-left-28 max-lg:hidden"
    >
      <path
        className="fill-bark"
        d="M0 0H128C118 160 134 300 122 460C112 640 126 820 118 980C120 1090 140 1160 190 1200H0Z"
      />
      <path className="fill-bark max-[1399px]:hidden" d="M112 330C170 316 206 276 236 214L252 222C230 300 190 360 116 384Z" />
      <path
        className="fill-none stroke-night/35 stroke-6"
        strokeLinecap="round"
        d="M38 190C48 280 34 360 44 450M86 260C94 340 82 400 90 470M30 560C40 660 26 740 38 850M84 600C92 700 80 800 90 900M50 950C56 1030 48 1090 40 1160"
      />
      <path
        className="fill-moss"
        d="M-20-20H250C262 40 226 76 184 66C172 112 112 118 88 86C64 130 0 126-20 92Z"
      />
      <path className="fill-glint opacity-45" d="M-20-20H220C208 18 172 24 150 8C124 44 76 42 58 14C34 44 0 42-20 22Z" />
      <path className="fill-moss max-[1399px]:hidden" d="M196 222C182 196 206 172 228 184C240 160 274 172 270 198C288 214 272 244 250 236C234 254 204 246 196 222Z" />
      <Brush x={70} y={1200} scale={1.7} />
    </svg>
  );
}

/** Rocks and brush where the Tracks river meets the forest. */
function Riverbank() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 1440 120"
      preserveAspectRatio="xMidYMin slice"
      className="absolute inset-x-0 top-0 -z-20 h-24 w-full sm:h-32"
    >
      <path className="fill-deep" d="M0 0H1440V44C1200 78 980 20 720 48C460 76 220 24 0 52Z" />
      <path className="fill-none stroke-moss stroke-12" d="M0 52C220 24 460 76 720 48C980 20 1200 78 1440 44" />
      <Rocks x={400} y={64} scale={0.6} />
      <Rocks x={700} y={56} scale={0.5} />
      <Brush x={860} y={44} scale={0.5} />
      <Rocks x={1290} y={62} scale={0.6} />
    </svg>
  );
}

export function GetInvolved() {
  return (
    <section
      id="get-involved"
      aria-labelledby="get-involved-heading"
      className="relative isolate overflow-clip bg-reed px-5 pt-28 pb-44 text-night sm:pt-36 lg:pb-52"
    >
      <Riverbank />
      <ClimbingTree />
      <div className="relative mx-auto max-w-5xl lg:pl-[9vw]">
        <div className="relative isolate mx-auto grid aspect-square w-56 max-w-full place-items-center lg:absolute lg:-top-6 lg:right-0 lg:w-60">
          <LeafWreath />
          <h2
            id="get-involved-heading"
            className="text-center font-display text-3xl leading-tight font-black text-butter"
          >
            Get
            <br />
            involved
          </h2>
        </div>
        <ul className="mt-10 flex flex-col gap-12 lg:mt-0 lg:gap-14">
          {roles.map((role, i) => (
            <li
              key={role.id}
              className={cx(
                "about-reveal grid grid-cols-1 items-center gap-4 sm:grid-cols-2 sm:gap-6 lg:w-[72%]",
                i % 2 === 1 && "lg:ml-auto",
              )}
            >
              <div className={cx(i % 2 === 1 && "sm:order-2")}>
                <RolePicture role={role.id} />
              </div>
              <div className={cx("flex flex-col items-start gap-4", i % 2 === 1 && "sm:items-end")}>
                <p className="w-full rounded-2xl border-4 border-night bg-mist px-5 py-4 text-lg leading-snug">
                  {role.description}
                </p>
                <RolePrompt role={role} />
              </div>
            </li>
          ))}
        </ul>
      </div>
      <svg
        aria-hidden="true"
        viewBox="0 0 1440 150"
        preserveAspectRatio="xMaxYMax slice"
        className="absolute inset-x-0 -bottom-px -z-10 h-28 w-full sm:h-36"
      >
        <Rocks x={1330} y={86} scale={1.3} />
        <Rocks x={1210} y={84} scale={0.8} />
        <path className="fill-river" d="M0 78C300 40 620 104 900 76C1120 54 1300 60 1440 82V150H0Z" />
        <path className="fill-deep" d="M0 106C300 74 640 132 940 104C1140 86 1300 92 1440 110V150H0Z" />
        <path className="river-current" pathLength={100} d="M0 94C300 58 620 118 900 90C1120 70 1300 76 1440 96" />
        <path className="fill-night" d="M0 134C360 116 700 150 1040 132C1220 124 1340 128 1440 136V150H0Z" />
      </svg>
    </section>
  );
}
