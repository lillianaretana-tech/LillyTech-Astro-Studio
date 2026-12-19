window.ChartWheel = (() => {
  const zodiac = ['♈','♉','♊','♋','♌','♍','♎','♏','♐','♑','♒','♓'];
  const planets = {Sol:'☉',Luna:'☽',Mercurio:'☿',Venus:'♀',Marte:'♂',Júpiter:'♃',Saturno:'♄',Urano:'♅',Neptuno:'♆',Plutón:'♇'};
  const ns = 'http://www.w3.org/2000/svg';
  const norm = x => ((x%360)+360)%360;
  function houseOf(longitude,houses){
    return houses.find((h,i)=>norm(longitude-h.lon)<norm(houses[(i+1)%12].lon-h.lon))?.house;
  }
  function aspects(points){
    const rules=[[0,'conjunción',7],[60,'sextil',4],[90,'cuadratura',6],[120,'trígono',6],[180,'oposición',7]];
    const out=[];
    points.forEach((a,i)=>points.slice(i+1).forEach(b=>{
      const distance=Math.min(norm(a.lon-b.lon),norm(b.lon-a.lon));
      const rule=rules.find(([angle,,limit])=>Math.abs(distance-angle)<=limit);
      if(rule)out.push({a,b,name:rule[1],orb:Math.abs(distance-rule[0])});
    }));
    return out.sort((a,b)=>a.orb-b.orb);
  }

  function create(title,chart,points,connections){
    const svg=document.createElementNS(ns,'svg');
    svg.setAttribute('viewBox','0 0 340 340');
    svg.setAttribute('role','img');
    svg.setAttribute('aria-label',title);
    svg.classList.add('chart-wheel');
    const element=(tag,attributes,text)=>{
      const node=document.createElementNS(ns,tag);
      for(const [key,value] of Object.entries(attributes))node.setAttribute(key,value);
      if(text)node.textContent=text;
      svg.append(node);
    };
    function xy(lon,r){
      const angle=(180-chart.asc.lon+lon)*Math.PI/180;
      return [170+Math.cos(angle)*r,170+Math.sin(angle)*r];
    }
    function line(a,ra,b,rb,color,width=1){
      const [x1,y1]=xy(a,ra),[x2,y2]=xy(b,rb);
      element('line',{x1,y1,x2,y2,stroke:color,'stroke-width':width});
    }
    function label(lon,r,text,size,fill='#f5e5cc'){
      const [x,y]=xy(lon,r);
      element('text',{x,y,fill,'font-size':size,'text-anchor':'middle','dominant-baseline':'central'},text);
    }
    element('circle',{cx:170,cy:170,r:159,fill:'#19172a',stroke:'#d8b77a','stroke-width':2});
    for(const r of [131,78])element('circle',{cx:170,cy:170,r,fill:'none',stroke:'#927c59'});
    zodiac.forEach((glyph,i)=>{
      line(i*30,131,i*30,159,'#927c59');
      label(i*30+15,145,glyph,19,'#e5c68e');
    });
    chart.houses.forEach((house,i)=>{
      const span=norm(chart.houses[(i+1)%12].lon-house.lon);
      line(house.lon,78,house.lon,131,[1,4,7,10].includes(house.house)?'#d8b77a':'#645a79');
      label(house.lon+span/2,85,String(house.house),10);
    });
    for(const aspect of connections.slice(0,12)){
      const color=['cuadratura','oposición'].includes(aspect.name)?'#a97082':'#759aa5';
      line(aspect.a.lon,77,aspect.b.lon,77,color);
    }
    const placed=[];
    for(const point of [...points].sort((a,b)=>a.lon-b.lon)){
      const radii=[112,97,125,67,53];
      const radius=radii.find(r=>placed.every(([lon,p])=>p!==r||Math.min(norm(point.lon-lon),norm(lon-point.lon))>=16))||53;
      placed.push([point.lon,radius]);
      line(point.lon,130,point.lon,134,'#f5e5cc');
      label(point.lon,radius,planets[point.name],17);
    }
    return svg;
  }
  return {create,aspects,houseOf};
})();
