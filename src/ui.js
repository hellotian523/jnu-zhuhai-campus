import {dist} from './geo.js'

const $ = id => document.getElementById(id)
const paths = {
  search:'M20.5 20.5l-5.3-5.3M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0',
  close:'M6 6l12 12M18 6L6 18',
  overview:'M3 6l6-3 6 3 6-3v15l-6 3-6-3-6 3ZM9 3v15M15 6v15',
  tag:'M3 4a1 1 0 0 1 1-1h8l9 9-9 9-9-9ZM9 8a1 1 0 1 1-2 0 1 1 0 1 1 2 0',
  frame:'M3 9V4h5m8 0h5v5M3 15v5h5m8 0h5v-5',
  help:'M21.5 12a9.5 9.5 0 1 1-19 0 9.5 9.5 0 1 1 19 0M9.2 9a2.85 2.85 0 1 1 4.5 2.3Q12 12.4 12 13.7M12 17h.01',
  expand:'M4 10V4h6M4 4l6 6m10 4v6h-6m6 0-6-6',
  up:'M12 21V3M5 10l7-7 7 7',
  down:'M12 3v18m-7-7 7 7 7-7',
  route:'M7 17a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0M7 17h10a4 4 0 1 0 0-8H9m4-4L9 9l4 4',
  walk:'M15 4a1.5 1.5 0 1 1-3 0 1.5 1.5 0 1 1 3 0M5 12l2-3 5-2 4 5h3m-7-5-2 7 5 2 1 5M10 14l-1 4-5 3',
  fly:'M3 9 21 3l-6 18-4-8-8-4ZM11 13 21 3',
  moon:'M21 13.4A9.2 9.2 0 1 1 10.6 3a7.7 7.7 0 0 0 10.4 10.4Z',
  sun:'M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0M12 2V4M12 20v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5',
  point:'M12 22S4.5 15 4.5 9a7.5 7.5 0 0 1 15 0c0 6-7.5 13-7.5 13ZM14.5 9a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0',
  drag:'M12 2c4 0 7 3 7 7v6a7 7 0 0 1-14 0V9c0-4 3-7 7-7ZM12 6v4'
}
function icon(key) {
  return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+paths[key]+'"/></svg>'
}
function element(tag, text) {
  const node = document.createElement(tag)
  if (text) node.textContent = text
  return node
}
function button(node, key, label, title) {
  node.innerHTML = icon(key) + label
  node.title = title
  node.setAttribute('aria-label', title)
}
const overlaps = (a,b) => a.left < b.right+6 && b.left < a.right+6 && a.top < b.bottom+5 && b.top < a.bottom+5
const meters = n => Math.round(n)+' 米'

