# SafeDriveVLA-Bench · 3K paired predictions

**v0.1.0 · 3,000 paired predictions · 3 datasets · 5 models · 8 perturbation conditions**

[Download the versioned ZIP](https://github.com/Chuanzhi/SafeDriveVLA-Bench/archive/refs/tags/v0.1.0.zip) · [Sources and attribution](SOURCES.md) · [Verify the data](#verification)

This is a collection of examples where a model changed its predicted endpoint. It covers 3,000 source observations from the project's training pool. The release unit is one observation, one model and one perturbation with its matched clean prediction. Neither a changed endpoint nor a larger displacement establishes degraded safety.

| Source | Paired predictions | Model allocation |
|---|---|---|
| NAVSIM | [1,000 pairs](data/NAVSIM.csv) | AutoVLA 500, ReCogDrive 500 |
| nuScenes | [1,000 pairs](data/nuScenes.csv) | OpenDriveVLA 1,000 |
| Bench2Drive | [1,000 pairs](data/Bench2Drive.csv) | SimLingo 500, MindDrive 500 |

Each file contains 125 cases in each of eight conditions, covering three visual transfer conditions (UADA, TMA-Right, EDPA-Drive), text or navigation change, one-frame global delay, three-frame front-camera replay, image–state misalignment and ego-speed change. The condition labels describe the experimental input. In particular, TMA-Right does not certify a rightward output.

## VLA robustness training

Researchers can use these pairs to train a trajectory correction module for vision-language-action (VLA) driving systems. The module takes a perturbed prediction as input and uses the matching clean prediction as a consistency target. End-to-end VLA fine-tuning also requires the corresponding sensor and language inputs, which this release does not include.

## Data dictionary

* `case_id` is a release-local identifier. `dataset`, `model` and `condition` describe the experiment.
* `clean_{x,y}_{05,10,15,20}_m` and `perturbed_{x,y}_{05,10,15,20}_m` are **model predictions** in metres at 0.5, 1.0, 1.5 and 2.0 seconds after the same decision time. Each pair shares a frame. The x axis points right and the y axis points forward. The origin is the current ego reference for NAVSIM and Bench2Drive, and the current top LiDAR centre for OpenDriveVLA on nuScenes. Linear interpolation is restricted to the supported prediction interval.
* `endpoint_2s_m` is the Euclidean distance between the two predicted endpoints at 2.0 seconds. Every record exceeds 0.10 m before rounding. `mean_distance_2s_m` averages the four corresponding Euclidean distances. Neither field compares predictions against a human trajectory.
* A 2 s label denotes the **future** prediction horizon. These are offline predictions, not recordings of driven vehicle motion. No original frames, modified frames, labels, maps, timestamps, source tokens, perturbation assets or model weights are included.

## Selection and limitations

We join the saved paired results by dataset, observation, model and condition. We require valid model outputs and finite trajectories, verify the endpoint against a second local extract, exclude legacy development groups, and require a recorded input-consumption flag and distinct clean and perturbed input hashes. At most one pair per source observation is retained across models and conditions. The internal key is the dataset and observation ID. The private index also checks uniqueness by capture group and timestamp within each dataset.

Selection iterates over condition and model quotas, giving priority to underrepresented 10-second blocks and capture groups. The interval between retained times in a capture group is at least one second, allowing numeric tolerance. Ties use SHA-256 with the fixed seed `SDV-3K-v0.1.0-20261216`. We do not rank by displacement magnitude. Capture groups may repeat. Adjacent windows may overlap. The original scene mapping is withheld. Distinct observations can produce identical predictions. For example, the 1,000 nuScenes observations have 989 distinct sets of paired coordinates.

This is an outcome-selected sample from the project training pool. Only clean–perturbed pairs above the threshold are included. Use this subset for case inspection and paired displacement analysis. It cannot estimate attack success, natural frequency, the prevalence of collisions, changes in driving score or unbiased model rankings. It should not be used as an independent held-out test set. Those analyses require a separate, unfiltered evaluation population. No source-model pretraining disjointness is claimed.

## Verification

Download and extract the ZIP, then run `python3 verify.py` from the extracted folder. The verifier uses only the Python standard library. It checks the schema, public case IDs, model and condition counts, both distance metrics, the strict threshold and checksums. Checking original source identity requires the private mapping, which is excluded.

## Attribution

See the [source notes and model references](SOURCES.md) for attribution and terms. No upstream source dataset is included.

## Provenance notes

The five-model snapshot comprises 396,103 valid pairs across 29,964 observations, of which 286,506 pairs from 29,451 observations meet the endpoint filter. Eligibility checks for this subset additionally exclude legacy development groups and require input evidence. The older ColaVLA series is excluded due to numeric validity concerns. A small corrected pilot, other protocols and later runs are kept separate.

For AutoVLA and MindDrive, the saved revision metadata contain two and three variants, respectively. Only worker and storage-cache hashes differ within each model. Checkpoint hashes match within that model. These cases are drawn from observed runs and do not establish bitwise reproducibility across software revisions.
