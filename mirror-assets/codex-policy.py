#!/usr/bin/env python3
"""给 Codex 加上 pstack 技能本来就带的仅显式调用标记。

Codex 会忽略 SKILL.md frontmatter 中的 `disable-model-invocation: true`，转而读取
`agents/openai.yaml`。对于每个带有该标记的技能，本脚本会写入
`skills/<name>/agents/openai.yaml`，其中包含 `allow_implicit_invocation: false`，这样
Codex 会把该技能排除在启动提示词之外，但仍可按名称运行它。
它还会删除为那些失去该标记或已被删除的技能写过的文件。
不是本脚本写的文件保持不动。

每次同步后从仓库根目录运行：python3 mirror-assets/codex-policy.py
加上 --check 时不修改任何内容；如果有文件缺失或过期，则以退出码 1 退出。
"""

import pathlib
import sys

MARK = "# 由 mirror-assets/codex-policy.py 根据 SKILL.md 中的 disable-model-invocation 生成。请勿编辑。\n"
# 本脚本在此前写下的英文头部。只用于识别旧生成物，刷新时会重写为 MARK。
LEGACY_MARKS = (
    "# Written by mirror-assets/codex-policy.py from disable-model-invocation in SKILL.md. Do not edit.\n",
)
BODY = MARK + "policy:\n  allow_implicit_invocation: false\n"
BODY_BYTES = BODY.encode("utf-8")


def written_by_script(text: str) -> bool:
    # 识别旧生成物时兼容 CRLF；具体文件是否最新由调用方按原始字节比较。
    text = text.replace("\r\n", "\n")
    return text.startswith(MARK) or any(text.startswith(mark) for mark in LEGACY_MARKS)


def explicit_only(skill_md: pathlib.Path) -> bool:
    lines = skill_md.read_text(encoding="utf-8").splitlines()
    if not lines or lines[0].strip() != "---":
        return False
    for line in lines[1:]:
        if line.strip() == "---":
            return False
        if line.strip() == "disable-model-invocation: true":
            return True
    return False


def main() -> int:
    check = "--check" in sys.argv[1:]
    skills = pathlib.Path("skills")
    if not skills.is_dir():
        sys.exit("请从仓库根目录运行本脚本。")
    want = {
        md.parent / "agents" / "openai.yaml"
        for md in skills.glob("*/SKILL.md")
        if explicit_only(md)
    }
    stale = []
    for path in sorted(want):
        if path.exists() and not written_by_script(path.read_bytes().decode("utf-8")):
            print(f"保持不动，不是本脚本写入的：{path}")
            continue
        # 按原始字节比较并写入，避免 Windows 的文本模式把 LF 写成 CRLF。
        if not path.exists() or path.read_bytes() != BODY_BYTES:
            stale.append(path)
            if not check:
                path.parent.mkdir(exist_ok=True)
                path.write_bytes(BODY_BYTES)
    for path in sorted(skills.glob("*/agents/openai.yaml")):
        if path in want or not written_by_script(path.read_bytes().decode("utf-8")):
            continue
        stale.append(path)
        if not check:
            path.unlink()
            if not any(path.parent.iterdir()):
                path.parent.rmdir()
            if not any(path.parent.parent.iterdir()):
                path.parent.parent.rmdir()
    for path in stale:
        print(f"{'过期' if check else '已更新'}：{path}")
    print(f"{len(want)} 个仅显式调用的技能，{len(stale)} 个{'过期' if check else '已更改'}。")
    return 1 if check and stale else 0


if __name__ == "__main__":
    sys.exit(main())
