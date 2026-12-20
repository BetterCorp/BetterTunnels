export const repository = "https://github.com/BetterCorp/BetterTunnels";
export const release = repository + "/releases/latest/download";
export const downloads = ["macOS", "Windows", "Linux"].flatMap((os) =>
  ["arm64", "amd64"].map((arch) => ({
    os,
    arch,
    artifact: `btunnel-${os === "macOS" ? "darwin" : os.toLowerCase()}-${arch}${os === "Windows" ? ".exe" : ""}`
  }))
);

type Block = string | { code: string } | { note: string } | { table: string[][] };
export interface Guide {
  slug: string;
  group: string;
  title: string;
  summary: string;
  sections: { title: string; blocks: Block[] }[];
}

const section = (title: string, ...blocks: Block[]) => ({ title, blocks });
const code = (code: string) => ({ code });
const note = (note: string) => ({ note });
const config = (...tunnels: object[]) => code(JSON.stringify({ tunnels }, null, 2));

export const guides: Guide[] = [
  {
    slug: "quickstart",
    group: "Start here",
    title: "Quick start",
    summary:
      "Share a local web app with someone on another network. You can try your first tunnel without an account.",
    sections: [
      section(
        "Install the CLI",
        "Choose your operating system and processor on the Downloads page. Follow the install guide to put `btunnel` on your PATH, then check the version in a new terminal.",
        code("btunnel version")
      ),
      section(
        "Start your app",
        "Start your usual HTTP development server and open `http://127.0.0.1:3000` locally. If your app uses another port, substitute that number in the next command.",
        "No app handy? In a directory containing a public `index.html`, run `btunnel host .` instead and skip to sharing."
      ),
      section(
        "Open a tunnel",
        "Keep the server running. In a second terminal, run",
        code("btunnel http 3000"),
        "Wait for `Tunnel active`. Check that `Local` points to your app. The CLI prints the HTTPS address under `Public`, the expiry under `TTL` and the visitor check under `Visitor auth`."
      ),
      section(
        "Share and stop",
        "Send the complete Public URL to your reviewer. Ask them to open it in a browser, confirm the expected tunnel and check the page. Watch the terminal for the request path, status and timing.",
        note(
          "Anyone with the URL can reach the visitor check. Use test data and keep private routes behind your app’s own sign-in. Temporary hostnames can include your public IP and port."
        ),
        "Press `Ctrl+C` in the tunnel terminal when you finish. An app you started separately keeps running. Use the new Public URL each time you restart."
      )
    ]
  },
  {
    slug: "installation",
    group: "Start here",
    title: "Installation",
    summary:
      "The release CLI is a single executable. You don’t need Go, Node.js or a running BetterTunnels server on your machine.",
    sections: [
      section(
        "Choose a binary",
        "Download the matching file and `SHA256SUMS` from the same release. On macOS or Linux, run `uname -m`. Choose arm64 for arm64 or aarch64, and amd64 for x86_64. On Windows, check System type in Settings → System → About.",
        "Run the following examples from the download folder. Change the filename to match your build. Compare the digest with the line ending in that filename in SHA256SUMS before installing."
      ),
      section(
        "macOS",
        "This example uses Apple silicon. On Intel, replace `arm64` with `amd64`.",
        code("shasum -a 256 btunnel-darwin-arm64"),
        code(
          'mkdir -p "$HOME/.local/bin"\ninstall -m 755 btunnel-darwin-arm64 "$HOME/.local/bin/btunnel"\nexport PATH="$HOME/.local/bin:$PATH"\nbtunnel version'
        )
      ),
      section(
        "Linux",
        "This example uses x86-64. On ARM, replace `amd64` with `arm64`.",
        code("sha256sum btunnel-linux-amd64"),
        code(
          'mkdir -p "$HOME/.local/bin"\ninstall -m 755 btunnel-linux-amd64 "$HOME/.local/bin/btunnel"\nexport PATH="$HOME/.local/bin:$PATH"\nbtunnel version'
        ),
        "On either Unix platform, add the export line to your shell startup file, such as `~/.zshrc` or `~/.bashrc`, to keep the command available in new terminals."
      ),
      section(
        "Windows",
        "Use PowerShell. On Windows on ARM, replace `amd64` with `arm64`.",
        code("Get-FileHash .\\btunnel-windows-amd64.exe -Algorithm SHA256"),
        code(
          '$bin = "$HOME\\bin"\nNew-Item -ItemType Directory -Force $bin | Out-Null\nCopy-Item .\\btunnel-windows-amd64.exe "$bin\\btunnel.exe"\n$env:Path = "$bin;$env:Path"\nbtunnel version'
        ),
        "For future sessions, add the full path of the bin folder under your home directory to your user Path in Environment Variables."
      ),
      section(
        "Update or remove",
        "Run `btunnel update` to download and verify the latest release. To pin a release, supply its tag. Restart the CLI after updating.",
        code("btunnel update v1.0.52"),
        "To uninstall, stop your tunnels, run `btunnel logout`, remove the installed executable and undo any PATH edits you made for it."
      )
    ]
  },
  {
    slug: "how-it-works",
    group: "Start here",
    title: "How tunnels work",
    summary: "Follow a request from a reviewer’s browser to a local process and back.",
    sections: [
      section(
        "The CLI connects out",
        "Start an HTTP listener on your computer. When you run `btunnel http 3000`, the CLI connects to the BetterTunnels client service over a secure WebSocket. The service assigns a public hostname and reports it in the terminal. Your router can keep inbound ports closed."
      ),
      section(
        "A reviewer opens the link",
        "The public proxy checks the hostname and visitor policy. After any verification, the proxy forwards the request through the client connection. The CLI makes an HTTP request to your chosen host and port and sends the response back. Keep the CLI and the local server running.",
        "The app remains on your computer. The public service handles the HTTP traffic, including request and response data. Use a development build with sample data."
      ),
      section(
        "Read a request log",
        "The terminal shows the request method, path and status when timing data arrives. Use the timing fields to distinguish a slow local response from time spent in transit.",
        {
          table: [
            ["Field", "What it measures"],
            ["total", "Time for the proxy to handle the request."],
            ["tunnel", "Round trip from the client service through the CLI."],
            ["origin", "Time the CLI spent requesting the local app."],
            ["cli", "Additional processing in the CLI."],
            ["server", "Internal service time reported by the proxy."]
          ]
        },
        "These measurements overlap. Compare them across requests instead of adding them together."
      ),
      section(
        "Reconnect or stop",
        "The CLI monitors its connection and retries transient failures. A tunnel cannot forward requests while disconnected. After a reconnect, check the Public URL and TTL again. To end the session, press Ctrl+C in the terminal running btunnel."
      )
    ]
  },
  {
    slug: "http",
    group: "Guides",
    title: "HTTP and WebSockets",
    summary:
      "Connect a public HTTPS address to an existing HTTP server. The CLI opens an outbound WebSocket to BetterTunnels.",
    sections: [
      section(
        "Choose a target",
        "A port alone targets `127.0.0.1`. To reach another interface, pass a host and port together. Pick one of these commands.",
        code("btunnel http 8080"),
        code("btunnel http devbox.local:8080"),
        "Use a plain HTTP listener at the target. Leave out the scheme and path. The public side uses HTTPS. A visit to `/demo?lang=en` reaches the same path and query on the local server."
      ),
      section(
        "Handle host checks",
        "If the dev server rejects an unfamiliar host, add the exact Public hostname to its allowed hosts or set `host_header` in your project file. This example sends a local Host header for HTTP requests.",
        config({ port: 3000, host_header: "localhost:3000" }),
        "Save as `.bettertunnel.json` and run `btunnel up`. Set the public origin in your app if it generates absolute links back to localhost."
      ),
      section(
        "Use WebSockets",
        "Visit the HTTPS page first to finish any visitor check. Connect to `wss://` on the same public host and your app’s socket path. The CLI connects to the target using `ws://`. For live reload, configure your dev client to use the public host and port 443.",
        "The CLI passes the socket path and requested subprotocol. Don’t rely on custom handshake headers or browser cookies reaching the local socket server."
      ),
      section(
        "Test a callback",
        "Append your callback path to the printed URL. A browser can complete visitor verification. Most unattended webhook senders cannot. Check the effective validation mode before using automated clients and verify incoming events in your application."
      )
    ]
  },
  {
    slug: "hosting",
    group: "Guides",
    title: "Static files and dev servers",
    summary: "Preview a built site from disk or launch a local command alongside its tunnel.",
    sections: [
      section(
        "Serve a directory",
        "Build the site first. From the project root, point the built-in loopback server at the output directory. It picks a free port and prints it beside `Static`.",
        code("btunnel host ./dist"),
        "A directory request looks for `index.html`. Missing files return 404. There is no automatic fallback for single-page app routes.",
        note(
          "Check everything in the output directory, including hidden files and symlinks. Share only files intended for visitors."
        )
      ),
      section(
        "Choose a fixed port",
        code("btunnel host ./dist --port 4173"),
        "Use the same free port on each run for repeatable local tests. A fixed port also helps keep the URL consistent on accounts with stable subdomains."
      ),
      section(
        "Run a development command",
        "For a Vite project with an npm dev script, pass the same port to the tunnel and to Vite. The first flag tells btunnel where to connect. Everything after the command name goes to the local shell.",
        code("btunnel host --dev --port 5173 npm run dev -- --port 5173 --strictPort"),
        "Wait for the development server to start before opening the link. The tunnel command ends when the dev command exits. Use a project file with a health check if the app needs time to warm up."
      )
    ]
  },
  {
    slug: "projects",
    group: "Guides",
    title: "Multiple services",
    summary: "Start several tunnels together from a single .bettertunnel.json file in your working directory.",
    sections: [
      section(
        "Describe your project",
        "This example starts a frontend from the web directory, waits for an existing API on port 8080 and serves built documentation. Adapt the commands and paths to your project. The prefixes trigger browser login if needed.",
        config(
          {
            name: "Frontend",
            prefix: "web",
            port: 5173,
            run: "npm run dev -- --port 5173 --strictPort",
            cwd: "./web",
            ready_timeout: 60
          },
          { prefix: "api", port: 8080, health: "/health" },
          { prefix: "docs", dir: "./docs/dist", port: 4173 }
        ),
        note(
          "Read project files before running them. The run field executes a local shell command with your user permissions."
        )
      ),
      section(
        "Launch all services",
        code("btunnel up"),
        "Each service gets its own URL. Match each Local address to its Public address in the output. Use the public API origin in your frontend and allow the public frontend origin in your API if needed."
      ),
      section(
        "Select one service",
        code("btunnel up web"),
        "Selection uses the exact `prefix`. A missing or duplicate match stops startup. The `name` field labels logs only."
      ),
      section(
        "Split terminal windows",
        code("btunnel up --proc"),
        "Use this for at least two entries in a desktop session. Windows uses cmd, macOS uses Terminal and Linux uses `$TERMINAL` or `x-terminal-emulator` with the -e option. Keep the supervisor open. Press Ctrl+C there to close the group."
      ),
      section(
        "Wait for readiness",
        "With `run`, the CLI waits for a TCP connection unless you set `health`. With a health path, it polls HTTP GET until the result is below 400. The default timeout is 30 seconds per service. Without either field the tunnel starts immediately.",
        "A readiness timeout or a managed command exiting stops the group in a shared terminal. Fix the failing entry and start again. Stop separately launched servers yourself."
      )
    ]
  },
  {
    slug: "accounts",
    group: "Guides",
    title: "Login and profiles",
    summary: "Sign in with BetterPortal to use project prefixes and sync your defaults across devices.",
    sections: [
      section(
        "Connect a device",
        code("btunnel login"),
        "Complete the BetterPortal sign-in in your browser. If it doesn’t open, use the URL printed in your terminal. Keep the terminal open until approval finishes. Only approve requests you started.",
        "Run `btunnel status` to check the server, identity, token expiry, package and limits. Tunnel commands can reopen sign-in when a device needs approval again, including after a network change."
      ),
      section(
        "Set account defaults",
        code("btunnel profile\nbtunnel profile set validation ip\nbtunnel profile set ttl 48\nbtunnel profile"),
        "The example requests IP validation and 48 hours for new tunnels. Check the effective values against your package. Use `btunnel profile set validation cookie` to restore cookie validation. You can also save both defaults in the BetterPortal profile form.",
        "Restart a tunnel to apply changed defaults. If a project sets validation explicitly, remove that field to inherit the account setting."
      ),
      section(
        "Keep a stable address",
        "Junior and Senior accounts get a short key based on the tenant, user, target host and port. Keep all four and the optional prefix the same across runs. Changing `localhost` to `127.0.0.1` or letting a directory choose a random port can change the URL."
      ),
      section(
        "Disconnect this device",
        code("btunnel logout"),
        "This clears the saved local device token in `BetterTunnels/config.json` under the operating system’s user configuration directory. Stop running tunnels separately. Keep this file and login URLs private."
      )
    ]
  },
  {
    slug: "verification",
    group: "Guides",
    title: "Visitor verification",
    summary: "Understand what a reviewer sees when opening a tunnel and choose the check for your project.",
    sections: [
      section(
        "Open a preview",
        "Check the exact URL with the sender. If you expected the preview, complete the challenge if prompted and select “I expected this tunnel”. You’ll return to the requested page. Close unexpected previews.",
        note(
          "A visitor check is a warning about a development site. It does not restrict access to invited people. Protect sensitive content in the app itself."
        )
      ),
      section(
        "Cookie validation",
        "Anonymous tunnels use cookies. A browser that completes the check can return with the same network address and user agent during the one-hour verification window. Allow cookies and redirects for the preview.",
        code("btunnel http 3000 --validation cookie")
      ),
      section(
        "IP and user agent",
        "Sign in to request IP validation. After the initial check the service remembers the visitor’s IP and browser user agent for this tunnel for up to an hour. This helps when embedded pages cannot keep cookies. Switching networks or browsers may prompt again.",
        code("btunnel http 3000 --validation ip"),
        "Your own connection may skip the page because the service recognizes the creator’s public IP. Test the visitor experience from another network."
      ),
      section(
        "No validation",
        "Senior tunnels always skip the visitor check, including when a project requests cookie or IP validation. Only Senior accounts can save `none` in the profile. The HTTP flag and project file accept only `cookie` and `ip`."
      )
    ]
  },
  {
    slug: "dashboard",
    group: "Guides",
    title: "Dashboard and sessions",
    summary: "Inspect traffic in BetterPortal when your account has access to the management views.",
    sections: [
      section(
        "Read live activity",
        "Open Tunnel Dashboard in your BetterPortal app. The panel refreshes every five seconds. Use the summary to check active tunnels, total requests, average response time and bytes transferred in each direction.",
        "Match an active domain to the CLI’s Public URL. Check its target, visitor mode and expiry before sending the link. Compare response timings with the local app’s logs if requests are slow."
      ),
      section(
        "Find a previous session",
        "Open View session history to see the 50 most recent tunnels. Compare the target, creation time, status and byte counters. A historical entry can remain after a connection closes."
      ),
      section(
        "Manage access",
        "The dashboard and sessions views require read permission. An administrator with Tunnel Users update access can change a user’s package within the tenant. After a package change, check `btunnel profile` and restart the tunnel to see the effective settings."
      )
    ]
  },
  {
    slug: "cli",
    group: "Reference",
    title: "CLI reference",
    summary:
      "All public commands for the btunnel release binary. Angle brackets mark required values and square brackets mark optional arguments.",
    sections: [
      section(
        "http",
        code("btunnel http <port|host:port> [--validation cookie|ip]"),
        "Forward requests to a running HTTP service. Put the validation flag after the target. The host defaults to 127.0.0.1. IP validation requires login."
      ),
      section(
        "host",
        code("btunnel host <dir> [--port <port>]\nbtunnel host --dev --port <port> <command...>"),
        "Serve static files on a free or specified port, or start a shell command that listens on the given port. Put --dev first for command mode."
      ),
      section(
        "up",
        code("btunnel up [prefix] [--proc]"),
        "Read `.bettertunnel.json` from the current directory. Supply a unique prefix to run one entry. Use --proc with multiple entries to supervise separate windows."
      ),
      section(
        "login and logout",
        code("btunnel login\nbtunnel logout"),
        "Approve a device in the browser or clear the local token. These commands apply to this device."
      ),
      section(
        "status and profile",
        code(
          "btunnel status\nbtunnel profile\nbtunnel profile set validation cookie|ip|none\nbtunnel profile set ttl 1..168"
        ),
        "Status checks connectivity and device access. Profile reads or updates synced defaults. Supply one mode or a whole number of hours. The package determines which settings take effect."
      ),
      section(
        "version and update",
        code("btunnel version\nbtunnel update [version]"),
        "Print the local build or install a release. Omit the argument for the latest version. The updater checks the downloaded binary against SHA256SUMS."
      ),
      section("help", code("btunnel help"), "Use `-h` or `--help` for the same command list and examples."),
      section(
        "Environment",
        "The CLI reads `.env` from the current directory. Nonempty process variables win. Use `BETTER_TUNNELS_SERVER` only with a trusted server. It sets the WebSocket origin and the corresponding HTTP API origin for login and profile operations.",
        code("BETTER_TUNNELS_SERVER=wss://connect.tunnels.betterportal.dev")
      )
    ]
  },
  {
    slug: "configuration",
    group: "Reference",
    title: "Configuration file",
    summary:
      "Project settings live in .bettertunnel.json. The top-level tunnels array must contain at least one entry.",
    sections: [
      section(
        "Minimal file",
        config({ port: 3000 }),
        "Save in the directory where you run `btunnel up`. Use JSON with double quotes and no comments. An entry without a prefix or IP override works anonymously when logged out."
      ),
      section("Target and URL", {
        table: [
          ["Field", "Type", "Behavior"],
          ["host", "string", "Target hostname or IPv4 address. Defaults to 127.0.0.1."],
          ["port", "integer", "Target port. Required unless dir is set. Use 1–65535."],
          [
            "prefix",
            "string",
            "Signed-in URL prefix and selector for up. Use a short, unique lowercase DNS label."
          ],
          ["name", "string", "Local log label. Defaults to the directory or host and port."],
          ["validation", "string", "cookie or ip. Omit for account defaults. Package rules still apply."],
          ["host_header", "string", "Override the Host header for HTTP requests sent to the app."]
        ]
      }),
      section("Process and readiness", {
        table: [
          ["Field", "Type", "Behavior"],
          ["run", "string", "Shell command to start before connecting. Cannot be combined with dir."],
          ["cwd", "string", "Working directory for run. Requires run."],
          ["dir", "string", "Static output folder. Uses loopback and optionally a fixed port."],
          ["health", "string", "HTTP readiness path such as /health. Use a path on the target, not a full URL."],
          ["ready_timeout", "integer", "Seconds to wait for readiness. Defaults to 30."]
        ]
      }),
      section(
        "Example with a health check",
        config({
          name: "Site",
          prefix: "site",
          host: "127.0.0.1",
          port: 3000,
          host_header: "localhost:3000",
          validation: "cookie",
          run: "npm start",
          cwd: "./app",
          health: "/health",
          ready_timeout: 45
        }),
        "Make sure the start script listens on port 3000 and the health endpoint responds successfully. Run `btunnel up site` from the directory containing the file."
      )
    ]
  },
  {
    slug: "limits",
    group: "Reference",
    title: "Packages and limits",
    summary:
      "The server applies account rules when it opens a tunnel. Check btunnel status and btunnel profile for your effective settings.",
    sections: [
      section(
        "Tunnel lifetime",
        {
          table: [
            ["Package", "Lifetime", "URL", "Visitor check"],
            ["Anonymous", "6 hours", "Generated prefix, port and IP", "Cookie"],
            ["Authed", "24 hours", "Prefix, port and IP", "Cookie or IP"],
            ["Junior", "1–168 hours", "Stable short key", "Cookie or IP"],
            ["Senior", "No expiry", "Stable short key", "None"]
          ]
        },
        "Signed-in accounts can use custom prefixes. Anonymous sessions receive a generated prefix. Stable URLs still need an active CLI connection and a running local service."
      ),
      section(
        "HTTP requests",
        {
          table: [
            ["Session", "Total timeout", "Idle timeout"],
            ["Anonymous", "60 seconds", "30 seconds"],
            ["Signed in", "300 seconds", "60 seconds"]
          ]
        },
        "The total timer covers a request. The idle timer limits gaps in activity. The proxy defaults to 32 KiB of request headers and a 2 MiB request body. Operators can change those size limits."
      ),
      section(
        "Cookies and headers",
        "The proxy removes the incoming Cookie header before forwarding an HTTP request to your app. Test flows that rely on browser sessions carefully. The forwarded host and protocol describe the public request."
      )
    ]
  },
  {
    slug: "development",
    group: "Reference",
    title: "Build from source",
    summary:
      "Work on the Go CLI, preview the public site, or build the three server plugins from a repository checkout.",
    sections: [
      section(
        "Build the CLI",
        "Use Go 1.26 and run these commands from the repository root. On Windows, name the output btunnel.exe.",
        code("cd cli\ngo test ./...\ngo build -o btunnel .\n./btunnel help"),
        "Run the following sections from the repository root in another terminal."
      ),
      section(
        "Preview the website",
        "Use Node.js 24 and npm. The standalone preview serves the public pages without a database or BetterPortal instance.",
        code("npm ci\nnpm run site:preview"),
        "Open `http://127.0.0.1:4173`. Run `npm run site:build` after edits to regenerate `dist/site`. The output is a static site for a host that serves directory index files at the domain root."
      ),
      section(
        "Build the server plugins",
        "Install dependencies with `npm ci`. Set `DATABASE_URL` in your local environment for Prisma generation, using a dedicated development database. The build generates the BetterPortal registry and Prisma client before running the tests.",
        code("npm run check"),
        "For runtime testing, configure BSB to load the plugins with the same PostgreSQL 18 database connection string. Initialization applies pending migrations. The Compose database is internal to the Compose network by default. A host process needs a separately reachable database.",
        code("npm run dev")
      ),
      section(
        "Service roles",
        {
          table: [
            ["Plugin", "Default port", "Responsibility"],
            [
              "service-tunnels-proxy",
              "8080",
              "Public HTTP requests, visitor verification and WebSocket upgrades."
            ],
            ["service-tunnels-client", "8081", "CLI connections, login and account API."],
            ["service-tunnels-admin", "8083", "BetterPortal pages, CLI approval and management views."]
          ]
        },
        "An end-to-end deployment also needs matching public and wildcard DNS, TLS, a verification host, a connect host, a configured BetterPortal auth app and a shared verification secret. The repository’s Caddyfile shows the host routing. Keep development services isolated while configuring them."
      )
    ]
  },
  {
    slug: "troubleshooting",
    group: "Support",
    title: "Troubleshooting",
    summary: "Start with the local app, then check the CLI connection and finally the public URL.",
    sections: [
      section(
        "Command not found",
        "Check `command -v btunnel` on macOS or Linux, or `Get-Command btunnel` in PowerShell. Verify the filename, executable permission and PATH. Reopen the terminal after changing your shell configuration."
      ),
      section(
        "Server unavailable or reconnecting",
        code("btunnel status"),
        "Check your network and any override in `.env`. The client needs outbound HTTPS and WebSocket access to the connect host. After a disconnect, wait for Tunnel active and compare the Public address before sharing again."
      ),
      section(
        "Login expired",
        "Run `btunnel login` again and use the fresh URL. Keep the terminal open while you approve it. A changed network can trigger another sign-in. Confirm the authenticated status before retrying."
      ),
      section(
        "Connection refused or invalid host",
        code("curl -i http://127.0.0.1:3000/"),
        "Replace the port with the Local port. If this fails, start the app or correct the target. If only the public link fails, check your app’s allowed hosts and the project’s host_header. For HTTPS-only local servers enable an HTTP development listener."
      ),
      section(
        "Verification repeats or a socket gets 403",
        "Open the HTTPS page in the same browser first. Allow cookies and redirects, keep the same network and complete the visitor check. For embedded previews, try IP validation on a supported account."
      ),
      section(
        "404, 413 or 431",
        "Check for an index.html in the directory you shared and confirm the exact path. For a 413, reduce the request body. For a 431, reduce the request headers. Check the proxy size limits before retrying."
      ),
      section(
        "Service not ready",
        "Run the command in its configured working directory. Check for an occupied port or a health path returning 400 or higher. Increase ready_timeout for a slow build. If --proc fails on a headless machine, run `btunnel up` in one terminal."
      ),
      section(
        "Collect a useful report",
        "Record the CLI and server versions, platform, command shape, HTTP status and timings. Remove device tokens, sign-in links, private hostnames, public IPs and request data before sharing a report."
      )
    ]
  }
];
