#!/usr/bin/env bash
# 只读的工作树清理审计。按大小、合并状态、未提交工作、远程/PR 状态，以及最近
# 在其中操作过的对话，对每个 git 工作树分类。输出按大小排序的表格，并附带建议
# 的桶。绝不删除任何东西；删除仍是操作手册中由人类把关的步骤。
#
# 用法：worktree-audit.sh [-b|--base <ref>] [repo-path]
#   repo-path 默认为当前仓库。
#   -b 设定 MERGED 列对照检查的 ref（例如 origin/integration）。
#   不传时，基线依次取 origin/HEAD、origin/main、origin/master。
#   origin/HEAD 是远程的默认分支，不一定是 PR 合并进的分支；两者不同时请传 -b。
set -u

base=""
while [ $# -gt 0 ]; do
	case "$1" in
	-b|--base) [ $# -ge 2 ] || { echo "错误：$1 需要一个 ref" >&2; exit 2; }; base="$2"; shift 2 ;;
	-h|--help) sed -n '2,/^set -u/p' "$0" | sed '$d; s/^# \{0,1\}//'; exit 0 ;;
	-*) echo "错误：未知选项：$1" >&2; exit 2 ;;
	*) break ;;
	esac
done

repo="${1:-$(git rev-parse --show-toplevel 2>/dev/null)}"
[ -z "$repo" ] && { echo "当前不在 git 仓库中；请传入仓库路径" >&2; exit 1; }
cd "$repo" || exit 1
git rev-parse --git-dir >/dev/null 2>&1 || { echo "错误：不是 git 仓库：$repo" >&2; exit 1; }

# 主工作树是第一条记录；其余都是候选。
main_wt=$(git worktree list --porcelain | awk '/^worktree /{print $2; exit}')

if [ -z "$base" ]; then
	for cand in "$(git symbolic-ref --short refs/remotes/origin/HEAD 2>/dev/null)" origin/main origin/master; do
		[ -n "$cand" ] && git rev-parse --verify --quiet "$cand^{commit}" >/dev/null && { base="$cand"; break; }
	done
	[ -z "$base" ] && { echo "错误：没有基线 ref（origin/HEAD、origin/main、origin/master 都不存在）；请传入 -b <ref>" >&2; exit 1; }
	echo "警告：未给出 -b；MERGED 列对照 $base 检查" >&2
fi

