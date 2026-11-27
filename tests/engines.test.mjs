import test from 'node:test';
import assert from 'node:assert/strict';

import { calculateWorkflowCosts } from '../src/lib/pricingEngine.ts';
import { generateDockerStack } from '../src/lib/dockerGenerator.ts';

test('calculateWorkflowCosts flags low volume users to stay on free tiers cleanly', () => {
  const ultraLow = calculateWorkflowCosts({
    monthlyRuns: 30,
    actionStepsPerRun: 3,
    aiStepsPerRun: 0,
    triggerMode: 'webhook',
    seats: 1,
  });

  assert.equal(ultraLow.stayOnFreeTier, true);
  assert.equal(ultraLow.zapier.monthlyUsd, 0);
  assert.equal(ultraLow.make.monthlyUsd, 0);

  const report = calculateWorkflowCosts({
    monthlyRuns: 100,
    actionStepsPerRun: 3,
    aiStepsPerRun: 0,
    triggerMode: 'webhook',
    seats: 1,
  });

  assert.equal(report.stayOnFreeTier, true);
  assert.equal(report.monthlyTasksOrOps, 300);
  assert.equal(report.monthlyExecutions, 100);
  assert.equal(report.zapier.monthlyUsd, 29.99);
  assert.equal(report.make.monthlyUsd, 0);
  assert.equal(report.recommendedPlatform, 'n8n-free-or-make-free');
});

test('calculateWorkflowCosts scales Zapier by total tasks while n8n Cloud scales by runs only', () => {
  const report = calculateWorkflowCosts({
    monthlyRuns: 5000,
    actionStepsPerRun: 9,
    aiStepsPerRun: 1,
    triggerMode: 'webhook',
    seats: 2,
  });

  // 5000 runs * (9 + 1 * 2 ai task weight) = 55,000 Zapier tasks -> must jump above Pro 2k/5k tiers
  assert.equal(report.stayOnFreeTier, false);
  assert.equal(report.monthlyExecutions, 5000);
  assert.ok(report.zapier.monthlyUsd >= 299, `Expected Zapier >= $299, got ${report.zapier.monthlyUsd}`);
  assert.ok(report.make.monthlyUsd < report.zapier.monthlyUsd);
  assert.ok(report.n8nCloud.monthlyUsd <= 60, `5000 runs fits n8n Cloud Pro 10k ($60): ${report.n8nCloud.monthlyUsd}`);
  assert.ok(report.selfHosted.monthlyUsd <= 12);
  assert.ok(report.annualSavingsVsZapierUsd > 3000);
});

test('calculateWorkflowCosts detects polling overhead trap and surfaces warning', () => {
  const webhookReport = calculateWorkflowCosts({
    monthlyRuns: 2000,
    actionStepsPerRun: 4,
    aiStepsPerRun: 1,
    triggerMode: 'webhook',
    seats: 1,
  });

  const pollingReport = calculateWorkflowCosts({
    monthlyRuns: 2000,
    actionStepsPerRun: 4,
    aiStepsPerRun: 1,
    triggerMode: 'polling_5m',
    seats: 1,
  });

  assert.equal(pollingReport.pollingTrapTriggered, true);
  assert.ok(pollingReport.pollingEmptyChecksPerMonth >= 8640);
  assert.ok(pollingReport.make.monthlyCredits >= webhookReport.make.monthlyCredits);
});

test('generateDockerStack enforces >=4GB baseline and pins n8nio/n8n:2.49.7 with postgres healthcheck', () => {
  const single = generateDockerStack({
    mode: 'single',
    concurrentExecutions: 10,
    headlessChromium: false,
    largePayloads: false,
    domain: 'n8n.example.com',
    timezone: 'UTC',
    tlsMode: 'caddy',
  });

  assert.equal(single.minRamGb, 4);
  assert.equal(single.minVcpu, 2);
  assert.match(single.dockerComposeYml, /image: n8nio\/n8n:2\.49\.7/);
  assert.match(single.dockerComposeYml, /image: postgres:16-alpine/);
  assert.match(single.dockerComposeYml, /pg_isready/);
  assert.doesNotMatch(single.dockerComposeYml, /redis:7-alpine/);
  assert.match(single.caddyfile, /n8n\.example\.com/);
  assert.match(single.envExample, /N8N_ENCRYPTION_KEY=CHANGE_ME_32_CHAR_RANDOM_HEX/);
  assert.doesNotMatch(single.envExample, /sk-[A-Za-z0-9]{20,}/);
});

test('generateDockerStack switches to >=8GB, Redis, and n8n-worker in queue mode or browser workloads', () => {
  const queue = generateDockerStack({
    mode: 'queue',
    concurrentExecutions: 40,
    headlessChromium: true,
    largePayloads: true,
    domain: 'flows.acme.dev',
    timezone: 'America/New_York',
    tlsMode: 'cloudflare-tunnel',
  });

  assert.ok(queue.minRamGb >= 8);
  assert.ok(queue.minVcpu >= 4);
  assert.match(queue.dockerComposeYml, /EXECUTIONS_MODE=queue/);
  assert.match(queue.dockerComposeYml, /redis:7-alpine/);
  assert.match(queue.dockerComposeYml, /n8n-worker:/);
  assert.match(queue.dockerComposeYml, /N8N_CONCURRENCY_PRODUCTION_LIMIT=/);
  assert.ok(queue.oomWarning.length > 20);
  assert.match(queue.caddyfile, /Cloudflare Tunnel/);
});

import { readFileSync } from 'node:fs';
import { renewalCostPerGbUsd, twoYearCostUsd } from '../src/lib/hosting.ts';

test('twoYearCostUsd charges year one at intro and year two at renewal', () => {
  assert.equal(twoYearCostUsd({ intro_monthly_usd: 6.99, renewal_monthly_usd: 13.99, ram_gb: 4 }), 251.76);
  assert.equal(twoYearCostUsd({ intro_monthly_usd: 4.5, renewal_monthly_usd: 4.5, ram_gb: 4 }), 108);
});

test('renewalCostPerGbUsd uses renewal price and skips managed offers', () => {
  assert.equal(renewalCostPerGbUsd({ intro_monthly_usd: 6.99, renewal_monthly_usd: 13.99, ram_gb: 4 }), 3.5);
  assert.equal(renewalCostPerGbUsd({ intro_monthly_usd: 24, renewal_monthly_usd: 24, ram_gb: 0 }), null);
});

test('offers.json cost_per_gb_usd stays consistent with renewal price / RAM', () => {
  const offers = JSON.parse(readFileSync(new URL('../src/data/offers.json', import.meta.url), 'utf-8'));
  for (const offer of offers) {
    if (!offer.ram_gb) continue;
    const expected = renewalCostPerGbUsd(offer);
    assert.ok(
      Math.abs(offer.cost_per_gb_usd - expected) <= 0.01,
      `${offer.id}: cost_per_gb_usd ${offer.cost_per_gb_usd} should be renewal-based ${expected}`,
    );
  }
});
