import { expect, test } from "vitest";
import { EndpointRouter } from "../src/http/endpoint.js";
import { registerAgents } from "../src/http/routes/agents.js";
import { registerSessions } from "../src/http/routes/sessions.js";
import { registerThreads } from "../src/http/routes/threads.js";
import { registerRecords } from "../src/http/routes/records.js";
import { registerState } from "../src/http/routes/state.js";
import { ThreadStateHub } from "../src/runtime/thread-state-hub.js";
import { openapiDocument } from "../src/http/openapi.js";

test("route inventory covers the reviewed public SDK runtime surface", () => {
  const app = new EndpointRouter();
  const unused = (): never => { throw Error("Registration must not read runtimes"); };
  registerAgents(app, unused, new ThreadStateHub()); registerSessions(app, unused, unused);
  registerThreads(app, unused, unused); registerRecords(app, unused);
  registerState(app, unused, unused, new ThreadStateHub());
  const a = "/api/agents/:agentId";
  const SESSION_PATH = a + "/sessions/:sessionId";
  const THREAD_PATH = SESSION_PATH + "/threads/:threadId";
  const expected = [
    "GET /api/agents", `GET ${a}`, `GET ${a}/tools`, ...["generate", "stream", "resume", "signals", "streams/:streamId/abort"].map(path => `POST ${a}/${path}`),
    `GET ${a}/sessions`, `POST ${a}/sessions`, `GET ${SESSION_PATH}`,
    ...["close", "follow-up", "resume", "recover", "abort", "threads"].map(path => `POST ${SESSION_PATH}/${path}`),
    ...["model", "model/effort", "thread"].map(path => `PUT ${SESSION_PATH}/${path}`),
    ...["queue", "model", "models", "threads", "state", "state/stream"].map(path => `GET ${SESSION_PATH}/${path}`),
    `GET ${THREAD_PATH}`, `PATCH ${THREAD_PATH}`, `DELETE ${THREAD_PATH}`, `POST ${THREAD_PATH}/fork`,
    ...["snapshot", "history", "checkpoints", "checkpoints/:checkpointId", "streams", "streams/:streamId", "turns", "model-attempts", "tool-executions", "interrupts", "interrupts/:interruptId"].map(path => `GET ${THREAD_PATH}/${path}`),
    `POST ${a}/records/:namespace`, `GET ${a}/records/:namespace`, `GET ${a}/records/:namespace/:recordId`,
  ];
  expect(app.routes.map(route => `${route.method} ${route.path}`).sort()).toEqual(expected.sort());
  const document = openapiDocument(app.routes, "/tessar");
  const documented = Object.entries(document.paths).flatMap(([path, methods]) => Object.keys(methods)
    .map(method => `${method.toUpperCase()} ${path.replace(/^\/tessar/, "").replace(/\{([^}]+)\}/g, ":$1")}`));
  expect(documented.sort()).toEqual(expected.sort());
  const signals = document.paths["/tessar/api/agents/{agentId}/signals"]!.post as { responses: Record<string, unknown> };
  expect(signals.responses["204"]).toEqual({ description: "No content" });
  expect(signals.responses["413"]).toMatchObject({ description: "Request body too large" });
  expect(signals.responses["429"]).toMatchObject({ description: "Pending input capacity exceeded" });
  const rename = document.paths["/tessar/api/agents/{agentId}/sessions/{sessionId}/threads/{threadId}"]!.patch as {
    requestBody: { content: { "application/json": { schema: { required: string[] } } } };
  };
  expect(rename.requestBody.content["application/json"].schema.required).toEqual(["title"]);
  const records = document.paths["/tessar/api/agents/{agentId}/records/{namespace}"]!.post as {
    requestBody: { content: { "application/json": { schema: { required: string[] } } } };
  };
  expect(records.requestBody.content["application/json"].schema.required).toContain("data");
});
