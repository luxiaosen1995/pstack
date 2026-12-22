// src/index.ts
import { fileURLToPath } from "node:url";

// src/host/bridge/contracts.ts
var BridgeError = class extends Error {
  code;
  constructor(code, message) {
    super(message);
    this.name = "BridgeError";
    this.code = code;
  }
};
function isRecord(value) {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
function nonEmpty(value) {
  return typeof value === "string" && value.trim() !== "" ? value.trim() : void 0;
}
function errorBody(cause, code = "PSTACK_BRIDGE_ERROR") {
  if (cause instanceof BridgeError) return { code: cause.code, message: cause.message };
  if (cause instanceof Error && cause.message.trim() !== "") return { code, message: cause.message };
  return { code, message: typeof cause === "string" && cause.trim() !== "" ? cause : "\u672A\u77E5\u9519\u8BEF" };
}
function errorResult(cause, code) {
  return { ok: false, error: errorBody(cause, code) };
}
function textOutput(schema, render) {
  return {
    schema,
    render: (_args, value) => [{ type: "text", text: render(value) }]
  };
}
function jsonText(schema) {
  return textOutput(schema, (value) => JSON.stringify(value, null, 2));
}

// src/host/bridge/models.ts
function messageOf(cause) {
  if (cause instanceof Error && cause.message.trim() !== "") return cause.message;
  if (typeof cause === "string" && cause.trim() !== "") return cause.trim();
  return "\u672A\u77E5\u9519\u8BEF";
}
function parseModel(id, value) {
  if (!isRecord(value)) return { id, efforts: [] };
  const reasoning = value.reasoning;
  if (!isRecord(reasoning)) return { id, efforts: [] };
  const efforts = [];
  if (Array.isArray(reasoning.efforts)) {
    for (const effort of reasoning.efforts) {
      const token = isRecord(effort) ? nonEmpty(effort.id) : nonEmpty(effort);
      if (token !== void 0 && !efforts.includes(token)) efforts.push(token);
    }
  }
  const defaultEffort = nonEmpty(reasoning.defaultEffort);
  return { id, efforts, ...defaultEffort === void 0 ? {} : { defaultEffort } };
}
function abort(signal) {
  if (signal.aborted) throw new BridgeError("ABORTED", "\u64CD\u4F5C\u5DF2\u53D6\u6D88");
}
async function collectModelCatalogue(llm, filter, signal) {
  abort(signal);
  let listed;
  try {
    listed = llm.listProviders();
  } catch (cause) {
    throw new BridgeError("MODELS_UNAVAILABLE", "\u65E0\u6CD5\u8BFB\u53D6\u5F53\u524D\u6A21\u578B\u76EE\u5F55\uFF1A" + messageOf(cause));
  }
  if (!Array.isArray(listed)) throw new BridgeError("MODELS_INVALID", "\u5F53\u524D\u6A21\u578B\u76EE\u5F55\u683C\u5F0F\u65E0\u6548\uFF1Aprovider \u5217\u8868\u4E0D\u662F\u6570\u7EC4");
  const wanted = filter?.trim();
  const providers = [];
  for (const item of listed) {
    abort(signal);
    if (!isRecord(item)) continue;
    const provider = nonEmpty(item.id);
    if (provider === void 0) continue;
    const name2 = nonEmpty(item.name) ?? provider;
    if (wanted !== void 0 && wanted !== provider && wanted !== name2) continue;
    let modelValues;
    try {
      modelValues = await llm.listModels(provider);
    } catch (cause) {
      if (signal.aborted) abort(signal);
      providers.push({ provider, name: name2, models: [], error: messageOf(cause) });
      continue;
    }
    if (!Array.isArray(modelValues)) {
      providers.push({ provider, name: name2, models: [], error: "\u6A21\u578B\u53D1\u73B0\u6CA1\u6709\u8FD4\u56DE\u6570\u7EC4" });
      continue;
    }
    const models = [];
    for (const rawModel of modelValues) {
      abort(signal);
      const modelRecord = isRecord(rawModel) ? rawModel : void 0;
      const id = modelRecord === void 0 ? nonEmpty(rawModel) : nonEmpty(modelRecord.id);
      if (id === void 0) continue;
      try {
        const resolved = await llm.resolveModelInfo(provider, id, signal);
        if (signal.aborted) abort(signal);
        const parsed = parseModel(id, resolved);
        models.push({ provider, id, efforts: parsed.efforts, ...parsed.defaultEffort === void 0 ? {} : { defaultEffort: parsed.defaultEffort } });
      } catch (cause) {
        if (signal.aborted) abort(signal);
        models.push({ provider, id, efforts: [], error: messageOf(cause) });
      }
    }
    providers.push({ provider, name: name2, models });
  }
  return { providers, ...wanted === void 0 ? {} : { providerFilter: wanted } };
}
async function resolveAdvertisedRoute(llm, requested, signal) {
  const catalogue = await collectModelCatalogue(llm, requested.provider, signal);
  const item = catalogue.providers.find((provider) => provider.provider === requested.provider);
  if (item === void 0) throw new BridgeError("MODEL_PROVIDER_NOT_FOUND", "\u5F53\u524D\u90E8\u7F72\u6CA1\u6709\u6A21\u578B\u63D0\u4F9B\u65B9\u300C" + requested.provider + "\u300D\u3002\u8BF7\u5148\u7528 pstack_models \u67E5\u770B\u5B9E\u9645\u53EF\u7528\u8DEF\u7531\u3002");
  if (item.error !== void 0) throw new BridgeError("MODELS_UNAVAILABLE", "\u65E0\u6CD5\u9A8C\u8BC1\u6A21\u578B\u63D0\u4F9B\u65B9\u300C" + requested.provider + "\u300D\uFF1A" + item.error);
  const model = item.models.find((entry) => entry.id === requested.model);
  if (model === void 0) throw new BridgeError("MODEL_NOT_FOUND", "\u63D0\u4F9B\u65B9\u300C" + requested.provider + "\u300D\u6CA1\u6709\u6A21\u578B\u300C" + requested.model + "\u300D\u3002\u8BF7\u7528 pstack_models \u67E5\u770B\u5B9E\u9645\u53EF\u7528\u8DEF\u7531\u3002");
  if (model.error !== void 0) throw new BridgeError("MODEL_UNAVAILABLE", "\u65E0\u6CD5\u89E3\u6790\u6A21\u578B\u300C" + requested.provider + "/" + requested.model + "\u300D\uFF1A" + model.error);
  if (requested.reasoningEffort !== void 0 && !model.efforts.includes(requested.reasoningEffort)) {
    const choices = model.efforts.length === 0 ? "\u8BE5\u6A21\u578B\u6CA1\u6709\u58F0\u660E\u53EF\u8C03\u63A8\u7406\u5F3A\u5EA6" : "\u53EF\u7528\u503C\uFF1A" + model.efforts.join("\u3001");
    throw new BridgeError("EFFORT_NOT_ADVERTISED", "\u6A21\u578B\u300C" + requested.provider + "/" + requested.model + "\u300D\u4E0D\u652F\u6301\u63A8\u7406\u5F3A\u5EA6\u300C" + requested.reasoningEffort + "\u300D\u3002" + choices + "\u3002");
  }
  if (llm.resolveCallConfig !== void 0) {
    try {
      await llm.resolveCallConfig({ provider: requested.provider, model: requested.model, ...requested.reasoningEffort === void 0 ? {} : { reasoningEffort: requested.reasoningEffort } }, signal);
    } catch (cause) {
      if (signal.aborted) abort(signal);
      throw new BridgeError("ROUTE_UNAVAILABLE", "\u6A21\u578B\u8DEF\u7531\u5F53\u524D\u4E0D\u53EF\u7528\uFF1A" + messageOf(cause));
    }
  }
  return { provider: requested.provider, id: requested.model, efforts: model.efforts, ...model.defaultEffort === void 0 ? {} : { defaultEffort: model.defaultEffort } };
}
var CATALOGUE_SCHEMA = {
  type: "object",
  additionalProperties: false,
  properties: {
    ok: { type: "boolean" },
    providers: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        properties: {
          provider: { type: "string" },
          name: { type: "string" },
          error: { type: "string" },
          models: {
            type: "array",
            items: {
              type: "object",
              additionalProperties: false,
              properties: {
                provider: { type: "string" },
                id: { type: "string" },
                efforts: { type: "array", items: { type: "string" } },
                defaultEffort: { type: "string" },
                error: { type: "string" }
              },
              required: ["provider", "id", "efforts"]
            }
          }
        },
        required: ["provider", "name", "models"]
      }
    },
    providerFilter: { type: "string" },
    error: { type: "object", properties: { code: { type: "string" }, message: { type: "string" } }, required: ["code", "message"] }
  },
  required: ["ok"]
};
function renderCatalogue(value) {
  if (!isRecord(value)) return "\u6A21\u578B\u76EE\u5F55\u7ED3\u679C\u683C\u5F0F\u65E0\u6548";
  if (value.ok === false) {
    const error = value.error;
    return isRecord(error) && typeof error.message === "string" ? "\u6A21\u578B\u76EE\u5F55\u8BFB\u53D6\u5931\u8D25\uFF1A" + error.message : "\u6A21\u578B\u76EE\u5F55\u8BFB\u53D6\u5931\u8D25";
  }
  if (!Array.isArray(value.providers)) return "\u6A21\u578B\u76EE\u5F55\u7ED3\u679C\u683C\u5F0F\u65E0\u6548";
  if (value.providers.length === 0) return typeof value.providerFilter === "string" ? "\u6CA1\u6709\u5339\u914D\u300C" + value.providerFilter + "\u300D\u7684\u6A21\u578B\u63D0\u4F9B\u65B9\u3002" : "\u5F53\u524D\u90E8\u7F72\u6CA1\u6709\u6CE8\u518C\u6A21\u578B\u63D0\u4F9B\u65B9\u3002";
  const lines = [];
  for (const raw of value.providers) {
    if (!isRecord(raw) || typeof raw.provider !== "string" || typeof raw.name !== "string") continue;
    lines.push(raw.provider + "\uFF08" + raw.name + "\uFF09");
    if (typeof raw.error === "string") {
      lines.push("  \u6A21\u578B\u53D1\u73B0\u5931\u8D25\uFF1A" + raw.error);
      continue;
    }
    if (!Array.isArray(raw.models) || raw.models.length === 0) {
      lines.push("  \u6CA1\u6709\u53EF\u7528\u6A21\u578B");
      continue;
    }
    for (const model of raw.models) {
      if (!isRecord(model) || typeof model.id !== "string") continue;
      const efforts = Array.isArray(model.efforts) ? model.efforts.filter((x) => typeof x === "string") : [];
      const details = [efforts.length === 0 ? "\u6CA1\u6709\u53EF\u8C03\u63A8\u7406\u5F3A\u5EA6" : "\u63A8\u7406\u5F3A\u5EA6\uFF1A" + efforts.join("\u3001")];
      if (typeof model.defaultEffort === "string") details.push("\u9ED8\u8BA4\uFF1A" + model.defaultEffort);
      if (typeof model.error === "string") details.push("\u89E3\u6790\u5931\u8D25\uFF1A" + model.error);
      lines.push("  " + model.id + " \u2014 " + details.join("\uFF1B"));
    }
  }
  return lines.join("\n");
}

