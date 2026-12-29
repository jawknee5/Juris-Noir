import * as THREE from 'three';
import {
  createPs2FaceTextures,
  createPs2HairTexture,
  createPs2OutfitTexture
} from './proceduralTextures';

export type CharacterRolePreset =
  | 'player'
  | 'prowler'
  | 'defendant_male'
  | 'defendant_female'
  | 'clerk'
  | 'prosecutor'
  | 'judge'
  | 'juror'
  | 'enforcer'
  | 'vault_guard'
  | 'boss_alley'
  | 'boss_vault';

export type HairStyle =
  | 'none'
  | 'fedora'
  | 'slick'
  | 'bob'
  | 'bun'
  | 'short'
  | 'tousled'
  | 'cap'
  | 'spiky';

export interface CharacterRig {
  pelvis: THREE.Group;
  torso: THREE.Group;
  head: THREE.Group;
  jaw: THREE.Group;
  mouthMesh?: THREE.Mesh;
  mouthTextures?: [THREE.CanvasTexture, THREE.CanvasTexture, THREE.CanvasTexture];
  leftBrow: THREE.Mesh;
  rightBrow: THREE.Mesh;
  leftEyelid: THREE.Mesh;
  rightEyelid: THREE.Mesh;
  leftShoulder: THREE.Group;
  leftElbow: THREE.Group;
  rightShoulder: THREE.Group;
  rightElbow: THREE.Group;
  leftLeg: THREE.Group;
  leftKnee: THREE.Group;
  rightLeg: THREE.Group;
  rightKnee: THREE.Group;
  coatLeftTail?: THREE.Group;
  coatRightTail?: THREE.Group;
  gavelProp?: THREE.Group;
  uvTorchProp?: THREE.Group;
  flashlightProp?: THREE.Group;
  briefcaseProp?: THREE.Group;
  hitFlashMats?: THREE.MeshPhongMaterial[];
  disposableTextures?: THREE.Texture[];
}

/**
 * Helper to place a soft contact shadow decal beneath any grounded prop or character.
 */
export function attachContactShadow(group: THREE.Group, shadowTex: THREE.Texture, radius = 0.7) {
  const plane = new THREE.Mesh(
    new THREE.PlaneGeometry(radius * 2, radius * 2),
    new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.62
    })
  );
  plane.rotation.x = -Math.PI / 2;
  plane.position.y = 0.015;
  group.add(plane);
}

/**
 * Builds a classic PS2-era low-poly sculpted head (~380 tris) with phiStart = -PI/2
 * so UV u=0.5 aligns dead-center with +Z (front face), gentle jawline taper,
 * slight eye-socket contour, and soft cheek definition.
 */
function createPs2HeadGeometry(isFemale: boolean): THREE.BufferGeometry {
  const geo = new THREE.SphereGeometry(0.142, 16, 12, -Math.PI / 2, Math.PI * 2, 0, Math.PI);
  const pos = geo.attributes.position as THREE.BufferAttribute;

  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);

    // Base head proportions (slightly more delicate jaw for female personas)
    x *= isFemale ? 0.88 : 0.92;
    y *= 1.07;
    z *= 0.97;

    // Taper lower half smoothly into an appealing jawline & chin
    if (y < -0.015) {
      const t = THREE.MathUtils.clamp((-0.015 - y) / 0.135, 0, 1);
      const jawTaper = isFemale ? 0.62 : 0.72;
      x *= THREE.MathUtils.lerp(1.0, jawTaper, t * t);
      if (z > 0) {
        z *= THREE.MathUtils.lerp(1.0, 0.90, t * 0.75);
      } else {
        // Tuck back of lower skull nicely toward neck
        z *= THREE.MathUtils.lerp(1.0, 0.76, t);
      }
    }

    // Subtle brow & eye-socket recess so eyes look set into the face rather than bulging
    if (z > 0.08 && y > 0.002 && y < 0.048 && Math.abs(x) > 0.02 && Math.abs(x) < 0.078) {
      z -= 0.0055;
    }

    // Slight facial plane smoothing across the mouth/nose triangle
    if (z > 0.105 && y < 0.005 && y > -0.085 && Math.abs(x) < 0.055) {
      z -= 0.003;
    }

    pos.setXYZ(i, x, y, z);
  }

  geo.computeVertexNormals();
  return geo;
}

/**
 * Gently curves a small plane geometry horizontally to hug the front face contour.
 */
function createCurvedFacePatchGeometry(
  width: number,
  height: number,
  curveFactor = 2.6,
  pivotAtTop = false
): THREE.BufferGeometry {
  const geo = new THREE.PlaneGeometry(width, height, 4, 2);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    let y = pos.getY(i);
    const z = -(x * x) * curveFactor;
    if (pivotAtTop) {
      y -= height * 0.5;
    }
    pos.setXYZ(i, x, y, z);
  }
  geo.computeVertexNormals();
  return geo;
}

/**
 * Articulated PlayStation 2 Era (2000–2006) Noir Character Group pivoted at bottom-center (y = 0).
 * Uses hand-painted 256x256 facial diffuse textures, swap mouth-expression cards, flush blink
 * eyelids, sculpted low-poly nose & jawline, brushed hair textures, and MeshPhongMaterial shading.
 */
