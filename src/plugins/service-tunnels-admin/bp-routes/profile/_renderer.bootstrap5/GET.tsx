/** @jsxImportSource jsx-htmx */
import type { HtmlRenderable, ViewRenderContext } from "@betterportal/framework";
import type { ResponseData } from "../GET.js";
import { viewId } from "../index.js";

export function render(data: ResponseData, ctx: ViewRenderContext): HtmlRenderable {
  const action = ctx.route({ viewId, method: "POST" })?.viewPath ?? "";
  return (
    <section class="container-fluid px-0">
      {data.message ? <div class="alert alert-info" role="status">{data.message}</div> : null}
      <div class="card border-0 shadow-sm">
        <div class="card-body">
          <dl class="row mb-4">
            <dt class="col-sm-4">Package</dt><dd class="col-sm-8 text-capitalize">{data.package}</dd>
            <dt class="col-sm-4">Effective validation</dt><dd class="col-sm-8">{data.effectiveValidation}</dd>
            <dt class="col-sm-4">Tunnel lifetime</dt><dd class="col-sm-8">{data.unlimitedTunnelLifetime ? "Unlimited" : `${String(data.tunnelTtlHours)} hours`}</dd>
            <dt class="col-sm-4">Stable short domains</dt><dd class="col-sm-8">{data.stableSubdomains ? "Enabled" : "Not included"}</dd>
          </dl>
          <form hx-post={action} hx-target="#bp-main" hx-swap="innerHTML">
            <div class="mb-3">
              <label class="form-label" for="defaultValidation">Default visitor validation</label>
              <select class="form-select" id="defaultValidation" name="defaultValidation">
                <option value="cookie" selected={data.defaultValidation === "cookie"}>Cookie</option>
                <option value="ip" selected={data.defaultValidation === "ip"}>IP + user agent</option>
                <option value="none" selected={data.defaultValidation === "none"} disabled={data.package !== "senior"}>None (senior)</option>
              </select>
            </div>
            <div class="mb-3">
              <label class="form-label" for="defaultTunnelTtlHours">Default tunnel lifetime (hours)</label>
              <input class="form-control" id="defaultTunnelTtlHours" name="defaultTunnelTtlHours" type="number" min="1" max="168" value={String(data.defaultTunnelTtlHours)} />
              <div class="form-text">Junior accounts may use up to 168 hours. Authed accounts remain 24 hours; senior accounts do not expire.</div>
            </div>
            <button class="btn btn-primary" type="submit">Save defaults</button>
          </form>
        </div>
      </div>
    </section>
  );
}
