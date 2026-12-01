#!/usr/bin/env python3
import os, math
ROOT=os.path.join(os.path.dirname(__file__),'..'); OUT=os.path.join(ROOT,'vue-app','public','art','cast')
os.makedirs(OUT, exist_ok=True)

# character rig on a 128x128 canvas. Parts are groups so a pose can transform them.
# body/head/arms/legs built from parts, then expressions/poses applied.

SKINS=['#FFD9B0','#FFE3C2','#E8B08A','#FFCFA8','#F2C79B']
def eyes(cx,cy,dx=8,r=3.2,style='dot'):
    if style=='dot': return '<circle cx="%d" cy="%d" r="%s" fill="#2E3A59"/><circle cx="%d" cy="%d" r="%s" fill="#2E3A59"/>'%(cx-dx,cy,r,cx+dx,cy,r)
    if style=='happy':  # ^ ^ closed-happy
        return '<path d="M%d %d q%d %d %d 0" fill="none" stroke="#2E3A59" stroke-width="2.2" stroke-linecap="round"/><path d="M%d %d q%d %d %d 0" fill="none" stroke="#2E3A59" stroke-width="2.2" stroke-linecap="round"/>'%(cx-dx-4,cy,4,-5,8,cx+dx-4,cy,4,-5,8)
    if style=='big':    # big wow (white + pupil)
        return '<circle cx="%d" cy="%d" r="5" fill="#fff"/><circle cx="%d" cy="%d" r="2.6" fill="#2E3A59"/><circle cx="%d" cy="%d" r="5" fill="#fff"/><circle cx="%d" cy="%d" r="2.6" fill="#2E3A59"/>'%(cx-dx,cy,cx-dx,cy+1,cx+dx,cy,cx+dx,cy+1)
    if style=='down':   # gentle/try-again
        return '<circle cx="%d" cy="%d" r="3" fill="#2E3A59"/><circle cx="%d" cy="%d" r="3" fill="#2E3A59"/>'%(cx-dx,cy+2,cx+dx,cy+2)
    return eyes(cx,cy,dx,r,'dot')
def mouth(cx,cy,kind):
    if kind=='smile':  return '<path d="M%d %d q%d %d %d 0" stroke="#2E3A59" stroke-width="1.8" fill="none" stroke-linecap="round"/>'%(cx-6,cy,6,4,12)
    if kind=='grin':   return '<path d="M%d %d q%d %d %d 0" stroke="#2E3A59" stroke-width="2" fill="none" stroke-linecap="round"/>'%(cx-8,cy,8,6,16)
    if kind=='o':      return '<ellipse cx="%d" cy="%d" rx="5" ry="6" fill="#2E3A59"/>'%(cx,cy)
    if kind=='frown':  return '<path d="M%d %d q%d %d %d 0" stroke="#2E3A59" stroke-width="1.8" fill="none" stroke-linecap="round"/>'%(cx-6,cy+5,6,3,12)
    if kind=='open':   return '<path d="M%d %d q%d %d %d 0 Z" fill="#2E3A59"/>'%(cx-7,cy,7,8,14)
    return mouth(cx,cy,'smile')

EXPR = {
 'happy': dict(eye='dot', mouth='smile'),
 'wow': dict(eye='big', mouth='o'),
 'thinking': dict(eye='up', mouth='frown'),
 'cheer': dict(eye='happy', mouth='grin'),
 'try_again': dict(eye='down', mouth='frown'),
 'laugh': dict(eye='happy', mouth='open'),
}
def face(expr):
    e=EXPR[expr]; return eyes(64,30,8,3.2,e['eye'])+mouth(64,44,e['mouth'])

# flags: list of (name, body_color, head_transform)
CAST=[
 ('max',   'sky',      'round'), ('mia','bubblegum','round'), ('leo','lime','boxy'),
 ('zoe','tangerine','round'), ('sam','grape','round'), ('botty','paper','robot'), ('biscuit','sunshine','pet')]
COL={'sky':'#4EC9F5','bubblegum':'#FF6FA5','lime':'#8ED64F','tangerine':'#FF8A3D','grape':'#8C6FE8','paper':'#FFF6E5','sunshine':'#FFD34D'}

