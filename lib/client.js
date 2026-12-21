/* dsh-pstack 客户端包：由 scripts/build.ts 生成，请勿手改。 */
window.__ModuleLoader__.load({
  id: "dsh-pstack",
  factory: (require) => {
    var module = { exports: {} };
    var exports = module.exports;
"use strict";var V=Object.defineProperty;var Pe=Object.getOwnPropertyDescriptor;var Ne=Object.getOwnPropertyNames;var Te=Object.prototype.hasOwnProperty;var Re=(e,n)=>{for(var o in n)V(e,o,{get:n[o],enumerable:!0})},ze=(e,n,o,a)=>{if(n&&typeof n=="object"||typeof n=="function")for(let p of Ne(n))!Te.call(e,p)&&p!==o&&V(e,p,{get:()=>n[p],enumerable:!(a=Pe(n,p))||a.enumerable});return e};var De=e=>ze(V({},"__esModule",{value:!0}),e);var en={};Re(en,{apply:()=>he,default:()=>Je,inject:()=>ye,name:()=>ke});module.exports=De(en);var ae="dsh-pstack-styles",He=`.pstack-root {
  display: inline-flex;
  align-items: center;
  position: relative;
  font-family: var(--dsw-font-family, -apple-system, BlinkMacSystemFont, "Segoe UI", "Microsoft YaHei", sans-serif);
}

.pstack-trigger {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  height: 28px;
  padding: 0 8px;
  border: 0;
  border-radius: var(--dsw-radius-sm, 8px);
  background: transparent;
  color: var(--dsw-alias-label-secondary, #6b7280);
  font: inherit;
  font-size: 13px;
  line-height: 20px;
  font-weight: 500;
  white-space: nowrap;
  cursor: pointer;
}
.pstack-trigger svg { display: block; flex: none; }
.pstack-trigger .pstack-chevron { opacity: 0.62; }
.pstack-trigger[aria-expanded="true"] .pstack-chevron { transform: rotate(180deg); }
.pstack-trigger[aria-expanded="true"] {
  background: var(--dsw-alias-interactive-bg-hover, rgba(127, 127, 127, 0.1));
  color: var(--dsw-alias-label-primary, #1f2328);
}
@media (hover: hover) {
  .pstack-trigger:hover:not(:disabled) {
    background: var(--dsw-alias-interactive-bg-hover, rgba(127, 127, 127, 0.1));
    color: var(--dsw-alias-label-primary, #1f2328);
  }
}
.pstack-trigger:focus-visible {
  outline: 2px solid var(--dsw-alias-brand-primary, #4d6bfe);
  outline-offset: 2px;
}
.pstack-trigger:disabled { opacity: 0.45; cursor: default; }

.pstack-menu {
  position: fixed;
  z-index: 1200;
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  border: 0;
  border-radius: var(--dsw-radius-lg, 14px);
  background: var(--dsw-alias-bg-layer-2, var(--dsw-alias-bg-base, #ffffff));
  color: var(--dsw-alias-label-primary, #1f2328);
  --dsw-elevation-stroke-color: var(--dsw-alias-border-l1, rgba(0, 0, 0, 0.08));
  box-shadow: var(--dsw-elevation-prominent, 0 12px 32px rgba(0, 0, 0, 0.16));
  backdrop-filter: none;
  font-family: var(--dsw-font-family, -apple-system, BlinkMacSystemFont, "Segoe UI", "Microsoft YaHei", sans-serif);
  font-size: 13px;
  line-height: 20px;
  text-align: left;
}
.pstack-menu *, .pstack-menu *::before, .pstack-menu *::after { box-sizing: border-box; }

.pstack-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 13px 14px 0;
}
.pstack-title {
  margin: 0;
  color: var(--dsw-alias-label-primary, #1f2328);
  font-size: 14px;
  line-height: 20px;
  font-weight: 600;
  letter-spacing: 0.01em;
}
.pstack-count {
  flex: none;
  color: var(--dsw-alias-label-secondary, #6b7280);
  font-size: 11px;
  line-height: 16px;
  font-variant-numeric: tabular-nums;
}

.pstack-search {
  display: flex;
  align-items: center;
  gap: 7px;
  height: 36px;
  margin: 10px 12px 0;
  padding: 0 8px 0 10px;
  border: 1px solid transparent;
  border-radius: var(--dsw-radius-md, 10px);
  background: var(--dsw-alias-interactive-bg-hover, rgba(127, 127, 127, 0.08));
  color: var(--dsw-alias-label-secondary, #6b7280);
}
.pstack-search:focus-within {
  border-color: transparent;
  background: var(--dsw-alias-bg-base, #ffffff);
  outline: 2px solid var(--dsw-alias-brand-primary, #1f2328);
  outline-offset: 0;
}
.pstack-menu .pstack-search input:focus,
.pstack-menu .pstack-search input:focus-visible {
  outline: none !important;
  box-shadow: none !important;
}
.pstack-search > svg { flex: none; }
.pstack-search input {
  flex: 1 1 auto;
  min-width: 0;
  height: 100%;
  padding: 0;
  border: 0;
  outline: none;
  background: transparent;
  color: var(--dsw-alias-label-primary, #1f2328);
  font: inherit;
  font-size: 13px;
  line-height: 20px;
  caret-color: var(--dsw-alias-brand-primary, #4d6bfe);
}
@media (max-width: 480px) {
  /* 窄屏手机上 16px 可避免 iOS 聚焦时自动放大输入框。 */
  .pstack-menu .pstack-search input { font-size: 16px; }
}
.pstack-search input::placeholder { color: var(--dsw-alias-label-secondary, #6b7280); opacity: 1; }
.pstack-clear {
  display: inline-grid;
  place-items: center;
  flex: none;
  width: 22px;
  height: 22px;
  padding: 0;
  border: 0;
  border-radius: 999px;
  background: transparent;
  color: var(--dsw-alias-label-secondary, #6b7280);
  cursor: pointer;
}
@media (hover: hover) {
  .pstack-clear:hover { background: var(--dsw-alias-interactive-bg-hover, rgba(127, 127, 127, 0.14)); color: var(--dsw-alias-label-primary, #1f2328); }
}
.pstack-clear:focus-visible { outline: 2px solid var(--dsw-alias-brand-primary, #4d6bfe); outline-offset: 1px; }

.pstack-filters {
  display: flex;
  flex-wrap: wrap;
  gap: 5px;
  padding: 9px 12px 9px;
}
.pstack-filter {
  display: inline-flex;
  align-items: center;
  height: 26px;
  padding: 0 9px;
  border: 0;
  border-radius: var(--dsw-radius-sm, 8px);
  background: transparent;
  color: var(--dsw-alias-label-secondary, #6b7280);
  font: inherit;
  font-size: 12px;
  line-height: 18px;
  font-weight: 500;
  white-space: nowrap;
  cursor: pointer;
}
@media (hover: hover) {
  .pstack-filter:hover { background: var(--dsw-alias-interactive-bg-hover, rgba(127, 127, 127, 0.1)); color: var(--dsw-alias-label-primary, #1f2328); }
}
.pstack-filter[aria-pressed="true"] {
  background: var(--dsw-alias-interactive-bg-hover-accent, rgba(77, 107, 254, 0.1));
  color: var(--dsw-alias-brand-text, var(--dsw-alias-brand-primary, #3558e6));
}
.pstack-filter:focus-visible { outline: 2px solid var(--dsw-alias-brand-primary, #4d6bfe); outline-offset: 1px; }

.pstack-notice {
  display: flex;
  align-items: flex-start;
  gap: 6px;
  margin: 0 12px 5px;
  padding: 7px 9px;
  border-radius: var(--dsw-radius-sm, 8px);
  font-size: 12px;
  line-height: 18px;
}
.pstack-notice > svg { flex: none; margin-top: 2px; }
.pstack-notice[data-tone="info"] {
  background: var(--dsw-alias-interactive-bg-hover-accent, rgba(77, 107, 254, 0.08));
  color: var(--dsw-alias-brand-text, var(--dsw-alias-brand-primary, #3558e6));
}
.pstack-notice[data-tone="error"] {
  background: color-mix(in srgb, var(--dsw-alias-state-error-primary, #d14343) 10%, transparent);
  color: var(--dsw-alias-state-error-primary, #c53030);
}

.pstack-list {
  flex: 1 1 auto;
  min-height: 0;
  overflow-y: auto;
  overscroll-behavior: contain;
  padding: 3px 6px 7px;
  border-top: 1px solid var(--dsw-alias-border-l1, rgba(0, 0, 0, 0.07));
  scrollbar-width: thin;
  scrollbar-color: var(--dsw-alias-scrollbar-bg-l2, rgba(127, 127, 127, 0.28)) transparent;
}
.pstack-list::-webkit-scrollbar { width: 10px; }
.pstack-list::-webkit-scrollbar-thumb {
  border: 3px solid transparent;
  border-radius: 999px;
  background: var(--dsw-alias-scrollbar-bg-l2, rgba(127, 127, 127, 0.28));
  background-clip: content-box;
}
.pstack-group + .pstack-group { margin-top: 4px; }
.pstack-group-label {
  position: sticky;
  top: 0;
  z-index: 1;
  padding: 9px 8px 4px;
  background: var(--dsw-alias-bg-layer-2, var(--dsw-alias-bg-base, #ffffff));
  color: var(--dsw-alias-label-secondary, #6b7280);
  font-size: 11px;
  line-height: 16px;
  font-weight: 500;
  letter-spacing: 0.03em;
}

.pstack-row {
  position: relative;
  display: flex;
  align-items: flex-start;
  gap: 10px;
  width: 100%;
  padding: 8px 10px;
  border: 0;
  border-radius: var(--dsw-radius-md, 10px);
  background: transparent;
  color: var(--dsw-alias-label-primary, #1f2328);
  font: inherit;
  text-align: left;
  cursor: pointer;
}
.pstack-row[data-active="true"] {
  background: var(--dsw-alias-interactive-bg-hover, rgba(127, 127, 127, 0.1));
}
.pstack-row[data-active="true"]::before {
  content: "";
  position: absolute;
  left: 3px;
  top: 12px;
  bottom: 12px;
  width: 2px;
  border-radius: 2px;
  background: var(--dsw-alias-brand-primary, #4d6bfe);
}
.pstack-row-main { flex: 1 1 auto; min-width: 0; }
.pstack-row-top { display: flex; align-items: baseline; gap: 8px; min-width: 0; }
.pstack-row-title {
  color: var(--dsw-alias-label-primary, #1f2328);
  font-size: 13px;
  line-height: 20px;
  font-weight: 600;
}
.pstack-row-id {
  overflow: hidden;
  color: var(--dsw-alias-label-secondary, #6b7280);
  font-family: ui-monospace, SFMono-Regular, Consolas, "Liberation Mono", monospace;
  font-size: 11px;
  line-height: 16px;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.pstack-row-summary {
  display: -webkit-box;
  margin: 2px 0 0;
  overflow: hidden;
  color: var(--dsw-alias-label-secondary, #6b7280);
  font-size: 12px;
  line-height: 18px;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
  text-wrap: pretty;
  word-break: auto-phrase;
}
.pstack-row-external {
  margin: 3px 0 0;
  /* DSH 默认错误色在选中行上对比度不足 4.5:1，这里用实测可达标的主题感知红色。 */
  color: #b42318;
  font-size: 11px;
  line-height: 16px;
  font-weight: 500;
  text-wrap: pretty;
  word-break: auto-phrase;
}
[data-ds-dark-theme] .pstack-row-external { color: #ff9b94; }
.pstack-row-note {
  margin: 3px 0 0;
  color: var(--dsw-alias-label-secondary, #6b7280);
  font-size: 11px;
  line-height: 16px;
}
.pstack-badge {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  flex: none;
  margin-top: 1px;
  padding: 1px 6px;
  border-radius: 999px;
  background: var(--dsw-alias-interactive-bg-hover-accent, rgba(77, 107, 254, 0.08));
  color: var(--dsw-alias-brand-text, var(--dsw-alias-brand-primary, #3558e6));
  font-size: 11px;
  line-height: 16px;
  font-weight: 500;
  white-space: nowrap;
}

.pstack-empty { padding: 26px 18px 28px; text-align: center; }
.pstack-empty-icon {
  display: inline-grid;
  place-items: center;
  width: 36px;
  height: 36px;
  margin-bottom: 9px;
  border-radius: 12px;
  background: var(--dsw-alias-interactive-bg-hover, rgba(127, 127, 127, 0.08));
  color: var(--dsw-alias-label-secondary, #6b7280);
}
.pstack-empty-title { margin: 0; color: var(--dsw-alias-label-primary, #1f2328); font-size: 13px; line-height: 20px; font-weight: 600; }
.pstack-empty-hint { margin: 3px 0 12px; color: var(--dsw-alias-label-secondary, #6b7280); font-size: 12px; line-height: 18px; }
.pstack-reset {
  height: 28px;
  padding: 0 11px;
  border: 0;
  border-radius: var(--dsw-radius-sm, 8px);
  background: var(--dsw-alias-interactive-bg-hover-accent, rgba(77, 107, 254, 0.1));
  color: var(--dsw-alias-brand-text, var(--dsw-alias-brand-primary, #3558e6));
  font: inherit;
  font-size: 12px;
  line-height: 18px;
  font-weight: 500;
  cursor: pointer;
}
.pstack-reset:focus-visible { outline: 2px solid var(--dsw-alias-brand-primary, #4d6bfe); outline-offset: 2px; }

.pstack-foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 4px 10px;
  padding: 8px 14px 9px;
  border-top: 1px solid var(--dsw-alias-border-l1, rgba(0, 0, 0, 0.07));
  color: var(--dsw-alias-label-secondary, #6b7280);
  font-size: 11px;
  line-height: 16px;
}
.pstack-keys { display: inline-flex; align-items: center; flex-wrap: wrap; gap: 4px; }
.pstack-touch-hint { display: none; }
.pstack-keys kbd {
  display: inline-grid;
  place-items: center;
  min-width: 18px;
  height: 18px;
  padding: 0 4px;
  border: 1px solid var(--dsw-alias-border-l1, rgba(0, 0, 0, 0.1));
  border-radius: 5px;
  background: var(--dsw-alias-interactive-bg-hover, rgba(127, 127, 127, 0.06));
  color: var(--dsw-alias-label-secondary, #6b7280);
  font-family: inherit;
  font-size: 11px;
  line-height: 1;
}
.pstack-keys .pstack-key-text { margin-right: 5px; }
.pstack-foot-count { margin-left: auto; color: var(--dsw-alias-label-secondary, #6b7280); white-space: nowrap; }

.pstack-sr {
  position: absolute;
  width: 1px;
  height: 1px;
  margin: -1px;
  padding: 0;
  overflow: hidden;
  clip: rect(0 0 0 0);
  clip-path: inset(50%);
  border: 0;
  white-space: nowrap;
}

@media (pointer: coarse) {
  .pstack-keys { display: none; }
  .pstack-touch-hint { display: inline; }
}
@media (prefers-reduced-motion: reduce) {
  .pstack-menu, .pstack-trigger, .pstack-trigger .pstack-chevron, .pstack-row, .pstack-filter, .pstack-search { animation: none; transition: none; }
}`;function oe(e=typeof document>"u"?void 0:document){if(!e||e.getElementById(ae))return;let n=e.createElement("style");n.id=ae,n.textContent=He,e.head.appendChild(n)}var i=require("react"),me=require("react-dom");var q=[{id:"poteto-mode",title:"Poteto 模式",summary:"非琐碎任务的默认工作方式：规划、委派、验证一把抓。",group:"start",keywords:["工作风格","默认模式","poteto"],dependencies:["why","architect","arena","swarm","interrogate","unslop","technical-writing","no-comments","benchmark-checklist","show-me-your-work","figure-it-out","tdd","principle-laziness-protocol","principle-foundational-thinking","principle-redesign-from-first-principles","principle-attack-the-premise","principle-subtract-before-you-add","principle-minimize-reader-load","principle-outcome-oriented-execution","principle-experience-first","principle-exhaust-the-design-space","principle-build-the-lever","principle-model-the-domain","principle-boundary-discipline","principle-type-system-discipline","principle-make-operations-idempotent","principle-migrate-callers-then-delete-legacy-apis","principle-separate-before-serializing-shared-state","principle-prove-it-works","principle-fix-root-causes","principle-sequence-verifiable-units","principle-test-behavior-not-implementation","principle-explain-the-number","principle-guard-the-context-window","principle-never-block-on-the-human","principle-encode-lessons-in-structure"]},{id:"poteto-help",title:"使用向导",summary:"不确定从哪开始？先说清你要做什么，再挑一个能直接用的提示词。",group:"start",keywords:["帮助","怎么用","选择技能","入门"],dependencies:[]},{id:"in-your-own-words",title:"用你的话说目标",summary:"动手前让智能体先复述它理解的目标和问题。",group:"start",keywords:["复述","目标","对齐","理解"],dependencies:[]},{id:"sharpen",title:"打磨提示词",summary:"把提示词写深而不是写长，返回可直接发送的版本。",group:"start",keywords:["提示词","改写","加深","prompt"],dependencies:[]},{id:"reframe",title:"重新表述问题",summary:"说不清自己在构建什么时，从文件和表述里找出更准确的问题与术语。",group:"start",keywords:["问题定义","改写","术语","换一种说法"],dependencies:[]},{id:"setup-pstack",title:"配置技能模型",summary:"为 pstack 的不同角色挑选可用模型并记录偏好。",group:"start",keywords:["模型","配置","安装","设置"],dependencies:[],note:"首版仅在你明确选择时运行；不会自动改动 DSH 的模型设置。"},{id:"automate-me",title:"定制我的模式",summary:"从真实工作记录里提炼你的做事方式，起草专属模式技能。",group:"start",keywords:["个性化","工作习惯","自定义","模式"],dependencies:["poteto-mode","unslop"],note:"DSH 没有内置 create-skill，按正文中的通用编写指引处理。"},{id:"how",title:"代码如何工作",summary:"逐步讲清一个子系统、调用流程或代码归属。",group:"understand",keywords:["原理","走读","架构","流程","怎么工作"],dependencies:[]},{id:"why",title:"为什么这样设计",summary:"从提交、讨论和修改记录里追设计理由，区分证据与推断。",group:"understand",keywords:["原因","决策","历史","取舍","设计理由"],dependencies:[]},{id:"teach",title:"真正理解它",summary:"联合 how 和 why 深入调研，再用图和讲述让人真正理解。",group:"understand",keywords:["讲解","教学","学习","看懂","解释"],dependencies:["how","why","unslop"],externalTools:"图像生成（部分场景）"},{id:"recall",title:"重建近期上下文",summary:"从聊天历史和共享记录里找回某个主题的近期进展。",group:"understand",keywords:["回忆","历史","上下文","继续工作"],dependencies:["poteto-mode","unslop"]},{id:"ketchup",title:"进度速览",summary:"用平实的话和小图总结上次发言后的变化与待决定事项。",group:"understand",keywords:["进展","汇总","状态","待决定","近况"],dependencies:["bro"]},{id:"ketchup-video",title:"视频进度速览",summary:"把进度回顾做成带字幕的短片，并列出等你拍板的决定。",group:"understand",keywords:["视频","幻灯片","进展","汇报"],dependencies:["ketchup","bro"],externalTools:"视频渲染工具"},{id:"bro",title:"说人话",summary:"用大白话重述上一条消息，不用行话。",group:"understand",keywords:["通俗","解释","大白话","简化"],dependencies:[]},{id:"reflect",title:"复盘并沉淀",summary:"长任务结束后，把有效做法变成经你确认的技能修改。",group:"understand",keywords:["复盘","总结","改进","沉淀"],dependencies:["poteto-mode"]},{id:"architect",title:"先把设计画清",summary:"写跨函数边界的代码前，先定调用方式、类型和模块形状。",group:"build",keywords:["架构","设计","接口","类型","模块"],dependencies:["arena"]},{id:"arena",title:"并行候选比拼",summary:"同一任务并行生成多个候选，再选一个基础版本嫁接亮点。",group:"build",keywords:["候选","比赛","对比","并行","最强"],dependencies:[]},{id:"swarm",title:"并行切分工作",summary:"把不同切片交给多个工作者，最后汇总成一份报告。",group:"build",keywords:["并行","分工","蜂群","汇总"],dependencies:[]},{id:"interrogate",title:"对抗式挑错",summary:"让不同模型审 diff，只保留经运行证实的问题。",group:"build",keywords:["审查","对抗","找错","盲点","质疑"],dependencies:["in-your-own-words","arena"]},{id:"blast-radius",title:"评估影响范围",summary:"发布改动前找出可能被波及的地方，并用运行结果证明关键判断。",group:"build",keywords:["影响面","回归","破坏","风险","影响"],dependencies:["arena","how","why","unslop"]},{id:"tdd",title:"测试驱动修复",summary:"有便宜的本地测试路径时，先写失败测试，再修复。",group:"build",keywords:["测试","红绿","修复","先写测试"],dependencies:[]},{id:"figure-it-out",title:"为难题设计操作手册",summary:"现有手册都不合适时，设计一套可审计的多阶段执行方法。",group:"build",keywords:["复杂任务","大改动","计划","手册","迁移"],dependencies:["poteto-mode","architect","show-me-your-work"]},{id:"show-me-your-work",title:"留下决策轨迹",summary:"把关键决定和证据记进可提交的记录，方便别人复查。",group:"build",keywords:["轨迹","记录","决策","审计","汇报"],dependencies:["poteto-mode","unslop","why"]},{id:"benchmark-checklist",title:"审视性能数字",summary:"报告或依据测量数字前，先检查限制因素、误差与重复性。",group:"build",keywords:["性能","基准","加速","测量","数字"],dependencies:[]},{id:"make-bot-ui",title:"做机器人控制页",summary:"做一个按钮通过 webhook 唤醒 Grok Bot 的页面，含密钥与网络交接。",group:"build",keywords:["页面","仪表板","webhook","机器人","Tailscale"],dependencies:[],externalTools:"Grok Bot webhook 与 Tailscale",note:"还依赖 Cursor 的 update_state 与 SendToUser；DSH 当前没有对应工具。"},{id:"no-comments",title:"清理多余注释",summary:"评审前清掉注释，派发评审代理并落实经证实的问题。",group:"review",keywords:["注释","清理","代码审查","Comment Sicko"],dependencies:["poteto-mode","architect","principle-fix-root-causes","principle-redesign-from-first-principles"]},{id:"no-prose",title:"删掉啰嗦的 Markdown",summary:"把写给智能体的冗余规则改成代码、类型、检查或测试。",group:"review",keywords:["文档","冗余","削减","规则","Markdown"],dependencies:["poteto-mode","principle-encode-lessons-in-structure"]},{id:"unslop",title:"去掉 AI 腔",summary:"清理文字里的 AI 套话、填充语和格式破绽。",group:"review",keywords:["写作","润色","AI味","去味","文风"],dependencies:[]},{id:"technical-writing",title:"技术写作规范",summary:"给文档、README、PR 描述和提交信息用的分层写作标准。",group:"review",keywords:["文档","写作","README","PR","规范"],dependencies:["unslop"]},{id:"correct",title:"让错误不再重犯",summary:"从反复出错的历史里找根因，优先用结构或检查防住它。",group:"review",keywords:["纠错","防复发","检查","历史错误"],dependencies:[]},{id:"typescript-best-practices",title:"TypeScript 实践",summary:"读或改 TypeScript 时，把类型系统纪律落到具体写法。",group:"review",keywords:["TypeScript","类型","TS","最佳实践"],dependencies:[]},{id:"create-verification-skill",title:"创建验证技能",summary:"为项目生成一份可实际操作应用的本地验证技能与功能地图。",group:"verify",keywords:["验证","功能地图","测试应用","生成技能"],dependencies:["maintain-verification-skill"]},{id:"maintain-verification-skill",title:"维护验证技能",summary:"检查验证技能是否跟应用现状脱节，实际运行并修复已证实的问题。",group:"verify",keywords:["验证","维护","漂移","功能地图"],dependencies:["create-verification-skill"]},{id:"create-formal-verification-skill",title:"创建形式化验证",summary:"对竞态、状态机等场景，用合适工具验证关键性质并生成本地技能。",group:"verify",keywords:["形式化","证明","属性","竞态","验证"],dependencies:["maintain-formal-verification-skill","statechart"],externalTools:"项目对应的验证器（如 TLC、Lean 4、SMT）"},{id:"maintain-formal-verification-skill",title:"维护形式化验证",summary:"代码变化后重新对齐模型与证明，分清验证漂移还是代码错误。",group:"verify",keywords:["形式化","维护","证明","漂移","验证"],dependencies:["create-formal-verification-skill"],externalTools:"项目对应的验证器（如 TLC、Lean 4、SMT）"},{id:"statechart",title:"看懂状态机与证明",summary:"检查 TLA+ 模型或 Lean 4 证明，用最短路径标出违规与缺口。",group:"verify",keywords:["状态机","TLA+","Lean 4","证明","不变量","statechart"],dependencies:[],externalTools:"TLC 或 Lean 4"},{id:"principle-laziness-protocol",title:"懒惰协议：少即是多",summary:"重构或删改时偏向删除，优先能解决问题的最小改动。",group:"principles",keywords:["懒惰","最小改动","删除","少写代码"],dependencies:[]},{id:"principle-foundational-thinking",title:"先打地基",summary:"写逻辑前先定核心类型与数据结构，想清先后和共享状态。",group:"principles",keywords:["基础","数据结构","核心类型","地基"],dependencies:[]},{id:"principle-redesign-from-first-principles",title:"从第一性原理重设",summary:"把新需求当成第一天就存在的基础前提，重新设计而非硬加。",group:"principles",keywords:["第一性原理","重新设计","重构"],dependencies:[]},{id:"principle-attack-the-premise",title:"先检验前提",summary:"多个修复共享同一前提却重复失败时，直接检验前提再继续。",group:"principles",keywords:["前提","根因","重复失败","假设"],dependencies:[]},{id:"principle-subtract-before-you-add",title:"先做减法",summary:"先去掉无用负担与重复校验，再在更简单的基础上构建。",group:"principles",keywords:["减法","简化","删减","复用"],dependencies:[]},{id:"principle-minimize-reader-load",title:"降低阅读负担",summary:"减少层数与隐藏状态，合并单调用方包装，缩小可变作用域。",group:"principles",keywords:["可读性","读者负担","简化","隐藏状态"],dependencies:[]},{id:"principle-outcome-oriented-execution",title:"面向结果执行",summary:"重写与迁移朝目标架构收敛，不用一次性兼容层维持中间状态。",group:"principles",keywords:["迁移","重写","目标架构","执行"],dependencies:[]},{id:"principle-experience-first",title:"体验优先",summary:"优先让用户用得舒服，宁可少交付几个打磨好的功能。",group:"principles",keywords:["体验","产品","范围","取舍"],dependencies:[]},{id:"principle-exhaust-the-design-space",title:"穷尽设计空间",summary:"没有先例的新决定，先做两三个代表原型再比较拍板。",group:"principles",keywords:["原型","探索","设计空间","比较"],dependencies:[]},{id:"principle-build-the-lever",title:"打造杠杆",summary:"用工具完成或证明非琐碎工作：脚本、生成器、codemod 都可复用。",group:"principles",keywords:["工具","自动化","脚本","杠杆"],dependencies:[]},{id:"principle-model-the-domain",title:"为领域建模",summary:"用状态机、类型或表表达领域规则，不散落成条件分支。",group:"principles",keywords:["领域模型","状态机","类型","结构"],dependencies:[]},{id:"principle-boundary-discipline",title:"边界纪律",summary:"校验集中在系统边界，内部信任类型，业务逻辑保持纯净。",group:"principles",keywords:["边界","校验","适配器","错误处理"],dependencies:[]},{id:"principle-type-system-discipline",title:"类型系统纪律",summary:"让非法状态无法表达，给语义值打品牌类型，在边界解析数据。",group:"principles",keywords:["类型","品牌类型","穷尽","类型安全"],dependencies:["typescript-best-practices"]},{id:"principle-make-operations-idempotent",title:"让操作可重复",summary:"无论从哪一步重试，最终都收敛到同一个状态。",group:"principles",keywords:["幂等","重试","容错","最终状态"],dependencies:[]},{id:"principle-migrate-callers-then-delete-legacy-apis",title:"先迁调用方再删旧 API",summary:"同一轮里迁移调用方并删除旧 API，不长期保留兼容层。",group:"principles",keywords:["迁移","旧接口","清理","删除"],dependencies:[]},{id:"principle-separate-before-serializing-shared-state",title:"先分离共享状态",summary:"先消除共享；只有当单一共享写入者是现实不变量时才串行化。",group:"principles",keywords:["并发","共享状态","隔离","写入者"],dependencies:[]},{id:"principle-prove-it-works",title:"证明它有效",summary:"完成任务后，用真实产物和运行结果验证，不靠自报或能编译。",group:"principles",keywords:["验证","证据","真实运行","验收"],dependencies:[]},{id:"principle-fix-root-causes",title:"修根因",summary:"把症状追到系统第一次出错的地方，在那里修复。",group:"principles",keywords:["根因","调试","修复","症状"],dependencies:[]},{id:"principle-sequence-verifiable-units",title:"拆成可验证单元",summary:"多步骤工作切成可检查的小单元，逐项验证并安排好顺序。",group:"principles",keywords:["拆分","提交","检查","顺序"],dependencies:[]},{id:"principle-test-behavior-not-implementation",title:"测行为不测实现",summary:"断言用户能观察到的行为，改内部实现时测试仍应通过。",group:"principles",keywords:["测试","行为","实现","断言"],dependencies:[]},{id:"principle-explain-the-number",title:"解释这个数字",summary:"测量或引用数字前，先找限制因素、误差和测错对象的可能。",group:"principles",keywords:["数字","指标","性能","测量","误差"],dependencies:["benchmark-checklist"]},{id:"principle-guard-the-context-window",title:"守住上下文",summary:"大输出和批量工作交给子代理，主线程只保留摘要。",group:"principles",keywords:["上下文","窗口","子代理","摘要"],dependencies:[]},{id:"principle-never-block-on-the-human",title:"别卡在等人上",summary:"可逆工作先推进并展示结果，只有不可逆写入才停下确认。",group:"principles",keywords:["自主","确认","不可逆","提问"],dependencies:[]},{id:"principle-encode-lessons-in-structure",title:"把教训写进结构",summary:"把重复的规则变成 lint、元数据、检查或脚本，而不是更多文字。",group:"principles",keywords:["结构","lint","检查","元数据","规则"],dependencies:[]}];var Y=[{id:"start",label:"开始与协作"},{id:"understand",label:"理解与复盘"},{id:"build",label:"设计与实施"},{id:"review",label:"评审与写作"},{id:"verify",label:"验证与维护"},{id:"principles",label:"工作原则"}];var Ae="/pstack-";function se(e){return Ae+e}function Q(e){return e.normalize("NFKC").trim().toLocaleLowerCase()}var le=new WeakMap;function Fe(e){let n=le.get(e);if(n)return n;let o=e.map((a,p)=>{let u=a.id.toLocaleLowerCase(),l=Q(a.title),s=[a.id,a.title,a.summary,...a.keywords,a.externalTools??""].map(Q),m=s.map(f=>f.replace(/\s+/gu,"")),c=[...s,...m,m.join("")];return{entry:a,index:p,id:u,title:l,haystack:c}});return le.set(e,o),o}function Ke(e,n){return n===e.id||n===e.title?0:e.title.startsWith(n)?1:e.id.startsWith(n)?2:e.title.includes(n)?3:4}function pe(e,n,o="all"){let a=Q(n),p=a===""?[]:a.split(/\s+/u),u=[];for(let l of Fe(e)){let{entry:s,index:m}=l;if(!(o!=="all"&&s.group!==o)){if(p.length===0){u.push({entry:s,index:m,rank:0});continue}p.every(c=>l.haystack.some(f=>f.includes(c)))&&u.push({entry:s,index:m,rank:Ke(l,a)})}}return u.sort((l,s)=>l.rank-s.rank||l.index-s.index).map(l=>l.entry)}var Ge=/^[a-z0-9]+(?:-[a-z0-9]+)*$/u,We=/(^|\s)\/pstack-([a-z0-9]+(?:-[a-z0-9]+)*)(?=\s|$)/gu;function X(e){let n=[];for(let o of e.matchAll(We)){let a=o[2];a!==void 0&&!n.includes(a)&&n.push(a)}return n}function de(e,n,o){if(!Ge.test(o))return{kind:"invalid"};let a=se(o);if(X(e).includes(o))return{kind:"already",token:a};let p=e.length,u=Number.isFinite(n.start)?Math.trunc(n.start):p,l=Number.isFinite(n.end)?Math.trunc(n.end):u,s=Math.max(0,Math.min(u,l,p)),c=Math.max(s,Math.min(Math.max(u,l),p)),f=e.slice(0,c),b=e.slice(c),S=c>0&&!/\s/u.test(e[c-1]??"")?" ":"",E=c===p||!/\s/u.test(e[c]??"")?" ":"",g=S+a+E;return{kind:"insert",token:a,text:g,span:{start:c,end:c,draftRev:n.draftRev},nextDraft:f+g+b}}function _e(e,n,o){return Math.max(n,Math.min(o,e))}function ce(e,n,o={}){let a=o.preferredWidth??392,p=o.maxHeight??520,u=o.gap??8,l=o.margin??8,s=o.minAboveHeight??220,m=Math.max(0,n.width),c=Math.max(0,n.height),f=Math.max(0,Math.min(a,m-l*2)),b=Math.max(0,e.top-u-l),S=Math.max(0,c-e.bottom-u-l),E=b>=s||b>=S,g=Math.min(p,E?b:S),M=Math.max(l,m-f-l),v=_e(e.left,l,M);return E?{side:"above",left:v,width:f,maxHeight:g,bottom:c-e.top+u}:{side:"below",left:v,width:f,maxHeight:g,top:e.bottom+u}}var t=require("react/jsx-runtime");function Be({size:e=16}){return(0,t.jsxs)("svg",{width:e,height:e,viewBox:"0 0 16 16",fill:"none","aria-hidden":"true",focusable:"false",children:[(0,t.jsx)("path",{d:"M8 2.25 13.25 5 8 7.75 2.75 5 8 2.25Z",stroke:"currentColor",strokeWidth:"1.4",strokeLinejoin:"round"}),(0,t.jsx)("path",{d:"M2.75 8 8 10.75 13.25 8M2.75 11 8 13.75 13.25 11",stroke:"currentColor",strokeWidth:"1.4",strokeLinecap:"round",strokeLinejoin:"round"})]})}function Oe(){return(0,t.jsx)("svg",{className:"pstack-chevron",width:"10",height:"10",viewBox:"0 0 12 12",fill:"none","aria-hidden":"true",focusable:"false",children:(0,t.jsx)("path",{d:"m3 4.75 3 3 3-3",stroke:"currentColor",strokeWidth:"1.5",strokeLinecap:"round",strokeLinejoin:"round"})})}function ue({size:e=15}){return(0,t.jsxs)("svg",{width:e,height:e,viewBox:"0 0 16 16",fill:"none","aria-hidden":"true",focusable:"false",children:[(0,t.jsx)("circle",{cx:"7",cy:"7",r:"4.25",stroke:"currentColor",strokeWidth:"1.5"}),(0,t.jsx)("path",{d:"m10.25 10.25 3 3",stroke:"currentColor",strokeWidth:"1.5",strokeLinecap:"round"})]})}function je(){return(0,t.jsx)("svg",{width:"12",height:"12",viewBox:"0 0 16 16",fill:"none","aria-hidden":"true",focusable:"false",children:(0,t.jsx)("path",{d:"m4.5 4.5 7 7m0-7-7 7",stroke:"currentColor",strokeWidth:"1.6",strokeLinecap:"round"})})}function Ue({size:e=12}){return(0,t.jsx)("svg",{width:e,height:e,viewBox:"0 0 16 16",fill:"none","aria-hidden":"true",focusable:"false",children:(0,t.jsx)("path",{d:"m3.25 8.25 3 3 6.5-6.5",stroke:"currentColor",strokeWidth:"1.8",strokeLinecap:"round",strokeLinejoin:"round"})})}var Ve=[],qe=[{id:"all",label:"全部"},...Y],Ye=(0,i.memo)(function({entry:n,index:o,active:a,inserted:p,optionId:u,onHover:l,onSelect:s}){return(0,t.jsxs)("button",{id:u,className:"pstack-row",type:"button",role:"option",tabIndex:-1,"aria-selected":a,"data-active":a?"true":"false",onMouseDown:m=>m.preventDefault(),onMouseMove:()=>{a||l(o)},onClick:()=>s(n),children:[(0,t.jsxs)("div",{className:"pstack-row-main",children:[(0,t.jsxs)("div",{className:"pstack-row-top",children:[(0,t.jsx)("span",{className:"pstack-row-title",children:n.title}),(0,t.jsx)("span",{className:"pstack-row-id",children:n.id})]}),(0,t.jsx)("p",{className:"pstack-row-summary",children:n.summary}),n.externalTools?(0,t.jsxs)("p",{className:"pstack-row-external",children:["需外部工具：",n.externalTools]}):null,n.note?(0,t.jsxs)("p",{className:"pstack-row-note",children:["提示：",n.note]}):null]}),p?(0,t.jsxs)("span",{className:"pstack-badge",children:[(0,t.jsx)(Ue,{size:11}),"已引用"]}):null]})});function Qe({tone:e}){return(0,t.jsxs)("svg",{width:"14",height:"14",viewBox:"0 0 16 16",fill:"none","aria-hidden":"true",focusable:"false",children:[(0,t.jsx)("circle",{cx:"8",cy:"8",r:"6.1",stroke:"currentColor",strokeWidth:"1.4"}),e==="error"?(0,t.jsx)("path",{d:"M8 4.9v3.7M8 10.9v.2",stroke:"currentColor",strokeWidth:"1.5",strokeLinecap:"round"}):(0,t.jsx)("path",{d:"M8 7.2v4M8 5v.2",stroke:"currentColor",strokeWidth:"1.5",strokeLinecap:"round"})]})}function Xe(e,n){try{let o=e;for(let a=0;o!==null&&a<10&&o!==document.body;a+=1,o=o.parentElement){let p=o.querySelector('[contenteditable="true"]');if(p!==null&&p!==e){p.focus({preventScroll:!0});try{let l=p.ownerDocument.defaultView?.getSelection();if(l){let s=p.ownerDocument.createRange();s.selectNodeContents(p),s.collapse(!1),l.removeAllRanges(),l.addRange(s),p.dispatchEvent(new Event("selectionchange",{bubbles:!0}))}}catch{}return}}n?.focus({preventScroll:!0})}catch{try{n?.focus()}catch{}}}function Ze(e,n){return e.side===n.side&&e.left===n.left&&e.width===n.width&&e.maxHeight===n.maxHeight&&e.top===n.top&&e.bottom===n.bottom}function $e({input:e,inputActions:n,sessionId:o}){let a=(0,i.useId)().replace(/[^a-zA-Z0-9_-]/g,""),p="pstack-title-"+a,u="pstack-search-"+a,l="pstack-listbox-"+a,[s,m]=(0,i.useState)(!1),[c,f]=(0,i.useState)(""),[b,S]=(0,i.useState)("all"),[E,g]=(0,i.useState)(0),[M,v]=(0,i.useState)(null),[k,K]=(0,i.useState)(null),z=(0,i.useRef)(null),[be,G]=(0,i.useState)(""),P=(0,i.useRef)(null),$=(0,i.useRef)(null),D=(0,i.useRef)(null),J=(0,i.useRef)(e?.draft??""),W=(0,i.useRef)(!1),N=(0,i.useRef)(!0),ee=(0,i.useRef)(o),L=(0,i.useRef)(!1);J.current=e?.draft??"";let _=e?.phase??"plain",ne=!!(e&&n),T=!ne||_!=="plain",te=e?.draft??"",H=(0,i.useMemo)(()=>s?X(te):Ve,[te,s]),we=(0,i.useMemo)(()=>new Set(H),[H]),B=(0,i.useMemo)(()=>s?pe(q,c,b):[],[s,c,b]),O=(0,i.useMemo)(()=>{let r=0;return Y.map(d=>({group:d,items:B.filter(y=>y.group===d.id).map(y=>({entry:y,index:r++}))})).filter(d=>d.items.length>0)},[B]),w=(0,i.useMemo)(()=>O.flatMap(r=>r.items.map(d=>d.entry)),[O]),C=w.length===0?-1:Math.min(Math.max(E,0),w.length-1),I=C>=0?w[C]:void 0,A=(0,i.useCallback)(r=>"pstack-opt-"+a+"-"+r,[a]);(0,i.useEffect)(()=>(N.current=!0,()=>{N.current=!1}),[]),(0,i.useEffect)(()=>{g(r=>r===0?r:0)},[c,b]),(0,i.useEffect)(()=>{s&&_!=="plain"&&R(!1)},[_,s]),(0,i.useEffect)(()=>{ee.current!==o&&(ee.current=o,R(!1),G(""))},[o]);let j=(0,i.useCallback)(()=>{let r=P.current;if(!r)return null;let d=r.getBoundingClientRect();return ce({left:d.left,top:d.top,bottom:d.bottom,right:d.right},{width:window.innerWidth,height:window.innerHeight})},[]);function R(r){if(z.current=null,m(!1),K(null),v(null),r)try{P.current?.focus({preventScroll:!0})}catch{}}let F=(0,i.useRef)(R);F.current=R;let re=s&&k!==null;(0,i.useEffect)(()=>{if(re)try{D.current?.focus({preventScroll:!0})}catch{}},[re]),(0,i.useEffect)(()=>{if(!s)return;let r=()=>{let h=j();if(h===null)return;let x=z.current;x!==null&&Ze(x,h)||(z.current=h,K(h))},d=h=>{let x=h.target instanceof Node?h.target:null;x&&($.current?.contains(x)||P.current?.contains(x))||F.current(!1)},y=h=>{h.key==="Escape"&&(h.preventDefault(),h.stopPropagation(),F.current(!0))};return window.addEventListener("resize",r),window.addEventListener("scroll",r,!0),document.addEventListener("pointerdown",d,!0),document.addEventListener("keydown",y,!0),()=>{window.removeEventListener("resize",r),window.removeEventListener("scroll",r,!0),document.removeEventListener("pointerdown",d,!0),document.removeEventListener("keydown",y,!0)}},[s,j]),(0,i.useEffect)(()=>{if(!s||!I||!L.current)return;L.current=!1;let r=document.getElementById(A(I.id));if(r&&typeof r.scrollIntoView=="function")try{r.scrollIntoView({block:"nearest"})}catch{}},[s,I?.id,A]);function xe(){if(T)return;if(s){R(!1);return}let r=j();r!==null&&(c!==""&&f(""),b!=="all"&&S("all"),E!==0&&g(0),M!==null&&v(null),z.current=r,K(r),m(!0))}let ve=(0,i.useCallback)(r=>{L.current=!1,g(d=>d===r?d:r)},[]),ie=(0,i.useCallback)(async r=>{if(!(!n||W.current||T)){W.current=!0;try{for(let d=0;d<2;d+=1){try{let y=J.current,h=n.captureInsertion(),x=de(y,h,r.id);if(x.kind==="already"){if(N.current){let U="「"+r.title+"」已经在输入框里了，不用重复选择。";v({tone:"info",text:U}),G(U)}return}if(x.kind==="invalid"){N.current&&v({tone:"error",text:"没有找到这个技能条目，请关闭后重新打开菜单再选。"});return}if(n.insertText(x.text,x.span)){N.current&&(F.current(!1),G("已插入技能引用："+r.title),Xe(P.current,P.current));return}}catch{}d===0&&await new Promise(y=>setTimeout(y,0))}N.current&&v({tone:"error",text:"没能插入技能引用，草稿可能刚被改动。请再选一次。"})}finally{W.current=!1}}},[n,T]);function Se(r){r.nativeEvent.isComposing||(r.key==="ArrowDown"?(r.preventDefault(),w.length>0&&(L.current=!0,g(C<0?0:(C+1)%w.length))):r.key==="ArrowUp"?(r.preventDefault(),w.length>0&&(L.current=!0,g(C<=0?w.length-1:C-1))):r.key==="Home"?w.length>0&&(r.preventDefault(),L.current=!0,g(0)):r.key==="End"?w.length>0&&(r.preventDefault(),L.current=!0,g(w.length-1)):r.key==="Enter"&&I&&(r.preventDefault(),ie(I)))}function Me(){f(""),S("all"),v(null);try{D.current?.focus({preventScroll:!0})}catch{}}let Ee=k===null?void 0:k.side==="above"?{left:k.left,width:k.width,maxHeight:k.maxHeight,bottom:k.bottom}:{left:k.left,width:k.width,maxHeight:k.maxHeight,top:k.top},Le=T?ne?"正在处理，完成后可选择技能":"当前没有可用的输入框":"选择 pstack 技能",Ce=c.trim()!==""||b!=="all",Ie=s&&k!==null?(0,me.createPortal)((0,t.jsxs)("div",{ref:$,className:"pstack-menu",role:"dialog","aria-labelledby":p,"data-side":k.side,style:Ee,children:[(0,t.jsxs)("div",{className:"pstack-head",children:[(0,t.jsx)("h2",{id:p,className:"pstack-title",children:"选择 pstack 技能"}),(0,t.jsx)("span",{className:"pstack-count","aria-live":"polite",children:Ce?"找到 "+B.length+" 个技能":q.length+" 个可用技能"})]}),(0,t.jsxs)("div",{className:"pstack-search",children:[(0,t.jsx)(ue,{}),(0,t.jsx)("input",{ref:D,id:u,type:"text",value:c,onChange:r=>f(r.target.value),onKeyDown:Se,placeholder:"搜索名称、用途或关键词…","aria-label":"搜索技能",role:"combobox","aria-expanded":"true","aria-autocomplete":"list","aria-controls":l,"aria-activedescendant":I?A(I.id):void 0,autoComplete:"off",spellCheck:!1}),c!==""?(0,t.jsx)("button",{type:"button",className:"pstack-clear","aria-label":"清除搜索",title:"清除搜索",onClick:()=>{f("");try{D.current?.focus()}catch{}},children:(0,t.jsx)(je,{})}):null]}),(0,t.jsx)("div",{className:"pstack-filters",role:"group","aria-label":"按用途筛选",children:qe.map(({id:r,label:d})=>(0,t.jsx)("button",{type:"button",className:"pstack-filter","aria-pressed":b===r,onClick:()=>{S(r),v(null)},children:d},r))}),M?(0,t.jsxs)("div",{className:"pstack-notice","data-tone":M.tone,role:M.tone==="error"?"alert":void 0,children:[(0,t.jsx)(Qe,{tone:M.tone}),(0,t.jsx)("span",{children:M.text})]}):null,(0,t.jsx)("div",{className:"pstack-list",id:l,role:"listbox","aria-label":"pstack 技能",children:w.length===0?(0,t.jsxs)("div",{className:"pstack-empty",children:[(0,t.jsx)("span",{className:"pstack-empty-icon",children:(0,t.jsx)(ue,{size:17})}),(0,t.jsx)("p",{className:"pstack-empty-title",children:"没有找到匹配的技能"}),(0,t.jsx)("p",{className:"pstack-empty-hint",children:"换个更短的关键词，或者选择「全部」分组。"}),(0,t.jsx)("button",{type:"button",className:"pstack-reset",onClick:Me,children:"清除搜索条件"})]}):O.map(r=>(0,t.jsxs)("div",{className:"pstack-group",role:"group","aria-label":r.group.label,children:[(0,t.jsx)("div",{className:"pstack-group-label",role:"presentation",children:r.group.label}),r.items.map(({entry:d,index:y})=>(0,t.jsx)(Ye,{entry:d,index:y,active:y===C,inserted:we.has(d.id),optionId:A(d.id),onHover:ve,onSelect:ie},d.id))]},r.group.id))}),(0,t.jsxs)("div",{className:"pstack-foot",children:[(0,t.jsx)("span",{className:"pstack-touch-hint",children:"点按一行即可插入"}),(0,t.jsxs)("span",{className:"pstack-keys",children:[(0,t.jsx)("kbd",{children:"↑"}),(0,t.jsx)("kbd",{children:"↓"}),(0,t.jsx)("span",{className:"pstack-key-text",children:"选择"}),(0,t.jsx)("kbd",{children:"Enter"}),(0,t.jsx)("span",{className:"pstack-key-text",children:"插入"}),(0,t.jsx)("kbd",{children:"Esc"}),(0,t.jsx)("span",{children:"关闭"})]}),H.length>0?(0,t.jsxs)("span",{className:"pstack-foot-count",children:["草稿已引用 ",H.length," 个技能"]}):null]})]}),document.body):null;return(0,t.jsxs)("span",{className:"pstack-root","data-pstack-control":!0,children:[(0,t.jsxs)("button",{ref:P,type:"button",className:"pstack-trigger","aria-label":"技能","aria-haspopup":"dialog","aria-expanded":s,"aria-controls":s?l:void 0,title:Le,disabled:T,onClick:xe,children:[(0,t.jsx)(Be,{}),(0,t.jsx)("span",{children:"技能"}),(0,t.jsx)(Oe,{})]}),(0,t.jsx)("span",{className:"pstack-sr",role:"status","aria-live":"polite","aria-atomic":"true",children:be}),Ie]})}function fe({sessionId:e,useInput:n,inputActions:o}){let a=n?n(l=>l.draft):void 0,p=n?n(l=>l.phase):void 0;return(0,t.jsx)($e,{input:n?{draft:a??"",phase:p}:void 0,inputActions:o,sessionId:e})}var ke="pstack-client",ye=[];function Z(e,n){try{console.warn("[pstack] "+e,n)}catch{}}function ge(e){if(!(!e||typeof e.inject!="function"))try{e.inject("conversation.input.left",()=>{try{return e.register({name:"conversation.input.left",id:"pstack-skills",order:60},fe)}catch(n){return Z("输入栏技能按钮未挂载。",n),()=>{}}})}catch(n){Z("输入栏技能按钮未挂载。",n)}}function he(e){try{oe(),typeof e.inject=="function"?e.inject(["slots"],n=>{ge(n.slots)}):ge(e.slots)}catch(n){Z("输入栏技能按钮初始化失败。",n)}}var Je={name:ke,inject:ye,apply:he};

    return module.exports;
  },
});
