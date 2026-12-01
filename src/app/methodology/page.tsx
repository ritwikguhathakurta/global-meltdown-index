import type { Metadata } from "next";
import Link from "next/link";
import { ENGINE_REGISTRY } from "@/lib/engines/registry";
import { GFMI_STAGES } from "@/lib/engines/gfmi";
import {
  CLASSIFICATION_WEIGHT_BY_HORIZON,
  CONFIDENCE_FACTOR_BY_HORIZON,
  FRESHNESS_WEIGHT_BY_STATUS,
  ZSCORE_WINDOW_BY_HORIZON,
} from "@/lib/engines/horizon";

const FULL_TITLE = "How the GFMI Score Is Calculated · Global Meltdown Index";
const PAGE_DESCRIPTION =
  "How the 0–100 GFMI systemic-risk score is built: engine weights, the multi-shock amplifier, " +
  "seven regime bands, and short/medium/long horizons.";

/**
 * Public, crawlable methodology page. Every figure below is read from the
 * same constants the pipeline uses (ENGINE_REGISTRY weights, GFMI_STAGES,
 * horizon.ts) so it cannot drift from the real computation. The amplifier,
 * threshold and override numbers restate src/lib/engines/gfmi.ts.
 */
export const metadata: Metadata = {
  title: { absolute: FULL_TITLE },
  description: PAGE_DESCRIPTION,
  alternates: { canonical: "/methodology" },
  robots: { index: true, follow: true },
  openGraph: { title: FULL_TITLE, description: PAGE_DESCRIPTION, url: "/methodology", type: "article" },
};

const ENGINE_LABELS: Record<string, string> = {
  global_liquidity: "Global Liquidity",
  credit: "Credit",
  equity_fragility: "Equity Fragility",
  us_treasury_sovereign: "Treasury & Sovereign (G7 + China)",
  yen_carry: "Carry Trade Stress",
  banking: "Banking",
  property: "Property / CRE",
  emerging_market_debt: "Emerging-Market Debt",
  energy: "Energy",
  geopolitical: "Geopolitical",
  derivatives_leverage: "Derivatives / Leverage",
  crypto_stablecoins: "Crypto / Stablecoins",
  cyber_infrastructure: "Cyber / Infrastructure",
  trade_economic_policy: "Trade / Economic Policy",
  supply_chains: "Supply Chains",
  china: "China",
  india_liquidity: "India Liquidity",
  india_yield_curve: "India Yield Curve",
  market_concentration: "Market Concentration",
  private_credit: "Private Credit",
  ai_financial_sustainability: "AI Financial Sustainability",
  ai_valuation: "AI Valuation",
  ai_credit_financing: "AI Credit / Financing",
  ai_debt_maturity_wall: "AI Debt Maturity Wall",
};

const BAND_RANGES = ["0–14", "15–29", "30–44", "45–59", "60–74", "75–89", "90–100"];
const HORIZONS = ["short", "medium", "long"] as const;

const jsonLd = {
  "@context": "https://schema.org",
  "@type": "TechArticle",
  headline: "How the GFMI systemic-risk score is calculated",
  description: PAGE_DESCRIPTION,
  url: "https://globalmeltdownindex.net/methodology",
  inLanguage: "en",
  isPartOf: { "@type": "WebSite", name: "Global Meltdown Index", url: "https://globalmeltdownindex.net" },
  publisher: { "@type": "Organization", name: "Global Meltdown Index", url: "https://globalmeltdownindex.net" },
};

