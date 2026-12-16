# Sources and scope

The CSV files and v0.1.0 release contain numerical predictions from offline evaluations. They exclude camera images, scene keys, expert trajectories, model checkpoints and perturbation assets.

## Camera example on the main branch

The 12 JPEGs in [assets/ns-0044](assets/ns-0044) show a single NAVSIM observation from the [OpenScene dataset](https://huggingface.co/datasets/OpenDriveLab/OpenScene), based on [nuPlan](https://www.nuscenes.org/nuplan). Credit goes to the OpenScene Contributors and the nuPlan dataset creators. The [OpenScene licence notice](https://github.com/OpenDriveLab/OpenScene#license-and-citation), [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/) and [nuPlan non-commercial terms](https://www.nuscenes.org/terms-of-use) apply to these images. The camera files have been renamed and are otherwise unchanged. The README displays them at a reduced size.

The three views are ordered from the oldest frame (1) to the decision frame (4) at 2 Hz. Both runs used the same images and produced identical visual input tensor hashes. The command differed. Only the trajectories from the CSV files are used in the correction training example.

## Datasets

* **NAVSIM** — [NAVSIM](https://github.com/autonomousvision/navsim) uses [OpenScene](https://github.com/OpenDriveLab/OpenScene#license-and-citation), based on nuPlan. Consult OpenScene's attribution, non-commercial and share-alike terms and the nuPlan dataset agreement.
* **nuScenes** — [nuScenes](https://www.nuscenes.org/) by Motional. See the [terms of use](https://www.nuscenes.org/terms-of-use) and [dataset FAQ](https://github.com/nutonomy/nuscenes-devkit/blob/master/docs/faqs.md) for research-use conditions.
* **Bench2Drive** — [project](https://github.com/Thinklab-SJTU/Bench2Drive#license) and [dataset card](https://huggingface.co/datasets/rethinklab/Bench2Drive#license-and-citation). The two sources list different terms. Check the particular distribution you acquired. The project training pool used here has not been verified against an official Bench2Drive split.

## Model references

| Model | Original paper |
|---|---|
| AutoVLA | [A Vision-Language-Action Model for End-to-End Autonomous Driving with Adaptive Reasoning and Reinforcement Fine-Tuning](https://arxiv.org/abs/2506.13757) |
| ReCogDrive | [A Reinforced Cognitive Framework for End-to-End Autonomous Driving](https://arxiv.org/abs/2506.08052) |
| OpenDriveVLA | [Towards End-to-end Autonomous Driving with Large Vision Language Action Model](https://arxiv.org/abs/2503.23463) |
| SimLingo | [Vision-Only Closed-Loop Autonomous Driving with Language-Action Alignment](https://arxiv.org/abs/2503.09594) |
| MindDrive | [A Vision-Language-Action Model for Autonomous Driving via Online Reinforcement Learning](https://arxiv.org/abs/2512.13636) |

The dataset and model names identify the sources of our evaluation. This release is independent of the upstream teams. It does not grant rights to their materials or supply a blanket licence for the included files. Please cite the relevant original work and reference the [versioned repository](https://github.com/Chuanzhi/SafeDriveVLA-Bench/tree/v0.1.0) when reporting analyses of this subset.