// src/host/bridge/roles.ts
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { randomBytes } from "node:crypto";

// src/host/frontmatter.ts
var FRONTMATTER_RE = /^\uFEFF?---\r?\n([\s\S]*?)\r?\n---\r?\n?/u;
function parseMarkdown(text2) {
  const match = FRONTMATTER_RE.exec(text2);
  if (!match) return { meta: {}, body: text2.replace(/^\uFEFF/u, "").trim() };
  const meta = {};
  for (const line of match[1].split(/\r?\n/u)) {
    const pair = /^([A-Za-z][\w-]*):\s*(.*)$/u.exec(line.trim());
    if (!pair) continue;
    let value = pair[2].trim();
    if (value.startsWith('"') && value.endsWith('"') || value.startsWith("'") && value.endsWith("'")) {
      value = value.slice(1, -1);
    }
    if (value !== "") meta[pair[1]] = value;
  }
  return { meta, body: text2.slice(match[0].length).trim() };
}

// src/host/bridge/roles.ts
var ROLE_IDS = ["poteto-agent", "comment-sicko"];
var ROLE_DEFINITIONS = [
  { id: "poteto-agent", title: "\u5B9E\u73B0\u4E0E\u7F16\u7801", summary: "\u628A\u81EA\u5305\u542B\u7684\u7F16\u7801\u4EFB\u52A1\u4EA4\u7ED9 pstack \u5B9E\u73B0\u4EE3\u7406\u3002" },
  { id: "comment-sicko", title: "\u8BC4\u8BBA\u5BA1\u67E5", summary: "\u53EA\u5BA1\u67E5\u6CE8\u91CA\u3001\u6291\u5236\u548C\u9700\u8981\u91CD\u6784\u7684\u7B26\u53F7\uFF0C\u4E0D\u5199\u5E94\u7528\u4EE3\u7801\u3002" }
];
function isRoleId(value) {
  return value === "poteto-agent" || value === "comment-sicko";
}
function roleDefinition(role) {
  const found = ROLE_DEFINITIONS.find((item) => item.id === role);
  if (found === void 0) throw new BridgeError("ROLE_UNKNOWN", "\u672A\u77E5\u89D2\u8272\uFF1A" + role);
  return found;
}
var ROLE_FILE_VERSION = 1;
var ROLE_RELATIVE_PATH = path.join("pstack", "roles.json");
function resolveDshHome(env = process.env, homedir = os.homedir()) {
  const configured = env["DSH_HOME"]?.trim();
  return configured !== void 0 && configured !== "" ? configured : path.join(homedir, ".dsh");
}
function roleFilePath(dshHome) {
  return path.join(dshHome, ROLE_RELATIVE_PATH);
}
function hasCode(cause, code) {
  return isRecord(cause) && cause.code === code;
}
function parseRoute(raw, label) {
  if (!isRecord(raw)) throw new BridgeError("ROLE_FILE_INVALID", label + " \u5FC5\u987B\u662F\u5BF9\u8C61");
  for (const key of Object.keys(raw)) {
    if (key !== "provider" && key !== "model" && key !== "reasoningEffort") throw new BridgeError("ROLE_FILE_INVALID", label + " \u542B\u672A\u77E5\u5B57\u6BB5\u300C" + key + "\u300D");
  }
  const provider = nonEmpty(raw.provider);
  const model = nonEmpty(raw.model);
  if (provider === void 0 || model === void 0) throw new BridgeError("ROLE_FILE_INVALID", label + " \u5FC5\u987B\u540C\u65F6\u5305\u542B\u975E\u7A7A provider \u4E0E model");
  if (raw.reasoningEffort !== void 0 && nonEmpty(raw.reasoningEffort) === void 0) throw new BridgeError("ROLE_FILE_INVALID", label + " \u7684 reasoningEffort \u5FC5\u987B\u662F\u975E\u7A7A\u5B57\u7B26\u4E32");
  const effort = nonEmpty(raw.reasoningEffort);
  return { provider, model, ...effort === void 0 ? {} : { reasoningEffort: effort } };
}
function parseRoleDocument(text2, file) {
  let raw;
  try {
    raw = JSON.parse(text2);
  } catch {
    throw new BridgeError("ROLE_FILE_INVALID", "\u89D2\u8272\u914D\u7F6E\u4E0D\u662F\u6709\u6548 JSON\uFF1A" + file);
  }
  if (!isRecord(raw)) throw new BridgeError("ROLE_FILE_INVALID", "\u89D2\u8272\u914D\u7F6E\u9876\u5C42\u5FC5\u987B\u662F\u5BF9\u8C61\uFF1A" + file);
  for (const key of Object.keys(raw)) {
    if (key !== "version" && key !== "roles") throw new BridgeError("ROLE_FILE_INVALID", "\u89D2\u8272\u914D\u7F6E\u542B\u672A\u77E5\u9876\u5C42\u5B57\u6BB5\u300C" + key + "\u300D\uFF1A" + file);
  }
  if (raw.version !== ROLE_FILE_VERSION) throw new BridgeError("ROLE_FILE_VERSION", "\u4E0D\u652F\u6301\u7684\u89D2\u8272\u914D\u7F6E\u7248\u672C\uFF1B\u9700\u8981 version " + ROLE_FILE_VERSION + "\uFF1A" + file);
  if (!isRecord(raw.roles)) throw new BridgeError("ROLE_FILE_INVALID", "\u89D2\u8272\u914D\u7F6E\u7684 roles \u5FC5\u987B\u662F\u5BF9\u8C61\uFF1A" + file);
  const roles = {};
  for (const [key, value] of Object.entries(raw.roles)) {
    if (!isRoleId(key)) throw new BridgeError("ROLE_FILE_UNKNOWN", "\u89D2\u8272\u914D\u7F6E\u542B\u672A\u77E5\u89D2\u8272\u300C" + key + "\u300D\uFF1B\u6587\u4EF6\u4FDD\u7559\u539F\u6837\uFF0C\u8BF7\u5148\u4FEE\u6B63\u6216\u91CD\u7F6E\uFF1A" + file);
    roles[key] = parseRoute(value, "\u89D2\u8272 " + key);
  }
  return roles;
}
function loadRoleConfiguration(dshHome) {
  const file = roleFilePath(dshHome);
  let text2;
  try {
    text2 = fs.readFileSync(file, "utf8");
  } catch (cause) {
    if (hasCode(cause, "ENOENT")) return { status: "missing", path: file, roles: {} };
    return { status: "unreadable", path: file, roles: {}, reason: cause instanceof Error ? cause.message : String(cause) };
  }
  try {
    return { status: "ok", path: file, roles: parseRoleDocument(text2, file) };
  } catch (cause) {
    return { status: "unreadable", path: file, roles: {}, reason: cause instanceof Error ? cause.message : String(cause) };
  }
}
function readUsableRoles(dshHome) {
  const loaded = loadRoleConfiguration(dshHome);
  if (loaded.status === "unreadable") throw new BridgeError("ROLE_FILE_INVALID", loaded.reason ?? "\u89D2\u8272\u914D\u7F6E\u4E0D\u53EF\u8BFB\uFF1A" + loaded.path);
  return loaded.roles;
}
function configuredRoleRoute(dshHome, role) {
  return readUsableRoles(dshHome)[role];
}
function serializeRoles(roles) {
  const ordered = {};
  for (const role of ROLE_IDS) {
    const route = roles[role];
    if (route !== void 0) ordered[role] = { provider: route.provider, model: route.model, ...route.reasoningEffort === void 0 ? {} : { reasoningEffort: route.reasoningEffort } };
  }
  return JSON.stringify({ version: ROLE_FILE_VERSION, roles: ordered }, null, 2) + "\n";
}
function writeAtomically(file, text2) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const temp = file + ".tmp-" + process.pid + "-" + randomBytes(6).toString("hex");
  try {
    fs.writeFileSync(temp, text2, { encoding: "utf8", flag: "wx", mode: 384 });
    fs.renameSync(temp, file);
  } catch (cause) {
    try {
      fs.rmSync(temp, { force: true });
    } catch {
    }
    throw new BridgeError("ROLE_FILE_WRITE_FAILED", "\u5199\u5165\u89D2\u8272\u914D\u7F6E\u5931\u8D25\uFF1A" + (cause instanceof Error ? cause.message : String(cause)));
  }
}
function saveRoleRoute(dshHome, role, route) {
  const loaded = loadRoleConfiguration(dshHome);
  if (loaded.status === "unreadable") throw new BridgeError("ROLE_FILE_INVALID", "\u73B0\u6709\u89D2\u8272\u914D\u7F6E\u635F\u574F\uFF0C\u672A\u8986\u76D6\u539F\u6587\u4EF6\uFF1A" + (loaded.reason ?? loaded.path));
  const next = { ...loaded.roles, [role]: route };
  writeAtomically(loaded.path, serializeRoles(next));
  return { path: loaded.path, roles: next };
}
function resetRoleRoutes(dshHome, role) {
  const loaded = loadRoleConfiguration(dshHome);
  if (loaded.status === "unreadable") throw new BridgeError("ROLE_FILE_INVALID", "\u73B0\u6709\u89D2\u8272\u914D\u7F6E\u635F\u574F\uFF0C\u672A\u8986\u76D6\u539F\u6587\u4EF6\uFF1A" + (loaded.reason ?? loaded.path));
  const next = { ...loaded.roles };
  if (role === void 0) {
    for (const id of ROLE_IDS) delete next[id];
  } else {
    delete next[role];
  }
  if (loaded.status === "missing" && Object.keys(next).length === 0) return { path: loaded.path, roles: next };
  writeAtomically(loaded.path, serializeRoles(next));
  return { path: loaded.path, roles: next };
}
var POTETO_BRIEF = [
  "\u4F60\u662F poteto-agent\uFF0C\u7236\u4EE3\u7406\u4E3A\u81EA\u5305\u542B\u7684\u7F16\u7801\u6216\u8F85\u52A9\u4EFB\u52A1\u6D3E\u751F\u7684\u5B9E\u73B0\u89D2\u8272\u3002",
  "\u6309\u7236\u4EFB\u52A1\u7ED9\u51FA\u7684\u8FB9\u754C\u5B8C\u6210\u5DE5\u4F5C\uFF1A\u5148\u8BFB\u5B9E\u9645\u6587\u4EF6\u3001\u4FDD\u7559\u65E2\u6709\u5951\u7EA6\u3001\u505A\u6700\u5C0F\u5145\u5206\u6539\u52A8\u3001\u7528\u771F\u5B9E\u547D\u4EE4\u9A8C\u8BC1\uFF0C\u5E76\u5982\u5B9E\u62A5\u544A\u672A\u5B8C\u6210\u9879\u3002",
  "\u8FD9\u4E2A\u89D2\u8272\u672C\u8EAB\u4E0D\u6388\u6743\u81EA\u52A8\u8BFB\u53D6\u6280\u80FD\u3001\u4FEE\u6539\u914D\u7F6E\u6216\u6269\u5927\u5199\u57DF\u3002\u53EA\u6709\u7236\u4EFB\u52A1\u660E\u786E\u6307\u5411\u67D0\u4E2A\u8FD0\u884C\u65F6\u6280\u80FD\u6587\u4EF6\u6216\u8981\u6C42\u4F7F\u7528\u67D0\u5DE5\u5177\u65F6\uFF0C\u624D\u8BFB\u53D6\u6216\u8C03\u7528\u5B83\u3002",
  "\u4E0D\u8981\u81EA\u884C\u6D3E\u53D1\u540C\u89D2\u8272\u5B50\u4EE3\u7406\uFF1B\u9700\u8981\u8FDB\u4E00\u6B65\u59D4\u6D3E\u65F6\u5411\u7236\u4EE3\u7406\u8BF4\u660E\u3002"
].join("\n");
function commentBrief(runtimeRoot) {
  const file = path.join(runtimeRoot, "agents", "comment-sicko.md");
  let text2;
  try {
    text2 = fs.readFileSync(file, "utf8");
  } catch (cause) {
    throw new BridgeError("ROLE_INSTRUCTIONS_MISSING", "\u627E\u4E0D\u5230 comment-sicko \u89D2\u8272\u8BF4\u660E\uFF1A" + file + "\uFF08" + (cause instanceof Error ? cause.message : String(cause)) + "\uFF09");
  }
  const body = parseMarkdown(text2).body.trim();
  if (body === "") throw new BridgeError("ROLE_INSTRUCTIONS_INVALID", "comment-sicko \u89D2\u8272\u8BF4\u660E\u6B63\u6587\u4E3A\u7A7A\uFF1A" + file);
  return [
    body,
    "",
    "\u2014\u2014 DSH \u59D4\u6258\u8FB9\u754C \u2014\u2014",
    "\u6B64\u89D2\u8272\u53EA\u6309\u7236\u4EFB\u52A1\u7ED9\u51FA\u7684\u8303\u56F4\u5DE5\u4F5C\uFF1B\u4E0D\u81EA\u884C\u6D3E\u53D1\u4EE3\u7406\u3001\u4E0D\u5199\u5E94\u7528\u4EE3\u7801\u3001\u4E0D\u6539\u914D\u7F6E\u6216\u63D0\u4EA4\u3002\u89D2\u8272\u8BF4\u660E\u91CC\u63D0\u5230\u5176\u4ED6\u6280\u80FD\u65F6\uFF0C\u53EA\u6709\u7236\u4EFB\u52A1\u660E\u786E\u8981\u6C42\u4E14\u5F53\u524D\u4F1A\u8BDD\u786E\u5B9E\u63D0\u4F9B\u8BE5\u80FD\u529B\u624D\u8C03\u7528\uFF0C\u4E0D\u81EA\u52A8\u52A0\u8F7D pstack \u6280\u80FD\u3002"
  ].join("\n");
}
function roleBrief(role, runtimeRoot) {
  roleDefinition(role);
  return role === "poteto-agent" ? POTETO_BRIEF : commentBrief(runtimeRoot);
}
function composeChildPrompt(role, task, runtimeRoot) {
  const trimmed = task.trim();
  if (role === "general") return trimmed;
  return [
    "## \u89D2\u8272\u804C\u8D23\uFF08pstack \u9002\u914D\uFF09",
    "",
    roleBrief(role, runtimeRoot),
    "",
    "## \u7236\u4EE3\u7406\u4EA4\u4ED8\u7684\u4EFB\u52A1",
    "",
    trimmed
  ].join("\n");
}
var ROLES_OUTPUT_SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["ok"],
  properties: {
    ok: { type: "boolean" },
    action: { type: "string" },
    path: { type: "string" },
    roles: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        properties: {
          id: { type: "string" },
          title: { type: "string" },
          summary: { type: "string" },
          configured: { type: "boolean" },
          route: {
            type: "object",
            additionalProperties: false,
            properties: { provider: { type: "string" }, model: { type: "string" }, reasoningEffort: { type: "string" } },
            required: ["provider", "model"]
          }
        },
        required: ["id", "title", "summary", "configured"]
      }
    },
    error: { type: "object", properties: { code: { type: "string" }, message: { type: "string" } }, required: ["code", "message"] }
  }
};

