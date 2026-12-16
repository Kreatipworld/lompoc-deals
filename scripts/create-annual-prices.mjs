// Creates the annual prices (pay 10 months, get 12) on the existing Growth/Plus products. Idempotent via lookup_key.
// Run: node --env-file=.env.local scripts/create-annual-prices.mjs   → prints STRIPE_PRICE_*_YEAR for .env.local / Vercel.
import Stripe from "stripe";
const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);
const PLANS = [
  { key: "STANDARD", name: "Growth", monthlyEnv: "STRIPE_PRICE_STANDARD", lookup: "growth_year", amount: 39990 },
  { key: "PREMIUM", name: "Plus", monthlyEnv: "STRIPE_PRICE_PREMIUM", lookup: "plus_year", amount: 99990 },
];
for (const p of PLANS) {
  const monthly = await stripe.prices.retrieve(process.env[p.monthlyEnv]);
  if (monthly.recurring?.interval !== "month") throw new Error(`${p.monthlyEnv} is not a monthly price`);
  const existing = await stripe.prices.list({ lookup_keys: [p.lookup], active: true, limit: 1 });
  let price = existing.data[0];
  if (!price) {
    price = await stripe.prices.create({
      product: typeof monthly.product === "string" ? monthly.product : monthly.product.id,
      currency: "usd", unit_amount: p.amount, recurring: { interval: "year" }, lookup_key: p.lookup,
      nickname: `${p.name} annual (10 months for 12)`, metadata: { plan: p.key.toLowerCase(), interval: "year", months_free: "2" },
    });
    console.log("created", p.name, price.id);
  } else console.log("exists", p.name, price.id);
  console.log(`STRIPE_PRICE_${p.key}_YEAR=${price.id}  (${price.unit_amount / 100} USD / ${price.recurring.interval}, product ${typeof monthly.product === "string" ? monthly.product : monthly.product.id}, mode ${price.livemode ? "live" : "test"})`);
}
