import {sample,durations} from './motion.mjs';
const canvas=document.querySelector('canvas');
const buttons=[...document.querySelectorAll('nav button')];
const hint=document.querySelector('#hint');
const shadow=document.querySelector('.shadow');
const stage=document.querySelector('.stage');
const hologram=document.querySelector('#hologram');
const volume=document.querySelector('.volume');

// Sample by triangle area so the mesh's dense rings don't produce bright bands.
function surfacePoints(vertices, indices, count) {
  const areas=new Float64Array(indices.length/3);
  let total=0;
  for(let i=0;i<areas.length;i++){
    const a=indices[i*3]*6, b=indices[i*3+1]*6, c=indices[i*3+2]*6;
    const ux=vertices[b]-vertices[a], uy=vertices[b+1]-vertices[a+1], uz=vertices[b+2]-vertices[a+2];
    const vx=vertices[c]-vertices[a], vy=vertices[c+1]-vertices[a+1], vz=vertices[c+2]-vertices[a+2];
    total+=Math.hypot(uy*vz-uz*vy,uz*vx-ux*vz,ux*vy-uy*vx);
    areas[i]=total;
  }
  let seed=104729;
  function random(){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    return seed/4294967296;
  }
  const points=new Float32Array(count*6);
  for(let i=0,triangle=0;i<count;i++){
    const target=total*(i+random())/count;
    while(areas[triangle]<target && triangle<areas.length-1)triangle++;
    const a=indices[triangle*3]*6, b=indices[triangle*3+1]*6, c=indices[triangle*3+2]*6;
    const u=Math.sqrt(random()), v=u*random();
    for(let j=0;j<6;j++)points[i*6+j]=vertices[a+j]*(1-u)+vertices[b+j]*(u-v)+vertices[c+j]*v;
  }
  return points;
}

async function asset(path) {
  const response=await fetch(path);
  if (!response.ok) throw Error(path);
  return path.endsWith('.bin') ? response.arrayBuffer() : response.text();
}

function rotation({angle,tilt,pitch}) {
  const [a,b,c]=[angle,tilt,pitch].map(v=>v*Math.PI/180);
  const [ca,cb,cc]=[a,b,c].map(Math.cos);
  const [sa,sb,sc]=[a,b,c].map(Math.sin);
  return [cb*ca,-cc*sa-sc*sb*ca,-sc*sa+cc*sb*ca,
          cb*sa,cc*ca-sc*sb*sa,sc*ca+cc*sb*sa,
          -sb,-sc*cb,cc*cb];
}

