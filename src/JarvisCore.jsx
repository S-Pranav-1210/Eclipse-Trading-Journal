
import { useEffect, useRef } from "react";
import * as THREE from "three";
import "./JarvisCore.css";

export default function JarvisCore() {
  const mountRef = useRef(null);

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;

    let renderer;
    let animationId;
    let resizeObserver;
    let lastFrame = 0;

    const scene = new THREE.Scene();

    const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 100);
    camera.position.z = 4.3;

    renderer = new THREE.WebGLRenderer({
      alpha: true,
      antialias: false,
      powerPreference: "low-power",
    });

    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.25));
    renderer.setSize(mount.clientWidth, mount.clientHeight);
    renderer.setClearColor(0x000000, 0);

    mount.appendChild(renderer.domElement);

    const core = new THREE.Group();
    scene.add(core);

    // Independent rotating electrical structure
    const mainStructure = new THREE.Group();
    core.add(mainStructure);

    // Warm orange energy palette
    const gold = new THREE.Color(0xff8a32);
    const brightGold = new THREE.Color(0xffc078);
    const dimGold = new THREE.Color(0xc94f12);

    // Create irregular 3D electrical scratches.
    function createFilaments(count, radius, minLength, maxLength, opacity) {
      const positions = [];
      const colors = [];

      for (let i = 0; i < count; i++) {
        const theta = Math.random() * Math.PI * 2;
        const phi = Math.acos(2 * Math.random() - 1);

        const start = new THREE.Vector3(
          Math.sin(phi) * Math.cos(theta),
          Math.sin(phi) * Math.sin(theta),
          Math.cos(phi)
        );

        const reference = Math.abs(start.y) < 0.9
          ? new THREE.Vector3(0, 1, 0)
          : new THREE.Vector3(1, 0, 0);

        const tangent = new THREE.Vector3()
          .crossVectors(start, reference)
          .normalize();

        const secondTangent = new THREE.Vector3()
          .crossVectors(start, tangent)
          .normalize();

        const direction = tangent
          .multiplyScalar(Math.random() - 0.5)
          .add(secondTangent.multiplyScalar(Math.random() - 0.5))
          .normalize();

        const length = minLength + Math.random() * (maxLength - minLength);
        const steps = 3 + Math.floor(Math.random() * 8);

        const previous = new THREE.Vector3();
        let hasPrevious = false;

        const colorChoice = Math.random();
        const color = colorChoice > 0.91
          ? brightGold
          : colorChoice > 0.4
            ? gold
            : dimGold;

        for (let j = 0; j <= steps; j++) {
          const t = j / steps;

          const bend =
            Math.sin(t * 13 + theta * 4) * 0.025 +
            Math.sin(t * 27 + phi * 5) * 0.012;

          const point = start.clone()
            .addScaledVector(direction, t * length + bend)
            .addScaledVector(secondTangent, Math.sin(t * 17 + theta) * 0.025)
            .normalize()
            .multiplyScalar(radius + (Math.random() - 0.5) * 0.018);

          if (hasPrevious) {
            positions.push(
              previous.x, previous.y, previous.z,
              point.x, point.y, point.z
            );

            const brightness = opacity * (0.55 + Math.random() * 0.8);

            for (let k = 0; k < 2; k++) {
              colors.push(
                color.r * brightness,
                color.g * brightness,
                color.b * brightness
              );
            }
          }

          previous.copy(point);
          hasPrevious = true;
        }
      }

      const geometry = new THREE.BufferGeometry();

      geometry.setAttribute(
        "position",
        new THREE.Float32BufferAttribute(positions, 3)
      );

      geometry.setAttribute(
        "color",
        new THREE.Float32BufferAttribute(colors, 3)
      );

      const material = new THREE.LineBasicMaterial({
        vertexColors: true,
        transparent: true,
        opacity: 0.85,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });

      const lines = new THREE.LineSegments(geometry, material);
      lines.frustumCulled = false;

      // Filaments belong to the independently rotating structure
      mainStructure.add(lines);

      return lines;
    }

    // Main tangled spherical network
    createFilaments(1800, 1, 0.025, 0.22, 0.75);

    // Dense central electrical web
    createFilaments(950, 0.53, 0.04, 0.38, 0.48);

    // Fine outer irregular traces
    createFilaments(550, 1.025, 0.015, 0.12, 0.62);

    // Bright orbital bands
    function createOrbit(radius, tube, color, opacity) {
      const geometry = new THREE.TorusGeometry(
        radius,
        tube,
        4,
        180
      );

      const material = new THREE.MeshBasicMaterial({
        color,
        transparent: true,
        opacity,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });

      const ring = new THREE.Mesh(geometry, material);
      ring.frustumCulled = false;
      core.add(ring);

      return ring;
    }

    const orbitOne = createOrbit(1.035, 0.006, 0xffc184, 0.9);
    orbitOne.rotation.set(1.33, 0.08, -0.12);

    const orbitTwo = createOrbit(0.98, 0.003, 0xffd2a0, 0.45);
    orbitTwo.rotation.set(1.48, 0.45, 0.72);

    const orbitThree = createOrbit(1.08, 0.0025, 0xe99a59, 0.35);
    orbitThree.rotation.set(0.45, 0.9, 1.1);

    // Small points of electrical energy
    const sparkPositions = [];
    const sparkColors = [];

    for (let i = 0; i < 650; i++) {
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      const radius = 0.35 + Math.random() * 0.72;

      sparkPositions.push(
        radius * Math.sin(phi) * Math.cos(theta),
        radius * Math.sin(phi) * Math.sin(theta),
        radius * Math.cos(phi)
      );

      const intensity = 0.45 + Math.random() * 0.55;

      sparkColors.push(
        1 * intensity,
        0.65 * intensity,
        0.32 * intensity
      );
    }

    const sparkGeometry = new THREE.BufferGeometry();

    sparkGeometry.setAttribute(
      "position",
      new THREE.Float32BufferAttribute(sparkPositions, 3)
    );

    sparkGeometry.setAttribute(
      "color",
      new THREE.Float32BufferAttribute(sparkColors, 3)
    );

    const sparkMaterial = new THREE.PointsMaterial({
      size: 0.009,
      vertexColors: true,
      transparent: true,
      opacity: 0.8,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      sizeAttenuation: true,
    });

    const sparks = new THREE.Points(sparkGeometry, sparkMaterial);
    core.add(sparks);

    // 1000 glowing nodes across four orbital planes
    const nodePositions = [];
    const nodeColors = [];

    const nodeCount = 1000;

    for (let i = 0; i < nodeCount; i++) {
      const angle = (i / nodeCount) * Math.PI * 2;
      const orbit = 1.12 + Math.random() * 0.18;

      const plane = i % 4;

      let x, y, z;

      if (plane === 0) {
        // Original XY orbital plane
        x = Math.cos(angle) * orbit;
        y = Math.sin(angle) * orbit;
        z = 0;
      } else if (plane === 1) {
        // Tilted XY plane
        x = Math.cos(angle) * orbit;
        y = Math.sin(angle) * orbit * 0.5;
        z = Math.sin(angle) * orbit * 0.5;
      } else if (plane === 2) {
        // Second tilted orbital plane
        x = Math.cos(angle) * orbit * 0.5;
        y = Math.sin(angle) * orbit;
        z = Math.cos(angle) * orbit * 0.5;
      } else {
        // Third orbital plane
        x = Math.cos(angle) * orbit * 0.7;
        y = 0;
        z = Math.sin(angle) * orbit;
      }

      nodePositions.push(x, y, z);

      const intensity = 0.7 + Math.random() * 0.3;

      nodeColors.push(
        1 * intensity,
        0.42 * intensity,
        0.12 * intensity
      );
    }

    const nodeGeometry = new THREE.BufferGeometry();

    nodeGeometry.setAttribute(
      "position",
      new THREE.Float32BufferAttribute(nodePositions, 3)
    );

    nodeGeometry.setAttribute(
      "color",
      new THREE.Float32BufferAttribute(nodeColors, 3)
    );

    const nodeMaterial = new THREE.PointsMaterial({
      size: 0.050,
      vertexColors: true,
      transparent: true,
      opacity: 1,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      sizeAttenuation: true,
    });

    const orbitingNodes = new THREE.Points(nodeGeometry, nodeMaterial);
    core.add(orbitingNodes);

    // Subtle mouse/touch rotation
    let targetX = 0;
    let targetY = 0;
    let dragging = false;
    let previousX = 0;
    let previousY = 0;

    const onPointerDown = (event) => {
      dragging = true;
      previousX = event.clientX;
      previousY = event.clientY;
      mount.setPointerCapture?.(event.pointerId);
    };

    const onPointerMove = (event) => {
      if (!dragging) return;

      targetY += (event.clientX - previousX) * 0.004;
      targetX += (event.clientY - previousY) * 0.004;

      previousX = event.clientX;
      previousY = event.clientY;
    };

    const onPointerUp = () => {
      dragging = false;
    };

    mount.addEventListener("pointerdown", onPointerDown);
    mount.addEventListener("pointermove", onPointerMove);
    mount.addEventListener("pointerup", onPointerUp);
    mount.addEventListener("pointercancel", onPointerUp);

    const resize = () => {
      const width = mount.clientWidth;
      const height = mount.clientHeight;

      if (!width || !height) return;

      camera.aspect = width / height;
      camera.updateProjectionMatrix();

      renderer.setSize(width, height);
    };

    resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(mount);

    // Render at approximately 30 FPS
    const animate = (timestamp) => {
      animationId = requestAnimationFrame(animate);

      if (timestamp - lastFrame < 33) return;
      lastFrame = timestamp;

      core.rotation.y += 0.0015;
      core.rotation.x += 0.00035;

      core.rotation.y += (targetY - core.rotation.y) * 0.025;
      core.rotation.x += (targetX - core.rotation.x) * 0.025;

      // Independently rotate the complete electrical structure
      mainStructure.rotation.y += 0.002;
      mainStructure.rotation.x += 0.0008;

      // Revolving orbital rings
      orbitOne.rotation.z += 0.0018;
      orbitTwo.rotation.z -= 0.0012;
      orbitThree.rotation.y += 0.0015;

      // Revolving nodes
      orbitingNodes.rotation.y += 0.009;
      orbitingNodes.rotation.x += 0.0025;

      renderer.render(scene, camera);
    };

    animationId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(animationId);
      resizeObserver?.disconnect();

      mount.removeEventListener("pointerdown", onPointerDown);
      mount.removeEventListener("pointermove", onPointerMove);
      mount.removeEventListener("pointerup", onPointerUp);
      mount.removeEventListener("pointercancel", onPointerUp);

      scene.traverse((object) => {
        object.geometry?.dispose();

        if (object.material) {
          object.material.dispose();
        }
      });

      renderer.dispose();

      if (renderer.domElement.parentNode === mount) {
        mount.removeChild(renderer.domElement);
      }
    };
  }, []);

  return <div className="jarvis-scene" ref={mountRef} />;
}
