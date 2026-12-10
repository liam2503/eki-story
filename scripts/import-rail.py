from pathlib import Path
import csv,json,collections
root=Path(__file__).resolve().parent.parent
def rows(name):
 p=root/'data-source'/name
 for enc in ('utf-8-sig','cp932'):
  try:
   with p.open(encoding=enc,newline='') as f: return list(csv.DictReader(f))
  except UnicodeDecodeError: pass
 with p.open(encoding="utf-8-sig",errors="replace",newline="") as f: return list(csv.DictReader(f))
stations=[dict(id=r['station_id'], groupId=r['station_g_id'], nameEn=r['station_name_en'], nameJa=r['station_name_jp'], lineId=r['line_id'], prefId=r['pref_id'], latitude=float(r['lat']),longitude=float(r['lon']),address=r['address'],postal=r['post']) for r in rows('Stations.csv') if r['lat'] and r['lon']]
counts=collections.Counter(s['lineId'] for s in stations)
names={r['line_cd']:r['line_name_en'] for r in rows('jptoen.csv')}
colors={r['line_cd']:r['line_color_c'] for r in rows('colors.csv')}
def color(v):
 try: return '#'+f'{int(v,16):06x}'[-6:] if v else '#64748b'
 except ValueError:return '#64748b'
lines=[dict(id=r['line_id'],companyId=r['company_id'],nameJa=r['name_jp'],nameEn=names.get(r['line_id']) or r['name_jp'],color=color(colors.get(r['line_id']) or r['line_color_c']),latitude=float(r['lat'] or 35.68),longitude=float(r['lon'] or 139.76),zoom=int(float(r['zoom'] or 10)),total=counts[r['line_id']]) for r in rows('Lines.csv') if counts[r['line_id']]]
companies=[dict(id=r['company_id'],nameEn=r['company_name_en'],nameJa=(r['company_name_en'] if '�' in r['company_name_jp'] else r['company_name_jp']),url=r['company_url']) for r in rows('Companies.csv')]
ja='北海道 青森 岩手 宮城 秋田 山形 福島 茨城 栃木 群馬 埼玉 千葉 東京 神奈川 新潟 富山 石川 福井 山梨 長野 岐阜 静岡 愛知 三重 滋賀 京都 大阪 兵庫 奈良 和歌山 鳥取 島根 岡山 広島 山口 徳島 香川 愛媛 高知 福岡 佐賀 長崎 熊本 大分 宮崎 鹿児島 沖縄'.split()
prefectures=[dict(id=r['pref_id'],nameEn=r['pref_name_en'],nameJa=(ja[int(r['pref_id'])-1] if 1<=int(r['pref_id'])<=47 else r['pref_name_en'])) for r in rows('Prefectures.csv')]
ids={s['id'] for s in stations}
joins=[dict(lineId=r['line_id'],fromId=r['station_id1'],toId=r['station_id2']) for r in rows('Joins.csv') if r['station_id1'] in ids and r['station_id2'] in ids]
for name,items in [('stations',stations),('lines',lines),('companies',companies),('prefectures',prefectures),('joins',joins)]:
 (root/'src/data'/f'{name}.json').write_text(json.dumps(items,ensure_ascii=False,separators=(',',':')))
 print(name,len(items))
with (root/'src/data/logos.ts').open('w') as f:
 f.write('export const logos: Record<string, number> = {\n')
 for p in sorted((root/'assets/logos').glob('*')):
  if p.suffix.lower() in ('.jpg','.jpeg','.png'): f.write(f'  {json.dumps(p.stem)}: require("../../assets/logos/{p.name}"),\n')
 f.write('};\n')