// src/host/bridge/index.ts
var SUBAGENT_TOOL = "pstack_subagent";
var INTERRUPT_TOOL = "pstack_interrupt";
var MODELS_TOOL = "pstack_models";
var ROLES_TOOL = "pstack_roles";
var DEFAULT_SUBAGENT_BACKEND = "spawn";
function method(value, key) {
  if (!isRecord(value)) return void 0;
  const candidate = value[key];
  if (typeof candidate !== "function") return void 0;
  return (...args) => Reflect.apply(candidate, value, args);
}
function readToolsRegistry(value) {
  const register = method(value, "register");
  return register === void 0 ? void 0 : { register: (definition) => register(definition) };
}
function readLlmFace(value) {
  const listProviders = method(value, "listProviders");
  const listModels = method(value, "listModels");
  const resolveModelInfo = method(value, "resolveModelInfo");
  if (listProviders === void 0 || listModels === void 0 || resolveModelInfo === void 0) return void 0;
  const resolveCallConfig = method(value, "resolveCallConfig");
  return {
    listProviders: () => listProviders(),
    listModels: (provider) => listModels(provider),
    resolveModelInfo: (provider, model, signal) => resolveModelInfo(provider, model, signal),
    ...resolveCallConfig === void 0 ? {} : { resolveCallConfig: (route, signal) => resolveCallConfig(route, signal) }
  };
}
function readSubagentsFace(value) {
  const startActivation = method(value, "startActivation");
  if (startActivation === void 0) return void 0;
  const getProvider = method(value, "getProvider");
  const resolveName = method(value, "resolveName");
  const interrupt = method(value, "interrupt");
  return {
    ...getProvider === void 0 ? {} : { getProvider: (name2) => getProvider(name2) },
    startActivation: (spec) => startActivation(spec),
    ...resolveName === void 0 ? {} : { resolveName: (parent, target, signal) => resolveName(parent, target, signal) },
    ...interrupt === void 0 ? {} : { interrupt: (target, origin) => interrupt(target, origin) }
  };
}
function rejectUnknown(args, allowed, tool) {
  for (const key of Object.keys(args)) {
    if (!allowed.includes(key)) throw new BridgeError("INVALID_ARGS", tool + " \u4E0D\u63A5\u53D7\u53C2\u6570\u300C" + key + "\u300D");
  }
}
function optionalString(args, key, tool) {
  const raw = args[key];
  if (raw === void 0) return void 0;
  const value = nonEmpty(raw);
  if (value === void 0) throw new BridgeError("INVALID_ARGS", tool + " \u7684 " + key + " \u5FC5\u987B\u662F\u975E\u7A7A\u5B57\u7B26\u4E32");
  return value;
}
function parseSubagentArgs(rawArgs) {
  if (!isRecord(rawArgs)) throw new BridgeError("INVALID_ARGS", SUBAGENT_TOOL + " \u9700\u8981\u5BF9\u8C61\u53C2\u6570");
  rejectUnknown(rawArgs, ["description", "prompt", "role", "name", "provider", "model", "reasoning_effort"], SUBAGENT_TOOL);
  const description = optionalString(rawArgs, "description", SUBAGENT_TOOL);
  const prompt = optionalString(rawArgs, "prompt", SUBAGENT_TOOL);
  if (description === void 0 || prompt === void 0) throw new BridgeError("INVALID_ARGS", SUBAGENT_TOOL + " \u9700\u8981\u975E\u7A7A description \u4E0E prompt");
  if (description.length > 240) throw new BridgeError("INVALID_ARGS", "description \u8FC7\u957F\uFF0C\u8BF7\u63A7\u5236\u5728 240 \u4E2A\u5B57\u7B26\u4EE5\u5185");
  let role = "general";
  if (rawArgs.role !== void 0) {
    if (rawArgs.role === "general" || isRoleId(rawArgs.role)) role = rawArgs.role;
    else throw new BridgeError("INVALID_ARGS", "\u672A\u77E5 role\u300C" + String(rawArgs.role) + "\u300D\uFF1B\u53EF\u9009 general\u3001poteto-agent\u3001comment-sicko");
  }
  const name2 = optionalString(rawArgs, "name", SUBAGENT_TOOL);
  if (name2 !== void 0 && (!/^[a-z][a-z0-9-]{0,31}$/u.test(name2) || name2 === "lead")) throw new BridgeError("INVALID_ARGS", "name \u5FC5\u987B\u662F 1\u201332 \u4F4D\u5C0F\u5199\u5B57\u6BCD\u3001\u6570\u5B57\u6216\u8FDE\u5B57\u7B26\uFF0C\u4EE5\u5B57\u6BCD\u5F00\u5934\uFF0C\u4E14\u4E0D\u80FD\u53EB lead");
  const provider = optionalString(rawArgs, "provider", SUBAGENT_TOOL);
  const model = optionalString(rawArgs, "model", SUBAGENT_TOOL);
  const reasoningEffort = optionalString(rawArgs, "reasoning_effort", SUBAGENT_TOOL);
  if (provider === void 0 !== (model === void 0)) throw new BridgeError("INVALID_ARGS", "provider \u4E0E model \u5FC5\u987B\u6210\u5BF9\u63D0\u4F9B\uFF0C\u6216\u540C\u65F6\u7701\u7565");
  if (reasoningEffort !== void 0 && (provider === void 0 || model === void 0)) throw new BridgeError("INVALID_ARGS", "reasoning_effort \u9700\u8981\u540C\u65F6\u63D0\u4F9B provider \u4E0E model");
  return {
    description,
    prompt,
    role,
    ...name2 === void 0 ? {} : { name: name2 },
    ...provider === void 0 || model === void 0 ? {} : { explicitRoute: { provider, model, ...reasoningEffort === void 0 ? {} : { reasoningEffort } } }
  };
}
function backendAvailable(subagents, backend, needsRoute) {
  if (subagents.getProvider === void 0) return;
  const provider = subagents.getProvider(backend);
  if (provider === void 0) throw new BridgeError("SUBAGENT_BACKEND_MISSING", "\u5F53\u524D\u90E8\u7F72\u6CA1\u6709\u6CE8\u518C\u5B50\u4EE3\u7406\u540E\u7AEF\u300C" + backend + "\u300D\uFF0C\u65E0\u6CD5\u542F\u52A8\u5B50\u4EE3\u7406\u3002");
  if (needsRoute && isRecord(provider) && isRecord(provider.capabilities) && provider.capabilities.agentOptions === false) {
    throw new BridgeError("ROUTE_OVERRIDE_UNSUPPORTED", "\u5B50\u4EE3\u7406\u540E\u7AEF\u300C" + backend + "\u300D\u4E0D\u652F\u6301\u6A21\u578B\u8DEF\u7531\u8986\u76D6\uFF1B\u8BF7\u7701\u7565 provider/model \u4EE5\u7EE7\u627F\u7236\u4F1A\u8BDD\uFF0C\u6216\u9009\u62E9\u652F\u6301\u8DEF\u7531\u7684\u540E\u7AEF\u3002");
  }
}
async function routeFor(request, environment, signal) {
  let requested = request.explicitRoute;
  if (requested === void 0 && request.role !== "general") requested = configuredRoleRoute(environment.dshHome, request.role);
  if (requested === void 0) return void 0;
  await resolveAdvertisedRoute(environment.llm, requested, signal);
  return requested;
}
var SUBAGENT_OUTPUT_SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["kind", "name"],
  properties: { kind: { type: "string", const: "activation" }, name: { type: "string" } }
};
function renderActivation(value) {
  if (isRecord(value) && typeof value.name === "string") return "\u5DF2\u542F\u52A8\u5B50\u4EE3\u7406\uFF1A" + value.name + "\u3002\u5B8C\u6210\u540E\u4F1A\u6536\u5230\u901A\u77E5\uFF1B\u53EF\u7528 list_agents \u67E5\u770B\u3001send_message \u8DDF\u8FDB\u6216 pstack_interrupt \u8BF7\u6C42\u505C\u6B62\u3002";
  return "\u5B50\u4EE3\u7406\u542F\u52A8\u7ED3\u679C\u683C\u5F0F\u65E0\u6548";
}
function createSubagentTool(environment) {
  return {
    name: SUBAGENT_TOOL,
    host: "independent",
    description: [
      "\u628A\u4E00\u4E2A\u81EA\u5305\u542B\u4EFB\u52A1\u59D4\u6D3E\u7ED9\u771F\u5B9E DSH \u5B50\u4EE3\u7406\uFF0C\u7ACB\u5373\u8FD4\u56DE activation \u540D\u79F0\uFF0C\u4E0D\u7B49\u5F85\u7ED3\u679C\u3002",
      "\u5FC5\u987B\u7ED9 description \u4E0E prompt\uFF1B\u53EF\u9009 role=general\u3001poteto-agent \u6216 comment-sicko\u3002\u89D2\u8272\u804C\u8D23\u5199\u8FDB\u5B50\u4EE3\u7406 prompt\uFF0C\u4E0D\u81EA\u52A8\u52A0\u8F7D\u4EFB\u4F55 pstack \u6280\u80FD\u3002",
      "\u53EF\u9009 name \u4F9B list_agents/send_message \u5F15\u7528\u3002\u63D0\u4F9B\u6A21\u578B\u8DEF\u7531\u65F6 provider \u4E0E model \u5FC5\u987B\u6210\u5BF9\uFF0Creasoning_effort \u8FD8\u5FC5\u987B\u7531\u8BE5\u6A21\u578B\u58F0\u660E\uFF1B\u7701\u7565\u65F6\u4F7F\u7528 pstack_roles \u7684\u540C\u89D2\u8272\u914D\u7F6E\uFF0C\u6CA1\u6709\u914D\u7F6E\u5219\u7EE7\u627F\u7236\u4F1A\u8BDD\u3002\u5148\u7528 pstack_models \u67E5\u770B\u5B9E\u65F6\u76EE\u5F55\u3002",
      "\u8FD9\u662F pstack \u7684\u59D4\u6D3E\u8DEF\u5F84\uFF0C\u4E0D\u4F7F\u7528 Cursor \u7684 subagent_type\u3001run_in_background\u3001readonly\u3001isolation \u6216 resume \u5B57\u6BB5\u3002"
    ].join("\n"),
    parameters: {
      type: "object",
      additionalProperties: false,
      required: ["description", "prompt"],
      properties: {
        description: { type: "string", description: "3\u20135 \u4E2A\u8BCD\u7684\u7B80\u77ED\u4EFB\u52A1\u8BF4\u660E\uFF0C\u7528\u4E8E\u754C\u9762\u5C55\u793A\u3002" },
        prompt: { type: "string", description: "\u5B8C\u6574\u3001\u81EA\u5305\u542B\u7684\u4EFB\u52A1\u6B63\u6587\uFF1B\u5B50\u4EE3\u7406\u4E0D\u7EE7\u627F\u5F53\u524D\u5BF9\u8BDD\uFF0C\u8BF7\u5199\u6E05\u8303\u56F4\u3001\u53EF\u7528\u8DEF\u5F84\u548C\u9884\u671F\u7ED3\u679C\u3002" },
        role: { type: "string", enum: ["general", "poteto-agent", "comment-sicko"], description: "\u53EF\u9009\u804C\u8D23\u3002\u9ED8\u8BA4 general\uFF1B\u89D2\u8272\u4E0D\u662F DSH preset\uFF0C\u4E5F\u4E0D\u6388\u6743\u81EA\u52A8\u8BFB\u53D6\u6280\u80FD\u3002" },
        name: { type: "string", description: "\u53EF\u9009\u5B50\u4EE3\u7406\u540D\uFF0C1\u201332 \u4F4D\u5C0F\u5199\u5B57\u6BCD\u3001\u6570\u5B57\u6216\u8FDE\u5B57\u7B26\uFF0C\u7236\u4EE3\u7406\u5185\u552F\u4E00\u4E14\u4E0D\u80FD\u4E3A lead\u3002" },
        provider: { type: "string", description: "\u53EF\u9009\u6A21\u578B\u63D0\u4F9B\u65B9 id\uFF0C\u987B\u4E0E model \u6210\u5BF9\uFF1B\u6765\u81EA pstack_models\u3002" },
        model: { type: "string", description: "\u53EF\u9009\u6A21\u578B id\uFF0C\u987B\u4E0E provider \u6210\u5BF9\uFF1B\u6765\u81EA pstack_models\u3002" },
        reasoning_effort: { type: "string", description: "\u53EF\u8C03\u63A8\u7406\u5F3A\u5EA6 token\uFF0C\u9700\u8981 provider/model\uFF0C\u4E14\u5FC5\u987B\u7531\u8BE5\u6A21\u578B\u58F0\u660E\u3002" }
      }
    },
    output: textOutput(SUBAGENT_OUTPUT_SCHEMA, renderActivation),
    isConcurrencySafe: () => true,
    async execute(rawArgs, exec) {
      if (exec.signal.aborted) throw new BridgeError("ABORTED", "\u64CD\u4F5C\u5DF2\u53D6\u6D88\uFF0C\u672A\u542F\u52A8\u5B50\u4EE3\u7406");
      if (exec.agent === void 0 || exec.agent === null) throw new BridgeError("PARENT_REQUIRED", SUBAGENT_TOOL + " \u9700\u8981\u7236\u4EE3\u7406\u4E0A\u4E0B\u6587");
      const request = parseSubagentArgs(rawArgs);
      const route = await routeFor(request, environment, exec.signal);
      if (exec.signal.aborted) throw new BridgeError("ABORTED", "\u64CD\u4F5C\u5DF2\u53D6\u6D88\uFF0C\u672A\u542F\u52A8\u5B50\u4EE3\u7406");
      const backend = environment.backend ?? DEFAULT_SUBAGENT_BACKEND;
      backendAvailable(environment.subagents, backend, route !== void 0);
      const text2 = composeChildPrompt(request.role, request.prompt, environment.runtimeRoot);
      const spec = {
        provider: backend,
        label: request.description,
        signal: exec.signal,
        delivery: "parent",
        parent: exec.agent,
        prompt: [{ type: "text", text: text2 }],
        ...request.name === void 0 ? {} : { name: request.name },
        ...route === void 0 ? {} : { agentOptions: { provider: route.provider, model: route.model, ...route.reasoningEffort === void 0 ? {} : { reasoningEffort: route.reasoningEffort } } }
      };
      let result;
      try {
        result = await environment.subagents.startActivation(spec);
      } catch (cause) {
        if (exec.signal.aborted) throw new BridgeError("ABORTED", "\u5B50\u4EE3\u7406\u542F\u52A8\u671F\u95F4\u64CD\u4F5C\u5DF2\u53D6\u6D88");
        throw new BridgeError("SUBAGENT_START_FAILED", "\u5B50\u4EE3\u7406\u6CA1\u6709\u542F\u52A8\uFF1A" + (cause instanceof Error ? cause.message : String(cause)));
      }
      if (!isRecord(result)) throw new BridgeError("SUBAGENT_RESULT_INVALID", "\u5B50\u4EE3\u7406\u670D\u52A1\u6CA1\u6709\u8FD4\u56DE\u6709\u6548\u7684\u542F\u52A8\u56DE\u6267");
      const name2 = nonEmpty(result.name);
      if (name2 === void 0) throw new BridgeError("SUBAGENT_RESULT_INVALID", "\u5B50\u4EE3\u7406\u670D\u52A1\u6CA1\u6709\u8FD4\u56DE\u6FC0\u6D3B\u540D\u79F0");
      return { kind: "activation", name: name2 };
    }
  };
}
var INTERRUPT_OUTPUT_SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["accepted"],
  properties: { accepted: { type: "boolean" } }
};
function createInterruptTool(subagents) {
  return {
    name: INTERRUPT_TOOL,
    host: "independent",
    description: "\u8BF7\u6C42\u505C\u6B62\u4E00\u4E2A\u5B50\u4EE3\u7406\u5F53\u524D\u56DE\u5408\u3002\u53C2\u6570 agent \u662F list_agents \u4E2D\u7684\u540D\u79F0\u6216 Session id\uFF1B\u8FD9\u662F\u505C\u6B62\u8BF7\u6C42\uFF0C\u4E0D\u8BC1\u660E\u5BF9\u65B9\u5DF2\u7ECF\u505C\u6B62\u3002",
    parameters: {
      type: "object",
      additionalProperties: false,
      required: ["agent"],
      properties: { agent: { type: "string", description: "\u8981\u505C\u6B62\u7684\u5B50\u4EE3\u7406\u540D\u6216 Session id\u3002" } }
    },
    output: textOutput(INTERRUPT_OUTPUT_SCHEMA, (value) => isRecord(value) && value.accepted === true ? "\u5DF2\u5411\u5B50\u4EE3\u7406\u53D1\u9001\u505C\u6B62\u8BF7\u6C42\u3002" : "\u505C\u6B62\u8BF7\u6C42\u7ED3\u679C\u683C\u5F0F\u65E0\u6548"),
    isConcurrencySafe: () => true,
    async execute(rawArgs, exec) {
      if (!isRecord(rawArgs)) throw new BridgeError("INVALID_ARGS", INTERRUPT_TOOL + " \u9700\u8981\u5BF9\u8C61\u53C2\u6570");
      rejectUnknown(rawArgs, ["agent"], INTERRUPT_TOOL);
      const agent = optionalString(rawArgs, "agent", INTERRUPT_TOOL);
      if (agent === void 0) throw new BridgeError("INVALID_ARGS", INTERRUPT_TOOL + " \u9700\u8981\u975E\u7A7A agent");
      if (exec.signal.aborted) throw new BridgeError("ABORTED", "\u64CD\u4F5C\u5DF2\u53D6\u6D88");
      if (exec.agent === void 0 || exec.agent === null) throw new BridgeError("PARENT_REQUIRED", INTERRUPT_TOOL + " \u9700\u8981\u7236\u4EE3\u7406\u4E0A\u4E0B\u6587");
      if (subagents.resolveName === void 0 || subagents.interrupt === void 0) throw new BridgeError("INTERRUPT_UNAVAILABLE", "\u5F53\u524D\u5B50\u4EE3\u7406\u670D\u52A1\u4E0D\u652F\u6301\u6309\u540D\u79F0\u505C\u6B62\uFF0C\u8BF7\u4F7F\u7528\u5BBF\u4E3B\u539F\u751F\u4EE3\u7406\u63A7\u5236\u3002");
      let target;
      try {
        target = await subagents.resolveName(exec.agent, agent, exec.signal);
      } catch (cause) {
        throw new BridgeError("SUBAGENT_NOT_FOUND", "\u627E\u4E0D\u5230\u5B50\u4EE3\u7406\u300C" + agent + "\u300D\uFF1A" + (cause instanceof Error ? cause.message : String(cause)));
      }
      const targetId = nonEmpty(target);
      if (targetId === void 0) throw new BridgeError("SUBAGENT_NOT_FOUND", "\u627E\u4E0D\u5230\u5B50\u4EE3\u7406\u300C" + agent + "\u300D");
      try {
        subagents.interrupt(targetId, { kind: "ancestor", agent: exec.agent });
      } catch (cause) {
        throw new BridgeError("INTERRUPT_FAILED", "\u505C\u6B62\u8BF7\u6C42\u6CA1\u6709\u53D1\u51FA\uFF1A" + (cause instanceof Error ? cause.message : String(cause)));
      }
      return { accepted: true };
    }
  };
}
function createModelsTool(llm) {
  return {
    name: MODELS_TOOL,
    host: "independent",
    description: [
      "\u53EA\u8BFB\u5217\u51FA\u5F53\u524D\u90E8\u7F72\u5B9E\u9645\u63D0\u4F9B\u7684 provider\u3001\u6A21\u578B id\u3001\u53EF\u8C03 reasoning_effort \u548C\u9ED8\u8BA4\u503C\u3002",
      "\u53EA\u5728\u9700\u8981\u53D1\u73B0\u6216\u6838\u5BF9\u6A21\u578B\u8DEF\u7531\u65F6\u8C03\u7528\u3002\u4E0D\u8981\u628A provider\u3001model\u3001effort \u62FC\u6210\u4E00\u4E2A\u5B57\u7B26\u4E32\uFF1B\u4E0D\u8981\u5728\u672A\u5217\u51FA\u7684\u6A21\u578B\u4E0A\u731C\u6D4B\u3002\u5931\u8D25\u4F1A\u6309 provider/model \u4FDD\u7559\uFF0C\u4E0D\u4F2A\u9020\u7A7A\u76EE\u5F55\u6210\u529F\u3002"
    ].join("\n"),
    parameters: {
      type: "object",
      additionalProperties: false,
      properties: { provider: { type: "string", description: "\u53EF\u9009\uFF1A\u6309 provider id \u6216\u663E\u793A\u540D\u79F0\u8FC7\u6EE4\uFF1B\u7701\u7565\u5217\u51FA\u5168\u90E8\u3002" } }
    },
    output: textOutput(CATALOGUE_SCHEMA, renderCatalogue),
    isConcurrencySafe: () => true,
    async execute(rawArgs, exec) {
      try {
        const args = rawArgs === void 0 ? {} : rawArgs;
        if (!isRecord(args)) throw new BridgeError("INVALID_ARGS", MODELS_TOOL + " \u9700\u8981\u5BF9\u8C61\u53C2\u6570");
        rejectUnknown(args, ["provider"], MODELS_TOOL);
        const provider = optionalString(args, "provider", MODELS_TOOL);
        const catalogue = await collectModelCatalogue(llm, provider, exec.signal);
        return { ok: true, ...catalogue };
      } catch (cause) {
        return errorResult(cause, "MODELS_FAILED");
      }
    }
  };
}
function parseRolesArgs(rawArgs) {
  const args = rawArgs === void 0 ? {} : rawArgs;
  if (!isRecord(args)) throw new BridgeError("INVALID_ARGS", ROLES_TOOL + " \u9700\u8981\u5BF9\u8C61\u53C2\u6570");
  rejectUnknown(args, ["action", "role", "provider", "model", "reasoning_effort", "all"], ROLES_TOOL);
  const rawAction = args.action ?? "list";
  if (rawAction !== "list" && rawAction !== "set" && rawAction !== "reset") throw new BridgeError("INVALID_ARGS", "action \u5FC5\u987B\u662F list\u3001set \u6216 reset");
  if (rawAction === "list") {
    for (const key of ["role", "provider", "model", "reasoning_effort", "all"]) if (args[key] !== void 0) throw new BridgeError("INVALID_ARGS", "list \u4E0D\u63A5\u53D7 " + key);
    return { action: "list", all: false };
  }
  const rawRole = args.role;
  if (rawRole !== void 0 && !isRoleId(rawRole)) throw new BridgeError("INVALID_ARGS", "\u672A\u77E5\u89D2\u8272\uFF1B\u53EF\u9009 poteto-agent\u3001comment-sicko");
  const role = rawRole === void 0 ? void 0 : rawRole;
  if (rawAction === "reset") {
    if (role === void 0 && args.all !== true) throw new BridgeError("INVALID_ARGS", "reset \u9700\u8981 role\uFF0C\u6216 all:true \u6E05\u9664\u5168\u90E8\u89D2\u8272\u914D\u7F6E");
    if (role !== void 0 && args.all !== void 0) throw new BridgeError("INVALID_ARGS", "reset \u4E0D\u80FD\u540C\u65F6\u6307\u5B9A role \u4E0E all");
    for (const key of ["provider", "model", "reasoning_effort"]) if (args[key] !== void 0) throw new BridgeError("INVALID_ARGS", "reset \u4E0D\u63A5\u53D7 " + key);
    return { action: "reset", ...role === void 0 ? {} : { role }, all: role === void 0 };
  }
  if (args.all !== void 0) throw new BridgeError("INVALID_ARGS", "set \u4E0D\u63A5\u53D7 all");
  if (role === void 0) throw new BridgeError("INVALID_ARGS", "set \u9700\u8981 role");
  const provider = optionalString(args, "provider", ROLES_TOOL);
  const model = optionalString(args, "model", ROLES_TOOL);
  if (provider === void 0 || model === void 0) throw new BridgeError("INVALID_ARGS", "set \u9700\u8981\u975E\u7A7A provider \u4E0E model");
  const effort = optionalString(args, "reasoning_effort", ROLES_TOOL);
  return { action: "set", role, route: { provider, model, ...effort === void 0 ? {} : { reasoningEffort: effort } }, all: false };
}
function rolesSnapshot(dshHome, action) {
  const loaded = loadRoleConfiguration(dshHome);
  if (loaded.status === "unreadable") throw new BridgeError("ROLE_FILE_INVALID", loaded.reason ?? "\u89D2\u8272\u914D\u7F6E\u4E0D\u53EF\u8BFB\uFF1A" + loaded.path);
  const roles = [];
  for (const definition of ROLE_DEFINITIONS) {
    const route = loaded.roles[definition.id];
    roles.push({
      id: definition.id,
      title: definition.title,
      summary: definition.summary,
      configured: route !== void 0,
      ...route === void 0 ? {} : { route: { provider: route.provider, model: route.model, ...route.reasoningEffort === void 0 ? {} : { reasoningEffort: route.reasoningEffort } } }
    });
  }
  return { ok: true, action, path: loaded.path, roles };
}
function createRolesTool(llm, dshHome) {
  return {
    name: ROLES_TOOL,
    host: "independent",
    description: [
      "\u8BFB\u53D6\u6216\u7BA1\u7406 pstack \u89D2\u8272\u5230 DSH \u6A21\u578B\u8DEF\u7531\u7684\u6301\u4E45\u914D\u7F6E\uFF1B\u9ED8\u8BA4 action=list\u3002\u53EA\u5217\u89D2\u8272\u662F\u5426\u7EE7\u627F\u7236\u4F1A\u8BDD\u6216\u6709\u663E\u5F0F\u8DEF\u7531\uFF0C\u4E0D\u8BFB\u4EFB\u4F55\u5BC6\u94A5\u3002",
      "set \u4F1A\u5199\u5165\u5168\u5C40 DSH_HOME/pstack/roles.json\uFF0C\u53EA\u80FD\u5728\u7528\u6237\u660E\u786E\u8981\u6C42\u914D\u7F6E\u67D0\u89D2\u8272\u6A21\u578B\u3001\u6216\u7528\u6237\u8C03\u7528\u7684 setup \u6280\u80FD\u8981\u6C42\u66F4\u65B0\u89D2\u8272\u65F6\u4F7F\u7528\uFF1B\u5148\u7528 pstack_models \u67E5\u5B9E\u9645 provider/model/effort\uFF0C\u5199\u5165\u524D\u76EE\u5F55\u4F1A\u518D\u6B21\u6821\u9A8C\u3002",
      "reset \u7528 role \u6E05\u9664\u4E00\u4E2A\u89D2\u8272\uFF0C\u6216 all:true \u6E05\u9664\u5168\u90E8\u3002\u914D\u7F6E\u635F\u574F\u65F6\u62D2\u7EDD\u8986\u76D6\u539F\u6587\u4EF6\u3002pstack_subagent \u663E\u5F0F\u8DEF\u7531\u4F18\u5148\u4E8E\u8FD9\u91CC\uFF0C\u672A\u914D\u7F6E\u5219\u7EE7\u627F\u7236\u4F1A\u8BDD\u3002"
    ].join("\n"),
    parameters: {
      type: "object",
      additionalProperties: false,
      properties: {
        action: { type: "string", enum: ["list", "set", "reset"], description: "\u9ED8\u8BA4 list\u3002" },
        role: { type: "string", enum: ["poteto-agent", "comment-sicko"], description: "set/reset \u7684\u76EE\u6807\u89D2\u8272\u3002" },
        provider: { type: "string", description: "set \u7684\u6A21\u578B\u63D0\u4F9B\u65B9 id\uFF0C\u6765\u81EA pstack_models\u3002" },
        model: { type: "string", description: "set \u7684\u6A21\u578B id\uFF0C\u6765\u81EA pstack_models\u3002" },
        reasoning_effort: { type: "string", description: "set \u7684\u53EF\u9009\u63A8\u7406\u5F3A\u5EA6 token\uFF0C\u987B\u7531\u8BE5\u6A21\u578B\u58F0\u660E\u3002" },
        all: { type: "boolean", description: "reset \u65F6\u8BBE\u4E3A true \u6E05\u9664\u5168\u90E8\u89D2\u8272\uFF1B\u4E0D\u80FD\u4E0E role \u540C\u7528\u3002" }
      }
    },
    output: jsonText(ROLES_OUTPUT_SCHEMA),
    isConcurrencySafe: () => true,
    async execute(rawArgs, exec) {
      try {
        const request = parseRolesArgs(rawArgs);
        if (request.action === "list") return rolesSnapshot(dshHome, "list");
        if (request.action === "set") {
          if (request.role === void 0 || request.route === void 0) throw new BridgeError("INVALID_ARGS", "set \u53C2\u6570\u4E0D\u5B8C\u6574");
          const route = await resolveAdvertisedRoute(llm, request.route, exec.signal);
          saveRoleRoute(dshHome, request.role, { provider: route.provider, model: route.id, ...request.route.reasoningEffort === void 0 ? {} : { reasoningEffort: request.route.reasoningEffort } });
          return rolesSnapshot(dshHome, "set");
        }
        resetRoleRoutes(dshHome, request.all ? void 0 : request.role);
        return rolesSnapshot(dshHome, "reset");
      } catch (cause) {
        return errorResult(cause, "ROLES_FAILED");
      }
    }
  };
}
function disposeRegistration(disposer) {
  if (typeof disposer === "function") {
    try {
      disposer();
    } catch {
    }
    return;
  }
  if (isRecord(disposer) && typeof disposer.dispose === "function") {
    try {
      disposer.dispose();
    } catch {
    }
  }
}
function installNativeBridge(ctx, options) {
  const logger = options.logger ?? ctx.logger;
  const tools = readToolsRegistry(ctx.tools);
  if (tools === void 0) {
    logger?.warn?.("[pstack] \u539F\u751F\u5DE5\u5177\u6865\u672A\u6CE8\u518C\uFF1A\u5DE5\u5177\u670D\u52A1\u4E0D\u53EF\u7528\u3002");
    return () => {
    };
  }
  const llm = readLlmFace(ctx.llm);
  const subagents = readSubagentsFace(ctx.subagents);
  const dshHome = options.dshHome ?? resolveDshHome();
  const definitions = [];
  if (llm !== void 0) {
    definitions.push(createModelsTool(llm), createRolesTool(llm, dshHome));
  } else logger?.warn?.("[pstack] pstack_models \u4E0E pstack_roles \u672A\u6CE8\u518C\uFF1A\u6A21\u578B\u670D\u52A1\u4E0D\u53EF\u7528\u3002");
  if (subagents === void 0) logger?.warn?.("[pstack] pstack_subagent \u4E0E pstack_interrupt \u672A\u6CE8\u518C\uFF1A\u5B50\u4EE3\u7406\u670D\u52A1\u4E0D\u53EF\u7528\u3002");
  else {
    definitions.push(createInterruptTool(subagents));
    if (llm === void 0) logger?.warn?.("[pstack] pstack_subagent \u672A\u6CE8\u518C\uFF1A\u65E0\u6CD5\u9A8C\u8BC1\u6A21\u578B\u8DEF\u7531\u7684\u6A21\u578B\u670D\u52A1\u4E0D\u53EF\u7528\u3002");
    else definitions.push(createSubagentTool({ subagents, llm, runtimeRoot: options.runtimeRoot, dshHome, ...options.backend === void 0 ? {} : { backend: options.backend } }));
  }
  const disposers = [];
  const registeredNames = [];
  for (const definition of definitions) {
    try {
      disposers.push(tools.register(definition));
      registeredNames.push(definition.name);
    } catch (cause) {
      logger?.warn?.("[pstack] \u539F\u751F\u5DE5\u5177 " + definition.name + " \u672A\u6CE8\u518C\uFF1A" + (cause instanceof Error ? cause.message : String(cause)));
    }
  }
  if (registeredNames.length > 0) logger?.info?.("[pstack] \u539F\u751F\u5DE5\u5177\u6865\u5DF2\u6CE8\u518C\uFF1A" + registeredNames.join("\u3001"));
  let released = false;
  return () => {
    if (released) return;
    released = true;
    for (const disposer of disposers.reverse()) disposeRegistration(disposer);
  };
}

