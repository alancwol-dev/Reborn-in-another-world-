import asyncio, json, os, sys
GAME=os.path.abspath(sys.argv[1] if len(sys.argv)>1 else os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..','play','index.html'))
from playwright.async_api import async_playwright
NAMES = "DUNGEON_SETS HOUSE_SIZES KEEPSAKES TRAITS TRAP_KINDS OMENS BOSS_MECH ACHIEVEMENTS ARENA_RANKS ARENA_SHOP ARMOR_SLOTS BIOMES BIOMES_EXTRA BOSSES BREWS BUILD_PIECES CHAIN_LINKS CHAIN_STAGES CHEST_CAPS CHEST_CATS CHEST_COST CITIES CLASSES CLASS_FETCH CLASS_SHIELD CLASS_ULTS CLASS_WEAPONS COMPANIONS CRAFT_SKILLS CROPS CROP_SEASONS DIFFICULTY DUN_THEMES DUN_SETS DUN_FORGE ECLIPSE_LINES EL ELEMENTS ELEM_TABLE ELITE_AFFIXES ELITE_RANKS EVOLUTIONS EVO_CHAIN FACTIONS FISH_TABLE FOOD_QUALITY FORAGE FORGE FURNITURE GEM_GRADES GEM_KINDS GUILD_RANKS HOUSE_REQ ITEMS MONSTERS MOUNTS MOVESETS MYTHIC PET_FOODS PRESTIGE RACES RAIDS REALM_LEVELS RECIPES RINGS SEASONS SEASON_FISH SHOP_TYPES SHRINE_BUFFS SKILLS SMELT SMITH_TIERS SPAWN_TABLE SPIRITS STORY STRUCT_DEF TALENTS TIERS WEAPON_DEFS WEAPON_NAMES WEATHER WEEK_EVENTS WILDCRAFT WILD_BY_BIOME WITCH_STOCK DEFAULT_KB SEASON_WEATHER BIOME_WEATHER DUN_TIERS ACTIONS MAT_TIERS COMFORT_LEVELS REALM_BP REALM_SKIES REALM_GROUNDS REALM_WEATHER EVT_TYPES DISHES MEAL_KEYS LEGEND_FISH".split()
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
        pg = await b.new_page(viewport={'width':800,'height':600})
        await pg.goto('file://'+GAME, timeout=120000); await pg.wait_for_timeout(2500)
        out = {}
        for n in NAMES:
            try:
                s = await pg.evaluate(f"""(()=>{{ const seen=new WeakSet(); return JSON.stringify({n}, (k,v)=>{{ if(typeof v==='function') return undefined; if(v&&typeof v==='object'){{ if(seen.has(v)) return undefined; seen.add(v); }} return v; }}); }})()""")
                out[n] = json.loads(s)
            except Exception as e:
                print('fail', n, str(e)[:120])
        extra = await pg.evaluate("""(()=>{ const m={}; for(const t in MONSTERS){ try{ m[t]={mv:monMoves({type:t}), af:monAfflictions({type:t, element:MONSTERS[t].el})}; }catch(e){} } return JSON.stringify({monx:m, xpNeed:[1,5,10,20,30,50,70,100].map(l=>[l,xpNeed(l)]), skXp:[1,2,3,4,5,6,7,8,9].map(l=>[l,skillXpNeed(l)]), DUN_MAX, ULT_LEVEL, SEASON_DAYS: typeof SEASON_DAYS!=='undefined'?SEASON_DAYS:null, HOUSE_REQ, SKILL_MAX_LV, CHAIN_WIN, STACK_MAX, BASE_BAG, MAX_TIER, dungeons: dunList().map(d=>({name:d.name, theme:d.theme, x:Math.round(d.x), z:Math.round(d.z), id:d.id}))}); })()""")
        out['_extra'] = json.loads(extra)
        json.dump(out, open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'data.json'),'w'))
        for k,v in out.items(): print(k, len(v) if hasattr(v,'__len__') else v, end=' | ')
        await b.close()
asyncio.run(main())
