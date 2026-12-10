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
  function drawTiming(){
    const total=d.momento_total[0];
    $('#aviso-mediana').textContent=`${fmt.format(total.mediana_dias)} días`;
    $('#aviso-mas30').textContent=pct(total.proporcion_mas_30);
    $('#aviso-ultima-semana').textContent=pct(total.proporcion_hasta_7);
    const medians=$('#aviso-medianas');medians.replaceChildren();
    const medianGroups=[{nombre:'Ambos hoteles',mediana:total.mediana_dias,n:total.cancelaciones,color:'#17263a'},
      ...hotels.map(h=>{const r=d.momento_hotel.find(x=>x.hotel===h);return {nombre:names[h],mediana:r.mediana_dias,n:r.cancelaciones,color:colors[h]};})];
    medianGroups.forEach(r=>{
      const row=document.createElement('div');row.className='median-row';
      const label=document.createElement('span');label.className='median-label';label.textContent=r.nombre;
      const n=document.createElement('small');n.textContent=`${fmt.format(r.n)} cancelaciones`;label.appendChild(n);
      const track=document.createElement('span');track.className='median-track';
      const fill=document.createElement('span');fill.style.width=`${100*r.mediana/80}%`;fill.style.background=r.color;track.appendChild(fill);
      const value=document.createElement('strong');value.textContent=`${fmt.format(r.mediana)} días`;
      row.append(label,track,value);medians.appendChild(row);
    });
    const wrap=$('#aviso-chart');wrap.replaceChildren();
    const labels={'Mismo día':'Mismo día','1-7':'1 a 7 días','8-30':'8 a 30 días','31-90':'31 a 90 días','>90':'Más de 90 días'};
    Object.entries(labels).forEach(([band,label])=>{
      const group=document.createElement('div');group.className='aviso-group';
      const head=document.createElement('strong');head.textContent=label;group.appendChild(head);
      hotels.forEach(h=>{
        const r=d.momento_distribucion.find(x=>x.hotel===h&&x.tramo_aviso===band);
        const row=document.createElement('div');row.className='aviso-row';
        const name=document.createElement('span');name.textContent=names[h];
        const track=document.createElement('span');track.className='aviso-track';
        const fill=document.createElement('span');fill.className='aviso-fill';fill.style.width=`${100*r.proporcion}%`;fill.style.background=colors[h];track.appendChild(fill);
        const val=document.createElement('span');val.textContent=`${pct(r.proporcion)} · n = ${fmt.format(r.cancelaciones)}`;
        row.append(name,track,val);group.appendChild(row);
      });
      wrap.appendChild(group);
    });
    const large=hotels.map(h=>d.momento_tramos.find(r=>r.hotel===h&&r.tramo_antelacion==='181-365'));
    $('#aviso-largo').textContent=`Entre las cancelaciones de reservas registradas con 181 a 365 días de antelación, la mediana del margen hasta la llegada es de ${fmt.format(large[0].mediana_dias)} días en el hotel urbano (n = ${fmt.format(large[0].cancelaciones)}) y de ${fmt.format(large[1].mediana_dias)} en el resort (n = ${fmt.format(large[1].cancelaciones)}).`;
    const unique=d.momento_sensibilidad.find(r=>r.escenario==='Sin filas idénticas adicionales');
    const year2016=d.momento_sensibilidad.find(r=>r.escenario==='Solo 2016');
    const populationTable=$('#aviso-poblaciones tbody');populationTable.replaceChildren();
    const populationNames={'Todas las cancelaciones':'Archivo completo, 2015 a 2017','Sin filas idénticas adicionales':'Una copia de cada fila distinta, 2015 a 2017','Solo 2016':'Solo llegadas previstas en 2016'};
    d.momento_sensibilidad.forEach(r=>{const tr=document.createElement('tr');[populationNames[r.escenario],fmt.format(r.cancelaciones),`${fmt.format(r.mediana_dias)} días`].forEach((value,i)=>{const td=document.createElement(i===0?'th':'td');if(i===0)td.scope='row';td.textContent=value;tr.appendChild(td);});populationTable.appendChild(tr);});
    $('#aviso-sensibilidad').textContent=`Las cifras de ${fmt.format(year2016.mediana_dias)} días y ${fmt.format(unique.mediana_dias)} días proceden de filtros distintos; no sustituyen a los ${fmt.format(total.mediana_dias)} días del conjunto completo que se explican en el vídeo.`;
  }
  function drawSeason(){
    const hotel=$('#season-hotel').value;
    const rows=d.temporada.filter(r=>r.hotel===hotel).sort((a,b)=>a.mes_num-b.mes_num);
    const months=['Enero','Febrero','Marzo','Abril','Mayo','Junio','Julio','Agosto','Septiembre','Octubre','Noviembre','Diciembre'];
    const svg=$('#season-chart');svg.replaceChildren();
    const x=v=>120+v*560, y=i=>48+i*33;
    const shortColor='#3c5a6e',longColor='#a95800';
    [0,.25,.5,.75,1].forEach(value=>{
      svg.appendChild(svgEl('line',{x1:x(value),x2:x(value),y1:25,y2:430,class:'grid'}));
      const label=svgEl('text',{x:x(value),y:458,'text-anchor':'middle',class:'tick'});label.textContent=`${value*100} %`;svg.appendChild(label);
    });
    rows.forEach((r,i)=>{
      const label=svgEl('text',{x:102,y:y(i)+5,'text-anchor':'end',class:'tick'});label.textContent=months[r.mes_num-1];svg.appendChild(label);
      if(r.tasa_corto!==null&&r.tasa_largo!==null)svg.appendChild(svgEl('line',{x1:x(r.tasa_corto),x2:x(r.tasa_largo),y1:y(i),y2:y(i),stroke:'#b6c0bc','stroke-width':2}));
      [['corto',shortColor],['largo',longColor]].forEach(([group,color])=>{
        const rate=r[`tasa_${group}`];if(rate===null||r[`reservas_${group}`]===0)return;
        const point=group==='corto'?svgEl('circle',{cx:x(rate),cy:y(i),r:6,fill:color}):svgEl('rect',{x:x(rate)-5,y:y(i)-5,width:10,height:10,transform:`rotate(45 ${x(rate)} ${y(i)})`,fill:color});
        const title=svgEl('title');title.textContent=`${months[r.mes_num-1]}, ${group==='corto'?'0 a 7':'181 a 365'} días: ${pct(rate)}, ${fmt.format(r[`marcadas_${group}`])} / ${fmt.format(r[`reservas_${group}`])} reservas`;point.appendChild(title);svg.appendChild(point);
      });
    });
    const axis=svgEl('text',{x:400,y:493,'text-anchor':'middle',class:'axislabel'});axis.textContent='Proporción con is_canceled = 1';svg.appendChild(axis);
    svg.setAttribute('aria-label',`${names[hotel]}, 2016: proporción por mes de llegada, comparando reservas de 0 a 7 días y de 181 a 365 días de antelación`);
    const tbody=$('#season-table tbody');tbody.replaceChildren();
    const mobile=$('#season-mobile');mobile.replaceChildren();
    rows.forEach(r=>{
      const tr=document.createElement('tr');const month=document.createElement('th');month.scope='row';month.textContent=months[r.mes_num-1];tr.appendChild(month);
      ['corto','largo'].forEach(group=>{const td=document.createElement('td');td.textContent=r[`reservas_${group}`]===0?'Sin reservas':`${pct(r[`tasa_${group}`])} · ${fmt.format(r[`marcadas_${group}`])} / ${fmt.format(r[`reservas_${group}`])}`;tr.appendChild(td);});tbody.appendChild(tr);
      const box=document.createElement('div');box.className='season-month';
      const head=document.createElement('strong');head.textContent=months[r.mes_num-1];box.appendChild(head);
      ['corto','largo'].forEach(group=>{
        const row=document.createElement('div');row.className='season-mobile-row';
        const name=document.createElement('span');name.textContent=group==='corto'?'0 a 7 días':'181 a 365 días';
        const track=document.createElement('span');track.className='season-mobile-track';
        if(r[`reservas_${group}`]>0){const fill=document.createElement('span');fill.style.width=`${100*r[`tasa_${group}`]}%`;fill.style.background=group==='corto'?shortColor:longColor;track.appendChild(fill);}
        const value=document.createElement('span');value.textContent=r[`reservas_${group}`]>0?pct(r[`tasa_${group}`]):'Sin reservas';
        row.append(name,track,value);box.appendChild(row);
      });mobile.appendChild(box);
    });
    const city=d.temporada_resumen.find(r=>r.hotel==='City Hotel'),resort=d.temporada_resumen.find(r=>r.hotel==='Resort Hotel');
    $('#season-summary').textContent=`En los meses con ambos grupos, el tramo de 181 a 365 días presenta una proporción mayor: ${city.meses_largo_mayor} de ${city.comparables} meses comparables en el hotel urbano y ${resort.meses_largo_mayor} de ${resort.comparables} en el resort.`;
    $('#season-caption').textContent=hotel==='City Hotel'
      ? 'En enero y febrero no hay reservas de 181 a 365 días: esos meses no permiten comparar ambos tramos. La ausencia no significa que la tasa sea cero.'
      : 'En enero y febrero, el tramo de 181 a 365 días solo contiene 7 y 14 reservas. Sus porcentajes son sensibles a unos pocos casos; consulta los tamaños en la tabla.';
  }
  $('#season-hotel').addEventListener('change',drawSeason);
  drawLead();drawChannel();drawTiming();drawSeason();
})();
