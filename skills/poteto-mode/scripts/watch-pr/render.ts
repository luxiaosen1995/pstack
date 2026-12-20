import type * as T from "./types.ts";
export const renderJson = (verdict: T.WatcherVerdict): string =>
  `${JSON.stringify(verdict)}\n`;
function ciCell(row: T.PrSnapshot): string {
  if (row.kind !== "open") return "\u2014";
  const was = row.ci.hadPreviousPassingCi ? "，此前为 ✅" : "";
  switch (row.ci.kind) {
    case "ci-clean":
      return "✅";
    case "ci-pending":
      return `⏳ ${row.ci.pending.length} 项待完成${was}`;
    case "ci-failing":
      return `❌ ${row.ci.failed.length} 项失败${row.ci.pending.length ? `，${row.ci.pending.length} 项待完成` : ""}${was}`;
    case "ci-github-rejected":
      return `❌ GitHub 报告有检查失败${was}`;
    default: {
      const exhaustive: never = row.ci;
      return exhaustive;
    }
  }
}
function reviewCell(row: T.PrSnapshot): string {
  if (row.kind !== "open") return "\u2014";
  const open = row.threads.length;
  return row.reviewAutomationRunning
    ? open
      ? `🤖 运行中，${open} 条未解决`
      : "🤖 运行中"
    : open
      ? `📝 ${open} 条未解决`
      : "✅";
}
function mergeCell(row: T.PrSnapshot): string {
  if (row.kind === "merged") return "✅ 已合并";
  if (row.kind === "closed") return "❌ 已关闭";
  if (row.facts.isDraft) return "⏸ 草稿";
  if (row.facts.reviewDecision === "CHANGES_REQUESTED")
    return "⚠️ 已要求修改";
  return row.facts.mergeable === "CONFLICTING" ||
    row.facts.mergeStateStatus === "DIRTY" ||
    row.facts.mergeStateStatus === "CONFLICTING"
    ? "⚠️ 冲突"
    : "✅";
}
export function renderStatusTable(rows: T.NonEmpty<T.PrSnapshot>): string {
  const lines = ["| PR | CI | 评审 | 合并 |", "| --- | --- | --- | --- |"];
  for (const row of rows) {
    const url = `https://github.com/${row.context.owner}/${row.context.repo}/pull/${row.context.number}`;
    lines.push(
      `| [#${row.context.number}](${url}) | ${ciCell(row)} | ${reviewCell(row)} | ${mergeCell(row)} |`
    );
  }
  return `${lines.join("\n")}\n`;
}
function sanitizeText(value: string): string {
  return value
    .replace(/\x1b\[[0-9;]*[a-zA-Z]/g, "")
    .replace(/[\x00-\x1f\x7f-\x9f]/g, "");
}
function threadLine(thread: T.ReviewThread): string {
  const comment = thread.firstComment;
  const path = comment?.path ? sanitizeText(comment.path) : "无";
  const authorLogin = comment?.authorLogin
    ? sanitizeText(comment.authorLogin)
    : "无";
  const bodyLine = (comment?.body ?? "").split(/\r?\n/, 1)[0] ?? "";
  const sanitizedBody = sanitizeText(bodyLine).slice(0, 180);
  return [
    thread.id,
    path,
    comment?.line ?? "无",
    authorLogin,
    `isBugBot=${thread.isBugbot}`,
    `bugbotReviewPasses=${thread.bugbotReviewPasses}`,
    sanitizedBody,
  ].join(" ");
}
type StatusQueryBlocker = {
  readonly kind: "status-query";
  readonly failures: number;
  readonly failure: { readonly detail: string };
};
function renderBlocker(blocker: T.MergeBlocker | StatusQueryBlocker): string {
  switch (blocker.kind) {
    case "merge-conflicts":
      return [
        "BLOCKER: merge-conflicts",
        `pr=${blocker.pr.number}`,
        `mergeable=${blocker.facts.mergeable}`,
        `mergeStateStatus=${blocker.facts.mergeStateStatus}`,
        "action=先解决合并冲突，再等待 CI",
      ].join("\n");
    case "review-threads":
      return [
        "BLOCKER: review-threads",
        `pr=${blocker.pr.number}`,
        `unresolved=${blocker.threads.length}`,
        ...blocker.threads.map(threadLine),
      ].join("\n");
    case "failing-checks": {
      const failed = blocker.ci.kind === "ci-failing" ? blocker.ci.failed : [];
      const details = failed.map(
        (check) =>
          `${check.name} ${check.reportedState} ${check.description} ${check.link}`
      );
      if (blocker.ci.kind === "ci-github-rejected")
        details.push(
          `mergeStateStatus=${blocker.ci.github.mergeStateStatus}`,
          `headRollupState=${blocker.ci.github.headRollupState}`
        );
      return [
        "BLOCKER: failing-checks",
        `pr=${blocker.pr.number}`,
        `failed=${failed.length}`,
        ...details,
      ].join("\n");
    }
    case "merge-gate": {
      const action =
        blocker.reason === "closed-without-merge"
          ? "恢复已关闭的 PR，或把它从排队栈中移除"
          : blocker.reason === "draft-pr"
            ? "先把 PR 标记为可供评审，再等待合并队列"
            : "先解决已要求修改的评审，再等待合并队列";
      return [
        `BLOCKER: ${blocker.reason}`,
        `pr=${blocker.pr.number}`,
        `action=${action}`,
      ].join("\n");
    }
    case "status-query":
      return [
        "BLOCKER: status-query",
        `failures=${blocker.failures}`,
        `detail=${blocker.failure.detail}`,
        "action=核实当前 PR 上下文、GitHub 认证和 API 可用性，然后重新布防",
      ].join("\n");
    default: {
      const exhaustive: never = blocker;
      return exhaustive;
    }
  }
}
export function renderPretty(verdict: T.WatcherVerdict): string {
  switch (verdict.kind) {
    case "QUEUE":
      return `QUEUE: 已捕获 ${verdict.queue.length} 个 PR，自底向上：${verdict.queue.map((pr) => `#${pr.number}`).join(",")}\n`;
    case "STATUS":
      return renderStatusTable(verdict.rows);
    case "WAITING":
      return verdict.reason.kind === "pending-checks"
        ? `WAITING: frontier=#${verdict.frontier.number}；${verdict.reason.pending.length} 项检查待完成\n`
        : `WAITING: frontier=#${verdict.frontier.number} 没有阻塞；正在等待合并队列（${verdict.reason.unmergedCount} 个 PR 未合并）\n`;
    case "ADVANCE":
      return `ADVANCE: 已合并 #${verdict.merged.number}；next=#${verdict.frontier.number}；remaining=${verdict.remaining}\n`;
    case "RETRY":
      return `RETRY: GitHub 状态查询失败；将在 ${verdict.retryInSeconds} 秒后重试\ndetail=${verdict.failure.detail}\n`;
    case "BLOCKER":
      return `${renderBlocker(verdict.blocker)}\n`;
    case "READY": {
      const detail =
        verdict.scope.kind === "single" && verdict.scope.pr.kind === "ready-pr"
          ? `\nmergeStateStatus=${verdict.scope.pr.proof.ci.github.mergeStateStatus}\nreviewDecision=${verdict.scope.pr.proof.gate.reviewDecision}\nisDraft=${verdict.scope.pr.proof.gate.draft === "draft-allowed"}${verdict.scope.pr.proof.gate.draft === "draft-allowed" ? "\nnote=已允许草稿（--allow-draft）；保持草稿——不要标记为就绪" : ""}`
          : "";
      return `READY: 没有合并冲突，没有未解决的评审讨论串，没有失败或待完成的检查${detail}\n`;
    }
    case "COMPLETE":
      return `COMPLETE: 排队栈已全部合并（${verdict.queue.length} 个 PR）\n`;
    case "TIMEOUT":
      if (verdict.reason.kind === "pending-checks")
        return "TIMEOUT: 检查仍未完成\n";
      if (verdict.reason.kind === "status-unavailable")
        return "TIMEOUT: GitHub 状态始终不可用\n";
      return `TIMEOUT: 排队栈仍有 ${verdict.reason.unmergedCount} 个 PR 未合并；frontier=#${verdict.reason.frontier.number}\n`;
    default: {
      const exhaustive: never = verdict;
      return exhaustive;
    }
  }
}