function campusMap(map, places, select) {
  const canvas = $('map'), ctx = canvas.getContext('2d')
  const [x0,z0,x1,z1] = map.bounds
  const streetWidths=new Map()
  let hits = [], markers = []
  function draw(state, big) {
    const {x,z,yaw,route,target} = state
    const w=canvas.clientWidth, h=canvas.clientHeight
    if (!w || !h) return
    const d = Math.min(devicePixelRatio,2)
    if (canvas.width !== Math.round(w*d) || canvas.height !== Math.round(h*d)) {
      canvas.width = Math.round(w*d)
      canvas.height = Math.round(h*d)
    }
    const s = big ? Math.min((w-28)/(x1-x0),(h-38)/(z1-z0)) : Math.min(w,h)/260
    const cx = big ? (x0+x1)/2 : x, cz = big ? (z0+z1)/2 : z
    const X = a => w/2+(a-cx)*s, Z = a => h/2+(a-cz)*s
    ctx.setTransform(d,0,0,d,0,0)
    ctx.fillStyle='#e2e8da'
    ctx.fillRect(0,0,w,h)
    ctx.lineJoin=ctx.lineCap='round'
    function shape(points, fill, stroke, width=1) {
      if (!points?.length) return
      ctx.beginPath()
      for (const [a,b] of points) ctx.lineTo(X(a),Z(b))
      if (fill) {ctx.closePath(); ctx.fillStyle=fill; ctx.fill()}
      if (stroke) {ctx.lineWidth=width; ctx.strokeStyle=stroke; ctx.stroke()}
    }
    shape(map.boundary, '#caddbf','#98bca6')
    for (const field of map.fields) shape(field,'#9cc998','#8db687')
    for (const lake of map.water) shape(lake,'#75bebc','#61acac')
    for (const {points,width} of map.roads) shape(points,null,'#fffff6',Math.max(1.6,width*s))
    for (const {id,poly} of map.buildings) shape(poly, id===target?'#e89a62':'#f5ecdb','#a9aa98',.85)
    if (route?.length) {
      const line = [[x,z],...route]
      shape(line,null,'#fff9ed',5)
      shape(line,null,'#d55e25',2.8)
    }
    ctx.fillStyle='#144b43'
    ctx.font='bold 11px sans-serif'
    ctx.textAlign='center'
    ctx.fillText('N',17,18)
    ctx.beginPath(); ctx.moveTo(17,21); ctx.lineTo(22,33); ctx.lineTo(17,30); ctx.lineTo(12,33); ctx.fill()
    const size = s*100>w*.4 ? 50 : 100
    ctx.textAlign='left'; ctx.font='bold 10px sans-serif'
    ctx.fillText(size+' m',11,h-15)
    ctx.fillRect(11,h-11,size*s,2)
    hits = []; markers = []
    if (big) {
      const compact=s<.5
      const arrow=compact?6:10
      const used = [{left:X(x)-arrow,top:Z(z)-arrow,right:X(x)+arrow,bottom:Z(z)+arrow}]
      ctx.font='bold 11px sans-serif';ctx.textAlign='center'
      for (const [a,b] of map.parking) {
        const px=X(a),py=Z(b),rect={left:px-7,top:py-7,right:px+7,bottom:py+7}
        if (used.some(box=>overlaps(rect,box))) continue
        used.push(rect)
        ctx.fillStyle='#486b85';ctx.fillRect(px-7,py-7,14,14)
        ctx.fillStyle='#fff';ctx.fillText('P',px,py+4)
      }
      ctx.font='600 12px sans-serif';ctx.textAlign='center'
      const here=[x,z]
      markers=[...places.values()].map(p=>({id:p.id,x:X(p.x),y:Z(p.z),distance:dist(p.stop,here)}))
        .sort((a,b)=>(b.id===target)-(a.id===target)||(b.id===state.nearby)-(a.id===state.nearby)||a.distance-b.distance)
      if(compact){
        ctx.fillStyle='#204440'
        ctx.fillText('1–9 学生公寓',w-50,h-13)
      }
      for (const {id,x:px,y:py} of markers) {
        const p=places.get(id)
        const name=p.kind==='宿舍'?id.slice(4)+(compact?'':'栋'):p.name
        const half=ctx.measureText(name).width/2+2
        const shifts=[[0,0]]
        if(id===target||id===state.nearby||!compact||['admin','library','teaching','canteen','basketball','track','lake'].includes(id))
          shifts.push([0,-18],[0,18],[half+12,0],[-half-12,0],[0,-36],[0,36])
        const label=shifts.map(([dx,dy])=>({left:px+dx-half,right:px+dx+half,top:py+dy-7,bottom:py+dy+7,id,dx,dy}))
          .find(r=>r.left>0 && r.right<w && r.top>0 && r.bottom<h &&
            !used.some(b=>r.left<b.right && r.right>b.left && r.top<b.bottom && r.bottom>b.top) &&
            !markers.some(m=>m.id!==id && m.x>r.left-2 && m.x<r.right+2 && m.y>r.top-2 && m.y<r.bottom+2))
        if(!label || label.dx || label.dy){
          ctx.fillStyle=id===target?'#b4461c':'#204440'
          ctx.beginPath();ctx.arc(px,py,2,0,2*Math.PI);ctx.fill()
          if(!label)continue
          ctx.strokeStyle='#204440';ctx.lineWidth=1
          ctx.beginPath();ctx.moveTo(px,py);ctx.lineTo(px+label.dx,py+label.dy);ctx.stroke()
        }
        used.push(label);hits.push(label)
        ctx.strokeStyle='#fffef0';ctx.lineWidth=4;ctx.strokeText(name,px+label.dx,py+label.dy+4)
        ctx.fillStyle=id===target?'#b4461c':'#204440';ctx.fillText(name,px+label.dx,py+label.dy+4)
      }
    } else {
      const names=new Set()
      ctx.font='600 11px sans-serif';ctx.textAlign='center'
      for(const {points,name} of map.roads){
        if(!name||names.has(name))continue
        for(let i=1;i<points.length;i++){
          const [a,b]=points[i-1],[c,e]=points[i]
          const px=X((a+c)/2),py=Z((b+e)/2)
          if(px<29||px>w-24||py<23||py>h-24||Math.hypot(px-w/2,py-h/2)<32)continue
          if(!streetWidths.has(name))streetWidths.set(name,ctx.measureText(name).width)
          if(Math.hypot(c-a,e-b)*s<streetWidths.get(name)+9)continue
          ctx.save();ctx.translate(px,py);ctx.rotate(Math.atan2(e-b,c-a)+(c<a?Math.PI:0))
          ctx.strokeStyle='#fffef3';ctx.lineWidth=3;ctx.strokeText(name,0,4)
          ctx.fillStyle='#455f58';ctx.fillText(name,0,4);ctx.restore()
          names.add(name);break
        }
      }
    }
    ctx.translate(X(x),Z(z));ctx.rotate(yaw)
    if(big && s<.5)ctx.scale(.65,.65)
    ctx.fillStyle='#df5c25';ctx.strokeStyle='white';ctx.lineWidth=2
    ctx.beginPath();ctx.moveTo(0,-12);ctx.lineTo(8,9);ctx.lineTo(0,5);ctx.lineTo(-8,9);ctx.closePath()
    ctx.fill();ctx.stroke()
  }
  canvas.onclick = event => {
    if($('map-toggle').getAttribute('aria-expanded')!=='true')return
    const {offsetX:x,offsetY:y} = event
    let place = hits.find(r => x>=r.left && x<=r.right && y>=r.top && y<=r.bottom)
    if(!place){
      let nearest=12
      for(const marker of markers){
        const d=Math.hypot(marker.x-x,marker.y-y)
        if(d<nearest){nearest=d;place=marker}
      }
    }
    if (place) {event.stopPropagation(); select(place.id)}
  }
  return draw
}

