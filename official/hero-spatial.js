import * as THREE from "./vendor/three.module.min.js";

const host = document.querySelector(".hero-showcase");
if (host) {
  try {
    const canvas = document.createElement("canvas");
    canvas.className = "context-spatial-gl";
    canvas.setAttribute("aria-hidden", "true");
    host.prepend(canvas);

    const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: "low-power" });
    renderer.setClearColor(0x20182c, 0);
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, innerWidth < 760 ? 1.25 : 1.5));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.35;
    renderer.transmissionResolutionScale=innerWidth<760?.48:.65;
    const scene = new THREE.Scene();
    // A rendered backdrop lets transmission refract light instead of transparent black.
    const backdrop=document.createElement("canvas");
    backdrop.width=backdrop.height=256;
    const backdropContext=backdrop.getContext("2d");
    const haze=backdropContext.createRadialGradient(128,115,0,128,115,156);
    haze.addColorStop(0,"#291d34");haze.addColorStop(.46,"#24192f");haze.addColorStop(1,"#1e1428");
    backdropContext.fillStyle=haze;backdropContext.fillRect(0,0,256,256);
    const backdropTexture=new THREE.CanvasTexture(backdrop);
    backdropTexture.colorSpace=THREE.SRGBColorSpace;
    scene.background=backdropTexture;
    const camera = new THREE.PerspectiveCamera(35, 1, 1, 10000);
    const globe = new THREE.Group();
    scene.add(globe);
    scene.add(new THREE.AmbientLight(0xffffff, 1.3));
    const key=new THREE.DirectionalLight(0xffffff,2.1);key.position.set(-200,500,800);scene.add(key);

    // A small generated studio environment provides actual glass reflections,
    // without loading a large HDR texture or revealing user data.
    const studio = new THREE.Scene();
    studio.background = new THREE.Color(0xe9e0f8);
    const lamp = (color, x, y, z, sx, sy) => {
      const light = new THREE.Mesh(new THREE.PlaneGeometry(sx, sy),
        new THREE.MeshBasicMaterial({color, side:THREE.DoubleSide}));
      light.position.set(x,y,z); light.lookAt(0,0,0); studio.add(light);
    };
    lamp(0xffffff, -5, 6, 4, 7,4);
    lamp(0xffffff, 6, 2, 0, 3,9);
    lamp(0xc9b0ec, -6, -2, -3, 4,8);
    lamp(0xffffff, 0, -4, 6, 7,3);
    const pmrem = new THREE.PMREMGenerator(renderer);
    const env = pmrem.fromScene(studio, .12, .1, 50);
    scene.environment = env.texture;
    pmrem.dispose();
    studio.traverse(o=>{
      if(o.isMesh){o.geometry.dispose();o.material.dispose();}
    });

    const glows = document.createElement("canvas");
    glows.width=glows.height=64;
    const gfx=glows.getContext("2d");
    // Compact light points, with no glossy sphere surface. Their positions are still 3D.
    const grad=gfx.createRadialGradient(32,32,0,32,32,32);
    grad.addColorStop(0,"rgba(238,229,249,1)");
    grad.addColorStop(.10,"rgba(236,225,249,.96)");
    grad.addColorStop(.18,"rgba(204,181,231,1)");
    grad.addColorStop(.30,"rgba(173,145,213,.94)");
    grad.addColorStop(.34,"rgba(157,111,210,.08)");
    grad.addColorStop(.68,"rgba(157,111,210,0)");
    grad.addColorStop(1,"rgba(157,111,210,0)");
    gfx.fillStyle=grad;gfx.fillRect(0,0,64,64);
    const glowTexture=new THREE.CanvasTexture(glows);
    glowTexture.colorSpace=THREE.SRGBColorSpace;
    const beads=[];
    const links=[];
    let count=0, edgeCount=0, sw=0,sh=0;
    function makeGraph(points,edges) {
      while(beads.length<points.length) {
        const light=new THREE.Sprite(new THREE.SpriteMaterial({
          map:glowTexture,transparent:true,depthWrite:false,toneMapped:false
        }));
        globe.add(light);beads.push(light);
      }
      while(links.length<edges.length) {
        const e=edges[links.length], dashed=e[2]===1;
        const g=new THREE.BufferGeometry();
        // Solid paths use thin, tapered camera-facing ribbons; dotted paths
        // remain actual dashed curves. Both share the same 3D endpoints.
        g.setAttribute("position",new THREE.BufferAttribute(new Float32Array(dashed?27:81),3));
        let l;
        if(dashed){
          l=new THREE.Line(g,new THREE.LineDashedMaterial({color:0x9066b9,dashSize:5,gapSize:5,transparent:true,depthWrite:false,toneMapped:false}));
        }else{
          const indices=[];
          for(let j=0;j<8;j++){const a=j*3;indices.push(a,a+1,a+3,a+1,a+4,a+3,a+1,a+2,a+4,a+2,a+5,a+4);}
          g.setIndex(indices);
          g.setAttribute("color",new THREE.BufferAttribute(new Float32Array(81),3));
          l=new THREE.Mesh(g,new THREE.MeshBasicMaterial({color:0xffffff,vertexColors:true,transparent:true,depthWrite:false,toneMapped:false,side:THREE.DoubleSide}));
        }
        l.frustumCulled=false;globe.add(l);links.push(l);
      }
      for(let i=points.length;i<beads.length;i++)beads[i].visible=false;
      for(let i=edges.length;i<links.length;i++)links[i].visible=false;
      count=points.length;edgeCount=edges.length;
    }

    function shape(w,h,r) {
      const x=-w*.5,y=-h*.5;
      const s=new THREE.Shape();
      s.moveTo(x+r,y);s.lineTo(x+w-r,y);s.quadraticCurveTo(x+w,y,x+w,y+r);
      s.lineTo(x+w,y+h-r);s.quadraticCurveTo(x+w,y+h,x+w-r,y+h);
      s.lineTo(x+r,y+h);s.quadraticCurveTo(x,y+h,x,y+h-r);
      s.lineTo(x,y+r);s.quadraticCurveTo(x,y,x+r,y);return s;
    }
    const slabGeo=new THREE.ExtrudeGeometry(shape(1,.629,.038),{
      depth:.011,bevelEnabled:true,bevelSize:.004,bevelThickness:.004,bevelSegments:4,curveSegments:12
    });
    slabGeo.translate(0,0,-.0055);
    const glass=new THREE.MeshPhysicalMaterial({
      color:0xc7b3e4,emissive:0x37254d,emissiveIntensity:.035,metalness:0,roughness:.23,transmission:.94,thickness:7,
      ior:1.42,clearcoat:.8,clearcoatRoughness:.14,
      attenuationColor:0xeee0ff,attenuationDistance:800,
      envMapIntensity:.62,transparent:true,opacity:1,depthWrite:false,
    });
    const slab=new THREE.Mesh(slabGeo,glass);
    slab.visible=false; scene.add(slab);

    const innerShape=shape(.974,.603,.033);
    const edgeGeometry=new THREE.BufferGeometry().setFromPoints(innerShape.getPoints(64).map(p=>new THREE.Vector3(p.x,p.y,.011)));
    const edge=new THREE.LineLoop(edgeGeometry,new THREE.LineBasicMaterial({color:0xffffff,transparent:true,opacity:.7,depthWrite:false}));
    slab.add(edge);

    function resize(w,h,focal) {
      if(w!==sw||h!==sh){sw=w;sh=h;renderer.setSize(w,h,false);}
      camera.fov=THREE.MathUtils.radToDeg(2*Math.atan(h/(2*focal)));
      camera.aspect=w/h; camera.position.set(0,0,focal);camera.lookAt(0,0,0);camera.updateProjectionMatrix();
    }
    const farLineColor=new THREE.Color(0x6b5a80);
    const nearLineColor=new THREE.Color(0xc9b5e4);
    const nearTrunkColor=new THREE.Color(0xd6c3ed);
    const nearBridgeColor=new THREE.Color(0xbba5dc);
    const fiberColor=new THREE.Color(),fiberHighlight=new THREE.Color(),fiberEdge=new THREE.Color();
    const fiberWhite=new THREE.Color(0xe6d9f6);
    function renderGraph({points,edges,curves,fade,skyWidth,skyHeight,focal,travel,detail,selectedIndex}) {
      if(!skyWidth||!skyHeight)return;
      resize(skyWidth,skyHeight,focal);
      if(count!==points.length||edgeCount!==edges.length)makeGraph(points,edges);
      const toWorld=p=>{
        const depth=Math.min(focal*.66,p.z);
        const scale=focal/(focal-depth);
        return new THREE.Vector3((p.x-sw*.5)/scale,(sh*.5-p.y)/scale,depth);
      };
      points.forEach((p,i)=>{
        const xyz=toWorld(p);
        const light=beads[i];
        const radius=(p.root?2.9+1.85*p.d:(1.15+p.d*2.20)*(.74+.61*p.prominence));
        light.position.copy(xyz);
        light.scale.setScalar(radius*6.6*(p.supplemental?.82:1));
        light.material.opacity=fade*Math.min(.98,.22+.46*p.d+.30*p.prominence)*(p.supplemental?.78:1);
        light.visible=!p.named||(detail&&i!==selectedIndex&&travel>=.55);
        p.world=xyz;
      });
      edges.forEach(([a,b,type,bridge,bend,start,end,supplemental,weight],i)=>{
        const line=links[i],p=points[a],q=points[b],control=toWorld(curves[i]);
        line.visible=true;
        const pos=line.geometry.attributes.position;
        const px=p.world,qx=q.world;
        const depth=(p.d+q.d)*.5;
        const trunk=p.root||q.root;
        const importance=weight??.32;
        const colors=line.geometry.attributes.color;
        const zoomWidth=Math.max(.82,Math.min(1.6,Math.sqrt((p.scale+q.scale)*.5)));
        // The ribbon has a fine highlight in its middle, and a quiet
        // violet border. Its width follows the whole branching hierarchy.
        // Evaluate every vertex along the real quadratic curve.
        for(let j=0;j<9;j++){
          const t=j/8,u=1-t;
          const x=u*u*px.x+2*u*t*control.x+t*t*qx.x;
          const y=u*u*px.y+2*u*t*control.y+t*t*qx.y;
          const z=u*u*px.z+2*u*t*control.z+t*t*qx.z;
          if(type){pos.setXYZ(j,x,y,z);continue;}
          const dx=2*(u*(control.x-px.x)+t*(qx.x-control.x));
          const dy=2*(u*(control.y-px.y)+t*(qx.y-control.y));
          const len=Math.max(.00001,Math.hypot(dx,dy));
          const localDepth=p.d+(q.d-p.d)*t;
          const level=THREE.MathUtils.clamp((localDepth-.08)/.76,0,1);
          const half=(start+(end-start)*t)*(.58+.60*level)*zoomWidth;
          const worldWidth=half*(focal-z)/focal;
          pos.setXYZ(j*3,x-dy/len*worldWidth,y+dx/len*worldWidth,z);
          pos.setXYZ(j*3+1,x,y,z);
          pos.setXYZ(j*3+2,x+dy/len*worldWidth,y-dx/len*worldWidth,z);
          fiberColor.copy(farLineColor).lerp(trunk?nearTrunkColor:bridge?nearBridgeColor:nearLineColor,Math.pow(level,1.10));
          fiberHighlight.copy(fiberColor).lerp(fiberWhite,.035+level*.19+importance*.08);
          fiberEdge.copy(fiberColor).multiplyScalar(.96);
          colors.setXYZ(j*3,fiberEdge.r,fiberEdge.g,fiberEdge.b);
          colors.setXYZ(j*3+1,fiberHighlight.r,fiberHighlight.g,fiberHighlight.b);
          colors.setXYZ(j*3+2,fiberEdge.r,fiberEdge.g,fiberEdge.b);
        }
        pos.needsUpdate=true;
        if(type){
          line.computeLineDistances();
          line.material.color.copy(farLineColor).lerp(trunk?nearTrunkColor:bridge?nearBridgeColor:nearLineColor,Math.pow(THREE.MathUtils.clamp((depth-.08)/.76,0,1),1.10));
        }else colors.needsUpdate=true;
        const level=THREE.MathUtils.clamp((depth-.08)/.76,0,1);
        line.material.opacity=fade*Math.min(.94,(.27+.65*Math.pow(level,1.18)+importance*.12)*(trunk?1.10:1))*(.72+.28*importance)*(supplemental?.73:1);
      });
    }
    function renderCard({x,y,w,h,scale,alpha,pitch,yaw,roll}) {
      slab.visible=alpha>.015;
      if(!slab.visible)return;
      slab.position.set(x-sw*.5,sh*.5-y,0);
      slab.rotation.order="XYZ";
      slab.rotation.set(-THREE.MathUtils.degToRad(pitch),THREE.MathUtils.degToRad(yaw),-THREE.MathUtils.degToRad(roll));
      slab.scale.set(w*scale,h/.629*scale,w*scale);
      glass.opacity=alpha;edge.material.opacity=alpha*.48;
    }
    function draw() {renderer.render(scene,camera);}
    canvas.addEventListener("webglcontextlost",e=>{
      e.preventDefault();host.classList.remove("webgl-active");canvas.remove();window.Persnapse3D=null;
      window.dispatchEvent(new Event("persnapse-spatial-ready"));
    });
    window.Persnapse3D={renderGraph,renderCard,draw};
    host.classList.add("webgl-active");
    window.dispatchEvent(new Event("persnapse-spatial-ready"));
  } catch (error) {
    // The existing Canvas + CSS version stays fully functional without WebGL.
    host.querySelector(".context-spatial-gl")?.remove();
    host.classList.remove("webgl-active");
    console.info("Persnapse spatial fallback",error.message);
  }
}
