export const durations = [6, 2.4, 1.2, 1.6];
const tau = Math.PI * 2;

function ease(t, start, end) {
  const x = Math.max(0, Math.min(1, (t - start) / (end - start)));
  return x * x * (3 - 2 * x);
}
function pulse(t, a, b, c, d) {
  return ease(t, a, b) - ease(t, c, d);
}

export function sample(mode, t) {
  const p = {angle:0, tilt:0, hover:0, pitch:0, shift:0, openness:1,
             width:1, scale:1, bend:0, pose:"Idle"};
  if (mode === 0) {
    const glance = pulse(t,.7,1.3,1.55,2.05);
    const turn = ease(t,1.88,4.98);
    p.angle = 23*glance - 360*turn - 6*pulse(t,4.64,4.99,5,5.55);
    p.tilt = 5*glance - 6*Math.sin(tau*turn);
    p.shift = -9*pulse(t,.52,.89,1.56,2.03);
    p.hover = 3*Math.sin(tau*t/3);
    p.pitch = -6*Math.sin(Math.PI*turn);
    p.openness -= .92*(pulse(t,.28,.36,.37,.47)+pulse(t,5.26,5.34,5.35,5.45));
    p.bend = 3*Math.sin(tau*turn);
  } else if (mode === 1) {
    const phase = tau*t/2.4;
    const gaze = Math.tanh(2.1*Math.sin(phase));
    const follow = Math.tanh(1.7*Math.sin(phase-.47));
    p.pose = "Curious";
    p.shift = 12*gaze - 10;
    p.angle = -15*follow;
    p.tilt = -6*follow;
    p.hover = 2*Math.sin(phase*2);
    p.bend = 2*Math.cos(phase);
  } else if (mode === 2) {
    const big = pulse(t,.04,.21,.39,.62);
    const small = pulse(t,.42,.64,.72,1.03);
    const kick = pulse(t,.08,.28,.3,.7);
    const rebound = pulse(t,.47,.73,.74,1.15);
    p.width = 1+1.19*big-.43*small;
    p.openness = 1+.46*big-.6*small;
    p.pitch = -21*kick+7*rebound;
    p.scale = 1-.17*kick+.035*rebound;
    p.hover = 6*kick-3*rebound;
    p.bend = 5*Math.sin(t*18)*Math.sin(Math.PI*t/1.2);
  } else {
    const dip = pulse(t,0,.18,.19,.39);
    const jump = pulse(t,.18,.5,.52,.96);
    const settle = pulse(t,.78,1,1.02,1.31);
    p.hover = -6*dip + 14*jump - 4*settle;
    p.tilt = 12*Math.sin((t-.19)*10)*pulse(t,.18,.36,.98,1.42);
    p.pitch = 7*dip - 9*jump + 4*settle;
    p.bend = 4*Math.sin((t-.3)*11)*pulse(t,.21,.44,1.11,1.53);
    p.openness -= .89*(pulse(t,.08,.19,.2,.34)+pulse(t,1.14,1.27,1.28,1.45));
    if (t>=.19 && t<1.28) p.pose="Happy";
  }
  return p;
}
