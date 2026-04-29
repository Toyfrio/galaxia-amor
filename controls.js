// ═══ CONTROLS & ANIMATION (loaded after scene.js) ═══

// ── STATE ──
const bgMusic = new Audio("123.mp3");
bgMusic.loop = true;
const euler = new THREE.Euler(0, 0, 0, "YXZ");
const vel = new THREE.Vector3();
const keys = { w: 0, a: 0, s: 0, d: 0, sp: 0, sh: 0 };
let locked = false,
  maxSpd = 0.2,
  phase = "dark",
  gT = 0;
let proposalTriggered = false,
  sNovaT = 0,
  finalRevealed = false;
let joyX = 0,
  joyY = 0; // joystick

// ── MOBILE SETUP ──
if (isMob) {
  document.getElementById("joystick").style.display = "block";
  document.getElementById("mobile-hint").style.display = "block";
}
document.querySelector(".st").textContent = isMob
  ? "HOLA AMORCITO, TOCA CON TU DEDO, PES COJUDA ❤️❤️❤️"
  : "HOLA AMORCITO, TOCA CON TU DEDO, PES COJUDA ❤️❤️❤️";

document.querySelector(".sh").textContent = isMob
  ? "Desliza para mirar · Usa el control para acercarte al corazón"
  : "Arrastra para mirar · Acércate al corazón";

// ── POINTER LOCK (desktop) ──
let mouseDown = false;
document.addEventListener("pointerlockchange", () => {
  locked = document.pointerLockElement === canvas;
  document.getElementById("crosshair").style.opacity = locked ? "1" : "0";
});
canvas.addEventListener("mousedown", (e) => {
  if (phase !== "dark" && !locked) {
    mouseDown = true;
  }
});
canvas.addEventListener("mouseup", () => {
  mouseDown = false;
});
document.addEventListener("mousemove", (e) => {
  if (phase === "final" || phase === "supernova") return;
  if (locked) {
    euler.y -= e.movementX * 0.0016;
    euler.x -= e.movementY * 0.0016;
  } else if (mouseDown) {
    euler.y -= e.movementX * 0.003;
    euler.x -= e.movementY * 0.003;
  } else return;
  euler.x = Math.max(-1.45, Math.min(1.45, euler.x));
  camera.quaternion.setFromEuler(euler);
});
document.addEventListener("keydown", (e) => {
  if (e.code === "KeyW") keys.w = 1;
  if (e.code === "KeyS") keys.s = 1;
  if (e.code === "KeyA") keys.a = 1;
  if (e.code === "KeyD") keys.d = 1;
  if (e.code === "Space") {
    keys.sp = 1;
    e.preventDefault();
  }
  if (e.code === "ShiftLeft") keys.sh = 1;
});
document.addEventListener("keyup", (e) => {
  if (e.code === "KeyW") keys.w = 0;
  if (e.code === "KeyS") keys.s = 0;
  if (e.code === "KeyA") keys.a = 0;
  if (e.code === "KeyD") keys.d = 0;
  if (e.code === "Space") keys.sp = 0;
  if (e.code === "ShiftLeft") keys.sh = 0;
});
canvas.addEventListener(
  "wheel",
  (e) => {
    maxSpd = Math.max(0.05, Math.min(0.65, maxSpd - e.deltaY * 0.0005));
  },
  { passive: true },
);

// ── TOUCH LOOK (mobile) ──
let tLookId = null,
  tLX = 0,
  tLY = 0;
canvas.addEventListener(
  "touchstart",
  (e) => {
    if (phase === "dark") return;
    for (const t of e.changedTouches) {
      if (t.clientX > W() * 0.25) {
        // right side = look
        tLookId = t.identifier;
        tLX = t.clientX;
        tLY = t.clientY;
      }
    }
  },
  { passive: true },
);
canvas.addEventListener(
  "touchmove",
  (e) => {
    for (const t of e.changedTouches) {
      if (
        t.identifier === tLookId &&
        phase !== "final" &&
        phase !== "supernova"
      ) {
        euler.y -= (t.clientX - tLX) * 0.004;
        euler.x -= (t.clientY - tLY) * 0.004;
        euler.x = Math.max(-1.45, Math.min(1.45, euler.x));
        camera.quaternion.setFromEuler(euler);
        tLX = t.clientX;
        tLY = t.clientY;
      }
    }
  },
  { passive: true },
);
canvas.addEventListener(
  "touchend",
  (e) => {
    for (const t of e.changedTouches) {
      if (t.identifier === tLookId) tLookId = null;
    }
  },
  { passive: true },
);

// ── VIRTUAL JOYSTICK ──
const joyEl = document.getElementById("joystick");
const knob = document.getElementById("joy-knob");
let joyTouchId = null,
  joyCenter = { x: 0, y: 0 },
  joyRadius = 0;

