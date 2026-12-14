import hashlib,json,pathlib,subprocess,sys
p=pathlib.Path(__file__).parent
for n,h in json.loads((p/'WEBSITE_RELEASE.json').read_text()).items():assert hashlib.sha256((p/n).read_bytes()).hexdigest()==h,n
for n,h in json.loads((p/'FREEZE.json').read_text()).items():assert hashlib.sha256((p/n).read_bytes()).hexdigest()==h,n
for n in ['first','fresh']:subprocess.run([sys.executable,'check.py','results/'+n],check=True,cwd=p)
subprocess.run([sys.executable,'check_site.py'],check=True,cwd=p)
print('Release, exact science and sealed inputs verified')
