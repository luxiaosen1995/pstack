// src/index.ts
import { fileURLToPath } from "node:url";

// src/host/provider.ts
import fs from "node:fs";
import path from "node:path";

// src/host/adapter.ts
var ADAPTER_VERSION = 1;

// src/host/frontmatter.ts
var FRONTMATTER_RE = /^\uFEFF?---\r?\n([\s\S]*?)\r?\n---\r?\n?/u;
function parseMarkdown(text) {
  const match = FRONTMATTER_RE.exec(text);
  if (!match) return { meta: {}, body: text.replace(/^\uFEFF/u, "").trim() };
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
  return { meta, body: text.slice(match[0].length).trim() };
}

// src/shared/catalog.ts
var P = (name2) => "principle-" + name2;
var PRINCIPLES = [
  P("laziness-protocol"),
  P("foundational-thinking"),
  P("redesign-from-first-principles"),
  P("attack-the-premise"),
  P("subtract-before-you-add"),
  P("minimize-reader-load"),
  P("outcome-oriented-execution"),
  P("experience-first"),
  P("exhaust-the-design-space"),
  P("build-the-lever"),
  P("model-the-domain"),
  P("boundary-discipline"),
  P("type-system-discipline"),
  P("make-operations-idempotent"),
  P("migrate-callers-then-delete-legacy-apis"),
  P("separate-before-serializing-shared-state"),
  P("prove-it-works"),
  P("fix-root-causes"),
  P("sequence-verifiable-units"),
  P("test-behavior-not-implementation"),
  P("explain-the-number"),
  P("guard-the-context-window"),
  P("never-block-on-the-human"),
  P("encode-lessons-in-structure")
];
var SKILL_CATALOG = [
  { id: "poteto-mode", title: "Poteto \u6A21\u5F0F", summary: "\u975E\u7410\u788E\u4EFB\u52A1\u7684\u9ED8\u8BA4\u5DE5\u4F5C\u65B9\u5F0F\uFF1A\u89C4\u5212\u3001\u59D4\u6D3E\u3001\u9A8C\u8BC1\u4E00\u628A\u6293\u3002", group: "start", keywords: ["\u5DE5\u4F5C\u98CE\u683C", "\u9ED8\u8BA4\u6A21\u5F0F", "poteto"], dependencies: ["why", "architect", "arena", "swarm", "interrogate", "unslop", "technical-writing", "no-comments", "benchmark-checklist", "show-me-your-work", "figure-it-out", "tdd", ...PRINCIPLES] },
  { id: "poteto-help", title: "\u4F7F\u7528\u5411\u5BFC", summary: "\u4E0D\u786E\u5B9A\u4ECE\u54EA\u5F00\u59CB\uFF1F\u5148\u8BF4\u6E05\u4F60\u8981\u505A\u4EC0\u4E48\uFF0C\u518D\u6311\u4E00\u4E2A\u80FD\u76F4\u63A5\u7528\u7684\u63D0\u793A\u8BCD\u3002", group: "start", keywords: ["\u5E2E\u52A9", "\u600E\u4E48\u7528", "\u9009\u62E9\u6280\u80FD", "\u5165\u95E8"], dependencies: [] },
  { id: "in-your-own-words", title: "\u7528\u4F60\u7684\u8BDD\u8BF4\u76EE\u6807", summary: "\u52A8\u624B\u524D\u8BA9\u667A\u80FD\u4F53\u5148\u590D\u8FF0\u5B83\u7406\u89E3\u7684\u76EE\u6807\u548C\u95EE\u9898\u3002", group: "start", keywords: ["\u590D\u8FF0", "\u76EE\u6807", "\u5BF9\u9F50", "\u7406\u89E3"], dependencies: [] },
  { id: "sharpen", title: "\u6253\u78E8\u63D0\u793A\u8BCD", summary: "\u628A\u63D0\u793A\u8BCD\u5199\u6DF1\u800C\u4E0D\u662F\u5199\u957F\uFF0C\u8FD4\u56DE\u53EF\u76F4\u63A5\u53D1\u9001\u7684\u7248\u672C\u3002", group: "start", keywords: ["\u63D0\u793A\u8BCD", "\u6539\u5199", "\u52A0\u6DF1", "prompt"], dependencies: [] },
  { id: "reframe", title: "\u91CD\u65B0\u8868\u8FF0\u95EE\u9898", summary: "\u8BF4\u4E0D\u6E05\u81EA\u5DF1\u5728\u6784\u5EFA\u4EC0\u4E48\u65F6\uFF0C\u4ECE\u6587\u4EF6\u548C\u8868\u8FF0\u91CC\u627E\u51FA\u66F4\u51C6\u786E\u7684\u95EE\u9898\u4E0E\u672F\u8BED\u3002", group: "start", keywords: ["\u95EE\u9898\u5B9A\u4E49", "\u6539\u5199", "\u672F\u8BED", "\u6362\u4E00\u79CD\u8BF4\u6CD5"], dependencies: [] },
  { id: "setup-pstack", title: "\u914D\u7F6E\u6280\u80FD\u6A21\u578B", summary: "\u4E3A pstack \u7684\u4E0D\u540C\u89D2\u8272\u6311\u9009\u53EF\u7528\u6A21\u578B\u5E76\u8BB0\u5F55\u504F\u597D\u3002", group: "start", keywords: ["\u6A21\u578B", "\u914D\u7F6E", "\u5B89\u88C5", "\u8BBE\u7F6E"], dependencies: [], note: "\u9996\u7248\u4EC5\u5728\u4F60\u660E\u786E\u9009\u62E9\u65F6\u8FD0\u884C\uFF1B\u4E0D\u4F1A\u81EA\u52A8\u6539\u52A8 DSH \u7684\u6A21\u578B\u8BBE\u7F6E\u3002" },
  { id: "automate-me", title: "\u5B9A\u5236\u6211\u7684\u6A21\u5F0F", summary: "\u4ECE\u771F\u5B9E\u5DE5\u4F5C\u8BB0\u5F55\u91CC\u63D0\u70BC\u4F60\u7684\u505A\u4E8B\u65B9\u5F0F\uFF0C\u8D77\u8349\u4E13\u5C5E\u6A21\u5F0F\u6280\u80FD\u3002", group: "start", keywords: ["\u4E2A\u6027\u5316", "\u5DE5\u4F5C\u4E60\u60EF", "\u81EA\u5B9A\u4E49", "\u6A21\u5F0F"], dependencies: ["poteto-mode", "unslop"], note: "DSH \u6CA1\u6709\u5185\u7F6E create-skill\uFF0C\u6309\u6B63\u6587\u4E2D\u7684\u901A\u7528\u7F16\u5199\u6307\u5F15\u5904\u7406\u3002" },
  { id: "how", title: "\u4EE3\u7801\u5982\u4F55\u5DE5\u4F5C", summary: "\u9010\u6B65\u8BB2\u6E05\u4E00\u4E2A\u5B50\u7CFB\u7EDF\u3001\u8C03\u7528\u6D41\u7A0B\u6216\u4EE3\u7801\u5F52\u5C5E\u3002", group: "understand", keywords: ["\u539F\u7406", "\u8D70\u8BFB", "\u67B6\u6784", "\u6D41\u7A0B", "\u600E\u4E48\u5DE5\u4F5C"], dependencies: [] },
  { id: "why", title: "\u4E3A\u4EC0\u4E48\u8FD9\u6837\u8BBE\u8BA1", summary: "\u4ECE\u63D0\u4EA4\u3001\u8BA8\u8BBA\u548C\u4FEE\u6539\u8BB0\u5F55\u91CC\u8FFD\u8BBE\u8BA1\u7406\u7531\uFF0C\u533A\u5206\u8BC1\u636E\u4E0E\u63A8\u65AD\u3002", group: "understand", keywords: ["\u539F\u56E0", "\u51B3\u7B56", "\u5386\u53F2", "\u53D6\u820D", "\u8BBE\u8BA1\u7406\u7531"], dependencies: [] },
  { id: "teach", title: "\u771F\u6B63\u7406\u89E3\u5B83", summary: "\u8054\u5408 how \u548C why \u6DF1\u5165\u8C03\u7814\uFF0C\u518D\u7528\u56FE\u548C\u8BB2\u8FF0\u8BA9\u4EBA\u771F\u6B63\u7406\u89E3\u3002", group: "understand", keywords: ["\u8BB2\u89E3", "\u6559\u5B66", "\u5B66\u4E60", "\u770B\u61C2", "\u89E3\u91CA"], dependencies: ["how", "why", "unslop"], externalTools: "\u56FE\u50CF\u751F\u6210\uFF08\u90E8\u5206\u573A\u666F\uFF09" },
  { id: "recall", title: "\u91CD\u5EFA\u8FD1\u671F\u4E0A\u4E0B\u6587", summary: "\u4ECE\u804A\u5929\u5386\u53F2\u548C\u5171\u4EAB\u8BB0\u5F55\u91CC\u627E\u56DE\u67D0\u4E2A\u4E3B\u9898\u7684\u8FD1\u671F\u8FDB\u5C55\u3002", group: "understand", keywords: ["\u56DE\u5FC6", "\u5386\u53F2", "\u4E0A\u4E0B\u6587", "\u7EE7\u7EED\u5DE5\u4F5C"], dependencies: ["poteto-mode", "unslop"] },
  { id: "ketchup", title: "\u8FDB\u5EA6\u901F\u89C8", summary: "\u7528\u5E73\u5B9E\u7684\u8BDD\u548C\u5C0F\u56FE\u603B\u7ED3\u4E0A\u6B21\u53D1\u8A00\u540E\u7684\u53D8\u5316\u4E0E\u5F85\u51B3\u5B9A\u4E8B\u9879\u3002", group: "understand", keywords: ["\u8FDB\u5C55", "\u6C47\u603B", "\u72B6\u6001", "\u5F85\u51B3\u5B9A", "\u8FD1\u51B5"], dependencies: ["bro"] },
  { id: "ketchup-video", title: "\u89C6\u9891\u8FDB\u5EA6\u901F\u89C8", summary: "\u628A\u8FDB\u5EA6\u56DE\u987E\u505A\u6210\u5E26\u5B57\u5E55\u7684\u77ED\u7247\uFF0C\u5E76\u5217\u51FA\u7B49\u4F60\u62CD\u677F\u7684\u51B3\u5B9A\u3002", group: "understand", keywords: ["\u89C6\u9891", "\u5E7B\u706F\u7247", "\u8FDB\u5C55", "\u6C47\u62A5"], dependencies: ["ketchup", "bro"], externalTools: "\u89C6\u9891\u6E32\u67D3\u5DE5\u5177" },
  { id: "bro", title: "\u8BF4\u4EBA\u8BDD", summary: "\u7528\u5927\u767D\u8BDD\u91CD\u8FF0\u4E0A\u4E00\u6761\u6D88\u606F\uFF0C\u4E0D\u7528\u884C\u8BDD\u3002", group: "understand", keywords: ["\u901A\u4FD7", "\u89E3\u91CA", "\u5927\u767D\u8BDD", "\u7B80\u5316"], dependencies: [] },
  { id: "reflect", title: "\u590D\u76D8\u5E76\u6C89\u6DC0", summary: "\u957F\u4EFB\u52A1\u7ED3\u675F\u540E\uFF0C\u628A\u6709\u6548\u505A\u6CD5\u53D8\u6210\u7ECF\u4F60\u786E\u8BA4\u7684\u6280\u80FD\u4FEE\u6539\u3002", group: "understand", keywords: ["\u590D\u76D8", "\u603B\u7ED3", "\u6539\u8FDB", "\u6C89\u6DC0"], dependencies: ["poteto-mode"] },
  { id: "architect", title: "\u5148\u628A\u8BBE\u8BA1\u753B\u6E05", summary: "\u5199\u8DE8\u51FD\u6570\u8FB9\u754C\u7684\u4EE3\u7801\u524D\uFF0C\u5148\u5B9A\u8C03\u7528\u65B9\u5F0F\u3001\u7C7B\u578B\u548C\u6A21\u5757\u5F62\u72B6\u3002", group: "build", keywords: ["\u67B6\u6784", "\u8BBE\u8BA1", "\u63A5\u53E3", "\u7C7B\u578B", "\u6A21\u5757"], dependencies: ["arena"] },
  { id: "arena", title: "\u5E76\u884C\u5019\u9009\u6BD4\u62FC", summary: "\u540C\u4E00\u4EFB\u52A1\u5E76\u884C\u751F\u6210\u591A\u4E2A\u5019\u9009\uFF0C\u518D\u9009\u4E00\u4E2A\u57FA\u7840\u7248\u672C\u5AC1\u63A5\u4EAE\u70B9\u3002", group: "build", keywords: ["\u5019\u9009", "\u6BD4\u8D5B", "\u5BF9\u6BD4", "\u5E76\u884C", "\u6700\u5F3A"], dependencies: [] },
  { id: "swarm", title: "\u5E76\u884C\u5207\u5206\u5DE5\u4F5C", summary: "\u628A\u4E0D\u540C\u5207\u7247\u4EA4\u7ED9\u591A\u4E2A\u5DE5\u4F5C\u8005\uFF0C\u6700\u540E\u6C47\u603B\u6210\u4E00\u4EFD\u62A5\u544A\u3002", group: "build", keywords: ["\u5E76\u884C", "\u5206\u5DE5", "\u8702\u7FA4", "\u6C47\u603B"], dependencies: [] },
  { id: "interrogate", title: "\u5BF9\u6297\u5F0F\u6311\u9519", summary: "\u8BA9\u4E0D\u540C\u6A21\u578B\u5BA1 diff\uFF0C\u53EA\u4FDD\u7559\u7ECF\u8FD0\u884C\u8BC1\u5B9E\u7684\u95EE\u9898\u3002", group: "build", keywords: ["\u5BA1\u67E5", "\u5BF9\u6297", "\u627E\u9519", "\u76F2\u70B9", "\u8D28\u7591"], dependencies: ["in-your-own-words", "arena"] },
  { id: "blast-radius", title: "\u8BC4\u4F30\u5F71\u54CD\u8303\u56F4", summary: "\u53D1\u5E03\u6539\u52A8\u524D\u627E\u51FA\u53EF\u80FD\u88AB\u6CE2\u53CA\u7684\u5730\u65B9\uFF0C\u5E76\u7528\u8FD0\u884C\u7ED3\u679C\u8BC1\u660E\u5173\u952E\u5224\u65AD\u3002", group: "build", keywords: ["\u5F71\u54CD\u9762", "\u56DE\u5F52", "\u7834\u574F", "\u98CE\u9669", "\u5F71\u54CD"], dependencies: ["arena", "how", "why", "unslop"] },
  { id: "tdd", title: "\u6D4B\u8BD5\u9A71\u52A8\u4FEE\u590D", summary: "\u6709\u4FBF\u5B9C\u7684\u672C\u5730\u6D4B\u8BD5\u8DEF\u5F84\u65F6\uFF0C\u5148\u5199\u5931\u8D25\u6D4B\u8BD5\uFF0C\u518D\u4FEE\u590D\u3002", group: "build", keywords: ["\u6D4B\u8BD5", "\u7EA2\u7EFF", "\u4FEE\u590D", "\u5148\u5199\u6D4B\u8BD5"], dependencies: [] },
  { id: "figure-it-out", title: "\u4E3A\u96BE\u9898\u8BBE\u8BA1\u64CD\u4F5C\u624B\u518C", summary: "\u73B0\u6709\u624B\u518C\u90FD\u4E0D\u5408\u9002\u65F6\uFF0C\u8BBE\u8BA1\u4E00\u5957\u53EF\u5BA1\u8BA1\u7684\u591A\u9636\u6BB5\u6267\u884C\u65B9\u6CD5\u3002", group: "build", keywords: ["\u590D\u6742\u4EFB\u52A1", "\u5927\u6539\u52A8", "\u8BA1\u5212", "\u624B\u518C", "\u8FC1\u79FB"], dependencies: ["poteto-mode", "architect", "show-me-your-work"] },
  { id: "show-me-your-work", title: "\u7559\u4E0B\u51B3\u7B56\u8F68\u8FF9", summary: "\u628A\u5173\u952E\u51B3\u5B9A\u548C\u8BC1\u636E\u8BB0\u8FDB\u53EF\u63D0\u4EA4\u7684\u8BB0\u5F55\uFF0C\u65B9\u4FBF\u522B\u4EBA\u590D\u67E5\u3002", group: "build", keywords: ["\u8F68\u8FF9", "\u8BB0\u5F55", "\u51B3\u7B56", "\u5BA1\u8BA1", "\u6C47\u62A5"], dependencies: ["poteto-mode", "unslop", "why"] },
  { id: "benchmark-checklist", title: "\u5BA1\u89C6\u6027\u80FD\u6570\u5B57", summary: "\u62A5\u544A\u6216\u4F9D\u636E\u6D4B\u91CF\u6570\u5B57\u524D\uFF0C\u5148\u68C0\u67E5\u9650\u5236\u56E0\u7D20\u3001\u8BEF\u5DEE\u4E0E\u91CD\u590D\u6027\u3002", group: "build", keywords: ["\u6027\u80FD", "\u57FA\u51C6", "\u52A0\u901F", "\u6D4B\u91CF", "\u6570\u5B57"], dependencies: [] },
  { id: "make-bot-ui", title: "\u505A\u673A\u5668\u4EBA\u63A7\u5236\u9875", summary: "\u505A\u4E00\u4E2A\u6309\u94AE\u901A\u8FC7 webhook \u5524\u9192 Grok Bot \u7684\u9875\u9762\uFF0C\u542B\u5BC6\u94A5\u4E0E\u7F51\u7EDC\u4EA4\u63A5\u3002", group: "build", keywords: ["\u9875\u9762", "\u4EEA\u8868\u677F", "webhook", "\u673A\u5668\u4EBA", "Tailscale"], dependencies: [], externalTools: "Grok Bot webhook \u4E0E Tailscale", note: "\u8FD8\u4F9D\u8D56 Cursor \u7684 update_state \u4E0E SendToUser\uFF1BDSH \u5F53\u524D\u6CA1\u6709\u5BF9\u5E94\u5DE5\u5177\u3002" },
  { id: "no-comments", title: "\u6E05\u7406\u591A\u4F59\u6CE8\u91CA", summary: "\u8BC4\u5BA1\u524D\u6E05\u6389\u6CE8\u91CA\uFF0C\u6D3E\u53D1\u8BC4\u5BA1\u4EE3\u7406\u5E76\u843D\u5B9E\u7ECF\u8BC1\u5B9E\u7684\u95EE\u9898\u3002", group: "review", keywords: ["\u6CE8\u91CA", "\u6E05\u7406", "\u4EE3\u7801\u5BA1\u67E5", "Comment Sicko"], dependencies: ["poteto-mode", "architect", P("fix-root-causes"), P("redesign-from-first-principles")] },
  { id: "no-prose", title: "\u5220\u6389\u5570\u55E6\u7684 Markdown", summary: "\u628A\u5199\u7ED9\u667A\u80FD\u4F53\u7684\u5197\u4F59\u89C4\u5219\u6539\u6210\u4EE3\u7801\u3001\u7C7B\u578B\u3001\u68C0\u67E5\u6216\u6D4B\u8BD5\u3002", group: "review", keywords: ["\u6587\u6863", "\u5197\u4F59", "\u524A\u51CF", "\u89C4\u5219", "Markdown"], dependencies: ["poteto-mode", P("encode-lessons-in-structure")] },
  { id: "unslop", title: "\u53BB\u6389 AI \u8154", summary: "\u6E05\u7406\u6587\u5B57\u91CC\u7684 AI \u5957\u8BDD\u3001\u586B\u5145\u8BED\u548C\u683C\u5F0F\u7834\u7EFD\u3002", group: "review", keywords: ["\u5199\u4F5C", "\u6DA6\u8272", "AI\u5473", "\u53BB\u5473", "\u6587\u98CE"], dependencies: [] },
  { id: "technical-writing", title: "\u6280\u672F\u5199\u4F5C\u89C4\u8303", summary: "\u7ED9\u6587\u6863\u3001README\u3001PR \u63CF\u8FF0\u548C\u63D0\u4EA4\u4FE1\u606F\u7528\u7684\u5206\u5C42\u5199\u4F5C\u6807\u51C6\u3002", group: "review", keywords: ["\u6587\u6863", "\u5199\u4F5C", "README", "PR", "\u89C4\u8303"], dependencies: ["unslop"] },
  { id: "correct", title: "\u8BA9\u9519\u8BEF\u4E0D\u518D\u91CD\u72AF", summary: "\u4ECE\u53CD\u590D\u51FA\u9519\u7684\u5386\u53F2\u91CC\u627E\u6839\u56E0\uFF0C\u4F18\u5148\u7528\u7ED3\u6784\u6216\u68C0\u67E5\u9632\u4F4F\u5B83\u3002", group: "review", keywords: ["\u7EA0\u9519", "\u9632\u590D\u53D1", "\u68C0\u67E5", "\u5386\u53F2\u9519\u8BEF"], dependencies: [] },
  { id: "typescript-best-practices", title: "TypeScript \u5B9E\u8DF5", summary: "\u8BFB\u6216\u6539 TypeScript \u65F6\uFF0C\u628A\u7C7B\u578B\u7CFB\u7EDF\u7EAA\u5F8B\u843D\u5230\u5177\u4F53\u5199\u6CD5\u3002", group: "review", keywords: ["TypeScript", "\u7C7B\u578B", "TS", "\u6700\u4F73\u5B9E\u8DF5"], dependencies: [] },
  { id: "create-verification-skill", title: "\u521B\u5EFA\u9A8C\u8BC1\u6280\u80FD", summary: "\u4E3A\u9879\u76EE\u751F\u6210\u4E00\u4EFD\u53EF\u5B9E\u9645\u64CD\u4F5C\u5E94\u7528\u7684\u672C\u5730\u9A8C\u8BC1\u6280\u80FD\u4E0E\u529F\u80FD\u5730\u56FE\u3002", group: "verify", keywords: ["\u9A8C\u8BC1", "\u529F\u80FD\u5730\u56FE", "\u6D4B\u8BD5\u5E94\u7528", "\u751F\u6210\u6280\u80FD"], dependencies: ["maintain-verification-skill"] },
  { id: "maintain-verification-skill", title: "\u7EF4\u62A4\u9A8C\u8BC1\u6280\u80FD", summary: "\u68C0\u67E5\u9A8C\u8BC1\u6280\u80FD\u662F\u5426\u8DDF\u5E94\u7528\u73B0\u72B6\u8131\u8282\uFF0C\u5B9E\u9645\u8FD0\u884C\u5E76\u4FEE\u590D\u5DF2\u8BC1\u5B9E\u7684\u95EE\u9898\u3002", group: "verify", keywords: ["\u9A8C\u8BC1", "\u7EF4\u62A4", "\u6F02\u79FB", "\u529F\u80FD\u5730\u56FE"], dependencies: ["create-verification-skill"] },
  { id: "create-formal-verification-skill", title: "\u521B\u5EFA\u5F62\u5F0F\u5316\u9A8C\u8BC1", summary: "\u5BF9\u7ADE\u6001\u3001\u72B6\u6001\u673A\u7B49\u573A\u666F\uFF0C\u7528\u5408\u9002\u5DE5\u5177\u9A8C\u8BC1\u5173\u952E\u6027\u8D28\u5E76\u751F\u6210\u672C\u5730\u6280\u80FD\u3002", group: "verify", keywords: ["\u5F62\u5F0F\u5316", "\u8BC1\u660E", "\u5C5E\u6027", "\u7ADE\u6001", "\u9A8C\u8BC1"], dependencies: ["maintain-formal-verification-skill", "statechart"], externalTools: "\u9879\u76EE\u5BF9\u5E94\u7684\u9A8C\u8BC1\u5668\uFF08\u5982 TLC\u3001Lean 4\u3001SMT\uFF09" },
  { id: "maintain-formal-verification-skill", title: "\u7EF4\u62A4\u5F62\u5F0F\u5316\u9A8C\u8BC1", summary: "\u4EE3\u7801\u53D8\u5316\u540E\u91CD\u65B0\u5BF9\u9F50\u6A21\u578B\u4E0E\u8BC1\u660E\uFF0C\u5206\u6E05\u9A8C\u8BC1\u6F02\u79FB\u8FD8\u662F\u4EE3\u7801\u9519\u8BEF\u3002", group: "verify", keywords: ["\u5F62\u5F0F\u5316", "\u7EF4\u62A4", "\u8BC1\u660E", "\u6F02\u79FB", "\u9A8C\u8BC1"], dependencies: ["create-formal-verification-skill"], externalTools: "\u9879\u76EE\u5BF9\u5E94\u7684\u9A8C\u8BC1\u5668\uFF08\u5982 TLC\u3001Lean 4\u3001SMT\uFF09" },
  { id: "statechart", title: "\u770B\u61C2\u72B6\u6001\u673A\u4E0E\u8BC1\u660E", summary: "\u68C0\u67E5 TLA+ \u6A21\u578B\u6216 Lean 4 \u8BC1\u660E\uFF0C\u7528\u6700\u77ED\u8DEF\u5F84\u6807\u51FA\u8FDD\u89C4\u4E0E\u7F3A\u53E3\u3002", group: "verify", keywords: ["\u72B6\u6001\u673A", "TLA+", "Lean 4", "\u8BC1\u660E", "\u4E0D\u53D8\u91CF", "statechart"], dependencies: [], externalTools: "TLC \u6216 Lean 4" },
  { id: P("laziness-protocol"), title: "\u61D2\u60F0\u534F\u8BAE\uFF1A\u5C11\u5373\u662F\u591A", summary: "\u91CD\u6784\u6216\u5220\u6539\u65F6\u504F\u5411\u5220\u9664\uFF0C\u4F18\u5148\u80FD\u89E3\u51B3\u95EE\u9898\u7684\u6700\u5C0F\u6539\u52A8\u3002", group: "principles", keywords: ["\u61D2\u60F0", "\u6700\u5C0F\u6539\u52A8", "\u5220\u9664", "\u5C11\u5199\u4EE3\u7801"], dependencies: [] },
  { id: P("foundational-thinking"), title: "\u5148\u6253\u5730\u57FA", summary: "\u5199\u903B\u8F91\u524D\u5148\u5B9A\u6838\u5FC3\u7C7B\u578B\u4E0E\u6570\u636E\u7ED3\u6784\uFF0C\u60F3\u6E05\u5148\u540E\u548C\u5171\u4EAB\u72B6\u6001\u3002", group: "principles", keywords: ["\u57FA\u7840", "\u6570\u636E\u7ED3\u6784", "\u6838\u5FC3\u7C7B\u578B", "\u5730\u57FA"], dependencies: [] },
  { id: P("redesign-from-first-principles"), title: "\u4ECE\u7B2C\u4E00\u6027\u539F\u7406\u91CD\u8BBE", summary: "\u628A\u65B0\u9700\u6C42\u5F53\u6210\u7B2C\u4E00\u5929\u5C31\u5B58\u5728\u7684\u57FA\u7840\u524D\u63D0\uFF0C\u91CD\u65B0\u8BBE\u8BA1\u800C\u975E\u786C\u52A0\u3002", group: "principles", keywords: ["\u7B2C\u4E00\u6027\u539F\u7406", "\u91CD\u65B0\u8BBE\u8BA1", "\u91CD\u6784"], dependencies: [] },
  { id: P("attack-the-premise"), title: "\u5148\u68C0\u9A8C\u524D\u63D0", summary: "\u591A\u4E2A\u4FEE\u590D\u5171\u4EAB\u540C\u4E00\u524D\u63D0\u5374\u91CD\u590D\u5931\u8D25\u65F6\uFF0C\u76F4\u63A5\u68C0\u9A8C\u524D\u63D0\u518D\u7EE7\u7EED\u3002", group: "principles", keywords: ["\u524D\u63D0", "\u6839\u56E0", "\u91CD\u590D\u5931\u8D25", "\u5047\u8BBE"], dependencies: [] },
  { id: P("subtract-before-you-add"), title: "\u5148\u505A\u51CF\u6CD5", summary: "\u5148\u53BB\u6389\u65E0\u7528\u8D1F\u62C5\u4E0E\u91CD\u590D\u6821\u9A8C\uFF0C\u518D\u5728\u66F4\u7B80\u5355\u7684\u57FA\u7840\u4E0A\u6784\u5EFA\u3002", group: "principles", keywords: ["\u51CF\u6CD5", "\u7B80\u5316", "\u5220\u51CF", "\u590D\u7528"], dependencies: [] },
  { id: P("minimize-reader-load"), title: "\u964D\u4F4E\u9605\u8BFB\u8D1F\u62C5", summary: "\u51CF\u5C11\u5C42\u6570\u4E0E\u9690\u85CF\u72B6\u6001\uFF0C\u5408\u5E76\u5355\u8C03\u7528\u65B9\u5305\u88C5\uFF0C\u7F29\u5C0F\u53EF\u53D8\u4F5C\u7528\u57DF\u3002", group: "principles", keywords: ["\u53EF\u8BFB\u6027", "\u8BFB\u8005\u8D1F\u62C5", "\u7B80\u5316", "\u9690\u85CF\u72B6\u6001"], dependencies: [] },
  { id: P("outcome-oriented-execution"), title: "\u9762\u5411\u7ED3\u679C\u6267\u884C", summary: "\u91CD\u5199\u4E0E\u8FC1\u79FB\u671D\u76EE\u6807\u67B6\u6784\u6536\u655B\uFF0C\u4E0D\u7528\u4E00\u6B21\u6027\u517C\u5BB9\u5C42\u7EF4\u6301\u4E2D\u95F4\u72B6\u6001\u3002", group: "principles", keywords: ["\u8FC1\u79FB", "\u91CD\u5199", "\u76EE\u6807\u67B6\u6784", "\u6267\u884C"], dependencies: [] },
  { id: P("experience-first"), title: "\u4F53\u9A8C\u4F18\u5148", summary: "\u4F18\u5148\u8BA9\u7528\u6237\u7528\u5F97\u8212\u670D\uFF0C\u5B81\u53EF\u5C11\u4EA4\u4ED8\u51E0\u4E2A\u6253\u78E8\u597D\u7684\u529F\u80FD\u3002", group: "principles", keywords: ["\u4F53\u9A8C", "\u4EA7\u54C1", "\u8303\u56F4", "\u53D6\u820D"], dependencies: [] },
  { id: P("exhaust-the-design-space"), title: "\u7A77\u5C3D\u8BBE\u8BA1\u7A7A\u95F4", summary: "\u6CA1\u6709\u5148\u4F8B\u7684\u65B0\u51B3\u5B9A\uFF0C\u5148\u505A\u4E24\u4E09\u4E2A\u4EE3\u8868\u539F\u578B\u518D\u6BD4\u8F83\u62CD\u677F\u3002", group: "principles", keywords: ["\u539F\u578B", "\u63A2\u7D22", "\u8BBE\u8BA1\u7A7A\u95F4", "\u6BD4\u8F83"], dependencies: [] },
  { id: P("build-the-lever"), title: "\u6253\u9020\u6760\u6746", summary: "\u7528\u5DE5\u5177\u5B8C\u6210\u6216\u8BC1\u660E\u975E\u7410\u788E\u5DE5\u4F5C\uFF1A\u811A\u672C\u3001\u751F\u6210\u5668\u3001codemod \u90FD\u53EF\u590D\u7528\u3002", group: "principles", keywords: ["\u5DE5\u5177", "\u81EA\u52A8\u5316", "\u811A\u672C", "\u6760\u6746"], dependencies: [] },
  { id: P("model-the-domain"), title: "\u4E3A\u9886\u57DF\u5EFA\u6A21", summary: "\u7528\u72B6\u6001\u673A\u3001\u7C7B\u578B\u6216\u8868\u8868\u8FBE\u9886\u57DF\u89C4\u5219\uFF0C\u4E0D\u6563\u843D\u6210\u6761\u4EF6\u5206\u652F\u3002", group: "principles", keywords: ["\u9886\u57DF\u6A21\u578B", "\u72B6\u6001\u673A", "\u7C7B\u578B", "\u7ED3\u6784"], dependencies: [] },
  { id: P("boundary-discipline"), title: "\u8FB9\u754C\u7EAA\u5F8B", summary: "\u6821\u9A8C\u96C6\u4E2D\u5728\u7CFB\u7EDF\u8FB9\u754C\uFF0C\u5185\u90E8\u4FE1\u4EFB\u7C7B\u578B\uFF0C\u4E1A\u52A1\u903B\u8F91\u4FDD\u6301\u7EAF\u51C0\u3002", group: "principles", keywords: ["\u8FB9\u754C", "\u6821\u9A8C", "\u9002\u914D\u5668", "\u9519\u8BEF\u5904\u7406"], dependencies: [] },
  { id: P("type-system-discipline"), title: "\u7C7B\u578B\u7CFB\u7EDF\u7EAA\u5F8B", summary: "\u8BA9\u975E\u6CD5\u72B6\u6001\u65E0\u6CD5\u8868\u8FBE\uFF0C\u7ED9\u8BED\u4E49\u503C\u6253\u54C1\u724C\u7C7B\u578B\uFF0C\u5728\u8FB9\u754C\u89E3\u6790\u6570\u636E\u3002", group: "principles", keywords: ["\u7C7B\u578B", "\u54C1\u724C\u7C7B\u578B", "\u7A77\u5C3D", "\u7C7B\u578B\u5B89\u5168"], dependencies: ["typescript-best-practices"] },
  { id: P("make-operations-idempotent"), title: "\u8BA9\u64CD\u4F5C\u53EF\u91CD\u590D", summary: "\u65E0\u8BBA\u4ECE\u54EA\u4E00\u6B65\u91CD\u8BD5\uFF0C\u6700\u7EC8\u90FD\u6536\u655B\u5230\u540C\u4E00\u4E2A\u72B6\u6001\u3002", group: "principles", keywords: ["\u5E42\u7B49", "\u91CD\u8BD5", "\u5BB9\u9519", "\u6700\u7EC8\u72B6\u6001"], dependencies: [] },
  { id: P("migrate-callers-then-delete-legacy-apis"), title: "\u5148\u8FC1\u8C03\u7528\u65B9\u518D\u5220\u65E7 API", summary: "\u540C\u4E00\u8F6E\u91CC\u8FC1\u79FB\u8C03\u7528\u65B9\u5E76\u5220\u9664\u65E7 API\uFF0C\u4E0D\u957F\u671F\u4FDD\u7559\u517C\u5BB9\u5C42\u3002", group: "principles", keywords: ["\u8FC1\u79FB", "\u65E7\u63A5\u53E3", "\u6E05\u7406", "\u5220\u9664"], dependencies: [] },
  { id: P("separate-before-serializing-shared-state"), title: "\u5148\u5206\u79BB\u5171\u4EAB\u72B6\u6001", summary: "\u5148\u6D88\u9664\u5171\u4EAB\uFF1B\u53EA\u6709\u5F53\u5355\u4E00\u5171\u4EAB\u5199\u5165\u8005\u662F\u73B0\u5B9E\u4E0D\u53D8\u91CF\u65F6\u624D\u4E32\u884C\u5316\u3002", group: "principles", keywords: ["\u5E76\u53D1", "\u5171\u4EAB\u72B6\u6001", "\u9694\u79BB", "\u5199\u5165\u8005"], dependencies: [] },
  { id: P("prove-it-works"), title: "\u8BC1\u660E\u5B83\u6709\u6548", summary: "\u5B8C\u6210\u4EFB\u52A1\u540E\uFF0C\u7528\u771F\u5B9E\u4EA7\u7269\u548C\u8FD0\u884C\u7ED3\u679C\u9A8C\u8BC1\uFF0C\u4E0D\u9760\u81EA\u62A5\u6216\u80FD\u7F16\u8BD1\u3002", group: "principles", keywords: ["\u9A8C\u8BC1", "\u8BC1\u636E", "\u771F\u5B9E\u8FD0\u884C", "\u9A8C\u6536"], dependencies: [] },
  { id: P("fix-root-causes"), title: "\u4FEE\u6839\u56E0", summary: "\u628A\u75C7\u72B6\u8FFD\u5230\u7CFB\u7EDF\u7B2C\u4E00\u6B21\u51FA\u9519\u7684\u5730\u65B9\uFF0C\u5728\u90A3\u91CC\u4FEE\u590D\u3002", group: "principles", keywords: ["\u6839\u56E0", "\u8C03\u8BD5", "\u4FEE\u590D", "\u75C7\u72B6"], dependencies: [] },
  { id: P("sequence-verifiable-units"), title: "\u62C6\u6210\u53EF\u9A8C\u8BC1\u5355\u5143", summary: "\u591A\u6B65\u9AA4\u5DE5\u4F5C\u5207\u6210\u53EF\u68C0\u67E5\u7684\u5C0F\u5355\u5143\uFF0C\u9010\u9879\u9A8C\u8BC1\u5E76\u5B89\u6392\u597D\u987A\u5E8F\u3002", group: "principles", keywords: ["\u62C6\u5206", "\u63D0\u4EA4", "\u68C0\u67E5", "\u987A\u5E8F"], dependencies: [] },
  { id: P("test-behavior-not-implementation"), title: "\u6D4B\u884C\u4E3A\u4E0D\u6D4B\u5B9E\u73B0", summary: "\u65AD\u8A00\u7528\u6237\u80FD\u89C2\u5BDF\u5230\u7684\u884C\u4E3A\uFF0C\u6539\u5185\u90E8\u5B9E\u73B0\u65F6\u6D4B\u8BD5\u4ECD\u5E94\u901A\u8FC7\u3002", group: "principles", keywords: ["\u6D4B\u8BD5", "\u884C\u4E3A", "\u5B9E\u73B0", "\u65AD\u8A00"], dependencies: [] },
  { id: P("explain-the-number"), title: "\u89E3\u91CA\u8FD9\u4E2A\u6570\u5B57", summary: "\u6D4B\u91CF\u6216\u5F15\u7528\u6570\u5B57\u524D\uFF0C\u5148\u627E\u9650\u5236\u56E0\u7D20\u3001\u8BEF\u5DEE\u548C\u6D4B\u9519\u5BF9\u8C61\u7684\u53EF\u80FD\u3002", group: "principles", keywords: ["\u6570\u5B57", "\u6307\u6807", "\u6027\u80FD", "\u6D4B\u91CF", "\u8BEF\u5DEE"], dependencies: ["benchmark-checklist"] },
  { id: P("guard-the-context-window"), title: "\u5B88\u4F4F\u4E0A\u4E0B\u6587", summary: "\u5927\u8F93\u51FA\u548C\u6279\u91CF\u5DE5\u4F5C\u4EA4\u7ED9\u5B50\u4EE3\u7406\uFF0C\u4E3B\u7EBF\u7A0B\u53EA\u4FDD\u7559\u6458\u8981\u3002", group: "principles", keywords: ["\u4E0A\u4E0B\u6587", "\u7A97\u53E3", "\u5B50\u4EE3\u7406", "\u6458\u8981"], dependencies: [] },
  { id: P("never-block-on-the-human"), title: "\u522B\u5361\u5728\u7B49\u4EBA\u4E0A", summary: "\u53EF\u9006\u5DE5\u4F5C\u5148\u63A8\u8FDB\u5E76\u5C55\u793A\u7ED3\u679C\uFF0C\u53EA\u6709\u4E0D\u53EF\u9006\u5199\u5165\u624D\u505C\u4E0B\u786E\u8BA4\u3002", group: "principles", keywords: ["\u81EA\u4E3B", "\u786E\u8BA4", "\u4E0D\u53EF\u9006", "\u63D0\u95EE"], dependencies: [] },
  { id: P("encode-lessons-in-structure"), title: "\u628A\u6559\u8BAD\u5199\u8FDB\u7ED3\u6784", summary: "\u628A\u91CD\u590D\u7684\u89C4\u5219\u53D8\u6210 lint\u3001\u5143\u6570\u636E\u3001\u68C0\u67E5\u6216\u811A\u672C\uFF0C\u800C\u4E0D\u662F\u66F4\u591A\u6587\u5B57\u3002", group: "principles", keywords: ["\u7ED3\u6784", "lint", "\u68C0\u67E5", "\u5143\u6570\u636E", "\u89C4\u5219"], dependencies: [] }
];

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
    manifest = JSON.parse(fs.readFileSync(file, "utf8"));
  } catch (cause) {
    throw new Error(`pstack \u8FD0\u884C\u65F6\u6E05\u5355\u4E0D\u53EF\u7528\uFF1A${file}\uFF08${cause instanceof Error ? cause.message : String(cause)}\uFF09`);
  }
  if (manifest.generator !== "dsh-pstack" || manifest.schemaVersion !== RUNTIME_SCHEMA_VERSION || manifest.adapterVersion !== ADAPTER_VERSION) {
    throw new Error("pstack \u8FD0\u884C\u65F6\u526F\u672C\u7248\u672C\u4E0D\u5339\u914D\uFF0C\u8BF7\u91CD\u65B0\u6784\u5EFA\u63D2\u4EF6");
  }
  if (!Array.isArray(manifest.skills) || manifest.skills.length === 0) throw new Error("pstack \u8FD0\u884C\u65F6\u6E05\u5355\u6CA1\u6709\u6280\u80FD");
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
      const candidate = input;
      const id = typeof candidate?.locator === "string" ? candidate.locator : void 0;
      const name2 = id ? byId.get(id) : typeof candidate?.name === "string" ? candidate.name : void 0;
      const resolved = name2 ? skills.get(name2) : void 0;
      if (!resolved) return void 0;
      getCalls += 1;
      try {
        const raw = await fs.promises.readFile(resolved.path, "utf8");
        const parsed = parseMarkdown(raw);
        if (parsed.meta.name !== resolved.name || parsed.body === "") {
          options.logger?.warn?.(`[pstack] \u8FD0\u884C\u65F6\u6280\u80FD ${resolved.name} \u7684 frontmatter \u6216\u6B63\u6587\u65E0\u6548\uFF0C\u5DF2\u62D2\u7EDD\u52A0\u8F7D`);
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
        options.logger?.warn?.(`[pstack] \u65E0\u6CD5\u8BFB\u53D6\u8FD0\u884C\u65F6\u6280\u80FD ${resolved.name}\uFF1A${cause instanceof Error ? cause.message : String(cause)}`);
        return void 0;
      }
    },
    attachControl(value) {
      control = value && typeof value === "object" ? value : null;
      return Boolean(control && typeof control.invalidate === "function");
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
