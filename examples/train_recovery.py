"""Train a small trajectory corrector on the NAVSIM pairs. Requires PyTorch."""
import csv
from pathlib import Path

import torch
from torch import nn


HERE = Path(__file__).resolve().parent
TIMES = ("05", "10", "15", "20")  # 0.5, 1.0, 1.5 and 2.0 seconds


def read_pairs():
    with (HERE.parent / "data" / "NAVSIM.csv").open(encoding="utf-8", newline="") as f:
        rows = list(csv.DictReader(f))
    ids = [r["case_id"] for r in rows]
    val_ids = set((HERE / "navsim_val_ids.txt").read_text(encoding="utf-8").splitlines())
    if len(ids) != len(set(ids)) or not val_ids or not val_ids < set(ids):
        raise ValueError("Expected unique IDs and a nonempty validation subset.")
    is_val = torch.tensor([case in val_ids for case in ids])

    def coordinates(role):
        keys = [f"{role}_{axis}_{t}_m" for t in TIMES for axis in ("x", "y")]
        return torch.tensor([[float(r[k]) for k in keys] for r in rows], dtype=torch.float32)

    # Only the eight perturbed coordinates enter the network.
    x, clean = coordinates("perturbed"), coordinates("clean")
    if not (torch.isfinite(x).all() and torch.isfinite(clean).all()):
        raise ValueError("Non-finite trajectory coordinates.")
    return x[~is_val], clean[~is_val], x[is_val], clean[is_val]


class Corrector(nn.Module):
    def __init__(self, train_x):
        super().__init__()
        # Compute normalization statistics exclusively on training inputs.
        self.register_buffer("center", train_x.mean(dim=0))
        self.register_buffer("scale", train_x.std(dim=0).clamp_min(1e-5))
        self.delta = nn.Sequential(
            nn.Linear(8, 32), nn.SiLU(), nn.Linear(32, 32), nn.SiLU(), nn.Linear(32, 8)
        )
        # Initially return the unmodified perturbed prediction.
        nn.init.zeros_(self.delta[-1].weight)
        nn.init.zeros_(self.delta[-1].bias)

    def forward(self, perturbed):
        features = (perturbed - self.center) / self.scale
        return perturbed + self.delta(features)


def distances(pred, target):
    """Euclidean distances in metres, one per sample and future time."""
    return torch.linalg.vector_norm((pred - target).reshape(-1, 4, 2), dim=-1)


def main():
    torch.manual_seed(42)
    torch.set_num_threads(1)
    train_x, train_y, val_x, val_y = read_pairs()
    print(f"NAVSIM: {len(train_x)} training pairs, {len(val_x)} validation pairs")
    model = Corrector(train_x)
    optimizer = torch.optim.AdamW(model.parameters(), lr=0.002)
    for epoch in range(1, 31):
        total = 0.0
        for idx in torch.randperm(len(train_x)).split(64):
            perturbed, clean = train_x[idx], train_y[idx]
            corrected = model(perturbed)
            loss = distances(corrected, clean).mean()
            optimizer.zero_grad()
            loss.backward()
            optimizer.step()
            total += loss.item() * len(idx)
        if epoch in (1, 10, 20, 30):
            print(f"Epoch {epoch:2d} | train mean distance {total / len(train_x):.4f} m")

    # Compare the unchanged baseline and the final model on exactly the same cases.
    model.eval()
    with torch.no_grad():
        before = distances(val_x, val_y)
        after = distances(model(val_x), val_y)
    print("Validation distances to the clean prediction (metres)")
    for label, dist in [("Uncorrected", before), ("Corrected", after)]:
        print(f"{label:12s}  four-point mean {dist.mean():.4f}  endpoint {dist[:, -1].mean():.4f}")
    improved = (after[:, -1] < before[:, -1]).sum().item()
    print(f"Smaller endpoint distance in {improved}/{len(val_x)} cases")


if __name__ == "__main__":
    main()
