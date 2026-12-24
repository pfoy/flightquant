"""Write a new, external, review-only set of monthly route partitions."""
import argparse
import json
import tempfile
from datetime import datetime, timezone
from pathlib import Path

if __package__:
    from . import route_cells, stage_bts as stage
else:
    import route_cells
    import stage_bts as stage


def partition(cache, output, end, count):
    if not 1 <= count <= 13:
        raise ValueError('Choose 1 to 13 consecutive months')
    months = stage.window(end, count)
    output = output.resolve()
    if output.is_relative_to(Path(__file__).resolve().parents[1]) or output.exists():
        raise ValueError('Choose a new directory outside the site')
    sources = {}
    files = [Path(m.__file__) for m in (stage,stage.bts,route_cells)] + [Path(__file__)]
    identities = route_cells.Identities()
    manifest = dict(schema=3, generatedUTC=datetime.now(timezone.utc).isoformat(),
                    scripts={f.name:stage.digest(f) for f in files}, months=sources)
    output.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory(dir=output.parent) as tmp:
        run = Path(tmp)
        for label in months:
            year, month = map(int,label.split('-'))
            path = cache / f'{year}_{month}.zip'
            source = sources[label] = stage.cached_source(path, label)
            part = route_cells.Partition(identities)
            stats = {}
            row, _ = stage.read_month(path,label,stats,partition=part)
            if stage.digest(path)!=source['sha256']:
                raise ValueError(f'{label} input changed during aggregation')
            target = run / (label+'.jsonl')
            with target.open('w') as stream:
                for cell in part.export(row['airlines'],row['airports'],row['total']):
                    stream.write(json.dumps(cell,separators=(',',':'),allow_nan=False)+'\n')
            stage.require(part.unique_operations == stats['rows'], label + ' operation count mismatch')
            source.update(uniqueOperations=part.unique_operations, outputSHA256=stage.digest(target), cells=len(part.cells), clock=part.clock,
                          national=row['total'],rows=stats['rows'], columns=stats['columns'])
        (run/'manifest.json').write_text(json.dumps(manifest,indent=2))
        run.rename(output)
    return manifest


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('cache',type=Path)
    parser.add_argument('output',type=Path)
    parser.add_argument('--end',required=True)
    parser.add_argument('--months',type=int,default=12)
    args = parser.parse_args()
    result = partition(args.cache,args.output,args.end,args.months)
    print('Review only:',sum(m['rows'] for m in result['months'].values()),'scheduled rows')
