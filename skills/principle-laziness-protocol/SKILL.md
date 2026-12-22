---
name: principle-laziness-protocol
description: "在重构、评估 diff 大小，或忍不住想增加抽象、层次或信号透传时适用。偏向删除，偏向能解决问题的最小改动。"
disable-model-invocation: true
---

# 懒惰协议

- **收拢决策。** 不要在多个地方重复同一个选择。把它放到唯一的真相来源之后，并用一个简单的标志传递结果。
- **最小化 diff。** 做能解决问题的最小改动。更少的行数胜过“优雅”的样板代码。
