export type StackMode = 'single' | 'queue';
export type TlsMode = 'caddy' | 'cloudflare-tunnel';

export interface DockerStackInput {
  mode: StackMode;
  concurrentExecutions: number;
  headlessChromium: boolean;
  largePayloads: boolean;
  domain: string;
  timezone: string;
  tlsMode: TlsMode;
}

export interface DockerStackOutput {
  mode: StackMode;
  minRamGb: number;
  minVcpu: number;
  oomWarning: string;
  recommendedConcurrencyLimit: number;
  dockerComposeYml: string;
  caddyfile: string;
  envExample: string;
}

const PINNED_N8N_IMAGE = 'n8nio/n8n:2.49.7';
const PINNED_POSTGRES_IMAGE = 'postgres:16-alpine';
const PINNED_REDIS_IMAGE = 'redis:7-alpine';
const PINNED_CADDY_IMAGE = 'caddy:2.8-alpine';

function sanitizeHost(raw: string): string {
  const cleaned = raw.trim().replace(/^https?:\/\//i, '').replace(/\/.*$/, '');
  const safe = cleaned.replace(/[^a-zA-Z0-9.-]/g, '');
  return safe || 'n8n.example.com';
}

function sanitizeTimezone(raw: string): string {
  const cleaned = raw.trim().replace(/[^a-zA-Z0-9_/+.-]/g, '');
  return cleaned || 'UTC';
}

function buildCaddyService(tlsMode: TlsMode): string {
  if (tlsMode !== 'caddy') return '';
  return `  caddy:
    image: ${PINNED_CADDY_IMAGE}
    restart: unless-stopped
    ports:
      - "80:80"
      - "443:443"
    volumes:
      - caddy_data:/data
      - caddy_config:/config
      - ./Caddyfile:/etc/caddy/Caddyfile:ro
    depends_on:
      - n8n
`;
}

function buildQueueServices(concurrencyLimit: number): string {
  return `  redis:
    image: ${PINNED_REDIS_IMAGE}
    restart: unless-stopped
    command: ["redis-server", "--appendonly", "yes"]
    volumes:
      - redis_data:/data
    healthcheck:
      test: ["CMD", "redis-cli", "ping"]
      interval: 10s
      timeout: 5s
      retries: 5

  n8n-worker:
    image: ${PINNED_N8N_IMAGE}
    restart: unless-stopped
    command: worker --concurrency=${concurrencyLimit}
    environment:
      - DB_TYPE=postgresdb
      - DB_POSTGRESDB_HOST=postgres
      - DB_POSTGRESDB_PORT=5432
      - DB_POSTGRESDB_DATABASE=\${POSTGRES_DB}
      - DB_POSTGRESDB_USER=\${POSTGRES_USER}
      - DB_POSTGRESDB_PASSWORD=\${POSTGRES_PASSWORD}
      - N8N_ENCRYPTION_KEY=\${N8N_ENCRYPTION_KEY}
      - EXECUTIONS_MODE=queue
      - QUEUE_BULL_REDIS_HOST=redis
      - QUEUE_BULL_REDIS_PORT=6379
      - N8N_CONCURRENCY_PRODUCTION_LIMIT=${concurrencyLimit}
      - GENERIC_TIMEZONE=\${GENERIC_TIMEZONE}
    volumes:
      - n8n_data:/home/node/.n8n
    depends_on:
      postgres:
        condition: service_healthy
      redis:
        condition: service_healthy
`;
}

export function generateDockerStack(rawInput: DockerStackInput): DockerStackOutput {
  const concurrentExecutions = Math.min(200, Math.max(1, Math.round(rawInput.concurrentExecutions || 1)));
  const useQueueMode = rawInput.mode === 'queue' || concurrentExecutions >= 25;
  const effectiveMode: StackMode = useQueueMode ? 'queue' : 'single';
  const host = sanitizeHost(rawInput.domain);
  const timezone = sanitizeTimezone(rawInput.timezone);

  let minRamGb = 4;
  let minVcpu = 2;
  if (effectiveMode === 'queue' || rawInput.headlessChromium || rawInput.largePayloads || concurrentExecutions > 20) {
    minRamGb = 8;
    minVcpu = 4;
  }
  if (effectiveMode === 'queue' && rawInput.headlessChromium && concurrentExecutions >= 40) {
    minRamGb = 16;
    minVcpu = 4;
  }

  const concurrencyLimit = effectiveMode === 'queue' ? Math.max(10, Math.min(50, concurrentExecutions)) : Math.min(10, concurrentExecutions);

  const oomReasons: string[] = [];
  if (rawInput.headlessChromium) oomReasons.push('Headless Chromium adds ~300-600MB RAM per active browser tab');
  if (rawInput.largePayloads) oomReasons.push('Binary/PDF or multi-MB JSON payloads spike Node.js V8 heap');
  if (effectiveMode === 'queue') oomReasons.push('Queue mode runs main + worker + Redis + Postgres containers concurrently');
  const oomWarning =
    oomReasons.length > 0
      ? `Avoid 2GB VPS instances: ${oomReasons.join('; ')}. Provision >=${minRamGb}GB RAM (${minVcpu} vCPU) and enable 2GB swap as an emergency buffer.`
      : 'Baseline 4GB RAM / 2 vCPU comfortably runs pinned n8n + Postgres 16 with safe headroom above the 2GB OOM danger zone.';

  const extraEnvForQueue = effectiveMode === 'queue'
    ? `      - EXECUTIONS_MODE=queue
      - QUEUE_BULL_REDIS_HOST=redis
      - QUEUE_BULL_REDIS_PORT=6379
      - N8N_CONCURRENCY_PRODUCTION_LIMIT=${concurrencyLimit}
      - OFFLOAD_MANUAL_EXECUTIONS_TO_WORKERS=true`
    : `      - N8N_CONCURRENCY_PRODUCTION_LIMIT=${concurrencyLimit}`;

  const extraDepends = effectiveMode === 'queue'
    ? `      redis:
        condition: service_healthy`
    : '';

  const n8nPorts = rawInput.tlsMode === 'cloudflare-tunnel' ? '    ports:\n      - "127.0.0.1:5678:5678"\n' : '    expose:\n      - "5678"\n';

  const volumesBlock = [
    '  postgres_data:',
    '  n8n_data:',
    ...(effectiveMode === 'queue' ? ['  redis_data:'] : []),
    ...(rawInput.tlsMode === 'caddy' ? ['  caddy_data:', '  caddy_config:'] : []),
  ].join('\n');

  const dockerComposeYml = `services:
  postgres:
    image: ${PINNED_POSTGRES_IMAGE}
    restart: unless-stopped
    environment:
      - POSTGRES_USER=\${POSTGRES_USER}
      - POSTGRES_PASSWORD=\${POSTGRES_PASSWORD}
      - POSTGRES_DB=\${POSTGRES_DB}
    volumes:
      - postgres_data:/var/lib/postgresql/data
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -h localhost -U \${POSTGRES_USER} -d \${POSTGRES_DB}"]
      interval: 10s
      timeout: 5s
      retries: 5

  n8n:
    image: ${PINNED_N8N_IMAGE}
    restart: unless-stopped
${n8nPorts}    environment:
      - DB_TYPE=postgresdb
      - DB_POSTGRESDB_HOST=postgres
      - DB_POSTGRESDB_PORT=5432
      - DB_POSTGRESDB_DATABASE=\${POSTGRES_DB}
      - DB_POSTGRESDB_USER=\${POSTGRES_USER}
      - DB_POSTGRESDB_PASSWORD=\${POSTGRES_PASSWORD}
      - N8N_ENCRYPTION_KEY=\${N8N_ENCRYPTION_KEY}
      - N8N_HOST=${host}
      - N8N_PORT=5678
      - N8N_PROTOCOL=https
      - WEBHOOK_URL=https://${host}/
      - GENERIC_TIMEZONE=${timezone}
      - N8N_PROXY_HOPS=1
      - N8N_METRICS=true
${extraEnvForQueue}
    volumes:
      - n8n_data:/home/node/.n8n
    depends_on:
      postgres:
        condition: service_healthy
${extraDepends}
${buildQueueServicesIfNeeded(effectiveMode, concurrencyLimit)}${buildCaddyService(rawInput.tlsMode)}
volumes:
${volumesBlock}
`;

  const caddyfile =
    rawInput.tlsMode === 'caddy'
      ? `${host} {
  reverse_proxy n8n:5678 {
    flush_interval -1
  }
  encode gzip
}
`
      : `# Using Cloudflare Tunnel (no ports 80/443 exposed on public VPS firewall)
# Install cloudflared on the VPS and point tunnel public hostname ${host} -> http://127.0.0.1:5678
# Zero-port ingress keeps SSH/WebSocket webhooks behind Cloudflare Access & Edge TLS.
`;

  const envExample = `# Copy to .env and replace placeholders before running: docker compose up -d
N8N_ENCRYPTION_KEY=CHANGE_ME_32_CHAR_RANDOM_HEX
POSTGRES_USER=n8n_admin
POSTGRES_PASSWORD=CHANGE_ME_STRONG_POSTGRES_PASSWORD
POSTGRES_DB=n8n_prod
N8N_HOST=${host}
GENERIC_TIMEZONE=${timezone}
`;

  return {
    mode: effectiveMode,
    minRamGb,
    minVcpu,
    oomWarning,
    recommendedConcurrencyLimit: concurrencyLimit,
    dockerComposeYml,
    caddyfile,
    envExample,
  };
}

function buildQueueServicesIfNeeded(mode: StackMode, concurrencyLimit: number): string {
  return mode === 'queue' ? buildQueueServices(concurrencyLimit) : '';
}
