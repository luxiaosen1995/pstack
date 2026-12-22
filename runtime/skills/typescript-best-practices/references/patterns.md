# TypeScript 模式

`SKILL.md` 中每条规则的代码示例。其背后的原则与语言无关。参见 **type-system-discipline** 和 **boundary-discipline** 原则技能。

## 品牌类型

给原始类型打上品牌，使它们不会被混用。在边界处校验一次。下游代码信任该类型。

```ts
type AgentId = string & { readonly __brand: "AgentId" };

function isAgentId(input: string): input is AgentId {
  return isUUID(input);
}

function parseAgentId(input: string): AgentId {
  if (!isAgentId(input)) throw new Error(`Invalid agent id: ${input}`);
  return input;
}

function focusAgent(id: AgentId): void {
  /* 输入是可信的 */
}
```

沿用 `readonly __brand: 'X'` 这种形式。不要另造新约定。

## 可辨识联合

用一个字面量判别字段来建模各变体。每个变体共享同一个字段名，且各变体的值互不相同，因此不可能的组合无法被表示。

```ts
// 不要这样做。布尔值加可选字段会让相互矛盾的状态存在。
type DiffState = { loading: boolean; diff?: GitDiff; error?: string };

// 要这样做。只有合法状态才能存在。
type DiffState =
  | { kind: "loading" }
  | { kind: "ready"; diff: GitDiff }
  | { kind: "error"; error: string };
```

选定一个判别字段名（`kind`、`type`、`tag`）并坚持使用。

## 构造式建模

用本身都合法的部件来构造类型，而不是用运行时检查去约束一个宽松的类型。

非空，用可变元组表示：

```ts
type NonEmpty<T> = [T, ...T[]];

// 不要这样做：T[] 再加上每个调用方都必须重复的长度检查
function pickWinner(entries: string[]): string {
  if (entries.length === 0) throw new Error("no entries");
  return entries[Math.floor(Math.random() * entries.length)];
}

// 要这样做：这个类型的空值根本无法存在
function pickWinner(entries: NonEmpty<string>): string {
  return entries[Math.floor(Math.random() * entries.length)];
}
```

当传入的是普通 `T[]` 时，用守卫收窄一次。此后这个事实会随类型一起传递：

```ts
const isNonEmpty = <T>(arr: T[]): arr is NonEmpty<T> => arr.length > 0;
```

偶数长度，用成对元组表示：

```ts
type Pairs<T> = [T, T][];
```

时间范围，用起点加时长表示：

```ts
// 不要这样做：靠注释承载不变量
type TimeRange = { start: Date; end: Date }; // start <= end

// 要这样做：负范围根本写不出来；需要时再推导出结束时间
type TimeRange = { start: Date; durationMs: number };
```

让 `durationMs` 保持普通数字。只有当原始数字可能被传进期望时长的位置时才给它打品牌（参见“品牌类型”），不要条件反射地品牌化。选择能让坏状态无法构造的表示法，然后在其上暴露你需要的读取方式（`pairs.flat()`、`rangeEnd()` 辅助函数）。

## 最简单的全类型

不要把所有东西都加强。当对 `T[]` 的每个操作都是全函数时，保留 `T[]`：

```ts
const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0); // [] 得到 0，没问题
```

当宽松类型在使用点迫使你撒谎时，再加强它。迹象有：`!`、`arr[0] as T`，以及抛出“不应发生”的错误：

```ts
// 不要这样做：把偏函数偷偷带过编译器
function newestSession(sessions: Session[]): Session {
  return sessions.at(0)!;
}

// 要这样做：加强输入；断言随之消失
function newestSession(sessions: NonEmpty<Session>): Session {
  return sessions[0];
}
```

把结果放宽为 `Session | undefined` 是另一种全函数签名。

## `unknown` 优于 `any`

外部数据始终是 `unknown`。使用前先收窄。

```ts
// 不要这样做
function handle(input: any) {
  return input.foo.bar;
}

// 要这样做
function handle(input: unknown) {
  if (typeof input === "object" && input !== null && "foo" in input) {
    // 已收窄；编译器会验证访问
  }
}
```

外部来源包括 RPC 载荷、`JSON.parse`、`postMessage`、IPC、文件内容、环境变量、数据库结果。

## schema 先于手写守卫

在为外部数据编写逐属性的类型守卫之前，先找仓库的运行时 schema 库和已有的 schema。让一个 schema 负责校验，并从它推导出 TypeScript 类型。不要同时维护一份 schema、一个重复的 interface 和一个会与之漂移的守卫。

```ts
import { z } from "zod";

const UserSchema = z.object({
  id: z.string().uuid(),
  role: z.enum(["admin", "member"]),
});

type User = z.infer<typeof UserSchema>;

function parseUser(input: unknown): User {
  return UserSchema.parse(input);
}
```

当失败是预期中的分支时使用 `safeParse`。当仓库使用其他 schema 库时，使用等价的推断辅助函数。不要为一个守卫新增 schema 依赖。这条规则优先采用代码库已经信任的 schema 体系。

## 不用 `as` 断言