export function createNoirCharacter(options: {
  coatColor: number;
  accentColor: number;
  isJudge?: boolean;
  rolePreset?: CharacterRolePreset;
  skinTone?: number;
  hairColor?: number;
  hairStyle?: HairStyle;
  hasGlasses?: boolean;
  irisColor?: number;
  shadowTex: THREE.Texture;
}): THREE.Group {
  const group = new THREE.Group();
  const preset: CharacterRolePreset =
    options.rolePreset ?? (options.isJudge ? 'judge' : 'defendant_male');

  const isFemale = preset === 'defendant_female' || preset === 'clerk' || preset === 'judge';
  const isBossOrEnforcer =
    preset === 'enforcer' ||
    preset === 'vault_guard' ||
    preset === 'boss_alley' ||
    preset === 'boss_vault';
  const skinTone =
    options.skinTone ??
    (preset === 'defendant_female'
      ? 0xdab499
      : preset === 'clerk'
      ? 0xcca07e
      : preset === 'prosecutor' || preset === 'boss_vault'
      ? 0xe0bca2
      : preset === 'judge'
      ? 0xdab59b
      : preset === 'player'
      ? 0xd8ad8c
      : 0xce9f7e);

  const hairHex =
    options.hairColor ??
    (preset === 'judge'
      ? 0x525663
      : preset === 'boss_vault'
      ? 0xcbd5e1
      : preset === 'prosecutor' || preset === 'boss_alley'
      ? 0x1d1a1e
      : preset === 'clerk'
      ? 0x261816
      : preset === 'player'
      ? 0x221b18
      : 0x1a1719);

  const hairStyle: HairStyle =
    options.hairStyle ??
    (preset === 'prowler' || preset === 'boss_alley'
      ? 'fedora'
      : preset === 'enforcer'
      ? 'cap'
      : preset === 'vault_guard'
      ? 'spiky'
      : preset === 'player'
      ? 'tousled'
      : preset === 'clerk'
      ? 'bun'
      : preset === 'judge'
      ? 'bob'
      : preset === 'defendant_female'
      ? 'bob'
      : preset === 'prosecutor' || preset === 'boss_vault'
      ? 'slick'
      : 'short');

  const showGlasses =
    options.hasGlasses ??
    (preset === 'clerk' || preset === 'judge' || preset === 'vault_guard' || preset === 'boss_vault');
  const irisHex =
    options.irisColor ??
    (preset === 'prosecutor' || preset === 'boss_alley'
      ? 0x3b688a
      : preset === 'boss_vault'
      ? 0xb91c1c
      : preset === 'judge'
      ? 0x4b5c6b
      : preset === 'player'
      ? 0x4a6c82
      : 0x563928);
  const mood: 'stern' | 'calm' | 'warm' =
    preset === 'prosecutor' || preset === 'prowler' || isBossOrEnforcer
      ? 'stern'
      : preset === 'defendant_female' || preset === 'clerk'
      ? 'warm'
      : 'calm';

  // Generate PS2 procedural character textures
  const { faceMap, eyelidMap, mouthTextures } = createPs2FaceTextures({
    skinHex: skinTone,
    hairHex,
    irisHex,
    isFemale,
    mood
  });
  const hairTex = createPs2HairTexture(hairHex);
  const coatTex = createPs2OutfitTexture(options.coatColor, Boolean(options.isJudge));
  const disposableTextures: THREE.Texture[] = [
    faceMap,
    eyelidMap,
    ...mouthTextures,
    hairTex,
    coatTex
  ];

  // Authentic PS2/GameCube Blinn-Phong Materials with subtle rim-emissive lift
  const rimEmissive =
    preset === 'boss_alley' || preset === 'boss_vault'
      ? 0x26090b
      : preset === 'player'
      ? 0x0c1220
      : 0x080a0f;
  const coatMat = new THREE.MeshPhongMaterial({
    map: coatTex,
    color: 0xffffff,
    emissive: rimEmissive,
    specular: 0x2a303d,
    shininess: 16
  });
  const trouserMat = new THREE.MeshPhongMaterial({
    color: new THREE.Color(options.coatColor).multiplyScalar(0.74),
    specular: 0x181c26,
    shininess: 10
  });
  const shirtMat = new THREE.MeshPhongMaterial({
    color: preset === 'judge' ? 0xf2f4f8 : 0xe5dfd4,
    specular: 0x222630,
    shininess: 12
  });
  const faceMat = new THREE.MeshPhongMaterial({
    map: faceMap,
    color: 0xffffff,
    specular: 0x201916,
    shininess: 13
  });
  const skinMat = new THREE.MeshPhongMaterial({
    color: skinTone,
    specular: 0x201916,
    shininess: 12
  });
  const accentMat = new THREE.MeshPhongMaterial({
    color: options.accentColor,
    specular: 0x3a3222,
    shininess: 24
  });
  const brassMat = new THREE.MeshPhongMaterial({
    color: 0xd4a359,
    specular: 0xffe4aa,
    shininess: 64
  });
  const leatherMat = new THREE.MeshPhongMaterial({
    color: 0x181a20,
    specular: 0x353b46,
    shininess: 28
  });
  const hairMat = new THREE.MeshPhongMaterial({
    map: hairTex,
    color: 0xffffff,
    specular: 0x2f2f38,
    shininess: 22
  });

  // 1. Articulated Pelvis & Legs (hips at y = 0.80)
  const pelvis = new THREE.Group();
  pelvis.position.y = 0.80;
  group.add(pelvis);

  const hipBlock = new THREE.Mesh(
    new THREE.CylinderGeometry(isFemale ? 0.18 : 0.195, isFemale ? 0.20 : 0.195, 0.16, 10),
    trouserMat
  );
  hipBlock.scale.set(1.12, 1, 0.76);
  hipBlock.castShadow = true;
  pelvis.add(hipBlock);

  // Coat tails / Judicial Robe Skirt
  const coatSkirt = new THREE.Mesh(
    new THREE.CylinderGeometry(
      isFemale ? 0.19 : 0.21,
      options.isJudge ? 0.33 : 0.26,
      options.isJudge ? 0.72 : 0.45,
      12,
      1,
      false
    ),
    coatMat
  );
  coatSkirt.position.y = options.isJudge ? -0.26 : -0.15;
  coatSkirt.scale.set(1.06, 1, 0.82);
  coatSkirt.castShadow = true;
  pelvis.add(coatSkirt);

  const buildLeg = (side: -1 | 1): { leg: THREE.Group; knee: THREE.Group } => {
    const leg = new THREE.Group();
    leg.position.set(side * 0.105, -0.04, 0);

    const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.068, 0.38, 8), trouserMat);
    thigh.position.y = -0.19;
    thigh.castShadow = true;
    leg.add(thigh);

    const knee = new THREE.Group();
    knee.position.y = -0.38;
    leg.add(knee);

    const shin = new THREE.Mesh(new THREE.CylinderGeometry(0.064, 0.052, 0.34, 8), trouserMat);
    shin.position.y = -0.17;
    shin.castShadow = true;
    knee.add(shin);

    // Classic PS2 angular dress shoe with tapered toe
    const shoeUpper = new THREE.Mesh(new THREE.BoxGeometry(0.098, 0.068, 0.20), leatherMat);
    shoeUpper.position.set(0, -0.345, 0.032);
    shoeUpper.castShadow = true;
    knee.add(shoeUpper);

    const toeCap = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.048, 0.08, 6), leatherMat);
    toeCap.rotation.x = Math.PI / 2;
    toeCap.scale.set(1.0, 1.0, 0.65);
    toeCap.position.set(0, -0.354, 0.135);
    knee.add(toeCap);

    pelvis.add(leg);
    return { leg, knee };
  };

  const { leg: leftLeg, knee: leftKnee } = buildLeg(-1);
  const { leg: rightLeg, knee: rightKnee } = buildLeg(1);

  // 2. Articulated Torso & Tailored Coat
  const torso = new THREE.Group();
  torso.position.y = 0.06;
  pelvis.add(torso);

  const shoulderWidth = isFemale ? 0.36 : 0.42;
  const waistWidth = isFemale ? 0.29 : 0.34;

  // Belt + brass buckle
  const belt = new THREE.Mesh(
    new THREE.CylinderGeometry(waistWidth * 0.56, waistWidth * 0.58, 0.055, 10),
    leatherMat
  );
  belt.scale.set(1.1, 1, 0.76);
  belt.position.y = 0.05;
  torso.add(belt);

  const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.04, 0.025), brassMat);
  buckle.position.set(0, 0.05, waistWidth * 0.43);
  torso.add(buckle);

  // Main jacket chest & back
  const chest = new THREE.Mesh(
    new THREE.CylinderGeometry(shoulderWidth * 0.54, waistWidth * 0.52, 0.48, 10),
    coatMat
  );
  chest.scale.set(1.12, 1, 0.72);
  chest.position.y = 0.31;
  chest.castShadow = true;
  torso.add(chest);

  // Dress shirt V-front / Judicial white bib
  const shirtFront = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.29, 0.045), shirtMat);
  shirtFront.position.set(0, 0.39, 0.12);
  torso.add(shirtFront);

  [-1, 1].forEach((s) => {
    const collarWing = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.045, 0.05), shirtMat);
    collarWing.position.set(s * 0.048, 0.555, 0.098);
    collarWing.rotation.z = -s * 0.25;
    collarWing.rotation.y = s * 0.25;
    torso.add(collarWing);
  });

  // Angled coat lapels
  [-1, 1].forEach((s) => {
    const lapel = new THREE.Mesh(new THREE.BoxGeometry(0.054, 0.28, 0.028), coatMat);
    lapel.position.set(s * 0.084, 0.40, 0.132);
    lapel.rotation.z = s * 0.19;
    lapel.rotation.y = -s * 0.18;
    torso.add(lapel);
  });

  const tie = new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.22, 0.022), accentMat);
  tie.position.set(0, 0.38, 0.144);
  torso.add(tie);

  const tieKnot = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.042, 0.028), accentMat);
  tieKnot.position.set(0, 0.505, 0.146);
  torso.add(tieKnot);

  [0.16, 0.25].forEach((by) => {
    const btn = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.014, 6), brassMat);
    btn.rotation.x = Math.PI / 2;
    btn.position.set(0.024, by, 0.148);
    torso.add(btn);
  });

  const pocketSquare = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.028, 0.012), accentMat);
  pocketSquare.position.set(-0.115, 0.43, 0.138);
  pocketSquare.rotation.z = 0.12;
  torso.add(pocketSquare);

  // Articulated Coat Tails for Player, Bosses, & Trenchcoat Characters
  let coatLeftTail: THREE.Group | undefined;
  let coatRightTail: THREE.Group | undefined;
  const hasTrenchTails =
    preset === 'player' ||
    preset === 'prowler' ||
    preset === 'boss_alley' ||
    preset === 'boss_vault' ||
    preset === 'prosecutor';

  if (hasTrenchTails && !options.isJudge) {
    coatLeftTail = new THREE.Group();
    coatLeftTail.position.set(-0.11, -0.02, -0.02);
    const leftFlap = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.56, 0.24), coatMat);
    leftFlap.position.y = -0.28;
    leftFlap.castShadow = true;
    coatLeftTail.add(leftFlap);
    pelvis.add(coatLeftTail);

    coatRightTail = new THREE.Group();
    coatRightTail.position.set(0.11, -0.02, -0.02);
    const rightFlap = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.56, 0.24), coatMat);
    rightFlap.position.y = -0.28;
    rightFlap.castShadow = true;
    coatRightTail.add(rightFlap);
    pelvis.add(coatRightTail);
  }

  // Satchel Strap / Splinter Cell Tactical Ops Harness + Tri-Focal Goggles
  if (preset === 'player') {
    const vestMat = new THREE.MeshPhongMaterial({
      color: 0x11151d,
      specular: 0x3b485e,
      shininess: 32
    });
    const armorPlate = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.34, 0.27), vestMat);
    armorPlate.position.set(0, 0.33, 0.01);
    armorPlate.castShadow = true;
    torso.add(armorPlate);

    // Tactical chest harness straps & OPSAT wrist computer
    [-0.1, 0.1].forEach((sx) => {
      const strap = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.42, 0.28), leatherMat);
      strap.position.set(sx, 0.32, 0.01);
      torso.add(strap);
    });

    // Utility belt pouches
    [-0.15, 0.15].forEach((px) => {
      const pouch = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.09, 0.08), vestMat);
      pouch.position.set(px, 0.06, 0.13);
      torso.add(pouch);
    });
  }

  // 3. Articulated Shoulders, Elbows & Tapered PS2 Hands
  const buildArm = (side: -1 | 1): { shoulder: THREE.Group; elbow: THREE.Group; propHand?: THREE.Group } => {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * (shoulderWidth * 0.58 + 0.042), 0.51, 0);

    const shoulderCap = new THREE.Mesh(new THREE.SphereGeometry(0.062, 8, 6), coatMat);
    shoulderCap.castShadow = true;
    shoulder.add(shoulderCap);

    const upperArm = new THREE.Mesh(new THREE.CylinderGeometry(0.054, 0.046, 0.24, 8), coatMat);
    upperArm.position.y = -0.12;
    upperArm.castShadow = true;
    shoulder.add(upperArm);

    const elbow = new THREE.Group();
    elbow.position.y = -0.24;
    shoulder.add(elbow);

    const forearm = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.038, 0.22, 8), coatMat);
    forearm.position.y = -0.11;
    forearm.castShadow = true;
    elbow.add(forearm);

    const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.036, 0.028, 8), shirtMat);
    cuff.position.y = -0.225;
    elbow.add(cuff);

    const hand = new THREE.Group();
    hand.position.y = -0.262;
    elbow.add(hand);

    // Tapered PS2 mitten/hand silhouette
    const palm = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.022, 0.072, 6), skinMat);
    palm.scale.set(0.82, 1.0, 1.28);
    palm.castShadow = true;
    hand.add(palm);

    const thumb = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.009, 0.036, 5), skinMat);
    thumb.position.set(-side * 0.018, 0.01, 0.026);
    thumb.rotation.x = 0.45;
    hand.add(thumb);

    torso.add(shoulder);
    return { shoulder, elbow, propHand: hand };
  };

  const { shoulder: leftShoulder, elbow: leftElbow, propHand: leftHand } = buildArm(-1);
  const { shoulder: rightShoulder, elbow: rightElbow, propHand: rightHand } = buildArm(1);

  let gavelProp: THREE.Group | undefined;
  let uvTorchProp: THREE.Group | undefined;
  let flashlightProp: THREE.Group | undefined;
  let briefcaseProp: THREE.Group | undefined;

  if (options.isJudge && rightHand) {
    gavelProp = new THREE.Group();
    const woodMat = new THREE.MeshPhongMaterial({ color: 0x4f2a17, specular: 0x332018, shininess: 22 });
    const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.013, 0.22, 6), woodMat);
    handle.rotation.x = Math.PI / 2;
    handle.position.set(0, -0.02, 0.08);
    gavelProp.add(handle);

    const malletHead = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.09, 8), woodMat);
    malletHead.rotation.z = Math.PI / 2;
    malletHead.position.set(0, -0.02, 0.18);
    gavelProp.add(malletHead);

    rightHand.add(gavelProp);
    rightElbow.rotation.x = -0.45;
  } else if (preset === 'player' && rightHand) {
    uvTorchProp = new THREE.Group();
    const torchBody = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.015, 0.18, 8), leatherMat);
    torchBody.rotation.x = Math.PI / 2;
    torchBody.position.set(0, -0.015, 0.07);
    uvTorchProp.add(torchBody);

    const uvLens = new THREE.Mesh(
      new THREE.CylinderGeometry(0.024, 0.02, 0.035, 8),
      new THREE.MeshPhongMaterial({
        color: 0x8b5cf6,
        emissive: 0x7c3aed,
        emissiveIntensity: 0.9,
        shininess: 80
      })
    );
    uvLens.rotation.x = Math.PI / 2;
    uvLens.position.set(0, -0.015, 0.165);
    uvTorchProp.add(uvLens);
    rightHand.add(uvTorchProp);
    leftElbow.rotation.x = -0.18;
    rightElbow.rotation.x = -0.22;
  } else if ((preset === 'enforcer' || preset === 'vault_guard') && rightHand) {
    flashlightProp = new THREE.Group();
    const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.016, 0.22, 8), leatherMat);
    tube.rotation.x = Math.PI / 2;
    tube.position.set(0, -0.015, 0.09);
    flashlightProp.add(tube);

    const bulb = new THREE.Mesh(
      new THREE.CylinderGeometry(0.026, 0.022, 0.03, 8),
      new THREE.MeshPhongMaterial({ color: 0xfef08a, emissive: 0xfacc15, emissiveIntensity: 0.85 })
    );
    bulb.rotation.x = Math.PI / 2;
    bulb.position.set(0, -0.015, 0.205);
    flashlightProp.add(bulb);
    rightHand.add(flashlightProp);
    rightElbow.rotation.x = -0.65;
    leftElbow.rotation.x = -0.15;
  } else if ((preset === 'boss_alley' || preset === 'boss_vault') && leftHand) {
    briefcaseProp = new THREE.Group();
    const caseMesh = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.28, 0.36), leatherMat);
    caseMesh.position.set(0, -0.16, 0.02);
    briefcaseProp.add(caseMesh);
    const clasp = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.04, 0.12), brassMat);
    clasp.position.set(0, -0.04, 0.02);
    briefcaseProp.add(clasp);
    leftHand.add(briefcaseProp);
    leftElbow.rotation.x = -0.12;
    rightElbow.rotation.x = -0.22;
  } else {
    leftElbow.rotation.x = -0.15;
    rightElbow.rotation.x = -0.18;
  }

  // 4. Neck & Authentic PlayStation 2 Sculpted Head (Painted Features + Texture Swap Lip-Sync)
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.06, 0.11, 8), skinMat);
  neck.position.set(0, 0.59, 0.008);
  torso.add(neck);

  const head = new THREE.Group();
  head.position.set(0, 0.74, 0.018);
  torso.add(head);

  // Sculpted low-poly PS2 head with painted eyes, brows, cheekbones, and resting lips
  const craniumGeo = createPs2HeadGeometry(isFemale);
  const cranium = new THREE.Mesh(craniumGeo, faceMat);
  cranium.castShadow = true;
  head.add(cranium);

  // Close-set low-poly ears
  [-1, 1].forEach((s) => {
    const ear = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.018, 0.044, 6), skinMat);
    ear.scale.set(0.45, 1.0, 0.72);
    ear.position.set(s * (isFemale ? 0.123 : 0.129), -0.008, -0.008);
    head.add(ear);
  });

  // Subtle low-poly tapered wedge nose (blends seamlessly with skinMat, no boxy brick)
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.014, 0.044, 4), skinMat);
  nose.rotation.y = Math.PI / 4;
  nose.rotation.x = 0.22;
  nose.scale.set(0.88, 1.0, 0.68);
  nose.position.set(0, -0.016, 0.134);
  head.add(nose);

  // Flush curved blink eyelids (invisible thin crease when open, drops over eye when blinking)
  const eyelidGeo = createCurvedFacePatchGeometry(0.031, 0.022, 3.2, true);
  const eyelidMat = new THREE.MeshPhongMaterial({
    map: eyelidMap,
    color: 0xffffff,
    specular: 0x161210,
    shininess: 8
  });

  const leftEyelid = new THREE.Mesh(eyelidGeo, eyelidMat);
  leftEyelid.position.set(-0.043, 0.027, 0.126);
  leftEyelid.rotation.y = -0.32;
  leftEyelid.scale.y = 0.04;
  head.add(leftEyelid);

  const rightEyelid = new THREE.Mesh(eyelidGeo, eyelidMat);
  rightEyelid.position.set(0.043, 0.027, 0.126);
  rightEyelid.rotation.y = 0.32;
  rightEyelid.scale.y = 0.04;
  head.add(rightEyelid);

  // Sleek flush animated brow accents (matches painted brows for subtle expressive dialogue lift)
  const browGeo = new THREE.BoxGeometry(0.032, 0.0045, 0.005);
  const leftBrow = new THREE.Mesh(browGeo, hairMat);
  leftBrow.position.set(-0.043, 0.044, 0.126);
  leftBrow.rotation.y = -0.32;
  leftBrow.rotation.z = preset === 'prosecutor' ? -0.10 : 0.04;
  head.add(leftBrow);

  const rightBrow = new THREE.Mesh(browGeo, hairMat);
  rightBrow.position.set(0.043, 0.044, 0.126);
  rightBrow.rotation.y = 0.32;
  rightBrow.rotation.z = preset === 'prosecutor' ? 0.10 : -0.04;
  head.add(rightBrow);

  // Optional Noir Wire-Rim / Tactical Glasses / Splinter Cell Tri-Focal Goggles
  if (preset === 'player') {
    const goggleFrameMat = new THREE.MeshPhongMaterial({ color: 0x0f141c, specular: 0x475569, shininess: 60 });
    const goggleBand = new THREE.Mesh(new THREE.CylinderGeometry(0.146, 0.146, 0.036, 14), goggleFrameMat);
    goggleBand.position.set(0, 0.024, 0);
    head.add(goggleBand);

    const lensMat = new THREE.MeshBasicMaterial({ color: 0x22c55e });
    const triPositions: [number, number, number][] = [
      [-0.044, 0.019, 0.145],
      [0.044, 0.019, 0.145],
      [0.0, 0.046, 0.142]
    ];
    triPositions.forEach(([lx, ly, lz]) => {
      const housing = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.024, 8), goggleFrameMat);
      housing.rotation.x = Math.PI / 2;
      housing.position.set(lx, ly, lz - 0.008);
      head.add(housing);

      const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.01, 8), lensMat);
      lens.rotation.x = Math.PI / 2;
      lens.position.set(lx, ly, lz + 0.004);
      lens.name = 'trifocal_lens';
      head.add(lens);
    });
  } else if (showGlasses) {
    const isTactical = preset === 'vault_guard' || preset === 'boss_vault';
    const frameMat = new THREE.MeshPhongMaterial({
      color: isTactical ? 0x111827 : 0xd4aa63,
      specular: 0xfff0cc,
      shininess: 80
    });
    if (isTactical) {
      const visor = new THREE.Mesh(
        new THREE.BoxGeometry(0.125, 0.028, 0.018),
        new THREE.MeshPhongMaterial({
          color: preset === 'boss_vault' ? 0x991b1b : 0x0f172a,
          emissive: preset === 'boss_vault' ? 0x450a0a : 0x000000,
          specular: 0xffffff,
          shininess: 110
        })
      );
      visor.position.set(0, 0.019, 0.141);
      head.add(visor);
    } else {
      [-0.043, 0.043].forEach((gx, idx) => {
        const rim = new THREE.Mesh(new THREE.TorusGeometry(0.023, 0.0028, 6, 14), frameMat);
        rim.position.set(gx, 0.017, 0.143);
        rim.rotation.y = idx === 0 ? -0.18 : 0.18;
        head.add(rim);
      });
      const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.0032, 0.0032), frameMat);
      bridge.position.set(0, 0.019, 0.146);
      head.add(bridge);
    }
  }

  // PS2 Texture-Swapped Mouth Overlay Card (no detached nutcracker jaw!)
  const mouthGeo = createCurvedFacePatchGeometry(0.046, 0.032, 2.8, false);
  const mouthMat = new THREE.MeshPhongMaterial({
    map: mouthTextures[0],
    transparent: true,
    depthWrite: false,
    alphaTest: 0.04,
    specular: 0x161210,
    shininess: 8
  });
  const mouthMesh = new THREE.Mesh(mouthGeo, mouthMat);
  mouthMesh.position.set(0, -0.056, 0.122);
  mouthMesh.rotation.x = 0.24;
  head.add(mouthMesh);

  // Lightweight jaw group retained cleanly for subtle micro-nod compatibility
  const jaw = new THREE.Group();
  jaw.position.set(0, -0.062, 0.03);
  head.add(jaw);

  // 5. Layered Low-Poly PS2 Hair & Noir Hat Silhouettes
  const hairCap = new THREE.Mesh(
    new THREE.SphereGeometry(0.148, 14, 10, -Math.PI / 2, Math.PI * 2, 0, Math.PI * 0.56),
    hairMat
  );
  hairCap.scale.set(isFemale ? 0.91 : 0.95, 1.06, 1.00);
  hairCap.position.set(0, 0.016, -0.014);
  hairCap.rotation.x = -0.18;
  head.add(hairCap);

  // Subtle sideburns framing temples cleanly
  [-1, 1].forEach((s) => {
    const sideburn = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.008, 0.085, 5), hairMat);
    sideburn.scale.set(0.55, 1.0, 1.3);
    sideburn.position.set(s * (isFemale ? 0.122 : 0.128), 0.008, 0.025);
    head.add(sideburn);
  });

  if (hairStyle === 'bob') {
    [-1, 1].forEach((s) => {
      const sideDrape = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.032, 0.19, 6), hairMat);
      sideDrape.scale.set(0.65, 1.0, 1.55);
      sideDrape.position.set(s * 0.114, -0.038, -0.022);
      sideDrape.rotation.z = s * 0.11;
      head.add(sideDrape);

      // Soft angled bangs framing upper forehead
      const bang = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.014, 0.075, 5), hairMat);
      bang.scale.set(1.2, 1.0, 0.5);
      bang.position.set(s * 0.048, 0.105, 0.108);
      bang.rotation.z = -s * 0.52;
      bang.rotation.x = -0.22;
      head.add(bang);
    });
    const backHair = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.125, 0.21, 8), hairMat);
    backHair.scale.set(0.95, 1.0, 0.55);
    backHair.position.set(0, -0.045, -0.095);
    head.add(backHair);
  } else if (hairStyle === 'bun') {
    const bun = new THREE.Mesh(new THREE.SphereGeometry(0.062, 10, 8), hairMat);
    bun.scale.set(0.95, 0.9, 0.9);
    bun.position.set(0, 0.045, -0.155);
    head.add(bun);

    [-1, 1].forEach((s) => {
      const wave = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.012, 0.072, 5), hairMat);
      wave.position.set(s * 0.052, 0.105, 0.106);
      wave.rotation.z = -s * 0.55;
      wave.rotation.x = -0.22;
      head.add(wave);
    });
  } else if (hairStyle === 'slick') {
    // Sleek swept-back PS2 crest (no floating rectangular block)
    const crest = new THREE.Mesh(new THREE.CylinderGeometry(0.064, 0.078, 0.15, 8), hairMat);
    crest.rotation.x = Math.PI / 2 - 0.18;
    crest.scale.set(1.05, 1.0, 0.55);
    crest.position.set(0, 0.125, 0.015);
    head.add(crest);
  } else if (hairStyle === 'short') {
    // Layered front texture lock
    const frontFringe = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.018, 0.095, 6), hairMat);
    frontFringe.rotation.z = 0.95;
    frontFringe.rotation.x = -0.28;
    frontFringe.scale.set(0.55, 1.0, 1.1);
    frontFringe.position.set(-0.015, 0.112, 0.096);
    head.add(frontFringe);
  } else if (hairStyle === 'tousled') {
    // Late-2000s PS2 protagonist parted bangs (Leon Kennedy / Dante / Phoenix vibe)
    [-1, 1].forEach((s) => {
      const lock = new THREE.Mesh(new THREE.ConeGeometry(0.034, 0.115, 5), hairMat);
      lock.position.set(s * 0.048, 0.088, 0.116);
      lock.rotation.z = s * 0.42;
      lock.rotation.x = Math.PI + 0.25;
      head.add(lock);
    });
    const nape = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.125, 0.11, 8), hairMat);
    nape.position.set(0, -0.055, -0.09);
    head.add(nape);
  } else if (hairStyle === 'spiky') {
    for (let k = -2; k <= 2; k++) {
      const spike = new THREE.Mesh(new THREE.ConeGeometry(0.032, 0.11, 5), hairMat);
      spike.position.set(k * 0.036, 0.138, 0.04 - Math.abs(k) * 0.015);
      spike.rotation.z = -k * 0.22;
      spike.rotation.x = 0.25;
      head.add(spike);
    }
  } else if (hairStyle === 'cap') {
    const capMat = new THREE.MeshPhongMaterial({ color: 0x161a24, specular: 0x262c3a, shininess: 18 });
    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(0.152, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.52),
      capMat
    );
    dome.position.set(0, 0.025, 0);
    head.add(dome);
    const bill = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.014, 10, 1, false, -0.8, 1.6), capMat);
    bill.position.set(0, 0.058, 0.11);
    bill.rotation.x = 0.12;
    head.add(bill);
  } else if (hairStyle === 'fedora') {
    const brimMat = new THREE.MeshPhongMaterial({ color: 0x181a20, specular: 0x262933, shininess: 12 });
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.23, 0.24, 0.016, 16), brimMat);
    brim.position.set(0, 0.112, 0.012);
    brim.rotation.x = 0.09;
    head.add(brim);

    const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.118, 0.14, 0.105, 12), brimMat);
    crown.position.set(0, 0.162, 0);
    crown.rotation.x = 0.09;
    head.add(crown);

    const hatBand = new THREE.Mesh(new THREE.CylinderGeometry(0.142, 0.144, 0.022, 12), accentMat);
    hatBand.position.set(0, 0.124, 0.004);
    hatBand.rotation.x = 0.09;
    head.add(hatBand);
  }

  const rig: CharacterRig = {
    pelvis,
    torso,
    head,
    jaw,
    mouthMesh,
    mouthTextures,
    leftBrow,
    rightBrow,
    leftEyelid,
    rightEyelid,
    leftShoulder,
    leftElbow,
    rightShoulder,
    rightElbow,
    leftLeg,
    leftKnee,
    rightLeg,
    rightKnee,
    coatLeftTail,
    coatRightTail,
    gavelProp,
    uvTorchProp,
    flashlightProp,
    briefcaseProp,
    hitFlashMats: [coatMat, faceMat, trouserMat],
    disposableTextures
  };
  group.userData.rig = rig;

  if (preset === 'boss_alley' || preset === 'boss_vault') {
    group.scale.setScalar(1.08);
    const aura = new THREE.Mesh(
      new THREE.RingGeometry(0.58, 0.68, 24),
      new THREE.MeshBasicMaterial({
        color: 0xef4444,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.65
      })
    );
    aura.rotation.x = -Math.PI / 2;
    aura.position.y = 0.03;
    group.add(aura);
  }

  attachContactShadow(group, options.shadowTex, 0.56);
  return group;
}

