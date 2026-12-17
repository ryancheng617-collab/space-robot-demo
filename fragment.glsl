#version 300 es
precision highp float;
precision highp int;
in vec3 N,P,local,displayPosition;
out vec4 frag;
uniform int finish,preview,axis;
void main(){
    if(preview!=0){
        // Only the most perpendicular capture contributes at each surface.
        // Other faces still write depth to block internal geometry.
        vec3 a=abs(normalize(N));
        int best=a.y>=max(a.x,a.z)?0:a.x>=a.z?1:2;
        float depth=axis%2==0?gl_FragCoord.z:1.-gl_FragCoord.z;
        vec3 c=finish==0?vec3(.42,.84,1.):finish==1?vec3(.055,.14,.32):vec3(.1,1.,.78);
        frag=vec4(best==axis/2?c:vec3(0.),depth);
        return;
    }
    vec3 n=normalize(N);
    float light=dot(n,normalize(vec3(-.6,-.8,1.)));
    float rim=pow(1.-abs(n.y),3.);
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
