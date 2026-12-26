import {
  BoxGeometry, CanvasTexture, Mesh, MeshBasicMaterial, PerspectiveCamera, PlaneGeometry,
  Scene, SRGBColorSpace,
} from "three";
import { monogram } from "./monogram";
import { retainRenderer } from "./webglRenderer";

export function createCardScene(canvas: HTMLCanvasElement) {
  const output = canvas.getContext("2d");
  if (!output) throw new Error("Canvas unavailable");
  const paper = document.createElement("canvas");
  paper.width = 384;
  paper.height = 640;
  const ink = paper.getContext("2d")!;
  ink.scale(2, 2);
  ink.fillStyle = "#1b1b19";
  ink.fillRect(0, 0, 192, 320);
  ink.strokeStyle = "#e8e3d866";
  ink.lineWidth = 2;
  ink.strokeRect(2, 2, 188, 316);
  ink.strokeStyle = "#e8e3d83c";
  ink.strokeRect(11, 11, 170, 298);
  for (let i = 0; i < 420; i++) {
    ink.fillStyle = "#e8e3d80b";
    ink.fillRect((i * 1013) % 191, (i * 1877) % 319, 1, 2);
  }
  // Same size and center as .ink-monogram in globals.css.
  ink.translate(96, 160);
  ink.scale(1.95, 1.95);
  ink.translate(-51.5, -50);
  ink.lineCap = ink.lineJoin = "round";
  const inks = { ember: "#c9583f", parchment: "#e8e3d8", gap: "#1b1b19" };
  for (const [path, color, width] of monogram) {
    ink.strokeStyle = inks[color];
    ink.lineWidth = width;
    ink.stroke(new Path2D(path));
  }

  const texture = new CanvasTexture(paper);
  texture.colorSpace = SRGBColorSpace;
  const edge = new MeshBasicMaterial({ color: "#554c43" });
  const surface = new MeshBasicMaterial({ map: texture });
  const faces = [edge, edge, edge, edge, surface, surface];
  const box = new BoxGeometry(1, 1, 1);
  const bent = new PlaneGeometry(1, 1, 1, 14);
  const bendMaterial = new MeshBasicMaterial({ map: texture, side: 2 });
  bendMaterial.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader.replace("#include <begin_vertex>",
      "#include <begin_vertex>\ntransformed.z += 0.13 * sin((position.y + 0.5) * 3.14159);");
  };
  const scene = new Scene();
  const camera = new PerspectiveCamera(35, 1, 1, 12000);
  const meshes: Mesh[] = [];
  const { renderer, release } = retainRenderer();
  let pixelWidth = 0;
  let pixelHeight = 0;

  function draw(poses: CardPose[], width: number, height: number) {
    if (renderer.getContext().isContextLost()) throw new Error("WebGL context lost");
    const ratio = Math.min(window.devicePixelRatio, matchMedia("(pointer: coarse)").matches || width < 640 ? 1 : 1.5);
    const nextWidth = Math.max(1, Math.round(width * ratio));
    const nextHeight = Math.max(1, Math.round(height * ratio));
    if (pixelWidth !== nextWidth || pixelHeight !== nextHeight) {
      canvas.width = pixelWidth = nextWidth;
      canvas.height = pixelHeight = nextHeight;
    }
    camera.position.z = height / (2 * Math.tan(camera.fov * Math.PI / 360));
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    for (let i = 0; i < Math.max(poses.length, meshes.length); i++) {
      const pose = poses[i];
      if (!pose) { meshes[i].visible = false; continue; }
      if (!meshes[i]) {
        const mesh = new Mesh(box, faces);
        meshes[i] = mesh;
        scene.add(mesh);
      }
      const mesh = meshes[i];
      mesh.visible = true;
      mesh.geometry = pose.bend ? bent : box;
      mesh.material = pose.bend ? bendMaterial : faces;
      mesh.position.set(pose.x - width / 2, height / 2 - pose.y, pose.z);
      mesh.scale.set(pose.width, pose.height, pose.bend ? pose.height : 1.6);
      mesh.rotation.set(pose.tilt ?? 0, pose.side ?? 0, -pose.angle);
    }
    const size = renderer.domElement;
    if (size.width !== pixelWidth || size.height !== pixelHeight) renderer.setSize(pixelWidth, pixelHeight, false);
    renderer.render(scene, camera);
    output!.clearRect(0, 0, pixelWidth, pixelHeight);
    output!.drawImage(renderer.domElement, 0, 0);
  }

  return { draw, dispose() {
    texture.dispose();
    surface.dispose();
    edge.dispose();
    bendMaterial.dispose();
    box.dispose();
    bent.dispose();
    release();
  } };
}

export type CardPose = {
  x: number; y: number; z: number; width: number; height: number; angle: number;
  tilt?: number; side?: number; bend?: boolean;
};

const clamp = (value: number) => Math.max(0, Math.min(1, value));
const smooth = (p: number) => { const x = clamp(p); return x * x * (3 - 2 * x); };

export function shufflePoses(time: number, width: number, height: number, fan: CardPose[]) {
  const cardWidth = Math.min(width * 0.24, height * 0.35, 108);
  const spread = Math.min(width * .24, 142);
  const cut = smooth((time - 350) / 400);
  const bridge = smooth((time - 1600) / 550);
  const fanOut = smooth((time - 2400) / 400);
  return Array.from({ length: Math.max(20, fan.length) }, (_, i): CardPose => {
    const side = i % 2 ? 1 : -1;
    const riffle = smooth((time - 750 - i * 29) / 230);
    const arrival = 1 - smooth((time - i * 5) / 250);
    const gap = side * spread * cut * (1 - riffle);
    const lift = Math.sin(riffle * Math.PI) * 25 + Math.sin(bridge * Math.PI) * 17;
    const target = fan[i];
    const blend = (value: number, next: number) => value + (next - value) * fanOut;
    return {
      x: blend(width / 2 + gap + arrival * side * spread, target?.x ?? width / 2),
      y: blend(height * .48 - lift + arrival * 40 - i * .26, target?.y ?? height * .48),
      z: blend(i * 1.9 - 24, target?.z ?? -60 - i * 4 - fanOut * 30),
      width: blend(cardWidth, target?.width ?? 0),
      height: blend(cardWidth / .6, target?.height ?? 0),
      angle: blend(side * (.21 * cut * (1 - riffle) + .06 * arrival), target?.angle ?? 0),
      tilt: .25 * Math.sin(bridge * Math.PI) * (1 - fanOut),
      bend: (riffle > 0 && riffle < 1 || bridge > 0 && bridge < 1),
    };
  }).filter(pose => pose.width > 1);
}