/**
 * Composite 6-part Noir Streetlamp (base plinth, fluted pole, arm, glass housing, glowing filament).
 */
export function createStreetLamp(shadowTex: THREE.Texture): THREE.Group {
  const group = new THREE.Group();
  const ironMat = new THREE.MeshStandardMaterial({
    color: 0x1b1f27,
    roughness: 0.42,
    metalness: 0.85
  });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0xffe4b5,
    emissive: 0xffb347,
    emissiveIntensity: 0.85,
    roughness: 0.15,
    metalness: 0.1
  });

  const plinth = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.32, 0.35, 8), ironMat);
  plinth.position.y = 0.175;
  plinth.castShadow = true;
  group.add(plinth);

  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.1, 3.8, 10), ironMat);
  pole.position.y = 2.05;
  pole.castShadow = true;
  group.add(pole);

  const arm = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.08, 0.08), ironMat);
  arm.position.set(0.38, 3.88, 0);
  group.add(arm);

  const cap = new THREE.Mesh(new THREE.ConeGeometry(0.26, 0.2, 8), ironMat);
  cap.position.set(0.74, 3.84, 0);
  group.add(cap);

  const bulb = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.12, 0.34, 8), glassMat);
  bulb.position.set(0.74, 3.6, 0);
  group.add(bulb);

  attachContactShadow(group, shadowTex, 0.55);
  return group;
}

