import Image from "next/image";
import { colleges } from "../../../content/colleges";
import { Sparkle } from "./sparkle";

/** The host colleges, just above the water that the sponsors sit under. */
export function CollegeLogos() {
  return (
    <div className="flex items-center justify-center gap-8 bg-night px-5 pt-16 pb-8 lg:gap-12">
      <Sparkle className="w-10 shrink-0 fill-gold max-md:hidden" />
      <ul aria-label="Los Rios colleges" className="grid grid-cols-2 gap-6 max-[18rem]:grid-cols-1 md:grid-cols-4 lg:gap-10">
        {colleges.map((college) => (
          <li
            key={college.name}
            className="grid size-32 place-items-center overflow-hidden rounded-full border-4 border-gold bg-white lg:size-40"
          >
            <span className="relative size-[80%]">
              <Image src={college.logo} alt={college.name} fill sizes="(min-width: 64rem) 8rem, 6.5rem" className="object-contain" />
            </span>
          </li>
        ))}
      </ul>
      <Sparkle className="w-10 shrink-0 fill-gold max-md:hidden" />
    </div>
  );
}
