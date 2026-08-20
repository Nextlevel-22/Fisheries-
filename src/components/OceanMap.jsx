import {useEffect,useRef} from 'react'
import * as maplibregl from 'maplibre-gl'
import 'maplibre-gl/dist/maplibre-gl.css'
import {Maximize2} from 'lucide-react'

const fishing={type:'FeatureCollection',features:[
 {type:'Feature',properties:{id:'PFZ 04',name:'Konkan Shelf',species:'Skipjack tuna',confidence:84,state:'Favorable'},geometry:{type:'Point',coordinates:[71.8,17.1]}},
 {type:'Feature',properties:{id:'PFZ 07',name:'Lakshadweep Basin',species:'Yellowfin tuna',confidence:79,state:'Favorable'},geometry:{type:'Point',coordinates:[72.1,10.8]}},
 {type:'Feature',properties:{id:'PFZ 09',name:'Palk Bay',species:'Indian mackerel',confidence:67,state:'Moderate'},geometry:{type:'Point',coordinates:[79.4,9.4]}},
 {type:'Feature',properties:{id:'PFZ 11',name:'Odisha Coast',species:'Sardine',confidence:81,state:'Favorable'},geometry:{type:'Point',coordinates:[86.9,19.2]}}
]}
const biodiversity={type:'FeatureCollection',features:[
 {type:'Feature',properties:{name:'Coral thermal stress',detail:'High priority · Gulf of Mannar'},geometry:{type:'Point',coordinates:[79.1,8.8]}},
 {type:'Feature',properties:{name:'Blue whale acoustic signal',detail:'Hydrophone IN-07 · Southwest Kochi'},geometry:{type:'Point',coordinates:[74.8,8.7]}},
 {type:'Feature',properties:{name:'Olive ridley nesting',detail:'Protected habitat · Odisha coast'},geometry:{type:'Point',coordinates:[85.1,19.0]}}
]}
const currents={type:'FeatureCollection',features:[{type:'Feature',properties:{},geometry:{type:'MultiLineString',coordinates:[[[63,8],[68,10],[73,12],[78,11],[83,8]],[[67,18],[72,16],[77,15],[82,17],[87,20]],[[74,4],[78,6],[82,5],[87,2]]]}}]}
const temperatures={type:'FeatureCollection',features:[
 {type:'Feature',properties:{temp:30.2,band:'Very warm'},geometry:{type:'Polygon',coordinates:[[[78,7],[88,7],[88,16],[78,16],[78,7]]]}},
 {type:'Feature',properties:{temp:28.6,band:'Warm'},geometry:{type:'Polygon',coordinates:[[[68,8],[78,8],[78,18],[68,18],[68,8]]]}},
 {type:'Feature',properties:{temp:27.1,band:'Moderate'},geometry:{type:'Polygon',coordinates:[[[62,16],[76,16],[76,24],[62,24],[62,16]]]}},
 {type:'Feature',properties:{temp:29.4,band:'Hot'},geometry:{type:'Polygon',coordinates:[[[82,16],[92,16],[92,23],[82,23],[82,16]]]}}
]}
const thermalPoints={type:'FeatureCollection',features:[
 {type:'Feature',properties:{temp:30.2,color:'#d7191c'},geometry:{type:'Point',coordinates:[84,11]}},
 {type:'Feature',properties:{temp:28.6,color:'#fdae61'},geometry:{type:'Point',coordinates:[73,12.5]}},
 {type:'Feature',properties:{temp:27.1,color:'#2c7bb6'},geometry:{type:'Point',coordinates:[68,20]}},
 {type:'Feature',properties:{temp:29.4,color:'#ef5f3c'},geometry:{type:'Point',coordinates:[87,19]}}
]}
const incoisCurrentTile='/incois/thredds/wms/osf/currents/CURRENTS_NIO_20260819.nc?SERVICE=WMS&VERSION=1.1.1&REQUEST=GetMap&LAYERS=U%3AV-mag&STYLES=raster%2Fx-Rainbow&FORMAT=image%2Fpng&TRANSPARENT=true&SRS=EPSG%3A3857&WIDTH=256&HEIGHT=256&BBOX={bbox-epsg-3857}&COLORSCALERANGE=0,2&NUMCOLORBANDS=250&TIME=2026-08-20T07%3A30%3A00.000Z'
const incoisVectorJson='/incois/oceanservices/json/2026-08-20_07-30-00_current.json'
function vectorGridToGeoJSON(grid){const u=grid.find(x=>x.header?.parameterNumberName?.startsWith('U_')),v=grid.find(x=>x.header?.parameterNumberName?.startsWith('V_'));if(!u||!v)return currents;const h=u.header,features=[];for(let y=0;y<h.ny;y+=10){for(let x=0;x<h.nx;x+=10){const i=y*h.nx+x,ux=Number(u.data[i]),vy=Number(v.data[i]);if(!Number.isFinite(ux)||!Number.isFinite(vy))continue;const lon=h.lo1+x*h.dx,lat=h.la1-y*h.dy,speed=Math.sqrt(ux*ux+vy*vy);if(speed<.015)continue;const scale=Math.min(1.4,.3+speed*1.8);features.push({type:'Feature',properties:{speed},geometry:{type:'LineString',coordinates:[[lon,lat],[lon+ux*scale,lat+vy*scale]]}})}}return{type:'FeatureCollection',features}}

