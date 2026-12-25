(() => {
  const root = document.querySelector('[data-world-atlas]');
  if (!root) return;
  const data = JSON.parse(root.dataset.worlds);
  const filter = root.querySelector('[name="region"]');
  const svg = root.querySelector('svg');
  const detail = root.querySelector('[data-world-detail]');
  const list = root.querySelector('[data-world-list]');
  const NS='http://www.w3.org/2000/svg';
  const start=-13000,end=1600,left=152,right=936,row=34,top=35;
  const colors={Africa:'#e7a654',Asia:'#72d1c6',Europe:'#a9a5ff','West Asia':'#f28b82','South Asia':'#f0cb68','East Asia':'#86b9ff','Pacific':'#ed91bb','North America':'#a9d77b','South America':'#f29b6c'};
  const x=y=>left+(y-start)/(end-start)*(right-left);
  const el=(tag,attrs={})=>{const n=document.createElementNS(NS,tag);for(const [k,v] of Object.entries(attrs))n.setAttribute(k,String(v));return n;};
  const yearLabel=n=>n<0?`${Math.abs(n).toLocaleString()} BCE`:`${n} CE`;
  function draw(){
    const region=filter.value;
    const rows=data.filter(d=>region==='all'||d.region===region);
    while(svg.firstChild)svg.removeChild(svg.firstChild);
    const height=top+rows.length*row+37;svg.setAttribute('viewBox',`0 0 960 ${height}`);svg.setAttribute('height',height);
    const title=el('title');title.textContent='Approximate spans of selected ancient cultures';svg.append(title);
    const desc=el('desc');desc.textContent='A comparative timeline. BCE years are plotted to the left of year zero and CE years to the right. Bars summarize source-specific periods, not exact beginnings or endings.';svg.append(desc);
    const defs=el('defs'),grad=el('linearGradient',{id:'atlasGlow',x1:'0',x2:'1'});grad.append(el('stop',{offset:'0','stop-color':'#64d8cb'}),el('stop',{offset:'1','stop-color':'#f2b36f'}));defs.append(grad);svg.append(defs);
    const ticks=[-10000,-5000,-3000,-1000,0,1000];
    ticks.forEach(t=>{let X=x(t);svg.append(el('line',{x1:X,y1:24,x2:X,y2:height-24,stroke:t===0?'#8d9bad':'#273a4e','stroke-width':t===0?1.5:1,'stroke-dasharray':t===0?'4 4':'2 7'}));let text=el('text',{x:X,y:16,fill:'#aebdca','font-size':11,'text-anchor':'middle'});text.textContent=t===0?'0':yearLabel(t);svg.append(text);});
    rows.forEach((d,i)=>{const y=top+i*row;const group=el('g',{class:'atlas-row',tabindex:0,role:'button','aria-label':`${d.name}, approximately ${yearLabel(d.from)} to ${yearLabel(d.to)}`,'data-id':d.name});
      group.append(el('rect',{x:0,y:y-14,width:960,height:row,rx:9,fill:i%2?'#0c1824':'#101f2d',opacity:.84}));
      let name=el('text',{x:10,y:y+4,fill:'#edf5fb','font-size':12});name.textContent=d.name.length>21?d.name.slice(0,20)+'…':d.name;group.append(name);
      group.append(el('rect',{x:left,y:y-6,width:right-left,height:12,rx:6,fill:'#243447'}));
      const bx=x(Math.max(start,d.from)),ex=x(Math.min(end,d.to));group.append(el('rect',{x:bx,y:y-6,width:Math.max(4,ex-bx),height:12,rx:6,fill:colors[d.region]||'url(#atlasGlow)',class:'atlas-bar'}));
      let regionText=el('text',{x:950,y:y+4,fill:colors[d.region]||'#c8d4de','font-size':10,'text-anchor':'end'});regionText.textContent=d.region;group.append(regionText);
      group.addEventListener('click',()=>show(d));group.addEventListener('keydown',ev=>{if(ev.key==='Enter'||ev.key===' '){ev.preventDefault();show(d);}});svg.append(group);
    });
    list.replaceChildren(...rows.map(d=>{const b=document.createElement('button');b.type='button';b.className='atlas-list-button';b.textContent=`${d.name} · ${yearLabel(d.from)}–${yearLabel(d.to)}`;b.addEventListener('click',()=>show(d));return b;}));
    if(rows.length)show(rows[0]);else detail.textContent='No cultures in this region filter.';
    root.querySelector('[data-count]').textContent=`Showing ${rows.length} of ${data.length} culture timelines`;
  }
  function show(d){detail.replaceChildren();const h=document.createElement('h3');h.textContent=d.name;detail.append(h);const meta=document.createElement('p');meta.className='atlas-meta';meta.textContent=`${d.region} · ${yearLabel(d.from)} to ${yearLabel(d.to)} (approximate)`;detail.append(meta);const p=document.createElement('p');p.textContent=d.note;detail.append(p);const a=document.createElement('a');a.href=d.source;a.target='_blank';a.rel='noopener noreferrer';a.textContent='Open source record';detail.append(a);}
  filter.addEventListener('change',draw);draw();
})();