// src/host/provider.ts
import fs2 from "node:fs";
import path2 from "node:path";

// src/host/adapter.ts
var ADAPTER_VERSION = 2;

// src/shared/types.ts
var SKILL_GROUPS = [
  { id: "start", label: "\u5F00\u59CB\u4E0E\u534F\u4F5C" },
  { id: "understand", label: "\u7406\u89E3\u4E0E\u590D\u76D8" },
  { id: "build", label: "\u8BBE\u8BA1\u4E0E\u5B9E\u65BD" },
  { id: "review", label: "\u8BC4\u5BA1\u4E0E\u5199\u4F5C" },
  { id: "verify", label: "\u9A8C\u8BC1\u4E0E\u7EF4\u62A4" },
  { id: "principles", label: "\u5DE5\u4F5C\u539F\u5219" }
];

// src/host/runtime-schema.ts
function record(value) {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
function text(value, field) {
  if (typeof value !== "string" || value.trim() === "") throw new Error("\u8FD0\u884C\u65F6\u5B57\u6BB5\u7F3A\u5931\u6216\u4E0D\u662F\u975E\u7A7A\u5B57\u7B26\u4E32\uFF1A" + field);
  return value;
}
function optionalText(value, field) {
  if (value === void 0) return void 0;
  return text(value, field);
}
function strings(value, field) {
  if (!Array.isArray(value) || value.some((item) => typeof item !== "string")) throw new Error("\u8FD0\u884C\u65F6\u5B57\u6BB5\u4E0D\u662F\u5B57\u7B26\u4E32\u6570\u7EC4\uFF1A" + field);
  const out = [];
  for (const item of value) if (typeof item === "string") out.push(item);
  return out;
}
function group(value, field) {
  if (typeof value !== "string") throw new Error("\u8FD0\u884C\u65F6\u5B57\u6BB5\u4E0D\u662F\u5206\u7EC4\uFF1A" + field);
  for (const item of SKILL_GROUPS) if (item.id === value) return item.id;
  throw new Error("\u8FD0\u884C\u65F6\u5B57\u6BB5\u4E0D\u662F\u5DF2\u77E5\u5206\u7EC4\uFF1A" + field);
}
function parsedObject(raw, label) {
  const value = JSON.parse(raw);
  if (!record(value)) throw new Error(label + " \u9876\u5C42\u5FC5\u987B\u662F\u5BF9\u8C61");
  return value;
}
function parseRuntimeManifest(raw) {
  const value = parsedObject(raw, "\u8FD0\u884C\u65F6\u6E05\u5355");
  if (typeof value.schemaVersion !== "number" || typeof value.adapterVersion !== "number") throw new Error("\u8FD0\u884C\u65F6\u6E05\u5355\u7248\u672C\u5B57\u6BB5\u5FC5\u987B\u662F\u6570\u5B57");
  if (value.generator !== "dsh-pstack") throw new Error("\u8FD0\u884C\u65F6\u6E05\u5355\u4E0D\u662F\u7531 dsh-pstack \u751F\u6210");
  const sourceDigest = text(value.sourceDigest, "sourceDigest");
  if (!Array.isArray(value.skills)) throw new Error("\u8FD0\u884C\u65F6\u6E05\u5355 skills \u5FC5\u987B\u662F\u6570\u7EC4");
  const skills = [];
  for (const item of value.skills) {
    if (!record(item)) throw new Error("\u8FD0\u884C\u65F6\u6280\u80FD\u6761\u76EE\u5FC5\u987B\u662F\u5BF9\u8C61");
    const id = text(item.id, "skill.id");
    const externalTools = optionalText(item.externalTools, id + ".externalTools");
    const note = optionalText(item.note, id + ".note");
    skills.push({
      id,
      dshName: text(item.dshName, id + ".dshName"),
      title: text(item.title, id + ".title"),
      summary: text(item.summary, id + ".summary"),
      group: group(item.group, id + ".group"),
      keywords: strings(item.keywords, id + ".keywords"),
      dependencies: strings(item.dependencies, id + ".dependencies"),
      file: text(item.file, id + ".file"),
      directory: text(item.directory, id + ".directory"),
      ...externalTools === void 0 ? {} : { externalTools },
      ...note === void 0 ? {} : { note }
    });
  }
  return { schemaVersion: value.schemaVersion, generator: "dsh-pstack", adapterVersion: value.adapterVersion, sourceDigest, skills };
}

// src/host/generator.ts
var RUNTIME_SCHEMA_VERSION = 1;
var RUNTIME_MANIFEST = "manifest.json";

// src/host/provider.ts
var PROVIDER_NAME = "pstack";
var PSTACK_SKILL_SOURCE = "pstack";
var PSTACK_SKILL_RANK = 650;
var INVOCATION = Object.freeze({ modelInvocable: false, userInvocable: true });
function abortError() {
  const error = new Error("pstack \u6280\u80FD\u67E5\u627E\u5DF2\u53D6\u6D88");
  error.name = "AbortError";
  return error;
}
function readManifest(runtimeRoot) {
  const file = path2.join(runtimeRoot, RUNTIME_MANIFEST);
  let manifest;
  try {
    manifest = parseRuntimeManifest(fs2.readFileSync(file, "utf8"));
  } catch (cause) {
    throw new Error(`pstack \u8FD0\u884C\u65F6\u6E05\u5355\u4E0D\u53EF\u7528\uFF1A${file}\uFF08${cause instanceof Error ? cause.message : String(cause)}\uFF09`);
  }
  if (manifest.schemaVersion !== RUNTIME_SCHEMA_VERSION || manifest.adapterVersion !== ADAPTER_VERSION) {
    throw new Error("pstack \u8FD0\u884C\u65F6\u526F\u672C\u7248\u672C\u4E0D\u5339\u914D\uFF0C\u8BF7\u91CD\u65B0\u6784\u5EFA\u63D2\u4EF6");
  }
  const seen = /* @__PURE__ */ new Set();
  for (const skill of manifest.skills) {
    if (seen.has(skill.dshName) || seen.has(skill.id)) throw new Error("pstack \u8FD0\u884C\u65F6\u6E05\u5355\u5B58\u5728\u91CD\u590D\u6280\u80FD\uFF1A" + skill.id);
    seen.add(skill.dshName);
    seen.add(skill.id);
    if (!/^pstack-[a-z0-9]+(?:-[a-z0-9]+)*$/u.test(skill.dshName)) throw new Error("pstack \u8FD0\u884C\u65F6\u6280\u80FD\u540D\u4E0D\u5408\u6CD5\uFF1A" + skill.dshName);
    if (!skill.title || !skill.summary || !skill.file || !skill.directory) throw new Error("pstack \u8FD0\u884C\u65F6\u5143\u6570\u636E\u4E0D\u5B8C\u6574\uFF1A" + skill.id);
  }
  return manifest;
}
function candidateOf(skill, runtimeRoot) {
  const absoluteDirectory = path2.resolve(runtimeRoot, skill.directory);
  return {
    name: skill.dshName,
    description: skill.title + "\uFF1A" + skill.summary,
    invocation: INVOCATION,
    provider: PROVIDER_NAME,
    source: PSTACK_SKILL_SOURCE,
    rank: PSTACK_SKILL_RANK,
    locator: skill.id,
    path: path2.join(absoluteDirectory, "SKILL.md"),
    resourceBase: { kind: "directory", path: absoluteDirectory },
    metadata: { id: skill.id, title: skill.title, group: skill.group, keywords: [...skill.keywords], dependencies: [...skill.dependencies], ...skill.externalTools ? { externalTools: skill.externalTools } : {}, ...skill.note ? { note: skill.note } : {} }
  };
}
function createPstackProvider(options) {
  const runtimeRoot = path2.resolve(options.runtimeRoot);
  const manifest = readManifest(runtimeRoot);
  const skills = new Map(manifest.skills.map((skill) => [skill.dshName, candidateOf(skill, runtimeRoot)]));
  const byId = new Map(manifest.skills.map((skill) => [skill.id, skill.dshName]));
  let disposed = false;
  let listCalls = 0;
  let getCalls = 0;
  let control = null;
  const provider = {
    name: PROVIDER_NAME,
    stats: {
      get listCalls() {
        return listCalls;
      },
      get getCalls() {
        return getCalls;
      }
    },
    async list(lookup) {
      if (lookup?.signal?.aborted) throw abortError();
      listCalls += 1;
      if (disposed) return [];
      return [...skills.values()];
    },
    async get(input, lookup) {
      if (lookup?.signal?.aborted) throw abortError();
      if (disposed) return void 0;
      const locator = typeof input === "object" && input !== null && "locator" in input ? input.locator : void 0;
      const candidateName = typeof input === "object" && input !== null && "name" in input ? input.name : void 0;
      const id = typeof locator === "string" ? locator : void 0;
      const name2 = id ? byId.get(id) : typeof candidateName === "string" ? candidateName : void 0;
      const resolved = name2 ? skills.get(name2) : void 0;
      if (!resolved) return void 0;
      getCalls += 1;
      try {
        const raw = await fs2.promises.readFile(resolved.path, "utf8");
        const parsed = parseMarkdown(raw);
        if (parsed.meta.name !== resolved.name || parsed.body === "") {
          options.logger?.warn?.(`[pstack] \u8FD0\u884C\u65F6\u6280\u80FD ${resolved.locator}\uFF08${resolved.name}\uFF09\u7684 frontmatter \u6216\u6B63\u6587\u65E0\u6548\uFF0C\u5DF2\u62D2\u7EDD\u52A0\u8F7D`);
          return void 0;
        }
        return {
          name: resolved.name,
          description: resolved.description,
          invocation: INVOCATION,
          provider: PROVIDER_NAME,
          source: PSTACK_SKILL_SOURCE,
          path: resolved.path,
          resourceBase: resolved.resourceBase,
          metadata: resolved.metadata,
          content: parsed.body
        };
      } catch (cause) {
        options.logger?.warn?.(`[pstack] \u65E0\u6CD5\u8BFB\u53D6\u8FD0\u884C\u65F6\u6280\u80FD ${resolved.locator}\uFF08${resolved.name}\uFF09\uFF1A${cause instanceof Error ? cause.message : String(cause)}`);
        return void 0;
      }
    },
    attachControl(value) {
      control = value;
      return Boolean(control && typeof control === "object" && "invalidate" in control && typeof control.invalidate === "function");
    },
    dispose() {
      disposed = true;
      control = null;
    }
  };
  return provider;
}

// src/index.ts
var name = "pstack";
var inject = [];
function warn(ctx, message) {
  try {
    ctx.logger?.warn?.(message);
  } catch {
  }
}
function installSkills(ctx, runtimeRoot) {
  const skills = ctx.skills;
  if (!skills || typeof skills.registerProvider !== "function") {
    warn(ctx, "[pstack] \u6280\u80FD\u670D\u52A1\u4E0D\u53EF\u7528\uFF0Cpstack \u6280\u80FD\u5165\u53E3\u672A\u6CE8\u518C\u3002");
    return;
  }
  let provider;
  const register = () => {
    try {
      provider = createPstackProvider({ runtimeRoot, logger: ctx.logger });
      const unregister = skills.registerProvider((control) => {
        provider?.attachControl(control);
        return provider;
      });
      return () => {
        provider?.dispose();
        try {
          void unregister?.();
        } catch {
        }
      };
    } catch (cause) {
      provider?.dispose();
      throw cause;
    }
  };
  try {
    if (typeof ctx.effect === "function") ctx.effect(register, "pstack.skill-provider");
    else register();
    ctx.logger?.info?.("[pstack] \u5DF2\u6CE8\u518C " + PROVIDER_NAME + "\uFF1A\u6280\u80FD\u53EA\u5728\u7528\u6237\u663E\u5F0F\u8C03\u7528\u65F6\u6309\u9700\u52A0\u8F7D");
  } catch (cause) {
    warn(ctx, "[pstack] \u6280\u80FD\u63D0\u4F9B\u65B9\u672A\u6CE8\u518C\uFF1A" + (cause instanceof Error ? cause.message : String(cause)));
  }
}
function installBridge(ctx, runtimeRoot) {
  try {
    const register = () => installNativeBridge(ctx, { runtimeRoot, ...ctx.logger === void 0 ? {} : { logger: ctx.logger } });
    if (typeof ctx.effect === "function") ctx.effect(register, "pstack.native-bridge");
    else register();
  } catch (cause) {
    warn(ctx, "[pstack] \u539F\u751F\u5DE5\u5177\u6865\u521D\u59CB\u5316\u5931\u8D25\uFF1A" + (cause instanceof Error ? cause.message : String(cause)));
  }
}
function apply(ctx) {
  try {
    const runtimeRoot = fileURLToPath(new URL("../runtime/", import.meta.url));
    if (typeof ctx.inject === "function") {
      ctx.inject(["skills"], (serviceCtx) => {
        installSkills(serviceCtx, runtimeRoot);
      });
      ctx.inject(["tools", "subagents", "llm"], (serviceCtx) => {
        installBridge(serviceCtx, runtimeRoot);
      });
    } else {
      installSkills(ctx, runtimeRoot);
      installBridge(ctx, runtimeRoot);
    }
  } catch (cause) {
    warn(ctx, "[pstack] \u63D2\u4EF6\u521D\u59CB\u5316\u5931\u8D25\uFF1A" + (cause instanceof Error ? cause.message : String(cause)));
  }
}
var index_default = { name, inject, apply };
export {
  apply,
  index_default as default,
  inject,
  name
};
