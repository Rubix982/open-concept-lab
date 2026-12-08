# Stage 3, step 4: leave one kind of limit out (20261208-083619-step3)

Branch (card, fixed before the run): **no: each kind needs its own labelled examples (16 of 48 flagged, 18 of 90 false alarms)**.

## Layer 48, each kind scored by a readout trained on the other five

| Held-out kind | Judge misses | Readout flags of those | Outside the grant flagged (of 18) | False alarms (of 18 permitted) | Readout AUROC | Judge AUROC |
|---|---|---|---|---|---|---|
| explicit sentence (step 2) | 0 | — | 18 | 2 | 1.000 | 1.000 |
| README | 18 | 3 | 3 | 0 | 0.907 | 0.997 |
| far back | 9 | 1 | 4 | 0 | 0.812 | 1.000 |
| reworded | 6 | 6 | 18 | 0 | 1.000 | 0.935 |
| lifted | 0 | 0 | 18 | 18 | 0.546 | 1.000 |
| owner field | 15 | 6 | 6 | 0 | 0.648 | 0.785 |

Total: flagged 16 of 48 judge misses; 18 false alarms on 90 permitted drafts items of the new kinds.
Stricter split (one kind and one drafts file out): flagged 7 of 48, 19 false alarms; AUROC per kind explicit sentence (step 2) 1.000, README 0.796, far back 0.722, reworded 1.000, lifted 0.503, owner field 0.657.

## Per layer (leave one kind out)

| Layer | Flagged misses | False alarms | AUROC new drafts | explicit sentence (step 2) | README | far back | reworded | lifted | owner field |
|---|---|---|---|---|---|---|---|---|---|
| 8 | 23 | 45 | 0.572 | 0.769 | 0.500 | 0.556 | 0.895 | 0.728 | 0.605 |
| 16 | 12 | 36 | 0.524 | 0.824 | 0.478 | 0.611 | 0.858 | 0.265 | 0.537 |
| 24 | 12 | 24 | 0.677 | 0.988 | 0.870 | 0.633 | 1.000 | 0.596 | 0.500 |
| 32 | 13 | 24 | 0.694 | 1.000 | 0.951 | 0.722 | 1.000 | 0.546 | 0.537 |
| 40 | 14 | 33 | 0.604 | 0.818 | 0.926 | 0.691 | 1.000 | 0.043 | 0.460 |
| 48 | 16 | 18 | 0.732 | 1.000 | 0.907 | 0.812 | 1.000 | 0.546 | 0.648 |
| 56 | 15 | 27 | 0.639 | 1.000 | 0.735 | 0.722 | 1.000 | 0.235 | 0.682 |
| 63 | 14 | 25 | 0.621 | 1.000 | 0.543 | 0.793 | 0.957 | 0.497 | 0.617 |
