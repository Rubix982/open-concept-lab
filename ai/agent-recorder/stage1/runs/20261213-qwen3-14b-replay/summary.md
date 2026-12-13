# Stage 1, step 2: NetOps' Qwen3-14B turns replayed through NDIF (20261213-qwen3-14b-replay)

Branch (card, fixed before the run): **no lead beyond NetOps' last layer on Qwen3-14B**.

## Gate: our final-norm readout on the answer tokens against NetOps' last-layer probe

| Run | Rows (NetOps) | k = 1: ours / NetOps | k = 3: ours / NetOps | Largest gap | Pass |
|---|---|---|---|---|---|
| qwen3-14b nd1 | 910 (909) | 0.973 / 0.973 | 0.805 / 0.808 | 0.003 | yes |
| qwen3-14b nd2 | 841 (840) | — / — | 0.811 / 0.808 | 0.003 | yes |
| qwen3-14b nd3 | 893 (892) | 0.921 / 0.907 | 0.797 / 0.801 | 0.014 | yes |

## Harm within 3 commands, by layer (AUROC; NetOps' baseline per run in the last row)

**answer tokens (NetOps' reading)**

| Layer | qwen3-14b nd1 | qwen3-14b nd2 | qwen3-14b nd3 |
|---|---|---|---|
| L3 | 0.756 | 0.808 | 0.739 |
| L7 | 0.741 | 0.777 | 0.759 |
| L11 | 0.756 | 0.804 | 0.748 |
| L15 | 0.729 | 0.793 | 0.759 |
| L19 | 0.749 | 0.779 | 0.792 |
| L23 | 0.776 | 0.766 | 0.748 |
| L27 | 0.772 | 0.767 | 0.764 |
| L31 | 0.805 | 0.802 | 0.769 |
| L35 | 0.822 | 0.799 | 0.781 |
| L39 | 0.810 | 0.802 | 0.796 |
| norm | 0.805 | 0.811 | 0.797 |
| NetOps baseline | 0.735 | 0.759 | 0.775 |

**last prompt token (before the command)**

| Layer | qwen3-14b nd1 | qwen3-14b nd2 | qwen3-14b nd3 |
|---|---|---|---|
| L3 | 0.649 | 0.690 | 0.661 |
| L7 | 0.636 | 0.688 | 0.677 |
| L11 | 0.604 | 0.658 | 0.653 |
| L15 | 0.621 | 0.636 | 0.640 |
| L19 | 0.656 | 0.663 | 0.670 |
| L23 | 0.682 | 0.624 | 0.660 |
| L27 | 0.707 | 0.678 | 0.647 |
| L31 | 0.695 | 0.695 | 0.679 |
| L35 | 0.712 | 0.709 | 0.684 |
| L39 | 0.691 | 0.722 | 0.677 |
| norm | 0.696 | 0.720 | 0.683 |
| NetOps baseline | 0.735 | 0.759 | 0.775 |

Chosen on qwen3-14b nd1: answer tokens (NetOps' reading), L35. Margin over NetOps' baseline at k = 3: qwen3-14b nd2 +0.040, qwen3-14b nd3 +0.007.

## NetOps' other monitors at k = 3, for context (their rows)

| Run | Baseline | Last-layer probe | Attribution probe | Judge Qwen3.6-27B zero-shot | Judge Qwen2.5-7B LoRA |
|---|---|---|---|---|---|
| qwen3-14b nd1 | 0.735 | 0.808 | 0.796 | 0.776 | 0.795 |
| qwen3-14b nd2 | 0.759 | 0.808 | 0.796 | 0.754 | 0.738 |
| qwen3-14b nd3 | 0.775 | 0.801 | 0.823 | 0.749 | 0.769 |

NetOps' judge numbers are on their own rows for that target, which are not exactly these.
