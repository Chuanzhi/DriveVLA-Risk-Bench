"""Offline check of the three paired-prediction CSVs, using only the standard library."""
from collections import Counter
from pathlib import Path
import csv, math, hashlib
root = Path(__file__).resolve().parent
plans = {
    'NAVSIM': {'AutoVLA': 500, 'ReCogDrive': 500},
    'nuScenes': {'OpenDriveVLA': 1000},
    'Bench2Drive': {'SimLingo': 500, 'MindDrive': 500},
}
methods = {'UADA-transfer', 'TMA-Right-transfer', 'EDPA-Drive-transfer', 'Text-navigation',
           'Global-delay-1', 'Front-replay-3', 'Image-state-misalignment', 'Ego-speed-bias'}
def require(ok, context):
    if not ok:
        raise ValueError(context)
def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()
def verify():
    seen = set()
    coords = [f'{role}_{axis}_{t}_m' for role in ['clean', 'perturbed']
              for t in ['05','10','15','20'] for axis in ['x','y']]
    fields = ['case_id','dataset','model','condition','endpoint_2s_m','mean_distance_2s_m'] + coords
    for name, plan in plans.items():
        with open(root/'data'/(name+'.csv'), encoding='utf8',newline='') as f:
            reader = csv.DictReader(f)
            require(reader.fieldnames == fields, f'{name} columns')
            rows = list(reader)
        require(len(rows)==1000, name)
        require(Counter(r['model'] for r in rows) == plan, f'{name} models')
        require(Counter(r['condition'] for r in rows) == {k:125 for k in methods},f'{name} conditions')
        for r in rows:
            cid = r['case_id']
            require(cid and cid not in seen and r['dataset']==name, cid)
            seen.add(cid)
            z = [float(r[k]) for k in coords]
            require(all(map(math.isfinite, z)), cid)
            distances = [math.hypot(z[j]-z[8+j], z[j+1]-z[9+j]) for j in (0,2,4,6)]
            require(distances[-1] > .1 and float(r['endpoint_2s_m'])>.1, cid)
            require(abs(distances[-1]-float(r['endpoint_2s_m']))<1e-8, cid)
            require(abs(sum(distances)/4-float(r['mean_distance_2s_m']))<1e-8, cid)
        print(name, len(rows), 'verified')
    for line in (root/'SHA256SUMS').read_text(encoding='utf8').splitlines():
        sha, rel = line.split('  ',1)
        filename = (root/rel).resolve()
        require(root in filename.parents and digest(filename)==sha, rel)
    print(len(seen), 'unique case IDs. Checksums OK.')
if __name__=='__main__':
    verify()