export default function OceanMap({layer,setLayer}){
 const mapNode=useRef(null),mapRef=useRef(null),layerRef=useRef(layer)
 const applyLayer=(map,active)=>{
  if(!map?.getLayer('pfz-ring'))return
  const visible=(id,on)=>map.setLayoutProperty(id,'visibility',on?'visible':'none')
  ;['pfz-glow','pfz-ring'].forEach(id=>visible(id,active==='Fishing zones'))
  visible('bio-glow',active==='Biodiversity');visible('bio-points',active==='Biodiversity')
  visible('temperature-zones',active==='Temperature');visible('temperature-borders',active==='Temperature');visible('thermal-halo',active==='Temperature');visible('thermal-core',active==='Temperature')
  visible('incois-current-speed',active==='Currents');visible('current-lines',active==='Currents');visible('current-arrows',active==='Currents')
 }
 useEffect(()=>{
  if(mapRef.current)return
  const mapStyle={version:8,sources:{osm:{type:'raster',tiles:['https://tile.openstreetmap.org/{z}/{x}/{y}.png'],tileSize:256,attribution:'© OpenStreetMap contributors',maxzoom:19}},layers:[{id:'ocean-background',type:'background',paint:{'background-color':'#cceaf4'}},{id:'osm-basemap',type:'raster',source:'osm',paint:{'raster-saturation':-.38,'raster-contrast':.08,'raster-brightness-min':.2,'raster-brightness-max':.92}}]}
  const map=new maplibregl.Map({container:mapNode.current,style:mapStyle,center:[77,12],zoom:3.7,minZoom:2.6,maxZoom:12,attributionControl:true})
  mapRef.current=map
  requestAnimationFrame(()=>map.resize())
  const resizeObserver=new ResizeObserver(()=>map.resize())
  resizeObserver.observe(mapNode.current)
  map.addControl(new maplibregl.NavigationControl({showCompass:true}),'top-right')
  map.addControl(new maplibregl.ScaleControl({maxWidth:90,unit:'metric'}),'bottom-left')
  map.on('style.load',()=>{
   if(map.getSource('pfz'))return
   map.addSource('pfz',{type:'geojson',data:fishing})
   map.addLayer({id:'pfz-glow',type:'circle',source:'pfz',paint:{'circle-radius':['interpolate',['linear'],['zoom'],3,34,7,70],'circle-color':'#21f0d0','circle-opacity':.28,'circle-blur':.35}})
   map.addLayer({id:'pfz-ring',type:'circle',source:'pfz',paint:{'circle-radius':['interpolate',['linear'],['zoom'],3,12,7,22],'circle-color':'#08a799','circle-opacity':.9,'circle-stroke-color':'#c6fff6','circle-stroke-width':2.5}})
   map.addSource('bio',{type:'geojson',data:biodiversity})
   map.addLayer({id:'bio-glow',type:'circle',source:'bio',layout:{visibility:'none'},paint:{'circle-radius':28,'circle-color':'#ff5c48','circle-opacity':.25,'circle-blur':.45}})
   map.addLayer({id:'bio-points',type:'circle',source:'bio',layout:{visibility:'none'},paint:{'circle-radius':11,'circle-color':'#ee5f49','circle-stroke-color':'#fff0ec','circle-stroke-width':2.5}})
   map.addSource('temperature',{type:'geojson',data:temperatures})
   map.addLayer({id:'temperature-zones',type:'fill',source:'temperature',layout:{visibility:'none'},paint:{'fill-color':['step',['get','temp'],'#2c7bb6',27.5,'#60c4a5',28.5,'#fdae61',29.5,'#d7191c'],'fill-opacity':.62}})
   map.addLayer({id:'temperature-borders',type:'line',source:'temperature',layout:{visibility:'none'},paint:{'line-color':'#fff','line-width':1.3,'line-opacity':.8}})
   map.addSource('thermal-points',{type:'geojson',data:thermalPoints})
   map.addLayer({id:'thermal-halo',type:'circle',source:'thermal-points',layout:{visibility:'none'},paint:{'circle-radius':['interpolate',['linear'],['zoom'],3,65,7,130],'circle-color':['get','color'],'circle-opacity':.5,'circle-blur':.82}})
   map.addLayer({id:'thermal-core',type:'circle',source:'thermal-points',layout:{visibility:'none'},paint:{'circle-radius':['interpolate',['linear'],['zoom'],3,22,7,44],'circle-color':['get','color'],'circle-opacity':.38,'circle-blur':.48,'circle-stroke-color':'#ffffff','circle-stroke-width':1,'circle-stroke-opacity':.65}})
   map.addSource('currents',{type:'geojson',data:currents})
   map.addSource('incois-current-wms',{type:'raster',tiles:[incoisCurrentTile],tileSize:256,attribution:'Ocean current forecast © INCOIS, Ministry of Earth Sciences'})
   map.addLayer({id:'incois-current-speed',type:'raster',source:'incois-current-wms',layout:{visibility:'none'},paint:{'raster-opacity':.68,'raster-resampling':'linear','raster-fade-duration':250}})
   map.addLayer({id:'current-lines',type:'line',source:'currents',layout:{visibility:'none'},paint:{'line-color':['interpolate',['linear'],['get','speed'],0,'#d9fffb',.5,'#55e6d7',1.5,'#ffe45d',2.5,'#ff6b4a'],'line-width':2.2,'line-opacity':.9}})
   const arrow=document.createElement('canvas');arrow.width=32;arrow.height=32;const ctx=arrow.getContext('2d');ctx.strokeStyle='#d9fffb';ctx.lineWidth=4;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(8,7);ctx.lineTo(22,16);ctx.lineTo(8,25);ctx.stroke();map.addImage('current-arrow',ctx.getImageData(0,0,32,32),{pixelRatio:2})
   map.addLayer({id:'current-arrows',type:'symbol',source:'currents',layout:{visibility:'none','symbol-placement':'line','symbol-spacing':75,'icon-image':'current-arrow','icon-size':.8,'icon-allow-overlap':true,'icon-rotation-alignment':'map'}})
   fetch(incoisVectorJson).then(response=>{if(!response.ok)throw new Error('INCOIS vector response failed');return response.json()}).then(grid=>{map.getSource('currents')?.setData(vectorGridToGeoJSON(grid))}).catch(error=>console.warn('Using fallback current vectors:',error.message))
   const popup=(e,isFish)=>{const p=e.features[0].properties;new maplibregl.Popup({offset:16,className:'ocean-popup'}).setLngLat(e.features[0].geometry.coordinates).setHTML(isFish?`<small>HIGH PROBABILITY ZONE</small><b>${p.id} · ${p.name}</b><span>${p.species} · ${p.confidence}% confidence</span><em>Sea state: ${p.state}</em>`:`<small>BIODIVERSITY SIGNAL</small><b>${p.name}</b><span>${p.detail}</span>`).addTo(map)}
   map.on('click','pfz-ring',e=>popup(e,true));map.on('click','bio-points',e=>popup(e,false))
   const pfzMarkers=fishing.features.map(feature=>{const el=document.createElement('button');el.className='pfz-marker-label';el.innerHTML=`<b>${feature.properties.id}</b><span>${feature.properties.confidence}%</span>`;el.addEventListener('click',()=>new maplibregl.Popup({offset:20,className:'ocean-popup'}).setLngLat(feature.geometry.coordinates).setHTML(`<small>HIGH PROBABILITY ZONE</small><b>${feature.properties.id} · ${feature.properties.name}</b><span>${feature.properties.species} · ${feature.properties.confidence}% confidence</span><em>Sea state: ${feature.properties.state}</em>`).addTo(map));return new maplibregl.Marker({element:el,anchor:'bottom',offset:[0,-13]}).setLngLat(feature.geometry.coordinates).addTo(map)})
   map.__pfzMarkers=pfzMarkers
   const thermalMarkers=thermalPoints.features.map(feature=>{const el=document.createElement('div');el.className='thermal-marker';el.style.setProperty('--thermal',feature.properties.color);el.innerHTML=`<b>${feature.properties.temp}°C</b><span>THERMAL</span>`;return new maplibregl.Marker({element:el,anchor:'center'}).setLngLat(feature.geometry.coordinates).addTo(map)})
   map.__thermalMarkers=thermalMarkers;thermalMarkers.forEach(marker=>marker.getElement().style.display='none')
   const bioIcons=['🪸','🐋','🐢'];const bioMarkers=biodiversity.features.map((feature,index)=>{const el=document.createElement('button');el.className='species-marker';el.textContent=bioIcons[index];el.title=feature.properties.name;el.addEventListener('click',()=>new maplibregl.Popup({offset:18,className:'ocean-popup'}).setLngLat(feature.geometry.coordinates).setHTML(`<small>BIODIVERSITY SIGHTING</small><b>${feature.properties.name}</b><span>${feature.properties.detail}</span>`).addTo(map));return new maplibregl.Marker({element:el,anchor:'center'}).setLngLat(feature.geometry.coordinates).addTo(map)})
   map.__bioMarkers=bioMarkers;bioMarkers.forEach(marker=>marker.getElement().style.display='none')
   map.on('click','temperature-zones',e=>{const p=e.features[0].properties;new maplibregl.Popup({offset:8,className:'ocean-popup'}).setLngLat(e.lngLat).setHTML(`<small>SEA SURFACE TEMPERATURE</small><b>${p.temp}°C · ${p.band}</b><span>Satellite composite · latest observation</span>`).addTo(map)})
   ;['pfz-ring','bio-points','temperature-zones'].forEach(id=>{map.on('mouseenter',id,()=>map.getCanvas().style.cursor='pointer');map.on('mouseleave',id,()=>map.getCanvas().style.cursor='')})
   applyLayer(map,layerRef.current)
  })
  return()=>{resizeObserver.disconnect();map.remove();mapRef.current=null}
 },[])
 useEffect(()=>{layerRef.current=layer;applyLayer(mapRef.current,layer);mapRef.current?.__bioMarkers?.forEach(marker=>marker.getElement().style.display=layer==='Biodiversity'?'grid':'none');mapRef.current?.__pfzMarkers?.forEach(marker=>marker.getElement().style.display=layer==='Fishing zones'?'flex':'none');mapRef.current?.__thermalMarkers?.forEach(marker=>marker.getElement().style.display=layer==='Temperature'?'flex':'none')},[layer])
 const fullscreen=()=>mapNode.current?.parentElement?.requestFullscreen?.()
 return <section className="panel map-panel"><header><div><small>LIVE GEOSPATIAL MONITORING</small><h3>Ocean Intelligence Map</h3></div><div className="layers">{['Fishing zones','Biodiversity','Temperature','Currents'].map(x=><button key={x} className={layer===x?'active':''} onClick={()=>setLayer(x)}>{x}</button>)}</div></header><div className="map-stage"><div className="real-map" ref={mapNode}/><div className={`layer-legend legend-${layer.toLowerCase().replace(' ','-')}`}>{layer==='Fishing zones'&&<><b>Potential Fishing Zones</b><span><i className="pfz-dot"/> High-confidence PFZ</span><small>Click a zone for species and sea state</small></>}{layer==='Biodiversity'&&<><b>Biodiversity observations</b><span>🪸 Coral · 🐋 Whale · 🐢 Turtle</span><small>Click a species marker for details</small></>}{layer==='Temperature'&&<><b>Sea surface temperature</b><span className="temp-scale"><i/><i/><i/><i/></span><small>Cool 26°C — Hot 31°C</small></>}{layer==='Currents'&&<><b>INCOIS Surface Currents</b><span className="incois-scale"><i/></span><small>Speed: 0–2 m/s · Forecast 20 Aug, 13:00 IST</small><span className="current-key">━━━ ❯ <em>direction</em></span></>}</div></div><footer><span>● MAPLIBRE · INCOIS OSF · GEOJSON</span><b>{layer==='Currents'?'Official INCOIS forecast':'Updated 2 minutes ago'}</b><button onClick={fullscreen}><Maximize2/> Open full map</button></footer></section>
}
