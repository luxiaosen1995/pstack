import {
  branchStatusOf,
  type BudgetedBlocks,
  type BudgetedLemmas,
  byText,
  type Drawn,
  type Facts,
  firstSentence,
  type FoldedEntry,
  formatDoubt,
  type Goal,
  type GoalId,
  humanCaseTag,
  isNativeAxiom,
  isStandardAxiom,
  type LemmaGraph,
  type ProofTree,
  type RootDrawn,
  type Script,
  spanContainsPlace,
  type Step,
  type StepId,
  stripCasePrefix,
  type Trust,
  type Verdict,
} from "../ir.ts";

type BlockReportEntry = {
  id: string;
  block: Drawn;
  entry: FoldedEntry;
  caseTag: string | undefined;
};

function collectAllEntries(
  block: Drawn,
  stableId: string,
  ancestorTags: readonly string[],
  out: BlockReportEntry[],
): void {
  const entries =
    block.foldedEntries.length > 0
      ? block.foldedEntries
      : [
          {
            entry: block.entry,
            last: block.last,
            tag: block.tags[0],
            steps: block.steps,
            inlined: block.inlined,
            errorLabel: block.errorLabel,
          },
        ];

  for (const [idx, entry] of entries.entries()) {
    const id = entries.length > 1 ? `${stableId}[${idx + 1}]` : stableId;
    const caseTag =
      entry.tag !== undefined
        ? humanCaseTag(stripCasePrefix({ rawTag: entry.tag, ancestorTags }))
        : undefined;
    out.push({ id, block, entry, caseTag });
  }

  const primaryTag = block.tags[0];
  const nextAncestors = primaryTag !== undefined ? [...ancestorTags, primaryTag] : ancestorTags;
  for (const [i, child] of block.into.entries()) {
    collectAllEntries(child, `${stableId}.${i}`, nextAncestors, out);
  }
}

