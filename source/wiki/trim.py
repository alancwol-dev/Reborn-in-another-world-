# turns data.json (raw export from extract.py) into wiki_data.json (what the wiki reads)
import json, os
here=os.path.dirname(os.path.abspath(__file__))
d=json.load(open(os.path.join(here,'data.json'))); x=d['_extra']
BN={**{k:v['name'] for k,v in d['BIOMES'].items()}, **{k:v['name'] for k,v in d['BIOMES_EXTRA'].items()}}
BI={**{k:v.get('icon','') for k,v in d['BIOMES'].items()}, **{k:v.get('icon','') for k,v in d['BIOMES_EXTRA'].items()}}
where={}
def add(t,s):
    where.setdefault(t,[])
    if s not in where[t]: where[t].append(s)
for b,lst in d['SPAWN_TABLE'].items():
    for t,w in lst: add(t, BN.get(b,b))
for b,lst in d['WILD_BY_BIOME'].items():
    for t,w in lst: add(t, BN.get(b,b))
for b,lst in d['FACTIONS'].items():
    for t in lst: add(t, 'Camps in '+BN.get(b,b))
TIERN=['floors 1–20','floors 21–40','floors 41–60','floors 61–80','floors 81–100']
for th,tiers in d['DUN_TIERS'].items():
    for i,lst in enumerate(tiers):
        for t in lst: add(t, f"{d['DUN_THEMES'][th]['name']} dungeons ({TIERN[i] if i<5 else ''})")
for th,v in d['DUN_THEMES'].items():
    for f in v.get('fauna',[]): add(f[0], f"{v['name']} dungeons")
for b in d['BOSSES']: add(b['type'], f"World boss: {b['name']}")
for r in d['RAIDS']: add(r['type'], f"Raid boss: {r['name']}")
mons={}
for k,m in d['MONSTERS'].items():
    if k.startswith(('pet_','mount_')) or m.get('companion'): continue
    mx=x['monx'].get(k,{})
    mons[k]={'n':m['name'],'hp':m.get('hp'),'atk':m.get('atk'),'def':m.get('def'),'spd':round(m.get('spd',0),1),'xp':m.get('xp'),'el':m.get('el'),'base':m.get('base'),
      'dun':bool(m.get('dungeon')),'pass':bool(m.get('passive')),'rng':bool(m.get('ranged')),'fly':bool(m.get('fly')),'spirit':bool(m.get('spirit')),
      'drops':[[dd[0],dd[1]] for dd in m.get('drops',[])],'arch':(mx.get('mv') or {}).get('arch'),'moves':(mx.get('mv') or {}).get('moves',[]),'af':mx.get('af',[]),'where':where.get(k,[])}
skills={k:{kk:s[kk] for kk in ['name','cls','kind','mp','cd','pow','r','n','hits','dur','element','eff','icon','desc','book','dungeon','ult','jester','school','chain','chainOf','buff','sum','range','pierce','explode','mythic','party','pets'] if kk in s} for k,s in d['SKILLS'].items()}
items={k:{kk:v[kk] for kk in ['name','cat','value','buy','icon','desc','heal','mana'] if kk in v} for k,v in d['ITEMS'].items()}
keep=['DUNGEON_SETS','HOUSE_SIZES','KEEPSAKES','TRAITS','TRAP_KINDS','OMENS','BOSS_MECH','ACHIEVEMENTS','ARENA_RANKS','ARENA_SHOP','ARMOR_SLOTS','BOSSES','BREWS','BUILD_PIECES','CHEST_CAPS','CHEST_COST','CITIES','CLASSES','CLASS_FETCH','CLASS_SHIELD','CLASS_ULTS','CLASS_WEAPONS','COMPANIONS','CRAFT_SKILLS','CROPS','CROP_SEASONS','DIFFICULTY','DUN_THEMES','DUN_SETS','DUN_FORGE','ECLIPSE_LINES','EL','ELITE_AFFIXES','ELITE_RANKS','EVO_CHAIN','FISH_TABLE','FOOD_QUALITY','FORAGE','FORGE','FURNITURE','GEM_GRADES','GEM_KINDS','GUILD_RANKS','MOUNTS','MOVESETS','MYTHIC','PET_FOODS','PRESTIGE','RACES','RAIDS','REALM_LEVELS','RECIPES','RINGS','SEASONS','SEASON_FISH','SHOP_TYPES','SHRINE_BUFFS','SMELT','SMITH_TIERS','STORY','STRUCT_DEF','TALENTS','TIERS','WEAPON_DEFS','WEATHER','WEEK_EVENTS','WILDCRAFT','BIOME_WEATHER','DEFAULT_KB','ACTIONS','SPIRITS','MAT_TIERS','COMFORT_LEVELS','REALM_BP','REALM_SKIES','REALM_GROUNDS','REALM_WEATHER','EVT_TYPES','DISHES','MEAL_KEYS','LEGEND_FISH']
out={k:d[k] for k in keep}
out['CITIES']=[{kk:c[kk] for kk in ['id','name','biome','x','z','housePrice','tiers','magic','R'] if kk in c} for c in d['CITIES']]
for k,v in out['DUN_THEMES'].items(): out['DUN_THEMES'][k]={'name':v['name']}
for k,v in out['COMPANIONS'].items(): out['COMPANIONS'][k]={kk:v[kk] for kk in ['name','price','icon','city','desc','jester','range','gold','xp','fly'] if kk in v}
for k,v in out['MOUNTS'].items(): out['MOUNTS'][k]={kk:v[kk] for kk in ['name','speed','price','tokens','city','icon','desc','fly','jester'] if kk in v}
out['TIERS']=[{'name':v['name'],'mul':v['mul'],'lv':v.get('lv')} for v in out['TIERS']]
out['BIOMES']={k:{'name':BN[k],'icon':BI[k]} for k in BN}
out['SPAWN']={b:[t for t,w in sorted(lst,key=lambda a:-a[1])] for b,lst in d['SPAWN_TABLE'].items()}
out['monsters']=mons; out['skills']=skills; out['items']=items; out['extra']={k:v for k,v in x.items() if k!='monx'}
json.dump(out,open(os.path.join(here,'wiki_data.json'),'w'),separators=(',',':'),ensure_ascii=False)
print('wiki data', len(mons), 'monsters', len(skills), 'skills', len(items), 'items')
