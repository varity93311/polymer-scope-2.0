"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";

type PoreNetworkNode = {
  id: number;
  diameterUm: number;
  volumeUm3: number;
  z: number;
  y: number;
  x: number;
};

type PoreNetworkEdge = {
  source: number;
  target: number;
};

export type PoreNetwork = {
  nodes: PoreNetworkNode[];
  edges: PoreNetworkEdge[];
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function finiteNumber(value: unknown): number | null {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

export function parsePoreNetwork(value: unknown): PoreNetwork | null {
  if (!isRecord(value) || !Array.isArray(value.nodes) || !Array.isArray(value.edges)) {
    return null;
  }

  const nodes = value.nodes.flatMap((item): PoreNetworkNode[] => {
    if (!isRecord(item)) return [];
    const id = finiteNumber(item.id);
    const z = finiteNumber(item.centroid_z_um);
    const y = finiteNumber(item.centroid_y_um);
    const x = finiteNumber(item.centroid_x_um);
    if (id === null || z === null || y === null || x === null) return [];
    return [{
      id,
      z,
      y,
      x,
      diameterUm: finiteNumber(item.diameter_um) ?? 0,
      volumeUm3: finiteNumber(item.volume_um3) ?? 0,
    }];
  });
  const nodeIds = new Set(nodes.map((node) => node.id));
  const edges = value.edges.flatMap((item): PoreNetworkEdge[] => {
    if (!isRecord(item)) return [];
    const source = finiteNumber(item.source);
    const target = finiteNumber(item.target);
    if (source === null || target === null || !nodeIds.has(source) || !nodeIds.has(target)) {
      return [];
    }
    return [{ source, target }];
  });

  return { nodes, edges };
}

export function PoreNetworkView({
  network,
  className = "",
}: {
  network: PoreNetwork;
  className?: string;
}) {
  const hostRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const host = hostRef.current;
    if (!host || !network.nodes.length) return;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(38, 1, 0.01, 100);
    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      preserveDrawingBuffer: true,
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setClearColor(0xf7f8f4, 1);
    renderer.domElement.setAttribute("aria-hidden", "true");
    host.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.06;
    controls.autoRotate = true;
    controls.autoRotateSpeed = 0.55;
    controls.enablePan = false;

    scene.add(new THREE.AmbientLight(0xdff1ea, 1.7));
    const keyLight = new THREE.DirectionalLight(0xffffff, 2.6);
    keyLight.position.set(4, 6, 7);
    scene.add(keyLight);
    const fillLight = new THREE.DirectionalLight(0x65c4ad, 0.9);
    fillLight.position.set(-5, -3, -4);
    scene.add(fillLight);

    const coordinates = network.nodes.map(
      (node) => new THREE.Vector3(node.x, node.z, -node.y),
    );
    const bounds = new THREE.Box3().setFromPoints(coordinates);
    const center = bounds.getCenter(new THREE.Vector3());
    const extent = Math.max(bounds.getSize(new THREE.Vector3()).length(), 0.001);
    const scale = 3.4 / extent;
    const positions = coordinates.map((point) => point.clone().sub(center).multiplyScalar(scale));
    const diameters = network.nodes.map((node) => Math.max(0, node.diameterUm));
    const maxDiameter = Math.max(...diameters, 0.001);

    const geometry = new THREE.SphereGeometry(1, 14, 10);
    const material = new THREE.MeshStandardMaterial({
      roughness: 0.46,
      metalness: 0.08,
      vertexColors: true,
    });
    const spheres = new THREE.InstancedMesh(geometry, material, network.nodes.length);
    const matrix = new THREE.Matrix4();
    const color = new THREE.Color();
    network.nodes.forEach((node, index) => {
      const diameterRatio = diameters[index] / maxDiameter;
      const radius = 0.035 + Math.sqrt(diameterRatio) * 0.11;
      matrix.compose(
        positions[index],
        new THREE.Quaternion(),
        new THREE.Vector3(radius, radius, radius),
      );
      spheres.setMatrixAt(index, matrix);
      color.setHSL(0.46 - diameterRatio * 0.09, 0.62, 0.34 + diameterRatio * 0.2);
      spheres.setColorAt(index, color);
    });
    spheres.instanceMatrix.needsUpdate = true;
    if (spheres.instanceColor) spheres.instanceColor.needsUpdate = true;
    scene.add(spheres);

    const nodeIndex = new Map(network.nodes.map((node, index) => [node.id, index]));
    const edgePositions: number[] = [];
    network.edges.forEach((edge) => {
      const source = nodeIndex.get(edge.source);
      const target = nodeIndex.get(edge.target);
      if (source === undefined || target === undefined) return;
      edgePositions.push(
        positions[source].x,
        positions[source].y,
        positions[source].z,
        positions[target].x,
        positions[target].y,
        positions[target].z,
      );
    });
    if (edgePositions.length) {
      const edgeGeometry = new THREE.BufferGeometry();
      edgeGeometry.setAttribute(
        "position",
        new THREE.Float32BufferAttribute(edgePositions, 3),
      );
      scene.add(
        new THREE.LineSegments(
          edgeGeometry,
          new THREE.LineBasicMaterial({
            color: 0x5d8176,
            transparent: true,
            opacity: 0.42,
          }),
        ),
      );
    }

    camera.position.set(4.6, 3.2, 4.9);
    camera.lookAt(0, 0, 0);

    const resize = () => {
      const width = Math.max(1, host.clientWidth);
      const height = Math.max(1, host.clientHeight);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      renderer.setSize(width, height, false);
    };
    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(host);

    let animationFrame = 0;
    const animate = () => {
      animationFrame = window.requestAnimationFrame(animate);
      controls.update();
      renderer.render(scene, camera);
    };
    animate();

    return () => {
      window.cancelAnimationFrame(animationFrame);
      observer.disconnect();
      controls.dispose();
      scene.traverse((object) => {
        if (object instanceof THREE.Mesh || object instanceof THREE.LineSegments) {
          object.geometry.dispose();
          const objectMaterial = object.material;
          if (Array.isArray(objectMaterial)) {
            objectMaterial.forEach((item) => item.dispose());
          } else {
            objectMaterial.dispose();
          }
        }
      });
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, [network]);

  return (
    <div
      ref={hostRef}
      role="img"
      aria-label={`3D 孔隙网络，${network.nodes.length} 个节点，${network.edges.length} 条连接`}
      className={`relative min-h-48 overflow-hidden rounded-md border border-[#dce1d8] bg-[#f7f8f4] ${className}`}
    />
  );
}