async function start(){
  const gl=canvas.getContext('webgl2',{antialias:true,alpha:true});
  if(!gl) throw Error('WebGL 2 unavailable');
  const [vertex,fragment,data]=await Promise.all(['vertex.glsl?v=vx2xl','fragment.glsl?v=vx2xl','model.bin'].map(asset));
  const program=gl.createProgram();
  function compile(type,source){
    const shader=gl.createShader(type);
    gl.shaderSource(shader,source);
    gl.compileShader(shader);
    if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(shader));
    gl.attachShader(program,shader);
  }
  compile(gl.VERTEX_SHADER,vertex);
  compile(gl.FRAGMENT_SHADER,fragment);
  gl.linkProgram(program);
  if(!gl.getProgramParameter(program,gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program));
  gl.useProgram(program);
  gl.enable(gl.DEPTH_TEST);
  const uniforms={};
  for(const key of ['spin','hover','eyeMotion','width','bend','scale','finish','preview','pointSize']){
    uniforms[key]=gl.getUniformLocation(program,key);
  }
  const parts=[];
  function upload(target,values){
    gl.bindBuffer(target,gl.createBuffer());
    gl.bufferData(target,values,gl.STATIC_DRAW);
  }
  for(let offset=0;offset<data.byteLength;){
    const [material,pose,count,length]=new Uint32Array(data,offset,4);
    offset+=16;
    const packed=new Int16Array(data,offset,count*6);
    const values=Float32Array.from(packed,(v,i)=>v/(i%6<3?320:32767));
    offset+=packed.byteLength;
    function bindVertices(data){
      const vao=gl.createVertexArray();
      gl.bindVertexArray(vao);
      upload(gl.ARRAY_BUFFER,data);
      for(const [key,bytes] of [['position',0],['normal',12]]){
        const loc=gl.getAttribLocation(program,key);
        gl.enableVertexAttribArray(loc);
        gl.vertexAttribPointer(loc,3,gl.FLOAT,false,24,bytes);
      }
      return vao;
    }
    const vao=bindVertices(values);
    const indices=new Uint32Array(data,offset,length);
    upload(gl.ELEMENT_ARRAY_BUFFER,indices);
    offset+=length*4;
    const countPoints=material===2?1400:material===1?9200:Math.max(500,Math.min(32000,count));
    const dots=bindVertices(surfacePoints(values,indices,countPoints));
    parts.push({vao,dots,material,pose,length,countPoints});
  }
  function resize(){
    const size=Math.min(canvas.clientWidth,canvas.clientHeight);
    stage.style.setProperty('--scene-size',size+'px');
    shadow.style.top=(canvas.clientHeight/2+size*.435)+'px';
    shadow.style.height=(size*.06)+'px';
    const pixels=Math.min(1600,Math.round(size*Math.min(devicePixelRatio,3)));
    canvas.width=canvas.height=pixels;
    gl.viewport(0,0,pixels,pixels);
  }
  new ResizeObserver(resize).observe(canvas);
  resize();
  let mode=0,elapsed=0,previous=performance.now(),drag=null,preview=false;
  let yaw=0,nod=0,from=null,current=sample(0,0);
  function select(index){
    from={...current};
    mode=index;
    elapsed=0;
    buttons.forEach((button,i)=>button.setAttribute('aria-pressed',String(i===index)));
  }
  buttons.forEach((button,i)=>button.onclick=()=>select(i));
  canvas.onpointerdown=e=>{
    canvas.setPointerCapture(e.pointerId);
    drag={x:e.clientX,y:e.clientY,yaw,nod};
  };
  canvas.onpointermove=e=>{
    if(!drag)return;
    yaw=drag.yaw-(e.clientX-drag.x)*.65;
    nod=Math.max(-60,Math.min(60,drag.nod+(e.clientY-drag.y)*.5));
  };
  canvas.onlostpointercapture=()=>{
    drag=null;
    yaw-=360*Math.round(yaw/360);
  };
  hint.textContent='Drag to rotate';
  hologram.hidden=false;
  hologram.onclick=()=>{
    preview=!preview;
    document.querySelector('main').toggleAttribute('data-preview',preview);
    hologram.setAttribute('aria-pressed',String(preview));
    volume.hidden=!preview;
    hint.textContent=preview?'VX2‑XL simulation · Ø 52 cm × 25 cm · Drag to rotate':'Drag to rotate';
  };
  function draw(part,points) {
    gl.uniform1i(uniforms.finish,part.material);
    gl.bindVertexArray(points?part.dots:part.vao);
    if(points)gl.drawArrays(gl.POINTS,0,part.countPoints);
    else gl.drawElements(gl.TRIANGLES,part.length,gl.UNSIGNED_INT,0);
  }
  function tick(now){
    const dt=Math.min(.05,(now-previous)/1000);
    previous=now;
    if(!drag){
      elapsed+=dt;
      yaw*=Math.exp(-dt*4);
      nod*=Math.exp(-dt*4);
    }
    if(elapsed>=durations[mode]){
      if(mode>=2)select(0);
      else elapsed%=durations[mode];
    }
    const p=sample(mode,elapsed);
    if(from){
      const blend=Math.min(1,elapsed/.2);
      const back=1-blend*blend*(3-2*blend);
      for(const key of ['tilt','hover','pitch','width','openness','bend','scale']){
        p[key]+=(from[key]-p[key])*back;
      }
      const diff=from.angle-p.angle;
      p.angle+=(diff-360*Math.round(diff/360))*back;
      const offset=pose=>pose==='Curious'?10:0;
      p.shift+=(from.shift+offset(from.pose)-p.shift-offset(p.pose))*back;
      if(blend===1)from=null;
    }
    current=p;
    gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    gl.uniformMatrix3fv(uniforms.spin,false,rotation({...p,angle:p.angle+yaw,pitch:p.pitch+nod}));
    for(const key of ['hover','width','bend','scale'])gl.uniform1f(uniforms[key],p[key]);
    gl.uniform2f(uniforms.eyeMotion,p.shift,p.openness);
    const active={Idle:1,Curious:2,Happy:3}[p.pose];
    const visible=parts.filter(part=>!part.pose || part.pose===active);
    gl.uniform1i(uniforms.preview,preview?1:0);
    if(preview){
      // Establish surface depth before emitting dots, so the visor hides the far side.
      gl.colorMask(false,false,false,false);
      gl.enable(gl.POLYGON_OFFSET_FILL);
      gl.polygonOffset(1,2);
      for(const part of visible)draw(part,false);
      gl.disable(gl.POLYGON_OFFSET_FILL);
      gl.colorMask(true,true,true,true);
      gl.uniform1i(uniforms.preview,2);
      gl.uniform1f(uniforms.pointSize,Math.max(1.3,canvas.width*.0053));
      gl.enable(gl.BLEND);
      gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
      gl.depthMask(false);
      for(const part of visible)draw(part,true);
      gl.depthMask(true);
      gl.disable(gl.BLEND);
    }else{
      for(const part of visible)draw(part,false);
    }
    shadow.style.opacity=String(.85-p.hover*.025);
    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
}
function fallback(error){
  console.warn(error);
  const img=document.querySelector('#backup');
  img.src='space-robot.gif';
  img.hidden=false;
  canvas.hidden=shadow.hidden=document.querySelector('nav').hidden=true;
  hologram.hidden=volume.hidden=true;
  document.querySelector('main').removeAttribute('data-preview');
  hint.textContent='Playing the GIF preview';
}
canvas.addEventListener('webglcontextlost',fallback);
start().catch(fallback);
