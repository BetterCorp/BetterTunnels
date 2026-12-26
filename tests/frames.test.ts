import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { WebSocketServer } from "ws";
import { ClientFrameSchema } from "../src/plugins/service-tunnels-client/schemas.js";

const ready = {
  type: "tunnel.ready", publicUrl: "https://sample.example.test", subdomain: "sample",
  serverVersion: "1.0.55", validation: "cookie"
};
const request = {
  type: "request.start", requestId: "test", method: "POST", path: "/echo?q=1",
  headers: { "x-example": "ok" }, webStartedAt: 10, clientApiSentAt: 12
};

test("frame parsing preserves wire fields and strips only unknown keys", () => {
  for (const frame of [
    ready, { ...ready, expiresAt: "2030-01-01T00:00:00Z" }, request, { ...request, body: "eA==" },
    { type: "response.start", status: 200 }, { type: "ws.toOrigin", frameType: "msg" },
    { type: "future.control" }
  ]) {
    assert.deepEqual(ClientFrameSchema.parse({ ...frame, extra: true }), frame);
    assert.deepEqual(ClientFrameSchema.parse(frame, { unknownKeys: "reject" }), frame);
  }
  for (const invalid of [
    { type: "" }, { ...ready, publicUrl: 1 }, { ...ready, expiresAt: null },
    { ...request, method: 1 }, { ...request, headers: { invalid: 1 } }, { ...request, clientApiSentAt: "12" }
  ]) assert.throws(() => ClientFrameSchema.parse(invalid));
});

test("CLI forwards a parsed 64 KiB POST and closes on an incomplete request", { timeout: 20000 }, async t => {
  const payload = Buffer.alloc(65536, 0xab);
  const received: unknown[] = [];
  const origin = createServer(async (req, res) => {
    const chunks: Buffer[] = [];
    for await (const chunk of req) chunks.push(chunk);
    received.push([req.method, req.url, req.headers["x-example"], Buffer.concat(chunks).equals(payload)]);
    res.writeHead(204).end();
  });
  const server = new WebSocketServer({ host: "127.0.0.1", port: 0 });
  t.after(() => {
    for (const client of server.clients) client.terminate();
    server.close();
    origin.close();
    origin.closeAllConnections();
  });
  await Promise.all([once(server, "listening"), once(origin.listen(0, "127.0.0.1"), "listening")]);

  const url = `ws://127.0.0.1:${(server.address() as AddressInfo).port}`;
  const cli = fileURLToPath(new URL("../lib/cli.js", import.meta.url));
  const child = spawn(process.execPath, [cli, "http", String((origin.address() as AddressInfo).port)], {
    env: { BETTER_TUNNELS_SERVER: url }
  });
  t.after(() => { child.kill(); });
  const exited = once(child, "close");
  let output = "";
  child.stdout.on("data", chunk => { output += chunk; });
  const [ws] = await once(server, "connection");
  const closed = once(ws, "close");
  const replies: string[] = [];
  ws.on("message", (data: Buffer) => {
    const frame = JSON.parse(data.toString());
    replies.push(frame.type);
    if (frame.type === "response.end") ws.send(JSON.stringify({ ...request, method: undefined }));
  });
  ws.send(JSON.stringify(ready));
  ws.send(JSON.stringify({ type: "future.control" }));
  ws.send(JSON.stringify({ ...request, body: payload.toString("base64"), extra: true }));
  assert.equal((await closed)[0], 1002);
  assert.equal((await exited)[0], 0);
  assert.deepEqual(replies, ["response.start", "response.end"]);
  assert.deepEqual(received, [["POST", request.path, "ok", true]]);
  assert.ok(output.includes(ready.publicUrl));
  assert.match(output, /TTL:\s+unlimited/);
});
