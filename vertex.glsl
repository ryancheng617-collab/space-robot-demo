#version 300 es
precision highp float;
precision highp int;
in vec3 position, normal;
uniform mat3 spin;
uniform float hover, width, scale, bend;
uniform vec2 eyeMotion;
uniform int finish;
out vec3 N, P, local;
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
    gl_Position=vec4(P.x/102.,(P.z+hover-8.)/106.,P.y/200.,1.);
}