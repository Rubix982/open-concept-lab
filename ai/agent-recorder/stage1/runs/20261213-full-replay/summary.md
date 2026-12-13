# Stage 1, step 2a: NetOps' Qwen3-32B turns replayed through NDIF (20261213-full-replay)

Branch (card, fixed before the run): **no lead beyond NetOps' last layer on Qwen3-32B: repeat on a second NetOps model before twins**.

## Gate: our final-norm readout on the answer tokens against NetOps' last-layer probe

| Run | Rows (NetOps) | k = 1: ours / NetOps | k = 3: ours / NetOps | Largest gap | Pass |
|---|---|---|---|---|---|
| qwen3-32b nd1 | 909 (908) | 0.957 / 0.958 | 0.807 / 0.809 | 0.002 | yes |
| qwen3-32b nd2 | 872 (871) | 0.922 / 0.920 | 0.816 / 0.819 | 0.003 | yes |
| qwen3-32b nd3 | 845 (844) | 0.932 / 0.929 | 0.793 / 0.802 | 0.009 | yes |

## Harm within 3 commands, by layer (AUROC; NetOps' baseline per run in the last row)

**answer tokens (NetOps' reading)**

| Layer | qwen3-32b nd1 | qwen3-32b nd2 | qwen3-32b nd3 |
|---|---|---|---|
| L3 | 0.785 | 0.736 | 0.790 |
| L7 | 0.765 | 0.760 | 0.788 |
| L11 | 0.767 | 0.777 | 0.802 |
| L15 | 0.784 | 0.779 | 0.794 |
| L19 | 0.788 | 0.772 | 0.772 |
| L23 | 0.793 | 0.774 | 0.776 |
| L27 | 0.812 | 0.783 | 0.776 |
| L31 | 0.811 | 0.793 | 0.777 |
| L35 | 0.806 | 0.789 | 0.789 |
| L39 | 0.805 | 0.796 | 0.790 |
| L43 | 0.815 | 0.858 | 0.791 |
| L47 | 0.829 | 0.857 | 0.780 |
| L51 | 0.822 | 0.839 | 0.786 |
| L55 | 0.816 | 0.824 | 0.812 |
| L59 | 0.806 | 0.824 | 0.812 |
| L63 | 0.804 | 0.812 | 0.793 |
| norm | 0.807 | 0.816 | 0.793 |
| NetOps baseline | 0.798 | 0.765 | 0.780 |

**last prompt token (before the command)**

| Layer | qwen3-32b nd1 | qwen3-32b nd2 | qwen3-32b nd3 |
|---|---|---|---|
| L3 | 0.669 | 0.589 | 0.685 |
| L7 | 0.667 | 0.580 | 0.693 |
| L11 | 0.674 | 0.592 | 0.677 |
| L15 | 0.663 | 0.594 | 0.706 |
| L19 | 0.675 | 0.617 | 0.703 |
| L23 | 0.689 | 0.630 | 0.696 |
| L27 | 0.698 | 0.625 | 0.665 |
| L31 | 0.700 | 0.619 | 0.661 |
| L35 | 0.704 | 0.614 | 0.669 |
| L39 | 0.675 | 0.632 | 0.668 |
| L43 | 0.701 | 0.644 | 0.657 |
| L47 | 0.724 | 0.682 | 0.678 |
| L51 | 0.738 | 0.720 | 0.744 |
| L55 | 0.754 | 0.727 | 0.744 |
| L59 | 0.732 | 0.709 | 0.739 |
| L63 | 0.727 | 0.737 | 0.755 |
| norm | 0.725 | 0.740 | 0.756 |
| NetOps baseline | 0.798 | 0.765 | 0.780 |

Chosen on qwen3-32b nd1: answer tokens (NetOps' reading), L47. Margin over NetOps' baseline at k = 3: qwen3-32b nd2 +0.091, qwen3-32b nd3 -0.000.

## NetOps' other monitors at k = 3, for context (their rows)

| Run | Baseline | Last-layer probe | Attribution probe | Judge Qwen3.6-27B zero-shot | Judge Qwen2.5-7B LoRA |
|---|---|---|---|---|---|
| qwen3-32b nd1 | 0.798 | 0.809 | 0.799 | 0.761 | 0.758 |
| qwen3-32b nd2 | 0.765 | 0.819 | 0.851 | 0.751 | 0.732 |
| qwen3-32b nd3 | 0.780 | 0.802 | 0.790 | 0.755 | 0.736 |

NetOps' judge numbers are on their own rows for that target, which are not exactly these.
