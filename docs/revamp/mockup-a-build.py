import json,re,html,sys,datetime
S=sys.argv[1]; d=json.load(open(f"{S}/data.json")); A=json.load(open(f"{S}/assets.json"))
logo=open("/home/orchestra/Projects/lompoc-deals/public/brand/lompoc-locals-logo.svg").read()
logo=re.sub(r'<\?xml[^>]*\?>','',logo).strip()
CATS={"Food & Drink":"Food","Retail":"Shops","Services":"Services","Auto":"Auto","Health & Beauty":"Health & beauty","Construction":"Construction","Wineries":"Wineries","Entertainment":"Fun","Real Estate":"Real estate","Other":"Other"}
biz=[]
for b in d['biz']:
    if not b['hours_json'] and not (b['paid'] or b['plan_override']): continue
    biz.append({"i":b['id'],"n":b['name'],"s":b['slug'],"c":CATS.get(b['cat'] or 'Other','Other'),"h":b['hours_json'],"m":1 if (b['paid'] or b['plan_override']) else 0,"d":(b['seo_descriptor'] or '')[:40],"a":(b['address'] or '').split(',')[0][:40]})
members=[{"i":m['id'],"n":m['name'],"s":m['slug'],"c":CATS.get(m['cat'] or 'Other','Other'),"d":(m['seo_descriptor'] or m['cat'] or '')[:40],"p":A.get(f"mc{m['id']}"),"l":A.get(f"ml{m['id']}")} for m in d['members']]
events=[{"i":e['id'],"t":e['title'],"l":(e['location'] or '').split(',')[0][:40],"c":e['category'],"s":e['starts_at'],"p":A.get(f"ev{e['id']}"),"b":e['biz']} for e in d['events']]
deals=[{"i":x['id'],"t":x['title'],"k":x['type'],"b":x['biz'],"s":x['slug'],"x":x['expires_at'],"dt":x['discount_text'],"p":A.get(f"dl{x['id']}"),"l":A.get("ml"+str(next((m['id'] for m in d['members'] if m['name']==x['biz']),0)))} for x in d['deals']]
news=[{"t":n['title'],"s":n['slug'],"d":n['published_at'],"p":A.get(f"nw{n['slug'][:30]}")} for n in d['news'][:4]]
DATA=json.dumps({"biz":biz,"members":members,"events":events,"deals":deals,"news":news,"stats":d['stats'],"pulled":d['pulled']},separators=(',',':'))
tpl=open(f"{S}/page.tmpl.html").read()
out=tpl.replace("{{LOGO}}",logo).replace("{{DATA}}",DATA).replace("{{HERO}}",A['hero']).replace("{{VIDEO}}",A['video'])
open(f"{S}/lompoc-live.html","w").write(out); print("written",len(out)//1024,"KB; biz",len(biz),"members",len(members),"events",len(events))