function namePins(places, select) {
  const pins = new Map()
  const measure = document.createElement('canvas').getContext('2d')
  measure.font = '600 13px '+getComputedStyle(document.body).fontFamily
  for (const {id,name} of places) {
    const el = element('button',name)
    el.className = 'pin'
    el.dataset.id = id
    el.hidden = true
    el.onclick = () => select(id)
    $('labels').append(el)
    pins.set(id,{el,w:Math.ceil(measure.measureText(name).width)+26})
  }
  return (labels, target) => {
    const small = innerWidth < 670
    const boxes = ['identity','explore','tools','help','map-box','hint','route','toast','joystick','lift']
      .map(id=>$(id).getBoundingClientRect()).filter(r=>r.width)
    const used = new Set()
    const order = [...labels].sort((a,b)=>(b.id===target)-(a.id===target) || a.distance-b.distance)
    for (const {id,x,y} of order) {
      const pin = pins.get(id)
      if (!pin || used.has(id) || !Number.isFinite(x+y)) continue
      const {el,w} = pin
      const left = Math.round(x-w/2), top = Math.round(y-44)
      const box = {left,top,right:left+w,bottom:y}
      if (top<6 || left<6 || left+w>innerWidth-6 || y>innerHeight-6 || boxes.some(b=>overlaps(b,box))) continue
      used.add(id); boxes.push(box)
      el.classList.toggle('active',id===target)
      el.style.transform='translate('+left+'px,'+top+'px)'
      if (used.size >= (small ? 3 : 7)) break
    }
    for (const [id,{el}] of pins) {
      const hide = !used.has(id)
      if (el.hidden!==hide) el.hidden=hide
    }
  }
}

