// Builds the royal palace entrance as real 3D geometry (Three.js).
// Units are metres. The doorway is 3.2 m wide with a pointed arch rising to ~6.2 m.
// Each door is its own extruded solid (13 cm thick, bevelled) hung on a pivot at its OUTER edge.
import * as THREE from '../../vendor/three.module.min.js';
import { woodTextures, carvedNormal, sandstoneMap, marbleMaps, rayTexture, glowTexture, shadowBlob } from './textures.js';

const V2 = (x, y) => new THREE.Vector2(x, y);
export const DOOR = { W: 1.6, S: 4.2, R: 2.0, T: 0.13, BEV: 0.012 };
const archH = (w2, R) => Math.sqrt(R * R - (R - w2) * (R - w2));

// Outline of a two-centred (pointed) arch doorway, counter-clockwise from bottom-left.
function archPts(w2, s, R, n = 28, y0 = 0) {
  const h = archH(w2, R), c = R - w2, aR = Math.atan2(h, c), pts = [V2(-w2, y0), V2(w2, y0), V2(w2, s)];
  for (let i = 1; i <= n; i++) { const a = (i / n) * aR; pts.push(V2(w2 - R + R * Math.cos(a), s + R * Math.sin(a))); }
  for (let i = 1; i <= n; i++) { const a = Math.PI - aR + (i / n) * aR; pts.push(V2(R - w2 + R * Math.cos(a), s + R * Math.sin(a))); }
  return pts;
}
// U-shaped band following the arch (open at the bottom) between two offsets.
function archBand(w2a, w2b, s, R, y0 = 0) {
  const o = archPts(w2b, s, R + (w2b - DOOR.W), 30, y0).slice(1);        // outer: from (w2b,y0) round to (-w2b,s)
  o.push(V2(-w2b, y0));
  const i = archPts(w2a, s, R + (w2a - DOOR.W), 30, y0).slice(1); i.push(V2(-w2a, y0));
  return new THREE.Shape([...o, ...i.reverse()]);
}
const rrect = (x0, y0, x1, y1, r) => { const s = new THREE.Shape(); s.moveTo(x0 + r, y0); s.lineTo(x1 - r, y0); s.quadraticCurveTo(x1, y0, x1, y0 + r); s.lineTo(x1, y1 - r); s.quadraticCurveTo(x1, y1, x1 - r, y1); s.lineTo(x0 + r, y1); s.quadraticCurveTo(x0, y1, x0, y1 - r); s.lineTo(x0, y0 + r); s.quadraticCurveTo(x0, y0, x0 + r, y0); return s; };
const ext = (shape, depth, bev = 0, seg = 2) => new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: bev > 0, bevelThickness: bev, bevelSize: bev, bevelSegments: seg, curveSegments: 18 });