export function buildReport(input: {
  facts: Facts;
  graph: LemmaGraph;
  budgetedLemmas: BudgetedLemmas;
  trust: Trust;
  verdict: Verdict;
  hiddenByView?: number;
  script?: Script;
  tree?: ProofTree;
  allBlocks?: RootDrawn[];
  budgetedBlocks?: BudgetedBlocks;
}): string {
  const {
    facts,
    graph,
    budgetedLemmas,
    trust,
    verdict,
    hiddenByView = 0,
    script,
    tree,
    allBlocks,
    budgetedBlocks,
  } = input;
  const lines: string[] = [];

  lines.push(`# ${facts.target}`);
  lines.push("");

  const standardAxioms = facts.axioms.filter(isStandardAxiom).sort(byText);
  const targetMessages = facts.messages.filter((m) => spanContainsPlace(facts.targetSpan, m.at));

  if (verdict.clean) {
    const axNote =
      standardAxioms.length > 0
        ? `最多依赖标准公理（${standardAxioms.join(", ")}）`
        : "不依赖任何公理";
    lines.push(`检查通过。封闭证明${axNote}。`);
  } else {
    lines.push(`审计发现：${verdict.reasons.join("、")}。`);
  }

  lines.push("");
  const metaParts: string[] = [
    `文件：\`${facts.file}\``,
    `模块：\`${facts.module}\``,
    `Lean：\`${facts.lean}\``,
  ];
  if (facts.package) metaParts.splice(2, 0, `包：\`${facts.package}\``);
  lines.push(metaParts.join(" · "));

  const lemmaSummary: string[] = [
    `引理：绘制 ${budgetedLemmas.kept.size} 条，共 ${budgetedLemmas.total} 条`,
  ];
  if (hiddenByView > 0) {
    lemmaSummary.push(
      `视图隐藏了 ${hiddenByView} 条辅助引理`,
    );
  }
  if (budgetedLemmas.cut > 0) lemmaSummary.push(`${budgetedLemmas.cut} 条被预算裁剪`);
  if (graph.reducedEdges > 0)
    lemmaSummary.push(
      `约简了 ${graph.reducedEdges} 条传递边`,
    );
  if (budgetedBlocks) {
    lemmaSummary.push(
      `证明块：绘制 ${budgetedBlocks.shownBlocks} 块，共 ${budgetedBlocks.totalBlocks} 块`,
    );
    if (budgetedBlocks.hiddenBlocks > 0)
      lemmaSummary.push(`${budgetedBlocks.hiddenBlocks} 块被预算汇总`);
  }
  lines.push(`${lemmaSummary.join(" · ")}。`);

  const isPartial =
    script !== undefined &&
    (script.partial === true ||
      (budgetedBlocks !== undefined && budgetedBlocks.roots.some((r) => r.root.where === "term")));
  if (isPartial) {
    lines.push(
      "注意：proof.mmd 只涵盖策略子证明；定理的 term 模式部分不在证明树中。",
    );
  }

  if (trust.paths.length > 0) {
    lines.push("");
    lines.push("## 疑点路径");
    for (const [i, entry] of trust.paths.entries()) {
      const chain = entry.path.map((n) => graph.lemmas.get(n)?.decl.userName ?? n).join(" -> ");
      lines.push(`${i + 1}. ${formatDoubt(entry.doubt)}：${chain}`);
    }
  }

  lines.push("");
  lines.push("## 公理");
  if (facts.axioms.length === 0) {
    lines.push("无。");
  } else {
    for (const ax of [...facts.axioms].sort(byText)) {
      const tag =
        ax === "sorryAx"
          ? "未证明的缺口（sorry）"
          : isStandardAxiom(ax)
            ? "标准"
            : isNativeAxiom(ax)
              ? "未校验的原生代码"
              : "自定义公理";
      lines.push(`- \`${ax}\`（${tag}）`);
    }
  }

  const reportRoots = allBlocks ?? budgetedBlocks?.roots;
  if (script && reportRoots && reportRoots.length > 0) {
    const goalById = new Map<GoalId, Goal>();
    for (const g of script.goals) goalById.set(g.id, g);
    const stepById = new Map<StepId, Step>();
    for (const s of script.steps) stepById.set(s.id, s);

    const entries: BlockReportEntry[] = [];
    for (const [i, r] of reportRoots.entries()) {
      const rootId = reportRoots.length === 1 ? "root" : `root${i}`;
      collectAllEntries(r.block, rootId, [], entries);
    }

    if (entries.length > 0) {
      lines.push("");
      lines.push("## 目标");
      for (const item of entries) {
        const g = goalById.get(item.entry.entry);
        if (!g) continue;
        const status = branchStatusOf(item.block.marks);
        const tagPart = item.caseTag ? `（${item.caseTag}）` : "";
        lines.push(
          `- **${item.id}${tagPart}**（${status}，${g.final}${g.closedBy ? `，${g.closedBy}` : ""}）`,
        );
        for (const hid of g.hyps) {
          const h = script.hyps[hid];
          if (!h) continue;
          const val = h.value !== undefined ? ` := ${h.value}` : "";
          lines.push(`  \`${h.name} : ${h.type}${val}\``);
        }
        lines.push(`  \`⊢ ${g.target}\``);
        if (item.entry.steps.length > 0) {
          const stepTexts = item.entry.steps
            .map((sid) => {
              const s = stepById.get(sid);
              if (!s) return undefined;
              const inl = item.entry.inlined.get(sid)?.filter((t) => !s.text.includes(t));
              return inl && inl.length > 0 ? `${s.text} [${inl.join("; ")}]` : s.text;
            })
            .filter((t): t is string => t !== undefined);
          if (stepTexts.length > 0) {
            lines.push(`  策略：${stepTexts.map((t) => `\`${t}\``).join("; ")}`);
          }
        }
        if (item.entry.errorLabel !== undefined) {
          lines.push(`  失败的步骤：\`${item.entry.errorLabel}\``);
        }
      }
    }
  }

  lines.push("");
  lines.push("## 引理");
  const lemmaNames = [
    graph.target,
    ...[...graph.lemmas.keys()].filter((n) => n !== graph.target).sort(byText),
  ];
  for (const name of lemmaNames) {
    const lemma = graph.lemmas.get(name);
    if (!lemma) continue;
    const loc = lemma.decl.line ? `:${lemma.decl.line}` : "";
    const docPart = lemma.decl.doc ? ` — ${firstSentence(lemma.decl.doc)}` : "";
    lines.push(
      `- \`${lemma.decl.userName}\`（${lemma.decl.kind}，${lemma.decl.module}${loc}）${docPart}`,
    );
    if (lemma.decl.statement)
      lines.push(`  \`${lemma.decl.statement.replace(/\s+/g, " ").trim()}\``);
    if (lemma.library.length > 0) lines.push(`  库：${lemma.library.join(", ")}`);
  }

  if (tree && tree.notes.length > 0) {
    lines.push("");
    lines.push("## 备注");
    for (const note of tree.notes) lines.push(`- ${note}`);
  }

  if (targetMessages.length > 0) {
    lines.push("");
    lines.push("## 消息");
    for (const msg of targetMessages) {
      lines.push(`- ${msg.severity}，位置 ${msg.at.line}:${msg.at.column}：${msg.text}`);
    }
  }

  return lines.join("\n");
}