export default function PublicMethodologyPage() {
  const totalWeight = ENGINE_REGISTRY.reduce((a, e) => a + e.gfmiWeight, 0);
  const rows = [...ENGINE_REGISTRY].sort((a, b) => b.gfmiWeight - a.gfmiWeight);

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 text-text-dim">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <h1 className="text-3xl font-bold leading-tight tracking-tight text-text sm:text-4xl">
        How the GFMI score is calculated
      </h1>
      <p className="mt-4">
        The Global Financial Meltdown Index (GFMI) is a 0–100 composite of {ENGINE_REGISTRY.length} independent
        risk engines. Every engine is computed deterministically from free, official data stored in one
        time-series table; nothing is estimated, backfilled or written by a language model. A missing or stale
        input is shown as UNAVAILABLE or STALE rather than guessed at.
      </p>

      <h2 className="mt-10 mb-2 text-lg font-semibold text-text">1. Weighted average of engine scores</h2>
      <p>
        Each engine produces its own 0–100 score. The composite starts as the weighted average of the engines
        that have usable data, so an engine with no data drops out instead of counting as zero. Weights
        currently in use (total {totalWeight.toFixed(1)}):
      </p>
      <div className="mt-3 overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-border text-text">
              <th className="py-2 pr-4 font-semibold">Engine</th>
              <th className="py-2 font-semibold">Weight</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((e) => (
              <tr key={e.key} className="border-b border-border/50">
                <td className="py-1.5 pr-4">{ENGINE_LABELS[e.key] ?? e.key}</td>
                <td className="py-1.5 tabular-nums">{e.gfmiWeight.toFixed(1)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <h2 className="mt-10 mb-2 text-lg font-semibold text-text">2. Multi-shock amplifier</h2>
      <p>
        When two or more engines score 60 or higher at the same time, the weighted average is multiplied by
        1 + 0.06 × (elevated engines − 1), capped at 1.25. The reasoning: correlated stress across independent
        risk dimensions is more dangerous than any single elevated reading. The result is capped at 100 and
        rounded to a whole number. The published response lists every engine&apos;s contribution and the
        amplifier applied, so the score can be audited.
      </p>

      <h2 className="mt-10 mb-2 text-lg font-semibold text-text">3. Seven regime bands</h2>
      <ol className="mt-2 space-y-2">
        {GFMI_STAGES.map((s, i) => (
          <li key={s.key}>
            <span className="font-semibold text-text">
              {s.label} (score {BAND_RANGES[i]}).
            </span>{" "}
            {s.description}
          </li>
        ))}
      </ol>
      <p className="mt-3">
        Two overrides exist: a score above 90 is labeled SYSTEMIC_CRISIS_REGIME, and a score above 75 with VIX
        above 35 and the Credit engine above 70 is labeled GLOBAL_DELEVERAGING_REGIME. A band is a score
        range, not a declared historical crisis.
      </p>

      <h2 className="mt-10 mb-2 text-lg font-semibold text-text">4. Short, medium and long horizons</h2>
      <p>
        Every engine is computed for three horizons, and the horizons genuinely differ rather than just being
        labels. Each indicator is scored as a z-score over a trailing window, and indicators are reweighted
        by whether they lead, coincide with, or lag stress.
      </p>
      <div className="mt-3 overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-border text-text">
              <th className="py-2 pr-4 font-semibold">Horizon</th>
              <th className="py-2 pr-4 font-semibold">Z-score window</th>
              <th className="py-2 pr-4 font-semibold">Leading / coincident / lagging weight</th>
              <th className="py-2 font-semibold">Confidence factor</th>
            </tr>
          </thead>
          <tbody>
            {HORIZONS.map((h) => {
              const w = CLASSIFICATION_WEIGHT_BY_HORIZON[h];
              return (
                <tr key={h} className="border-b border-border/50">
                  <td className="py-1.5 pr-4 capitalize">{h}</td>
                  <td className="py-1.5 pr-4 tabular-nums">{ZSCORE_WINDOW_BY_HORIZON[h]} observations</td>
                  <td className="py-1.5 pr-4 tabular-nums">
                    {w.leading} / {w.coincident} / {w.lagging}
                  </td>
                  <td className="py-1.5 tabular-nums">{CONFIDENCE_FACTOR_BY_HORIZON[h]}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <h2 className="mt-10 mb-2 text-lg font-semibold text-text">5. Confidence and data freshness</h2>
      <p>
        Confidence = data completeness × average freshness weight × the horizon factor above, so it can never
        reach 100%. Freshness weights: LIVE {FRESHNESS_WEIGHT_BY_STATUS.LIVE}, RECENT{" "}
        {FRESHNESS_WEIGHT_BY_STATUS.RECENT}, STALE {FRESHNESS_WEIGHT_BY_STATUS.STALE}, UNAVAILABLE{" "}
        {FRESHNESS_WEIGHT_BY_STATUS.UNAVAILABLE}.
      </p>

      <h2 className="mt-10 mb-2 text-lg font-semibold text-text">Sources and limits</h2>
      <p>
        Inputs come from free or official sources such as FRED, central banks, SEC EDGAR and the World Bank.
        Where a free source does not exist, the engine says so instead of substituting a guess. The GFMI is a
        current macro and market assessment, not a forecast or investment advice. Signed-in users get the
        per-engine detail pages with source citations; the live composite is on the{" "}
        <Link href="/" className="text-accent hover:underline">
          homepage
        </Link>{" "}
        and via the public <code>/api/gfmi</code> endpoint. See also{" "}
        <Link href="/about" className="text-accent hover:underline">
          About
        </Link>
        .
      </p>
    </div>
  );
}