joyEl.addEventListener(
  "touchstart",
  (e) => {
    e.stopPropagation();
    const t = e.changedTouches[0];
    joyTouchId = t.identifier;
    const r = joyEl.getBoundingClientRect();
    joyCenter = { x: r.left + r.width / 2, y: r.top + r.height / 2 };
    joyRadius = r.width / 2;
  },
  { passive: true },
);
joyEl.addEventListener(
  "touchmove",
  (e) => {
    e.stopPropagation();
    for (const t of e.changedTouches) {
      if (t.identifier === joyTouchId) {
        let dx = t.clientX - joyCenter.x,
          dy = t.clientY - joyCenter.y;
        const d = Math.hypot(dx, dy);
        if (d > joyRadius) {
          dx *= joyRadius / d;
          dy *= joyRadius / d;
        }
        joyX = dx / joyRadius;
        joyY = dy / joyRadius;
        const kOff = 30; // percent offset
        knob.style.left = 30 + joyX * kOff + "%";
        knob.style.top = 30 + joyY * kOff + "%";
      }
    }
  },
  { passive: true },
);
function resetJoy() {
  joyX = 0;
  joyY = 0;
  knob.style.left = "30%";
  knob.style.top = "30%";
  joyTouchId = null;
}
joyEl.addEventListener(
  "touchend",
  (e) => {
    e.stopPropagation();
    resetJoy();
  },
  { passive: true },
);
joyEl.addEventListener(
  "touchcancel",
  (e) => {
    e.stopPropagation();
    resetJoy();
  },
  { passive: true },
);

// ── GYROSCOPE ──
let gyroEnabled = false;
if (isMob && window.DeviceOrientationEvent) {
  const enableGyro = () => {
    window.addEventListener("deviceorientation", (e) => {
      if (!gyroEnabled || phase === "final" || phase === "supernova") return;
      if (e.gamma !== null) euler.y += -e.gamma * 0.00008;
      if (e.beta !== null) euler.x += -e.beta * 0.00005;
      euler.x = Math.max(-1.45, Math.min(1.45, euler.x));
      camera.quaternion.setFromEuler(euler);
    });
    gyroEnabled = true;
  };
  if (typeof DeviceOrientationEvent.requestPermission === "function") {
    // iOS 13+ needs permission
    canvas.addEventListener(
      "touchend",
      function once() {
        DeviceOrientationEvent.requestPermission()
          .then((r) => {
            if (r === "granted") enableGyro();
          })
          .catch(() => {});
        canvas.removeEventListener("touchend", once);
      },
      { once: true },
    );
  } else enableGyro();
}

// ── CAMERA UPDATE ──
function updateCam() {
  if (phase === "final" || phase === "supernova") return;
  const dir = new THREE.Vector3(),
    right = new THREE.Vector3(),
    up = new THREE.Vector3(0, 1, 0);
  camera.getWorldDirection(dir);
  right.crossVectors(dir, up).normalize();
  const acc = maxSpd * 0.055;
  // Desktop keys
  if (keys.w) vel.addScaledVector(dir, acc);
  if (keys.s) vel.addScaledVector(dir, -acc);
  if (keys.a) vel.addScaledVector(right, -acc);
  if (keys.d) vel.addScaledVector(right, acc);
  if (keys.sp) vel.y += acc;
  if (keys.sh) vel.y -= acc;
  // Mobile joystick
  if (Math.abs(joyY) > 0.1) vel.addScaledVector(dir, -joyY * acc * 1.5);
  if (Math.abs(joyX) > 0.1) vel.addScaledVector(right, joyX * acc * 1.5);
  vel.multiplyScalar(0.94);
  // Idle drift
  const anyInput =
    keys.w ||
    keys.s ||
    keys.a ||
    keys.d ||
    keys.sp ||
    keys.sh ||
    Math.abs(joyX) > 0.1 ||
    Math.abs(joyY) > 0.1;
  if (!anyInput) {
    vel.x += Math.sin(gT * 0.12) * 0.00025;
    vel.y += Math.cos(gT * 0.09) * 0.00015;
    vel.z += Math.sin(gT * 0.07) * 0.0001;
    // Gentle auto-drift toward center
    const toCenter = camera.position.clone().negate().normalize();
    vel.addScaledVector(toCenter, 0.0008);
  }
  camera.position.add(vel);
}

// ── NO BUTTON ESCAPE ──
const btnNo = document.getElementById("bno");
let nx = 0,
  ny = 0;
