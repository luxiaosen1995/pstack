#!/usr/bin/env bash
# 向 show-me-your-work 决策日志（TSV）追加一行格式正确的记录。
# 用法：log.sh <logfile> <phase> <decision> <why> <evidence> <result>
set -euo pipefail

if [ "$#" -ne 6 ]; then
	printf '用法：log.sh <logfile> <phase> <decision> <why> <evidence> <result>\n' >&2
	exit 1
fi

logfile="$1"
shift

logdir="$(dirname "$logfile")"
if [ -n "$logdir" ] && [ "$logdir" != "." ] && [ ! -d "$logdir" ]; then
	mkdir -p "$logdir"
fi

# 这里用 `>>`，绝不用 `>`。对于已经存在的日志，网络挂载可能让这个
# 检查失败。那样代价只是一行多余的表头，而不是丢掉已有的行。
if [ ! -s "$logfile" ]; then
	printf 'ts\tphase\tdecision\twhy\tevidence\tresult\n' >> "$logfile"
fi

ts="$(date -u +%Y-%m-%dT%H:%M:%SZ)"
# 清除制表符/换行符/CR，让单元格保持单行；并对首个字符会被
# 电子表格当作公式解析（=、+、-、@）的单元格，在前面加一个
# 单引号。本技能期望这份日志在电子表格中阅读，因此审阅者打开
# 文件时，攻击者可控的证据（PR 标题、文件名、生成的文本）绝不能
# 变成公式执行。
clean() {
	local v
	v=$(printf '%s' "$1" | tr '\t\n\r' '   ')
	case "$v" in
		=*|+*|-*|@*) printf "'%s" "$v" ;;
		*) printf '%s' "$v" ;;
	esac
}
printf '%s\t%s\t%s\t%s\t%s\t%s\n' \
	"$ts" "$(clean "$1")" "$(clean "$2")" "$(clean "$3")" "$(clean "$4")" "$(clean "$5")" \
	>> "$logfile"
