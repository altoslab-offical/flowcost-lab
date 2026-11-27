const h="n8nio/n8n:2.49.7",L="postgres:16-alpine",b="redis:7-alpine",I="caddy:2.8-alpine";function x(e){return e.trim().replace(/^https?:\/\//i,"").replace(/\/.*$/,"").replace(/[^a-zA-Z0-9.-]/g,"")||"n8n.example.com"}function q(e){return e.trim().replace(/[^a-zA-Z0-9_/+.-]/g,"")||"UTC"}function w(e){return e!=="caddy"?"":`  caddy:
    image: ${I}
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
`}function Y(e){return`  redis:
    image: ${b}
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
    image: ${h}
    restart: unless-stopped
    command: worker --concurrency=${e}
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
      - N8N_CONCURRENCY_PRODUCTION_LIMIT=${e}
      - GENERIC_TIMEZONE=\${GENERIC_TIMEZONE}
    volumes:
      - n8n_data:/home/node/.n8n
    depends_on:
      postgres:
        condition: service_healthy
      redis:
        condition: service_healthy
`}function H(e){const t=Math.min(200,Math.max(1,Math.round(e.concurrentExecutions||1))),n=e.mode==="queue"||t>=25?"queue":"single",c=x(e.domain),p=q(e.timezone);let l=4,u=2;(n==="queue"||e.headlessChromium||e.largePayloads||t>20)&&(l=8,u=4),n==="queue"&&e.headlessChromium&&t>=40&&(l=16,u=4);const E=n==="queue"?Math.max(10,Math.min(50,t)):Math.min(10,t),r=[];e.headlessChromium&&r.push("Headless Chromium adds ~300-600MB RAM per active browser tab"),e.largePayloads&&r.push("Binary/PDF or multi-MB JSON payloads spike Node.js V8 heap"),n==="queue"&&r.push("Queue mode runs main + worker + Redis + Postgres containers concurrently");const v=r.length>0?`Avoid 2GB VPS instances: ${r.join("; ")}. Provision >=${l}GB RAM (${u} vCPU) and enable 2GB swap as an emergency buffer.`:"Baseline 4GB RAM / 2 vCPU comfortably runs pinned n8n + Postgres 16 with safe headroom above the 2GB OOM danger zone.",G=n==="queue"?`      - EXECUTIONS_MODE=queue
      - QUEUE_BULL_REDIS_HOST=redis
      - QUEUE_BULL_REDIS_PORT=6379
      - N8N_CONCURRENCY_PRODUCTION_LIMIT=${E}
      - OFFLOAD_MANUAL_EXECUTIONS_TO_WORKERS=true`:`      - N8N_CONCURRENCY_PRODUCTION_LIMIT=${E}`,B=n==="queue"?`      redis:
        condition: service_healthy`:"",A=e.tlsMode==="cloudflare-tunnel"?`    ports:
      - "127.0.0.1:5678:5678"
`:`    expose:
      - "5678"
`,$=["  postgres_data:","  n8n_data:",...n==="queue"?["  redis_data:"]:[],...e.tlsMode==="caddy"?["  caddy_data:","  caddy_config:"]:[]].join(`
`),M=`services:
  postgres:
    image: ${L}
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
    image: ${h}
    restart: unless-stopped
${A}    environment:
      - DB_TYPE=postgresdb
      - DB_POSTGRESDB_HOST=postgres
      - DB_POSTGRESDB_PORT=5432
      - DB_POSTGRESDB_DATABASE=\${POSTGRES_DB}
      - DB_POSTGRESDB_USER=\${POSTGRES_USER}
      - DB_POSTGRESDB_PASSWORD=\${POSTGRES_PASSWORD}
      - N8N_ENCRYPTION_KEY=\${N8N_ENCRYPTION_KEY}
      - N8N_HOST=${c}
      - N8N_PORT=5678
      - N8N_PROTOCOL=https
      - WEBHOOK_URL=https://${c}/
      - GENERIC_TIMEZONE=${p}
      - N8N_PROXY_HOPS=1
      - N8N_METRICS=true
${G}
    volumes:
      - n8n_data:/home/node/.n8n
    depends_on:
      postgres:
        condition: service_healthy
${B}
${W(n,E)}${w(e.tlsMode)}
volumes:
${$}
`,U=e.tlsMode==="caddy"?`${c} {
  reverse_proxy n8n:5678 {
    flush_interval -1
  }
  encode gzip
}
`:`# Using Cloudflare Tunnel (no ports 80/443 exposed on public VPS firewall)
# Install cloudflared on the VPS and point tunnel public hostname ${c} -> http://127.0.0.1:5678
# Zero-port ingress keeps SSH/WebSocket webhooks behind Cloudflare Access & Edge TLS.
`,k=`# Copy to .env and replace placeholders before running: docker compose up -d
N8N_ENCRYPTION_KEY=CHANGE_ME_32_CHAR_RANDOM_HEX
POSTGRES_USER=n8n_admin
POSTGRES_PASSWORD=CHANGE_ME_STRONG_POSTGRES_PASSWORD
POSTGRES_DB=n8n_prod
N8N_HOST=${c}
GENERIC_TIMEZONE=${p}
`;return{mode:n,minRamGb:l,minVcpu:u,oomWarning:v,recommendedConcurrencyLimit:E,dockerComposeYml:M,caddyfile:U,envExample:k}}function W(e,t){return e==="queue"?Y(t):""}const o=e=>document.getElementById(e),P=o("dg-conc"),g=o("dg-domain"),m=o("dg-tls"),f=o("dg-tz"),C=o("dg-chromium"),D=o("dg-payloads"),R=o("dg-code"),y=Array.from(document.querySelectorAll('input[name="dg-mode"]')),i=Array.from(document.querySelectorAll("[data-tab]")),_={compose:"docker-compose.yml",caddy:"Caddyfile",env:".env.example"};let a="compose",d;function S(e){return e==="caddy"?d.caddyfile:e==="env"?d.envExample:d.dockerComposeYml}function O(){const e=y.find(n=>n.checked)?.value==="queue"?"queue":"single";d=H({mode:e,concurrentExecutions:Number(P.value),headlessChromium:C.checked,largePayloads:D.checked,domain:g.value,timezone:f.value,tlsMode:m.value==="cloudflare-tunnel"?"cloudflare-tunnel":"caddy"}),o("dg-auto-queue").hidden=!(e==="single"&&d.mode==="queue"),o("out-ram").textContent=`${d.minRamGb} GB`,o("out-cpu").textContent=String(d.minVcpu),o("out-limit").textContent=String(d.recommendedConcurrencyLimit);const t=d.minRamGb>4,s=o("out-risk");s.textContent=t?"Elevated":"Low",s.classList.toggle("is-good",!t),s.classList.toggle("is-warn",t),o("out-oom").textContent=d.oomWarning,R.textContent=S(a),window.flowcostTrack?.("docker_stack_generated",{mode:d.mode,ram:d.minRamGb,tls:m.value})}function N(e,t=!1){a=e.dataset.tab??"compose",i.forEach(s=>{const n=s===e;s.setAttribute("aria-selected",String(n)),s.tabIndex=n?0:-1}),R.setAttribute("aria-labelledby",e.id),R.textContent=S(a),t&&e.focus()}i.forEach((e,t)=>{e.addEventListener("click",()=>N(e)),e.addEventListener("keydown",s=>{if(s.key!=="ArrowRight"&&s.key!=="ArrowLeft")return;s.preventDefault();const n=(t+(s.key==="ArrowRight"?1:i.length-1))%i.length;N(i[n],!0)})});[P,g,m,f,C,D,...y].forEach(e=>{e.addEventListener("input",O),e.addEventListener("change",O)});function T(e){const t=o("dg-toast");t.textContent=e,t.hidden=!1,window.setTimeout(()=>{t.hidden=!0},2200)}o("dg-copy").addEventListener("click",async()=>{try{await navigator.clipboard.writeText(S(a)),T(`Copied ${_[a]}`),window.flowcostTrack?.("docker_file_copied",{file:_[a]})}catch{T("Copy failed. Select the code and copy it manually.")}});o("dg-download").addEventListener("click",()=>{const e=new Blob([S(a)],{type:"text/plain;charset=utf-8"}),t=document.createElement("a");t.href=URL.createObjectURL(e),t.download=_[a],t.click(),URL.revokeObjectURL(t.href),window.flowcostTrack?.("docker_file_downloaded",{file:_[a]})});O();