function bindInput(canvas, action, shortcut, takeControl) {
  const held = new Set(), contacts = new Map()
  const movement = ['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight',
    'KeyQ','KeyE','ControlLeft','ControlRight','ShiftLeft','ShiftRight','Space']
  const joystick = $('joystick'), knob = joystick.firstElementChild
  let stick = null, dx = 0, dz = 0
  const axis = (...codes) => Number(codes.some(code=>held.has(code)))
  const clamp = v => Math.max(-1,Math.min(1,v))
  function input() {
    return {
      forward:clamp(axis('KeyW','ArrowUp')-axis('KeyS','ArrowDown')-dz),
      right:clamp(axis('KeyD','ArrowRight')-axis('KeyA','ArrowLeft')+dx),
      up:axis('Space','KeyE','up')-axis('KeyQ','ControlLeft','ControlRight','down'),
      fast:held.has('ShiftLeft') || held.has('ShiftRight') || Math.hypot(dx,dz)>.94
    }
  }
  function release() {
    held.clear()
    contacts.clear()
    stick = null; dx = dz = 0
    knob.style.transform=''
  }
  window.addEventListener('blur',release)
  document.addEventListener('visibilitychange',release)
  document.addEventListener('keydown',e=>{
    if (e.isComposing || e.altKey || e.metaKey) return
    if (e.target === $('search') && e.code !== 'Escape') return
    if (e.code==='Space' && e.target.closest('button,summary,a')) return
    if (movement.includes(e.code)) {
      if (!e.repeat) {
        if (!e.code.startsWith('Shift') && !e.code.startsWith('Control')) takeControl()
        held.add(e.code)
      }
      e.preventDefault()
    } else if (!e.repeat && !e.ctrlKey && shortcut(e)) e.preventDefault()
  })
  document.addEventListener('keyup',e=>held.delete(e.code))
  canvas.onpointerdown = e=>{
    if (e.button!==0) return
    if (shortcut({code:'Canvas'})) return
    canvas.focus({preventScroll:true})
    canvas.setPointerCapture(e.pointerId)
    contacts.set(e.pointerId,{x:e.clientX,y:e.clientY,moved:false})
  }
  canvas.onpointermove = e=>{
    const p = contacts.get(e.pointerId)
    if (!p) return
    const x = e.clientX, y = e.clientY
    if (contacts.size>1) {
      const q = [...contacts.values()].find(v=>v!==p)
      p.moved = q.moved = true
      action('zoom',2*(Math.hypot(p.x-q.x,p.y-q.y)-Math.hypot(x-q.x,y-q.y)))
    } else {
      if (!p.moved && Math.hypot(x-p.x,y-p.y)<4) return
      p.moved = true
      action('look',[x-p.x,y-p.y])
    }
    p.x=x; p.y=y
  }
  canvas.onpointerup = e=>{
    const p = contacts.get(e.pointerId)
    contacts.delete(e.pointerId)
    if (p && !p.moved && Math.hypot(e.clientX-p.x,e.clientY-p.y)<5 && !shortcut({code:'Tap'}))
      action('pick',[e.clientX,e.clientY])
  }
  canvas.onpointercancel=canvas.onlostpointercapture=e=>contacts.delete(e.pointerId)
  canvas.addEventListener('wheel',e=>{
    if (!e.ctrlKey) {e.preventDefault(); action('zoom',e.deltaY)}
  },{passive:false})
  joystick.onpointerdown = e=>{
    if (stick) return
    takeControl()
    const rect = joystick.getBoundingClientRect()
    stick = {id:e.pointerId,x:rect.left+rect.width/2,y:rect.top+rect.height/2,r:rect.width*.3}
    joystick.setPointerCapture(e.pointerId)
    joystick.onpointermove(e)
  }
  joystick.onpointermove = e=>{
    if (stick?.id!==e.pointerId) return
    const x = e.clientX-stick.x, y = e.clientY-stick.y
    const distance = Math.max(stick.r,Math.hypot(x,y))
    dx = x/distance; dz = y/distance
    knob.style.transform='translate('+(dx*stick.r)+'px,'+(dz*stick.r)+'px)'
  }
  joystick.onpointerup=joystick.onpointercancel=joystick.onlostpointercapture=e=>{
    if (stick?.id===e.pointerId) {stick=null; dx=dz=0; knob.style.transform=''}
  }
  for (const code of ['up','down']) {
    const node = $(code)
    node.onpointerdown = e=>{
      node.setPointerCapture(e.pointerId)
      held.add(code)
    }
    node.onpointerup=node.onpointercancel=node.onlostpointercapture=()=>held.delete(code)
  }
  return {input,release}
}