/**
 * Composite 6-part Evidence Inspection Pedestal / Crate with Exhibit Folio & UV Beacon.
 */
export function createEvidenceStation(options: {
  docTexture: THREE.CanvasTexture;
  uvColor: number;
  shadowTex: THREE.Texture;
}): {
  group: THREE.Group;
  folioMesh: THREE.Mesh;
  beaconRing: THREE.Mesh;
} {
  const group = new THREE.Group();
  const woodMat = new THREE.MeshStandardMaterial({
    color: 0x2c201a,
    roughness: 0.72,
    metalness: 0.08
  });
  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xd4a359,
    roughness: 0.28,
    metalness: 0.82
  });

  // Base pedestal
  const base = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.1, 0.78), woodMat);
  base.position.y = 0.05;
  base.castShadow = true;
  group.add(base);

  const column = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.78, 0.54), woodMat);
  column.position.y = 0.49;
  column.castShadow = true;
  group.add(column);

  const tabletop = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.08, 0.72), woodMat);
  tabletop.position.y = 0.92;
  tabletop.castShadow = true;
  group.add(tabletop);

  const trim = new THREE.Mesh(new THREE.BoxGeometry(0.89, 0.03, 0.75), brassMat);
  trim.position.y = 0.88;
  group.add(trim);

  // Document folio on top
  const folioMat = new THREE.MeshStandardMaterial({
    map: options.docTexture,
    roughness: 0.55,
    metalness: 0.05,
    emissive: new THREE.Color(options.uvColor),
    emissiveIntensity: 0.18
  });
  const folioMesh = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.03, 0.54), folioMat);
  folioMesh.position.set(0, 0.98, 0);
  folioMesh.rotation.y = 0.15;
  group.add(folioMesh);

  // Subtle brass beacon ring
  const beaconRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.42, 0.02, 8, 28),
    new THREE.MeshStandardMaterial({
      color: options.uvColor,
      emissive: options.uvColor,
      emissiveIntensity: 0.9,
      roughness: 0.2,
      metalness: 0.7
    })
  );
  beaconRing.rotation.x = Math.PI / 2;
  beaconRing.position.y = 1.02;
  group.add(beaconRing);

  attachContactShadow(group, options.shadowTex, 0.68);
  return { group, folioMesh, beaconRing };
}

