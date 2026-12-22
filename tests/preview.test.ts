import { describe, expect, it } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'
import { SKILL_CATALOG } from '../src/shared/catalog.ts'
import { SKILL_PREVIEWS, SKILL_PREVIEW_MAX_CHARS } from '../src/shared/previews.ts'
import { PREVIEW_MAX_CHARS, buildSkillPreview } from '../src/host/preview.ts'
import { checkPreviewsFresh } from '../src/host/generator.ts'

const root = process.cwd()

describe('悬停正文摘录', () => {
  it('去 frontmatter 与 Markdown 装饰，保留正文和代码内容', () => {
    const source = [
      '---', 'name: demo', 'description: "测试"', '---', '',
      '# 一个标题', '', '> 引用说明', '',
      '看 [文档](https://example.test/a) 和 ![示意](img.png)，**加粗**与 *斜体*，\`行内代码\`。', '',
      '- 第一项', '- 第二项', '',
      '~~~ts', 'const answer = 42', '~~~', '',
    ].join('\n')
    const preview = buildSkillPreview(source)
    expect(preview).not.toContain('name: demo')
    expect(preview).toContain('一个标题')
    expect(preview).toContain('引用说明')
    expect(preview).toContain('看 文档 和 ［图：示意］，加粗与 斜体，行内代码。')
    expect(preview).toContain('- 第一项')
    expect(preview).toContain('const answer = 42')
    expect(preview).not.toContain('https://example.test')
    expect(preview).not.toContain('**')
    expect(preview).not.toContain('~~~')
  })

  it('按 Unicode 码点截断，永不超出上限，超长加省略号', () => {
    const preview = buildSkillPreview('开头\n\n' + '🧪汉'.repeat(20), 12)
    expect(Array.from(preview).length).toBeLessThanOrEqual(12)
    expect(preview.endsWith('…')).toBe(true)
    expect(preview).not.toContain('\uFFFD')
    expect(Array.from(buildSkillPreview('短正文', 700))).toEqual(Array.from('短正文'))
    expect(Array.from(buildSkillPreview('abcd', 1))).toEqual(['…'])
    expect(PREVIEW_MAX_CHARS).toBe(700)
  })

  it('生成投影与每份真实源正文一致，键集合完整且每条不超过 700 字符', () => {
    expect(SKILL_PREVIEW_MAX_CHARS).toBe(PREVIEW_MAX_CHARS)
    expect(Object.keys(SKILL_PREVIEWS).sort()).toEqual(SKILL_CATALOG.map(entry => entry.id).sort())
    let total = 0
    for (const entry of SKILL_CATALOG) {
      const source = fs.readFileSync(path.join(root, 'skills', entry.id, 'SKILL.md'), 'utf8')
      const expected = buildSkillPreview(source)
      const actual = SKILL_PREVIEWS[entry.id]
      expect(actual, entry.id).toBe(expected)
      expect(Array.from(actual).length, entry.id).toBeLessThanOrEqual(700)
      expect(actual.trim().length, entry.id).toBeGreaterThan(0)
      total += Array.from(actual).length
    }
    expect(total).toBeLessThanOrEqual(SKILL_CATALOG.length * 700)
    expect(checkPreviewsFresh(root)).toEqual({ ok: true, message: '正文预览与源技能一致' })
  })

  it('摘录不会携带完整长正文，也不泄漏其它技能正文', () => {
    const large = fs.readFileSync(path.join(root, 'skills/poteto-help/SKILL.md'), 'utf8')
    expect(large.length).toBeGreaterThan(5000)
    expect(SKILL_PREVIEWS['poteto-help'].length).toBeLessThanOrEqual(700)
    expect(SKILL_PREVIEWS['poteto-help'].length).toBeLessThan(large.length)
    expect(SKILL_PREVIEWS['architect']).not.toContain('Poteto 模式')
  })
})
