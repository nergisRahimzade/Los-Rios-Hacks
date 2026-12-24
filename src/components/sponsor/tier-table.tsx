import { benefits, sponsorshipTiers } from "../../../content/sponsorship";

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
      <svg aria-hidden="true" viewBox="0 0 24 20" className="mx-auto w-6 fill-none stroke-reed stroke-4">
        <path strokeLinecap="round" strokeLinejoin="round" d="M3 11L9 17L21 3" />
      </svg>
      <span className="sr-only">Included</span>
    </>
  );
}

export function TierTable() {
  return (
    <div className="overflow-hidden rounded-3xl border-4 border-gold bg-mist text-night">
      <table className="w-full table-fixed text-base leading-snug sm:text-lg">
        <caption className="sr-only">What each sponsorship tier includes</caption>
        <colgroup>
          <col className="w-[34%] sm:w-2/5" />
        </colgroup>
        <thead className="bg-gold">
          <tr>
            <th scope="col" className="px-3 py-4 text-left align-bottom font-display font-black sm:px-6">
              Benefits
            </th>
            {sponsorshipTiers.map((tier) => (
              <th key={tier.name} scope="col" className="px-1 py-4 align-bottom font-normal sm:px-3">
                <span className="block font-display text-lg font-black sm:text-2xl">{tier.name}</span>
                <span className="block text-sm leading-tight sm:text-base">
                  {tier.price ?? "To be announced"}
                </span>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {benefits.map((benefit) => (
            <tr key={benefit.name} className="border-t-2 border-night/15 even:bg-butter/40">
              <th scope="row" className="px-3 py-3 text-left font-semibold sm:px-6">
                {benefit.name}
              </th>
              {sponsorshipTiers.map((tier, i) => (
                <td key={tier.name} className="px-1 py-3 text-center sm:px-3">
                  <BenefitValue value={benefit.values[i] ?? false} />
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
