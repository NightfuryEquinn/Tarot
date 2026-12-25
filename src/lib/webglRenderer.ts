import { WebGLRenderer } from "three";

let shared: WebGLRenderer | undefined;
let references = 0;

export function retainRenderer() {
  const renderer = shared ??= new WebGLRenderer({ alpha: true, antialias: true, premultipliedAlpha: false });
  references++;
  return {
    renderer,
    release() {
      if (--references) return;
      renderer.dispose();
      renderer.forceContextLoss();
      shared = undefined;
    },
  };
}