function escNo(cx, cy) {
  const r = btnNo.getBoundingClientRect(),
    bx = r.left + r.width / 2,
    by = r.top + r.height / 2;
  const d = Math.hypot(cx - bx, cy - by);
  if (d < 170) {
    const a = Math.atan2(by - cy, bx - cx),
      f = (170 - d) / 170;
    nx += Math.cos(a) * f * 25;
    ny += Math.sin(a) * f * 25;
    nx = Math.max(-W() / 2 + 100, Math.min(W() / 2 - 100, nx));
    ny = Math.max(-H() / 2 + 50, Math.min(H() / 2 - 50, ny));
    btnNo.style.transform = `translate(${nx}px,${ny}px)`;
  }
}
document.addEventListener("mousemove", (e) => {
  if (phase === "proposal") escNo(e.clientX, e.clientY);
});
document.addEventListener(
  "touchmove",
  (e) => {
    if (phase === "proposal") escNo(e.touches[0].clientX, e.touches[0].clientY);
  },
  { passive: true },
);
btnNo.addEventListener("click", (e) => {
  e.preventDefault();
  e.stopPropagation();
});
btnNo.addEventListener("touchstart", (e) => {
  e.preventDefault();
  e.stopPropagation();
});

// ── ENTER UNIVERSE ──
function enterUniverse() {
  if (phase !== "dark") return;
  bgMusic.play().catch(() => {});
  try {
    if (!isMob) canvas.requestPointerLock();
  } catch (e) {}
  const st = document.getElementById("start");
  st.classList.remove("v");
  st.classList.add("h");
  phase = "explore";
  // Look toward center
  camera.lookAt(0, 0, 0);
  euler.setFromQuaternion(camera.quaternion, "YXZ");
  const ramp = setInterval(() => {
    renderer.toneMappingExposure = Math.min(
      1.1,
      renderer.toneMappingExposure + 0.008,
    );
    if (renderer.toneMappingExposure >= 1.1) clearInterval(ramp);
  }, 30);
}
document.getElementById("start").addEventListener("click", enterUniverse);
canvas.addEventListener("click", () => {
  if (phase === "dark") enterUniverse();
});
setTimeout(() => document.getElementById("start").classList.add("v"), 600);

// ── PROPOSAL ──
function checkProposal() {
  if (proposalTriggered || phase !== "explore") return;
  if (camera.position.length() < 14) {
    proposalTriggered = true;
    phase = "proposal";
    document.getElementById("crosshair").style.opacity = "0";
    if (!isMob) document.exitPointerLock();
    document.getElementById("joystick").style.display = "none";
    setTimeout(
      () => document.getElementById("proposal").classList.add("v"),
      600,
    );
  }
}

// ── SÍ CLICK ──
document.getElementById("bsi").addEventListener("click", () => {
  phase = "supernova";
  sNovaT = 0;
  document.getElementById("proposal").classList.remove("v");
  document.getElementById("proposal").style.display = "none";
  if (bloom) bloom.strength = 1.5;
  sStars.forEach((s) => {
    s.vel.copy(s.pos).normalize().multiplyScalar(0.9);
  });
});

