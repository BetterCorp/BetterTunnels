import type { ViewRenderContext } from "@betterportal/framework";
import type { ResponseData } from "../GET.js";
import { renderPage } from "../../../../site/pages.js";

export function render(data: ResponseData, ctx: ViewRenderContext) {
  return renderPage(data.slug, ctx);
}