每个 `as` 都是一次潜在的运行时崩溃。只在类型系统已经验证了该声明之后才断言。

```ts
import { z } from "zod";

// 不要这样做
const user = data as User;

// 不要这样做
function isUser(data: unknown): data is User {
  return typeof data === "object" && data !== null && "id" in data;
}

// 要这样做
const userSchema = z.object({ id: z.string(), name: z.string() });
type User = z.infer<typeof userSchema>;

function parseUser(data: unknown): User {
  return userSchema.parse(data);
}
```

当类型先行时，用该类型标注验证器，表明它证明的就是这个类型。这样，如果验证器证明的东西少于该类型，编译器就会拒绝它。把下面对象中的 `name` 去掉，赋值就会编译失败。

```ts
type User = { id: string; name: string };

const userSchema: z.ZodType<User> = z.object({ id: z.string(), name: z.string() });
```

从现有代码中去掉 `as` 进行重构时，先弄清 TypeScript 为什么推断不出来：

- 缺少判别字段：加一个，改用可辨识联合。
- 源类型过宽（例如 `Record<string, unknown>`）：收窄它。
- 边界未定型：用掌管该结构的 schema 解析。只在不存在 schema 的地方新增 schema。
- 确实无法表达：使用品牌类型或 `satisfies`。

## 收窄层级

从最佳到最后的兜底手段：

1. **可辨识联合的 switch / if。** 编译器自动收窄。
2. **`in` 运算符。** `"key" in obj` 收窄到包含该键的变体。
3. **`typeof` / `instanceof`。** 用于原始类型和类实例。
4. **用户定义的类型守卫。** 当上面都不够用时。
5. **`as` 断言。** 只在验证之后使用。

```ts
function area(s: Shape): number {
  if ("radius" in s) return Math.PI * s.radius ** 2; // 收窄为 circle
  return s.width * s.height; // 收窄为 rect
}
```

## 类型守卫

守卫必须真正验证其声明。说谎的守卫比 `as` 更糟。

```ts
function isCircle(s: Shape): s is Shape & { kind: "circle" } {
  return s.kind === "circle";
}
```

尽可能优先使用判别字段收窄。

## 穷尽性

在 default 分支中，把判别值赋给一个 `never` 类型的局部变量。

```ts
// 有返回值的 switch
function area(s: Shape): number {
  switch (s.kind) {
    case "circle":
      return Math.PI * s.radius ** 2;
    case "rect":
      return s.width * s.height;
    default: {
      const _exhaustive: never = s;
      return _exhaustive;
    }
  }
}

// 无返回值的 switch
function handle(s: Shape): void {
  switch (s.kind) {
    case "circle":
      drawCircle(s);
      break;
    case "rect":
      drawRect(s);
      break;
    default: {
      const _exhaustive: never = s;
      void _exhaustive;
    }
  }
}
```

有返回值的 switch 用 return 风格，语句型 switch 用 void 风格。

## `satisfies` 优于 `as`

`satisfies` 在验证的同时不拓宽字面量类型。

```ts
// 不要这样做。会拓宽类型，丢失字面量类型。
const config = { theme: "dark", cols: 3 } as Config;

// 要这样做。既做验证，又保留字面量类型。
const config = { theme: "dark", cols: 3 } satisfies Config;
// config.theme 的类型是字面量 "dark"，而不是 string
```

## 边界校验

在数据进入的边界处校验一次。内部信任类型。参见 **boundary-discipline** 原则技能。

- **线格式**（proto、JSON-RPC）：用 `ignoreUnknownFields` 解析，这样向前兼容的改动不会破坏旧客户端。
- **持久化的 JSON：** 带版本号的 blob，并在解析外层包 try/catch。
- **不要在调用链深处重复校验。**

## 从 schema 推导类型

当 `.proto`、OpenAPI 规范、GraphQL schema 或数据库迁移已经定义了一个结构时，从生成的类型推导，而不是复制它们。

```ts
// 不要这样做。重复定义结构，schema 一变就漂移。
type CheckSummary = {
  totalCount: number;
  checks: { name: string; status: string }[];
};
function renderChecks(s: CheckSummary) {
  /* ... */
}

// 要这样做。从生成的 schema 类型推导。
import type { ChecksMessage } from "<generated module>";
function renderChecks(s: Pick<ChecksMessage, "totalCount" | "checks">) {
  /* ... */
}
```

在编写新 interface 之前，先用 `Pick`、`Omit`、`Parameters`、`ReturnType`、`Awaited`、`typeof`。

## 对象参数

```ts
// 不要这样做。把两个参数对调，照样能编译。
openFile(uri, {
  startLineNumber: 10,
  startColumn: 1,
  endLineNumber: 10,
  endColumn: 1,
});

// 要这样做。与顺序无关，自说明。
openFile({
  uri,
  selection: {
    startLineNumber: 10,
    startColumn: 1,
    endLineNumber: 10,
    endColumn: 1,
  },
});
```

在热路径上跳过：逐帧渲染、分词器、解析器，以及任何分配成本要紧的紧凑循环。