def char(ci, ex=None, pose=None):
    name, bcol, htype = CAST[ci]
    body=COL[bcol]; skin=SKINS[ci%len(SKINS)]
    # base parts (head/body/arms/legs) as groups with ids; a pose overrides transforms
    head = ''
    if htype=='round': head = '<circle cx="64" cy="34" r="20" fill="%s"/>'%skin
    elif htype=='boxy': head = '<rect x="44" y="16" width="40" height="34" rx="11" fill="%s"/>'%skin
    elif htype=='robot': head = '<rect x="43" y="16" width="42" height="34" rx="10" fill="%s" stroke="%s" stroke-width="4"/><rect x="52" y="9" width="9" height="5" rx="2.5" fill="%s"/><circle cx="56" cy="7" r="3.4" fill="%s"/>'%(body,'#4EC9F5','#4EC9F5',COL['tangerine'])
    elif htype=='pet': head = '<circle cx="64" cy="34" r="21" fill="%s"/>'%body
    body_el = '<ellipse cx="64" cy="78" rx="27" ry="30" fill="%s"/>'%body
    armL = '<ellipse cx="36" cy="72" rx="8" ry="10" fill="%s"/>'%body
    armR = '<ellipse cx="92" cy="72" rx="8" ry="10" fill="%s"/>'%body
    legL = '<rect x="55" y="104" width="9" height="15" rx="4.5" fill="%s"/>'%body
    legR = '<rect x="66" y="104" width="9" height="15" rx="4.5" fill="%s"/>'%body
    face_el = face(ex) if ex else ''
    # pose transforms applied to arms/legs around shoulder/hip pivots
    def rot(group, el, px, py, angle, tx=0, ty=0):
        if angle==0 and tx==0 and ty==0: return '<g>%s</g>'%el
        return '<g transform="translate(%d,%d) rotate(%d %d %d)">%s</g>'%(tx,ty,angle,px,py,el)
    # default transforms
    aL=rot('L',armL,36,62,0); aR=rot('R',armR,92,62,0)
    lL=rot('L',legL,59,104,0); lR=rot('R',legR,70,104,0)
    if pose=='walk1': lL=rot('L',legL,59,104,-16); lR=rot('R',legR,70,104,16); aL=rot('L',armL,36,62,18); aR=rot('R',armR,92,62,-18)
    if pose=='walk2': lL=rot('L',legL,59,104,16); lR=rot('R',legR,70,104,-16); aL=rot('L',armL,36,62,-18); aR=rot('R',armR,92,62,18)
    if pose=='jump': aL=rot('L',armL,36,62,150,0,-10); aR=rot('R',armR,92,62,-150,0,-10); lL=rot('L',legL,59,104,22,0,-10); lR=rot('R',legR,70,104,-22,0,-10)
    if pose=='point': aL=rot('L',armL,36,62,24); aR=rot('R',armR,92,62,-92,0,6)
    if pose=='wave': aL=rot('L',armL,36,62,10); aR=rot('R',armR,92,62,-155,0,-4)
    if pose=='celebrate': aL=rot('L',armL,36,62,155,0,-8); aR=rot('R',armR,92,62,-155,0,-8)
    if pose=='sit': lL=rot('L',legL,59,104,80,0,6); lR=rot('R',legR,70,104,80,0,6); aL=rot('L',armL,36,62,6); aR=rot('R',armR,92,62,-6)
    inner = head+body_el+aL+aR+lL+lR+face_el
    return '<svg width="128" height="128" viewBox="0 0 128 128" xmlns="http://www.w3.org/2000/svg">%s</svg>'%inner

def cell(name, svg):
    return '<div class="c"><div class="img">%s</div><div class="n">%s</div></div>'%(svg,name)

# build QA page: expressions for all cast + pose strip for max
expr_names=['happy','wow','thinking','cheer','try_again','laugh']
posenames=['idle','walk1','walk2','jump','point','wave','celebrate','sit']
# export individual files so they are real usable assets
for ci,(name,bcol,htype) in enumerate(CAST):
    for ex in expr_names:
        open(os.path.join(OUT, name+'_'+ex+'.svg'),'w').write(char(ci, ex))
for p in posenames:
    open(os.path.join(OUT, 'max_'+p+'.svg'),'w').write(char(0, 'happy', None if p=='idle' else p))
cells=[]
for ci,(name,bcol,htype) in enumerate(CAST):
    for ex in expr_names:
        cells.append(cell(name+'_'+ex, char(ci, ex)))
# pose strip for max (index 0)
for p in posenames:
    cells.append(cell('max_'+(p if p!='idle' else 'idle'), char(0, 'happy', None if p=='idle' else p)))
qa='<!doctype html><html><head><meta charset="utf-8"><style>body{margin:0;background:#FFF6E5;font-family:system-ui;color:#2E3A59;padding:18px}h1{font-size:18px}.note{font-size:11px;color:#7A7A8A;margin:0 0 12px}.g{display:flex;flex-wrap:wrap;gap:8px}.c{background:#fff;border-radius:12px;padding:6px;width:150px;text-align:center}.img{height:128px;display:flex;align-items:center;justify-content:center}.n{font-size:10px;color:#7A7A8A;margin-top:3px;word-break:break-all}</style></head><body><h1>Cast — expressions + poses</h1><p class="note">Left: expression set (happy/wow/thinking/cheer/try-again/laugh). Right: Max pose strip (idle/walk1/walk2/jump/point/wave/celebrate/sit). Flat matte, dot-eyes, no outlines.</p><div class="g">%s</div></body></html>'%''.join(cells)
open(os.path.join(ROOT,'data','cast-sheet.html'),'w').write(qa)
# pose-only page (last 8 cells)
pose_cells=cells[-8:]
qap='<!doctype html><html><head><meta charset="utf-8"><style>body{margin:0;background:#FFF6E5;font-family:system-ui;color:#2E3A59;padding:18px}h1{font-size:16px}.note{font-size:11px;color:#7A7A8A;margin:0 0 12px}.g{display:flex;flex-wrap:wrap;gap:8px}.c{background:#fff;border-radius:12px;padding:6px;width:150px;text-align:center}.img{height:128px;display:flex;align-items:center;justify-content:center}.n{font-size:10px;color:#7A7A8A;margin-top:3px;word-break:break-all}</style></head><body><h1>Max — pose strip (12fps tween)</h1><p class="note">idle · walk1 · walk2 · jump · point · wave · celebrate · sit</p><div class="g">%s</div></body></html>'%''.join(pose_cells)
open(os.path.join(ROOT,'data','cast-poses.html'),'w').write(qap)
print('expressions+poses cells:', len(cells))

