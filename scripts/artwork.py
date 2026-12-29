import random, base64

def mountain():
 # Original geometric campaign artwork. Stacked ridges and pointillist sky.
 random.seed(23)
 svg=['''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1440 300" preserveAspectRatio="xMidYMid slice"><defs>
 <linearGradient id="sky" x2=".12" y2="1"><stop stop-color="#6668ef"/><stop offset=".46" stop-color="#c699f5"/><stop offset=".82" stop-color="#ffabb5"/><stop offset="1" stop-color="#fed399"/></linearGradient>
 <radialGradient id="halo"><stop stop-color="#fff2b8"/><stop offset=".28" stop-color="#ffa981"/><stop offset="1" stop-color="#ff818a" stop-opacity="0"/></radialGradient>
 <linearGradient id="dark"><stop stop-color="#151335" stop-opacity=".94"/><stop offset=".45" stop-color="#261453" stop-opacity=".41"/><stop offset=".75" stop-color="#6e2e77" stop-opacity="0"/></linearGradient>
 <filter id="texture"><feTurbulence type="fractalNoise" baseFrequency=".6" numOctaves="3" stitchTiles="stitch"/></filter>
 </defs><path fill="url(#sky)" d="M0 0H1440V300H0z"/><ellipse cx="1070" cy="154" rx="487" ry="240" fill="url(#halo)"/>
 <circle cx="1070" cy="138" r="70" fill="#fff4d0"/>''']
 for i in range(80):
  x=random.randrange(0,1440);y=random.randrange(0,140);w=random.randrange(15,300)
  svg.append(f'<path fill="#fff8da" opacity=".1" d="M{x} {y}q{w//4} -{random.randrange(2,12)} {w} -4z"/>')
 def ridge(x,y,X,Y,scale=.065):
  if X-x<=2:return [(x,y)]
  m=(x+X)/2; n=(y+Y)/2+(X-x)**.74*random.uniform(-scale*6,scale*6)
  return ridge(x,y,m,n,scale)+ridge(m,n,X,Y,scale)
 for j,(color,points) in enumerate([
 ('#e189af',[0,60,290,63,580,85,670,34,800,121,900,105,1000,170,1120,137,1180,162,1300,90,1440,115]),
 ('#bd77b0',[0,110,270,60,450,116,510,75,620,116,780,80,920,165,1030,193,1160,153,1290,98,1350,146,1440,110]),
 ('#9864bd',[0,160,270,140,430,123,510,92,650,150,720,125,840,180,1000,202,1180,184,1260,144,1440,94]),
 ('#7451bc',[0,108,400,75,480,149,530,134,660,182,720,156,760,177,900,210,990,237,1090,203,1170,190,1260,128,1330,138,1440,58]),
 ('#5142ad',[0,100,250,140,350,120,460,162,565,131,660,162,710,180,890,215,990,246,1140,223,1280,180,1350,132,1440,138]),
 ('#343393',[0,153,330,127,480,182,580,165,730,221,800,217,960,267,1120,258,1230,217,1280,214,1440,147]),
 ('#201f64',[0,150,240,98,290,89,490,201,630,226,760,237,930,275,1040,307,1190,259,1320,245,1440,179]),
 ('#111442',[0,200,300,186,480,227,560,203,700,247,770,259,960,307,1280,287,1440,218])]):
  pts=[]
  for i in range(0,len(points)-2,2):pts+=ridge(*points[i:i+4],.072 if j<5 else .046)
  d='M'+' '.join('%s,%s'%(round(x,1),round(y,1)) for x,y in pts)+'L1440,310H0Z'
  svg.append('<path fill="'+color+'" d="'+d+'"/>')
  if j>=5:
   trees=''
   for x,y in pts:
    if random.random()>.64:continue
    ht=random.uniform(1,2.5)*(j-4)**1.95
    if x>1310 and j==7:ht*=2.2
    trees+=f'M{int(x)},{int(y-ht)}l{ht/4:.1f},{int(ht+5)}h-{ht/2:.1f}Z'
   svg.append(f'<path fill="{color}" d="{trees}"/>')
 svg.append('''<path fill="url(#dark)" d="M0 0H1440V300H0z"/><rect width="100%" height="100%" opacity=".16" filter="url(#texture)"/></svg>''')
 return 'url("data:image/svg+xml;base64,'+base64.b64encode((''.join(svg)).encode()).decode()+'")'
