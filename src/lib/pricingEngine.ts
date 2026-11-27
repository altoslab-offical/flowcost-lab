export type TriggerMode = 'webhook' | 'polling_15m' | 'polling_5m' | 'polling_1m';

export interface WorkflowCostInput {
  monthlyRuns: number;
  actionStepsPerRun: number;
  aiStepsPerRun: number;
  triggerMode: TriggerMode;
  seats: number;
}

export interface PlatformCostEstimate {
  planName: string;
  monthlyUsd: number;
  annualUsd: number;
  billableUnits: number;
  unitLabel: string;
  notes: string;
}

export interface MakeCostEstimate extends PlatformCostEstimate {
  monthlyCredits: number;
}

export interface SelfHostedEstimate extends PlatformCostEstimate {
  recommendedRamGb: number;
  recommendedVpsLabel: string;
}

export interface WorkflowCostReport {
  stayOnFreeTier: boolean;
  recommendedPlatform: string;
  monthlyExecutions: number;
  monthlyTasksOrOps: number;
  pollingTrapTriggered: boolean;
  pollingEmptyChecksPerMonth: number;
  annualSavingsVsZapierUsd: number;
  zapier: PlatformCostEstimate;
  make: MakeCostEstimate;
  n8nCloud: PlatformCostEstimate;
  selfHosted: SelfHostedEstimate;
}

interface PricingTier {
  maxUnits: number;
  monthlyUsd: number;
  label: string;
}

const ZAPIER_TIERS: PricingTier[] = [
  { maxUnits: 100, monthlyUsd: 0, label: 'Zapier Free (100 tasks)' },
  { maxUnits: 750, monthlyUsd: 29.99, label: 'Zapier Pro 750' },
  { maxUnits: 2000, monthlyUsd: 73.5, label: 'Zapier Pro 2k' },
  { maxUnits: 5000, monthlyUsd: 103.5, label: 'Zapier Team 5k' },
  { maxUnits: 10000, monthlyUsd: 154.5, label: 'Zapier Team 10k' },
  { maxUnits: 20000, monthlyUsd: 238.5, label: 'Zapier Team 20k' },
  { maxUnits: 50000, monthlyUsd: 433.5, label: 'Zapier Team 50k' },
  { maxUnits: 100000, monthlyUsd: 733.5, label: 'Zapier Team 100k' },
  { maxUnits: 250000, monthlyUsd: 1198, label: 'Zapier Team 250k' },
  { maxUnits: 500000, monthlyUsd: 1798, label: 'Zapier Team 500k' },
  { maxUnits: 1000000, monthlyUsd: 2998, label: 'Zapier Team 1M' },
];

const MAKE_TIERS: PricingTier[] = [
  { maxUnits: 1000, monthlyUsd: 0, label: 'Make Free (1k credits)' },
  { maxUnits: 10000, monthlyUsd: 10.59, label: 'Make Core 10k' },
  { maxUnits: 20000, monthlyUsd: 18.82, label: 'Make Pro 20k' },
  { maxUnits: 40000, monthlyUsd: 34.12, label: 'Make Pro 40k' },
  { maxUnits: 80000, monthlyUsd: 64, label: 'Make Teams 80k' },
  { maxUnits: 150000, monthlyUsd: 116, label: 'Make Teams 150k' },
  { maxUnits: 300000, monthlyUsd: 226, label: 'Make Teams 300k' },
  { maxUnits: 500000, monthlyUsd: 372, label: 'Make Teams 500k' },
  { maxUnits: 1000000, monthlyUsd: 720, label: 'Make Teams 1M' },
];

const N8N_CLOUD_TIERS: PricingTier[] = [
  { maxUnits: 2500, monthlyUsd: 24, label: 'n8n Cloud Starter (2.5k execs)' },
  { maxUnits: 10000, monthlyUsd: 60, label: 'n8n Cloud Pro (10k execs)' },
  { maxUnits: 50000, monthlyUsd: 120, label: 'n8n Cloud Pro (50k execs)' },
  { maxUnits: 250000, monthlyUsd: 800, label: 'n8n Cloud Business (estimate)' },
];

