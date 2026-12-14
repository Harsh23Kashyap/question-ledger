import hashlib,json,pathlib
p=pathlib.Path(__file__).parent;data=json.loads((p/'website/study.json').read_text());assert data['source']==json.loads((p/'public-counts.json').read_text());assert data['analysis']==json.loads((p/'results/first/analysis.json').read_text())
for n,h in json.loads((p/'FREEZE.json').read_text()).items():assert hashlib.sha256((p/n).read_bytes()).hexdigest()==h
for side in ['lower','upper']:
 assert len(data['analysis']['envelope'][side])==627
 for b,record in enumerate(data['analysis']['envelope'][side]):assert record['budget']==b and sum(record['allocation'].values())==b
print('Exact site/source/science projections,1254 endpoints and4 seals pass')
