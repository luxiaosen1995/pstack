import {
  byText,
  type CheckedLeanView,
  type Lemma,
  type LemmaGraph,
  type LemmaViewApplied,
  type LemmaViewInfo,
  shortName,
  sortUnique,
  type Through,
  type Trust,
  trustStatusOf,
} from "../ir.ts";

function unhideableReason(input: {
  name: string;
  lemma: Lemma;
  target: string;
  trust: Trust;
}): string | undefined {
  if (input.name === input.target) return "是目标定理";
  const own = input.trust.own.get(input.name) ?? [];
  if (own.some((d) => d.kind === "error")) return "存在失败的步骤";
  if (own.some((d) => d.kind === "sorry")) return "存在未证明的缺口（sorry）";
  if (own.some((d) => d.kind === "native")) return "使用了未校验的原生代码";
  if (own.some((d) => d.kind === "axiom") || input.lemma.decl.kind === "axiom") {
    return "是自定义公理或使用了自定义公理";
  }
  const below = input.trust.below.get(input.name) ?? [];
  if (below.length > 0) return "依赖未证明的缺口或公理";
  return undefined;
}

export function applyLemmaView(input: {
  graph: LemmaGraph;
  trust: Trust;
  view: CheckedLeanView | undefined;
}): LemmaViewApplied {
  const { graph, trust, view } = input;
  const labels = new Map<string, string>();
  const groups = new Map<string, string | null>();
  if (!view || (!view.lemma && !view.group)) {
    return { graph, labels, groups, hiddenCount: 0 };
  }

  const hidden = new Set<string>();
  const ordered = [
    graph.target,
    ...[...graph.lemmas.keys()].filter((n) => n !== graph.target).sort(byText),
  ];

  for (const name of ordered) {
    const lemma = graph.lemmas.get(name);
    if (!lemma) continue;
    const info: LemmaViewInfo = {
      name,
      userName: lemma.decl.userName,
      shortName: shortName(lemma.decl.userName),
      kind: lemma.decl.kind,
      module: lemma.decl.module,
      line: lemma.decl.line,
      doc: lemma.decl.doc,
      statement: lemma.decl.statement,
      isTarget: name === graph.target,
      status: trustStatusOf({
        own: trust.own.get(name) ?? [],
        below: trust.below.get(name) ?? [],
      }),
      axioms: [...lemma.axioms],
      library: [...lemma.library],
    };

    let groupFromLemma: string | undefined;
    if (view.lemma) {
      const answer = view.lemma(info);
      if (answer?.hide) {
        const reason = unhideableReason({ name, lemma, target: graph.target, trust });
        if (reason !== undefined) {
          throw new Error(
            `视图试图隐藏 ${lemma.decl.userName}，但它${reason}。视图只能隐藏干净的支持引理。`,
          );
        }
        hidden.add(name);
        continue;
      }
      if (answer && !answer.hide) {
        labels.set(name, answer.label);
        groupFromLemma = answer.group;
      }
    }

    if (groupFromLemma !== undefined) {
      groups.set(name, groupFromLemma);
    } else if (view.group) {
      const g = view.group(info);
      if (g !== undefined) groups.set(name, g);
    }
  }

  if (hidden.size === 0) {
    return { graph, labels, groups, hiddenCount: 0 };
  }

  const nextLemmas = new Map<string, Lemma>();
  for (const name of ordered) {
    if (hidden.has(name)) continue;
    const lemma = graph.lemmas.get(name);
    if (!lemma) continue;

    const to = new Map<string, Through>();
    const axioms = new Set<string>(lemma.axioms);
    const library = new Set<string>(lemma.library);
    const seenHidden = new Map<string, Through>();
    const work: { ref: string; through: Through }[] = lemma.to.map((e) => ({
      ref: e.name,
      through: e.through,
    }));

    while (work.length > 0) {
      const item = work.shift()!;
      if (hidden.has(item.ref)) {
        const prev = seenHidden.get(item.ref);
        if (prev === "proof" || prev === item.through) continue;
        seenHidden.set(item.ref, item.through);
        const sub = graph.lemmas.get(item.ref);
        if (!sub) continue;
        for (const ax of sub.axioms) axioms.add(ax);
        for (const lib of sub.library) library.add(lib);
        for (const edge of sub.to) {
          const nextThrough: Through =
            item.through === "definition" || edge.through === "definition" ? "definition" : "proof";
          work.push({ ref: edge.name, through: nextThrough });
        }
      } else {
        if (item.ref === name) continue;
        const prev = to.get(item.ref);
        if (prev === undefined || item.through === "proof") to.set(item.ref, item.through);
      }
    }

    nextLemmas.set(name, {
      ...lemma,
      to: [...to.entries()]
        .sort(([a], [b]) => byText(a, b))
        .map(([edgeName, through]) => ({ name: edgeName, through })),
      axioms: sortUnique(axioms),
      library: sortUnique(library),
    });
  }

  return {
    graph: {
      target: graph.target,
      lemmas: nextLemmas,
      reducedEdges: graph.reducedEdges,
    },
    labels,
    groups,
    hiddenCount: hidden.size,
  };
}