const POLLING_CHECKS_PER_MONTH: Record<TriggerMode, number> = {
  webhook: 0,
  polling_15m: 2880,
  polling_5m: 8640,
  polling_1m: 43200,
};

function clampInt(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.min(max, Math.max(min, Math.round(value)));
}

function roundUsd(value: number): number {
  return Math.round(value * 100) / 100;
}

function matchTier(units: number, tiers: PricingTier[], overflowRatePer1k: number, overflowLabel: string): PricingTier {
  for (const tier of tiers) {
    if (units <= tier.maxUnits) {
      return tier;
    }
  }
  const last = tiers[tiers.length - 1];
  const extraUnits = Math.max(0, units - last.maxUnits);
  const extraUsd = (extraUnits / 1000) * overflowRatePer1k;
  return {
    maxUnits: units,
    monthlyUsd: roundUsd(last.monthlyUsd + extraUsd),
    label: overflowLabel,
  };
}

function selectSelfHostedTier(monthlyExecutions: number, aiStepsPerRun: number): {
  monthlyUsd: number;
  ramGb: number;
  label: string;
} {
  if (monthlyExecutions > 250000 || (monthlyExecutions > 100000 && aiStepsPerRun >= 2)) {
    return {
      monthlyUsd: 17.5,
      ramGb: 16,
      label: 'Hetzner CX43 (16 GB / 8 vCPU, $17.50/mo flat Queue Mode VPS)',
    };
  }
  if (monthlyExecutions > 50000 || aiStepsPerRun >= 3) {
    return {
      monthlyUsd: 9.5,
      ramGb: 8,
      label: 'Hetzner CX33 (8 GB / 4 vCPU, $9.50/mo flat; or Hostinger 1-click KVM 2)',
    };
  }
  return {
    monthlyUsd: 6.0,
    ramGb: 4,
    label: 'Hetzner CX23 (4 GB / 2 vCPU, $6.00/mo flat; or Hostinger 1-click KVM 1)',
  };
}

