import Image from "next/image";
import { colleges } from "../../../content/colleges";

/** A slim four-pointed star with a pale heart */
function Star() {
  return (
    <svg aria-hidden="true" viewBox="0 0 100 140" className="college-star">
      <path className="star-shadow" d="M50 0L63 57L98 70L63 83L50 140L37 83L2 70L37 57Z" />
      <path className="fill-sun" d="M50 0L63 57L98 70L63 83L50 140L37 83L2 70L37 57Z" />
      <path className="star-heart fill-cream" d="M50 35L57 63L74 70L57 77L50 105L43 77L26 70L43 63Z" />
    </svg>
  );
}

/** The host colleges, floating in the river below the beaver, between two stars. */
export function CollegeLogos() {
  return (
    <div className="college-row">
      <Star />
      <ul aria-label="Los Rios colleges" className="college-logos">
        {colleges.map((college) => (
          <li key={college.name}>
            <span className="relative size-[72%]">
              <Image src={college.logo} alt={college.name} fill sizes="(min-width: 64rem) 9rem, 6rem" className="object-contain" />
            </span>
          </li>
        ))}
      </ul>
      <Star />
    </div>
  );
}