/**
 * Composite 5-part Marble Courthouse Column (plinth, torus collar, shaft, neck, capital).
 */
export function createMarbleColumn(height = 5.4): THREE.Group {
  const group = new THREE.Group();
  const marbleMat = new THREE.MeshStandardMaterial({
    color: 0xced3dc,
    roughness: 0.28,
    metalness: 0.08
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xc59849,
    roughness: 0.25,
    metalness: 0.86
  });

  const plinth = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.35, 0.95), marbleMat);
  plinth.position.y = 0.175;
  plinth.castShadow = true;
  group.add(plinth);

  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.42, 0.15, 16), goldMat);
  collar.position.y = 0.42;
  group.add(collar);

  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.35, height - 0.95, 16), marbleMat);
  shaft.position.y = 0.5 + (height - 0.95) / 2;
  shaft.castShadow = true;
  group.add(shaft);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.31, 0.18, 16), goldMat);
  neck.position.y = height - 0.36;
  group.add(neck);

  const capital = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.28, 0.95), marbleMat);
  capital.position.y = height - 0.14;
  group.add(capital);

  return group;
}

/**
 * Composite 6-part Filing Cabinet for Courthouse Records Vault.
 */
export function createFilingCabinet(shadowTex: THREE.Texture): THREE.Group {
  const group = new THREE.Group();
  const steelMat = new THREE.MeshStandardMaterial({
    color: 0x3b4454,
    roughness: 0.42,
    metalness: 0.65
  });
  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xd4a359,
    roughness: 0.25,
    metalness: 0.85
  });

  const body = new THREE.Mesh(new THREE.BoxGeometry(0.9, 1.85, 0.72), steelMat);
  body.position.y = 0.925;
  body.castShadow = true;
  body.receiveShadow = true;
  group.add(body);

  for (let i = 0; i < 4; i++) {
    const y = 0.3 + i * 0.42;
    const drawer = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.36, 0.04), steelMat);
    drawer.position.set(0, y, 0.365);
    group.add(drawer);

    const handle = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.04, 0.05), brassMat);
    handle.position.set(0, y, 0.39);
    group.add(handle);
  }

  attachContactShadow(group, shadowTex, 0.72);
  return group;
}

