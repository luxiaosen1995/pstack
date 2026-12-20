# MediaPlayerProps

TLC 到达了 12 个状态和 64 个步骤。图表绘制了 7 个状态和 13 条箭头。
步骤 a call comes in 同时改变 Playback 和 Volume。
步骤 the track ends 同时改变 Playback 和 Volume。
步骤 you press stop 同时改变 Playback 和 Volume。

## EventuallyPlays 被违反
TLC 的反例位于 tlc-EventuallyPlays.out。反例有 0 个步骤：
0. Playback Stopped, Volume Normal volume
运行永远停在 "Playback Stopped, Volume Normal volume"。

## QuietWhenStopped 被违反
TLC 的反例位于 tlc-QuietWhenStopped.out。反例有 1 个步骤：
0. Playback Stopped, Volume Normal volume
1. you turn it up: Playback Stopped, Volume Loud

## 成立的规则
TypeOK, NoDeadlock, EventuallyStops, StaysTyped
