export const PSTACK_EXTRA_STYLES = `
/* 自定义组合、技能勾选与正文预览：沿用菜单现有表面、文字、圆角和强调色变量。 */
.pstack-menu {
  --pstack-strong-border: color-mix(in srgb, var(--dsw-alias-label-primary, #1f2328) 50%, transparent);
  border: 1px solid var(--pstack-strong-border);
}

.pstack-filter-combos {
  gap: 5px;
  margin-left: auto;
  color: var(--dsw-alias-brand-text, var(--dsw-alias-brand-primary, #3558e6));
}

.pstack-filter-count {
  display: inline-grid;
  place-items: center;
  min-width: 16px;
  height: 16px;
  padding: 0 4px;
  border-radius: 999px;
  background: var(--dsw-alias-interactive-bg-hover, rgba(127, 127, 127, 0.1));
  color: var(--dsw-alias-label-secondary, #6b7280);
  font-size: 10px;
  line-height: 1;
  font-variant-numeric: tabular-nums;
}

.pstack-filter-combos[aria-pressed="true"] .pstack-filter-count {
  background: var(--dsw-alias-bg-layer-2, #ffffff);
  color: inherit;
}

.pstack-row-wrap {
  position: relative;
  display: flex;
  align-items: flex-start;
  gap: 0;
  width: 100%;
  border-radius: var(--dsw-radius-md, 10px);
}

.pstack-row-wrap[data-active="true"] {
  background: var(--dsw-alias-interactive-bg-hover, rgba(127, 127, 127, 0.1));
}

.pstack-row-wrap[data-active="true"]::before {
  content: "";
  position: absolute;
  left: 3px;
  top: 12px;
  bottom: 12px;
  width: 2px;
  border-radius: 2px;
  background: var(--dsw-alias-brand-primary, #4d6bfe);
}

.pstack-row-wrap[data-checked="true"]:not([data-active="true"]) {
  background: color-mix(in srgb, var(--dsw-alias-brand-primary, #4d6bfe) 6%, transparent);
}

.pstack-row-wrap .pstack-row {
  flex: 1 1 auto;
  width: auto;
  min-width: 0;
  padding-right: 2px;
  background: transparent;
}

.pstack-row-wrap .pstack-row[data-active="true"] {
  background: transparent;
}

.pstack-row-wrap .pstack-row[data-active="true"]::before { display: none; }

.pstack-row-check {
  display: grid;
  place-items: center;
  flex: none;
  width: 34px;
  min-height: 36px;
  height: 36px;
  margin-top: 1px;
  cursor: pointer;
}

.pstack-row-check input {
  width: 17px;
  height: 17px;
  margin: 0;
  accent-color: var(--dsw-alias-brand-primary, #4d6bfe);
  cursor: pointer;
}

.pstack-row-check:focus-within {
  outline: 2px solid var(--dsw-alias-brand-primary, #4d6bfe);
  outline-offset: -2px;
  border-radius: 8px;
}

.pstack-row-check input:focus-visible { outline: none; }

.pstack-input {
  width: 100%;
  min-width: 0;
  height: 34px;
  padding: 0 9px;
  border: 1px solid var(--dsw-alias-border-l1, rgba(0, 0, 0, 0.1));
  border-radius: var(--dsw-radius-sm, 8px);
  background: var(--dsw-alias-bg-layer-2, #ffffff);
  color: var(--dsw-alias-label-primary, #1f2328);
  font: inherit;
  font-size: 13px;
  line-height: 20px;
}

.pstack-input::placeholder { color: var(--dsw-alias-label-secondary, #6b7280); opacity: 1; }

.pstack-input:focus {
  outline: 2px solid var(--dsw-alias-brand-primary, #4d6bfe);
  outline-offset: 0;
  border-color: transparent;
}

.pstack-primary-button,
.pstack-secondary-button,
.pstack-text-button,
.pstack-mini-button,
.pstack-danger-button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-height: 28px;
  border: 0;
  border-radius: var(--dsw-radius-sm, 8px);
  font: inherit;
  font-size: 12px;
  line-height: 18px;
  font-weight: 500;
  white-space: nowrap;
  cursor: pointer;
}

.pstack-primary-button {
  padding: 0 10px;
  background: var(--dsw-alias-brand-primary, #4d6bfe);
  color: var(--dsw-alias-label-on-brand, var(--dsw-alias-bg-base, #ffffff));
}

.pstack-secondary-button {
  padding: 0 10px;
  border: 1px solid var(--pstack-strong-border, rgba(31, 35, 40, 0.46));
  background: var(--dsw-alias-bg-layer-2, var(--dsw-alias-bg-base, #ffffff));
  color: var(--dsw-alias-label-primary, #1f2328);
}

.pstack-text-button {
  padding: 0 7px;
  background: transparent;
  color: var(--dsw-alias-brand-text, var(--dsw-alias-brand-primary, #3558e6));
}

.pstack-mini-button {
  height: 28px;
  padding: 0 7px;
  border: 1px solid var(--dsw-alias-border-l1, rgba(0, 0, 0, 0.1));
  background: transparent;
  color: var(--dsw-alias-label-secondary, #6b7280);
  font-size: 11px;
  line-height: 16px;
}

.pstack-danger-button {
  height: 28px;
  padding: 0 9px;
  background: color-mix(in srgb, var(--dsw-alias-state-error-primary, #d14343) 13%, transparent);
  color: color-mix(in srgb, var(--dsw-alias-state-error-primary, #d14343) 65%, var(--dsw-alias-label-primary, #1f2328));
}

@media (hover: hover) {
  .pstack-primary-button:hover { filter: brightness(1.08); }
  .pstack-secondary-button:hover { background: var(--dsw-alias-interactive-bg-hover, rgba(127, 127, 127, 0.1)); }
  .pstack-text-button:hover { background: var(--dsw-alias-interactive-bg-hover, rgba(127, 127, 127, 0.1)); }
  .pstack-mini-button:hover { background: var(--dsw-alias-interactive-bg-hover, rgba(127, 127, 127, 0.1)); color: var(--dsw-alias-label-primary, #1f2328); }
  .pstack-danger-button:hover { background: color-mix(in srgb, var(--dsw-alias-state-error-primary, #d14343) 20%, transparent); }
}

.pstack-primary-button:focus-visible,
.pstack-secondary-button:focus-visible,
.pstack-text-button:focus-visible,
.pstack-mini-button:focus-visible,
.pstack-danger-button:focus-visible {
  outline: 2px solid var(--dsw-alias-brand-primary, #4d6bfe);
  outline-offset: 1px;
}

.pstack-editor {
  display: flex;
  flex-direction: column;
  gap: 5px;
  flex: none;
  margin: 0 12px 7px;
  padding: 9px 10px 8px;
  border: 1px solid var(--dsw-alias-border-l1, rgba(0, 0, 0, 0.08));
  border-radius: var(--dsw-radius-md, 10px);
  background: var(--dsw-alias-bg-base, #ffffff);
}

.pstack-editor-head { display: flex; align-items: center; justify-content: space-between; gap: 8px; }

.pstack-editor-mode {
  color: var(--dsw-alias-label-primary, #1f2328);
  font-size: 12px;
  line-height: 18px;
  font-weight: 600;
}

.pstack-editor-label {
  color: var(--dsw-alias-label-secondary, #6b7280);
  font-size: 11px;
  line-height: 16px;
  font-weight: 500;
}

.pstack-editor-row { display: flex; align-items: center; flex-wrap: wrap; gap: 3px 4px; }

.pstack-editor-hint {
  flex: 1 1 140px;
  color: var(--dsw-alias-label-secondary, #6b7280);
  font-size: 11px;
  line-height: 16px;
}

.pstack-combo-list { padding-top: 5px; }

.pstack-combo-row {
  margin: 1px 0;
  border-radius: var(--dsw-radius-md, 10px);
}

.pstack-combo-row[data-active="true"] {
  background: var(--dsw-alias-interactive-bg-hover, rgba(127, 127, 127, 0.1));
}

.pstack-combo-line { display: flex; align-items: center; gap: 2px; min-width: 0; }

.pstack-combo-main {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  flex: 1 1 auto;
  min-width: 0;
  padding: 8px 4px 8px 8px;
  border: 0;
  border-radius: var(--dsw-radius-md, 10px);
  background: transparent;
  color: var(--dsw-alias-label-primary, #1f2328);
  font: inherit;
  text-align: left;
  cursor: pointer;
}

.pstack-combo-main:focus-visible { outline: 2px solid var(--dsw-alias-brand-primary, #4d6bfe); outline-offset: -2px; }

.pstack-combo-icon {
  display: grid;
  place-items: center;
  flex: none;
  width: 26px;
  height: 26px;
  border-radius: var(--dsw-radius-sm, 8px);
  background: var(--dsw-alias-interactive-bg-hover-accent, rgba(77, 107, 254, 0.1));
  color: var(--dsw-alias-brand-text, var(--dsw-alias-brand-primary, #3558e6));
}

.pstack-combo-copy { display: flex; flex-direction: column; gap: 1px; min-width: 0; }

.pstack-combo-name {
  color: var(--dsw-alias-label-primary, #1f2328);
  font-size: 13px;
  line-height: 20px;
  font-weight: 600;
  overflow-wrap: anywhere;
}

.pstack-combo-members {
  display: -webkit-box;
  overflow: hidden;
  color: var(--dsw-alias-label-secondary, #6b7280);
  font-size: 11px;
  line-height: 16px;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
  line-clamp: 2;
  overflow-wrap: anywhere;
}

.pstack-combo-actions { display: inline-flex; align-items: center; gap: 2px; flex: none; padding-right: 3px; }

.pstack-combo-row[data-editing="true"] {
  display: flex;
  flex-direction: column;
  gap: 4px;
  margin: 4px 2px;
  padding: 8px;
  border: 1px solid var(--dsw-alias-border-l1, rgba(0, 0, 0, 0.08));
  background: var(--dsw-alias-bg-base, #ffffff);
}

.pstack-combo-rename-label { color: var(--dsw-alias-label-secondary, #6b7280); font-size: 11px; line-height: 16px; font-weight: 500; }
.pstack-combo-row[data-editing="true"] .pstack-combo-actions { justify-content: flex-end; padding-right: 0; }

.pstack-combo-confirm {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 5px 8px;
  margin: 0 8px 8px;
  padding: 7px 8px;
  border-radius: var(--dsw-radius-sm, 8px);
  background: color-mix(in srgb, var(--dsw-alias-state-error-primary, #d14343) 8%, transparent);
  color: var(--dsw-alias-label-primary, #1f2328);
  font-size: 11px;
  line-height: 16px;
}

.pstack-combo-confirm-actions { display: inline-flex; align-items: center; gap: 3px; margin-left: auto; flex: none; }

.pstack-preview {
  --pstack-strong-border: color-mix(in srgb, var(--dsw-alias-label-primary, #1f2328) 50%, transparent);
  position: fixed;
  z-index: 1201;
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  gap: 4px;
  overflow: hidden;
  padding: 10px 12px 11px;
  border: 1px solid var(--pstack-strong-border);
  border-radius: var(--dsw-radius-lg, 14px);
  background: var(--dsw-alias-bg-layer-2, var(--dsw-alias-bg-base, #ffffff));
  color: var(--dsw-alias-label-primary, #1f2328);
  --dsw-elevation-stroke-color: var(--pstack-strong-border);
  box-shadow: var(--dsw-elevation-prominent, 0 12px 32px rgba(0, 0, 0, 0.2));
  font-family: var(--dsw-font-family, -apple-system, BlinkMacSystemFont, "Segoe UI", "Microsoft YaHei", sans-serif);
  font-size: 13px;
  line-height: 20px;
  text-align: left;
}

.pstack-preview * { box-sizing: border-box; }

.pstack-preview-head { display: flex; flex: none; align-items: baseline; flex-wrap: wrap; gap: 2px 6px; min-width: 0; padding-bottom: 2px; }

.pstack-preview-kicker {
  color: var(--dsw-alias-brand-text, var(--dsw-alias-brand-primary, #3558e6));
  font-size: 11px;
  line-height: 16px;
  font-weight: 600;
  white-space: nowrap;
}

.pstack-preview-title { color: var(--dsw-alias-label-primary, #1f2328); font-size: 12px; line-height: 18px; font-weight: 600; }

.pstack-preview-id {
  overflow: hidden;
  color: var(--dsw-alias-label-secondary, #6b7280);
  font-family: ui-monospace, SFMono-Regular, Consolas, "Liberation Mono", monospace;
  font-size: 11px;
  line-height: 16px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.pstack-preview-external { flex: none; margin: 0; color: #b42318; font-size: 11px; line-height: 16px; font-weight: 500; }
[data-ds-dark-theme] .pstack-preview-external { color: #ff9b94; }

.pstack-preview-body {
  flex: 1 1 auto;
  min-height: 0;
  margin: 0;
  overflow-y: auto;
  overscroll-behavior: contain;
  color: var(--dsw-alias-label-secondary, #6b7280);
  font-size: 12px;
  line-height: 18px;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
  scrollbar-width: thin;
  scrollbar-color: var(--dsw-alias-scrollbar-bg-l2, rgba(127, 127, 127, 0.28)) transparent;
}

.pstack-preview-body::-webkit-scrollbar { width: 9px; }
.pstack-preview-body::-webkit-scrollbar-thumb {
  border: 3px solid transparent;
  border-radius: 999px;
  background: var(--dsw-alias-scrollbar-bg-l2, rgba(127, 127, 127, 0.32));
  background-clip: content-box;
}

.pstack-selection-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 3px 8px;
  flex: none;
  padding: 7px 10px 7px 14px;
  border-top: 1px solid var(--dsw-alias-border-l1, rgba(0, 0, 0, 0.07));
  background: var(--dsw-alias-interactive-bg-hover-accent, rgba(77, 107, 254, 0.06));
}

.pstack-selection-count { color: var(--dsw-alias-label-primary, #1f2328); font-size: 12px; line-height: 18px; font-weight: 500; }
.pstack-selection-actions { display: inline-flex; align-items: center; justify-content: flex-end; flex-wrap: wrap; gap: 4px; margin-left: auto; }

.pstack-picker {
  flex: none;
  max-height: 158px;
  overflow-y: auto;
  margin: 0 12px 7px;
  padding: 8px 7px 6px;
  border: 1px solid var(--dsw-alias-border-l1, rgba(0, 0, 0, 0.08));
  border-radius: var(--dsw-radius-md, 10px);
  background: var(--dsw-alias-bg-base, #ffffff);
  scrollbar-width: thin;
}

.pstack-picker-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 0 2px 4px 5px;
  color: var(--dsw-alias-label-primary, #1f2328);
  font-size: 12px;
  line-height: 18px;
  font-weight: 500;
}

.pstack-picker-list { display: flex; flex-direction: column; gap: 1px; }

.pstack-picker-target {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  width: 100%;
  min-height: 28px;
  padding: 4px 8px;
  border: 0;
  border-radius: var(--dsw-radius-sm, 8px);
  background: transparent;
  color: var(--dsw-alias-label-primary, #1f2328);
  font: inherit;
  font-size: 12px;
  line-height: 18px;
  text-align: left;
  cursor: pointer;
  overflow-wrap: anywhere;
}

@media (hover: hover) {
  .pstack-picker-target:hover { background: var(--dsw-alias-interactive-bg-hover, rgba(127, 127, 127, 0.1)); }
}

.pstack-picker-target:focus-visible { outline: 2px solid var(--dsw-alias-brand-primary, #4d6bfe); outline-offset: -2px; }
.pstack-picker-target-count { flex: none; color: var(--dsw-alias-label-secondary, #6b7280); font-size: 11px; }
.pstack-picker-new { margin: 3px 0 0 2px; }

@media (max-width: 480px) {
  .pstack-combo-line { flex-wrap: wrap; }
  .pstack-combo-main { flex-basis: 100%; }
  .pstack-combo-line > .pstack-combo-actions { margin-left: auto; padding: 0 5px 5px; }
  .pstack-filter-combos { margin-left: 0; }
}

@media (pointer: coarse) {
  .pstack-row-check { width: 40px; height: 40px; }
  .pstack-mini-button, .pstack-text-button, .pstack-primary-button, .pstack-secondary-button, .pstack-danger-button { min-height: 32px; }
}
`
