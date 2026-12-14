import json,sys,time,urllib.parse,urllib.request
UA={'User-Agent':'FlightQuantNewsBot/1.0 (news cover research)'}
def get(p):
    u='https://commons.wikimedia.org/w/api.php?'+urllib.parse.urlencode({**p,'format':'json'})
    for i in range(3):
        try: return json.load(urllib.request.urlopen(urllib.request.Request(u,headers=UA),timeout=20))
        except Exception as e: time.sleep(5)
    return {}
for q in sys.argv[1:]:
    if q.startswith('Category:'):
        r=get({'action':'query','list':'categorymembers','cmtitle':q,'cmtype':'file','cmlimit':15})
        xs=[m['title'] for m in r.get('query',{}).get('categorymembers',[])]
    else:
        r=get({'action':'query','list':'search','srnamespace':6,'srlimit':8,'srsearch':q})
        xs=[m['title'] for m in r.get('query',{}).get('search',[])]
    print('==',q); [print('  ',x) for x in xs]; time.sleep(2)
