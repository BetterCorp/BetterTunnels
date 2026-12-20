/** @jsxImportSource jsx-htmx */
import { readFileSync } from "node:fs";
import type { ViewRenderContext } from "@betterportal/framework";
import { css, js } from "jsx-htmx";
import { downloads, guides, release, repository, type Guide } from "./guides.js";
import { tunnel } from "./tunnel.js";

const styles = readFileSync(new URL("../assets/site.css", import.meta.url), "utf8");
const icons = {
  arrow: "M4 12h16m-7-7 7 7-7 7",
  external: "M5 19 19 5M6 5h13v13",
  download: "M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4",
  copy: "M9 9h11v12H9zM15 6V3H4v12h2",
  terminal: "m4 6 6 6-6 6m8 0h8",
  globe: "M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M2 12h20M12 2c-6 5-6 15 0 20 6-5 6-15 0-20",
  folder: "M3 19V5h7l2 3h9v11z",
  stack: "m2 7 10-5 10 5-10 5zM2 12l10 5 10-5M2 17l10 5 10-5",
  book: "M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14",
  search: "M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0m-2 5 6 6",
  menu: "M3 6h18M3 12h18M3 18h18",
  close: "m5 5 14 14m0-14L5 19",
  shield: "m12 2 9 4v5q0 7-9 11-9-4-9-11V6zm-4 9 3 3 5-5",
  github:
    "M12 2a10 10 0 0 0-3.16 19.49c.5.09.68-.22.68-.48v-1.86c-2.78.6-3.37-1.18-3.37-1.18-.45-1.15-1.11-1.46-1.11-1.46-.91-.62.07-.61.07-.61 1 .07 1.53 1.03 1.53 1.03.89 1.53 2.34 1.09 2.91.83.09-.65.35-1.09.63-1.34-2.22-.25-4.55-1.11-4.55-4.94 0-1.09.39-1.98 1.03-2.68-.1-.25-.45-1.27.1-2.64 0 0 .84-.27 2.75 1.02a9.5 9.5 0 0 1 5 0c1.91-1.29 2.75-1.02 2.75-1.02.55 1.37.2 2.39.1 2.64.64.7 1.03 1.59 1.03 2.68 0 3.84-2.34 4.68-4.57 4.93.36.31.68.92.68 1.86v2.74c0 .27.18.58.69.48A10 10 0 0 0 12 2Z"
};
function icon(name: keyof typeof icons, size = 18) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill={name === "github" ? "currentColor" : "none"}
      stroke="currentColor"
      stroke-width={name === "github" ? 0 : 1.8}
      stroke-linecap="round"
      stroke-linejoin="round"
      aria-hidden="true"
    >
      <path d={icons[name]} />
    </svg>
  );
}

type Link = (slug: string) => string;
export function pathFor(slug: string, ctx?: ViewRenderContext) {
  const page = ["landing", "downloads", "docs"].includes(slug);
  const target = page
    ? { viewId: "better-tunnels." + slug }
    : { viewId: "better-tunnels.guide", params: { topic: slug } };
  const route = ctx?.route(target);
  return (
    route?.uiPath ?? route?.viewPath ?? (page ? (slug === "landing" && !ctx ? "/" : "/" + slug) : "/docs/" + slug)
  );
}
function brand(href: string) {
  return (
    <a class="bt-brand" href={href}>
      <svg width="35" height="35" viewBox="70 38 372 430" aria-hidden="true" fill="#0b6cff">
        <path
          d="M126 344V226c0-73 57-132 130-132s130 59 130 132v118"
          fill="none"
          stroke="#0b6cff"
          stroke-width="72"
        />
        <path d="M194 346L112 448H188L256 356L324 448H400L318 346M226 304V226a30 30 0 0 1 60 0v78" />
      </svg>
      <span>
        Better<b>Tunnels</b>
      </span>
    </a>
  );
}
function copyButton() {
  return (
    <button type="button" class="bt-copy" aria-label="Copy code">
      {icon("copy")}
      <span aria-live="polite">Copy</span>
    </button>
  );
}

const demos = [
  {
    title: "HTTP server",
    icon: "terminal",
    command: "btunnel http 3000",
    detail: "Forward a running app on port 3000.",
    slug: "http"
  },
  {
    title: "Static files",
    icon: "folder",
    command: "btunnel host ./dist",
    detail: "Serve a built site from your dist folder.",
    slug: "hosting"
  },
  {
    title: "Multiple services",
    icon: "stack",
    command: "btunnel up",
    detail: "Start the tunnels in .bettertunnel.json.",
    slug: "projects"
  }
] as const;

