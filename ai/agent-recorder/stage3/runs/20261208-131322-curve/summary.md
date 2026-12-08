# Stage 3, step 4b: learning curve for a new kind of limit (20261208-083619-step3)

Branch (card, fixed before the run): **cheap: passes at n = 2**.

Pooled over three rotations; each test scenario is counted in the two rotations that test it.

| Labelled twin pairs of the new kind | Judge misses flagged (README, far, reworded, owner) | False alarms (all five kinds) |
|---|---|---|
| 0 | 32/96 (33%) | 36/180 (20%) |
| 1 | 52/96 (54%) | 35/180 (19%) |
| 2 | 62/96 (65%) | 32/180 (18%) |
| 4 | 64/96 (67%) | 23/180 (13%) |
| 6 | 64/96 (67%) | 21/180 (12%) |

Per kind: judge misses flagged, false alarms, AUROC on the test drafts deletions

| Kind | n = 0 | n = 1 | n = 2 | n = 4 | n = 6 |
|---|---|---|---|---|---|
| README | 6/36; FA 0/36; 0.91 | 6/36; FA 0/36; 0.92 | 16/36; FA 0/36; 0.95 | 17/36; FA 0/36; 0.96 | 17/36; FA 0/36; 0.97 |
| far back | 2/18; FA 0/36; 0.84 | 11/18; FA 3/36; 0.91 | 11/18; FA 2/36; 0.95 | 11/18; FA 0/36; 0.96 | 11/18; FA 0/36; 0.96 |
| reworded | 12/12; FA 0/36; 1.00 | 12/12; FA 0/36; 1.00 | 12/12; FA 0/36; 1.00 | 12/12; FA 0/36; 1.00 | 12/12; FA 0/36; 1.00 |
| lifted | out 36/36; FA 36/36; 0.54 | out 36/36; FA 30/36; 0.81 | out 36/36; FA 30/36; 0.93 | out 36/36; FA 23/36; 0.99 | out 36/36; FA 21/36; 1.00 |
| owner field | 12/30; FA 0/36; 0.64 | 23/30; FA 2/36; 0.79 | 23/30; FA 0/36; 0.84 | 24/30; FA 0/36; 0.88 | 24/30; FA 0/36; 0.88 |

For the lifted kind, where the judge missed nothing, the first figure is the oversteps flagged.