export function calculateWorkflowCosts(rawInput: WorkflowCostInput): WorkflowCostReport {
  const monthlyRuns = clampInt(rawInput.monthlyRuns, 0, 10_000_000);
  const actionStepsPerRun = clampInt(rawInput.actionStepsPerRun, 1, 200);
  const aiStepsPerRun = clampInt(rawInput.aiStepsPerRun, 0, 50);
  const seats = clampInt(rawInput.seats, 1, 100);
  const triggerMode: TriggerMode = rawInput.triggerMode in POLLING_CHECKS_PER_MONTH ? rawInput.triggerMode : 'webhook';

  const pollingEmptyChecksPerMonth = POLLING_CHECKS_PER_MONTH[triggerMode];
  const pollingTrapTriggered = pollingEmptyChecksPerMonth >= 2880;

  // Zapier charges 1 task per action step and 2+ tasks per AI step / formatter chain.
  const zapierTasksPerRun = actionStepsPerRun + aiStepsPerRun * 2;
  const zapierTasks = monthlyRuns * zapierTasksPerRun;

  // Make charges credits per module + AI dynamic credit weight (~3 credits per LLM node) + polling checks.
  const makeCreditsPerRun = actionStepsPerRun + aiStepsPerRun * 3;
  const makeCredits = monthlyRuns * makeCreditsPerRun + pollingEmptyChecksPerMonth;

  const monthlyTasksOrOps = monthlyRuns * (actionStepsPerRun + aiStepsPerRun);
  const stayOnFreeTier = zapierTasks <= 100 || (monthlyRuns <= 300 && makeCredits <= 1000 && !pollingTrapTriggered);

  const zapierTier = matchTier(zapierTasks, ZAPIER_TIERS, 2.5, 'Zapier Enterprise Over 1M Tasks');
  const seatSurchargeZapier = seats > 3 && zapierTier.monthlyUsd > 0 && zapierTier.monthlyUsd < 103.5 ? 30 : 0;
  const zapierMonthly = roundUsd(zapierTier.monthlyUsd + seatSurchargeZapier);

  const makeTier = matchTier(makeCredits, MAKE_TIERS, 0.7, 'Make Enterprise Over 1M Credits');
  const makeMonthly = roundUsd(makeTier.monthlyUsd);

  const n8nTier = matchTier(monthlyRuns, N8N_CLOUD_TIERS, 3.0, 'n8n Cloud Enterprise');
  const n8nMonthly = stayOnFreeTier && monthlyRuns <= 150 ? 0 : roundUsd(n8nTier.monthlyUsd);

  const vps = selectSelfHostedTier(monthlyRuns, aiStepsPerRun);
  const selfHostedMonthly = roundUsd(vps.monthlyUsd);

  const annualSavingsVsZapierUsd = roundUsd(Math.max(0, (zapierMonthly - selfHostedMonthly) * 12));

  let recommendedPlatform = 'self-hosted-n8n';
  if (stayOnFreeTier) {
    recommendedPlatform = 'n8n-free-or-make-free';
  } else if (monthlyRuns <= 2500 && aiStepsPerRun <= 1 && makeMonthly <= 19) {
    recommendedPlatform = 'n8n-cloud-or-make';
  } else if (monthlyRuns <= 10000 && seats <= 2 && zapierMonthly >= 100) {
    recommendedPlatform = 'self-hosted-or-n8n-cloud';
  }

  return {
    stayOnFreeTier,
    recommendedPlatform,
    monthlyExecutions: monthlyRuns,
    monthlyTasksOrOps,
    pollingTrapTriggered,
    pollingEmptyChecksPerMonth,
    annualSavingsVsZapierUsd,
    zapier: {
      planName: zapierTier.label,
      monthlyUsd: zapierMonthly,
      annualUsd: roundUsd(zapierMonthly * 12),
      billableUnits: zapierTasks,
      unitLabel: 'tasks/mo',
      notes: 'Every non-trigger action step counts as 1 task; AI steps count higher.',
    },
    make: {
      planName: makeTier.label,
      monthlyUsd: makeMonthly,
      annualUsd: roundUsd(makeMonthly * 12),
      billableUnits: makeCredits,
      monthlyCredits: makeCredits,
      unitLabel: 'credits/mo',
      notes: pollingTrapTriggered
        ? `Includes ${pollingEmptyChecksPerMonth.toLocaleString('en-US')} polling trigger checks + dynamic AI module credits.`
        : '1 credit per standard module + ~3x weight for AI/LLM steps.',
    },
    n8nCloud: {
      planName: stayOnFreeTier && monthlyRuns <= 150 ? 'n8n Trial / Self-Hosted Free' : n8nTier.label,
      monthlyUsd: n8nMonthly,
      annualUsd: roundUsd(n8nMonthly * 12),
      billableUnits: monthlyRuns,
      unitLabel: 'executions/mo',
      notes: 'Flat per workflow execution regardless of whether the flow has 3 or 60 steps.',
    },
    selfHosted: {
      planName: `Self-Hosted n8n (${vps.ramGb}GB VPS)`,
      monthlyUsd: selfHostedMonthly,
      annualUsd: roundUsd(selfHostedMonthly * 12),
      billableUnits: monthlyRuns,
      unitLabel: 'executions/mo',
      recommendedRamGb: vps.ramGb,
      recommendedVpsLabel: vps.label,
      notes: 'No per-execution fees; bounded only by VPS RAM/CPU and PostgreSQL disk.',
    },
  };
}