/**
 * Composite 8-part Judge's Bench with Dynamic State Seal & Gavel Block.
 */
export function createJudgesBench(
  mahoganyTex: THREE.CanvasTexture,
  sealTex: THREE.CanvasTexture,
  shadowTex: THREE.Texture
): { group: THREE.Group; sealMesh: THREE.Mesh } {
  const group = new THREE.Group();
  const woodMat = new THREE.MeshStandardMaterial({
    map: mahoganyTex,
    roughness: 0.38,
    metalness: 0.08
  });
  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xd4a359,
    roughness: 0.22,
    metalness: 0.88
  });

  // Raised dais platform
  const dais = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.3, 2.4), woodMat);
  dais.position.y = 0.2;
  dais.receiveShadow = true;
  group.add(dais);

  // Main front desk
  const frontDesk = new THREE.Mesh(new THREE.BoxGeometry(4.2, 1.1, 0.95), woodMat);
  frontDesk.position.set(0, 0.88, 0.45);
  frontDesk.castShadow = true;
  group.add(frontDesk);

  // Brass top rail
  const rail = new THREE.Mesh(new THREE.BoxGeometry(4.32, 0.07, 1.02), brassMat);
  rail.position.set(0, 1.45, 0.45);
  group.add(rail);

  // Side wings
  [-1.9, 1.9].forEach((x) => {
    const wing = new THREE.Mesh(new THREE.BoxGeometry(0.5, 1.1, 1.05), woodMat);
    wing.position.set(x, 0.88, -0.28);
    wing.castShadow = true;
    group.add(wing);
  });

  // Gavel block & mallet on top of bench
  const block = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 0.05, 16), woodMat);
  block.position.set(0.65, 1.51, 0.48);
  group.add(block);

  const mallet = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.24, 10), woodMat);
  mallet.rotation.z = Math.PI / 2;
  mallet.position.set(0.65, 1.56, 0.48);
  group.add(mallet);

  // State Court Seal mounted on front wall / backdrop
  const sealMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(0.95, 0.95, 0.06, 32),
    new THREE.MeshStandardMaterial({
      map: sealTex,
      roughness: 0.35,
      metalness: 0.45
    })
  );
  sealMesh.rotation.x = Math.PI / 2;
  sealMesh.position.set(0, 3.45, -2.35);
  group.add(sealMesh);

  attachContactShadow(group, shadowTex, 3.4);
  return { group, sealMesh };
}

/**
 * Classic PS2/GameCube additive volumetric light cone beneath lamps, chandeliers, and vault spots.
 */
export function createVolumetricCone(
  color: number,
  height = 3.5,
  bottomRadius = 1.4,
  opacity = 0.14
): THREE.Mesh {
  const geo = new THREE.ConeGeometry(bottomRadius, height, 16, 1, true);
  const mat = new THREE.MeshBasicMaterial({
    color,
    transparent: true,
    opacity,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending
  });
  const cone = new THREE.Mesh(geo, mat);
  cone.position.y = height / 2;
  return cone;
}

