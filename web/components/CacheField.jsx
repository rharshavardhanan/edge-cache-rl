"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useReducedMotion } from "motion/react";
import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";

const COLS = 25;
const ROWS = 5;
const COUNT = COLS * ROWS;
const GAP = 1.16;

function Wall({ reduce }) {
  const mesh = useRef(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const color = useMemo(() => new THREE.Color(), []);
  const base = useMemo(() => new THREE.Color("#161a20"), []);
  const accent = useMemo(() => new THREE.Color("#21c98d"), []);
  const { pointer } = useThree();

  const tiles = useMemo(() => {
    let s = 7;
    const rnd = () => {
      s = (s * 1103515245 + 12345) & 0x7fffffff;
      return s / 0x7fffffff;
    };
    return Array.from({ length: COUNT }, (_, i) => ({
      ttl: 1.5 + rnd() * 14,
      flash: 0,
      delay: (i % COLS) * 0.018 + Math.floor(i / COLS) * 0.06 + rnd() * 0.12,
      warmth: 0.55 + rnd() * 0.45,
    }));
  }, []);

  const elapsed = useRef(0);

  useFrame((state, delta) => {
    const m = mesh.current;
    if (!m) return;

    const d = Math.min(delta, 0.05);
    elapsed.current += d;
    const t = elapsed.current;

    if (!reduce) {
      m.rotation.y += (pointer.x * 0.18 - m.rotation.y) * 0.045;
      m.rotation.x += (-pointer.y * 0.1 + 0.12 - m.rotation.x) * 0.045;
    }

    for (let i = 0; i < COUNT; i++) {
      const tile = tiles[i];
      const col = i % COLS;
      const row = Math.floor(i / COLS);

      const local = reduce
        ? 1
        : Math.max(0, Math.min(1, (t - tile.delay) / 0.85));
      const ease = 1 - Math.pow(1 - local, 4);

      if (!reduce) {
        tile.ttl -= d;
        if (tile.ttl <= 0) {
          tile.flash = 1;
          tile.warmth = 0.55 + Math.random() * 0.45;
          tile.ttl = 4 + Math.random() * 16;
        }
        tile.flash *= Math.pow(0.12, d);
      }

      const bob = reduce ? 0 : Math.sin(t * 0.7 + col * 0.35 + row * 0.5) * 0.055;

      dummy.position.set(
        (col - (COLS - 1) / 2) * GAP,
        (row - (ROWS - 1) / 2) * GAP,
        bob + (1 - ease) * -3.2 + tile.flash * 0.85,
      );
      const s = ease * (1 - tile.flash * 0.28);
      dummy.scale.setScalar(s * 0.94);
      dummy.updateMatrix();
      m.setMatrixAt(i, dummy.matrix);

      color.copy(base).multiplyScalar(tile.warmth);
      if (tile.flash > 0.002) color.lerp(accent, Math.min(1, tile.flash));
      color.multiplyScalar(ease);
      m.setColorAt(i, color);
    }

    m.instanceMatrix.needsUpdate = true;
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
  });

  return (
    <instancedMesh ref={mesh} args={[undefined, undefined, COUNT]}>
      <boxGeometry args={[1, 1, 0.16]} />
      <meshBasicMaterial toneMapped={false} />
    </instancedMesh>
  );
}

export function CacheField({ className = "" }) {
  const reduce = useReducedMotion() ?? false;
  const hostRef = useRef(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = hostRef.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([entry]) => setVisible(entry.isIntersecting),
      { rootMargin: "160px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <div ref={hostRef} className={className} aria-hidden="true" role="presentation">
      <Canvas
        frameloop={visible ? "always" : "never"}
        dpr={[1, 1.75]}
        gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
        camera={{ position: [0, 0, 21], fov: 34 }}
      >
        <Wall reduce={reduce} />
      </Canvas>
    </div>
  );
}
