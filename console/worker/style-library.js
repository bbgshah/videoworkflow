// Self-contained for the loopback desk and the authenticated owner interface.
// Never load a reference URL, source media or executable code from an imported file.
export function mountStyles(root, catalog, model, options = {}) {
  const node = (tag, text) => {
    const n = document.createElement(tag)
    if (text != null) n.textContent = text
    return n
  }
  const button = (text, action) => {
    const b = node('button', text)
    b.type = 'button'
    b.onclick = async () => {
      try { await action() } catch (err) { status.textContent = err.message }
    }
    return b
  }
  const field = (label, control) => {
    const wrap = node('label', label)
    control.setAttribute('aria-label', label)
    control.style.cssText = 'display:block;width:100%;min-width:0;max-width:100%;margin:5px 0 9px;box-sizing:border-box'
    wrap.append(control)
    return wrap
  }
  const grid = node('div'), editor = node('div'), preview = node('div'), actions = node('div')
  grid.style.cssText = 'display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,260px),1fr));gap:22px;align-items:start'
  actions.style.cssText = 'display:flex;flex-wrap:wrap;gap:8px;margin:14px 0'
  const select = () => node('select')
  const name = node('input'), versions = select(), visual = select(), camera = select(), caption = select()
  const colors = node('input'), status = node('p'), stats = node('p'), detail = node('p')
  const canvas = node('canvas')
  canvas.width = 640
  canvas.height = 360
  canvas.style.cssText = 'display:block;width:100%;border-radius:14px;background:#191d28'
  canvas.setAttribute('aria-label', 'Animated palette, camera and caption preview')
  status.setAttribute('role', 'status')
  colors.placeholder = '#172238 #195761 #FFD677 #FFF9EA'
  name.maxLength = 70
  name.placeholder = 'Name this look'
  const swatches = node('div')
  swatches.style.cssText = 'display:flex;gap:5px;margin-bottom:12px'
  const original = ['#172238','#195761','#E58560','#FFD677','#FFF9EA']
  let entries = catalog.entries, defaults = catalog.defaults, chosen, paused = matchMedia('(prefers-reduced-motion: reduce)').matches
  const clean = s => typeof s === 'string' && /^#[A-F0-9]{6}$/.test(s)
  const paletteOK = a => Array.isArray(a) && a.length >= 2 && a.length <= 6 && a.every(clean)
  const setOptions = (input, items) => input.replaceChildren(...items.map(([id,label]) => new Option(label,id)))
  function populate() {
    const styles = Object.keys(entries).filter(k => /^style-[a-f0-9]{16}$/.test(k)).map(k => [k,k])
    const motions = Object.keys(entries).filter(k => /^motion-[a-f0-9]{16}$/.test(k)).map(k => [k,k])
    setOptions(visual, styles)
    setOptions(camera, motions)
    setOptions(caption, [['brand','Pidailey captions'], ...styles])
  }
  function list(id) {
    setOptions(versions, [['','New combination'], ...model.versions.map(v =>
      [v.id, (v.archived ? 'Archived · ' : '') + (model.favorite === v.id ? '★ ' : '') + v.name + ' · v' + v.version])])
    versions.value = id || ''
  }
  function controls() {
    const palette = colors.value.trim().toUpperCase().split(/\s+/)
    if (!paletteOK(palette)) throw Error('Enter 2–6 hex colors, dark to light.')
    if (!visual.value || !camera.value || !caption.value) throw Error('Load the missing catalog entries first.')
    return {presets:{style:visual.value,motion:camera.value},captionPreset:caption.value,palette}
  }
  function same(a,b) {
    return a?.presets?.style === b.presets.style && a.presets.motion === b.presets.motion &&
      (a.captionPreset || a.presets.style) === b.captionPreset && String(a.palette || entries[a.presets.style]?.palette) === String(b.palette)
  }
  function refresh() {
    chosen = null
    try {
      const c = controls()
      swatches.replaceChildren(...c.palette.map(hex=>{
        const color=node('span')
        color.style.cssText='height:24px;flex:1;border-radius:6px;border:1px solid #ffffff35;background:'+hex
        color.title=hex
        return color
      }))
      const m = entries[c.presets.motion], cap = entries[c.captionPreset]?.captionEstimate
      chosen = {palette:c.palette, seconds:Math.max(.45,Math.min(6,Number(m.beatSeconds)||2)),
        zoom:Math.max(-.12,Math.min(.12,Number(m.zoom)||0)), pan:Math.max(-.07,Math.min(.07,Number(m.pan?.[0])||0)),
        baseline:Math.min(.8,Math.max(.72,Number(cap?.baseline)||.767)),
        size:Math.min(1.08,Math.max(.92,(Number(cap?.letterHeight)||.025)/.025))}
      detail.textContent = (m.beatSeconds ? m.beatSeconds + ' s per beat' : 'Illustrative timing') +
        ' · ' + (cap ? 'Estimated caption position' : 'Brand caption position')
      const record = options.performance?.find(p => same(p.controls,c))
      const runs = (options.runs || []).filter(r => same(r.creative,c)).length
      stats.textContent = (options.runs ? runs + ' synced runs · ' : '') + (record ?
        record.uploads + ' uploads · ' + Object.entries(record.metrics).map(([k,v])=>k+' '+v.meanPct+'% (n='+v.videos+')').join(' · ') :
        'No measured results loaded')
      status.textContent = ''
    } catch (err) { status.textContent = err.message }
    paint(0)
  }
  function choose(c) {
    visual.value = c.presets.style
    camera.value = c.presets.motion
    caption.value = c.captionPreset || c.presets.style
    colors.value = (c.palette || entries[visual.value]?.palette || []).join(' ')
    refresh()
  }
  const current = () => model.versions.find(x => x.id === versions.value)
  function load() {
    const v = current()
    name.value = v?.name || ''
    choose(v?.controls || {presets:defaults})
    if (v?.archived) status.textContent = 'Archived. Restore this version before use.'
  }
  function active() {
    if (current()?.archived) throw Error('Restore this version before use.')
    return controls()
  }
  function version() {
    const old = current(), c = active()
    if (!name.value.trim() || model.versions.length >= 60) throw Error('Name required. Up to 60 versions per library.')
    const id = crypto.randomUUID(), family = old?.family || id
    const number = 1 + Math.max(0,...model.versions.filter(v=>v.family===family).map(v=>v.version))
    model.versions.push({id, family, name:name.value.trim(), version:number, controls:c, archived:false})
    list(id)
    status.textContent = 'Version added locally. Save privately to keep changes.'
  }
  function change(action) {
    const v = current()
    if (!v) throw Error('Select a saved version.')
    if (action === 'favorite') {
      if (!same(v.controls,active())) throw Error('Save this combination as a new version first.')
      model.favorite = v.id
    } else if (action === 'archive') {
      if (v.id === model.favorite) throw Error('Select another default first or clear the default.')
      v.archived = !v.archived
    } else if (action === 'delete') {
      if (!v.archived || v.id === model.favorite) throw Error('Archive the version before removing it.')
      if (!confirm('Remove this archived version from the private library? Existing runs and shared presets remain intact.')) return
      model.versions = model.versions.filter(x=>x.id !== v.id)
    }
    list(action === 'delete' ? '' : v.id)
    load()
    status.textContent = 'Draft changed. Save privately to keep it.'
  }
  function download(data,file) {
    const a = node('a')
    a.href = URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}))
    a.download = file
    a.click()
    setTimeout(()=>URL.revokeObjectURL(a.href),1000)
  }
  function paint(t) {
    const ctx = canvas.getContext('2d')
    ctx.clearRect(0,0,640,360)
    if (!chosen) return
    const {palette:p,seconds,zoom,pan,baseline,size} = chosen
    const cycle = 2*Math.PI*t/seconds, lift = (1-Math.cos(cycle))/2
    const rect = (color,x,y,w,h) => { ctx.fillStyle=color;ctx.fillRect(x,y,w,h) }
    const circle = (color,x,y,r) => { ctx.fillStyle=color;ctx.beginPath();ctx.arc(x,y,r,0,2*Math.PI);ctx.fill() }
    const sky = ctx.createLinearGradient(0,0,0,310)
    sky.addColorStop(0,p[0]);sky.addColorStop(1,p[Math.floor(p.length/2)])
    rect(sky,0,0,640,360)
    ctx.save()
    ctx.translate(320+640*pan*lift,180)
    ctx.scale(1.14+zoom*lift,1.14+zoom*lift)
    ctx.translate(-320,-180)
    circle(p.at(-1),447,105,54)
    for(let i=0;i<35;i++)circle(p.at(-1),(i*119)%660,20+((i*47)%100),1+i%2)
    for(let i=-1;i<15;i++)circle(p[1],i*60+12*lift,278,80+(i*37)%55)
    rect(p[0],-100,234,940,170)
    for(let i=0;i<20;i++)rect(p.at(-2),((i*137+18*t)%850)-100,240+i*6,20+i%5*6,2)
    ctx.translate(295+6*Math.sin(cycle),178-36*lift)
    rect(p.at(-2),-15,23,30,14+lift*13)
    rect(p[0],-55,-32,110,68);rect(p.at(-1),-49,-26,98,54)
    rect(p[0],-36,-14,72,27)
    for(const x of [-14,14])circle(p.at(-1),x,0,5)
    rect(p.at(-1),-2,-54,4,23);circle(p.at(-2),0,-55,7)
    ctx.restore()
    ctx.font = '800 '+Math.round(27*size)+'px sans-serif'
    ctx.textAlign='center';ctx.lineWidth=7;ctx.strokeStyle='#221627';ctx.fillStyle='#FFF9EA'
    ctx.strokeText('FIRST LIGHT',320,360*baseline);ctx.fillText('FIRST LIGHT',320,360*baseline)
  }
  function frame(ms) {
    if (!root.isConnected || !root.contains(canvas)) return
    if (!paused && canvas.offsetWidth && !document.hidden) paint(ms/1000)
    requestAnimationFrame(frame)
  }
  const toggle = button(paused?'Play preview':'Pause preview',()=>{paused=!paused;toggle.textContent=paused?'Play preview':'Pause preview'})
  versions.onchange=load
  visual.onchange=()=>{colors.value=(entries[visual.value]?.palette||[]).join(' ');refresh()}
  camera.onchange=caption.onchange=colors.oninput=refresh
  const file=node('input')
  file.type='file';file.accept='.json'
  file.onchange=async()=>{
    try {
      if (!file.files[0] || file.files[0].size>500000) throw Error('Select a small JSON file.')
      const value=JSON.parse(await file.files[0].text())
      if (Array.isArray(value.styles)) {
        options.performance=value.styles
        refresh()
      } else if (value.entries && value.defaults) {
        if (!paletteOK(value.entries[value.defaults.style]?.palette) || !value.entries[value.defaults.motion]) throw Error('Invalid catalog.')
        entries=value.entries;defaults=value.defaults;populate();load()
      } else {
        if (!value.presets) throw Error('Expected an exported selection or catalog.')
        versions.value='';choose(value)
      }
    } catch(err) {status.textContent=err.message}
  }
  editor.append(field('Saved version',versions),field('Name',name),field('Visual style',visual),
    field('Motion',camera),field('Captions',caption),field('Palette · dark to light',colors))
  editor.append(swatches)
  preview.append(canvas,node('p','Original motion study · approximate preview'),toggle,detail,stats,
    field('Load catalog, selection or private results',file))
  grid.append(editor,preview)
  actions.append(button('Original palette',()=>{colors.value=original.join(' ');caption.value='brand';refresh()}),
    button('Add version',version),button('Rename',()=>{
      const v=current()
      if(!v||!name.value.trim())throw Error('Select a version and enter a name.')
      v.name=name.value.trim();list(v.id);status.textContent='Renamed. Save privately to keep changes.'
    }),button('Set default',()=>change('favorite')),
    button('Clear default',()=>{model.favorite='';list(versions.value);status.textContent='Save privately to keep this change.'}),
    button('Archive / restore',()=>change('archive')),button('Remove archived',()=>change('delete')),
    button('Export selection',()=>download(active(),'selection.json')),
    button('Save privately',async()=>{const saved=await options.save(model);status.textContent=saved===true?'Saved privately.':'Not saved. Local draft retained.'}))
  if (options.reload) actions.append(button('Load private draft',options.reload))
  if (options.prior?.length) {
    const prior=select()
    setOptions(prior,[['','Choose prior controls'],...options.prior.map((r,i)=>[String(i),r.name])])
    prior.onchange=()=>{
      const row=options.prior[prior.value]
      if (!row) return
      versions.value='';name.value=row.name
      const c=row.controls
      if (c.presets || c.style && c.motion || c.palette)
        choose({...c,presets:c.presets || (c.style && c.motion ? {style:c.style,motion:c.motion} : defaults)})
      else status.textContent='Map this record to verified controls before use.'
    }
    editor.append(field('Prior private record',prior))
  }
  const hint=node('p','For a new reference, give Gemini a public YouTube link before research. Muse needs an authorized source file. For a saved look, choose Saved style and attach selection.json. Only renderer controls enter the run.')
  const add=node('details'), url=node('input'), handoff=node('p')
  url.type='url';url.placeholder='https://www.youtube.com/watch?v=…'
  add.append(node('summary','Learn from an authorized reference'),field('Public YouTube link',url),
    button('Prepare request for Gemini',()=>{
      handoff.textContent=''
      const u=new URL(url.value)
      const id=u.hostname==='youtu.be'?u.pathname.slice(1):
        ['youtube.com','www.youtube.com','m.youtube.com'].includes(u.hostname)?
          (u.pathname==='/watch'?u.searchParams.get('v'):u.pathname.match(/^\/(?:shorts|live)\/([^/]+)/)?.[1]):null
      if(u.protocol!=='https:'||u.username||u.password||u.port||!id||!/^[A-Za-z0-9_-]{11}$/.test(id))
        throw Error('Enter a public HTTPS YouTube video link.')
      status.textContent='Copy the request into Gemini. No video has been fetched or uploaded.'
      handoff.textContent='Use https://www.youtube.com/watch?v='+id+' as my visual reference. Ask Muse to verify the learned presets before topic research. Use only authorized material.'
    }),handoff)
  root.replaceChildren(hint,add,grid,actions,status)
  populate();list(model.favorite);load();requestAnimationFrame(frame)
}