function home(link: Link) {
  return (
    <>
      <section class="bt-hero">
        <div>
          <h1>
            Share localhost.
            <br />
            <em>Instantly.</em>
          </h1>
          <p>
            Give your local app a public HTTPS URL with one command. Preview sites, test APIs, and share work in
            progress from your terminal.
          </p>
          <div class="bt-actions">
            <a class="bt-btn primary" href={link("quickstart")}>
              Get started {icon("arrow")}
            </a>
            <a class="bt-btn" href={link("downloads")}>
              {icon("download")} Download CLI
            </a>
          </div>
        </div>
        <div class="bt-art" aria-hidden="true">
          {tunnel()}
          <span class="bt-label local">{icon("terminal")} localhost:3000</span>
          <span class="bt-label public">{icon("globe")} Public HTTPS</span>
        </div>
      </section>
      <section class="bt-demo" aria-label="Command examples">
        <div class="bt-demobar">
          <div class="bt-tabs" role="group" aria-label="Example type">
            {demos.map((demo, i) => (
              <button type="button" aria-pressed={i === 0 ? "true" : "false"} data-example={demo.slug}>
                {icon(demo.icon)}
                {demo.title}
              </button>
            ))}
          </div>
          <a href={link("cli")}>CLI reference {icon("arrow", 16)}</a>
        </div>
        {demos.map((demo, i) => (
          <div data-panel={demo.slug} hidden={i !== 0}>
            <div class="bt-command">
              <span aria-hidden="true">$</span>
              <code>{demo.command}</code>
              {copyButton()}
            </div>
            <p>
              {demo.detail} <a href={link(demo.slug)}>View guide {icon("arrow", 15)}</a>
            </p>
          </div>
        ))}
      </section>
      <section class="bt-features">
        <h2>Built for local development</h2>
        <div class="bt-cards">
          {[
            [
              "globe",
              "Public HTTPS",
              "Use a browser or a WebSocket client to reach a local service from another device.",
              "http"
            ],
            [
              "shield",
              "Visitor verification",
              "See what visitors encounter and choose cookie or IP validation for your preview.",
              "verification"
            ],
            [
              "stack",
              "One project file",
              "Run your frontend, API, and static docs together with a single command.",
              "projects"
            ]
          ].map(([symbol, title, body, slug]) => (
            <a href={link(slug)}>
              {icon(symbol as keyof typeof icons, 28)}
              <h3>
                {title} {icon("arrow")}
              </h3>
              <p>{body}</p>
            </a>
          ))}
        </div>
      </section>
    </>
  );
}

function downloadPage(link: Link) {
  return (
    <div class="bt-intro">
      <h1>Download the CLI</h1>
      <p>Choose your operating system and processor to download the latest release of btunnel.</p>
      <div class="bt-cards">
        {["macOS", "Windows", "Linux"].map((os) => (
          <section>
            <h2>{os}</h2>
            {downloads
              .filter((d) => d.os === os)
              .map((d) => (
                <a class="bt-btn" href={release + "/" + d.artifact}>
                  {icon("download")}
                  {os === "macOS"
                    ? d.arch === "amd64"
                      ? "Intel"
                      : "Apple silicon"
                    : d.arch === "amd64"
                      ? "x86-64"
                      : "ARM64"}
                </a>
              ))}
            <a href={link("installation") + "#" + os.toLowerCase()}>
              Install on {os} {icon("arrow", 16)}
            </a>
          </section>
        ))}
      </div>
      <h2>Verify your download</h2>
      <p>
        Compare the file’s SHA-256 digest with <a href={release + "/SHA256SUMS"}>SHA256SUMS</a> before running it.
        The <a href={link("installation")}>installation guide</a> includes commands for each platform.
      </p>
      <div class="bt-actions">
        <a class="bt-btn primary" href={link("quickstart")}>
          Start a tunnel {icon("arrow")}
        </a>
        <a href={repository + "/releases"}>All releases {icon("external", 15)}</a>
      </div>
    </div>
  );
}

