(() => {
  const d = window.PEC3_DATOS;
  if (!d) return;
  const $ = (s) => document.querySelector(s);
  const fmt = new Intl.NumberFormat('es-ES');
  const pct = (v) => `${(v * 100).toLocaleString('es-ES', {minimumFractionDigits: 1, maximumFractionDigits: 1})} %`;
  const bands = d.tramos;
  const hotels = ['City Hotel', 'Resort Hotel'];
  const names = {'City Hotel': 'Hotel urbano', 'Resort Hotel': 'Resort'};
  const colors = {'City Hotel': '#087d89', 'Resort Hotel': '#c35f3d'};
  const ns = 'http://www.w3.org/2000/svg';
  const svgEl = (tag, attrs = {}) => { const e = document.createElementNS(ns, tag); Object.entries(attrs).forEach(([k,v]) => e.setAttribute(k, v)); return e; };
  $('#metric-total').textContent = fmt.format(d.total);
  $('#metric-cancel').textContent = pct(d.marcadas / d.total);

  let year = 'all';
  function drawLead() {
    const svg = $('#lead-chart'); svg.replaceChildren();
    const rows = year === 'all' ? d.serie : d.serie_anio.filter(r => Number(r.arrival_date_year) === 2016);
    const left = 72, right = 858, top = 26, bottom = 358;
    const x = (i) => left + i * (right - left) / (bands.length - 1);
    const y = (v) => bottom - v * (bottom - top);
    for (let k = 0; k <= 5; k++) {
      const value = k / 5;
      svg.appendChild(svgEl('line', {x1:left, x2:right, y1:y(value), y2:y(value), class:'grid'}));
      const t = svgEl('text', {x:left-12, y:y(value)+5, 'text-anchor':'end', class:'tick'});
      t.textContent = `${k*20} %`; svg.appendChild(t);
    }
    bands.forEach((b, i) => {const t=svgEl('text',{x:x(i),y:bottom+34,'text-anchor':'middle',class:'tick'});t.textContent=b.replace('-', '–');svg.appendChild(t);});
    const label=svgEl('text',{x:(left+right)/2,y:bottom+70,'text-anchor':'middle',class:'axislabel'});
    label.textContent='Días entre reserva y llegada';svg.appendChild(label);
    hotels.forEach(hotel => {
      const series = bands.map(b => rows.find(r => r.hotel === hotel && r.tramo_antelacion === b));
      const line = svgEl('path', {d:series.map((r,i)=>`${i?'L':'M'}${x(i)},${y(r.media)}`).join(' '), class:'line', stroke:colors[hotel], ...(hotel==='Resort Hotel'?{'stroke-dasharray':'9 6'}:{})});
      svg.appendChild(line);
      series.forEach((r,i) => {
        const c = hotel==='City Hotel'
          ? svgEl('circle',{cx:x(i),cy:y(r.media),r:8,fill:colors[hotel],class:'point',tabindex:'0'})
          : svgEl('rect',{x:x(i)-6,y:y(r.media)-6,width:12,height:12,transform:`rotate(45 ${x(i)} ${y(r.media)})`,fill:colors[hotel],class:'point',tabindex:'0'});
        const title=svgEl('title');title.textContent=`${names[hotel]}, ${bands[i]} días: ${pct(r.media)} de ${fmt.format(r.reservas)} reservas`;
        c.appendChild(title);svg.appendChild(c);
      });
    });
    svg.setAttribute('aria-label',`Porcentaje de reservas marcadas como canceladas según antelación, ${year==='all'?'2015 a 2017':'2016'}, en hotel urbano y resort`);
    const tbody = $('#lead-table tbody'); tbody.replaceChildren();
    bands.forEach(b => {
      const tr=document.createElement('tr'); const th=document.createElement('th');th.scope='row';th.textContent=`${b.replace('-', '–')} días`;tr.appendChild(th);
      hotels.forEach(h=>{const r=rows.find(x=>x.hotel===h&&x.tramo_antelacion===b);const td=document.createElement('td');td.textContent=`${pct(r.media)} · ${fmt.format(r.marcadas)} / ${fmt.format(r.reservas)}`;tr.appendChild(td);});
      tbody.appendChild(tr);
    });
    const mobile=$('#lead-mobile');mobile.replaceChildren();
    bands.forEach(b=>{
      const group=document.createElement('div');group.className='lead-mobile-group';
      const head=document.createElement('strong');head.textContent=`${b.replace('-', '–')} días`;group.appendChild(head);
      hotels.forEach(h=>{
        const r=rows.find(x=>x.hotel===h&&x.tramo_antelacion===b);
        const row=document.createElement('div');row.className='lead-mobile-row';
        const name=document.createElement('span');name.textContent=names[h];
        const track=document.createElement('span');track.className='lead-mobile-track';
        const fill=document.createElement('span');fill.className='lead-mobile-fill';fill.style.width=`${r.media*100}%`;fill.style.background=colors[h];track.appendChild(fill);
        const value=document.createElement('span');value.textContent=pct(r.media);
        row.append(name,track,value);group.appendChild(row);
      });
      mobile.appendChild(group);
    });
    $('#lead-caption').textContent = year === 'all'
      ? '2015 y 2017 cubren solo parte del año. Puedes comprobar el patrón usando 2016, que contiene los doce meses.'
      : 'En 2016, el único año completo, los tramos largos también superan a los cortos en ambos hoteles. No todos los tramos intermedios siguen una subida continua.';
    const differences=hotels.map(h=>{
      const low=rows.find(r=>r.hotel===h&&r.tramo_antelacion==='0-7');
      const high=rows.find(r=>r.hotel===h&&r.tramo_antelacion==='181-365');
      return ((high.media-low.media)*100).toLocaleString('es-ES',{minimumFractionDigits:1,maximumFractionDigits:1});
    });
    $('#lead-finding').textContent=`${year==='all'?'En el conjunto de 2015 a 2017':'En 2016'}, entre los tramos de 0 a 7 días y de 181 a 365 días, la diferencia es de ${differences[0]} puntos porcentuales en el hotel urbano y de ${differences[1]} puntos en el resort.`;
  }
  document.querySelectorAll('[data-year]').forEach(btn => btn.addEventListener('click', () => {
    year=btn.dataset.year;
    document.querySelectorAll('[data-year]').forEach(b=>{b.classList.toggle('active',b===btn);b.setAttribute('aria-pressed',String(b===btn));});
    drawLead();
  }));

  function drawChannel() {
    const hotel=$('#hotel-select').value, band=$('#lead-select').value;
    const wrap=$('#channel-bars');wrap.replaceChildren();
    const rows=['Direct','TA/TO'].map(channel=>d.canal.find(r=>r.hotel===hotel&&r.tramo_antelacion===band&&r.distribution_channel===channel));
    rows.forEach((r,i)=>{
      const row=document.createElement('div');row.className='bar-row';
      const label=document.createElement('span');label.className='bar-label';label.textContent=i===0?'Reserva directa':'Agencia / operador';
      const track=document.createElement('div');track.className='bar-track';
      const fill=document.createElement('div');fill.className=`bar-fill ${i===0?'direct':'agency'}`;fill.style.width=`${r.media*100}%`;track.appendChild(fill);
      const value=document.createElement('span');value.className='bar-value';value.textContent=pct(r.media);
      const count=document.createElement('span');count.className='bar-count';count.textContent=`n = ${fmt.format(r.reservas)}`;value.appendChild(document.createElement('br'));value.appendChild(count);
      row.append(label,track,value);wrap.appendChild(row);
    });
    wrap.setAttribute('aria-label',`${names[hotel]}, ${band} días de antelación: directa ${pct(rows[0].media)} de ${rows[0].reservas} reservas; agencia u operador ${pct(rows[1].media)} de ${rows[1].reservas} reservas`);
    const gap=(rows[1].media-rows[0].media)*100;
    $('#channel-caption').textContent=`En el ${names[hotel].toLowerCase()} y con ${band.replace('-', '–')} días de antelación, agencias y operadores presentan ${Math.abs(gap).toLocaleString('es-ES',{maximumFractionDigits:1,minimumFractionDigits:1})} puntos porcentuales ${gap>=0?'más':'menos'} que el canal directo. Es una comparación de 2015 a 2017 y los grupos pueden diferir en otras características.`;
  }
  $('#hotel-select').addEventListener('change',drawChannel);
  $('#lead-select').addEventListener('change',drawChannel);
  drawLead();drawChannel();
})();
