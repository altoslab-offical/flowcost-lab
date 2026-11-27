export interface HostingOfferPricing {
  intro_monthly_usd: number;
  renewal_monthly_usd: number;
  ram_gb: number;
}

function roundUsd(value: number): number {
  return Math.round(value * 100) / 100;
}

/**
 * What a buyer actually pays over 24 months: year one at the intro price, year two at renewal.
 * Using the intro price alone hides renewal jumps (e.g. Hostinger $6.99 -> $13.99).
 */
export function twoYearCostUsd(offer: HostingOfferPricing): number {
  return roundUsd(offer.intro_monthly_usd * 12 + offer.renewal_monthly_usd * 12);
}

/**
 * Price per GB of RAM on the renewal price, the long-term cost. Returns null for managed SaaS
 * offers that have no fixed RAM allocation.
 */
export function renewalCostPerGbUsd(offer: HostingOfferPricing): number | null {
  if (!offer.ram_gb || offer.ram_gb <= 0) return null;
  return roundUsd(offer.renewal_monthly_usd / offer.ram_gb);
}
