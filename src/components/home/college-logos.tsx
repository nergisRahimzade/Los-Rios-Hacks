import Image from "next/image";
import { colleges } from "../../../content/colleges";

/** The host colleges, floating in the river below the beaver, above the sponsors. */
export function CollegeLogos() {
  return (
    <ul aria-label="Los Rios colleges" className="college-logos">
      {colleges.map((college) => (
        <li key={college.name}>
          <span className="relative size-[72%]">
            <Image src={college.logo} alt={college.name} fill sizes="(min-width: 64rem) 9rem, 6rem" className="object-contain" />
          </span>
        </li>
      ))}
    </ul>
  );
}
