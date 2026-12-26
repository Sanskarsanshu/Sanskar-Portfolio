"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { ribbonStore } from "@/lib/ribbon-store";
import {
  buildRibbonRail,
  createRibbonCards,
  getVanteTanH,
  GZ,
  updateCardsForProgress,
  type RibbonCardRuntime,
} from "@/lib/ribbon-engine";

/**
 * Mounted INSIDE FrozenKeyboard's R3F <Canvas> on desktop so the curved 3D
 * card ribbon and the 3D keyboard share the exact same WebGL depth buffer.
 *
 * - Camera sits at ~11.67 units from the centered keyboard at (0, 0, 0).
 * - Near pass of the Vante rail sweeps at depth ~5.4 (physically IN FRONT of
 *   the keyboard).
 * - Far pass of the rail runs at depth ~24 (physically BEHIND the keyboard).
 * - Side turns wrap around |x_cam| ≈ 3.3 while the keyboard spans ±1.1, so the
 *   ribbon literally revolves around the 3D keyboard with zero collisions.
 * - Final 3×2 grid settles cleanly at depth 8 (in front of the receded
 *   keyboard) and tracks vertical exit scrolling in 1:1 pixel lockstep.
 */
export default function OtherProjectsRibbon3D() {
  const groupRef = useRef<THREE.Group>(null);
  const cardsRef = useRef<RibbonCardRuntime[]>([]);
  const itemsSigRef = useRef<string>("");
  const { camera, size } = useThree();

  const rail = useMemo(() => buildRibbonRail(), []);

  useEffect(() => {
    const group = groupRef.current;
    return () => {
      for (const c of cardsRef.current) {
        group?.remove(c.mesh);
        c.dispose();
      }
      cardsRef.current = [];
    };
  }, []);

  useFrame(() => {
    const group = groupRef.current;
    if (!group) return;

    // Lazily (re)build card meshes whenever ribbonStore.items changes
    const items = ribbonStore.items;
    const sig = items.map((it) => `${it.id}:${it.src}`).join("|");
    if (sig !== itemsSigRef.current) {
      for (const c of cardsRef.current) {
        group.remove(c.mesh);
        c.dispose();
      }
      cardsRef.current = items.length > 0 ? createRibbonCards(items) : [];
      for (const c of cardsRef.current) {
        group.add(c.mesh);
      }
      itemsSigRef.current = sig;
    }

    // Exact Vante smoothing: p += (target - p) * 0.09
    ribbonStore.p += (ribbonStore.target - ribbonStore.p) * 0.09;
    if (Math.abs(ribbonStore.target - ribbonStore.p) < 0.00005) {
      ribbonStore.p = ribbonStore.target;
    }

    // Notify DOM headline/caption/rule listeners on the exact same frame
    for (const fn of ribbonStore.frameListeners) {
      fn(ribbonStore.p);
    }

    const cards = cardsRef.current;
    if (cards.length === 0) return;

    const asp = size.height > 0 ? size.width / size.height : 16 / 9;
    const persp = camera as THREE.PerspectiveCamera;
    const tanCam = Math.tan(((persp.fov || 22) * Math.PI) / 360);
    const tanVante = getVanteTanH(asp);
    const k = tanCam / tanVante;

    // Anchor the ribbon coordinate space to the camera so (0, 0, -11.67) is
    // dead-center on the 3D keyboard, while scaling X/Y by k preserves Vante's
    // exact screen-space framing under FrozenKeyboard's 22° lens.
    group.position.copy(camera.position);
    group.quaternion.copy(camera.quaternion);
    group.scale.set(k, k, 1);

    // Convert sticky-stage exit/entry vertical pixel shift into Vante world
    // units on the grid plane (z = -GZ) so the landed 3×2 grid scrolls smoothly
    // off the top of the screen in 1:1 lockstep with the DOM section.
    const vhVante = 2 * GZ * tanVante;
    const yOffsetWorld =
      size.height > 0 ? -(ribbonStore.stageOffsetPx / size.height) * vhVante : 0;

    ribbonStore.rects = updateCardsForProgress(
      cards,
      rail,
      ribbonStore.p,
      asp,
      ribbonStore.active,
      ribbonStore.stageOpacity,
      ribbonStore.hoveredIndex,
      yOffsetWorld
    );
  });

  return <group ref={groupRef} />;
}
