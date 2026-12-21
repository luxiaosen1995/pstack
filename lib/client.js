/* dsh-pstack 客户端包：由 scripts/build.ts 生成，请勿手改。 */
window.__ModuleLoader__.load({
  id: "dsh-pstack",
  factory: (require) => {
    var module = { exports: {} };
    var exports = module.exports;
"use strict";var V=Object.defineProperty;var Ne=Object.getOwnPropertyDescriptor;var Pe=Object.getOwnPropertyNames;var Re=Object.prototype.hasOwnProperty;var ze=(e,n)=>{for(var i in n)V(e,i,{get:n[i],enumerable:!0})},He=(e,n,i,o)=>{if(n&&typeof n=="object"||typeof n=="function")for(let c of Pe(n))!Re.call(e,c)&&c!==i&&V(e,c,{get:()=>n[c],enumerable:!(o=Ne(n,c))||o.enumerable});return e};var De=e=>He(V({},"__esModule",{value:!0}),e);var en={};ze(en,{apply:()=>he,default:()=>Je,inject:()=>ke,name:()=>be});module.exports=De(en);var oe="dsh-pstack-styles",Te=`.pstack-root {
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
}`;function ie(e=typeof document>"u"?void 0:document){if(!e||e.getElementById(oe))return;let n=e.createElement("style");n.id=oe,n.textContent=Te,e.head.appendChild(n)}var a=require("react"),fe=require("react-dom");var Y=[];var q=[{id:"start",label:"开始与协作"},{id:"understand",label:"理解与复盘"},{id:"build",label:"设计与实施"},{id:"review",label:"评审与写作"},{id:"verify",label:"验证与维护"},{id:"principles",label:"工作原则"}];var Fe="/pstack-";function se(e){return Fe+e}function Q(e){return e.normalize("NFKC").trim().toLocaleLowerCase()}var le=new WeakMap;function Ae(e){let n=le.get(e);if(n)return n;let i=e.map((o,c)=>{let u=o.id.toLocaleLowerCase(),l=Q(o.title),s=[o.id,o.title,o.summary,...o.keywords,o.externalTools??""].map(Q),f=s.map(m=>m.replace(/\s+/gu,"")),p=[...s,...f,f.join("")];return{entry:o,index:c,id:u,title:l,haystack:p}});return le.set(e,i),i}function Ke(e,n){return n===e.id||n===e.title?0:e.title.startsWith(n)?1:e.id.startsWith(n)?2:e.title.includes(n)?3:4}function ce(e,n,i="all"){let o=Q(n),c=o===""?[]:o.split(/\s+/u),u=[];for(let l of Ae(e)){let{entry:s,index:f}=l;if(!(i!=="all"&&s.group!==i)){if(c.length===0){u.push({entry:s,index:f,rank:0});continue}c.every(p=>l.haystack.some(m=>m.includes(p)))&&u.push({entry:s,index:f,rank:Ke(l,o)})}}return u.sort((l,s)=>l.rank-s.rank||l.index-s.index).map(l=>l.entry)}var We=/^[a-z0-9]+(?:-[a-z0-9]+)*$/u,_e=/(^|\s)\/pstack-([a-z0-9]+(?:-[a-z0-9]+)*)(?=\s|$)/gu;function X(e){let n=[];for(let i of e.matchAll(_e)){let o=i[2];o!==void 0&&!n.includes(o)&&n.push(o)}return n}function de(e,n,i){if(!We.test(i))return{kind:"invalid"};let o=se(i);if(X(e).includes(i))return{kind:"already",token:o};let c=e.length,u=Number.isFinite(n.start)?Math.trunc(n.start):c,l=Number.isFinite(n.end)?Math.trunc(n.end):u,s=Math.max(0,Math.min(u,l,c)),p=Math.max(s,Math.min(Math.max(u,l),c)),m=e.slice(0,p),x=e.slice(p),S=p>0&&!/\s/u.test(e[p-1]??"")?" ":"",M=p===c||!/\s/u.test(e[p]??"")?" ":"",g=S+o+M;return{kind:"insert",token:o,text:g,span:{start:p,end:p,draftRev:n.draftRev},nextDraft:m+g+x}}function Ge(e,n,i){return Math.max(n,Math.min(i,e))}function pe(e,n,i={}){let o=i.preferredWidth??392,c=i.maxHeight??520,u=i.gap??8,l=i.margin??8,s=i.minAboveHeight??220,f=Math.max(0,n.width),p=Math.max(0,n.height),m=Math.max(0,Math.min(o,f-l*2)),x=Math.max(0,e.top-u-l),S=Math.max(0,p-e.bottom-u-l),M=x>=s||x>=S,g=Math.min(c,M?x:S),E=Math.max(l,f-m-l),w=Ge(e.left,l,E);return M?{side:"above",left:w,width:m,maxHeight:g,bottom:p-e.top+u}:{side:"below",left:w,width:m,maxHeight:g,top:e.bottom+u}}var t=require("react/jsx-runtime");function Oe({size:e=16}){return(0,t.jsxs)("svg",{width:e,height:e,viewBox:"0 0 16 16",fill:"none","aria-hidden":"true",focusable:"false",children:[(0,t.jsx)("path",{d:"M8 2.25 13.25 5 8 7.75 2.75 5 8 2.25Z",stroke:"currentColor",strokeWidth:"1.4",strokeLinejoin:"round"}),(0,t.jsx)("path",{d:"M2.75 8 8 10.75 13.25 8M2.75 11 8 13.75 13.25 11",stroke:"currentColor",strokeWidth:"1.4",strokeLinecap:"round",strokeLinejoin:"round"})]})}function Be(){return(0,t.jsx)("svg",{className:"pstack-chevron",width:"10",height:"10",viewBox:"0 0 12 12",fill:"none","aria-hidden":"true",focusable:"false",children:(0,t.jsx)("path",{d:"m3 4.75 3 3 3-3",stroke:"currentColor",strokeWidth:"1.5",strokeLinecap:"round",strokeLinejoin:"round"})})}function ue({size:e=15}){return(0,t.jsxs)("svg",{width:e,height:e,viewBox:"0 0 16 16",fill:"none","aria-hidden":"true",focusable:"false",children:[(0,t.jsx)("circle",{cx:"7",cy:"7",r:"4.25",stroke:"currentColor",strokeWidth:"1.5"}),(0,t.jsx)("path",{d:"m10.25 10.25 3 3",stroke:"currentColor",strokeWidth:"1.5",strokeLinecap:"round"})]})}function je(){return(0,t.jsx)("svg",{width:"12",height:"12",viewBox:"0 0 16 16",fill:"none","aria-hidden":"true",focusable:"false",children:(0,t.jsx)("path",{d:"m4.5 4.5 7 7m0-7-7 7",stroke:"currentColor",strokeWidth:"1.6",strokeLinecap:"round"})})}function Ue({size:e=12}){return(0,t.jsx)("svg",{width:e,height:e,viewBox:"0 0 16 16",fill:"none","aria-hidden":"true",focusable:"false",children:(0,t.jsx)("path",{d:"m3.25 8.25 3 3 6.5-6.5",stroke:"currentColor",strokeWidth:"1.8",strokeLinecap:"round",strokeLinejoin:"round"})})}var Ve=[],Ye=[{id:"all",label:"全部"},...q],qe=(0,a.memo)(function({entry:n,index:i,active:o,inserted:c,optionId:u,onHover:l,onSelect:s}){return(0,t.jsxs)("button",{id:u,className:"pstack-row",type:"button",role:"option",tabIndex:-1,"aria-selected":o,"data-active":o?"true":"false",onMouseDown:f=>f.preventDefault(),onMouseMove:()=>{o||l(i)},onClick:()=>s(n),children:[(0,t.jsxs)("div",{className:"pstack-row-main",children:[(0,t.jsxs)("div",{className:"pstack-row-top",children:[(0,t.jsx)("span",{className:"pstack-row-title",children:n.title}),(0,t.jsx)("span",{className:"pstack-row-id",children:n.id})]}),(0,t.jsx)("p",{className:"pstack-row-summary",children:n.summary}),n.externalTools?(0,t.jsxs)("p",{className:"pstack-row-external",children:["需外部工具：",n.externalTools]}):null,n.note?(0,t.jsxs)("p",{className:"pstack-row-note",children:["提示：",n.note]}):null]}),c?(0,t.jsxs)("span",{className:"pstack-badge",children:[(0,t.jsx)(Ue,{size:11}),"已引用"]}):null]})});function Qe({tone:e}){return(0,t.jsxs)("svg",{width:"14",height:"14",viewBox:"0 0 16 16",fill:"none","aria-hidden":"true",focusable:"false",children:[(0,t.jsx)("circle",{cx:"8",cy:"8",r:"6.1",stroke:"currentColor",strokeWidth:"1.4"}),e==="error"?(0,t.jsx)("path",{d:"M8 4.9v3.7M8 10.9v.2",stroke:"currentColor",strokeWidth:"1.5",strokeLinecap:"round"}):(0,t.jsx)("path",{d:"M8 7.2v4M8 5v.2",stroke:"currentColor",strokeWidth:"1.5",strokeLinecap:"round"})]})}function Xe(e,n){try{let i=e;for(let o=0;i!==null&&o<10&&i!==document.body;o+=1,i=i.parentElement){let c=i.querySelector('[contenteditable="true"]');if(c!==null&&c!==e){c.focus({preventScroll:!0});try{let l=c.ownerDocument.defaultView?.getSelection();if(l){let s=c.ownerDocument.createRange();s.selectNodeContents(c),s.collapse(!1),l.removeAllRanges(),l.addRange(s),c.dispatchEvent(new Event("selectionchange",{bubbles:!0}))}}catch{}return}}n?.focus({preventScroll:!0})}catch{try{n?.focus()}catch{}}}function Ze(e,n){return e.side===n.side&&e.left===n.left&&e.width===n.width&&e.maxHeight===n.maxHeight&&e.top===n.top&&e.bottom===n.bottom}function $e({input:e,inputActions:n,sessionId:i}){let o=(0,a.useId)().replace(/[^a-zA-Z0-9_-]/g,""),c="pstack-title-"+o,u="pstack-search-"+o,l="pstack-listbox-"+o,[s,f]=(0,a.useState)(!1),[p,m]=(0,a.useState)(""),[x,S]=(0,a.useState)("all"),[M,g]=(0,a.useState)(0),[E,w]=(0,a.useState)(null),[b,K]=(0,a.useState)(null),H=(0,a.useRef)(null),[xe,W]=(0,a.useState)(""),N=(0,a.useRef)(null),$=(0,a.useRef)(null),D=(0,a.useRef)(null),J=(0,a.useRef)(e?.draft??""),_=(0,a.useRef)(!1),P=(0,a.useRef)(!0),ee=(0,a.useRef)(i),C=(0,a.useRef)(!1);J.current=e?.draft??"";let G=e?.phase??"plain",ne=!!(e&&n),R=!ne||G!=="plain",te=e?.draft??"",T=(0,a.useMemo)(()=>s?X(te):Ve,[te,s]),ve=(0,a.useMemo)(()=>new Set(T),[T]),O=(0,a.useMemo)(()=>s?ce(Y,p,x):[],[s,p,x]),B=(0,a.useMemo)(()=>{let r=0;return q.map(d=>({group:d,items:O.filter(k=>k.group===d.id).map(k=>({entry:k,index:r++}))})).filter(d=>d.items.length>0)},[O]),v=(0,a.useMemo)(()=>B.flatMap(r=>r.items.map(d=>d.entry)),[B]),I=v.length===0?-1:Math.min(Math.max(M,0),v.length-1),L=I>=0?v[I]:void 0,F=(0,a.useCallback)(r=>"pstack-opt-"+o+"-"+r,[o]);(0,a.useEffect)(()=>(P.current=!0,()=>{P.current=!1}),[]),(0,a.useEffect)(()=>{g(r=>r===0?r:0)},[p,x]),(0,a.useEffect)(()=>{s&&G!=="plain"&&z(!1)},[G,s]),(0,a.useEffect)(()=>{ee.current!==i&&(ee.current=i,z(!1),W(""))},[i]);let j=(0,a.useCallback)(()=>{let r=N.current;if(!r)return null;let d=r.getBoundingClientRect();return pe({left:d.left,top:d.top,bottom:d.bottom,right:d.right},{width:window.innerWidth,height:window.innerHeight})},[]);function z(r){if(H.current=null,f(!1),K(null),w(null),r)try{N.current?.focus({preventScroll:!0})}catch{}}let A=(0,a.useRef)(z);A.current=z;let re=s&&b!==null;(0,a.useEffect)(()=>{if(re)try{D.current?.focus({preventScroll:!0})}catch{}},[re]),(0,a.useEffect)(()=>{if(!s)return;let r=()=>{let h=j();if(h===null)return;let y=H.current;y!==null&&Ze(y,h)||(H.current=h,K(h))},d=h=>{let y=h.target instanceof Node?h.target:null;y&&($.current?.contains(y)||N.current?.contains(y))||A.current(!1)},k=h=>{h.key==="Escape"&&(h.preventDefault(),h.stopPropagation(),A.current(!0))};return window.addEventListener("resize",r),window.addEventListener("scroll",r,!0),document.addEventListener("pointerdown",d,!0),document.addEventListener("keydown",k,!0),()=>{window.removeEventListener("resize",r),window.removeEventListener("scroll",r,!0),document.removeEventListener("pointerdown",d,!0),document.removeEventListener("keydown",k,!0)}},[s,j]),(0,a.useEffect)(()=>{if(!s||!L||!C.current)return;C.current=!1;let r=document.getElementById(F(L.id));if(r&&typeof r.scrollIntoView=="function")try{r.scrollIntoView({block:"nearest"})}catch{}},[s,L?.id,F]);function ye(){if(R)return;if(s){z(!1);return}let r=j();r!==null&&(p!==""&&m(""),x!=="all"&&S("all"),M!==0&&g(0),E!==null&&w(null),H.current=r,K(r),f(!0))}let we=(0,a.useCallback)(r=>{C.current=!1,g(d=>d===r?d:r)},[]),ae=(0,a.useCallback)(async r=>{if(!(!n||_.current||R)){_.current=!0;try{for(let d=0;d<2;d+=1){try{let k=J.current,h=n.captureInsertion(),y=de(k,h,r.id);if(y.kind==="already"){if(P.current){let U="「"+r.title+"」已经在输入框里了，不用重复选择。";w({tone:"info",text:U}),W(U)}return}if(y.kind==="invalid"){P.current&&w({tone:"error",text:"没有找到这个技能条目，请关闭后重新打开菜单再选。"});return}if(n.insertText(y.text,y.span)){P.current&&(A.current(!1),W("已插入技能引用："+r.title),Xe(N.current,N.current));return}}catch{}d===0&&await new Promise(k=>setTimeout(k,0))}P.current&&w({tone:"error",text:"没能插入技能引用，草稿可能刚被改动。请再选一次。"})}finally{_.current=!1}}},[n,R]);function Se(r){r.nativeEvent.isComposing||(r.key==="ArrowDown"?(r.preventDefault(),v.length>0&&(C.current=!0,g(I<0?0:(I+1)%v.length))):r.key==="ArrowUp"?(r.preventDefault(),v.length>0&&(C.current=!0,g(I<=0?v.length-1:I-1))):r.key==="Home"?v.length>0&&(r.preventDefault(),C.current=!0,g(0)):r.key==="End"?v.length>0&&(r.preventDefault(),C.current=!0,g(v.length-1)):r.key==="Enter"&&L&&(r.preventDefault(),ae(L)))}function Ee(){m(""),S("all"),w(null);try{D.current?.focus({preventScroll:!0})}catch{}}let Me=b===null?void 0:b.side==="above"?{left:b.left,width:b.width,maxHeight:b.maxHeight,bottom:b.bottom}:{left:b.left,width:b.width,maxHeight:b.maxHeight,top:b.top},Ce=R?ne?"正在处理，完成后可选择技能":"当前没有可用的输入框":"选择 pstack 技能",Ie=p.trim()!==""||x!=="all",Le=s&&b!==null?(0,fe.createPortal)((0,t.jsxs)("div",{ref:$,className:"pstack-menu",role:"dialog","aria-labelledby":c,"data-side":b.side,style:Me,children:[(0,t.jsxs)("div",{className:"pstack-head",children:[(0,t.jsx)("h2",{id:c,className:"pstack-title",children:"选择 pstack 技能"}),(0,t.jsx)("span",{className:"pstack-count","aria-live":"polite",children:Ie?"找到 "+O.length+" 个技能":Y.length+" 个可用技能"})]}),(0,t.jsxs)("div",{className:"pstack-search",children:[(0,t.jsx)(ue,{}),(0,t.jsx)("input",{ref:D,id:u,type:"text",value:p,onChange:r=>m(r.target.value),onKeyDown:Se,placeholder:"搜索名称、用途或关键词…","aria-label":"搜索技能",role:"combobox","aria-expanded":"true","aria-autocomplete":"list","aria-controls":l,"aria-activedescendant":L?F(L.id):void 0,autoComplete:"off",spellCheck:!1}),p!==""?(0,t.jsx)("button",{type:"button",className:"pstack-clear","aria-label":"清除搜索",title:"清除搜索",onClick:()=>{m("");try{D.current?.focus()}catch{}},children:(0,t.jsx)(je,{})}):null]}),(0,t.jsx)("div",{className:"pstack-filters",role:"group","aria-label":"按用途筛选",children:Ye.map(({id:r,label:d})=>(0,t.jsx)("button",{type:"button",className:"pstack-filter","aria-pressed":x===r,onClick:()=>{S(r),w(null)},children:d},r))}),E?(0,t.jsxs)("div",{className:"pstack-notice","data-tone":E.tone,role:E.tone==="error"?"alert":void 0,children:[(0,t.jsx)(Qe,{tone:E.tone}),(0,t.jsx)("span",{children:E.text})]}):null,(0,t.jsx)("div",{className:"pstack-list",id:l,role:"listbox","aria-label":"pstack 技能",children:v.length===0?(0,t.jsxs)("div",{className:"pstack-empty",children:[(0,t.jsx)("span",{className:"pstack-empty-icon",children:(0,t.jsx)(ue,{size:17})}),(0,t.jsx)("p",{className:"pstack-empty-title",children:"没有找到匹配的技能"}),(0,t.jsx)("p",{className:"pstack-empty-hint",children:"换个更短的关键词，或者选择「全部」分组。"}),(0,t.jsx)("button",{type:"button",className:"pstack-reset",onClick:Ee,children:"清除搜索条件"})]}):B.map(r=>(0,t.jsxs)("div",{className:"pstack-group",role:"group","aria-label":r.group.label,children:[(0,t.jsx)("div",{className:"pstack-group-label",role:"presentation",children:r.group.label}),r.items.map(({entry:d,index:k})=>(0,t.jsx)(qe,{entry:d,index:k,active:k===I,inserted:ve.has(d.id),optionId:F(d.id),onHover:we,onSelect:ae},d.id))]},r.group.id))}),(0,t.jsxs)("div",{className:"pstack-foot",children:[(0,t.jsx)("span",{className:"pstack-touch-hint",children:"点按一行即可插入"}),(0,t.jsxs)("span",{className:"pstack-keys",children:[(0,t.jsx)("kbd",{children:"↑"}),(0,t.jsx)("kbd",{children:"↓"}),(0,t.jsx)("span",{className:"pstack-key-text",children:"选择"}),(0,t.jsx)("kbd",{children:"Enter"}),(0,t.jsx)("span",{className:"pstack-key-text",children:"插入"}),(0,t.jsx)("kbd",{children:"Esc"}),(0,t.jsx)("span",{children:"关闭"})]}),T.length>0?(0,t.jsxs)("span",{className:"pstack-foot-count",children:["草稿已引用 ",T.length," 个技能"]}):null]})]}),document.body):null;return(0,t.jsxs)("span",{className:"pstack-root","data-pstack-control":!0,children:[(0,t.jsxs)("button",{ref:N,type:"button",className:"pstack-trigger","aria-label":"技能","aria-haspopup":"dialog","aria-expanded":s,"aria-controls":s?l:void 0,title:Ce,disabled:R,onClick:ye,children:[(0,t.jsx)(Oe,{}),(0,t.jsx)("span",{children:"技能"}),(0,t.jsx)(Be,{})]}),(0,t.jsx)("span",{className:"pstack-sr",role:"status","aria-live":"polite","aria-atomic":"true",children:xe}),Le]})}function me({sessionId:e,useInput:n,inputActions:i}){let o=n?n(l=>l.draft):void 0,c=n?n(l=>l.phase):void 0;return(0,t.jsx)($e,{input:n?{draft:o??"",phase:c}:void 0,inputActions:i,sessionId:e})}var be="pstack-client",ke=[];function Z(e,n){try{console.warn("[pstack] "+e,n)}catch{}}function ge(e){if(!(!e||typeof e.inject!="function"))try{e.inject("conversation.input.left",()=>{try{return e.register({name:"conversation.input.left",id:"pstack-skills",order:60},me)}catch(n){return Z("输入栏技能按钮未挂载。",n),()=>{}}})}catch(n){Z("输入栏技能按钮未挂载。",n)}}function he(e){try{ie(),typeof e.inject=="function"?e.inject(["slots"],n=>{ge(n.slots)}):ge(e.slots)}catch(n){Z("输入栏技能按钮初始化失败。",n)}}var Je={name:be,inject:ke,apply:he};

    return module.exports;
  },
});