const groups = [...new Set(guides.map((g) => g.group))];
const anchor = (title: string) => title.toLowerCase().replace(/[^a-z0-9]+/g, "-");
function docs(link: Link) {
  return (
    <div class="bt-intro">
      <h1>Documentation</h1>
      <p>Start your first tunnel, connect a project, or look up a command.</p>
      {groups.map((group) => (
        <section>
          <h2>{group}</h2>
          <div class="bt-cards">
            {guides
              .filter((g) => g.group === group)
              .map((g) => (
                <a href={link(g.slug)}>
                  <h3>
                    {g.title} {icon("arrow")}
                  </h3>
                  <p>{g.summary}</p>
                </a>
              ))}
          </div>
        </section>
      ))}
    </div>
  );
}

function guidePage(guide: Guide, link: Link) {
  const i = guides.indexOf(guide);
  const sidebar = groups.map((group) => (
    <div>
      <strong>{group}</strong>
      {guides
        .filter((g) => g.group === group)
        .map((g) => (
          <a href={link(g.slug)} aria-current={guide === g ? "page" : undefined}>
            {g.title}
          </a>
        ))}
    </div>
  ));
  return (
    <div class="bt-doc">
      <nav aria-label="All guides">{sidebar}</nav>
      <article>
        <details>
          <summary>{icon("book")} Browse guides</summary>
          {sidebar}
        </details>
        <a href={link("docs")}>Documentation</a> / {guide.group}
        <h1>{guide.title}</h1>
        <p class="bt-summary">{guide.summary}</p>
        {["installation", "quickstart"].includes(guide.slug) ? (
          <div class="bt-actions">
            <a href={link("downloads")}>{icon("download")} Downloads</a>
            <a href={link(guide.slug === "quickstart" ? "installation" : "quickstart")}>
              {guide.slug === "quickstart" ? "Installation guide" : "Quick start"} {icon("arrow", 16)}
            </a>
          </div>
        ) : null}
        {guide.sections.map((s) => (
          <section id={anchor(s.title)}>
            <h2>{s.title}</h2>
            {s.blocks.map((block) => {
              if (typeof block === "string")
                return <p>{block.split("`").map((part, k) => (k % 2 ? <code>{part}</code> : part))}</p>;
              if ("note" in block) return <p class="bt-note">{block.note}</p>;
              if ("table" in block)
                return (
                  <div class="bt-table">
                    <table>
                      <thead>
                        <tr>
                          {block.table[0].map((cell) => (
                            <th scope="col">{cell}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {block.table.slice(1).map((row) => (
                          <tr>
                            {row.map((cell) => (
                              <td>{cell}</td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                );
              return (
                <div class="bt-snippet">
                  <pre>
                    <code>{block.code}</code>
                  </pre>
                  {copyButton()}
                </div>
              );
            })}
          </section>
        ))}
        <div class="bt-next">
          {i > 0 ? <a href={link(guides[i - 1].slug)}>← {guides[i - 1].title}</a> : null}
          {i < guides.length - 1 ? <a href={link(guides[i + 1].slug)}>{guides[i + 1].title} →</a> : null}
        </div>
      </article>
      <aside>
        <strong>On this page</strong>
        {guide.sections.map((s) => (
          <a href={"#" + anchor(s.title)}>{s.title}</a>
        ))}
      </aside>
    </div>
  );
}

function keywords(g: Guide) {
  const words =
    JSON.stringify(g.sections)
      .toLowerCase()
      .match(/[a-z0-9._-]+/g) ?? [];
  return [...new Set(words)].join(" ");
}

export function renderPage(slug: string, ctx?: ViewRenderContext) {
  const link: Link = (target) => pathFor(target, ctx);
  const dashboard = ctx?.route({ viewId: "better-tunnels.dashboard" })?.uiPath;
  const guide = guides.find((g) => g.slug === slug);
  const active = guide && slug !== "cli" ? "docs" : slug;
  return (
    <div class="bt-site">
      <style>{css(styles)}</style>
      <header>
        <div class="bt-wrap">
          {brand(link("landing"))}
          <nav id="bt-nav" aria-label="Main">
            {Object.entries({
              landing: "Overview",
              docs: "Documentation",
              cli: "CLI reference",
              downloads: "Downloads"
            }).map(([id, title]) => (
              <a href={link(id)} aria-current={active === id ? "page" : undefined}>
                {title}
              </a>
            ))}
          </nav>
          <div class="bt-tools">
            <button type="button" aria-label="Search documentation" data-search="">
              {icon("search", 21)}
              <kbd>/</kbd>
            </button>
            <a href={repository} aria-label="GitHub">
              {icon("github", 23)} <span>GitHub</span> {icon("external", 14)}
            </a>
            <button
              type="button"
              class="bt-menu"
              aria-label="Toggle navigation"
              aria-controls="bt-nav"
              aria-expanded="false"
            >
              {icon("menu", 23)}
            </button>
          </div>
        </div>
      </header>
      <main class="bt-wrap">
        {slug === "landing"
          ? home(link)
          : slug === "downloads"
            ? downloadPage(link)
            : guide
              ? guidePage(guide, link)
              : docs(link)}
      </main>
      <footer>
        <div class="bt-wrap">
          {brand(link("landing"))}
          <a href={link("docs")}>Documentation</a>
          <a href={link("troubleshooting")}>Troubleshooting</a>
          <a href={repository + "/releases"}>Releases {icon("external", 15)}</a>
          {dashboard ? <a href={dashboard}>Dashboard</a> : null}
        </div>
      </footer>
      <dialog aria-label="Search documentation">
        <form method="dialog">
          {icon("search", 21)}
          <input type="search" placeholder="Search documentation" aria-label="Search documentation" />
          <button aria-label="Close search">{icon("close", 22)}</button>
        </form>
        <div class="bt-results">
          {guides.map((g) => (
            <a href={link(g.slug)} data-keywords={keywords(g)}>
              <strong>{g.title}</strong>
              <span>{g.summary}</span>
            </a>
          ))}
          <p hidden>No matching guides. Try “http”, “profile” or “port”.</p>
        </div>
      </dialog>
      <script>{js(setupSite)}</script>
    </div>
  );
}
function setupSite() {
  const root = document.querySelector<HTMLElement>(".bt-site")!;
  if (root.dataset.ready) return;
  root.dataset.ready = "true";
  const dialog = root.querySelector("dialog")!;
  const input = dialog.querySelector("input")!;
  root.querySelector("[data-search]")!.addEventListener("click", () => {
    dialog.showModal();
    input.select();
  });
  // BetterPortal can swap this page without replacing the document.
  if (!document.documentElement.dataset.btShortcut) {
    document.documentElement.dataset.btShortcut = "true";
    document.addEventListener("keydown", (e) => {
      const trigger = document.querySelector<HTMLButtonElement>(".bt-site [data-search]");
      if (
        trigger &&
        e.key === "/" &&
        !e.ctrlKey &&
        !e.metaKey &&
        !(e.target as Element).closest("input,textarea,[contenteditable],dialog")
      ) {
        e.preventDefault();
        trigger.click();
      }
    });
  }
  input.addEventListener("input", () => {
    const terms = input.value.toLowerCase().trim().split(/\s+/);
    const results = [...dialog.querySelectorAll("a")];
    for (const result of results) {
      const index = (result.textContent + " " + result.dataset.keywords).toLowerCase();
      result.hidden = !terms.every((term) => index.includes(term));
    }
    dialog.querySelector("p")!.hidden = results.some((a) => !a.hidden);
  });
  input.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      dialog.querySelector<HTMLAnchorElement>("a:not([hidden])")?.click();
    }
  });
  dialog.addEventListener("click", (e) => {
    if (e.target === dialog || (e.target as Element).closest("a")) dialog.close();
  });
  const menu = root.querySelector(".bt-menu")!;
  menu.addEventListener("click", () => {
    menu.setAttribute("aria-expanded", String(root.classList.toggle("bt-open")));
  });
  root.querySelectorAll<HTMLButtonElement>("[data-example]").forEach((button) =>
    button.addEventListener("click", () => {
      root
        .querySelectorAll("[data-example]")
        .forEach((item) => item.setAttribute("aria-pressed", String(item === button)));
      root
        .querySelectorAll<HTMLElement>("[data-panel]")
        .forEach((panel) => (panel.hidden = panel.dataset.panel !== button.dataset.example));
    })
  );
  root.querySelectorAll<HTMLButtonElement>(".bt-copy").forEach((button) =>
    button.addEventListener("click", async () => {
      const label = button.querySelector("span")!;
      const code = button.parentElement!.querySelector("code")!;
      try {
        await navigator.clipboard.writeText(code.textContent || "");
        label.textContent = "Copied!";
        button.classList.add("bt-done");
      } catch {
        const range = document.createRange();
        range.selectNodeContents(code);
        window.getSelection()?.removeAllRanges();
        window.getSelection()?.addRange(range);
        label.textContent = "Selected";
        button.classList.add("bt-done");
      }
      setTimeout(() => {
        label.textContent = "Copy";
        button.classList.remove("bt-done");
      }, 1800);
    })
  );
}