/**
 * Enemy sweeping floor vision cone wedge.
 */
export function createVisionCone(range: number, angleDeg: number): THREE.Mesh {
  const rad = THREE.MathUtils.degToRad(angleDeg);
  const geo = new THREE.CircleGeometry(range, 16, -rad / 2, rad);
  geo.rotateX(-Math.PI / 2);
  // Align the visible wedge with the rig's forward vector (+Z at yaw zero).
  geo.rotateY(-Math.PI / 2);
  const mat = new THREE.MeshBasicMaterial({
    color: 0xfacc15,
    transparent: true,
    opacity: 0.2,
    side: THREE.DoubleSide,
    depthWrite: false
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.y = 0.04;
  return mesh;
}

/**
 * Late-2000s PS2 low-poly Noir Sedan / Patrol Cruiser for Alley ambiance.
 */
export function createNoirSedan(shadowTex: THREE.Texture, isCruiser = false): THREE.Group {
  const group = new THREE.Group();
  const bodyMat = new THREE.MeshPhongMaterial({
    color: isCruiser ? 0x111827 : 0x1e222b,
    specular: 0x64748b,
    shininess: 68
  });
  const doorMat = new THREE.MeshPhongMaterial({
    color: isCruiser ? 0xe2e8f0 : 0x1e222b,
    specular: 0x64748b,
    shininess: 68
  });
  const glassMat = new THREE.MeshPhongMaterial({
    color: 0x0b101b,
    specular: 0x94a3b8,
    shininess: 95
  });
  const wheelMat = new THREE.MeshPhongMaterial({ color: 0x111115, specular: 0x222228, shininess: 20 });

  const chassis = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.58, 4.35), bodyMat);
  chassis.position.y = 0.54;
  chassis.castShadow = true;
  group.add(chassis);

  if (isCruiser) {
    const cruiserDoors = new THREE.Mesh(new THREE.BoxGeometry(1.94, 0.52, 1.85), doorMat);
    cruiserDoors.position.set(0, 0.55, 0.05);
    group.add(cruiserDoors);

    const lightbarRed = new THREE.Mesh(
      new THREE.BoxGeometry(0.55, 0.11, 0.24),
      new THREE.MeshBasicMaterial({ color: 0xef4444 })
    );
    lightbarRed.position.set(-0.32, 1.38, -0.1);
    group.add(lightbarRed);

    const lightbarBlue = new THREE.Mesh(
      new THREE.BoxGeometry(0.55, 0.11, 0.24),
      new THREE.MeshBasicMaterial({ color: 0x3b82f6 })
    );
    lightbarBlue.position.set(0.32, 1.38, -0.1);
    group.add(lightbarBlue);
  }

  const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.5, 2.2), glassMat);
  cabin.position.set(0, 1.06, -0.12);
  cabin.castShadow = true;
  group.add(cabin);

  const roof = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.08, 1.8), isCruiser ? doorMat : bodyMat);
  roof.position.set(0, 1.32, -0.15);
  group.add(roof);

  // Headlights & Taillights
  [-0.65, 0.65].forEach((x) => {
    const headL = new THREE.Mesh(
      new THREE.BoxGeometry(0.32, 0.14, 0.06),
      new THREE.MeshBasicMaterial({ color: 0xfef3c7 })
    );
    headL.position.set(x, 0.58, 2.18);
    group.add(headL);

    const tailL = new THREE.Mesh(
      new THREE.BoxGeometry(0.34, 0.14, 0.06),
      new THREE.MeshBasicMaterial({ color: 0xdc2626 })
    );
    tailL.position.set(x, 0.6, -2.18);
    group.add(tailL);
  });

  // Wheels
  [
    [-0.95, 1.32],
    [0.95, 1.32],
    [-0.95, -1.32],
    [0.95, -1.32]
  ].forEach(([wx, wz]) => {
    const tire = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.24, 12), wheelMat);
    tire.rotation.z = Math.PI / 2;
    tire.position.set(wx, 0.34, wz);
    group.add(tire);
  });

  attachContactShadow(group, shadowTex, 2.3);
  return group;
}

/**
 * Alley Fire Escape Staircase & Landing for vertical PS2 noir silhouette.
 */
export function createFireEscape(): THREE.Group {
  const group = new THREE.Group();
  const ironMat = new THREE.MeshStandardMaterial({ color: 0x1e242e, roughness: 0.55, metalness: 0.72 });

  [2.6, 5.2].forEach((y, idx) => {
    const landing = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.1, 3.6), ironMat);
    landing.position.set(0, y, 0);
    group.add(landing);

    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.75, 3.6), ironMat);
    rail.position.set(0.68, y + 0.4, 0);
    group.add(rail);

    if (idx === 0) {
      const stair = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.08, 3.1), ironMat);
      stair.position.set(0.2, 3.9, 0);
      stair.rotation.x = 0.72;
      group.add(stair);
    }
  });
  return group;
}

/**
 * Clue Inspection Terminal / UV Cipher Board.
 */
export function createClueBoard(
  glyphTex: THREE.CanvasTexture,
  uvActive: boolean,
  shadowTex: THREE.Texture
): { group: THREE.Group; boardMesh: THREE.Mesh; ringMesh: THREE.Mesh } {
  const group = new THREE.Group();
  const postMat = new THREE.MeshStandardMaterial({ color: 0x202736, roughness: 0.45, metalness: 0.7 });

  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.11, 1.3, 8), postMat);
  post.position.y = 0.65;
  post.castShadow = true;
  group.add(post);

  const frame = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.88, 0.1), postMat);
  frame.position.set(0, 1.45, 0);
  frame.castShadow = true;
  group.add(frame);

  const boardMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(1.06, 0.78),
    new THREE.MeshStandardMaterial({
      map: glyphTex,
      emissive: new THREE.Color(uvActive ? 0xa855f7 : 0x38bdf8),
      emissiveIntensity: uvActive ? 0.65 : 0.25,
      roughness: 0.35
    })
  );
  boardMesh.position.set(0, 1.45, 0.055);
  group.add(boardMesh);

  const ringMesh = new THREE.Mesh(
    new THREE.TorusGeometry(0.45, 0.02, 8, 24),
    new THREE.MeshBasicMaterial({ color: uvActive ? 0xa855f7 : 0x38bdf8 })
  );
  ringMesh.rotation.x = Math.PI / 2;
  ringMesh.position.y = 0.05;
  group.add(ringMesh);

  attachContactShadow(group, shadowTex, 0.65);
  return { group, boardMesh, ringMesh };
}

/**
 * Interactive Puzzle Lock Terminal / Security Gate or Vault Safe.
 */
