---
name: principle-migrate-callers-then-delete-legacy-apis
description: "当旧调用方仍然存在、又要引入新的内部 API 时适用。在同一批改动中迁移调用方并删除旧 API，而不是保留兼容层。"
disable-model-invocation: true
---

# 迁移调用方，然后删除旧 API

- 更新测试以断言新的契约，并删除那些只保护重构前实现细节的测试

**何时适用：**
- 没有外部用户依赖向后兼容
- 项目能够承受需要协同的破坏性变更
- 新 API 是一次简化或重构工作的一部分