export function createUI({canvas,places,sources,map,action}) {
  const hud = $('hud'), search = $('search'), panel = $('panel')
  const results = $('results'), detail = $('detail')
  const all = new Map(places.map(p=>[p.id,p]))
  const refs = new Map(sources.map(s=>[s.id,s]))
  const coarse = matchMedia('(pointer:coarse)')
  const drawMap = campusMap(map, all, select), drawPins = namePins(places,select)
  let view = {}, big = false, tags = true, hintTimer, toastTimer, lastMap = -Infinity
  for (const node of document.querySelectorAll('[data-icon]')) node.innerHTML=icon(node.dataset.icon)
  for (const [id,key] of Object.entries({overview:'O',tags:'L',clean:'H',guide:'?', 'map-toggle':'M'})) {
    $(id).title = $(id).getAttribute('aria-label')+' · '+key
  }
  if (map.osm!==false) {
    hud.classList.add('osm')
    $('credit').href='https://www.openstreetmap.org/copyright'
    $('credit').textContent='© OpenStreetMap contributors'
    $('credit').hidden=false
  }
  $('help').innerHTML = '<header><h2>操作说明</h2><button id="guide-close" aria-label="关闭操作说明">'+icon('close')+'</button></header>'
  for (const [what,how] of [
    ['移动 · 加速','W A S D · Shift'],['转头 · 选择建筑','拖动 · 单击'],['步行 / 飞行','F'],['飞行升降','E / Q'],['全景俯瞰 · 拉近拉远','O · 滚轮'],
    ['搜索地点 · 地图','/ · M'],['建筑标签 · 昼夜','L · T'],['隐藏 / 恢复界面','H'],['回到校门','Home'],['关闭面板 · 停止导航','Esc']
  ]) {
    const row = element('p',what)
    row.append(element('kbd',how))
    $('help').append(row)
  }
  $('help').append(element('small','触屏用左下摇杆移动，拖动画面转头，双指缩放。点建筑或名称查看出处，选择「带我去」沿路线步行。隐藏界面后轻点画面即可恢复。'))
  function toast(text) {
    clearTimeout(toastTimer)
    $('toast').textContent=text
    $('toast').hidden=false
    toastTimer=setTimeout(()=>$('toast').hidden=true,3600)
  }
  function hint(flight) {
    clearTimeout(hintTimer)
    $('hint').innerHTML = coarse.matches
      ? '<span>左侧摇杆移动 · 拖动画面转头</span>'
      : '<span><kbd>W A S D</kbd> 移动</span><span>'+icon('drag')+'拖动转头</span><span>'+
        (flight?'<kbd>E / Q</kbd> 升降':'<kbd>F</kbd> 飞行')+'</span>'
    $('hint').hidden = !!view.target || !panel.hidden || !$('help').hidden
    hintTimer=setTimeout(()=>$('hint').hidden=true,8500)
  }
  function close(focusTarget) {
    if (document.activeElement===search) search.blur()
    hud.classList.remove('panel','help','big')
    $('guide').setAttribute('aria-expanded','false')
    $('help').hidden=panel.hidden=$('close-panel').hidden=true
    search.value=''
    $('hint').hidden=true
    if (big) expand(false)
    if (focusTarget && !hud.hidden) focusTarget.focus({preventScroll:true})
  }
  function expand(open) {
    if (open) close($('map-toggle'))
    big=open
    hud.classList.toggle('big',big)
    const title = big ? '收起校园地图' : '展开校园地图'
    $('map-toggle').title=title+' · M'
    $('map-toggle').setAttribute('aria-expanded',String(big))
    $('map-toggle').setAttribute('aria-label',title)
    $('map-icon').innerHTML=icon(big?'close':'expand')
    lastMap=-Infinity
  }
  function run(type, value) {
    close(canvas)
    controls.release()
    canvas.focus({preventScroll:true})
    action(type,value)
  }
  function openPanel(showDetail) {
    controls.release()
    if (big) expand(false)
    $('hint').hidden=$('help').hidden=true
    $('guide').setAttribute('aria-expanded','false')
    hud.classList.remove('help')
    hud.classList.add('panel')
    panel.hidden=$('close-panel').hidden=false
    results.hidden=showDetail
    detail.hidden=!showDetail
    panel.scrollTop=0
  }
  function searchPlaces() {
    openPanel(false)
    const query = search.value.trim().normalize('NFKC').toLowerCase()
    const matches = places.filter(p=>[p.name,p.kind,...p.aliases||[]].some(s=>s?.normalize('NFKC').toLowerCase().includes(query)))
    results.replaceChildren()
    for(const [id,name,description] of [['tour','全校游览','从西门出发 · 8 站'],['lakeLoop','环湖漫步','从北岸出发 · 607 米']]){
      if(!name.includes(query))continue
      const tour=element('button')
      tour.id=id
      tour.innerHTML=icon('route')
      tour.append(document.createTextNode(name),element('small',description))
      tour.onclick=()=>run(id)
      results.append(tour)
    }
    if(!matches.length&&results.childElementCount)return
    results.append(element('p',query ? (matches.length ? '找到 '+matches.length+' 处地点':'没有匹配的地点，请试试其他名称') : '校园地点 · 直线距离'))
    for (const p of matches) {
      const row = element('button')
      row.dataset.id=p.id
      row.innerHTML=icon('point')
      row.append(document.createTextNode(p.name))
      if (Number.isFinite(view.x)) row.append(element('small',meters(Math.hypot(view.x-p.x,view.z-p.z))))
      row.onclick=()=>select(p.id)
      results.append(row)
    }
  }
  function select(id) {
    const p = all.get(id)
    if (!p) {close(); return}
    if (hud.hidden) return
    search.blur()
    search.value=''
    openPanel(true)
    const title = element('h2',p.name)
    title.tabIndex=-1
    detail.replaceChildren(title,element('small',[p.kind,p.confidence].filter(Boolean).join(' · ')),element('p',p.description))
    if (p.levels&&p.levels!=='不适用') detail.append(element('small','建筑 · '+p.levels))
    if (p.interior&&p.group!=='site') detail.append(element('small','开放范围 · '+p.interior))
    if (p.note) detail.append(element('small','还原说明 · '+p.note))
    const links = (p.sources || []).map(key=>refs.get(key)).filter(s=>s && /^https?:\/\//i.test(s.url))
    const sources = element('details')
    sources.append(element('summary','参考资料 · '+links.length))
    if (!links.length) sources.append(element('small','公开资料待补充'))
    for (const s of links) {
      const a = element('a',s.title+' ↗')
      a.href=s.url
      a.target='_blank'
      a.rel='noopener noreferrer'
      sources.append(a,element('small',[s.date,s.trust,s.use].filter(Boolean).join(' · ')))
    }
    const actions = element('footer')
    for (const [key,label,glyph] of [['navigate','带我去','route'],['goto','直达','point']]) {
      const b = element('button')
      b.id=key
      if (key==='navigate') b.className='primary'
      button(b,glyph,label,key==='navigate'?'自动步行前往'+p.name:'直达'+p.name)
      b.onclick=()=>run(key,id)
      actions.append(b)
    }
    detail.append(actions)
    if(id==='library'){
      const walk=element('button')
      walk.id='library-tour'
      button(walk,'route','一层导览 · 从馆前出发','从图书馆门前出发，参观一层并返回馆前')
      walk.onclick=()=>run('libraryTour')
      detail.append(walk)
    }
    detail.append(sources)
    title.focus({preventScroll:true})
  }
  search.onfocus=search.oninput=searchPlaces
  search.onkeydown=e=>{
    if (e.isComposing) return
    const first = results.querySelector('button')
    if (e.code==='ArrowDown' || e.code==='Enter') {
      e.preventDefault()
      if (e.code==='Enter') {
        if (search.value.trim()) (results.querySelector('button[data-id]')||first)?.click()
      }
      else first?.focus()
    }
  }
  results.onkeydown=e=>{
    if (e.code!=='ArrowDown' && e.code!=='ArrowUp') return
    e.preventDefault(); e.stopPropagation()
    const rows = [...results.querySelectorAll('button')]
    const next = rows[rows.indexOf(e.target)+(e.code==='ArrowDown'?1:-1)]
    if (next) next.focus()
    else if (e.code==='ArrowUp') search.focus()
  }
  $('close-panel').onclick=()=>close(canvas)
  $('guide-close').onclick=()=>close($('guide'))
  $('fly').onclick=()=>run('fly')
  $('overview').onclick=()=>run('overview')
  $('time').onclick=()=>run('night')
  $('tags').onclick=()=>{
    tags=!tags
    $('labels').hidden=!tags
    $('tags').setAttribute('aria-pressed',String(tags))
  }
  $('guide').onclick=()=>{
    const open = $('help').hidden
    close()
    controls.release()
    $('help').hidden=!open
    $('guide').setAttribute('aria-expanded',String(open))
    hud.classList.toggle('help',open)
    if (open) $('guide-close').focus({preventScroll:true})
  }
  $('clean').onclick=()=>{
    close()
    hud.hidden=!hud.hidden
    canvas.focus({preventScroll:true})
  }
  $('map-toggle').onclick=$('follow').onclick=()=>expand(!big)
  $('stop').onclick=()=>run('stop')
  $('follow').textContent='看路线'
  const keys={KeyF:'fly',KeyO:'overview',KeyT:'time',KeyM:'map-toggle',KeyL:'tags',KeyH:'clean'}
  function shortcut(e) {
    if (e.code==='Tap' || e.code==='Canvas' || e.code==='Escape') {
      if (hud.hidden && e.code!=='Canvas') {$('clean').click(); return true}
      if (big) {close($('map-toggle')); return true}
      if (!panel.hidden) {close(canvas); return true}
      if (!$('help').hidden) {close($('guide')); return true}
      if (e.code==='Escape' && view.target) {run('stop'); return true}
      return false
    }
    if (e.code==='Home') run('home')
    else if (e.code==='Slash') {
      if (hud.hidden) $('clean').click()
      if (big) expand(false)
      if (e.shiftKey) $('guide').click()
      else search.focus()
    } else if (keys[e.code]) {
      if (hud.hidden && ['KeyM','KeyL'].includes(e.code)) $('clean').click()
      $(keys[e.code]).click()
    } else return false
    return true
  }
  const controls=bindInput(canvas,action,shortcut,()=>{
    if (!panel.hidden || !$('help').hidden || big) close(canvas)
    $('hint').hidden=true
    action('stop')
  })
  function update(state) {
    const {flight,night,target,distance,nearby,labels=[]} = state
    const before = view
    view=state
    if (before.flight!==flight) {
      button($('fly'),flight?'fly':'walk',flight?'飞行':'步行',flight?'切换至步行 · F':'切换至飞行 · F')
      $('fly').setAttribute('aria-pressed',String(flight))
      $('lift').hidden=!flight
      hint(flight)
    }
    if (before.night!==night) button($('time'),night?'sun':'moon','',night?'切换到白天 · T':'切换到夜晚 · T')
    if (before.nearby!==nearby || before.flight!==flight)
      $('where').textContent=(flight?'俯瞰 · ':'')+(all.get(nearby)?.name || '珠海校区')
    if (before.target!==target || before.stage!==state.stage) {
      $('route').hidden=!target
      hud.classList.toggle('routing',!!target)
      if (target) {
        $('hint').hidden=true
        $('goal').textContent=(state.stage?state.stage+' · ':'')+(state.destination || all.get(target)?.name || '步行导航')
      }
    }
    if (target && (before.target!==target || before.pending!==state.pending || Math.round(before.distance)!==Math.round(distance)))
      $('distance').textContent=state.pending?'正在计算距离…':'还需步行 '+meters(distance)
    if (hud.hidden) return
    const now = performance.now()
    if (now-lastMap>75 && panel.hidden) {drawMap(state,big); lastMap=now}
    if (tags && !big) drawPins(labels,target)
  }
  hud.hidden=false
  return {input:controls.input,select,toast,update}
}