export function createPuzzleTerminal(
  plateTex: THREE.CanvasTexture,
  solved: boolean,
  isVaultSafe: boolean,
  shadowTex: THREE.Texture
): { group: THREE.Group; statusLed: THREE.Mesh; doorGroup: THREE.Group; wheel?: THREE.Mesh } {
  const group = new THREE.Group();
  const steelMat = new THREE.MeshStandardMaterial({ color: 0x242c3a, roughness: 0.38, metalness: 0.78 });
  const brassMat = new THREE.MeshStandardMaterial({ color: 0xd4a359, roughness: 0.25, metalness: 0.85 });

  const doorGroup = new THREE.Group();
  let wheel: THREE.Mesh | undefined;

  if (isVaultSafe) {
    const body = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.9, 1.1), steelMat);
    body.position.y = 0.95;
    body.castShadow = true;
    group.add(body);

    const door = new THREE.Mesh(new THREE.BoxGeometry(1.26, 1.65, 0.14), steelMat);
    door.position.set(0, 0.95, 0.56);
    doorGroup.add(door);

    wheel = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.035, 8, 18), brassMat);
    wheel.position.set(0, 0.95, 0.66);
    doorGroup.add(wheel);

    if (solved) {
      doorGroup.rotation.y = -1.1;
      doorGroup.position.set(-0.55, 0, 0.45);
    }
    group.add(doorGroup);
  } else {
    // Alley Security Gate & Keypad Pedestal
    const leftPost = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 2.3, 8), steelMat);
    leftPost.position.set(-1.35, 1.15, 0);
    group.add(leftPost);
    const rightPost = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 2.3, 8), steelMat);
    rightPost.position.set(1.35, 1.15, 0);
    group.add(rightPost);

    const gatePanel = new THREE.Mesh(
      new THREE.BoxGeometry(2.5, 1.95, 0.08),
      new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.5, metalness: 0.7, wireframe: true })
    );
    gatePanel.position.set(0, 1.05, 0);
    doorGroup.add(gatePanel);

    const gateFrame = new THREE.Mesh(new THREE.BoxGeometry(2.55, 0.12, 0.12), brassMat);
    gateFrame.position.set(0, 2.02, 0);
    doorGroup.add(gateFrame);

    if (solved) {
      doorGroup.position.x = -2.2;
    }
    group.add(doorGroup);
  }

  // Keypad / Display Plate
  const screen = new THREE.Mesh(
    new THREE.BoxGeometry(0.82, 0.42, 0.08),
    new THREE.MeshStandardMaterial({
      map: plateTex,
      emissive: solved ? 0x10b981 : 0xf59e0b,
      emissiveIntensity: 0.35
    })
  );
  screen.position.set(isVaultSafe ? 0 : 1.35, isVaultSafe ? 1.55 : 1.35, isVaultSafe ? 0.63 : 0.14);
  group.add(screen);

  const statusLed = new THREE.Mesh(
    new THREE.SphereGeometry(0.09, 10, 8),
    new THREE.MeshBasicMaterial({ color: solved ? 0x10b981 : 0xef4444 })
  );
  statusLed.position.set(isVaultSafe ? 0.55 : 1.35, isVaultSafe ? 1.75 : 2.35, isVaultSafe ? 0.6 : 0);
  group.add(statusLed);

  attachContactShadow(group, shadowTex, 1.4);
  return { group, statusLed, doorGroup, wheel };
}

/**
 * Splinter Cell Wall/Ceiling Security Camera with sweeping FOV cone.
 */
export function createSecurityCamera(): {
  group: THREE.Group;
  headGroup: THREE.Group;
  cone: THREE.Mesh;
  led: THREE.Mesh;
} {
  const group = new THREE.Group();
  const metalMat = new THREE.MeshStandardMaterial({ color: 0x1e2530, roughness: 0.4, metalness: 0.8 });

  const mount = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.18, 0.28), metalMat);
  group.add(mount);

  const headGroup = new THREE.Group();
  headGroup.position.set(0, -0.08, 0.18);
  group.add(headGroup);

  const body = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.16, 0.36), metalMat);
  headGroup.add(body);

  const led = new THREE.Mesh(
    new THREE.SphereGeometry(0.035, 8, 6),
    new THREE.MeshBasicMaterial({ color: 0xef4444 })
  );
  led.position.set(0, 0.04, 0.19);
  headGroup.add(led);

  const coneGeo = new THREE.ConeGeometry(2.2, 5.2, 14, 1, true);
  coneGeo.translate(0, -2.6, 0);
  coneGeo.rotateX(-Math.PI / 2 + 0.48);
  const cone = new THREE.Mesh(
    coneGeo,
    new THREE.MeshBasicMaterial({
      color: 0xef4444,
      transparent: true,
      opacity: 0.11,
      side: THREE.DoubleSide,
      depthWrite: false
    })
  );
  headGroup.add(cone);

  return { group, headGroup, cone, led };
}

/**
 * Tactical Stealth Cover Crate stack for Splinter Cell line-of-sight breaks.
 */
export function createCoverCrateStack(shadowTex: THREE.Texture): THREE.Group {
  const group = new THREE.Group();
  const crateMat = new THREE.MeshStandardMaterial({ color: 0x262d38, roughness: 0.72, metalness: 0.22 });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0x141820, roughness: 0.6, metalness: 0.5 });

  const c1 = new THREE.Mesh(new THREE.BoxGeometry(1.35, 1.15, 1.35), crateMat);
  c1.position.y = 0.575;
  c1.castShadow = true;
  c1.receiveShadow = true;
  group.add(c1);

  const c2 = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.85, 0.95), trimMat);
  c2.position.set(0.15, 1.575, -0.1);
  c2.rotation.y = 0.22;
  c2.castShadow = true;
  group.add(c2);

  attachContactShadow(group, shadowTex, 1.2);
  return group;
}

/**
 * Interactive Shadow Hiding Booth / Locker for Splinter Cell cover.
 */
export function createHideSpot(isVault = false, shadowTex: THREE.Texture): THREE.Group {
  const group = new THREE.Group();
  const frameMat = new THREE.MeshStandardMaterial({
    color: isVault ? 0x1e2636 : 0x171c24,
    roughness: 0.65,
    metalness: 0.45
  });
  const roof = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.12, 1.45), frameMat);
  roof.position.y = 2.15;
  group.add(roof);

  [-0.66, 0.66].forEach((sx) => {
    const wall = new THREE.Mesh(new THREE.BoxGeometry(0.12, 2.15, 1.45), frameMat);
    wall.position.set(sx, 1.075, 0);
    wall.castShadow = true;
    group.add(wall);
  });

  const back = new THREE.Mesh(new THREE.BoxGeometry(1.45, 2.15, 0.12), frameMat);
  back.position.set(0, 1.075, -0.66);
  group.add(back);

  const marker = new THREE.Mesh(
    new THREE.RingGeometry(0.32, 0.44, 16),
    new THREE.MeshBasicMaterial({ color: 0x10b981, side: THREE.DoubleSide, transparent: true, opacity: 0.65 })
  );
  marker.rotation.x = -Math.PI / 2;
  marker.position.y = 0.03;
  group.add(marker);

  attachContactShadow(group, shadowTex, 1.05);
  return group;
}

/**
 * Glowing Tactical Checkpoint Pad.
 */
export function createCheckpointBeacon(): { group: THREE.Group; ring: THREE.Mesh } {
  const group = new THREE.Group();
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(0.55, 0.72, 24),
    new THREE.MeshBasicMaterial({ color: 0x38bdf8, side: THREE.DoubleSide, transparent: true, opacity: 0.75 })
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.04;
  group.add(ring);
  return { group, ring };
}

/**
 * Courtroom Ornate Brass Chandelier with warm light glow.
 */
export function createChandelier(): THREE.Group {
  const group = new THREE.Group();
  const brassMat = new THREE.MeshStandardMaterial({ color: 0xd4a359, roughness: 0.24, metalness: 0.88 });
  const bulbMat = new THREE.MeshBasicMaterial({ color: 0xffe8b3 });

  const chain = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.4, 6), brassMat);
  chain.position.y = 0.7;
  group.add(chain);

  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.045, 8, 20), brassMat);
  ring.rotation.x = Math.PI / 2;
  group.add(ring);

  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 6), bulbMat);
    bulb.position.set(Math.cos(a) * 0.95, 0.12, Math.sin(a) * 0.95);
    group.add(bulb);
  }
  return group;
}
