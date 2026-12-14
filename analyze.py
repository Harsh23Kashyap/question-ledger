"""Exact compatibility bounds from published question-count margins."""
from fractions import Fraction
import json,sys
from pathlib import Path

def envelope(participants):
    n=len(participants); units=[(Fraction(1,p['questions']),p['pid']) for p in participants for _ in range(p['questions'])]
    capacities={p['pid']:p['questions'] for p in participants}
    result={}
    for name,reverse in [('lower',False),('upper',True)]:
        ordered=sorted(units,key=lambda v:((-v[0] if reverse else v[0]),v[1]))
        allocation={pid:0 for pid in capacities};value=Fraction(0);rows=[]
        for budget in range(len(ordered)+1):
            if budget:
                weight,pid=ordered[budget-1];allocation[pid]+=1;value+=weight/n
            rows.append({'budget':budget,'fraction':[value.numerator,value.denominator],'rate':float(value),'allocation':{str(k):v for k,v in sorted(allocation.items())}})
        result[name]=rows
    return result

def main():
    source=json.loads(Path('public-counts.json').read_text());participants=source['participants'];counts=source['response_counts_section5_4_physical_pages15_16'];assert len({r['pid'] for r in participants})==20
    questions=sum(r['questions'] for r in participants);errors=counts['partially_incorrect']+counts['incorrect'];assert questions==626 and errors==122
    e=envelope(participants);result={'estimand':'Equally weighted participant mean of documented false-containing responses divided by all questions asked.','questions':questions,'answerable':counts['answerable'],'documented_errors':errors,'pooled_all_questions':errors/questions,'pooled_answerable':errors/counts['answerable'],'primary':{side:e[side][errors] for side in e},'envelope':e,'interpretation':'Identification bounds under published margins, not confidence intervals or observed participant outcomes. Budgets other than122 are counterfactual.'}
    out=Path(sys.argv[1]);out.mkdir(parents=True,exist_ok=False);(out/'analysis.json').write_text(json.dumps(result,indent=2)+'\n');print(json.dumps({k:v for k,v in result.items() if k!='envelope'},indent=2))
if __name__=='__main__':main()
