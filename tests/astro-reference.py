import sys, json, datetime, zoneinfo, swisseph as swe
UTC=datetime.timezone.utc
flags=swe.FLG_MOSEPH|swe.FLG_SPEED
bodies=[swe.SUN,swe.MOON,swe.MERCURY,swe.VENUS,swe.MARS,swe.JUPITER,swe.SATURN,swe.URANUS,swe.NEPTUNE,swe.PLUTO]
def jd(d):
    return swe.julday(d.year,d.month,d.day,d.hour+d.minute/60+d.second/3600+d.microsecond/3.6e9)
def parse(s): return datetime.datetime.fromisoformat(s.replace('Z','+00:00'))
def lon(j,b): return swe.calc_ut(j,b,flags)[0][0]
def speed(j,b): return swe.calc_ut(j,b,flags)[0][3]
def delta(a,b):return (a-b+180)%360-180
def root(fn,l,r):
    left=fn(l)
    assert left*fn(r)<=0,(l,r,left,fn(r))
    for _ in range(36):
        m=(l+r)/2
        if fn(m)*left>0:l=m
        else:r=m
    return (l+r)/2
def getchart(j,lat,lon): return swe.houses_ex(j,lat,lon,b'P')
data=json.load(sys.stdin)
planet_errors=[];angle_errors=[];cusp_errors=[];return_errors=[];phase_errors=[];station_errors=[]
for record in data['checked']:
    p=record['p']
    birth=datetime.datetime.fromisoformat(p['date']+'T'+p['time']).replace(tzinfo=zoneinfo.ZoneInfo(p['zone'])).astimezone(UTC)
    assert birth==parse(record['instant'])
    birth_jd=jd(birth)
    for b,computed in zip(bodies,record['natal']):planet_errors.append(abs(delta(lon(birth_jd,b),computed['lon'])))
    checks=[(birth_jd,p['latitude'],p['longitude'],record['chart'])]
    for ret in record['returns']:
        instant=jd(parse(ret['instant']))
        true=root(lambda j:delta(lon(j,swe.SUN),lon(birth_jd,swe.SUN)),instant-1,instant+1)
        return_errors.append(abs((true-instant)*86400))
        for b,computed in zip(bodies,ret['planets']):planet_errors.append(abs(delta(lon(instant,b),computed['lon'])))
        checks.append((instant,p['return_latitude'],p['return_longitude'],ret))
    for instant,lat,longitude,chart in checks:
        cusps,angles=getchart(instant,lat,longitude)
        angle_errors.extend(abs(delta(chart[k]['lon'],v)) for k,v in zip(['asc','mc'],angles))
        cusp_errors.extend(abs(delta(h['lon'],v)) for h,v in zip(chart['houses'],cusps))
phase={'Luna nueva':0,'Cuarto creciente':90,'Luna llena':180,'Cuarto menguante':270}
names=dict(zip(['Sol','Luna','Mercurio','Venus','Marte','Júpiter','Saturno','Urano','Neptuno','Plutón'],bodies))
for event in data['events']:
    t=jd(parse(event['date'])); label=event['label']
    if label in phase:
        found=root(lambda j:delta(lon(j,swe.MOON)-lon(j,swe.SUN),phase[label]),t-.2,t+.2)
        phase_errors.append(abs((found-t)*1440))
    if 'retrógr' in label or 'retrogradación' in label or 'movimiento directo' in label:
        b=names[label.split()[0]]
        found=root(lambda j:speed(j,b),t-.75,t+.75)
        station_errors.append(abs((found-t)*1440))
for title,errors in [('planets degrees',planet_errors),('angles degrees',angle_errors),('cusps degrees',cusp_errors),('solar return seconds',return_errors),('phase minutes',phase_errors),('station minutes',station_errors)]:
    print(title,len(errors),round(max(errors),5))
assert max(planet_errors)<0.03
assert max(angle_errors)<0.025
assert max(cusp_errors)<0.06
assert max(return_errors)<900
assert max(phase_errors)<10
assert max(station_errors)<360
