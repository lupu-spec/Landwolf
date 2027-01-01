// SPDX-License-Identifier: GPL-3.0-only
import {
  Box3,
  DirectionalLight,
  Group,
  HemisphereLight,
  OrthographicCamera,
  Scene,
  Vector3,
  WebGLRenderer,
} from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { buildColoredGroupFromOff, disposeColoredGroup } from "cadam-viewer";

export function modelView(canvas: HTMLCanvasElement) {
  const scene = new Scene();
  const camera = new OrthographicCamera();
  camera.up.set(0, 0, 1);
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  const controls = new OrbitControls(camera, canvas);
  controls.enablePan = false;
  controls.minZoom = 0.2;
  controls.maxZoom = 40;
  const key = new DirectionalLight(0xfff3df, 2.1);
  key.position.set(-1, -3, 5);
  const rim = new DirectionalLight(0xc1dafe, 1.2);
  rim.position.set(3, 1, 1);
  scene.add(new HemisphereLight(0xffffff, 0xb1bfd3, 1.6), key, rim);
  let model: Group | undefined;
  let span = 1;
  const paint = () => renderer.render(scene, camera);
  controls.addEventListener("change", paint);
  function layout() {
    const { clientWidth: w, clientHeight: h } = canvas;
    if (!w || !h) return;
    const half = span * 0.61;
    const aspect = w / h;
    camera.right = half * Math.max(1, aspect / 1.65);
    camera.top = camera.right / aspect;
    if (model) {
      const box = new Box3().setFromObject(model);
      const scaledHeight = box.getSize(new Vector3()).z + span * 0.26;
      camera.top = Math.max(camera.top, scaledHeight * 0.61);
      camera.right = camera.top * aspect;
    }
    camera.left = -camera.right;
    camera.bottom = -camera.top;
    camera.near = 0.001 * span;
    camera.far = 10 * span;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
    paint();
  }
  function fit() {
    controls.target.set(0, 0, 0);
    camera.position.set(1.2, -3, 0.99).multiplyScalar(span);
    camera.zoom = 1;
    controls.update();
    layout();
  }
  new ResizeObserver(layout).observe(canvas);
  function clear() {
    if (model) {
      scene.remove(model);
      disposeColoredGroup(model);
      model = undefined;
    }
    paint();
  }
  function show(text: string) {
    clear();
    const next = buildColoredGroupFromOff(text, 0x86b9fb);
    if (!next) throw Error("There are no faces to display.");
    model = next;
    const box = new Box3().setFromObject(model);
    const size = box.getSize(new Vector3());
    span = size.length();
    if (!Number.isFinite(span) || !span) throw Error("Invalid model bounds.");
    model.position.sub(box.getCenter(new Vector3()));
    scene.add(model);
    fit();
    return (
      size
        .toArray()
        .map((x) => Number(x.toFixed(3)))
        .join(" × ") + " mm"
    );
  }
  return { show, fit, clear };
}
