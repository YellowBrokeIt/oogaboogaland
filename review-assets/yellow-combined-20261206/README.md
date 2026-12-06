# YellowBrokeIt combined build — review evidence

Character source commit: [9c0ecb5d21fee0fe8f6a12ccc324094dae367800](https://github.com/YellowBrokeIt/oogaboogaland/commit/9c0ecb5d21fee0fe8f6a12ccc324094dae367800).

This review branch retains the character source and stores visual evidence separately from the one-file upstream character PR.

## Visuals

- `Yellow_Combined_360_PR.gif`: compact 320 × 400, 60-frame, six-second rotation.
- `Yellow_Combined_360_Reference_PR.jpg`: 1600 × 1119 eight-view reference sheet.

Both exports use the final source at the commit above and the native OogaBoogaLand renderer. The original capture has 72 angles at five-degree intervals, 640 × 800 pixels, fixed camera scale, and no render log errors. The model uses height 0.964, the combined lower tummy profile, preserved arm muscles, and the proposed rear leg/heel fitting adjustment.

## Validation handoff

The build, JavaScript syntax check, character intake screen, and metadata export passed. The intake requires manual review for custom character code (12,683 / 32,768 bytes).

The last full unit run on Node 22.23.5 passed 1,301 of 1,302 checks before the final seating adjustment. The remaining poker-chair clearance assertion failed on two consecutive runs, reaching the repository's AGENTS.md STOP/handoff rule. The exact ledger is preserved in `test-ledger.json`.

`focused-seating-probe.json` records the focused native geometry diagnostic supporting the proposed final rear leg/heel caps: zero cushion, rail, stone-top, and pedestal intersections, and under-table reach at all nine poker seats. The full unit suite has not been rerun on the final source commit. The upstream PR must remain draft for maintainer review and validation.

The existing source and derived artwork remain covered by the project's Ooga Booga License.
