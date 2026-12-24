import Image from "next/image";
import { colleges } from "../../../content/colleges";

function Sparkle() {
  return (
    <svg aria-hidden="true" viewBox="0 0 40 40" className="w-10 shrink-0 fill-gold max-md:hidden">
      <path d="M20 0C22 14 26 18 40 20C26 22 22 26 20 40C18 26 14 22 0 20C14 18 18 14 20 0Z" />
    </svg>
  );
}

/** The host colleges, just above the water that the sponsors sit under. */
export function CollegeLogos() {
  return (
    <div className="flex items-center justify-center gap-8 bg-night px-5 pt-16 pb-8 lg:gap-12">
      <Sparkle />
      <ul aria-label="Los Rios colleges" className="grid grid-cols-2 gap-6 md:grid-cols-4 lg:gap-10">
        {colleges.map((college) => (
          <li
            key={college.name}
            className="grid size-32 place-items-center overflow-hidden rounded-full border-4 border-gold bg-white lg:size-40"
          >
            <span className="relative size-[80%]">
              <Image src={college.logo} alt={college.name} fill sizes="10rem" className="object-contain" />
            </span>
          </li>
        ))}
      </ul>
      <Sparkle />
    </div>
  );
}
