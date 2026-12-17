#version 300 es
precision highp float;
precision highp int;
in vec3 position, normal;
uniform mat3 spin;
uniform float hover, width, scale, bend;
uniform vec2 eyeMotion;
uniform int finish, preview, axis;
out vec3 N, P, local;
out vec3 displayPosition;
float glass(vec2 xz){
    vec2 q=xz/vec2(52.,36.5);
    return 11.*dot(q*q,vec2(1.,.76))+1.5*dot(q*q,q*q);
}
void main(){
    N=spin*normal;
    local=position;
    local.x+=bend*clamp((local.z-56.)/23.,0.,1.);
    if(finish==2){
        local.x+=(width-1.)*(position.x-sign(position.x)*22.6);
        local.x+=eyeMotion.x;
        local.z*=eyeMotion.y;
        local.y+=glass(local.xz)-glass(position.xz);
    }
    P=scale*(spin*local);
    displayPosition=vec3(P.x,P.y,P.z+hover-8.)/112.;
    gl_Position=vec4(P.x/102.,(P.z+hover-8.)/106.,P.y/200.,1.);
    if(preview!=0){
        vec3 q=axis<2?displayPosition.xzy:axis<4?displayPosition.yzx:displayPosition.xyz;
        gl_Position=vec4(q.xy,axis%2==0?q.z:-q.z,1.);
    }
}
