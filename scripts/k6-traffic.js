/**
 * Script de simulación de tráfico real con Grafana k6 (gratuito y open source).
 *
 * Instalación rápida: https://grafana.com/docs/k6/latest/set-up/install-k6/
 * Ejecución:
 *   k6 run -e BASE_URL=http://127.0.0.1:3000 scripts/k6-traffic.js
 */
import http from "k6/http";
import { check, sleep } from "k6";

export const options = {
  stages: [
    { duration: "15s", target: 10 }, // sube a 10 oyentes simultáneos
    { duration: "30s", target: 25 }, // mantiene 25 oyentes
    { duration: "10s", target: 0 },  // baja a 0
  ],
  thresholds: {
    http_req_failed: ["rate<0.02"],
    http_req_duration: ["p(95)<600"],
  },
};

const BASE = __ENV.BASE_URL || "http://127.0.0.1:3000";

export default function () {
  const home = http.get(`${BASE}/`);
  check(home, { "portada 200": (r) => r.status === 200 });

  const queue = http.get(`${BASE}/api/queue`);
  check(queue, { "queue 200": (r) => r.status === 200 });

  const heartbeat = http.post(
    `${BASE}/api/heartbeat`,
    JSON.stringify({
      sessionId: `k6-listener-${__VU}`,
      city: "San José Tenería",
      state: "playing",
      event: "heartbeat",
    }),
    { headers: { "Content-Type": "application/json" } },
  );
  check(heartbeat, { "heartbeat 200/429": (r) => r.status === 200 || r.status === 429 });

  sleep(2);
}
