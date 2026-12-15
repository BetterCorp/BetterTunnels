/** @jsxImportSource jsx-htmx */
import type { HtmlRenderable, ViewRenderContext } from "@betterportal/framework";
import type { ResponseData } from "../GET.js";
import { viewId } from "../index.js";

export function render(data: ResponseData, ctx: ViewRenderContext): HtmlRenderable {
  const action = ctx.route({ viewId, method: "POST" })?.viewPath ?? "";
  return (
    <section class="container-fluid px-0">
      <p class="text-body-secondary">Package changes are picked up when each tunnel connects or reconnects.</p>
      {data.message ? <div class="alert alert-info" role="status">{data.message}</div> : null}
      <div class="card border-0 shadow-sm">
        <div class="table-responsive">
          <table class="table align-middle mb-0">
            <thead><tr><th>User</th><th>Package</th><th>Defaults</th><th>Updated</th></tr></thead>
            <tbody>{data.users.length ? data.users.map((user) => (
              <tr>
                <td>{user.email ?? user.subject}<div class="small text-body-secondary"><code>{user.subject}</code></div></td>
                <td>
                  <form class="d-flex gap-2" hx-post={action} hx-target="#bp-main" hx-swap="innerHTML">
                    <input type="hidden" name="accountId" value={user.id} />
                    <select class="form-select form-select-sm" name="package" aria-label={`Package for ${user.email ?? user.subject}`}>
                      <option value="authed" selected={user.package === "authed"}>Authed</option>
                      <option value="junior" selected={user.package === "junior"}>Junior</option>
                      <option value="senior" selected={user.package === "senior"}>Senior</option>
                    </select>
                    <button class="btn btn-sm btn-primary" type="submit">Save</button>
                  </form>
                </td>
                <td>{user.defaultValidation}, {String(user.defaultTunnelTtlHours)}h</td>
                <td class="small text-body-secondary">{new Date(user.updatedAt).toLocaleString()}</td>
              </tr>
            )) : <tr><td colspan="4" class="text-center text-body-secondary py-4">No users have connected yet.</td></tr>}</tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