export function buildPalace({ renderer, photoTexture, mobile }) {
  const scene = new THREE.Scene();
  const anim = { lanterns: [], interiorLights: [], rays: [], glows: [], knockers: [], doors: {} };

  // ---------- environment map (warm golden-hour) for metal reflections ----------
  const envScene = new THREE.Scene();
  const sky = document.createElement('canvas'); sky.width = 16; sky.height = 256;
  const sg = sky.getContext('2d'), gr = sg.createLinearGradient(0, 0, 0, 256);
  gr.addColorStop(0, '#6d8fb8'); gr.addColorStop(.38, '#f6c77f'); gr.addColorStop(.5, '#ffe2b0'); gr.addColorStop(.56, '#7a4a28'); gr.addColorStop(1, '#2a160c');
  sg.fillStyle = gr; sg.fillRect(0, 0, 16, 256);
  const skyTex = new THREE.CanvasTexture(sky); skyTex.colorSpace = THREE.SRGBColorSpace;
  envScene.add(new THREE.Mesh(new THREE.SphereGeometry(10, 24, 16), new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.BackSide })));
  const sun = new THREE.Mesh(new THREE.PlaneGeometry(4, 2), new THREE.MeshBasicMaterial({ color: new THREE.Color(6, 4.2, 2.4) }));
  sun.position.set(-6, 3, 6); sun.lookAt(0, 0, 0); envScene.add(sun);
  const pm = new THREE.PMREMGenerator(renderer);
  scene.environment = pm.fromScene(envScene, 0.03).texture; scene.environmentIntensity = 0.5;
  pm.dispose();

  // background: golden-hour sky behind the palace
  scene.background = new THREE.Color('#2b1a12');
  const skyDome = new THREE.Mesh(new THREE.SphereGeometry(80, 32, 16), new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.BackSide, fog: false, depthWrite: false }));
  skyDome.position.y = -6; scene.add(skyDome);
  scene.fog = new THREE.FogExp2('#5a3a22', 0.012);

  // ---------- materials ----------
  const wood = woodTextures();
  const floral = carvedNormal('floral'), stoneN = carvedNormal('stone'), lotusN = carvedNormal('lotus', 256);
  [floral].forEach((t) => t.repeat.set(1.7, 1.7));
  const M = {
    wood: new THREE.MeshStandardMaterial({ map: wood.map, roughnessMap: wood.roughnessMap, roughness: 0.75, metalness: 0, envMapIntensity: 0.6, color: '#b9876a' }),
    carved: new THREE.MeshStandardMaterial({ map: wood.map, roughnessMap: wood.roughnessMap, normalMap: floral, normalScale: V2(1.8, 1.8), roughness: 0.65, envMapIntensity: 0.6, color: '#c89a78' }),
    gold: new THREE.MeshStandardMaterial({ color: '#d9ab55', metalness: 1, roughness: 0.26, envMapIntensity: 1.25 }),
    goldCarved: new THREE.MeshStandardMaterial({ color: '#cf9f4c', metalness: 1, roughness: 0.32, normalMap: lotusN, normalScale: V2(1.4, 1.4), envMapIntensity: 1.2 }),
    bronze: new THREE.MeshStandardMaterial({ color: '#7a5229', metalness: 0.95, roughness: 0.42, envMapIntensity: 1 }),
    stone: new THREE.MeshStandardMaterial({ map: sandstoneMap(), normalMap: stoneN, normalScale: V2(0.8, 0.8), roughness: 0.9, color: '#e6c9a4', envMapIntensity: 0.35 }),
    ivory: new THREE.MeshStandardMaterial({ color: '#eadbbf', normalMap: floral.clone(), normalScale: V2(1.5, 1.5), roughness: 0.62, envMapIntensity: 0.4 }),
    niche: new THREE.MeshStandardMaterial({ color: '#b99572', roughness: 0.9 }),
    plaster: new THREE.MeshStandardMaterial({ color: '#d9b47e', roughness: 0.85, emissive: '#6a3a10', emissiveIntensity: 0.15, normalMap: floral, normalScale: V2(0.6, 0.6) }),
    runner: new THREE.MeshStandardMaterial({ color: '#6b1325', roughness: 0.95 }),
  };
  M.stone.map.repeat.set(1 / 2.4, 1 / 2.4); M.stone.normalMap.repeat.set(1 / 2.4, 1 / 2.4);
  M.ivory.normalMap.repeat.set(2.2, 2.2);
  const marble = marbleMaps();
  const marbleMat = (rx, ry) => { const t = marble.map.clone(); t.needsUpdate = true; t.repeat.set(rx, ry); return new THREE.MeshStandardMaterial({ map: t, roughness: 0.14, metalness: 0, envMapIntensity: 0.9 }); };

  const add = (geo, mat, x = 0, y = 0, z = 0, parent = scene, { cast = true, receive = true } = {}) => {
    const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = cast; m.receiveShadow = receive; parent.add(m); return m;
  };

  // ---------- facade wall with the arched opening ----------
  const { W, S, R, T, BEV } = DOOR, H = archH(W, R);
  const wallShape = new THREE.Shape([V2(-16, -0.45), V2(16, -0.45), V2(16, 14), V2(-16, 14)]);
  wallShape.holes.push(new THREE.Path(archPts(W + 0.015, S, R + 0.015, 32)));
  add(ext(wallShape, 0.9), M.stone, 0, 0, -0.55);              // front face at z = 0.35, jamb 0.9 m deep
  const FZ = 0.35;
  // carved bands around the arch: thin gold bead, wide ivory carving, outer gold bead
  add(ext(archBand(W + 0.015, W + 0.09, S, R), 0.05, 0.012), M.gold, 0, 0, FZ);
  add(ext(archBand(W + 0.09, W + 0.46, S, R), 0.1, 0.015), M.ivory, 0, 0, FZ);
  add(ext(archBand(W + 0.46, W + 0.52, S, R), 0.13, 0.012), M.gold, 0, 0, FZ);
  // rectangular frame (alfiz) and the carved spandrels inside it
  const AX = 3.05, AY = 7.3, AI = 2.72, AYI = 6.98;
  const alfiz = new THREE.Shape([V2(AX, 0), V2(AX, AY), V2(-AX, AY), V2(-AX, 0), V2(-AI, 0), V2(-AI, AYI), V2(AI, AYI), V2(AI, 0)]);
  add(ext(alfiz, 0.16, 0.02), M.ivory, 0, 0, FZ);
  const alfizBead = new THREE.Shape([V2(AI, 0), V2(AI, AYI), V2(-AI, AYI), V2(-AI, 0), V2(-AI + 0.05, 0), V2(-AI + 0.05, AYI - 0.05), V2(AI - 0.05, AYI - 0.05), V2(AI - 0.05, 0)]);
  add(ext(alfizBead, 0.19, 0.008), M.gold, 0, 0, FZ);
  const wo = W + 0.52, sp = archPts(wo, S, R + 0.52, 30);
  const spandrel = new THREE.Shape([V2(AI, S), V2(AI, AYI), V2(-AI, AYI), V2(-AI, S), ...sp.slice(3 + 30).reverse().slice(0, 0), ...sp.slice(2).reverse()]);
  // (points: right of frame → top → left; then follow the arch outline back from left spring to right spring)
  add(ext(spandrel, 0.04), M.ivory, 0, 0, FZ);
  for (const sx of [-1, 1]) {
    const ros = add(new THREE.CylinderGeometry(0.3, 0.3, 0.06, 40), M.goldCarved, sx * 2.05, 6.0, FZ + 0.08); ros.rotation.x = Math.PI / 2;
    add(new THREE.SphereGeometry(0.08, 20, 12), M.gold, sx * 2.05, 6.0, FZ + 0.12);
  }
  // keystone medallion at the apex
  const key = add(new THREE.CylinderGeometry(0.2, 0.2, 0.06, 40), M.goldCarved, 0, 6.84, FZ + 0.06); key.rotation.x = Math.PI / 2;

  // pintle plates on the jamb (the fixed half of each hinge)
  for (const sx of [-1, 1]) for (const hy of [0.7, 2.4, 3.95]) add(new THREE.BoxGeometry(0.1, 0.22, 0.06), M.bronze, sx * (W + 0.05), hy, 0.02);

  // ---------- pillars, cornice, parapet, chhatris ----------
  const colProfile = [[0, 0], [0.5, 0], [0.5, 0.12], [0.42, 0.2], [0.4, 0.35], [0.33, 0.42], [0.3, 0.6], [0.27, 5.6], [0.3, 5.68], [0.27, 5.76], [0.36, 5.9], [0.46, 6.15], [0.5, 6.3], [0.5, 6.42], [0, 6.42]].map(([r, y]) => V2(r, y));
  const colGeo = new THREE.LatheGeometry(colProfile, 40);
  const ringGeo = new THREE.TorusGeometry(0.29, 0.025, 10, 40);
  const fluteN = M.stone.clone(); fluteN.color = new THREE.Color('#f3e1c6');
  for (const sx of [-1, 1]) for (const px of [3.75, 5.55]) {
    const x = sx * px, z = 1.0;
    add(new THREE.BoxGeometry(1.15, 0.55, 1.15), M.stone, x, 0.275, z);
    add(colGeo, fluteN, x, 0.55, z);
    for (const ry of [1.2, 3.6, 5.9]) { const r = add(ringGeo, M.gold, x, 0.55 + ry, z); r.rotation.x = Math.PI / 2; }
    add(new THREE.BoxGeometry(1.2, 0.62, 1.2), M.ivory, x, 7.28, z);
  }
  // entablature + chhajja (sloped stone eave) + brackets
  add(new THREE.BoxGeometry(12.6, 0.55, 1.5), M.stone, 0, 7.86, 0.95);
  add(new THREE.BoxGeometry(12.6, 0.07, 1.55), M.gold, 0, 7.6, 0.97);
  const eave = add(new THREE.BoxGeometry(13.6, 0.12, 1.9), M.ivory, 0, 8.29, 1.45); eave.rotation.x = 0.22;
  const bracketGeo = new THREE.BoxGeometry(0.16, 0.32, 0.5);
  const brackets = new THREE.InstancedMesh(bracketGeo, M.stone, 31); const dm = new THREE.Object3D(); let bi = 0;
  for (let x = -6; x <= 6.01; x += 0.4) { dm.position.set(x, 7.42, 1.62); dm.updateMatrix(); brackets.setMatrixAt(bi++, dm.matrix); }
  brackets.count = bi; brackets.castShadow = true; scene.add(brackets);
  // parapet with jaali texture and merlons
  add(new THREE.BoxGeometry(12.4, 1.1, 0.6), M.ivory, 0, 9.0, 0.6);
  const mer = new THREE.InstancedMesh(new THREE.ConeGeometry(0.14, 0.42, 4), M.stone, 40); bi = 0;
  for (let x = -6; x <= 6.01; x += 0.5) { dm.position.set(x, 9.76, 0.6); dm.rotation.y = Math.PI / 4; dm.updateMatrix(); mer.setMatrixAt(bi++, dm.matrix); }
  mer.count = bi; scene.add(mer);
  // chhatris (domed pavilions) over the outer pillars
  const domeProfile = []; for (let i = 0; i <= 16; i++) { const a = (i / 16) * Math.PI / 2; domeProfile.push(V2(Math.cos(a) * 0.95, Math.sin(a) * 0.95 * 1.15)); }
  const dome = new THREE.LatheGeometry(domeProfile, 40);
  const finial = new THREE.LatheGeometry([[0, 0], [0.12, 0], [0.16, 0.1], [0.06, 0.25], [0.1, 0.35], [0.03, 0.55], [0, 0.7]].map(([r, y]) => V2(r, y)), 20);
  for (const sx of [-1, 1]) {
    const x = sx * 5.55;
    add(new THREE.BoxGeometry(2.2, 0.15, 2.2), M.stone, x, 9.62, 0.6);
    for (const [dx, dz] of [[-0.8, -0.8], [0.8, -0.8], [-0.8, 0.8], [0.8, 0.8]]) add(new THREE.CylinderGeometry(0.07, 0.07, 1.1, 10), M.ivory, x + dx, 10.22, 0.6 + dz);
    add(new THREE.BoxGeometry(2.2, 0.14, 2.2), M.ivory, x, 10.82, 0.6);
    add(dome, M.ivory, x, 10.89, 0.6); add(finial, M.gold, x, 11.97, 0.6);
  }
  // central jharokha dome over the entrance
  add(new THREE.CylinderGeometry(1.9, 1.9, 0.35, 40), M.ivory, 0, 9.72, 0.4);
  const bigDome = add(dome, M.ivory, 0, 9.88, 0.4); bigDome.scale.set(1.8, 1.6, 1.8);
  add(finial, M.gold, 0, 11.6, 0.4).scale.setScalar(1.6);

  // wings: blind arches with niches, pilasters
  const smallArch = (cx, s = 0.55) => {
    const g = new THREE.Group(); g.position.set(cx, 0.6, FZ); g.scale.setScalar(s); scene.add(g);
    const niche = new THREE.Mesh(new THREE.ShapeGeometry(new THREE.Shape(archPts(W, S, R, 24))), M.niche); niche.position.z = 0.005; niche.receiveShadow = true; g.add(niche);
    g.add(new THREE.Mesh(ext(archBand(W, W + 0.3, S, R), 0.1, 0.02), M.ivory));
    const b = new THREE.Mesh(ext(archBand(W + 0.3, W + 0.38, S, R), 0.13, 0.01), M.gold); g.add(b);
    return g;
  };
  for (const sx of [-1, 1]) { smallArch(sx * 8.0); smallArch(sx * 11.6); smallArch(sx * 15.2); }
  for (const sx of [-1, 1]) for (const px of [6.6, 9.8, 13.4]) add(new THREE.BoxGeometry(0.5, 7.0, 0.3), M.ivory, sx * px, 3.5, FZ + 0.15);
  add(new THREE.BoxGeometry(32, 0.5, 0.5), M.ivory, 0, 7.55, FZ + 0.2);

  // ---------- platform, steps, forecourt (marble) ----------
  add(new THREE.BoxGeometry(12, 0.45, 2.6), marbleMat(5, 1.1), 0, -0.225, FZ + 1.3);
  add(new THREE.BoxGeometry(12.6, 0.3, 0.45), marbleMat(5.2, 0.2), 0, -0.3, FZ + 2.6 + 0.225);
  add(new THREE.BoxGeometry(13.2, 0.15, 0.45), marbleMat(5.5, 0.2), 0, -0.45 + 0.075 - 0.0, FZ + 3.05 + 0.225).position.y = -0.375;
  const ground = add(new THREE.PlaneGeometry(80, 60), marbleMat(33, 25), 0, -0.45, 30 - 0.0); ground.rotation.x = -Math.PI / 2; ground.position.z = 30 + FZ; ground.castShadow = false;
  // gold step nosings
  add(new THREE.BoxGeometry(12.0, 0.03, 0.03), M.gold, 0, 0.0, FZ + 2.6, scene, { cast: false });
  // contact shadows (soft AO) under pillars and along the threshold
  const blob = shadowBlob(), blobMat = new THREE.MeshBasicMaterial({ map: blob, transparent: true, depthWrite: false, opacity: 0.9 });
  for (const sx of [-1, 1]) for (const px of [3.75, 5.55]) { const b = add(new THREE.PlaneGeometry(2.1, 2.1), blobMat, sx * px, 0.003, 1.0, scene, { cast: false, receive: false }); b.rotation.x = -Math.PI / 2; }

  // ---------- the interior (revealed behind the doors) ----------
  const inner = new THREE.Group(); scene.add(inner);
  const DEP = 15;
  const ifl = add(new THREE.PlaneGeometry(10, DEP), marbleMat(4.2, 6.2), 0, 0.001, -0.55 - DEP / 2, inner, { cast: false }); ifl.rotation.x = -Math.PI / 2;
  const runner = add(new THREE.PlaneGeometry(1.5, DEP + 2.6), M.runner, 0, 0.006, -0.55 - DEP / 2 + 1.3, inner, { cast: false }); runner.rotation.x = -Math.PI / 2;
  for (const sx of [-1, 1]) { const g = add(new THREE.PlaneGeometry(0.06, DEP + 2.6), M.gold, sx * 0.72, 0.008, -0.55 - DEP / 2 + 1.3, inner, { cast: false }); g.rotation.x = -Math.PI / 2; }
  for (const sx of [-1, 1]) { const w = add(new THREE.PlaneGeometry(DEP, 8), M.plaster, sx * 5, 4, -0.55 - DEP / 2, inner, { cast: false }); w.rotation.y = -sx * Math.PI / 2; }
  add(new THREE.PlaneGeometry(10, 8), M.plaster, 0, 4, -0.55 - DEP, inner, { cast: false });
  const ceil = add(new THREE.PlaneGeometry(10, DEP), M.plaster, 0, 7.6, -0.55 - DEP / 2, inner, { cast: false }); ceil.rotation.x = Math.PI / 2;
  // inner colonnade + arches along the walls
  for (let z = -2.5; z > -DEP; z -= 2.6) for (const sx of [-1, 1]) {
    add(new THREE.CylinderGeometry(0.2, 0.24, 5.2, 18), M.ivory, sx * 4.2, 2.6, z, inner);
    add(new THREE.BoxGeometry(0.55, 0.25, 0.55), M.gold, sx * 4.2, 5.25, z, inner);
    const a = new THREE.Mesh(ext(archBand(1.05, 1.2, 0.1, 2.0, 0), 0.1), M.ivory); a.position.set(sx * 4.25, 5.35, z + 1.3); a.rotation.y = sx * Math.PI / 2; a.scale.set(1, 0.6, 1); inner.add(a);
  }
  // chandeliers: gold rings with glowing lamps
  const lampGlow = glowTexture('rgba(255,215,150,1)'), lamps = [];
  for (const z of [-3.6, -7.6, -11.4]) {
    const g = new THREE.Group(); g.position.set(0, 5.6, z); inner.add(g);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.9, 0.035, 8, 48), M.gold); ring.rotation.x = Math.PI / 2; g.add(ring);
    const ring2 = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.03, 8, 40), M.gold); ring2.rotation.x = Math.PI / 2; ring2.position.y = -0.4; g.add(ring2);
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 2.2, 6), M.gold); rod.position.y = 1.1; g.add(rod);
    for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2, s = new THREE.Sprite(new THREE.SpriteMaterial({ map: lampGlow, color: '#ffd9a0', transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
      s.position.set(Math.cos(a) * 0.9, 0.08, Math.sin(a) * 0.9); s.scale.setScalar(0.42); g.add(s); lamps.push(s); }
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: lampGlow, color: '#ffbf70', transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, depthWrite: false })); halo.scale.setScalar(4.2); g.add(halo); lamps.push(halo);
  }
  anim.lamps = lamps;

  // the couple's photograph in a gold frame on the far wall (aspect preserved, never stretched)
  const img = photoTexture.image, aspect = img ? img.width / img.height : 0.66;
  const PH = 3.7, PW = PH * aspect, PZ = -0.55 - DEP + 0.18, PY = 2.85;
  const photo = new THREE.Mesh(new THREE.PlaneGeometry(PW, PH), new THREE.MeshBasicMaterial({ map: photoTexture, toneMapped: false, fog: false }));
  photo.position.set(0, PY, PZ + 0.09); inner.add(photo);
  const fr = (o, i, d, mat, z) => { const s = rrect(-PW / 2 - o, -PH / 2 - o, PW / 2 + o, PH / 2 + o, 0.02); s.holes.push(rrect(-PW / 2 - i, -PH / 2 - i, PW / 2 + i, PH / 2 + i, 0.01)); const m = new THREE.Mesh(ext(s, d, 0.015), mat); m.position.set(0, PY, PZ + z); m.castShadow = true; inner.add(m); };
  fr(0.34, 0.2, 0.1, M.goldCarved, 0); fr(0.2, 0.06, 0.07, M.ivory, 0.02); fr(0.06, 0.0, 0.11, M.gold, 0.0);
  for (const [cx, cy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const r = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.07, 32), M.goldCarved); r.rotation.x = Math.PI / 2; r.position.set(cx * (PW / 2 + 0.27), PY + cy * (PH / 2 + 0.27), PZ + 0.14); inner.add(r); }
  const crest = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.07, 48), M.goldCarved); crest.rotation.x = Math.PI / 2; crest.position.set(0, PY + PH / 2 + 0.55, PZ + 0.14); inner.add(crest);
  // brass lamp stands (deepstambh) either side of the portrait
  const standGeo = new THREE.LatheGeometry([[0, 0], [0.3, 0], [0.3, 0.05], [0.12, 0.15], [0.06, 0.3], [0.05, 1.6], [0.1, 1.7], [0.05, 1.8], [0.22, 1.9], [0.24, 1.95], [0, 1.95]].map(([r, y]) => V2(r, y)), 24);
  for (const sx of [-1, 1]) {
    const x = sx * (PW / 2 + 1.0);
    const st = new THREE.Mesh(standGeo, M.gold); st.position.set(x, 0, PZ + 0.8); st.castShadow = true; inner.add(st);
    const fl = new THREE.Sprite(new THREE.SpriteMaterial({ map: lampGlow, color: '#ffcf7a', transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); fl.position.set(x, 2.08, PZ + 0.8); fl.scale.set(0.35, 0.6, 1); inner.add(fl); anim.lanterns.push({ s: fl, base: 0.5 });
  }
  anim.photo = { x: 0, y: PY, z: PZ + 0.1, w: PW, h: PH };

  // interior light (ramps up as the doors open)
  const iLight = new THREE.PointLight('#ffc27a', 0, 22, 1.6); iLight.position.set(0, 4.5, -4.5); inner.add(iLight);
  const pLight = new THREE.PointLight('#ffd49a', 0, 12, 1.5); pLight.position.set(0, 3.4, PZ + 3.5); inner.add(pLight);
  anim.interiorLights.push({ l: iLight, max: 22 }, { l: pLight, max: 9 });
  M.plaster.userData.maxEmissive = 0.9; anim.plaster = M.plaster;

  // warm doorway glow + volumetric light rays that spill out through the opening
  const doorGlow = new THREE.Mesh(new THREE.PlaneGeometry(9, 9), new THREE.MeshBasicMaterial({ map: glowTexture('rgba(255,222,160,1)'), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
  doorGlow.position.set(0, 3.0, -1.2); scene.add(doorGlow); anim.glows.push({ m: doorGlow, max: 0.9 });
  const rayTex = rayTexture();
  for (let i = 0; i < 9; i++) {
    const w = 0.5 + Math.random() * 1.1, len = 9 + Math.random() * 3;
    const ray = new THREE.Mesh(new THREE.PlaneGeometry(w, len), new THREE.MeshBasicMaterial({ map: rayTex, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }));
    ray.geometry.translate(0, -len / 2, 0);
    ray.position.set((i - 4) * 0.36, 5.2 + Math.random() * 0.6, -1.2);
    ray.rotation.set(-1.18 - Math.random() * 0.12, (i - 4) * 0.06, 0);
    scene.add(ray); anim.rays.push({ m: ray, max: 0.16 + Math.random() * 0.12 });
  }

  // ---------- lanterns on the facade ----------
  for (const sx of [-1, 1]) {
    const g = new THREE.Group(); g.position.set(sx * 4.65, 3.5, FZ + 0.02); scene.add(g);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 0.45), M.bronze); arm.position.set(0, 0.42, 0.22); g.add(arm);
    const cageGeo = new THREE.CylinderGeometry(0.16, 0.12, 0.5, 6, 1, true);
    const glass = new THREE.Mesh(cageGeo, new THREE.MeshStandardMaterial({ color: '#7a3d0c', emissive: '#ff9a2e', emissiveIntensity: 1.6, roughness: 0.3, side: THREE.DoubleSide })); glass.position.set(0, 0.12, 0.45); g.add(glass);
    const bars = new THREE.Mesh(new THREE.CylinderGeometry(0.165, 0.125, 0.5, 6, 3, true), new THREE.MeshStandardMaterial({ color: '#b98a3e', metalness: 1, roughness: 0.35, wireframe: true })); bars.position.copy(glass.position); g.add(bars);
    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.25, 6), M.gold); cap.position.set(0, 0.5, 0.45); g.add(cap);
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.08, 0.1, 6), M.gold); base.position.set(0, -0.18, 0.45); g.add(base);
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: lampGlow, color: '#ffb35a', transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false })); halo.position.set(0, 0.12, 0.5); halo.scale.setScalar(1.5); g.add(halo);
    const pl = new THREE.PointLight('#ffa64a', 6, 7, 1.7); pl.position.set(0, 0.12, 0.75); g.add(pl);
    anim.lanterns.push({ s: halo, base: 0.85, l: pl, lbase: 6, glass });
  }

  // ---------- THE DOORS ----------
  const half = archPts(W, S, R, 30);       // full outline; left door uses the left half shifted so its hinge is at x = 0
  const leftHalf = [V2(0, 0), V2(W, 0), V2(W, S + H), ...half.slice(3 + 30, 3 + 60).map((p) => V2(p.x + W, p.y))];
  // (the arc points go from the apex down to the left spring point (0, S); the shape closes back to (0,0))
  const doorShape = new THREE.Shape(leftHalf);
  const slabGeo = ext(doorShape, T, BEV, 3);
  const panelSpecs = [
    { s: rrect(0.24, 0.32, 1.36, 1.34, 0.04) , o: rrect(0.17, 0.25, 1.43, 1.41, 0.06) },
    (() => { const w2 = 0.56, cx = 0.8, s = 3.25, r = 0.74, pts = archPts(w2, s, r, 18, 1.62).map((p) => V2(p.x + cx, p.y)), out = archPts(w2 + 0.07, s, r + 0.07, 18, 1.55).map((p) => V2(p.x + cx, p.y));
      return { s: new THREE.Shape(pts), o: new THREE.Shape(out) }; })(),
  ];
  const buildDoor = (side) => {
    const pivot = new THREE.Group(); pivot.position.set(side * W, 0, 0); scene.add(pivot);
    const body = new THREE.Group(); body.scale.x = -side; pivot.add(body);     // left door: hinge at x=0 grows to +x (scale.x=+1 when side=-1)
    const slab = new THREE.Mesh(slabGeo, M.wood); slab.position.z = -(T + BEV); slab.castShadow = slab.receiveShadow = true; body.add(slab);
    for (const p of panelSpecs) {
      const frame = p.o.clone(); frame.holes = [new THREE.Path(p.s.getPoints(24))];
      const fm = new THREE.Mesh(ext(frame, 0.045, 0.01), M.gold); fm.castShadow = true; body.add(fm);
      const pm = new THREE.Mesh(ext(p.s, 0.022, 0.012), M.carved); pm.castShadow = pm.receiveShadow = true; body.add(pm);
    }
    // lotus medallion in the arch
    const med = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.05, 48), M.goldCarved); med.rotation.x = Math.PI / 2; med.position.set(0.86, 4.85, 0.03); med.castShadow = true; body.add(med);
    const medRing = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.025, 10, 60), M.gold); medRing.position.set(0.86, 4.85, 0.04); body.add(medRing);
    // meeting-edge brass strip and decorative studs (instanced)
    const strip = new THREE.Mesh(new THREE.BoxGeometry(0.07, S + H - 0.35, 0.03), M.gold); strip.position.set(W - 0.035, (S + H - 0.35) / 2 + 0.03, 0.012); strip.castShadow = true; body.add(strip);
    const studPos = [];
    for (let y = 0.16; y < 4.3; y += 0.28) { studPos.push([0.1, y]); studPos.push([1.47, y]); }
    for (let x = 0.26; x < 1.4; x += 0.2) { studPos.push([x, 0.13]); studPos.push([x, 1.49]); }
    for (let i = 1; i < 14; i++) { const a = Math.PI - (i / 15) * Math.atan2(H, R - W); const px = R - W + (R - 0.12) * Math.cos(a) + W, py = S + (R - 0.12) * Math.sin(a); if (px > 0.12 && px < 1.45) studPos.push([px, py]); }
    const studs = new THREE.InstancedMesh(new THREE.SphereGeometry(0.032, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2), M.gold, studPos.length);
    const o = new THREE.Object3D();
    studPos.forEach(([x, y], i) => { o.position.set(x, y, 0.0); o.rotation.set(Math.PI / 2, 0, 0); o.updateMatrix(); studs.setMatrixAt(i, o.matrix); });
    studs.castShadow = true; body.add(studs);
    // strap hinges on the hinge side, with bolts, and the hinge barrel on the pivot axis
    const strapShape = new THREE.Shape(); strapShape.moveTo(0, -0.06); strapShape.lineTo(0.62, -0.045); strapShape.absarc(0.7, 0, 0.09, -Math.PI / 2, Math.PI / 2, false); strapShape.lineTo(0, 0.06); strapShape.lineTo(0, -0.06);
    const strapGeo = ext(strapShape, 0.012, 0.004);
    for (const hy of [0.7, 2.4, 3.95]) {
      const st = new THREE.Mesh(strapGeo, M.bronze); st.position.set(0.0, hy, 0.0); st.castShadow = true; body.add(st);
      for (const bx of [0.12, 0.32, 0.52, 0.7]) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.018, 8, 6), M.gold); b.position.set(bx, hy, 0.018); body.add(b); }
      const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.3, 16), M.bronze); barrel.position.set(0, hy, 0.0); barrel.castShadow = true; body.add(barrel);
      const capT = new THREE.Mesh(new THREE.SphereGeometry(0.05, 12, 8), M.gold); capT.position.set(0, hy + 0.17, 0); body.add(capT);
    }
    // the great ring knocker (swings on its own pivot)
    const kn = new THREE.Group(); kn.position.set(1.3, 2.62, 0.03); body.add(kn);
    const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.03, 40), M.goldCarved); plate.rotation.x = Math.PI / 2; kn.add(plate);
    const boss = new THREE.Mesh(new THREE.SphereGeometry(0.065, 20, 14), M.gold); boss.scale.z = 0.7; boss.position.z = 0.04; kn.add(boss);
    const swing = new THREE.Group(); swing.position.set(0, -0.02, 0.07); kn.add(swing);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.024, 12, 48), M.gold); ring.position.y = -0.17; ring.castShadow = true; swing.add(ring);
    const grip = new THREE.Mesh(new THREE.SphereGeometry(0.04, 12, 10), M.gold); grip.position.y = -0.34; swing.add(grip);
    anim.knockers.push(swing);
    return pivot;
  };
  anim.doors.left = buildDoor(-1); anim.doors.right = buildDoor(1);
  // threshold shadow strip (contact shadow where doors meet the floor)
  const th = add(new THREE.PlaneGeometry(3.4, 0.5), blobMat, 0, 0.004, 0.1, scene, { cast: false, receive: false }); th.rotation.x = -Math.PI / 2; th.scale.y = 0.6;

  // ---------- light ----------
  scene.add(new THREE.HemisphereLight('#ffd9a6', '#3a2010', 0.42));
  const keyL = new THREE.DirectionalLight('#ffbf78', 3.4); keyL.position.set(-9, 7.5, 9); keyL.target.position.set(0, 3, 0); scene.add(keyL, keyL.target);
  keyL.castShadow = true; const sm = mobile ? 1024 : 2048; keyL.shadow.mapSize.set(sm, sm);
  Object.assign(keyL.shadow.camera, { left: -8, right: 8, top: 11, bottom: -3, near: 1, far: 40 }); keyL.shadow.bias = -0.0004; keyL.shadow.normalBias = 0.025;
  const rim = new THREE.DirectionalLight('#9fb4d8', 0.35); rim.position.set(8, 5, 6); scene.add(rim);

  // ---------- floating dust in the light ----------
  const N = mobile ? 260 : 480, pos = new Float32Array(N * 3), seeds = new Float32Array(N);
  for (let i = 0; i < N; i++) { pos[i * 3] = (Math.random() - 0.5) * 8; pos[i * 3 + 1] = Math.random() * 6.5; pos[i * 3 + 2] = -4 + Math.random() * 13; seeds[i] = Math.random() * 100; }
  const dg = new THREE.BufferGeometry(); dg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const dust = new THREE.Points(dg, new THREE.PointsMaterial({ map: glowTexture('rgba(255,236,200,1)'), size: 0.045, transparent: true, opacity: 0.7, blending: THREE.AdditiveBlending, depthWrite: false, sizeAttenuation: true }));
  scene.add(dust); anim.dust = { pts: dust, seeds };

  return { scene, anim };
}
