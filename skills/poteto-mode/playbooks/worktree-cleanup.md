### 工作树与模拟器清理（Worktree cleanup）

1. 快照并审计。记录 `df -h /`，然后运行 `scripts/worktree-audit.sh [-b <pr-base-ref>] [repo-path]`（principle-build-the-lever）。不传 `-b` 时，它对照 `origin/HEAD` 检查 `MERGED`，所以当 PR 面向其他分支时，传 `-b origin/<branch>`。它从 `git worktree list` 读取路径，从不手打，因为手打 `myrepo-worktrees/x` 会漏掉位于 `.cursor/worktrees/myrepo/x` 的那一个（principle-encode-lessons-in-structure）。它按大小、年龄、合并状态、未提交工作、PR 状态以及最近触及它的对话对每个工作树分类，然后建议一个桶。对话记录扫描很慢，所以放在后台跑。
2. 桶只是建议，不是许可。被固定的目录和活跃对话才是真凭据（principle-prove-it-works）。从用户或侧边栏取得这个集合，逐一交叉核对每个候选。这个杠杆曾把用户固定的工作树标记为 `safe`，所以以固定集合为准。
3. 删除前先核实使用情况。对每个 `verify-recent-chat` 行，或任何你拿不准的行，把子代理扇出去读对话记录，报告该对话是已固定还是进行中、触及哪些工作树（principle-guard-the-context-window，对话记录是批量数据）。被固定的对话会通过后台子代理把 arena 与复现工作树生成到兄弟工作树里，哪怕它们的名字从未出现在侧边栏，这些工作树也在使用中。按“子代理”一节为每个子代理的工作挑选推理档位。
4. 遇到不可逆的损失就暂停。`wip:N` 是 N 处已跟踪的未提交编辑。先展示 diff 并取得决定，因为删除干净的工作树可以从其分支恢复，但未提交的工作就没了。`scratch:N` 是未跟踪的一次性草稿，可以安全丢弃，但要列出文件。按“自主性”一节，干净、已合并且未在使用的就继续；`wip` 和正在使用的要暂停。
5. 清理已确认的集合。逐个路径 `git worktree remove --force <path>`。如果目录因为被忽略的构建产物而残留，就 `rm -rf` 它，然后 `git worktree prune`。分支引用会保留，所以不会丢提交。用 `df -h /` 确认，并重新列出。
6. 模拟器和其他回收项。模拟器通常是第二大收益。`xcrun simctl --set testing delete all`（XCTestDevices 克隆）、`xcrun simctl delete unavailable`，以及 `xcrun simctl runtime list` 后用 `runtime delete <id>` 删除旧运行时。需要时还有：Xcode 的 `DerivedData` 和 `iOS DeviceSupport`、`~/Library/Application Support/Cursor`（`state.vscdb.backup`，以及 `snapshots/roots/<root>`，其中以你曾被打开为工作区的文件夹命名的 `<root>` 会膨胀）、包缓存（pnpm、uv、brew、yarn）。只清理用户没有表示要保留的缓存。

这是唯一一份删除用户状态却没有代码评审兜底的操作手册，所以上面的关卡就是评审。

**回复：** 前后的 `df -h /` 及回收的空间、被清理的工作树，以及每个被扣下的一行原因（被哪个对话占用，或有未提交的工作）。
