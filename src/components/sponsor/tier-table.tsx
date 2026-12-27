import { benefits, sponsorshipTiers } from "../../../content/sponsorship";
import { CutBoard } from "@/components/river-page/board";

function BenefitValue({ value }: { value: boolean | string }) {
  if (typeof value === "string") return value;
  if (!value) {
    return (
      <>
        <span aria-hidden="true">–</span>
        <span className="sr-only">Not included</span>
      </>
    );
  }
  return (
    <>
      <svg aria-hidden="true" viewBox="0 0 28 34">
        <path className="fill-deep-water" d="M15 0C17 8 27 13 27 21A13 13 0 0 1 1 21C1 13 12 9 15 0Z" />
        <path className="fill-none stroke-cream stroke-[3.6]" strokeLinecap="round" strokeLinejoin="round" d="M7.5 21.5L12.5 26.5L20.5 16.5" />
      </svg>
      <span className="sr-only">Included</span>
    </>
  );
}

export function TierTable() {
  return (
    <CutBoard tone="paper" className="tier-board">
      <table>
        <caption className="sr-only">What each sponsorship tier includes</caption>
        <thead>
          <tr>
            <th scope="col">Benefits</th>
            {sponsorshipTiers.map((tier) => (
              <th key={tier.name} scope="col">
                <span className="tier-name">{tier.name}</span>
                <span className="tier-price">{tier.price ?? "To be announced"}</span>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {benefits.map((benefit) => (
            <tr key={benefit.name}>
              <th scope="row">{benefit.name}</th>
              {sponsorshipTiers.map((tier) => (
                <td key={tier.name}>
                  <BenefitValue value={benefit.tiers[tier.name]} />
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </CutBoard>
  );
}
