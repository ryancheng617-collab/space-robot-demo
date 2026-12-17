// Each tile holds one view of the animated geometry. RGB stores radiance,
// A stores depth. Reconstruct in display space before orbiting the viewer.
const vertex=`#version 300 es
precision highp float;
precision highp int;
uniform highp sampler2D atlas;
uniform int grid;
uniform vec2 angles;
uniform float size;
out vec3 energy;
void main(){
 int tile=gl_VertexID/(grid*grid);
 ivec2 ij=ivec2(gl_VertexID%grid,(gl_VertexID/grid)%grid);
 vec4 hit=texelFetch(atlas,ij+grid*ivec2(tile/2,tile%2),0);
 if(hit.b==0.){gl_Position=vec4(2.,2.,2.,1.);gl_PointSize=1.;return;}
 vec3 q=vec3((vec2(ij)+.5)/float(grid),hit.a)*2.-1.;
 vec3 p=tile<2?q.xzy:tile<4?q.zxy:q;
 p.z=round(p.z*50.)/50.;
 float az=angles.x,el=angles.y;
 vec2 xy=mat2(cos(az),sin(az),-sin(az),cos(az))*p.xy;
 float up=xy.y*sin(el)+p.z*cos(el);
 float depth=xy.y*cos(el)-p.z*sin(el);
 gl_Position=vec4(vec2(xy.x,up)*.446,depth*.5,1.);
 bool eye=hit.g>.94;
 float grain=fract(sin(dot(floor(p*90.),vec3(13.7,57.3,31.9)))*4567.);
 float power=(.73+grain*.42)*(1.-smoothstep(-.42,.51,depth)*.82);
 energy=eye?hit.rgb*1.6:hit.rgb*power*.51;
 gl_PointSize=max(1.6,size*(eye?.0062:.0044));
}`;
const fragment=`#version 300 es
precision highp float;
in vec3 energy;
out vec4 frag;
void main(){
 vec2 d=(gl_PointCoord-.5)*2.;
 float w=1.-smoothstep(.03,1.,dot(d,d));
 frag=vec4(energy*w,w);
}`;

export function makeVolume(gl,glass){
 const program=gl.createProgram();
 for(const [type,source] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]){
   const shader=gl.createShader(type);
   gl.shaderSource(shader,source);gl.compileShader(shader);
   if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader));
   gl.attachShader(program,shader);
 }
 gl.linkProgram(program);
 if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
 const n=144, map=gl.createTexture(), target=gl.createFramebuffer(), z=gl.createRenderbuffer();
 gl.bindFramebuffer(gl.FRAMEBUFFER,target);
 gl.bindTexture(gl.TEXTURE_2D,map);
 gl.texStorage2D(gl.TEXTURE_2D,1,gl.RGBA8,n*3,n*2);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST);
 gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,map,0);
 gl.bindRenderbuffer(gl.RENDERBUFFER,z);
 gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT16,n*3,n*2);
 gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,z);
 if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error('Capture buffer unavailable');
 gl.bindFramebuffer(gl.FRAMEBUFFER,null);
 const loc=name=>gl.getUniformLocation(program,name);
 const angles=loc('angles'),grid=loc('grid'),size=loc('size');
 let last='';
 return (yaw,nod,capture)=>{
   const w=glass.width, elevation=Math.min(1.1,Math.max(-.44,.13+nod*.01745));
   const key=[w,elevation,yaw].join();
   if(key!==last){housing(glass,elevation,yaw);last=key;}
   gl.bindFramebuffer(gl.FRAMEBUFFER,target);
   gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
   for(let i=0;i<6;i++){
     gl.viewport((i>>1)*n,(i%2)*n,n,n);
     capture(i);
   }
   gl.bindFramebuffer(gl.FRAMEBUFFER,null);
   gl.viewport(0,0,w,w);
   gl.useProgram(program);
   gl.bindVertexArray(null);
   gl.uniform1i(grid,n);
   gl.uniform2f(angles,-yaw*Math.PI/180,elevation);
   gl.uniform1f(size,w);
   gl.disable(gl.DEPTH_TEST);
   gl.enable(gl.BLEND);
   gl.blendFunc(gl.ONE,gl.ONE);
   gl.drawArrays(gl.POINTS,0,n*n*6);
   gl.disable(gl.BLEND);
   gl.enable(gl.DEPTH_TEST);
 };
}

function housing(canvas,angle,yaw){
 const ctx=canvas.getContext('2d'),s=canvas.width/1000;
 ctx.setTransform(s,0,0,s,500*s,500*s);
 ctx.clearRect(-500,-500,1000,1000);
 const r=470,h=223*Math.cos(angle),b=Math.max(1,r*Math.abs(Math.sin(angle)));
 function oval(y,fill,stroke,width=1){
   ctx.beginPath();ctx.ellipse(0,y,r,b,0,0,Math.PI*2);
   ctx.fillStyle=fill;ctx.fill();ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.stroke();
 }
 function metal(colors){
   const g=ctx.createLinearGradient(-r,0,r,0);
   colors.forEach((c,i)=>g.addColorStop(i/(colors.length-1),c));
   return g;
 }
 const lower=h+43,upper=-h-30;
 if(angle>=0)oval(lower,metal(['#273236','#11181c','#06090a','#162024','#030709']),'#263438');
 ctx.fillStyle=metal(['#26353b','#0c1114','#020506','#101719','#060b0e']);
 ctx.fillRect(-r,h,2*r,43);
 oval(h,'#081014','#456169',2);
 ctx.save();ctx.translate(0,h);ctx.scale(.98,b/r);
 const pool=ctx.createRadialGradient(0,0,0,0,0,r);
 pool.addColorStop(0,'#2dbcc845');pool.addColorStop(1,'#09171d00');
 ctx.fillStyle=pool;ctx.fillRect(-r,-r,2*r,2*r);ctx.restore();
 ctx.beginPath();ctx.ellipse(0,-h,r,b,0,Math.PI,2*Math.PI);
 ctx.ellipse(0,h,r,b,0,0,Math.PI);ctx.closePath();
 ctx.fillStyle=metal(['#8cdfee20','#a3edff06','#07131811','#9bdde409','#afe8fc23']);
 ctx.fill();ctx.save();ctx.clip();
 for(let i=0;i<12;i++){
   const a=yaw*Math.PI/180+i*Math.PI/6;
   const x=r*Math.cos(a), dy=b*Math.sin(a);
   ctx.fillStyle=i%3===0?'#ddffff12':'#d0fcff06';
   ctx.beginPath();ctx.moveTo(x,dy-h);ctx.lineTo(x+24,dy-h);
   ctx.lineTo(x-18,dy+h);ctx.lineTo(x-23,dy+h);ctx.fill();
 }
 ctx.restore();
 oval(-h,'#9adaf006','#8eb6c377',1.5);
 oval(upper,'#81b8c312','#92bfc644',2);
}
