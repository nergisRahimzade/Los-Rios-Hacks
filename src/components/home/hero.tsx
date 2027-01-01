import { HeroSign } from "./hero-sign";
import { RiverHero } from "./river-hero";

/** Fills the first screen, then holds it while the hawk flies in. The page's own header waits above it until the big menu scrolls away. */
export function Hero() {
  return (
    <section className="relative -mt-18">
      <RiverHero>
        <HeroSign />
      </RiverHero>
    </section>
  );
}
