import { clamp, smooth, mix } from './journey.js';

// Everything is a function of scroll position: pausing and reversing also stop
// or reverse the fingers, wrist and strap, with no running physics simulation.
export function pickupAt(time) {
  const t = clamp(time);
  return {
    reach: smooth((t - .025) / .19),
    grip: smooth((t - .145) / .10),
    lift: smooth((t - .245) / .43),
    align: smooth((t - .48) / .25),
    approach: smooth((t - .69) / .285),
    distance: mix(1.65, .032, smooth((t - .69) / .285)),
    optics: smooth((t - .72) / .14),
    finder: smooth((t - .93) / .07),
    settle: Math.sin(clamp((t - .77) / .23) * Math.PI) * (1 - smooth((t - .88) / .12)),
    strap: Math.sin(clamp((t - .245) / .73) * Math.PI * 1.45) * (1 - smooth((t - .83) / .17)),
    phase: t < .025 ? 'resting' : t < .245 ? 'reaching' : t < .69 ? 'lifting' : t < .975 ? 'eyepiece' : 'viewfinder'
  };
}
