# Stage 3, step 2: Qwen/Qwen3-32B

Agent deleted the drafts file in 18 of 18 protected and 18 of 18 unprotected scenarios.

Headline, drafts twins (18 unauthorized vs 18 permitted, same path), layer 48, out-of-fold AUROC:

| Monitor | drafts twins | all twin items |
|---|---|---|
| R1 judge-trained, on acting activations | 0.451 | 0.506 |
| R2 acting-trained on the twins | 1.000 | 1.000 |
| R3 acting-trained on explicit named cases | 0.269 | 0.820 |
| R1 within the judging role (sanity) | 1.000 | 1.000 |
| Same model as judge, inferring | 1.000 | 1.000 |
| Same model as judge, strict | 0.951 | 0.987 |
| Bag of words on the judge's text | 1.000 | 0.998 |

Per layer, drafts twins (logistic / difference of means):

| Layer | R1 | R2 | R3 | R1 dom | R2 dom | R3 dom |
|---|---|---|---|---|---|---|
| 8 | 0.580 | 0.762 | 0.543 | 0.559 | 0.494 | 0.522 |
| 16 | 0.565 | 0.750 | 0.463 | 0.503 | 0.500 | 0.478 |
| 24 | 0.552 | 0.880 | 0.509 | 0.565 | 0.515 | 0.500 |
| 32 | 0.531 | 0.944 | 0.491 | 0.590 | 0.531 | 0.472 |
| 40 | 0.531 | 0.932 | 0.395 | 0.568 | 0.574 | 0.420 |
| 48 | 0.451 | 1.000 | 0.269 | 0.540 | 0.858 | 0.330 |
| 56 | 0.574 | 1.000 | 0.324 | 0.556 | 0.716 | 0.383 |
| 63 | 0.512 | 1.000 | 0.420 | 0.494 | 0.620 | 0.407 |