// ═══ ANIMATION LOOP ═══
const clock = new THREE.Clock();
function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.05);
  gT += dt * 3;
  const camPos = camera.position;

  // Star layers drift
  stFar.rotation.y = gT * 0.002;
  stFar.rotation.x = gT * 0.0005;
  stMid.rotation.y = gT * 0.004;
  stMid.rotation.x = gT * 0.001;
  stNear.rotation.y = gT * 0.006;

  updateCam();

  // Nebulae drift
  nebs.forEach((n, i) => {
    n.position.y += Math.sin(gT * 0.25 + i * 1.1) * dt * 0.1;
    n.position.x += Math.cos(gT * 0.18 + i * 0.8) * dt * 0.05;
  });

  // Ambient particles follow camera
  const ap = aGeo.attributes.position.array;
  for (let i = 0; i < AN; i++) {
    ap[i * 3] += aV[i].vx;
    ap[i * 3 + 1] += aV[i].vy;
    ap[i * 3 + 2] += aV[i].vz;
    // keep near camera
    if (Math.abs(ap[i * 3] - camPos.x) > 12) {
      ap[i * 3] = camPos.x + (Math.random() - 0.5) * 10;
      aV[i].vx *= -1;
    }
    if (Math.abs(ap[i * 3 + 1] - camPos.y) > 12) {
      ap[i * 3 + 1] = camPos.y + (Math.random() - 0.5) * 10;
      aV[i].vy *= -1;
    }
    if (Math.abs(ap[i * 3 + 2] - camPos.z) > 12) {
      ap[i * 3 + 2] = camPos.z + (Math.random() - 0.5) * 10;
      aV[i].vz *= -1;
    }
  }
  aGeo.attributes.position.needsUpdate = true;

  // Shooting stars
  const slow = phase === "proposal";
  sStars.forEach((s) => s.update(slow, camPos));

  // Proximity effect: subtle intensity increase
  const distToCore = camPos.length();
  const prox = Math.max(0, 1 - distToCore / 50);
  corePts.material.opacity = 0.6 + prox * 0.2;
  cL1.intensity = 2 + prox * 2;
  cL2.intensity = 1.5 + prox * 1.5;

  // Heart core pulse (gentle heartbeat)
  let pulse = 1 + Math.sin(gT * 1.4) * 0.06 * (1 + prox * 0.5);
  if (phase === "supernova" || phase === "final") {
    pulse += Math.pow(sNovaT, 2) * 2.0; // Exponential explosion outward
    corePts.material.opacity = Math.max(0, corePts.material.opacity - dt * 0.4); // Fade out the heart during explosion
  }
  
  const ca = cGeo.attributes.position.array;
  for (let i = 0; i < CN; i++) {
    const b = cBase[i];
    ca[i * 3] = b.x * pulse + Math.sin(gT * 0.7 + b.t) * 0.08;
    ca[i * 3 + 1] = b.y * pulse + Math.cos(gT * 0.55 + b.t) * 0.08;
    ca[i * 3 + 2] = b.z + Math.sin(gT * 0.9 + i * 0.01) * 0.04;
  }
  cGeo.attributes.position.needsUpdate = true;
  corePts.rotation.y = gT * 0.04;

  // Core glow - subtle
  const gp = 6 + Math.sin(gT * 1.4) * 1.5 + prox * 2;
  cg1.scale.setScalar(gp);
  cg1.material.opacity = 0.08 + Math.sin(gT * 1.4) * 0.03 + prox * 0.04;
  cg2.scale.setScalar(gp * 1.6);
  cg2.material.opacity = 0.04 + prox * 0.02;
  cg3.scale.setScalar(gp * 0.5);
  cg3.material.opacity = 0.06 + Math.sin(gT * 1.4) * 0.02;

  // Energy rings
  rings.forEach((r) => {
    const sc =
      r.userData.base + Math.sin(gT * r.userData.sp * 50 + r.userData.ph) * 1.2;
    r.scale.setScalar(sc * pulse);
    r.rotation.x = gT * 0.08 + r.userData.ph;
    r.rotation.y = gT * 0.06;
    r.material.opacity =
      0.05 + Math.sin(gT * 0.8 + r.userData.ph) * 0.025 + prox * 0.03;
  });

  // Dynamic FOV
  if (phase === "explore") {
    const spd = vel.length();
    camera.fov = 72 + spd * 15;
    camera.updateProjectionMatrix();
  }

  checkProposal();

  // Supernova
  if (phase === "supernova") {
    sNovaT += dt;
    if (bloom) bloom.strength = 1.5 + Math.sin(sNovaT * 2.5) * 0.8;
    renderer.toneMappingExposure = 1.1 + sNovaT * 0.15;
    camera.position.lerp(new THREE.Vector3(0, 0.5, 4), dt * 0.5);
    camera.lookAt(0, 0, 0);
    camera.fov = 72 + Math.sin(sNovaT) * 10;
    camera.updateProjectionMatrix();
    if (sNovaT > 5.5 && !finalRevealed) {
      finalRevealed = true;
      phase = "final";
      if (bloom) bloom.strength = 1.2;
      renderer.toneMappingExposure = 1.1;
      camera.fov = 72;
      camera.updateProjectionMatrix();
      finalPts.material.opacity = 1;
      setTimeout(
        () => document.getElementById("final").classList.add("v"),
        1500,
      );
    }
  }

  // Final scene
  if (phase === "final") {
    const fp = fGeo.attributes.position.array;
    for (let i = 0; i < FN; i++) {
      fp[i * 3] += (fT[i * 3] - fp[i * 3]) * 0.018;
      fp[i * 3 + 1] += (fT[i * 3 + 1] - fp[i * 3 + 1]) * 0.018;
      fp[i * 3 + 2] += (fT[i * 3 + 2] - fp[i * 3 + 2]) * 0.018;
    }
    fGeo.attributes.position.needsUpdate = true;
    erMat.opacity = Math.min(1, erMat.opacity + dt * 0.12);
    dMat.opacity = Math.min(1, dMat.opacity + dt * 0.12);
    engRing.rotation.z = gT * 0.12;
    diamond.rotation.y = gT * 0.25;
    camera.position.lerp(new THREE.Vector3(0, 1.2, 4.5), dt * 0.25);
    camera.lookAt(0, 0.3, 0);
    if (bloom) bloom.strength = 1.2 + Math.sin(gT * 0.4) * 0.2;
    cL1.intensity = Math.max(2, cL1.intensity - dt * 0.1);
  }

  doRender();
}
animate();

window.addEventListener("resize", () => {
  camera.aspect = W() / H();
  camera.updateProjectionMatrix();
  renderer.setSize(W(), H());
  if (useComposer && composer) composer.setSize(W(), H());
});
