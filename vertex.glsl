#version 300 es
precision highp float;
precision highp int;
in vec3 position, normal;
uniform mat3 spin;
uniform float hover, width, scale, bend, pointSize;
uniform vec2 eyeMotion;
uniform int finish, preview;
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
    // The cylinder uses a 52 cm diameter at 90% of the square viewport.
    displayPosition=vec3(P.x,P.y,P.z+hover-8.)*.11;
    gl_Position=vec4(P.x/102.,(P.z+hover-8.)/106.,P.y/200.,1.);
    gl_PointSize=pointSize;
    if(preview!=0){
        gl_Position.xy=displayPosition.xz*(1.8/52.);
        if(preview==2)gl_Position.z-=.00005;
    }
}
