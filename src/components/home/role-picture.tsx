import type { ReactNode } from "react";
import type { Role } from "../../../content/roles";
import { Brush, Rocks, Tree } from "./scenery";

const scenes: Record<Role["id"], ReactNode> = {
  // A lantern lighting the way at night
  mentor: (
    <>
      <path className="fill-night" d="M0 0H320V220H0Z" />
      <circle className="fill-dusk" cx="160" cy="112" r="104" />
      <circle className="fill-coral" cx="160" cy="112" r="78" />
      <circle className="fill-orange" cx="160" cy="112" r="54" />
      <path className="fill-mist" d="M44 34l3 9 9 3-9 3-3 9-3-9-9-3 9-3ZM272 52l3 9 9 3-9 3-3 9-3-9-9-3 9-3ZM250 18l2 5 5 2-5 2-2 5-2-5-5-2 5-2Z" />
      <path className="fill-reed" d="M0 190C80 166 230 170 320 188V220H0Z" />
      <path className="fill-none stroke-night stroke-6" d="M136 62C136 26 184 26 184 62" />
      <path className="fill-night" d="M130 60H190L200 78H120ZM118 156H202V174H118Z" />
      <path className="fill-butter stroke-night stroke-6" d="M126 78H194V156H126Z" />
      <path className="fill-coral" d="M160 90C180 114 182 146 160 148C138 146 140 114 160 90Z" />
      <path className="fill-gold" d="M160 114C170 128 170 146 160 146C150 146 150 128 160 114Z" />
      <Brush x={48} y={214} scale={0.8} />
      <Rocks x={262} y={212} scale={0.7} />
    </>
  ),
  // A winner's rosette over the hills
  judge: (
    <>
      <path className="fill-lilac" d="M0 0H320V220H0Z" />
      <path className="fill-rose" d="M160 100L40-20H100ZM160 100L220-20H280ZM160 100L340 30V90ZM160 100L-20 30V90ZM160 100L340 150V200ZM160 100L-20 150V200Z" />
      <path className="fill-dusk" d="M0 178C70 130 120 176 176 164C240 148 270 140 320 162V220H0Z" />
      <path className="fill-reed" d="M0 198C100 176 210 200 320 184V220H0Z" />
      <path className="fill-coral stroke-night stroke-5" strokeLinejoin="round" d="M134 124L112 204L138 190L154 208L164 130ZM186 124L208 204L182 190L166 208L156 130Z" />
      <circle className="fill-night" cx="160" cy="92" r="67" />
      <circle className="fill-none stroke-gold" strokeWidth="18" strokeDasharray="17 5" cx="160" cy="92" r="54" />
      <circle className="fill-mist stroke-night stroke-5" cx="160" cy="92" r="46" />
      <path className="fill-coral" d="M160 60L169 82L193 84L175 99L181 122L160 109L139 122L145 99L127 84L151 82Z" />
    </>
  ),
  // A canoe that takes more than one paddle
  volunteer: (
    <>
      <path className="fill-butter" d="M0 0H320V220H0Z" />
      <circle className="fill-orange" cx="236" cy="74" r="42" />
      <path className="fill-moss" d="M0 104C70 70 150 100 210 92C260 84 290 88 320 96V140H0Z" />
      <Tree x={46} y={112} scale={0.55} />
      <Tree x={92} y={106} scale={0.4} />
      <path className="fill-river" d="M0 116C90 106 220 126 320 112V220H0Z" />
      <path className="fill-deep" d="M0 188C110 174 210 200 320 182V220H0Z" />
      <path className="fill-none stroke-night stroke-6" strokeLinecap="round" d="M112 62L136 168M214 62L190 168" />
      <path className="fill-gold stroke-night stroke-5" d="M106 40C94 48 100 74 112 76C126 72 122 44 106 40ZM220 40C232 48 226 74 214 76C200 72 204 44 220 40Z" />
      <path className="fill-coral stroke-night stroke-5" strokeLinejoin="round" d="M48 116C84 138 240 138 276 116C276 154 250 172 220 172H104C74 172 48 154 48 116Z" />
      <path className="fill-none stroke-butter stroke-5" d="M64 146C112 158 212 158 260 146" />
      <path className="fill-none stroke-mist stroke-4" strokeLinecap="round" d="M22 184H70M88 196H128M206 190H262M276 204H300" />
    </>
  ),
  // A seedling growing into the sunrise
  sponsor: (
    <>
      <path className="fill-rose" d="M0 0H320V220H0Z" />
      <circle className="fill-orange" cx="160" cy="150" r="132" />
      <circle className="fill-gold" cx="160" cy="150" r="98" />
      <circle className="fill-mist" cx="160" cy="150" r="62" />
      <path className="fill-moss" d="M0 172C80 150 230 154 320 170V220H0Z" />
      <path className="fill-bark" d="M98 196C108 160 212 160 222 196C196 208 124 208 98 196Z" />
      <path className="fill-none stroke-night stroke-6" strokeLinecap="round" d="M160 172C158 140 164 116 160 84" />
      <path className="fill-reed stroke-night stroke-5" strokeLinejoin="round" d="M161 128C124 128 102 104 100 76C138 74 160 96 161 128ZM161 108C164 70 188 48 222 46C224 82 200 108 161 108Z" />
      <Brush x={34} y={214} scale={0.7} />
      <Rocks x={270} y={214} scale={0.7} />
    </>
  ),
};

export function RolePicture({ role }: { role: Role["id"] }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 320 220"
      preserveAspectRatio="xMidYMid slice"
      className="block aspect-[16/11] w-full rounded-2xl border-4 border-night"
    >
      {scenes[role]}
    </svg>
  );
}