# 基线决定合并检查。拉取是尽力而为的（第一遍稍陈旧也没关系），并在检查之前
# 运行，因为 -b 可能指向尚未拉取的分支。显式 refspec 即使在单分支克隆里
# 也能创建它。
case "$base" in
origin/*) git fetch origin "+refs/heads/${base#origin/}:refs/remotes/$base" --quiet 2>/dev/null \
	|| echo "警告：无法拉取 $base；合并列可能已过时" >&2 ;;
esac
git rev-parse --verify --quiet "$base^{commit}" >/dev/null 2>&1 || { echo "错误：找不到基线 ref：$base" >&2; exit 1; }

# GNU coreutils（Linux、Homebrew gnubin）把 `stat -f` 当作文件系统状态，
# 把 `date -r` 当作文件名，所以一次性选定 stat 和 date 的参数。
if stat -c %Y / >/dev/null 2>&1; then
	stat_fmt=(-c '%Y %n'); fmt_day() { date -d "@$1" '+%Y-%m-%d'; }
else
	stat_fmt=(-f '%m %N'); fmt_day() { date -r "$1" '+%Y-%m-%d'; }
fi

# 按分支索引的 PR 状态，一次性取回为 [{number, state, head}]，state 为小写。
# Origin 的 CLI 能读取本仓库的 PR 时用 origin，否则用 gh。两者都不行时为空。
prs=$(mktemp)
if command -v origin >/dev/null 2>&1 \
	&& raw=$(origin pr list --author "@me" --state all --limit 1000 \
		--json number,status,headRef 2>/dev/null); then
	printf '%s' "$raw" | jq '[.[] | {number, state: .status, head: .headRef}]' > "$prs" 2>/dev/null
elif raw=$(gh pr list --author "@me" --state all --limit 1000 \
	--json number,state,headRefName 2>/dev/null); then
	printf '%s' "$raw" | jq '[.[] | {number, state: (.state | ascii_downcase), head: .headRefName}]' > "$prs" 2>/dev/null
fi
[ -s "$prs" ] || echo "[]" > "$prs"

# 某个路径对应的对话记录目录，按外壳区分：Cursor、Claude Code、Pi。
# Codex 和 OpenCode 不按项目分组会话，所以不搜索它们。
slash_slug() { printf '%s' "$1" | sed 's#^/##; s#/#-#g'; }
claude_slug() { printf '%s' "$1" | sed 's#[^A-Za-z0-9]#-#g'; }
transcript_dirs() {
	for d in "$HOME/.cursor/projects/$(slash_slug "$1")/agent-transcripts" \
		"$HOME/.claude/projects/$(claude_slug "$1")" \
		"$HOME/.pi/agent/sessions/--$(slash_slug "$1")--"; do
		[ -d "$d" ] && printf '%s\n' "$d"
	done
}
now=$(date +%s)

echo "# base: $base"
printf "SIZE\tAGE\tMERGED\tDIRTY\tREMOTE\tPR\tLAST_CHAT\tBUCKET\tWORKTREE\n"

git worktree list --porcelain | awk '/^worktree /{print $2}' | while read -r wt; do
	[ "$wt" = "$main_wt" ] && continue

	size=$(du -sh "$wt" 2>/dev/null | awk '{print $1}')
	head=$(git -C "$wt" rev-parse HEAD 2>/dev/null)
	head_ts=$(git -C "$wt" log -1 --format='%ct' HEAD 2>/dev/null || echo 0)
	age=$([ "$head_ts" -gt 0 ] 2>/dev/null && echo "$(( (now - head_ts) / 86400 ))d" || echo "?")

	# 被 squash 合并的分支不是基线的祖先，所以 PR 状态才是真正的信号；
	# merge-base 只能识别 fast-forward/rebase 合并。
	git merge-base --is-ancestor "$head" "$base" 2>/dev/null && merged=YES || merged=no

	# 区分真正的 WIP（已跟踪文件的编辑）和可丢弃的未跟踪草稿。
	porcelain=$(git -C "$wt" status --porcelain 2>/dev/null)
	if [ -z "$porcelain" ]; then dirty=clean
	elif printf '%s\n' "$porcelain" | grep -qv '^??'; then
		dirty="wip:$(printf '%s\n' "$porcelain" | grep -cv '^??')"
	else dirty="scratch:$(printf '%s\n' "$porcelain" | grep -c '^??')"; fi

	branch=$(git -C "$wt" symbolic-ref --quiet --short HEAD 2>/dev/null || echo "")
	if [ -z "$branch" ]; then remote=detached
	elif git -C "$wt" show-ref --verify --quiet "refs/remotes/origin/$branch"; then
		[ "$(git -C "$wt" rev-parse "origin/$branch" 2>/dev/null)" = "$head" ] \
			&& remote=pushed \
			|| remote="ahead$(git -C "$wt" rev-list --count "origin/$branch..HEAD" 2>/dev/null)"
	else remote=no-remote; fi

	pr=$([ -n "$branch" ] && jq -r --arg b "$branch" \
		'.[] | select(.head==$b) | "#\(.number)/\(.state)"' "$prs" 2>/dev/null | head -1)
	[ -z "$pr" ] && pr="-"

	# 最近一个在该工作树中操作过的对话（依据其对话记录）。匹配后面紧跟 "/" 或引号的
	# 路径，这样 glint-482 不会匹配到 glint-482-r37。
	# 同时搜索主仓库的对话记录目录和工作树自己的目录。
	last="-"; last_ts=0
	dirs=$( { transcript_dirs "$main_wt"; transcript_dirs "$wt"; } | sort -u)
	if [ -n "$dirs" ]; then
		f=$(printf '%s\n' "$dirs" | tr '\n' '\0' | xargs -0 rg -l -e "${wt}/" -e "${wt}\"" 2>/dev/null \
			| xargs stat "${stat_fmt[@]}" 2>/dev/null | sort -rn | head -1)
		if [ -n "$f" ]; then last_ts=$(echo "$f" | awk '{print $1}')
			last=$(fmt_day "$last_ts" 2>/dev/null); fi
	fi
	recent=$([ "$last_ts" -gt 0 ] 2>/dev/null && [ $(( (now - last_ts) / 86400 )) -le 4 ] && echo yes || echo no)

	case "$dirty" in wip:*) bucket=hold-wip ;; *)
		case "$pr" in */open|*/draft) bucket=hold-open-pr ;; *)
			if [ "$recent" = yes ]; then bucket=verify-recent-chat
			elif [ "$merged" = YES ] || [ "$pr" != "-" ]; then bucket=safe
			else bucket=review; fi ;;
		esac ;;
	esac

	printf "%s\t%s\t%s\t%s\t%s\t%s\t%s\t%s\t%s\n" \
		"$size" "$age" "$merged" "$dirty" "$remote" "$pr" "$last" "$bucket" "$wt"
done | sort -t$'\t' -k1,1 -rh

rm -f "$prs"
