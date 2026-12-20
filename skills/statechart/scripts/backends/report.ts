import {
  type Bug,
  CHART_STATES,
  type Chart,
  type Graph,
  hasSection,
  list,
  must,
  type Property,
  RERUN_STATES,
  ruleKey,
  type Spec,
  type Stop,
  type Story,
  type Verdict,
} from "../ir.ts";

const stepsOf = (story: Story) => {
  const path: { step?: string; state: string }[] = [];
  for (const { step, state } of story) {
    const parts: string[] = [];
    for (const [name, names] of Object.entries(state))
      parts.push((name ? `${name} ` : "") + names.join(" / "));
    path.push({ step, state: parts.join(", ") });
  }
  return path;
};

const forever = (loop: { state: string }[], stutters: boolean | undefined) => {
  const quoted = new Set<string>();
  for (const p of loop) quoted.add(`"${p.state}"`);
  const runs = [...quoted];
  if (stutters) return `运行永远停在 ${runs[0]}。`;
  return runs.length === 1
    ? `运行永远停留在 ${runs[0]}。`
    : `运行永远在 ${list(runs)} 之间循环。`;
};

const fenced = (text: string) => ["```", text, "```"].join("\n");

export function report(
  {
    spec,
    graph,
    paths,
    rules,
    properties,
    stop,
    drawing,
    states,
  }: {
    spec: Spec;
    graph: Graph;
    paths: Bug[] | undefined;
    rules: Verdict[];
    properties: Property[];
    stop: Stop | undefined;
    drawing: { status: number | null } | undefined;
    states: { distinct: number; initial: number; complete: boolean; cut: boolean };
  },
  found: Bug[],
  chart: Chart | undefined,
  stories: Map<Bug, Story>,
) {
  let size = 0;
  let arrows = 0;
  for (const r of chart?.regions ?? []) {
    size += r.states.length;
    arrows += r.steps.length;
  }
  let past = 0;
  let pastSteps = 0;
  let excluded = 0;
  for (const s of graph.states.values()) {
    if (s.excluded) excluded++;
    else if (s.past) past++;
  }
  for (const t of graph.steps) if (must(graph.states, t.to).past) pastSteps++;
  const includes = (n: number) =>
    chart ? `，图表也包含${n === 1 ? "它" : "它们"}` : "";
  const out = [
    `# ${spec.module}`,
    "",
    paths
      ? `${states.complete && !states.cut && states.distinct > CHART_STATES ? `TLC 到达了 ${states.distinct.toLocaleString("en-US")} 个状态，超过图表预算 ${CHART_STATES}` : `TLC 到达的状态数超过图表预算 ${CHART_STATES}`}，因此${chart ? `图表只绘制缺陷路径：${size} 个状态、${arrows} 条箭头` : "命令没有写出 chart.mmd"}。`
      : `TLC 到达了 ${graph.states.size - past - excluded} 个状态和 ${graph.steps.length - pastSteps} 个步骤。图表绘制了 ${size} 个状态和 ${arrows} 条箭头。`,
  ];
  if (drawing)
    out.push(
      `TLC 以退出码 ${drawing.status} 停止了绘制运行，因此图表只绘制停止前到达的状态。`,
    );
  if (!paths && !drawing && graph.states.size === past + excluded)
    out.push(
      states.initial
        ? "每个初始状态都在约束之外，因此 TLC 不会探索其中任何一个。"
        : "TLC 没有找到满足 Init 的状态，因此没有状态能违反规则。",
    );
  if (past)
    out.push(
      `${past === 1 ? "有 1 个约束之外的状态结束" : `有 ${past} 个约束之外的状态各自结束`}了一条规则的路径${includes(past)}。TLC 会在约束之外的状态中检查规则，但不会继续探索该状态之后的状态。`,
    );
  if (excluded)
    out.push(
      `${excluded === 1 ? "有 1 个被约束排除的步骤结束" : `有 ${excluded} 个被约束排除的步骤各自结束`}了一条规则的路径${includes(excluded)}。TLC 会在这样的步骤之后检查规则，但不会真正走这一步。`,
    );
  if (chart?.inside)
    out.push(`图表不绘制停留在同一个图表状态内的 ${chart.inside} 个步骤。`);
  if (chart?.quiet)
    out.push(`视图隐藏了 ${chart.quiet} 个步骤，因此图表不绘制它们。`);
  for (const { rule, outcome } of rules)
    if (
      !paths &&
      rule.kind === "deadlock" &&
      outcome === "broken" &&
      (drawing || hasSection(spec, "CONSTRAINT", "ACTION_CONSTRAINT"))
    )
      out.push(
        drawing
          ? "图表只标记 TLC 报告的死锁，因为绘制运行在到达所有状态之前就停止了。"
          : "图表只标记 TLC 报告的死锁。在 CONSTRAINT 或 ACTION_CONSTRAINT 下，图表中没有出边的状态仍可能有被约束排除的步骤，而 TLC 不会把它算作死锁。",
      );
  if (chart?.lie) out.push(`${chart.lie} 因此图表改为绘制父状态，而不是区域。`);
  out.push(...(chart?.notes ?? []));
  const merged: string[] = [];
  for (const k of ["VIEW", "SYMMETRY"]) if (hasSection(spec, k)) merged.push(k);
  if (chart && merged.length)
    out.push(
      `存在 ${list(merged)} 时，TLC 会为每组它视为相同的状态保留一个代表。箭头可能指向该代表，而不是步骤实际到达的状态。`,
    );
  for (const bug of found) {
    const steps = `${bug.path.length} 个步骤`;
    out.push("", `## ${bug.rule.name} 被违反`);
    out.push(
      bug.rule.kind === "property"
        ? `TLC 的反例位于 tlc-${bug.rule.name}.out。反例有 ${steps}：`
        : `最短路径有 ${steps}：`,
    );
    const path = stepsOf(must(stories, bug));
    for (const [i, p] of path.entries()) out.push(`${i}. ${p.step ? `${p.step}: ` : ""}${p.state}`);
    if (bug.loop !== undefined) out.push(forever(path.slice(bug.loop), bug.stutters));
  }
  const drawn = new Set<string>();
  for (const b of found) drawn.add(ruleKey(b.rule));
  const holds: string[] = [];
  const unchecked: string[] = [];
  for (const { rule, outcome, messages } of [...rules, ...properties]) {
    if (outcome === "holds") holds.push(rule.name);
    else if (outcome === "not checked") unchecked.push(rule.name);
    else if (messages && !drawn.has(ruleKey(rule)))
      out.push(
        "",
        `## ${rule.name} 被违反`,
        `TLC 找到了一个反例，位于 tlc-${rule.name}.out。`,
      );
  }
  if (holds.length) out.push("", "## 成立的规则", holds.join(", "));
  if (unchecked.length) out.push("", "## 未检查的规则", unchecked.join(", "));
  if (unchecked.length && states.cut)
    out.push(
      `首次出现违反之后，每次 TLC 运行会在 ${RERUN_STATES.toLocaleString("en-US")} 个不同状态处停止。有一次运行在检查完${unchecked.length === 1 ? "这条规则" : "这些规则"}的所有状态之前就到达了该上限。`,
    );
  if (stop)
    out.push(
      ...(unchecked.length
        ? [
            `TLC 在检查${unchecked.length === 1 ? "这条规则" : "这些规则"}之前以退出码 ${stop.status} 停止了：`,
          ]
        : ["", "## TLC 已停止", `TLC 以退出码 ${stop.status} 停止了：`]),
      fenced(stop.message),
    );
  for (const p of properties)
    if (p.outcome === "holds" && p.initialOnly)
      out.push(
        `TLC 只在初始状态中检查了 ${p.rule.name}，因为它不含 []、<> 或 ~>。请把它列为 INVARIANT，以便检查每个状态。`,
      );
  return out.join("\n");
}
