/** @jsxImportSource jsx-htmx */
import type { HtmlRenderable, ViewRenderContext } from "@betterportal/framework";
import { js } from "jsx-htmx";
import type { DashboardData } from "../GET.js";

function formatBytes(value: number): string {
  if (value < 1024) return `${value} B`;
  if (value < 1024 * 1024) return `${(value / 1024).toFixed(1)} KB`;
  if (value < 1024 * 1024 * 1024) return `${(value / 1024 / 1024).toFixed(1)} MB`;
  return `${(value / 1024 / 1024 / 1024).toFixed(1)} GB`;
}

function formatDuration(value?: number): string {
  if (value === undefined) return "No samples";
  if (value < 1000) return `${Math.round(value)} ms`;
  if (value < 60_000) return `${(value / 1000).toFixed(value < 10_000 ? 2 : 1)} s`;
  return `${Math.floor(value / 60_000)}m ${Math.round(value % 60_000 / 1000)}s`;
}

export function renderDashboard(data: DashboardData): HtmlRenderable {
  const metrics = [
    { label: "Active tunnels", value: String(data.activeTunnels), detail: "Open now", accent: "border-success" },
    { label: "Requests handled", value: String(data.requests), detail: "Across all sessions", accent: "border-primary" },
    { label: "Average response", value: formatDuration(data.averageResponseTimeMs), detail: "Received to completed", accent: "border-info" },
    { label: "Data received", value: formatBytes(data.bytesIn), detail: "Browser to origin", accent: "border-warning" },
    { label: "Data sent", value: formatBytes(data.bytesOut), detail: "Origin to browser", accent: "border-danger" }
  ];

  return (
    <section class="container-fluid px-0 pb-4">
      <div class="d-flex flex-column flex-sm-row justify-content-between align-items-sm-center gap-3 mb-4">
        <div>
          <p class="text-body-secondary mb-1">Live tunnel activity, traffic, and response performance.</p>
          <div class="small text-body-secondary">Updates automatically every five seconds.</div>
        </div>
        <a class="btn btn-outline-secondary" href="/tunnels">View session history</a>
      </div>

      <div class="row g-3 mb-4">
        {metrics.map((metric) => (
          <div class="col-sm-6 col-xl">
            <div class={`card h-100 shadow-sm border-start border-4 ${metric.accent}`}>
              <div class="card-body p-4">
                <div class="small text-uppercase fw-semibold text-body-secondary mb-2">{metric.label}</div>
                <div class="h3 fw-semibold mb-1">{metric.value}</div>
                <div class="small text-body-secondary">{metric.detail}</div>
              </div>
            </div>
          </div>
        ))}
      </div>

      <div class="card border-0 shadow-sm overflow-hidden">
        <div class="card-header bg-body d-flex justify-content-between align-items-center gap-3 px-4 py-3">
          <div>
            <h2 class="h5 mb-1">Active tunnels</h2>
            <div class="small text-body-secondary">Traffic currently routed through this service.</div>
          </div>
          <span class="badge rounded-pill text-bg-success px-3 py-2">{String(data.activeTunnels)} live</span>
        </div>
        <div class="table-responsive">
          <table class="table table-hover align-middle mb-0">
            <thead class="table-light">
              <tr>
                <th scope="col" class="ps-4 py-3 text-uppercase small text-body-secondary">Domain</th>
                <th scope="col" class="py-3 text-uppercase small text-body-secondary">Target</th>
                <th scope="col" class="py-3 text-uppercase small text-body-secondary">Visitor auth</th>
                <th scope="col" class="py-3 text-end text-uppercase small text-body-secondary">Requests</th>
                <th scope="col" class="py-3 text-uppercase small text-body-secondary">Average response</th>
                <th scope="col" class="py-3 text-uppercase small text-body-secondary">Transfer</th>
                <th scope="col" class="pe-4 py-3 text-uppercase small text-body-secondary">Expires in</th>
              </tr>
            </thead>
            <tbody>
              {data.tunnels.length === 0 ? (
                <tr><td colspan="7" class="text-center text-body-secondary py-5">No active tunnels.</td></tr>
              ) : data.tunnels.map((tunnel) => {
                const validation = tunnel.validation === "none"
                  ? { label: "None", className: "text-bg-light border text-body-secondary" }
                  : tunnel.validation === "ip"
                    ? { label: "IP validation", className: "text-bg-info" }
                    : { label: "Cookie validation", className: "text-bg-warning" };
                return (
                <tr>
                  <td class="ps-4 py-3">
                    {tunnel.publicUrl ? (
                      <a class="d-inline-flex align-items-center gap-1 fw-semibold text-decoration-none" href={tunnel.publicUrl} target="_blank" rel="noopener noreferrer">
                        <span class="font-monospace text-break">{tunnel.publicUrl.replace(/^https?:\/\//, "").replace(/\/$/, "")}</span>
                        <span aria-hidden="true">↗</span>
                      </a>
                    ) : <span class="font-monospace">{tunnel.subdomain}</span>}
                  </td>
                  <td class="py-3"><span class="font-monospace small">{tunnel.target}</span></td>
                  <td class="py-3"><span class={`badge ${validation.className}`}>{validation.label}</span></td>
                  <td class="py-3 text-end fw-semibold">{String(tunnel.requests)}</td>
                  <td class="py-3"><span class="font-monospace small">{formatDuration(tunnel.averageResponseTimeMs)}</span></td>
                  <td class="py-3 small">
                    <span class="d-block">{formatBytes(tunnel.bytesIn)} <span class="text-body-secondary">in</span></span>
                    <span class="d-block">{formatBytes(tunnel.bytesOut)} <span class="text-body-secondary">out</span></span>
                  </td>
                  <td class="pe-4 py-3 small text-body-secondary text-nowrap">{tunnel.expiresAt
                    ? <time datetime={tunnel.expiresAt} {...{ "data-expires-at": tunnel.expiresAt }}>calculating...</time>
                    : "Never"}</td>
                </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}

export function render(data: DashboardData, ctx: ViewRenderContext): HtmlRenderable {
  return (
    <div
      hx-get={ctx.route({ component: "live" })?.viewPath}
      hx-trigger="every 5s"
      hx-swap="innerHTML"
    >
      {renderDashboard(data)}
      <script>{js(`
        window.updateTunnelCountdowns = function () {
          document.querySelectorAll('[data-expires-at]').forEach(function (element) {
            var seconds = Math.max(0, Math.ceil((Date.parse(element.dataset.expiresAt) - Date.now()) / 1000));
            var days = Math.floor(seconds / 86400);
            var hours = Math.floor(seconds % 86400 / 3600);
            var minutes = Math.floor(seconds % 3600 / 60);
            var remainder = seconds % 60;
            element.textContent = (days ? days + 'd ' : '') + (days || hours ? hours + 'h ' : '') + minutes + 'm ' + remainder + 's';
          });
        };
        window.updateTunnelCountdowns();
        window.tunnelCountdownTimer ||= setInterval(window.updateTunnelCountdowns, 1000);
      `)}</script>
    </div>
  );
}
