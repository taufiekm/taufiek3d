import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { ZONE_BY_ID } from '../../data/portfolioData';
import { usePortfolioStore } from '../../store/usePortfolioStore';
import { getTerrainHeight } from '../../utils/terrain';
import { roverRuntime } from '../../utils/touchInput';

interface CameraRigProps {
  roverRef: React.MutableRefObject<THREE.Group | null>;
}

export function CameraRig({ roverRef }: CameraRigProps) {
  const { camera, gl, size } = useThree();
  const hasStarted = usePortfolioStore((s) => s.hasStarted);
  const openOverlay = usePortfolioStore((s) => s.openOverlay);

  const azimuthRef = useRef(0.18);
  const polarRef = useRef(0.82);
  const distanceRef = useRef(22.5);
  const isDraggingRef = useRef(false);
  const lastPointerRef = useRef({ x: 0, y: 0 });
  const arrivalPos = ZONE_BY_ID.arrival.position;
  const lookAtRef = useRef(new THREE.Vector3(arrivalPos[0] - 2.4, 1.35, arrivalPos[2] - 1.9));

  const desiredCamPos = useMemo(() => new THREE.Vector3(), []);
  const desiredLookAt = useMemo(() => new THREE.Vector3(), []);

  useEffect(() => {
    const dom = gl.domElement;
    let pinchStartDist: number | null = null;
    let pinchStartZoom = distanceRef.current;

    const getTouchDist = (t1: Touch, t2: Touch) =>
      Math.hypot(t2.clientX - t1.clientX, t2.clientY - t1.clientY);

    const onPointerDown = (e: PointerEvent) => {
      if (e.button !== 0 && e.button !== 2) return;
      if (pinchStartDist !== null) return;
      isDraggingRef.current = true;
      lastPointerRef.current = { x: e.clientX, y: e.clientY };
    };
    const onPointerMove = (e: PointerEvent) => {
      if (!isDraggingRef.current || pinchStartDist !== null) return;
      const dx = e.clientX - lastPointerRef.current.x;
      const dy = e.clientY - lastPointerRef.current.y;
      lastPointerRef.current = { x: e.clientX, y: e.clientY };
      azimuthRef.current -= dx * 0.0052;
      polarRef.current = THREE.MathUtils.clamp(polarRef.current - dy * 0.004, 0.36, 1.18);
    };
    const onPointerUp = () => {
      isDraggingRef.current = false;
    };
    const onWheel = (e: WheelEvent) => {
      distanceRef.current = THREE.MathUtils.clamp(
        distanceRef.current + e.deltaY * 0.018,
        10.5,
        68
      );
    };
    const onTouchStart = (e: TouchEvent) => {
      if (e.touches.length === 2) {
        isDraggingRef.current = false;
        pinchStartDist = getTouchDist(e.touches[0], e.touches[1]);
        pinchStartZoom = distanceRef.current;
      }
    };
    const onTouchMove = (e: TouchEvent) => {
      if (e.touches.length === 2 && pinchStartDist && pinchStartDist > 10) {
        const curDist = getTouchDist(e.touches[0], e.touches[1]);
        const ratio = pinchStartDist / curDist;
        distanceRef.current = THREE.MathUtils.clamp(pinchStartZoom * ratio, 10.5, 68);
      }
    };
    const onTouchEnd = (e: TouchEvent) => {
      if (e.touches.length < 2) pinchStartDist = null;
    };

    dom.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    dom.addEventListener('wheel', onWheel, { passive: true });
    dom.addEventListener('touchstart', onTouchStart, { passive: true });
    dom.addEventListener('touchmove', onTouchMove, { passive: true });
    dom.addEventListener('touchend', onTouchEnd);
    return () => {
      dom.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      dom.removeEventListener('wheel', onWheel);
      dom.removeEventListener('touchstart', onTouchStart);
      dom.removeEventListener('touchmove', onTouchMove);
      dom.removeEventListener('touchend', onTouchEnd);
    };
  }, [gl]);

  useFrame((_, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05);
    const smoothing = 1 - Math.exp(-4.2 * delta);

    const isPortraitMobile = size.width < 768 && size.height > size.width;

    if (!hasStarted) {
      // Scene 01 Arrival framing: place the UFO rover clearly on the right half
      // on desktop, or centered in the upper half above the bottom card on mobile.
      const ap = ZONE_BY_ID.arrival.position;
      if (isPortraitMobile) {
        desiredCamPos.set(ap[0] + 1.8, 3.6, ap[2] + 9.4);
        desiredLookAt.set(ap[0], -1.85, ap[2] - 1.2);
      } else {
        desiredCamPos.set(ap[0] + 3.2, 4.1, ap[2] + 7.7);
        desiredLookAt.set(ap[0] - 2.4, 1.35, ap[2] - 1.9);
      }
    } else if (openOverlay !== 'none') {
      // Showcase camera angle when a zone modal/demo is open
      const z = ZONE_BY_ID[openOverlay];
      const groundY = getTerrainHeight(z.position[0], z.position[2]);
      desiredLookAt.set(z.position[0], groundY + 1.6, z.position[2]);
      desiredCamPos.set(
        z.position[0] + z.cameraOffset[0],
        groundY + z.cameraOffset[1],
        z.position[2] + z.cameraOffset[2]
      );
    } else {
      // Smooth third-person orbit follow around the rover
      const roverPos = roverRef.current
        ? roverRef.current.position
        : new THREE.Vector3(...ZONE_BY_ID.arrival.position);
      const dist = isPortraitMobile ? distanceRef.current * 1.15 : distanceRef.current;
      const polar = polarRef.current;
      const az = azimuthRef.current;

      desiredLookAt.set(
        roverPos.x,
        isPortraitMobile ? roverPos.y - 0.55 : roverPos.y + 1.15,
        roverPos.z
      );
      desiredCamPos.set(
        desiredLookAt.x + Math.sin(az) * Math.sin(polar) * dist,
        desiredLookAt.y + Math.cos(polar) * dist,
        desiredLookAt.z + Math.cos(az) * Math.sin(polar) * dist
      );
    }

    camera.position.lerp(desiredCamPos, smoothing);
    lookAtRef.current.lerp(desiredLookAt, smoothing);
    camera.lookAt(lookAtRef.current);

    // Subtle dynamic FOV kick during boost for exhilarating game feel
    if ((camera as THREE.PerspectiveCamera).isPerspectiveCamera) {
      const pCam = camera as THREE.PerspectiveCamera;
      const baseFov = isPortraitMobile ? 47 : 44;
      const boostKick =
        hasStarted && openOverlay === 'none' && roverRuntime.boosting && roverRuntime.speedRatio > 0.15
          ? 5.2
          : 0;
      const targetFov = baseFov + boostKick;
      if (Math.abs(pCam.fov - targetFov) > 0.01) {
        pCam.fov = THREE.MathUtils.lerp(pCam.fov, targetFov, 1 - Math.exp(-5.5 * delta));
        pCam.updateProjectionMatrix();
      }
    }
  });

  return null;
}
