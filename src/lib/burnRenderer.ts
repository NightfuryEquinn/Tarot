import { Mesh, OrthographicCamera, PlaneGeometry, Scene, ShaderMaterial } from "three";
import { retainRenderer } from "./webglRenderer";

let active: ReturnType<typeof createRenderer> | undefined;

function createRenderer() {
  const { renderer, release } = retainRenderer();
  const scene = new Scene();
  const camera = new OrthographicCamera(-1, 1, 1, -1, 0, 2);
  camera.position.z = 1;
  const geometry = new PlaneGeometry(2, 2);
  const material = new ShaderMaterial({
    depthTest: false,
    uniforms: {
      progress: { value: 0 }, card: { value: 0 }, aspect: { value: 1 },
    },
    vertexShader: `
      varying vec2 point;
      void main() {
        point = uv;
        gl_Position = vec4(position.xy, 0., 1.);
      }
    `,
    fragmentShader: `
      varying vec2 point;
      uniform float progress;
      uniform float card;
      uniform float aspect;
      float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float noise(vec2 p) {
        vec2 i = floor(p), f = fract(p);
        f = f*f*(3.-2.*f);
        return mix(mix(hash(i), hash(i+vec2(1.,0.)), f.x),
                   mix(hash(i+vec2(0.,1.)), hash(i+1.), f.x), f.y);
      }
      void main() {
        vec3 ink = vec3(16.,16.,15.) / 255.;
        vec3 paper = vec3(232.,227.,216.) / 255.;
        vec3 ember = vec3(201.,88.,63.) / 255.;
        vec2 p = point * vec2(clamp(aspect, .55, 4.), 1.);
        float grain = .56*noise(p*5.) + .28*noise(p*15.) + .16*noise(p*58.);
        float field = .54*(point.x*.7 + (1.-point.y)*.3) + .46*grain;
        float edge = field - mix(-.04, 1.08, progress);
        float cover = smoothstep(-.007, .003, edge);
        float heat = 1.-smoothstep(.002, .034, abs(edge));
        vec2 c = (point-.5)*vec2(aspect,1.);
        float ring = 1.-smoothstep(.003, .009, abs(length(c)-.156 + grain*.025));
        ring *= step(-2.3, atan(c.y, c.x));
        float dotMark = 1.-smoothstep(.01, .012, length(c-vec2(.104,-.098)));
        vec3 base = mix(ink, paper, card*(.014*grain + ring*.29));
        base = mix(base, ember, dotMark*card);
        vec2 ashPoint = p*vec2(85.,75.)-vec2(progress*5.,progress*23.);
        float ash = step(.97, hash(floor(ashPoint))) *
          (1.-smoothstep(.08,.20,length(fract(ashPoint)-.5))) *
          step(-.075,edge)*step(edge,-.014);
        gl_FragColor = vec4(mix(base,ember,max(heat*.82,ash)),max(cover,max(heat*.72,ash*.8)));
      }
    `,
  });
  scene.add(new Mesh(geometry, material));
  let users = 0;
  return {
    retain() { users++; },
    release() {
      if (--users) return;
      geometry.dispose();
      material.dispose();
      release();
      active = undefined;
    },
    draw(canvas: HTMLCanvasElement, progress: number, card: boolean) {
      const context = renderer.getContext();
      if (context.isContextLost()) throw new Error("WebGL context lost");
      if (renderer.domElement.width !== canvas.width || renderer.domElement.height !== canvas.height) {
        renderer.setSize(canvas.width, canvas.height, false);
      }
      material.uniforms.progress.value = progress;
      material.uniforms.card.value = Number(card);
      material.uniforms.aspect.value = canvas.width / canvas.height;
      renderer.render(scene, camera);
      const target = canvas.getContext("2d");
      if (!target) throw new Error("Canvas is unavailable");
      target.clearRect(0, 0, canvas.width, canvas.height);
      target.drawImage(renderer.domElement, 0, 0);
    },
  };
}

export function acquireBurnRenderer() {
  active ??= createRenderer();
  active.retain();
  return active;
}
