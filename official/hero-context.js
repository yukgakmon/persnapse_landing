(() => {
  const scene = document.querySelector(".context-scene");
  if (!scene || !("ResizeObserver" in window) || !("IntersectionObserver" in window)) return;

  const showcase = scene.closest(".hero-showcase");
  const sky = showcase.querySelector(".context-constellation");
  const skyContext = sky.getContext("2d");
  const canvas = scene.querySelector(".context-network");
  const context = canvas.getContext("2d");
  if (!context || !skyContext) return;

  const card = scene.querySelector(".context-card");
  const nodes = Array.from(scene.querySelectorAll(".context-node"));
  const mapLayer = scene.querySelector(".context-map-layer");
  const mapBack = scene.querySelector(".context-map-back");
  const hint = scene.parentElement.querySelector(".context-hint");
  const people = [];
  const customerIndices = new Map();
  const personByIndex = new Map();
  const customers = {
    park: { name:"박 고객님", phone:"1234", job:"자영업", relation:"김 고객님 소개", consult:"보험 서류 확인", life:"카페 오픈", contract:"자동차보험", countdown:"D-30", month:"12월", date:"1", day:"화요일", promise:"다시 연락", x:.48, y:.43 },
    kim: { name:"김 고객님", phone:"5678", job:"회사원", relation:"박 고객님을 소개", consult:"자녀 보장 상담", life:"둘째 출산", contract:"건강보험", countdown:"D-14", month:"12월", date:"3", day:"목요일", promise:"자료 전달", x:.22, y:.24 },
    lee: { name:"이 고객님", phone:"9012", job:"프리랜서", relation:"최 고객님 가족", consult:"보험료 점검", life:"이사 준비", contract:"운전자보험", countdown:"D-21", month:"12월", date:"5", day:"토요일", promise:"방문 상담", x:.77, y:.27 },
    choi: { name:"최 고객님", phone:"3456", job:"회사원", relation:"이 고객님 가족", consult:"실손 보장 문의", life:"최근 이직", contract:"실손보험", countdown:"D-7", month:"12월", date:"8", day:"화요일", promise:"안부 연락", x:.70, y:.73 }
  };
  let mode = "map";
  let selected = null;
  let mapStartedAt = null;
  let autoPreview = false;
  let selectedIndex = 0;
  let mapAvatarOffset = 12;
  let returnStartedAt = null;

  // Art-directed 3D neural sculpture: five asymmetric connected lobes.
  const graphPoints=[], graphEdges=[];
  let seed=312017;
  const random=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};
  const add=(x,y,z,root=false)=>{graphPoints.push({x,y,z,root,key:null});return graphPoints.length-1;};
  const link=(a,b,kind=0,bridge=false,bend=.10)=>{
    if(a===b||graphEdges.some(e=>e[0]===a&&e[1]===b||e[0]===b&&e[1]===a))return;
    const p=graphPoints[a],q=graphPoints[b];
    const dx=q.x-p.x,dy=q.y-p.y,dz=q.z-p.z;
    const sign=random()<.5?-1:1;
    graphEdges.push([a,b,kind,bridge,{
      x:(p.x+q.x)*.5-dy*bend*sign,
      y:(p.y+q.y)*.5+dx*bend*sign,
      z:(p.z+q.z)*.5+(random()-.5)*Math.hypot(dx,dy,dz)*bend
    }]);
  };
  const clusters=[
    {c:[-.03,-.025,.05],r:.55,n:8,id:"park"},
    {c:[-.58,.27,.39],r:.36,n:6,id:"kim"},
    {c:[-.43,-.34,-.47],r:.27,n:5,id:"lee"},
    {c:[.57,.25,.26],r:.34,n:6,id:"choi"},
    {c:[.48,-.31,-.52],r:.25,n:4,id:"han"}
  ];
  const roots=clusters.map(g=>add(...g.c,true));
  const tipsByCluster=[], forksByCluster=[], branchesByCluster=[];
  const names=["한","정","윤","장","임","오","서","신","권","황","안","송","배","강","조","문"];
  const samples=[
    {job:"회사원",consult:"자녀 보장 상담",life:"둘째 출산",contract:"건강보험",countdown:"D-14",promise:"자료 전달"},
    {job:"자영업",consult:"보험 서류 확인",life:"매장 이전",contract:"자동차보험",countdown:"D-30",promise:"다시 연락"},
    {job:"프리랜서",consult:"보장 내역 점검",life:"이사 준비",contract:"운전자보험",countdown:"D-21",promise:"방문 상담"},
    {job:"회사원",consult:"실손 보장 문의",life:"최근 이직",contract:"실손보험",countdown:"D-7",promise:"안부 연락"},
    {job:"자영업",consult:"가족 보장 검토",life:"새로운 사업",contract:"종합보험",countdown:"D-18",promise:"다시 연락"},
    {job:"회사원",consult:"갱신 시기 확인",life:"자녀 입학",contract:"자동차보험",countdown:"D-12",promise:"갱신 안내"},
    {job:"프리랜서",consult:"보장 범위 상담",life:"결혼 준비",contract:"건강보험",countdown:"D-28",promise:"자료 전달"},
    {job:"회사원",consult:"계약 내용 확인",life:"최근 이사",contract:"실손보험",countdown:"D-9",promise:"안부 연락"}
  ];
  function fictional(key,name,relation,i){
    const date=1+(i*3)%25;
    const weekday=["일","월","화","수","목","금","토"][new Date(2026,11,date).getDay()];
    customers[key]={...samples[i%samples.length],name:name+" 고객님",relation,phone:String(2100+i*137),month:"12월",date:String(date),day:weekday+"요일"};
  }
  fictional("han","한","이 고객님 소개",0);
  // Unequal branch budgets produce short tendrils, long fibers and
  // asymmetric forks while preserving the five-lobe silhouette.
  const branchBudgets=[
    [8,3,7,4,6,2,5,5],
    [7,3,5,7,4,4],
    [6,3,7,4,5],
    [6,8,3,5,4,4],
    [3,7,4,6]
  ];
  clusters.forEach((g,ci)=>{
    graphPoints[roots[ci]].key=g.id;
    const tips=[],forks=[],tipBranch=new Map(),branchRecords=[];
    const phase=random()*Math.PI*2;
    const budgets=branchBudgets[ci];
    for(let b=0;b<budgets.length;b++){
      const first=graphPoints.length, tipStart=tips.length;
      // Spread the primary dendrites around the volume, jittered and biased
      // toward different directions so they do not form radial symmetry.
      const height=Math.max(-.91,Math.min(.91,-.78+1.56*(b+.5)/budgets.length+(random()-.5)*.48));
      const az=phase+b*2.399963+(random()-.5)*.87;
      const h=Math.sqrt(1-height*height);
      const dir=[Math.cos(az)*h,height,Math.sin(az)*h];
      const side=[-Math.sin(az),0,Math.cos(az)];
      const up=[-Math.cos(az)*height,h,-Math.sin(az)*height];
      const r=g.r*(.68+random()*.65);
      const c=g.c;
      // Length bounds are in sculpture units (independent of screen size).
      // A new point also has to clear every already-grown point, not only
      // its parent. Try nearby growth directions before accepting it.
      const minLength=.073,maxLength=.245,minClearance=.064;
      function point(parent,distance,offset,vertical){
        const origin=graphPoints[parent];
        const desired=[
          c[0]+r*(dir[0]*distance+side[0]*offset+up[0]*vertical),
          c[1]+r*(dir[1]*distance+side[1]*offset+up[1]*vertical),
          c[2]+r*(dir[2]*distance+side[2]*offset+up[2]*vertical)
        ];
        let v=desired.map((n,i)=>n-[origin.x,origin.y,origin.z][i]);
        let length=Math.hypot(...v);
        const forward=v[0]*dir[0]+v[1]*dir[1]+v[2]*dir[2];
        if(forward<.018)v=v.map((n,i)=>n+dir[i]*(.035-forward));
        const mag=Math.hypot(...v)||1;
        const unit=v.map(n=>n/mag);
        length=Math.max(minLength,Math.min(maxLength,length));
        // Test a widening cone around the original direction. Keep the
        // first clean candidate so natural asymmetry isn't lost.
        let best=null,bestScore=-Infinity;
        for(let j=0;j<73;j++){
          const ring=j===0?0:Math.ceil(j/12);
          const angle=j*2.399963;
          const blend=ring*.15;
          const vec=unit.map((n,i)=>n+blend*(Math.cos(angle)*side[i]+Math.sin(angle)*up[i]));
          const norm=Math.hypot(...vec)||1;
          const len=Math.max(minLength,Math.min(maxLength,length+(ring?((j%3)-1)*.018:0)));
          const q=vec.map((n,i)=>[origin.x,origin.y,origin.z][i]+n/norm*len);
          let clearance=Infinity,projected=Infinity;
          for(let k=0;k<graphPoints.length;k++){
            if(k===parent)continue;
            const p=graphPoints[k],dx=q[0]-p.x,dy=q[1]-p.y,dz=q[2]-p.z;
            clearance=Math.min(clearance,Math.hypot(dx,dy,dz));
            // Also discourage collisions in the default three-quarter view.
            if(Math.abs(dz)<.18)projected=Math.min(projected,Math.hypot(dx*.990+dz*.139,dy));
          }
          const score=Math.min(clearance/minClearance,1.4)+Math.min(projected/.034,1.2)-ring*.015;
          if(score>bestScore){best=q;bestScore=score;}
          if(clearance>=minClearance&&projected>=.034){best=q;break;}
        }
        return add(...best);
      }
      const forkDistance=.25+random()*.31;
      const initialOffset=(random()-.5)*.17,initialVertical=(random()-.5)*.14;
      const fork=point(roots[ci],forkDistance,initialOffset,initialVertical);
      link(roots[ci],fork,0,false,.06+random()*.19);
      forks.push(fork);
      // Grow the remaining budget recursively: sometimes continue a single
      // filament, sometimes fork into unequal daughter branches.
      function grow(parent,budget,t,sideOffset,upOffset,end,depth,drift){
        if(budget<=0)return;
        const split=budget>=3&&(depth===0?random()<.82:random()<.60);
        const nextT=budget===1?end:t+(end-t)*(split?.25+random()*.17:Math.min(.65,(.85+random()*.34)/budget));
        const nextSide=sideOffset+drift*(nextT-t)*(.55+random()*.5)+(random()-.5)*.09;
        const nextUp=upOffset+(random()-.5)*.13;
        const next=point(parent,nextT,nextSide,nextUp);
        link(parent,next,budget===1&&random()<.14?1:0,false,.025+random()*.17);
        if(budget===1){tips.push(next);tipBranch.set(next,b);return;}
        if(split){
          const remaining=budget-1;
          const left=1+Math.floor(random()*(remaining-1));
          const right=remaining-left;
          const spread=.24+random()*.36;
          const shorter=Math.max(nextT+.10,end*(.75+random()*.20));
          grow(next,left,nextT,nextSide+spread*.22,nextUp+.065,end,depth+1,drift+spread);
          grow(next,right,nextT,nextSide-spread*.25,nextUp-.07,shorter,depth+1,drift-spread*(.66+random()*.55));
        }else{
          grow(next,budget-1,nextT,nextSide,nextUp,end,depth+1,drift+(random()-.5)*.22);
        }
      }
      grow(fork,budgets[b]-1,forkDistance,initialOffset,initialVertical,.88+random()*.28,0,(random()-.5)*.38);
      branchRecords.push({first,ids:Array.from({length:graphPoints.length-first},(_,j)=>first+j),tips:tips.slice(tipStart)});
    }
    // Small bridges between dendrite tips make them an interconnected mesh,
    // while leaving enough air between each of the five clusters.
    const near=[];
    for(let a=0;a<tips.length;a++)for(let b=a+1;b<tips.length;b++){
      if(tipBranch.get(tips[a])===tipBranch.get(tips[b]))continue;
      const p=graphPoints[tips[a]],q=graphPoints[tips[b]];
      near.push([tips[a],tips[b],Math.hypot(p.x-q.x,p.y-q.y,p.z-q.z)]);
    }
    near.sort((a,b)=>a[2]-b[2]);
    const used=new Set();
    for(const [a,b,distance] of near){
      if(used.has(a)||used.has(b)||distance>.28)continue;
      link(a,b,used.size===4?1:0,true,.10);used.add(a);used.add(b);
      if(used.size===6)break;
    }
    tipsByCluster.push(tips);forksByCluster.push(forks);branchesByCluster.push(branchRecords);
  });
  // Rehome pre-grown branches into the central lobe. Rigid rotation
  // preserves each branch's segment lengths and natural branching shape.
  // The donor lobes keep their other geometry unchanged.
  const vec=(p,q)=>[p.x-q.x,p.y-q.y,p.z-q.z];
  const vdot=(a,b)=>a.reduce((sum,v,i)=>sum+v*b[i],0);
  const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
  const unit=v=>{const n=Math.hypot(...v)||1;return v.map(x=>x/n);};
  const plus=(a,b)=>a.map((v,i)=>v+b[i]);
  const times=(a,t)=>a.map(v=>v*t);
  const center=graphPoints[roots[0]];
  function transplant(donor,branchId,preferred){
    const branch=branchesByCluster[donor][branchId], oldRoot=graphPoints[roots[donor]];
    const ids=new Set(branch.ids);
    const from=unit(vec(graphPoints[branch.first],oldRoot));
    const aim=unit(preferred),basis=unit(cross(aim,Math.abs(aim[2])>.8?[0,1,0]:[0,0,1]));
    const second=cross(aim,basis);
    const originals=branch.ids.map(i=>vec(graphPoints[i],oldRoot));
    const fixed=graphPoints.filter((p,i)=>!ids.has(i)&&i!==roots[0]);
    let best=null,bestScore=-Infinity;
    for(let attempt=0;attempt<460;attempt++){
      const ring=Math.floor(attempt/24),ang=attempt*2.399963;
      const target=unit(plus(aim,times(plus(times(basis,Math.cos(ang)),times(second,Math.sin(ang))),Math.min(1.65,ring*.11))));
      const axis=cross(from,target),cos=vdot(from,target);
      if(cos<-.999)continue;
      const twist=(attempt%24)*Math.PI/12;
      const rotate=v=>{
        const cv=cross(axis,v);
        const aligned=plus(plus(v,cv),times(cross(axis,cv),1/(1+cos)));
        return plus(plus(times(aligned,Math.cos(twist)),times(cross(target,aligned),Math.sin(twist))),times(target,vdot(target,aligned)*(1-Math.cos(twist))));
      };
      const place=v=>{const q=rotate(v);return {x:center.x+q[0],y:center.y+q[1],z:center.z+q[2]};};
      const placed=originals.map(place);
      let clearance=Infinity,projection=Infinity;
      for(const p of placed)for(const q of fixed){
        const dx=p.x-q.x,dy=p.y-q.y,dz=p.z-q.z;
        clearance=Math.min(clearance,Math.hypot(dx,dy,dz));
        if(Math.abs(dz)<.28)projection=Math.min(projection,Math.hypot(dx*.99+dz*.139,dy));
      }
      // Avoid aiming at a neighboring lobe, and favor visibly distinct
      // branches in the overview. Prefer candidates meeting the spacing bound.
      const targetBias=vdot(target,aim);
      const score=Math.min(clearance/.064,1.55)*2.7+Math.min(projection/.034,1.25)*.75+targetBias*.68;
      if(clearance>=.064&&score>bestScore){best={place,placed};bestScore=score;}
    }
    if(!best)return false;
    branch.ids.forEach((id,i)=>Object.assign(graphPoints[id],best.placed[i]));
    for(let i=graphEdges.length-1;i>=0;i--){
      const e=graphEdges[i],a=ids.has(e[0]),b=ids.has(e[1]);
      if(!a&&!b)continue;
      if(e[3]){graphEdges.splice(i,1);continue;}
      if(!a&&b)e[0]=roots[0];
      e[4]=best.place(vec(e[4],oldRoot));
    }
    tipsByCluster[donor]=tipsByCluster[donor].filter(i=>!ids.has(i));
    tipsByCluster[0].push(...branch.tips);
    return true;
  }
  transplant(1,2,[-.64,-.75,.26]);
  transplant(2,3,[.29,-.62,.72]);
  transplant(3,3,[.67,.65,.30]);

  // Compose the sculpture within a wide rectangular viewport, without
  // flattening the clusters or increasing their density. Move each lobe
  // as a rigid 3D structure so the grown branch lengths stay fixed.
  const composeYaw=24*Math.PI/180,composePitch=-24*Math.PI/180;
  const screenX=[Math.cos(composeYaw),0,Math.sin(composeYaw)];
  const screenY=[Math.sin(composeYaw)*Math.sin(composePitch),Math.cos(composePitch),-Math.cos(composeYaw)*Math.sin(composePitch)];
  const screenZ=cross(screenX,screenY);
  const descendants=graphPoints.map(()=>[]);
  for(const [a,b,kind,bridge] of graphEdges)if(!bridge)descendants[a].push(b);
  function shiftLobe(root,dx,dy){
    const members=new Set(),collect=i=>{members.add(i);descendants[i].forEach(collect);};
    collect(root);
    const fixed=graphPoints.filter((p,i)=>!members.has(i));
    let best=null,bestError=Infinity;
    // Prefer the exact desired position. Try nearby shifts if it clashes
    // with another lobe, preserving minimum node spacing throughout.
    for(let j=0;j<125;j++){
      const ring=j===0?0:Math.ceil(j/12),angle=j*2.399963;
      const x=dx+ring*.013*Math.cos(angle),y=dy+ring*.013*Math.sin(angle);
      const z=ring===0?0:((j%3)-1)*.025;
      const delta=plus(plus(times(screenX,x),times(screenY,y)),times(screenZ,z));
      let clearance=Infinity;
      for(const i of members){
        const p=graphPoints[i];
        for(const q of fixed)clearance=Math.min(clearance,Math.hypot(p.x+delta[0]-q.x,p.y+delta[1]-q.y,p.z+delta[2]-q.z));
      }
      const error=Math.hypot(x-dx,y-dy,z);
      if(clearance>=.064&&error<bestError){best=delta;bestError=error;if(error<1e-5)break;}
    }
    if(!best)return;
    const shift=p=>{p.x+=best[0];p.y+=best[1];p.z+=best[2];};
    for(const i of members)shift(graphPoints[i]);
    for(const e of graphEdges)if(members.has(e[0])&&members.has(e[1]))shift(e[4]);
  }
  shiftLobe(roots[1],-.16,-.31); // move Kim away from the bottom edge
  shiftLobe(roots[2],-.055,.025);
  shiftLobe(roots[3],.075,-.035);
  shiftLobe(roots[4],.13,.045);

  // Couple the new central offshoots to nearby tips without extra clutter.
  const centerPairs=[];
  for(let a=0;a<tipsByCluster[0].length;a++)for(let b=a+1;b<tipsByCluster[0].length;b++){
    const i=tipsByCluster[0][a],j=tipsByCluster[0][b];
    const d=Math.hypot(...vec(graphPoints[i],graphPoints[j]));
    if(d<.26&&d>.075&&!graphEdges.some(e=>e[0]===i&&e[1]===j||e[0]===j&&e[1]===i))centerPairs.push([i,j,d]);
  }
  centerPairs.sort((a,b)=>a[2]-b[2]);
  const coupled=new Set();
  for(const [a,b] of centerPairs){
    if(coupled.has(a)||coupled.has(b))continue;
    link(a,b,0,true,.09);coupled.add(a);coupled.add(b);
    if(coupled.size>=6)break;
  }
  // Long gentle fibers connect neighboring lobes through the volume.
  const nearest=(a,b)=>{
    const pairs=[];
    for(const i of tipsByCluster[a])for(const j of tipsByCluster[b]){
      const p=graphPoints[i],q=graphPoints[j];
      pairs.push([i,j,Math.hypot(p.x-q.x,p.y-q.y,p.z-q.z)]);
    }
    return pairs.sort((a,b)=>a[2]-b[2]);
  };
  [[0,1],[0,2],[0,3],[0,4],[1,2],[2,4],[3,4]].forEach(([a,b],i)=>{
    const pairs=nearest(a,b),[x,y]=pairs[0];link(x,y,i===5?1:0,true,.19);
    if(i<4){
      const other=pairs.find(([p,q])=>p!==x&&q!==y);
      if(other)link(other[0],other[1],0,true,.17);
    }
  });
  // Choose a composed overview independently of the navigable 3D space.
  // These angles minimized projected node collisions and line crossings
  // in a sweep of candidate views while keeping a recognizable silhouette.
  const OVERVIEW_YAW=24, OVERVIEW_PITCH=-24;
  const overviewProject=(p)=>{
    const y=OVERVIEW_YAW*Math.PI/180,x=OVERVIEW_PITCH*Math.PI/180;
    const rx=p.x*Math.cos(y)+p.z*Math.sin(y),rz=-p.x*Math.sin(y)+p.z*Math.cos(y);
    const ry=p.y*Math.cos(x)-rz*Math.sin(x),z=p.y*Math.sin(x)+rz*Math.cos(x);
    const k=1/(1-.245*z);
    return {x:rx*k,y:ry*k,d:Math.max(.06,Math.min(.98,.53+z*.79))};
  };
  // The line's control point is limited by the actual chord length.
  // Short fibers stay almost straight; long connectors may bend gently.
  function limitCurve(edge,control){
    const a=graphPoints[edge[0]],b=graphPoints[edge[1]],bridge=edge[3];
    const mid={x:(a.x+b.x)*.5,y:(a.y+b.y)*.5,z:(a.z+b.z)*.5};
    const v=vec(control,mid),length=Math.hypot(...vec(a,b));
    const cap=Math.min(bridge?.058:.024,length*(bridge?.083:.105));
    const ratio=Math.min(1,cap/(Math.hypot(...v)||1));
    let q={x:mid.x+v[0]*ratio,y:mid.y+v[1]*ratio,z:mid.z+v[2]*ratio};
    // Limit visible sag even where a strand is strongly foreshortened.
    const p=overviewProject(a),r=overviewProject(b),m=overviewProject(mid),t=overviewProject(q);
    const projectedCap=Math.max(.002,Math.hypot(r.x-p.x,r.y-p.y)*.12);
    const projectedOffset=Math.hypot(t.x-m.x,t.y-m.y);
    if(projectedOffset>projectedCap){
      const s=projectedCap/projectedOffset;
      q={x:mid.x+(q.x-mid.x)*s,y:mid.y+(q.y-mid.y)*s,z:mid.z+(q.z-mid.z)*s};
    }
    return q;
  }
  for(const e of graphEdges)e[4]=limitCurve(e,e[4]);
  // Gently route only problematic curves away from unrelated nodes and
  // crossings in the overview. Endpoints and topology stay exactly fixed.
  function refineOverviewCurves(){
    const points=graphPoints.map(overviewProject);
    const y=OVERVIEW_YAW*Math.PI/180,x=OVERVIEW_PITCH*Math.PI/180;
    const ux=[Math.cos(y),0,Math.sin(y)];
    const uy=[Math.sin(y)*Math.sin(x),Math.cos(x),-Math.cos(y)*Math.sin(x)];
    const orient=(a,b,c)=>(b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x);
    function path(edge,control=edge[4]){
      const [a,b]=edge,p=points[a],q=points[b],c=overviewProject(control);
      const arr=[];
      for(let j=0;j<=6;j++){
        const t=j/6,u=1-t;
        arr.push({x:u*u*p.x+2*u*t*c.x+t*t*q.x,y:u*u*p.y+2*u*t*c.y+t*t*q.y});
      }
      return {a,b,arr,d:(p.d+q.d)*.5,minX:Math.min(...arr.map(p=>p.x)),maxX:Math.max(...arr.map(p=>p.x)),minY:Math.min(...arr.map(p=>p.y)),maxY:Math.max(...arr.map(p=>p.y))};
    }
    const paths=graphEdges.map(e=>path(e));
    function distance(p,a,b){
      const dx=b.x-a.x,dy=b.y-a.y,t=Math.max(0,Math.min(1,((p.x-a.x)*dx+(p.y-a.y)*dy)/(dx*dx+dy*dy||1)));
      return Math.hypot(p.x-a.x-t*dx,p.y-a.y-t*dy);
    }
    function score(p,index){
      let cost=0;
      for(let i=0;i<points.length;i++){
        if(i===p.a||i===p.b)continue;
        const v=points[i],r=graphPoints[i].root?.061:graphPoints[i].key?.037:.025;
        if(v.x<p.minX-r||v.x>p.maxX+r||v.y<p.minY-r||v.y>p.maxY+r)continue;
        let d=Infinity;
        for(let k=1;k<p.arr.length;k++)d=Math.min(d,distance(v,p.arr[k-1],p.arr[k]));
        if(d<r)cost+=(1-d/r)*(.32+Math.min(v.d,p.d)*.68)*(graphPoints[i].root?3.6:1.4);
      }
      for(let j=0;j<paths.length;j++){
        if(j===index)continue;
        const q=paths[j];
        if(p.a===q.a||p.a===q.b||p.b===q.a||p.b===q.b||p.maxX<q.minX||q.maxX<p.minX||p.maxY<q.minY||q.maxY<p.minY)continue;
        let hit=false;
        for(let k=1;k<p.arr.length&&!hit;k++)for(let l=1;l<q.arr.length&&!hit;l++){
          const a=p.arr[k-1],b=p.arr[k],c=q.arr[l-1],d=q.arr[l];
          if(orient(a,b,c)*orient(a,b,d)<0&&orient(c,d,a)*orient(c,d,b)<0)hit=true;
        }
        if(hit)cost+=(.18+Math.min(p.d,q.d)*.82)*.44;
      }
      return cost;
    }
    for(let i=0;i<graphEdges.length;i++){
      const e=graphEdges[i],[a,b,kind,bridge,c]=e;
      const p=points[a],q=points[b],dx=q.x-p.x,dy=q.y-p.y,n=Math.hypot(dx,dy)||1;
      const nx=-dy/n,ny=dx/n;
      let best=c,bestPath=paths[i],bestScore=score(bestPath,i);
      if(bestScore<.18)continue;
      // Local filaments receive just a small curvature correction.
      const limit=bridge?.046:.016;
      for(const fraction of [-1,-.66,-.33,.33,.66,1]){
        const delta=limit*fraction;
        const v=limitCurve(e,{x:c.x+delta*(nx*ux[0]+ny*uy[0]),y:c.y+delta*(nx*ux[1]+ny*uy[1]),z:c.z+delta*(nx*ux[2]+ny*uy[2])});
        const pp=path(e,v),cost=score(pp,i)+Math.abs(delta)*3.2;
        if(cost<bestScore){best=v;bestPath=pp;bestScore=cost;}
      }
      e[4]=best;paths[i]=bestPath;
    }
  }
  refineOverviewCurves();

  // Carry each branch's visual weight from its descendants, rather than
  // drawing every connection at the same width. No coordinates are changed.
  const daughters=graphPoints.map(()=>[]);
  for(const [a,b,kind,bridge] of graphEdges)if(!bridge)daughters[a].push(b);
  const masses=graphPoints.map(()=>0);
  function branchMass(i){
    if(masses[i])return masses[i];
    return masses[i]=1+daughters[i].reduce((sum,child)=>sum+branchMass(child),0);
  }
  for(const edge of graphEdges){
    const [a,b,kind,bridge]=edge;
    const mass=branchMass(b);
    const start=bridge?.61:.44+.38*Math.sqrt(mass)+(graphPoints[a].root?.14:0);
    const end=bridge?.53:start*(daughters[b].length?.78:.56);
    edge.push(start,end);
  }
  // The signal paths follow the existing graph; never draw a new connection.
  const SIGNAL_SPEED=1.35;
  const signalNeighbors=graphPoints.map(()=>[]);
  const signalLengths=graphEdges.map(([a,b,kind,bridge,c],i)=>{
    const p=graphPoints[a],q=graphPoints[b];
    let length=0,last=p;
    for(let j=1;j<=12;j++){
      const t=j/12,u=1-t;
      const v={x:u*u*p.x+2*u*t*c.x+t*t*q.x,y:u*u*p.y+2*u*t*c.y+t*t*q.y,z:u*u*p.z+2*u*t*c.z+t*t*q.z};
      length+=Math.hypot(v.x-last.x,v.y-last.y,v.z-last.z);last=v;
    }
    signalNeighbors[a].push({to:b,index:i,reverse:false,length,weight:length*(kind?2.5:1)});
    signalNeighbors[b].push({to:a,index:i,reverse:true,length,weight:length*(kind?2.5:1)});
    return length;
  });
  function signalRoute(from,to){
    const n=graphPoints.length,dist=Array(n).fill(Infinity),visited=Array(n).fill(false),prev=Array(n).fill(null);
    dist[from]=0;
    for(let k=0;k<n;k++){
      let i=-1;
      for(let j=0;j<n;j++)if(!visited[j]&&(i<0||dist[j]<dist[i]))i=j;
      if(i<0||!Number.isFinite(dist[i])||i===to)break;
      visited[i]=true;
      for(const edge of signalNeighbors[i])if(dist[i]+edge.weight<dist[edge.to]){
        dist[edge.to]=dist[i]+edge.weight;prev[edge.to]={...edge,from:i};
      }
    }
    const path=[];
    for(let v=to;v!==from&&prev[v];v=prev[v].from)path.push(prev[v]);
    path.reverse();
    if(!path.length||path[0].from!==from)return null;
    let length=0;
    for(const edge of path){edge.start=length;length+=edge.length;edge.end=length;}
    return {path,length,duration:length/SIGNAL_SPEED};
  }
  const signalRoutes=[[1,0],[0,3],[2,0],[0,4],[3,4],[1,2],[4,0]].map(([a,b])=>signalRoute(roots[a],roots[b])).filter(Boolean);
  // Two quiet independent streams use staggered routes with a pause
  // between arrivals; no flashing or all-network illumination.
  const signalStreams=[
    {routes:[0,2,4,6],offset:0},
    {routes:[1,3,5],offset:-1.55}
  ];
  for(const stream of signalStreams){
    stream.routes=stream.routes.map(i=>signalRoutes[i]).filter(Boolean);
    stream.cycle=stream.routes.reduce((sum,r)=>sum+r.duration+.8,0);
  }

  // All twenty fictional customers have a usable detail view.
  let extra=0;
  clusters.forEach((g,ci)=>{
    const tips=tipsByCluster[ci];
    for(let k=0;k<3;k++){
      const index=tips[Math.floor((k+.3)*tips.length/3)];
      const key="contact-"+extra;
      fictional(key,names[extra+1],customers[g.id].name+" 소개",extra+1);
      graphPoints[index].key=key;extra++;
    }
  });
  mapLayer.querySelectorAll(".context-person").forEach(el=>el.remove());
  graphPoints.forEach((p,i)=>{
    if(!p.key)return;
    customerIndices.set(p.key,i);
    const person=document.createElement("button");
    person.type="button";person.className="context-person"+(p.root?" is-hub":" is-contact");
    person.dataset.customer=p.key;
    person.setAttribute("aria-label",customers[p.key].name);
    const avatar=document.createElement("span");avatar.className="context-person-avatar";avatar.setAttribute("aria-hidden","true");
    const label=document.createElement("span");label.textContent=customers[p.key].name;
    person.append(avatar,label);mapLayer.append(person);
    people.push(person);personByIndex.set(i,person);
  });
  const spatialLayout=graphPoints;
  const toolbar=mapLayer.querySelector(".context-map-controls");
  const zoomIn=toolbar.querySelector("[data-map-zoom-in]");
  const zoomOut=toolbar.querySelector("[data-map-zoom-out]");
  const resetView=toolbar.querySelector("[data-map-reset]");
  const panMode=toolbar.querySelector("[data-map-pan]");

  function setCustomer(key) {
    const data = customers[key];
    selected = key;
    selectedIndex = customerIndices.get(key);
    card.querySelector(".context-card-face > strong").textContent = data.name;
    const metas = card.querySelectorAll(".context-card-meta");
    metas[0].textContent = "010 · •••• · " + data.phone;
    metas[1].textContent = "직업 · " + data.job;
    card.querySelector(".context-card-relation").textContent = data.relation;
    scene.querySelector(".context-note-quote").textContent = data.consult;
    scene.querySelector(".context-node-life strong").textContent = data.life;
    scene.querySelector(".context-node-contract strong").textContent = data.contract;
    scene.querySelector(".context-countdown").textContent = data.countdown;
    scene.querySelector(".context-date-tile small").textContent = data.month;
    scene.querySelector(".context-date-tile b").textContent = data.date;
    const promise = scene.querySelector(".context-promise-row strong");
    promise.replaceChildren(document.createTextNode(data.day), document.createElement("br"), document.createTextNode(data.promise));
    scene.querySelector(".context-date-tile").setAttribute("aria-label", data.month + " " + data.date + "일");
    nodeHeights=nodes.map(node=>node.offsetHeight);
  }
  function setMapState(isMap) {
    scene.classList.toggle("is-map",isMap);
    mapLayer.inert = !isMap;
    mapLayer.setAttribute("aria-hidden",String(!isMap));
    card.setAttribute("aria-hidden",String(isMap));
    nodes.forEach(node=>node.setAttribute("aria-hidden", String(isMap)));
    mapBack.hidden = isMap;
    scene.tabIndex = 0;
    hint.textContent = isMap ? "드래그해 회전하고, 버튼으로 이동하거나 확대해 보세요." : "↔ 눌러 드래그하거나 방향키로 돌려보세요";
  }
  function openCustomer(key, manual) {
    if (mode !== "map") return;
    autoPreview = false;
    setCustomer(key);
    mapView={yaw,pitch,zoom,panX,panY};
    mode = "detail";
    stopSignals();
    startedAt = performance.now();

    resetRotation();
    card.style.opacity = 0;
    nodes.forEach(node=>{node.style.opacity=0;});
    setMapState(false);
    scene.classList.add("is-flying");
    if (manual) mapBack.focus({preventScroll:true});
    if (visible && !frame) frame = requestAnimationFrame(draw);
  }
  function openMap() {
    if (mode !== "detail") return;
    mode = "returning";
    autoPreview = false;
    returnStartedAt = performance.now();
    scene.classList.add("is-flying");
    mapBack.disabled = true;
    resetRotation();
    if (visible && !frame) frame = requestAnimationFrame(draw);
  }
  function finishReturn() {
    mode = "map";
    mapStartedAt = null;
    mapBack.disabled = false;
    setMapState(true);
    yaw=targetYaw=mapView.yaw;pitch=targetPitch=mapView.pitch;zoom=targetZoom=mapView.zoom;panX=targetPanX=mapView.panX;panY=targetPanY=mapView.panY;
    scene.classList.remove("is-flying");
    people.find(p=>p.dataset.customer === selected)?.focus({preventScroll:true});
  }
  mapLayer.hidden = false;
  setMapState(true);
  people.forEach(person => {
    person.addEventListener("pointerenter",()=>{autoPreview=false;});
    person.addEventListener("focus",()=>{autoPreview=false;});
    person.addEventListener("click",()=>openCustomer(person.dataset.customer,true));
  });
  mapBack.addEventListener("click",openMap);

  const positions = [
    { x: -.27, y: -.26, z: .065 },
    { x: .29, y: -.25, z: -.045 },
    { x: -.29, y: .26, z: -.055 },
    { x: .27, y: .28, z: .07 }
  ];
  const anchors = [
    { x: -.18, y: -.085, z: 0 },
    { x: .18, y: -.085, z: 0 },
    { x: -.18, y: .085, z: 0 },
    { x: .18, y: .085, z: 0 }
  ];

  let width = 0;
  let height = 0;
  let cardWidth = 0;
  let cardHeight = 0;
  let nodeHeights = [];
  let frame = 0;
  let startedAt = null;
  let visible = false;
  let previousTime = 0;
  let pointer = null;
  let yaw = 0;
  let pitch = 0;
  let targetYaw = 0;
  let targetPitch = 0;
  let zoom=1,targetZoom=1,panX=0,panY=0,targetPanX=0,targetPanY=0;
  let mapView={yaw:0,pitch:0,zoom:1,panX:0,panY:0};
  let movingMap=false;
  let skyWidth = 0;
  let skyHeight = 0;
  let skyCenterX = 0;
  let skyCenterY = 0;



  const clamp = (value, minimum, maximum) => Math.max(minimum, Math.min(maximum, value));
  const radians = (degrees) => degrees * Math.PI / 180;
  const outwardDuration = .62;
  const ease = (value) => 1 - (1 - clamp(value, 0, 1)) ** 3;

  function project(point, horizontal, vertical) {
    const x = point.x * width;
    const y = point.y * height;
    const z = point.z * width;
    const ry = radians(horizontal);
    const rx = radians(vertical);
    const turnedX = x * Math.cos(ry) + z * Math.sin(ry);
    const turnedZ = -x * Math.sin(ry) + z * Math.cos(ry);
    const tiltedY = y * Math.cos(rx) - turnedZ * Math.sin(rx);
    const tiltedZ = y * Math.sin(rx) + turnedZ * Math.cos(rx);
    const scale = width * 2.4 / (width * 2.4 - tiltedZ);
    return {
      x: width / 2 + turnedX * scale,
      y: height / 2 + tiltedY * scale
    };
  }

  function curvePoint(start, end, progress) {
    const dx = end.x - start.x;
    const dy = end.y - start.y;
    const inverse = 1 - progress;
    return {
      x: inverse ** 3 * start.x + 3 * inverse ** 2 * progress * (start.x + dx * .78) +
        3 * inverse * progress ** 2 * (end.x - dx * .2) + progress ** 3 * end.x,
      y: inverse ** 3 * start.y + 3 * inverse ** 2 * progress * (start.y + dy * .12) +
        3 * inverse * progress ** 2 * (end.y - dy * .08) + progress ** 3 * end.y
    };
  }

  function drawLine(start, end, progress, color, thickness) {
    const count = 24;
    context.beginPath();
    context.moveTo(start.x, start.y);
    for (let i = 1; i <= count; i++) {
      const point = curvePoint(start, end, i / count * progress);
      context.lineTo(point.x, point.y);
    }
    context.strokeStyle = color;
    context.lineWidth = thickness;
    context.stroke();
  }

  function dot(point, radius, color) {
    context.beginPath();
    context.arc(point.x, point.y, radius, 0, 2 * Math.PI);
    context.fillStyle = color;
    context.fill();
  }

  function drawSignal(start, end, progress) {
    const point = curvePoint(start, end, progress);
    context.save();
    context.shadowColor = "#a77be2";
    context.shadowBlur = 12;
    dot(point, 3.2, "#8552c5");
    context.restore();
    dot(point, 1.3, "#fff");
  }

  // Shared perspective camera: every relationship line and clickable customer uses the
  // same XYZ projection, including the journey to and from the selected customer.
  let overviewFitCache=null;
  function fitOverview(focal){
    if(overviewFitCache&&overviewFitCache.width===width&&overviewFitCache.height===height)return overviewFitCache;
    const y=radians(OVERVIEW_YAW),x=radians(OVERVIEW_PITCH),roll=radians(width<=500?-30:width<650?-24:0);
    const rotated=spatialLayout.map(p=>{
      const rx=p.x*Math.cos(y)+p.z*Math.sin(y),rz=-p.x*Math.sin(y)+p.z*Math.cos(y);
      const ry=p.y*Math.cos(x)-rz*Math.sin(x),z=p.y*Math.sin(x)+rz*Math.cos(x);
      return {x:rx*Math.cos(roll)-ry*Math.sin(roll),y:rx*Math.sin(roll)+ry*Math.cos(roll),z};
    });
    function bounds(radius){
      let minX=Infinity,maxX=-Infinity,minY=Infinity,maxY=-Infinity;
      for(const p of rotated){
        const z=p.z*radius;
        if(z>focal*.60)return null;
        const k=radius*focal/(focal-z),u=p.x*k,v=p.y*k;
        minX=Math.min(minX,u);maxX=Math.max(maxX,u);minY=Math.min(minY,v);maxY=Math.max(maxY,v);
      }
      return {minX,maxX,minY,maxY};
    }
    // Fit to the full usable canvas, reserving the title and control rows.
    const maxW=width*(width>=650?.92:width<=500?1.19:.90),maxH=height*(width>=650?.68:width<=500?.56:.66);
    let lo=0,hi=Math.max(width,height)*1.10;
    for(let i=0;i<18;i++){
      const r=(lo+hi)*.5,b=bounds(r);
      if(b&&b.maxX-b.minX<=maxW&&b.maxY-b.minY<=maxH)lo=r;else hi=r;
    }
    const b=bounds(lo);
    return overviewFitCache={width,height,radius:lo,offsetX:-(b.minX+b.maxX)*.5,offsetY:-(b.minY+b.maxY)*.5};
  }
  let signalProjection=null,signalFrame=0,signalClock=0,signalLastTime=0,signalPaintTime=0;
  const lowMotion=window.matchMedia("(prefers-reduced-motion: reduce)");
  function stopSignals(){
    if(signalFrame)cancelAnimationFrame(signalFrame);
    signalFrame=0;signalLastTime=0;signalPaintTime=0;
    canvas.dataset.signalState="paused";
    context.clearRect(0,0,width,height);
  }
  function signalPoint(route,distance){
    const clamped=Math.max(0,Math.min(route.length,distance));
    const step=route.path.find(e=>clamped<=e.end)||route.path[route.path.length-1];
    const local=clamp((clamped-step.start)/Math.max(step.length,.0001),0,1);
    const t=step.reverse?1-local:local,u=1-t;
    const {points,curves,focal,spatial}=signalProjection;
    const [a,b]=graphEdges[step.index],p=points[a],q=points[b],c=curves[step.index];
    // Perspective-correct sampling of the exact same 3D quadratic curve.
    // The fallback canvas renderer uses the regular projected quadratic.
    const weight=v=>spatial?1-Math.min(focal*.66,v.z)/focal:1;
    const w0=u*u*weight(p),w1=2*u*t*weight(c),w2=t*t*weight(q);
    const w=w0+w1+w2||1;
    return {x:(p.x*w0+c.x*w1+q.x*w2)/w-skyCenterX+width*.5,
      y:(p.y*w0+c.y*w1+q.y*w2)/w-skyCenterY+height*.5,d:p.d+(q.d-p.d)*t};
  }
  function paintSignals(now){
    signalFrame=0;
    if(!visible||document.hidden||mode!=="map"||!signalProjection){stopSignals();return;}
    if(signalLastTime)signalClock+=Math.min(.08,(now-signalLastTime)/1000)*(lowMotion.matches?.72:1);
    signalLastTime=now;
    // Draw just two short trails on this canvas, not the entire WebGL graph.
    const interval=width<650?1000/45:1000/60;
    if(now-signalPaintTime>=interval-2){
      signalPaintTime=now;
      context.clearRect(0,0,width,height);
      context.lineCap="round";context.lineJoin="round";
      for(const stream of (lowMotion.matches?signalStreams.slice(0,1):signalStreams)){
        if(!stream.cycle)continue;
        const elapsed=signalClock+stream.offset;
        if(elapsed<0)continue;
        let phase=elapsed%stream.cycle,route=null;
        for(const next of stream.routes){
          if(phase<next.duration+.8){if(phase<=next.duration)route=next;break;}
          phase-=next.duration+.8;
        }
        if(!route)continue;
        const progress=phase*SIGNAL_SPEED;
        const tail=.15; // a distinct comet-like trail without bloom
        const envelope=Math.min(1,phase/.065,(route.duration-phase)/.095);
        const head=signalPoint(route,progress);
        const opacity=clamp(envelope,0,1)*(.88+head.d*.12);
        if(opacity<=0)continue;
        for(let j=0;j<7;j++){
          const before=signalPoint(route,progress-tail*(1-j/7));
          const after=signalPoint(route,progress-tail*(1-(j+1)/7));
          if(Math.hypot(after.x-before.x,after.y-before.y)<.15)continue;
          const t=j/6;
          const r=Math.round(193+62*t),g=Math.round(158+87*t),b=Math.round(238+17*t);
          context.strokeStyle="rgba("+r+","+g+","+b+","+opacity*(.18+t*.82)+")";
          context.lineWidth=1.5+t*1.65;
          context.beginPath();context.moveTo(before.x,before.y);context.lineTo(after.x,after.y);context.stroke();
        }
        // No separate moving circle: the brighter front of the trail
        // is the signal itself.
      }
    }
    signalFrame=requestAnimationFrame(paintSignals);
  }
  function startSignals(){
    if(!signalFrame&&visible&&!document.hidden&&mode==="map"&&signalProjection){canvas.dataset.signalState="running";signalFrame=requestAnimationFrame(paintSignals);}
  }
  document.addEventListener("visibilitychange",()=>{if(document.hidden)stopSignals();else startSignals();});
  lowMotion.addEventListener?.("change",()=>{stopSignals();startSignals();});
  function drawPeopleMap(horizontal, vertical, travel, detail) {
    skyContext.clearRect(0,0,skyWidth,skyHeight);
    const focal=Math.max(width*1.72,height*1.12);
    // The viewport is a window into the sculpture; zoom and pan never alter its topology.
    const fit=fitOverview(focal),objectRadius=fit.radius;
    const view=detail?mapView:{yaw:horizontal,pitch:vertical,zoom,panX,panY};
    const zFactor=1+(view.zoom-1)*(1-travel);
    const yawAngle=radians((view.yaw+OVERVIEW_YAW)*(1-travel)+(detail?horizontal*.10*travel:0));
    const pitchAngle=radians((view.pitch+OVERVIEW_PITCH)*(1-travel)+(detail?vertical*.1*travel:0));
    const roll=radians((width<=500?-30:width<650?-24:0)*(1-travel));
    const target=spatialLayout[selectedIndex]||spatialLayout[0];
    const camX=detail?target.x*objectRadius*travel:0;
    const camY=detail?target.y*objectRadius*travel:0;
    const camZ=detail?target.z*objectRadius*travel:0;
    const dolly=detail?travel*(focal*.24-target.z*objectRadius*.15):0;
    const fade=1-travel*.88;
    function projectWorld(p){
      const x=p.x*objectRadius-camX,y=p.y*objectRadius-camY,z=p.z*objectRadius-camZ;
      const rx=x*Math.cos(yawAngle)+z*Math.sin(yawAngle);
      const rz=-x*Math.sin(yawAngle)+z*Math.cos(yawAngle);
      const ry=y*Math.cos(pitchAngle)-rz*Math.sin(pitchAngle);
      const zz=y*Math.sin(pitchAngle)+rz*Math.cos(pitchAngle)+dolly;
      const sx=rx*Math.cos(roll)-ry*Math.sin(roll),sy=rx*Math.sin(roll)+ry*Math.cos(roll);
      const perspective=focal/Math.max(focal*.34,focal-zz);
      const scale=perspective*zFactor;
      return {x:skyCenterX+sx*scale+(view.panX*width+fit.offsetX*zFactor)*(1-travel),y:skyCenterY+sy*scale+((view.panY+(width<=500?.018:-.014))*height+fit.offsetY*zFactor)*(1-travel),
        z:zz,d:clamp(.53+(zz-dolly)/(objectRadius||1)*.70,.08,.84),scale,root:!!p.root,named:!!p.key};
    }
    const points=spatialLayout.map(projectWorld);
    const curves=graphEdges.map(e=>projectWorld(e[4]));
    const spatial=window.Persnapse3D;
    if(!detail)signalProjection={points,curves,focal,spatial:!!spatial};
    if(spatial)spatial.renderGraph({points,edges:graphEdges,curves,fade,skyWidth,skyHeight,focal,travel,detail,selectedIndex});
    else graphEdges.forEach(([a,b,type,bridge,curve,start,end],i)=>{
      const p=points[a],q=points[b],c=curves[i],d=(p.d+q.d)*.5;
      const red=Math.round(125+67*d),green=Math.round(105+63*d),blue=Math.round(153+69*d);
      skyContext.strokeStyle="rgba("+red+","+green+","+blue+","+fade*(.53+d*.35)+")";
      skyContext.lineWidth=(start+end)*(.70+.41*d)*Math.min(1.4,zFactor);
      skyContext.lineCap="round";skyContext.lineJoin="round";
      skyContext.setLineDash(type?[4,5]:[]);
      skyContext.beginPath();skyContext.moveTo(p.x,p.y);skyContext.quadraticCurveTo(c.x,c.y,q.x,q.y);skyContext.stroke();
    });
    skyContext.setLineDash([]);
    const sorted=points.map((p,i)=>({p,i})).sort((a,b)=>a.p.z-b.p.z);
    const shownLabels=[];
    sorted.slice().reverse().forEach(({p,i})=>{
      const person=personByIndex.get(i);
      if(!person)return;
      const sx=p.x-skyCenterX+width*.5,sy=p.y-skyCenterY+height*.5;
      const scale=clamp((p.root?.78:.66)+p.d*.44,.64,1.32)*clamp(Math.sqrt(zFactor),.85,1.26);
      const shown=sx>12&&sx<width-12&&sy>height*.11&&sy<height*.92;
      const eligible=p.root||zFactor>1.45;
      const clear=shownLabels.every(([x,y])=>Math.abs(x-sx)>85||Math.abs(y-sy)>34);
      const label=shown&&eligible&&clear&&(width>500||sx>34&&sx<width-34);
      if(label)shownLabels.push([sx,sy]);
      person.style.left=sx+"px";person.style.top=sy+"px";
      person.style.transform="translate(-50%,-50%) scale("+scale+")";
      person.style.zIndex=String(3+Math.round(p.d*18));
      person.style.opacity=detail?String(Math.max(0,1-travel*(i===selectedIndex?1.25:1.8))):String(.60+p.d*.40);
      person.firstElementChild.style.filter="blur("+((1-p.d)*.48).toFixed(2)+"px)";
      person.classList.toggle("has-label",label);
      person.classList.toggle("outside-view",!shown);
      person.tabIndex=shown&&!detail?0:-1;
    });
    if(!spatial)sorted.forEach(({p,i})=>{
      if(p.named&&(!detail||travel<.55))return;
      if(detail&&i===selectedIndex)return;
      const radius=(p.root?2.9+2*p.d:.95+p.d*2.8)*clamp(p.scale,.65,1.65);
      const glow=skyContext.createRadialGradient(p.x,p.y,0,p.x,p.y,radius*2.25);
      glow.addColorStop(0,"rgba(156,111,210,"+fade*(.04+p.d*.10)+")");
      glow.addColorStop(1,"rgba(156,111,210,0)");
      skyContext.fillStyle=glow;skyContext.fillRect(p.x-radius*2.25,p.y-radius*2.25,radius*4.5,radius*4.5);
      skyContext.fillStyle="rgba(185,158,218,"+fade*(.47+p.d*.50)+")";
      skyContext.beginPath();skyContext.arc(p.x,p.y,radius,0,Math.PI*2);skyContext.fill();
      skyContext.fillStyle="rgba(238,229,249,"+fade*.9+")";
      skyContext.beginPath();skyContext.arc(p.x,p.y,radius*.42,0,Math.PI*2);skyContext.fill();
    });
    return {x:points[selectedIndex].x-skyCenterX+width*.5,y:points[selectedIndex].y-skyCenterY+height*.5};
  }

  function draw(time) {
    frame = 0;
    if (!visible || !width || !height) return;
    const dt = Math.min(64, Math.max(0,time - (previousTime || time)));
    previousTime = time;
    const smoothing = 1 - Math.exp(-dt / 100);
    yaw += (targetYaw-yaw)*smoothing;
    pitch += (targetPitch-pitch)*smoothing;
    zoom+=(targetZoom-zoom)*smoothing;panX+=(targetPanX-panX)*smoothing;panY+=(targetPanY-panY)*smoothing;
    if (mode === "map") {
      if (mapStartedAt === null) mapStartedAt = time;
      drawPeopleMap(yaw,pitch,0,false);
      if(window.Persnapse3D){window.Persnapse3D.renderCard({alpha:0});window.Persnapse3D.draw();}
      startSignals();

      if (!frame && (mode!=="map" || Math.abs(yaw-targetYaw)>.03 || Math.abs(pitch-targetPitch)>.03 || Math.abs(zoom-targetZoom)>.001 || Math.abs(panX-targetPanX)>.0005 || Math.abs(panY-targetPanY)>.0005)) frame=requestAnimationFrame(draw);
      return;
    }
    if (startedAt===null) startedAt=time;
    const seconds=Math.max(0,(time-startedAt)/1000);
    const horizontal = yaw;
    const vertical = pitch;

    const returning = mode === "returning";
    const duration = .95;
    const returnProgress = returning ? clamp((time-returnStartedAt)/800,0,1) : 0;
    if (returning && returnProgress >= 1) {
      finishReturn();
      scene.classList.remove("is-flying");
      context.clearRect(0,0,width,height);
      drawPeopleMap(yaw,pitch,0,false);
      if(window.Persnapse3D){window.Persnapse3D.renderCard({alpha:0});window.Persnapse3D.draw();}
      startSignals();
      return;
    }
    const travel=returning ? 1-ease(returnProgress) : ease(seconds/duration);
    const cardProgress=returning ? 1-ease(clamp(returnProgress/.82,0,1)) : ease((seconds-.18)/.77);
    const cardAlpha=returning ? 1-ease(clamp((returnProgress-.12)/.78,0,1)) : ease((seconds-.25)/.48);
    const location=drawPeopleMap(horizontal*(1-travel*.78),vertical*(1-travel*.78),travel,true);
    const desktop=width>=650;
    const cx=location.x+(desktop?-.16:0)*width*travel;
    const cy=location.y+(desktop?0:width<=500?-.20:-.16)*height*travel;
    const dx=cx-width*.5,dy=cy-height*.5;
    const cardScale=.16+.84*cardProgress;
    card.style.transform="translate(-50%,-50%) translate("+dx+"px,"+dy+"px) scale("+cardScale+") rotateX("+(4+vertical)+"deg) rotateY("+(-8+horizontal)+"deg) rotateZ(-2deg)";
    card.style.opacity=cardAlpha;
    card.style.setProperty("--holo-x",clamp(56+horizontal*1.65,8,92)+"%");
    card.style.setProperty("--holo-y",clamp(38-vertical*1.9,8,92)+"%");
    if (!returning && seconds>duration) scene.classList.remove("is-flying");
    context.clearRect(0,0,width,height);
    context.lineCap="round";
    // Recorded context fans out from behind the selected person's identity.
    const gapY=Math.max(.155,Math.min(.20,(Math.max(...nodeHeights,72)+14)/height));
    const layouts=desktop ?
      [.75,.79,.75,.79].map((x,index)=>({x,y:.49+(index-1.5)*gapY})) :
      [{x:.25,y:width<=500?.60:.62},{x:.75,y:width<=500?.60:.62},{x:.25,y:width<=500?.81:.80},{x:.75,y:width<=500?.81:.80}];
    nodes.forEach((node,index)=>{
      const layout=layouts[index];
      const elapsed=seconds-1.00-.18*index;
      const entering=ease(elapsed/.72);
      const depart=returning?1-ease(returnProgress):1;
      const unfold=entering*depart;
      const endX=layout.x*width+horizontal*(index%2?-.7:.6);
      const endY=layout.y*height-vertical*.6;
      const x=cx+(endX-cx)*unfold;
      const y=cy+(endY-cy)*unfold;
      const scale=.72+.28*unfold;
      node.style.left=x+"px";
      node.style.top=y+"px";
      node.style.zIndex=unfold<.78?"1":"3";
      node.style.transform="translate(-50%,-50%) scale("+scale+") rotateX("+(vertical*.18)+"deg) rotateY("+(horizontal*.17)+"deg)";
      node.style.opacity=entering*depart;
      // A quiet attachment line preserves the relationship between the identity and its context.
      // The route begins under the identity; on phones it approaches the panes from the center gap.
      if(unfold>.12){
        const nW=node.offsetWidth*scale;
        const a=cardAlpha*unfold*.62;
        const startX=desktop?cx+cardWidth*cardScale*.39:cx;
        const startY=desktop?cy:cy+cardHeight*cardScale*.43;
        const end=desktop?{x:x-nW*.5,y}:{x:x+(index%2?-1:1)*nW*.5,y};
        const junction=desktop?{x:startX+(end.x-startX)*.45,y:cy}:{x:cx,y:end.y};
        context.strokeStyle="rgba(179,151,215,"+a+")";
        context.lineWidth=1;
        context.beginPath();
        context.moveTo(startX,startY);
        if(desktop)context.bezierCurveTo(junction.x,startY,junction.x,end.y,end.x,end.y);
        else {context.lineTo(junction.x,junction.y);context.lineTo(end.x,end.y);}
        context.stroke();
        context.fillStyle="rgba(213,190,244,"+a+")";
        context.beginPath();context.arc(end.x,end.y,2,0,Math.PI*2);context.fill();
      }
    });
    const spatial=window.Persnapse3D;
    if(spatial){
      spatial.renderCard({x:skyCenterX+dx,y:skyCenterY+dy,w:cardWidth,h:cardHeight,scale:cardScale,alpha:cardAlpha,pitch:4+vertical,yaw:-8+horizontal,roll:-2});
      spatial.draw();
    }

    if(returning || seconds<3 || Math.abs(yaw-targetYaw)>.03 || Math.abs(pitch-targetPitch)>.03) frame=requestAnimationFrame(draw);
  }

  function resize() {
    width = scene.clientWidth;
    height = scene.clientHeight;
    cardWidth = card.offsetWidth;
    cardHeight = card.offsetHeight;
    nodeHeights=nodes.map(node=>node.offsetHeight);
    const scale = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * scale);
    canvas.height = Math.round(height * scale);
    context.setTransform(scale, 0, 0, scale, 0, 0);
    const avatar = people[0]?.querySelector(".context-person-avatar");
    mapAvatarOffset = avatar ? people[0].offsetHeight * .5 - avatar.offsetTop - avatar.offsetHeight * .5 : 12;
    const skyRect = sky.getBoundingClientRect();
    const sceneRect = scene.getBoundingClientRect();
    skyCenterX = sceneRect.left - skyRect.left + width * .5;
    skyCenterY = sceneRect.top - skyRect.top + height * .5;
    const nextSkyWidth = sky.clientWidth;
    const nextSkyHeight = sky.clientHeight;
    if (nextSkyWidth !== skyWidth || nextSkyHeight !== skyHeight) {
      skyWidth = nextSkyWidth;
      skyHeight = nextSkyHeight;
      if (skyWidth && skyHeight) {
        const skyScale = Math.min(window.devicePixelRatio || 1, 1.5);
        sky.width = Math.round(skyWidth * skyScale);
        sky.height = Math.round(skyHeight * skyScale);
        skyContext.setTransform(skyScale, 0, 0, skyScale, 0, 0);
        // Graph topology is fixed; viewport changes only its projection.
      }
    }
    if (visible && !frame) frame = requestAnimationFrame(draw);
  }

  function wake(){if(visible&&!frame)frame=requestAnimationFrame(draw);}
  function resetRotation(){
    pointer=null;
    if(mode!=="map"){yaw=targetYaw=0;pitch=targetPitch=0;}
    wake();
  }
  function changeZoom(factor){
    if(mode!=="map")return;
    targetZoom=clamp(targetZoom*factor,.68,3.4);
    zoomIn.disabled=targetZoom>=3.4;zoomOut.disabled=targetZoom<=.68;
    wake();
  }
  function resetMap(){
    targetYaw=0;targetPitch=0;targetZoom=1;targetPanX=targetPanY=0;
    zoomIn.disabled=zoomOut.disabled=false;
    movingMap=false;panMode.setAttribute("aria-pressed","false");panMode.textContent="이동";scene.classList.remove("is-pan");
    wake();
  }
  zoomIn.addEventListener("click",()=>changeZoom(1.25));
  zoomOut.addEventListener("click",()=>changeZoom(.8));
  resetView.addEventListener("click",resetMap);
  panMode.addEventListener("click",()=>{
    movingMap=!movingMap;panMode.setAttribute("aria-pressed",String(movingMap));
    scene.classList.toggle("is-pan",movingMap);panMode.textContent=movingMap?"이동 중":"이동";
  });
  scene.addEventListener("wheel",event=>{
    if(mode!=="map"||!event.shiftKey)return;
    event.preventDefault();changeZoom(Math.exp(-event.deltaY*.0015));
  },{passive:false});
  scene.addEventListener("pointerdown",event=>{
    if(mode==="returning"||event.target.closest("button")||!event.isPrimary||(event.pointerType==="mouse"&&event.button!==0))return;
    pointer={id:event.pointerId,x:event.clientX,y:event.clientY,yaw,pitch,panX,panY,move:mode==="map"&&(movingMap||event.shiftKey)};
    scene.setPointerCapture(event.pointerId);
  });
  scene.addEventListener("pointermove",event=>{
    if(!pointer||pointer.id!==event.pointerId||mode==="returning")return;
    if(event.pointerType==="mouse"&&!(event.buttons&1)){resetRotation();return;}
    if(pointer.move){
      targetPanX=clamp(pointer.panX+(event.clientX-pointer.x)/Math.max(1,width),-1.8,1.8);
      targetPanY=clamp(pointer.panY+(event.clientY-pointer.y)/Math.max(1,height),-1.5,1.5);
    }else{
      targetYaw=pointer.yaw+(event.clientX-pointer.x)*.34;
      targetPitch=clamp(pointer.pitch-(event.clientY-pointer.y)*.28,mode==="map"?-80:-10,mode==="map"?80:10);
      if(mode!=="map")targetYaw=clamp(targetYaw,-26,26);
    }
    wake();
  });
  scene.addEventListener("pointerup",resetRotation);
  scene.addEventListener("pointercancel",resetRotation);
  scene.addEventListener("lostpointercapture",resetRotation);
  scene.addEventListener("keydown",event=>{
    if(event.target.closest("button")||mode==="returning")return;
    const directions={ArrowLeft:[-12,0],ArrowRight:[12,0],ArrowUp:[0,8],ArrowDown:[0,-8]};
    if(mode==="map"&&(event.key==="+"||event.key==="="||event.key==="-")){event.preventDefault();changeZoom(event.key==="-"?.8:1.25);return;}
    if(event.key==="Escape"){event.preventDefault();if(mode==="map")resetMap();else openMap();return;}
    const offset=directions[event.key];if(!offset)return;
    event.preventDefault();
    if(mode==="map"&&event.shiftKey){targetPanX=clamp(targetPanX+offset[0]*.008,-1.8,1.8);targetPanY=clamp(targetPanY+offset[1]*.012,-1.5,1.5);}
    else{targetYaw+=offset[0];if(mode!=="map")targetYaw=clamp(targetYaw,-30,30);targetPitch=clamp(targetPitch+offset[1],mode==="map"?-80:-12,mode==="map"?80:12);}
    wake();
  });

  card.style.opacity = 0;
  nodes.forEach((node) => { node.style.opacity = 0; });
  window.addEventListener("persnapse-spatial-ready",()=>{if(visible&&!frame)frame=requestAnimationFrame(draw);});
  new ResizeObserver(resize).observe(scene);
  const header = document.querySelector(".site-header");
  if (showcase && header) {
    const fitViewport = () => showcase.style.setProperty("--context-header-height", header.offsetHeight + "px");
    fitViewport();
    new ResizeObserver(fitViewport).observe(header);
  }
  const observer = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (visible && !frame) frame = requestAnimationFrame(draw);
    else if (!visible) {
      if(frame)cancelAnimationFrame(frame);
      frame = 0;
      stopSignals();
    }
  });
  observer.observe(scene);
})();
