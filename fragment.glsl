#version 300 es
precision highp float;
precision highp int;
in vec3 N,P,local,displayPosition;
out vec4 frag;
uniform int finish,preview;
void main(){
    if(preview!=0 && (length(displayPosition.xy)>26. || abs(displayPosition.z)>12.5))discard;
    vec3 n=normalize(N);
    float light=dot(n,normalize(vec3(-.6,-.8,1.)));
    float rim=pow(1.-abs(n.y),3.);
    if(preview==2){
        float radius=length(gl_PointCoord-.5)*2.;
        float glow=1.-smoothstep(.12,1.,radius);
        if(glow<=.0)discard;
        vec3 voxelColor=vec3(.64,.86,1.)*(.76+.24*light);
        if(finish==1)voxelColor=vec3(.20,.44,.83)*(.68+.28*light);
        if(finish==2)voxelColor=vec3(.06,1.,.96);
        frag=vec4(voxelColor,glow*(finish==2?1.:.76));
        return;
    }
    vec3 color=vec3(.835,.842,.886)+light*.127+rim*.063;
    float seam=length(vec2((local.y+3.)/20.5,local.z/24.));
    if(abs(local.x)>63.) color-=.092*exp(-abs(seam-1.)*16.);
    if(local.z>52.) color-=.10*exp(-abs(length(local.xy)-5.9)*.32-abs(local.z-56.)*.52);
    color+=.075*pow(max(0.,dot(n,normalize(vec3(.7,-.7,.35)))),9.);
    color+=.11*pow(max(0.,dot(n,normalize(vec3(-1.,.1,.6)))),8.);
    if(finish==1){
        vec3 reflected=reflect(vec3(0.,1.,0.),n);
        float spec=dot(reflected,normalize(vec3(.38,-.72,.61)));
        color=vec3(.012,.029,.153)+vec3(.28,.29,.38)*pow(max(spec,0.),16.)
              *smoothstep(.54,.564,reflected.z+.36*reflected.x)+rim*.14;
    }
    if(finish==0) color=min(color,vec3(.975,.975,.999));
    if(finish==2) color=vec3(.28,.99,1.);
    frag=vec4(color,1.);
}
