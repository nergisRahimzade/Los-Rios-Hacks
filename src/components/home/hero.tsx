import { HeroSign } from "./hero-sign";
import { RiverHero } from "./river-hero";

/** Fills the first screen. The page's own header waits above it until the big menu scrolls away. */
export function Hero() {
  return (
    <section className="-mt-18">
      <RiverHero>
        <HeroSign />
      </RiverHero>
    </section>
  );
}
