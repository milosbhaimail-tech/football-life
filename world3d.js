/* Football Life: original lightweight 3D scene, Three.js r160. */
(function(){
"use strict";
const React=window.React, h=React.createElement;
class FootballScene3D extends React.Component {
 constructor(props){super(props);this.state={status:"loading"};this.host=React.createRef();this.dead=false;}
 componentDidMount(){this.dead=false;this.load();}
 async load(){
   try{
     const T=await import("https://cdn.jsdelivr.net/npm/three@0.160.1/build/three.module.js");
     if(this.dead)return;
     this.T=T;this.renderer=new T.WebGLRenderer({antialias:true,powerPreference:"high-performance"});
     this.renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.5));
     this.renderer.outputColorSpace=T.SRGBColorSpace;
     this.renderer.domElement.style.touchAction="none";
     this.renderer.domElement.setAttribute("aria-label","Mondo 3D interattivo");
     this.host.current.appendChild(this.renderer.domElement);
     this.camera=new T.OrthographicCamera(-4,4,4,-4,.1,100);
     this.ray=new T.Raycaster();this.plane=new T.Plane(new T.Vector3(0,1,0),0);
     this.pointer=e=>this.pick(e);this.lost=e=>{e.preventDefault();this.fail();};
     this.renderer.domElement.addEventListener("pointerup",this.pointer);
     this.renderer.domElement.addEventListener("webglcontextlost",this.lost);
     this.build();this.setState({status:"ready"});
     this.frame=requestAnimationFrame(t=>this.tick(t));
   }catch(e){this.fail();}
 }
 fail(){if(this.dead)return;this.cleanup();this.setState({status:"error"});}
 cleanup(){
   cancelAnimationFrame(this.frame);this.disposeScene();
   if(this.renderer){const el=this.renderer.domElement;el.removeEventListener("pointerup",this.pointer);el.removeEventListener("webglcontextlost",this.lost);this.renderer.dispose();el.remove();this.renderer=null;}
 }
 componentWillUnmount(){this.dead=true;this.cleanup();}
 disposeScene(){
   if(!this.scene)return;const gs=new Set(),ms=new Set(),ts=new Set();
   this.scene.traverse(o=>{if(o.geometry)gs.add(o.geometry);if(o.material){for(const m of (Array.isArray(o.material)?o.material:[o.material])){ms.add(m);if(m.map)ts.add(m.map);}}});
   gs.forEach(g=>g.dispose());ms.forEach(m=>m.dispose());ts.forEach(t=>t.dispose());this.scene=null;
 }
 material(c){if(!this.mats.has(c))this.mats.set(c,new this.T.MeshStandardMaterial({color:c,roughness:.88}));return this.mats.get(c);}
 shape(parent,geo,c,x,y,z,target){const o=new this.T.Mesh(geo,this.material(c));o.position.set(x,y,z);parent.add(o);if(target){o.userData.target=target;this.hits.push(o);}return o;}
 box(parent,x,y,z,w,h,d,c,target){return this.shape(parent,new this.T.BoxGeometry(w,h,d),c,x,y,z,target);}
 ball(parent,x,y,z,r,c,target){return this.shape(parent,new this.T.SphereGeometry(r,12,8),c,x,y,z,target);}
 cyl(parent,x,y,z,r,height,c,target){return this.shape(parent,new this.T.CylinderGeometry(r,r,height,12),c,x,y,z,target);}
 tag(parent,txt,x,y,z,scale=.85){
   const T=this.T,canvas=document.createElement("canvas");canvas.width=256;canvas.height=64;
   const ctx=canvas.getContext("2d");ctx.fillStyle="rgba(20,37,43,.86)";ctx.fillRect(0,4,256,56);
   ctx.font="bold 26px system-ui";ctx.textAlign="center";ctx.textBaseline="middle";ctx.fillStyle="#fff5df";ctx.fillText(txt,128,32,246);
   const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;
   const sp=new T.Sprite(new T.SpriteMaterial({map:tex,transparent:true,depthTest:false}));
   sp.position.set(x,y,z);sp.scale.set(scale,scale/4,1);parent.add(sp);return sp;
 }
 tree(x,z){const g=new this.T.Group();g.position.set(x,0,z);this.scene.add(g);this.cyl(g,0,.2,0,.045,.4,"#826445");this.ball(g,0,.51,0,.23,"#4e8b52");this.ball(g,.12,.43,.04,.16,"#70a75d");}
 person(color,skin,target,hero){
   const T=this.T,g=new T.Group();this.scene.add(g);
   const shadow=new T.Mesh(new T.CircleGeometry(.17,16),new T.MeshBasicMaterial({color:"#293a34",transparent:true,opacity:.23,depthWrite:false}));shadow.rotation.x=-Math.PI/2;shadow.position.y=.016;g.add(shadow);
   const model=new T.Group();g.add(model);
   this.box(model,0,.38,0,.23,.27,.15,color,target);this.box(model,0,.24,0,.18,.11,.14,"#384657",target);
   this.ball(model,0,.59,0,.105,skin,target);const hair=this.ball(model,0,.645,-.016,.103,"#4a352c");hair.scale.set(1,.62,1);
   for(const x of [-.034,.034])this.ball(model,x,.602,.093,.009,"#303335");
   const limbs=[];
   for(const x of [-1,1]){
     const leg=new T.Group();leg.position.set(x*.054,.22,0);model.add(leg);
     this.box(leg,0,-.105,0,.085,.21,.085,"#43586f",target);this.box(leg,0,-.201,.025,.095,.055,.15,"#2d333b");
     const arm=new T.Group();arm.position.set(x*.144,.48,0);model.add(arm);this.box(arm,0,-.095,0,.065,.19,.075,skin,target);
     limbs.push({leg,arm,sign:x});
   }
   if(hero){const marker=this.shape(g,new T.OctahedronGeometry(.11),"#7cd764",0,.91,0);marker.scale.y=1.5;g.userData.marker=marker;}
   g.userData.model=model;g.userData.limbs=limbs;return g;
 }
 vehicle(color,target){
   const T=this.T,g=new T.Group();this.scene.add(g);this.box(g,0,.11,0,.32,.16,.53,color,target);
   this.box(g,0,.23,-.025,.27,.13,.29,"#7594a2",target);
   for(const x of [-.16,.16])for(const z of [-.17,.17]){const w=this.cyl(g,x,.07,z,.066,.055,"#303139");w.rotation.z=Math.PI/2;}
   for(const x of [-.1,.1])this.box(g,x,.13,.27,.07,.045,.015,"#fff0bd");return g;
 }
 keyOf(s){return (s.life.inside?"in:"+s.location+":"+s.life.furniture.join(","):"out")+":"+(s.life.car?.id||"")+":"+(s.life.car?.color||"")+":"+s.npcs.length;}
 build(){
   this.disposeScene();const T=this.T,{s,places,position}=this.props,l=s.life;this.key=this.keyOf(s);this.mats=new Map();this.hits=[];
   this.scene=new T.Scene();this.scene.background=new T.Color(l.inside?"#b5cdcc":"#9bc7ce");
   this.scene.add(new T.HemisphereLight("#fff8e6","#667b83",2.0));
   this.sun=new T.DirectionalLight("#fff0d6",2.1);this.sun.position.set(-7,13,9);this.scene.add(this.sun);
   if(l.inside)this.room(this.props.objects);else this.city(places);
   this.player=this.person("#287eae","#e5b68f",null,true);
   this.carActor=this.vehicle(l.car?.color||"#e4ba70",null);this.carActor.visible=false;
   this.parked=this.vehicle(l.car?.color||"#e4ba70",{kind:"car"});this.parked.visible=false;
   this.people=s.npcs.map((n,i)=>this.person(["#7891c8","#6b9f82","#d88387","#b48ed2","#e1b45c"][i%5],["#ddb18f","#bc8967","#e8c1a0","#91684d"][i%4],{kind:"npc",id:n.id},false));
   this.people.forEach((g,i)=>this.tag(g,s.npcs[i].name,0,.86,0,.55));
   this.player.position.set(position.x,0,position.y);this.carActor.position.copy(this.player.position);this.focus=new T.Vector3(position.x,0,position.y);this.snapNPC=true;this.last=0;this.lastDraw=0;
 }
 city(places){
   const T=this.T;this.box(this.scene,8.5,-.11,8.5,18,.2,18,"#7da56a");
   for(const x of [4,9,13]){this.box(this.scene,x,.012,8.5,.9,.025,18,"#576267");for(let z=0;z<18;z++)this.box(this.scene,x,.032,z,.025,.008,.38,"#e1d9b8");}
   for(const z of [3,8,12,16]){this.box(this.scene,8.5,.018,z,18,.025,.9,"#576267");for(let x=0;x<18;x++)this.box(this.scene,x,.037,z,.38,.008,.025,"#e1d9b8");}
   for(const p of places){if(p.id==="street")continue;const x=p.x,z=p.y,target={kind:"place",id:p.id};
     if(p.id==="pitch"){
       this.box(this.scene,x,.03,z,.96,.04,.96,"#3b9753",target);
       for(const k of [-.43,.43]){this.box(this.scene,x+k,.056,z,.017,.009,.87,"#fff8df");this.box(this.scene,x,.056,z+k,.87,.009,.017,"#fff8df");}
       this.box(this.scene,x,.06,z,.87,.01,.015,"#fff8df");
       for(const k of [-.45,.45]){this.box(this.scene,x,.16,z+k,.31,.025,.025,"#fff");for(const side of [-.15,.15])this.box(this.scene,x+side,.105,z+k,.02,.17,.02,"#fff");}
       this.tag(this.scene,p.name,x,.48,z,1.02);
     }else if(["park","plaza"].includes(p.id)){
       this.box(this.scene,x,.035,z,.94,.06,.94,p.id==="park"?"#86b179":"#c3b9a2",target);
       this.tree(x-.29,z-.28);this.tree(x+.25,z-.25);this.box(this.scene,x,.12,z+.22,.45,.12,.13,"#936745",target);this.tag(this.scene,p.name,x,.76,z,.78);
     }else{
       const height=["apartment","villa","cinema","school"].includes(p.id)?1.05:.68,baseZ=z-.18;
       this.box(this.scene,x,.025,z,.92,.05,.92,"#c8c0aa",target);
       this.box(this.scene,x,height/2,baseZ,.76,height,.54,p.color||"#c6a889",target);
       if(["home","villa","apartment"].includes(p.id)){
         const roof=this.shape(this.scene,new T.ConeGeometry(.54,.30,4),"#945743",x,height+.12,baseZ,target);roof.rotation.y=Math.PI/4;roof.scale.z=.75;
       }else this.box(this.scene,x,height+.035,baseZ,.82,.08,.60,"#d7c8ae",target);
       this.box(this.scene,x,.16,z+.098,.15,.32,.018,"#5e493a",target);
       for(const dx of [-.23,.23]){this.box(this.scene,x+dx,height*.60,z+.10,.16,.18,.02,"#b9dbe2",target);this.box(this.scene,x+dx,height*.60,z+.115,.018,.18,.008,"#f3e5cd");}
       if(height>1)for(const dx of [-.23,0,.23])this.box(this.scene,x+dx,height*.87,z+.11,.15,.14,.02,"#a9ccd6",target);
       this.tag(this.scene,p.name,x,height+.38,z,.98);
     }
   }
   for(let x=0;x<18;x++)for(let z=0;z<18;z++)if((x*13+z*7)%29===0&&![4,9,13].includes(x)&&![3,8,12,16].includes(z)&&!places.some(p=>Math.abs(p.x-x)+Math.abs(p.y-z)<=1))this.tree(x,z);
 }
 room(objects){
   this.box(this.scene,3,-.08,2.5,7,.16,6,"#cfb28d");
   for(let x=0;x<7;x++)for(let z=0;z<6;z++)this.box(this.scene,x,.008,z,.985,.025,.985,(x+z)%2?"#d5bb98":"#dfc5a1");
   this.box(this.scene,3,.65,-.52,7.1,1.3,.09,"#f0e5d7");this.box(this.scene,-.52,.65,2.5,.09,1.3,6.1,"#e0e5dc");
   for(const x of [1,4,5.4]){this.box(this.scene,x,.81,-.46,.78,.62,.035,"#b0d7dc");this.box(this.scene,x,.81,-.435,.035,.62,.04,"#fff0db");this.box(this.scene,x,.81,-.435,.78,.035,.04,"#fff0db");}
   for(const o of objects){const x=o.x,z=o.y,t={kind:"object",id:o.id};
     if(o.kind==="door"){this.box(this.scene,x,.026,z,.88,.04,.65,"#a6b69b",t);this.tag(this.scene,"USCITA",x,.25,z,.7);continue;}
     if(o.kind==="bed"){
       this.box(this.scene,x,.13,z,.83,.26,.92,"#8e624e",t);this.box(this.scene,x,.31,z,.78,.12,.87,"#f0eee3",t);this.box(this.scene,x,.39,z+.12,.78,.09,.63,"#7fa6b6",t);this.box(this.scene,x,.41,z-.31,.58,.13,.22,"#fff9e7",t);
     }else if(o.kind==="fridge"){
       this.box(this.scene,x,.53,z,.72,1.06,.70,"#e9ede9",t);this.box(this.scene,x,.63,z+.36,.055,.27,.04,"#778387",t);this.box(this.scene,x,.34,z+.36,.68,.025,.02,"#b3c0c3");
     }else if(o.kind==="sofa"){
       this.box(this.scene,x,.23,z,.90,.30,.68,"#739b93",t);this.box(this.scene,x,.50,z-.25,.90,.38,.18,"#739b93",t);
       for(const k of [-.41,.41])this.box(this.scene,x+k,.37,z,.11,.25,.68,"#63887d",t);
       for(const k of [-.2,.2])this.box(this.scene,x+k,.39,z,.36,.09,.47,"#9cb7a9",t);
     }else if(o.kind==="tv"){
       this.box(this.scene,x,.18,z,.86,.36,.47,"#a88a6d",t);this.box(this.scene,x,.64,z,.83,.47,.09,"#28343f",t);this.box(this.scene,x,.64,z+.052,.73,.37,.012,"#8eb6cb",t);
     }else if(o.kind==="table"||o.kind==="desk"){
       this.box(this.scene,x,.54,z,.83,.09,.72,"#b48b62",t);
       for(const dx of [-.32,.32])for(const dz of [-.26,.26])this.box(this.scene,x+dx,.26,z+dz,.06,.52,.06,"#785d4a",t);
       if(o.kind==="table"){for(const dx of [-.20,.20]){this.cyl(this.scene,x+dx,.60,z,.11,.025,"#f5f0e7",t);this.cyl(this.scene,x+dx,.66,z+.18,.037,.11,"#94b4c0",t);}}
       else{this.box(this.scene,x,.59,z,.33,.06,.25,"#537382",t);this.box(this.scene,x,.74,z-.12,.33,.27,.04,"#40535b",t);}
     }else if(o.kind==="car"){const g=this.vehicle("#6d94bb",t);g.position.set(x,0,z);g.scale.set(1.5,1.5,1.5);}
     else if(o.kind==="shelf"){
       this.box(this.scene,x,.45,z,.84,.9,.57,"#ad906c",t);
       for(const y of [.23,.52,.8])for(let i=0;i<3;i++)this.box(this.scene,x+(i-1)*.23,y,z+.27,.14,.13,.09,["#d38b64","#87a96d","#dbbd73"][i],t);
     }else{
       this.box(this.scene,x,.29,z,.90,.58,.75,"#dfddd2",t);this.box(this.scene,x,.62,z,.94,.08,.79,"#9aada9",t);
       for(const dx of [-.22,.22])this.box(this.scene,x+dx,.29,z+.39,.05,.035,.03,"#79867d",t);
     }
     this.tag(this.scene,o.label,x,o.kind==="fridge"?1.25:.98,z,.75);
   }
 }
 pick(e){
   if(!this.renderer||!this.scene||this.props.u.match||this.props.u.sheet||e.button>0)return;
   const T=this.T,r=this.renderer.domElement.getBoundingClientRect();if(!r.width||!r.height)return;
   this.ray.setFromCamera(new T.Vector2((e.clientX-r.left)/r.width*2-1,-((e.clientY-r.top)/r.height)*2+1),this.camera);
   const hit=this.ray.intersectObjects(this.hits.filter(o=>{let p=o;while(p){if(!p.visible)return false;p=p.parent;}return true;}),false)[0];
   if(hit){this.props.onTarget(hit.object.userData.target);return;}
   const v=new T.Vector3();if(this.ray.ray.intersectPlane(this.plane,v))this.props.onPoint(Math.round(v.x),Math.round(v.z));
 }
 tick(t){
   if(this.dead||!this.renderer)return;this.frame=requestAnimationFrame(q=>this.tick(q));if(t-this.lastDraw<30)return;this.lastDraw=t;
   try{
     const {s,u,places,position}=this.props,T=this.T,l=s.life;
     if(this.keyOf(s)!==this.key)this.build();
     const dt=Math.min(.09,(t-(this.last||t))/1000);this.last=t;
     const target=new T.Vector3(position.x,0,position.y+(l.inside?0:.20)),d=this.player.position.distanceTo(target);
     if(d>.015){const dx=target.x-this.player.position.x,dz=target.z-this.player.position.z;this.player.userData.model.rotation.y=Math.atan2(dx,dz);this.player.position.lerp(target,1-Math.exp(-dt*13));}
     else this.player.position.copy(target);
     for(const k of this.player.userData.limbs){k.leg.rotation.x=d>.025?Math.sin(t*.022)*.65*k.sign:0;k.arm.rotation.x=-k.leg.rotation.x*.75;}
     if(this.player.userData.marker){this.player.userData.marker.rotation.y=t*.002;this.player.userData.marker.position.y=.94+Math.sin(t*.005)*.025;}
     this.player.visible=l.travel!=="vehicle"||l.inside;this.carActor.visible=!this.player.visible;this.carActor.position.copy(this.player.position);this.carActor.rotation.y=this.player.userData.model.rotation.y;
     this.parked.visible=!!l.car&&!l.inside&&l.travel==="walk";if(this.parked.visible)this.parked.position.set(l.car.x+.20,0,l.car.y+.2);
     for(const [i,n] of s.npcs.entries()){
       const g=this.people[i],q=places.find(a=>a.id===n.location);if(!g)continue;
       g.visible=l.inside?n.location===s.location:!!q&&q.id!=="street";if(!g.visible)continue;
       let x,z;if(l.inside){const pos=[[2,2],[4,3],[2,4],[5,4],[1,4],[6,4],[2,3],[4,4],[0,4],[6,3]];[x,z]=pos[i%pos.length];}else{x=q.x+(i%3-1)*.23;z=q.y+.33+(i%2)*.10;}
       const np=new T.Vector3(x,0,z),dist=g.position.distanceTo(np);
       if(this.snapNPC||dist>5)g.position.copy(np);else g.position.lerp(np,1-Math.exp(-dt*4));
       for(const k of g.userData.limbs)k.leg.rotation.x=dist>.02&&!this.snapNPC?Math.sin(t*.019)*.4*k.sign:0;
     }this.snapNPC=false;
     const full=u.mapView==="full"&&!l.inside,center=full?new T.Vector3(8.5,0,8.5):this.player.position;
     this.focus.lerp(center,1-Math.exp(-dt*9));const angle=(u.camAngle||0)*Math.PI/2+.75,zoom=Math.max(.7,Math.min(1.9,u.camZoom||1));
     const w=Math.max(1,this.host.current.clientWidth),hgt=Math.max(1,this.host.current.clientHeight);
     if(this.width!==w||this.height!==hgt){this.width=w;this.height=hgt;this.renderer.setSize(w,hgt,false);}
     const span=(full?17:l.inside?3.5:3.1)/zoom,aspect=w/hgt;
     this.camera.left=-span*aspect;this.camera.right=span*aspect;this.camera.top=span;this.camera.bottom=-span;
     this.camera.position.set(this.focus.x+Math.sin(angle)*13,12,this.focus.z+Math.cos(angle)*13);
     this.camera.lookAt(this.focus.x,l.inside?.35:.25,this.focus.z);this.camera.updateProjectionMatrix();
     this.sun.intensity=s.hour<7||s.hour>=20?1.0:2.1;this.renderer.render(this.scene,this.camera);
   }catch(e){this.fail();}
 }
 render(){
   return h("div",{className:"three-wrap"},
     h("div",{className:"three-host",ref:this.host,style:{display:this.state.status==="error"?"none":"block"}}),
     this.state.status==="loading"&&h("div",{className:"scene-message"},"Caricamento della città 3D…"),
     this.state.status==="error"&&h("div",{className:"fallback-view"},h("p",{className:"scene-message"},"Grafica 3D non disponibile. Visuale 2.5D attiva."),this.props.fallback));
 }
}
window.FootballScene3D=FootballScene3D;
})();