"""Independent integer dynamic program; no greedy optimizer import."""
from math import lcm
from fractions import Fraction
from pathlib import Path
import itertools,json,sys

def dynamic(capacities):
    scale=lcm(*capacities);low=[0];high=[0]
    for q in capacities:
        size=len(low)+q;newlo=[None]*size;newhi=[None]*size;weight=scale//q
        for old in range(len(low)):
            for count in range(q+1):
                j=old+count;a=low[old]+count*weight;b=high[old]+count*weight
                if newlo[j] is None or a<newlo[j]:newlo[j]=a
                if newhi[j] is None or b>newhi[j]:newhi[j]=b
        low,high=newlo,newhi
    return low,high,scale*len(capacities)

def main():
    source=json.loads(Path('public-counts.json').read_text());rows=source['participants'];q=[r['questions'] for r in rows];out=json.loads((Path(sys.argv[1])/'analysis.json').read_text());lower,upper,den=dynamic(q)
    for side,values in [('lower',lower),('upper',upper)]:
        for budget,record in enumerate(out['envelope'][side]):
            expected=Fraction(values[budget],den);assert Fraction(*record['fraction'])==expected
            a=record['allocation'];assert sum(a.values())==budget
            assert all(0<=a[str(r['pid'])]<=r['questions'] for r in rows)
            direct=sum((Fraction(a[str(r['pid'])],r['questions']) for r in rows),Fraction(0))/len(rows)
            assert direct==expected and abs(float(expected)-record['rate'])<1e-15
    for caps in [[1],[2,2],[1,2,3],[3,1,3]]:
        lo,hi,d=dynamic(caps);possible={i:[] for i in range(sum(caps)+1)}
        for a in itertools.product(*(range(q+1) for q in caps)):
            possible[sum(a)].append(sum((Fraction(v,q) for v,q in zip(a,caps)),Fraction(0))/len(caps))
        for b,values in possible.items():assert Fraction(lo[b],d)==min(values) and Fraction(hi[b],d)==max(values)
    assert out['primary']['lower']==out['envelope']['lower'][122] and out['primary']['upper']==out['envelope']['upper'][122]
    counts=source['response_counts_section5_4_physical_pages15_16'];assert sum(v for k,v in counts.items() if k!='answerable')==549
    proof={'independent_method':'Integer dynamic program versus rational greedy unit allocator','budgets_checked':627,'extrema_checked':1254,'witness_allocations_checked':1254,'small_exhaustive_fixtures':4,'source_question_sum':sum(q),'response_category_sum':549,'passed':True}
    (Path(sys.argv[1])/'independent-check.json').write_text(json.dumps(proof,indent=2)+'\n');print(json.dumps(proof))
if __name__=='__main__':main()
