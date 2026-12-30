"""Generate source-linked regional entry points from the validated edition."""
from collections import Counter
from html import escape as h
import json
from urllib.parse import urlencode

BASE='https://coolcode.ca/toxic-ground/'
FEATURED={
    'AB':'15841002','BC':'17410007','MB':'00000950','NB':'04089010',
    'NL':'72019003','NS':'38433001','NT':'C1048001','NU':'00010972',
    'ON':'00013280','PE':'07199001','QC':'82115001','SK':'00015452','YT':'C2503001'
}
PROMPTS={
    'NT':('Giant Mine, Yellowknife','Which contaminants appear in soil and surface water?'),
    'ON':('Port Hope, Ontario','How did spending change while the reported step stayed the same?'),
    'NS':('New Victoria, Cape Breton','Follow the annual costs at a mine water treatment facility.'),
}


def build_regions(stage):
    meta=json.loads((stage/'data/status.json').read_text())
    urls=[BASE]
    cards=[]
    regions=[]
    places=[]
    for code,stats in sorted(meta['regions'].items(),key=lambda pair:pair[1]['name']):
        name=stats['name']
        rows=json.loads((stage/'data'/(code+'.json')).read_text())
        for place,count in sorted(Counter(r['place'] for r in rows if r['place']).items()):
            places.append(dict(region=code,place=place,count=count))
        directory='regions/'+code.lower()+'/'
        url=BASE+directory
        urls.append(url)
        regions.append(f'<a href="./{directory}">{h(name)} <strong>{len(rows):,}</strong></a>')

        def explore(label,**filters):
            target='#detail' if 'id' in filters else '#filters'
            return '<a href="../../?'+h(urlencode(dict(region=code,**filters)))+target+'">'+h(label)+'</a>'

        def choices(key,param,limit):
            counts=Counter(r[key] for r in rows if r[key])
            return ''.join('<li>'+explore(f'{value} · {n:,}',**{param:value})+'</li>' for value,n in counts.most_common(limit))

        featured=next((r for r in rows if r['id']==FEATURED[code]),None)
        example=''
        if featured:
            r=featured
            link=explore(r['title'],id=r['id'])
            years=sorted({y[0] for y in r['years'] if y[0]})
            span=f'{len(years)} reported fiscal years from {years[0]} to {years[-1]}.' if years else 'No dated fiscal rows.'
            example=f'''<section class="panel"><p class="eyebrow">START WITH ONE RECORD · {h(r['id'])}</p>
            <h2>{link}</h2><p>{h(r['place'])} · {h(r['status'])}</p><p>{span} Open the record to inspect its reported costs and management steps.</p></section>'''
            if code in PROMPTS:
                label,prompt=PROMPTS[code]
                cards.append(f'<a href="./?region={code}&amp;id={r["id"]}#detail"><span class="eyebrow">{h(label)}</span><strong>{h(prompt)}</strong><span>Open fiscal history →</span></a>')
        title=f'Federal contaminated sites in {name}'
        description=f'Explore {len(rows):,} federal inventory records in {name} by municipality, status and custodian. See recorded contaminants and annual spending.'
        page=f'''<!doctype html><html lang="en-CA"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>{h(title)} · Toxic Ground</title><meta name="description" content="{h(description)}"><link rel="canonical" href="{url}">
<meta property="og:title" content="{h(title)}"><meta property="og:description" content="{h(description)}"><meta property="og:url" content="{url}">
<link rel="stylesheet" href="../../style.css?v=sites2"><script defer src="/assets/tool-metrics.js" referrerpolicy="no-referrer"></script><link rel="icon" href="../../strata.svg"><meta name="theme-color" content="#203838"></head>
<body data-tool-id="toxic-ground"><header><nav><a href="../../">All provinces and territories</a><a href="/">CoolCode</a></nav>
<div class="mast"><p>Federal contaminated sites</p><h1>{h(name)}</h1></div></header>
<main class="regional">
<p><strong>{len(rows):,} sites</strong> · {stats['mapped']:,} mapped · {len(rows)-stats['mapped']:,} without coordinates</p>
<form class="find" action="../../#filters" method="get">
<input type="hidden" name="region" value="{code}">
<label>Search {h(name)}<input type="search" name="q" placeholder="Place, contaminant or site ID"></label>
<button>Find</button></form>
<p class="hint">Retrieved {meta['retrieved']} · Includes suspected and closed sites. A site record alone cannot establish exposure.</p>
<p>{explore('Open the '+name+' map and full list')} · {explore('Browse long reporting histories',extra='trend')} · {explore('Sort by reported spending',order='spending')}</p>{example}
{f'<p><a href="/spillledger/shared-places/?region={code}">Compare marine compensation incidents with federal sites by place</a>. Shared names alone cannot identify contamination from a vessel.</p>' if code in ('BC','NL','NS','NB','QC','ON','NU') else ''}
<div class="regional-grid"><section><h2>Municipalities and areas</h2><p>The 12 most frequent place labels in this edition</p><ul>{choices('place','place',12)}</ul></section>
<section><h2>Inventory status</h2><ul>{choices('status','status',10)}</ul><h2>Common custodians</h2><ul>{choices('owner','owner',7)}</ul></section></div>
<p>These counts describe federal inventory entries, including suspected and closed sites. Provincial and private records can fall outside this inventory. A map point alone cannot establish exposure or a property boundary.</p>
<p>Source · <a href="{h(meta['sources'][0]['url'])}">Federal Contaminated Sites Inventory</a>. Contains information licensed under the <a href="https://open.canada.ca/en/open-government-licence-canada">Open Government Licence – Canada</a>.</p>
<p><a href="../../?region=all#filters">Search across Canada</a> · <a href="/report/?tool=toxic-ground">Report an issue</a></p></main></body></html>'''
        dest=stage/directory
        dest.mkdir(parents=True,exist_ok=True)
        (dest/'index.html').write_text(page,encoding='utf-8')
    (stage/'sitemap.xml').write_text('<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+''.join('<url><loc>'+u+'</loc></url>' for u in urls)+'</urlset>\n')
    index=dict(retrieved=meta['retrieved'],firstFiscal=meta['firstFiscal'],lastFiscal=meta['lastFiscal'],
               source=meta['sources'][0]['url'],places=places)
    (stage/'data/places.json').write_text(json.dumps(index,ensure_ascii=False,separators=(',',':')))
    return ''.join(cards),''.join(regions)
