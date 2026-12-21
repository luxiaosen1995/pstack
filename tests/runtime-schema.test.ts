import { describe, expect, it } from 'vitest'
import { ADAPTER_VERSION } from '../src/host/adapter.ts'
import { RUNTIME_SCHEMA_VERSION } from '../src/host/generator.ts'
import { parseRuntimeManifest } from '../src/host/runtime-schema.ts'

describe('运行时清单兼容性契约', () => {
  it('旧清单缺少全部可选字段时仍可解析，不要求未来新增的完整性字段', () => {
    const legacy = JSON.stringify({
      schemaVersion: RUNTIME_SCHEMA_VERSION,
      generator: 'dsh-pstack',
      adapterVersion: ADAPTER_VERSION,
      sourceDigest: 'legacy-fixture-without-optional-fields',
      skills: [{
        id: 'teach', dshName: 'pstack-teach', title: '讲解', summary: '解释机制。', group: 'understand',
        keywords: ['教学'], dependencies: [], file: 'skills/teach/SKILL.md', directory: 'skills/teach',
      }],
    })
    const parsed = parseRuntimeManifest(legacy)
    expect(parsed.skills).toHaveLength(1)
    expect(parsed.skills[0]?.id).toBe('teach')
    expect(parsed.skills[0]).not.toHaveProperty('externalTools')
    expect(parsed.skills[0]).not.toHaveProperty('note')
    expect(parsed.skills[0]).not.toHaveProperty('contentSha256')
    expect(parsed.skills[0]).not.toHaveProperty('integrity')
  })

  it('空技能清单合法，但必填字段缺失或类型错误仍被拒绝', () => {
    const empty = parseRuntimeManifest(JSON.stringify({ schemaVersion: 1, generator: 'dsh-pstack', adapterVersion: 1, sourceDigest: 'empty', skills: [] }))
    expect(empty.skills).toEqual([])
    expect(() => parseRuntimeManifest(JSON.stringify({ schemaVersion: 1, generator: 'dsh-pstack', adapterVersion: 1, sourceDigest: 'bad', skills: [{ id: 'teach' }] }))).toThrow(/dshName/)
  })
})
