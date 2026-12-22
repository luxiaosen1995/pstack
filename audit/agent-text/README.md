# 历史盲法消融与后续恢复范围

本目录的预登记、评分卡、失败模式、裁判/轨迹复核、冻结清单与原有 inventory 是后续改造前的历史记录。它们衡量的是当时预登记的删减实验，不是 DSH 原生工具桥接或自定义组合的验收结果。

## 当前决定

- 历史 C 选择及其数字原样保存在历史工件和 `retention.json` 的 `historicalDecision` 中，未重写、未伪造新评分。
- 用户明确批准「恢复全部旧文档并实现原生 DSH 工具桥接」后，本地提交 `c006544` 从候选 `19fd1b2a` 取回 1407 条被删除的旧路径；详细计数、来源与批准记录见 `followup-scope.json`。
- `retention.json` 的现行 `tier` 为 `C-restored-followup`：保留并适配全部旧技能、文档、代理、自动化与资产，不继续按历史 C 删除原文。
- 冻结盘点早于候选 `19fd1b2` 的两处清理：`docs/dsh/test-plan.md` 已被该候选明确移除，`skills/no-comments/references/comment-sicko.md` 源副本已去重到 `agents/comment-sicko.md`（运行时仍由生成器从 canonical 复制）。二者不属于 C 删除的 1407 条路径，见 `followup-scope.json` 的 `historicalInventoryOmissions`。
- `pnpm audit:text` 只属于旧审计流程；若运行它会按现行保留配置重写 `inventory.json`。本次交付不依赖也不声称重跑了该实验；验收以 `pnpm check`、当前测试与实测记录为准。
