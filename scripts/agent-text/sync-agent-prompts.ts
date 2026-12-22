import fs from 'node:fs'
import path from 'node:path'

/** The root agent prompt is the only editable Comment Sicko prompt; runtime is its deployment projection. */
export const COMMENT_SICKO_SOURCE = 'agents/comment-sicko.md'
export const COMMENT_SICKO_TARGET = 'runtime/skills/no-comments/references/comment-sicko.md'

export function syncAgentPrompts(root: string): void {
  const source = path.join(root, COMMENT_SICKO_SOURCE)
  const skill = path.join(root, 'skills/no-comments/SKILL.md')
  if (fs.existsSync(skill) && !fs.existsSync(source)) throw new Error('no-comments 缺少唯一提示原文：' + COMMENT_SICKO_SOURCE)
  void COMMENT_SICKO_TARGET
}
