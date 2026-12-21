// src/index.ts
import { fileURLToPath } from "node:url";

// src/host/provider.ts
import fs from "node:fs";
import path from "node:path";

// src/host/adapter.ts
var ADAPTER_VERSION = 1;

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
  const file = path.join(runtimeRoot, RUNTIME_MANIFEST);
  let manifest;
  try {
    manifest = parseRuntimeManifest(fs.readFileSync(file, "utf8"));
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
  const absoluteDirectory = path.resolve(runtimeRoot, skill.directory);
  return {
    name: skill.dshName,
    description: skill.title + "\uFF1A" + skill.summary,
    invocation: INVOCATION,
    provider: PROVIDER_NAME,
    source: PSTACK_SKILL_SOURCE,
    rank: PSTACK_SKILL_RANK,
    locator: skill.id,
    path: path.join(absoluteDirectory, "SKILL.md"),
    resourceBase: { kind: "directory", path: absoluteDirectory },
    metadata: { id: skill.id, title: skill.title, group: skill.group, keywords: [...skill.keywords], dependencies: [...skill.dependencies], ...skill.externalTools ? { externalTools: skill.externalTools } : {}, ...skill.note ? { note: skill.note } : {} }
  };
}
function createPstackProvider(options) {
  const runtimeRoot = path.resolve(options.runtimeRoot);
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
        const raw = await fs.promises.readFile(resolved.path, "utf8");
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
function install(ctx) {
  const skills = ctx.skills;
  if (!skills || typeof skills.registerProvider !== "function") {
    warn(ctx, "[pstack] \u6280\u80FD\u670D\u52A1\u4E0D\u53EF\u7528\uFF0Cpstack \u6280\u80FD\u5165\u53E3\u672A\u6CE8\u518C\u3002");
    return;
  }
  let provider;
  const register = () => {
    try {
      const runtimeRoot = fileURLToPath(new URL("../runtime/", import.meta.url));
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
    ctx.logger?.info?.(`[pstack] \u5DF2\u6CE8\u518C ${PROVIDER_NAME}\uFF1A\u6280\u80FD\u53EA\u5728\u7528\u6237\u663E\u5F0F\u8C03\u7528\u65F6\u6309\u9700\u52A0\u8F7D`);
  } catch (cause) {
    warn(ctx, `[pstack] \u6280\u80FD\u63D0\u4F9B\u65B9\u672A\u6CE8\u518C\uFF1A${cause instanceof Error ? cause.message : String(cause)}`);
  }
}
function apply(ctx) {
  try {
    if (typeof ctx.inject === "function") {
      ctx.inject(["skills"], (serviceCtx) => {
        install(serviceCtx);
      });
    } else {
      install(ctx);
    }
  } catch (cause) {
    warn(ctx, `[pstack] \u6280\u80FD\u63D0\u4F9B\u65B9\u521D\u59CB\u5316\u5931\u8D25\uFF1A${cause instanceof Error ? cause.message : String(cause)}`);
  }
}
var index_default = { name, inject, apply };
export {
  apply,
  index_default as default,
  inject,
  name
};
