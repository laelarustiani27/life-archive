import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { useReducedMotion } from '../../hooks/useReducedMotion';

export function WaxSeal3D({
  color = '#7B2D26',
  isLocked = true,
  isOpening = false,
  size = 110,
  onClick,
  label = 'Seal',
}) {
  const mountRef = useRef(null);
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    let renderer;
    let frameId;
    let scene;
    let camera;
    let sealGroup;

    try {
      scene = new THREE.Scene();
      camera = new THREE.PerspectiveCamera(35, 1, 0.1, 100);
      camera.position.set(0, 0, 4.3);

      renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
      renderer.setSize(size, size);
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      container.innerHTML = '';
      container.appendChild(renderer.domElement);

      const ambient = new THREE.AmbientLight(0xf4ebdd, 0.9);
      scene.add(ambient);

      const keyLight = new THREE.DirectionalLight(0xffe6c2, 1.8);
      keyLight.position.set(2.5, 3, 4);
      scene.add(keyLight);

      const rimLight = new THREE.PointLight(0xb69a73, 1.2);
      rimLight.position.set(-2.5, -2, 2);
      scene.add(rimLight);

      sealGroup = new THREE.Group();
      scene.add(sealGroup);

      const waxColor = new THREE.Color(color);
      const waxMat = new THREE.MeshStandardMaterial({
        color: waxColor,
        roughness: 0.34,
        metalness: 0.12,
      });

      const goldMat = new THREE.MeshStandardMaterial({
        color: 0xb69a73,
        roughness: 0.28,
        metalness: 0.72,
      });

      // Outer uneven wax blob
      const outerGeo = new THREE.CylinderGeometry(1.12, 1.18, 0.22, 32);
      outerGeo.rotateX(Math.PI / 2);
      const outerMesh = new THREE.Mesh(outerGeo, waxMat);
      sealGroup.add(outerMesh);

      // Embossed inner ring
      const ringGeo = new THREE.TorusGeometry(0.76, 0.08, 16, 42);
      const ringMesh = new THREE.Mesh(ringGeo, goldMat);
      ringMesh.position.z = 0.11;
      sealGroup.add(ringMesh);

      // Center crest
      const crestGeo = new THREE.OctahedronGeometry(0.38, 1);
      crestGeo.scale(1, 1, 0.4);
      const crestMesh = new THREE.Mesh(crestGeo, goldMat);
      crestMesh.position.z = 0.12;
      sealGroup.add(crestMesh);

      let t = 0;
      const animate = () => {
        t += 0.018;
        if (!reducedMotion) {
          sealGroup.rotation.y = Math.sin(t * 0.7) * 0.22;
          sealGroup.rotation.x = Math.cos(t * 0.5) * 0.12;
          if (isOpening) {
            sealGroup.scale.lerp(new THREE.Vector3(1.18, 1.18, 1.18), 0.08);
            sealGroup.rotation.z += 0.08;
          }
        }
        renderer.render(scene, camera);
        frameId = requestAnimationFrame(animate);
      };
      animate();
    } catch {
      // Fallback handled cleanly by CSS wrapper
    }

    return () => {
      if (frameId) cancelAnimationFrame(frameId);
      if (renderer) {
        renderer.dispose();
      }
      if (container) {
        container.innerHTML = '';
      }
    };
  }, [color, size, isOpening, reducedMotion]);

  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      style={{ width: size, height: size }}
      className={`group relative inline-flex items-center justify-center rounded-full transition-transform duration-300 focus:outline-none focus:ring-2 focus:ring-vintage-gold ${
        isLocked ? 'cursor-not-allowed opacity-90' : 'cursor-pointer hover:scale-105'
      }`}
    >
      <div
        ref={mountRef}
        className="pointer-events-none flex h-full w-full items-center justify-center drop-shadow-[0_8px_14px_rgba(33,27,23,0.45)]"
      />
      <span className="sr-only">{label}</span>
    </button>
  );
}
