import type { SkillCatalogEntry } from '../../src/shared/types.ts'

/** Synthetic catalog owned by tests. Product skills may be removed without rewriting behavior tests. */
export const FIXTURE_CATALOG: readonly SkillCatalogEntry[] = [
  { id: 'guide', title: '使用向导', summary: '按步骤挑选一个入口。', group: 'start', keywords: ['入门', '向导'], dependencies: [] },
  { id: 'outside-service', title: '外部提醒', summary: '说明需要的服务。', group: 'start', keywords: ['提醒', '备注'], dependencies: [], externalTools: '外部服务与账号', note: '需要单独配置。' },
  { id: 'teach', title: '真正理解它', summary: '把机制逐步讲清楚。', group: 'understand', keywords: ['讲解', '教学', '理解'], dependencies: ['architect'] },
  { id: 'architect', title: '架构设计', summary: '先定模块边界与接口。', group: 'build', keywords: ['架构', '设计', 'TypeScript'], dependencies: [] },
  { id: 'review-code', title: '审查代码', summary: '检查边界与回归风险。', group: 'review', keywords: ['审查', '代码'], dependencies: [] },
  { id: 'verify-regression', title: '回归验证', summary: '运行真实行为探针。', group: 'verify', keywords: ['验证', '回归'], dependencies: [], externalTools: '本地浏览器' },
  { id: 'verify-proof', title: '证明检查', summary: '核对模型与证明。', group: 'verify', keywords: ['证明', '验证'], dependencies: [], externalTools: 'TLC 或 Lean 4' },
  { id: 'principle-tests', title: '先写测试', summary: '让行为先红后绿。', group: 'principles', keywords: ['测试', '原则'], dependencies: [] },
]
