import * as THREE from 'three';
import { SimplexNoise } from './SimplexNoise.js';

export class ProceduralTerrain {
  constructor(config, planetRadius) {
    this.config = config;
    this.planetRadius = planetRadius;
    this.noise = new SimplexNoise(config.seed);
    this.chunks = new Map();
  }

  // Generate heightmap for a chunk
  generateHeightmap(chunkX, chunkZ) {
    const size = this.config.terrain.chunkSize;
    const heightmap = new Float32Array(size * size);

    for (let z = 0; z < size; z++) {
      for (let x = 0; x < size; x++) {
        const worldX = chunkX * size + x;
        const worldZ = chunkZ * size + z;

        // Use fractal brownian motion for natural looking terrain
        const height = this.noise.fbm(
          worldX * this.config.terrain.noiseScale,
          worldZ * this.config.terrain.noiseScale,
          this.config.terrain.octaves,
          this.config.terrain.persistence,
          this.config.terrain.lacunarity
        );

        // Scale height
        heightmap[z * size + x] = height * this.config.terrain.heightScale;
      }
    }

    return heightmap;
  }

  // Create mesh from heightmap
  createMeshFromHeightmap(heightmap, chunkX, chunkZ) {
    const size = this.config.terrain.chunkSize;
    const geometry = new THREE.BufferGeometry();

    const vertices = [];
    const indices = [];
    const normals = [];
    const uvs = [];

    // Generate vertices
    // Note: chunks overlap by 1 vertex at edges to avoid gaps
    for (let z = 0; z < size; z++) {
      for (let x = 0; x < size; x++) {
        const worldX = chunkX * (size - 1) + x;
        const worldZ = chunkZ * (size - 1) + z;
        const height = heightmap[z * size + x];

        vertices.push(worldX, height, worldZ);
        uvs.push(x / (size - 1), z / (size - 1));
      }
    }

    // Generate indices for triangles
    for (let z = 0; z < size - 1; z++) {
      for (let x = 0; x < size - 1; x++) {
        const topLeft = z * size + x;
        const topRight = topLeft + 1;
        const bottomLeft = (z + 1) * size + x;
        const bottomRight = bottomLeft + 1;

        // Two triangles per quad
        indices.push(topLeft, bottomLeft, topRight);
        indices.push(topRight, bottomLeft, bottomRight);
      }
    }

    // Calculate normals
    const normalArray = new Float32Array(vertices.length);
    for (let i = 0; i < indices.length; i += 3) {
      const i1 = indices[i] * 3;
      const i2 = indices[i + 1] * 3;
      const i3 = indices[i + 2] * 3;

      const v1 = new THREE.Vector3(vertices[i1], vertices[i1 + 1], vertices[i1 + 2]);
      const v2 = new THREE.Vector3(vertices[i2], vertices[i2 + 1], vertices[i2 + 2]);
      const v3 = new THREE.Vector3(vertices[i3], vertices[i3 + 1], vertices[i3 + 2]);

      const edge1 = new THREE.Vector3().subVectors(v2, v1);
      const edge2 = new THREE.Vector3().subVectors(v3, v1);
      const normal = new THREE.Vector3().crossVectors(edge1, edge2).normalize();

      normalArray[i1] += normal.x;
      normalArray[i1 + 1] += normal.y;
      normalArray[i1 + 2] += normal.z;

      normalArray[i2] += normal.x;
      normalArray[i2 + 1] += normal.y;
      normalArray[i2 + 2] += normal.z;

      normalArray[i3] += normal.x;
      normalArray[i3 + 1] += normal.y;
      normalArray[i3 + 2] += normal.z;
    }

    // Normalize the normals
    for (let i = 0; i < normalArray.length; i += 3) {
      const length = Math.sqrt(
        normalArray[i] * normalArray[i] +
        normalArray[i + 1] * normalArray[i + 1] +
        normalArray[i + 2] * normalArray[i + 2]
      );
      if (length > 0) {
        normalArray[i] /= length;
        normalArray[i + 1] /= length;
        normalArray[i + 2] /= length;
      }
    }

    geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
    geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normalArray, 3));
    geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geometry.setIndex(indices);

    // Create material with grass-like color
    const material = new THREE.MeshLambertMaterial({
      color: 0x4a9a3a,
      flatShading: false
    });

    const mesh = new THREE.Mesh(geometry, material);
    return mesh;
  }

  // Generate a terrain chunk
  generateChunk(chunkX, chunkZ) {
    const key = `${chunkX},${chunkZ}`;

    if (this.chunks.has(key)) {
      return this.chunks.get(key);
    }

    const heightmap = this.generateHeightmap(chunkX, chunkZ);
    const mesh = this.createMeshFromHeightmap(heightmap, chunkX, chunkZ);

    this.chunks.set(key, { mesh, heightmap });
    return { mesh, heightmap };
  }

  // Get height at world position
  getHeightAt(x, z) {
    const size = this.config.terrain.chunkSize;
    const chunkSize = size - 1; // Actual spacing between chunk origins
    const chunkX = Math.floor(x / chunkSize);
    const chunkZ = Math.floor(z / chunkSize);

    const localX = x - (chunkX * chunkSize);
    const localZ = z - (chunkZ * chunkSize);

    // Generate chunk if it doesn't exist
    const chunk = this.generateChunk(chunkX, chunkZ);

    // Bilinear interpolation for smooth height
    const x0 = Math.floor(localX);
    const z0 = Math.floor(localZ);
    const x1 = Math.min(x0 + 1, size - 1);
    const z1 = Math.min(z0 + 1, size - 1);

    const fx = localX - x0;
    const fz = localZ - z0;

    const h00 = chunk.heightmap[z0 * size + x0];
    const h10 = chunk.heightmap[z0 * size + x1];
    const h01 = chunk.heightmap[z1 * size + x0];
    const h11 = chunk.heightmap[z1 * size + x1];

    const h0 = h00 * (1 - fx) + h10 * fx;
    const h1 = h01 * (1 - fx) + h11 * fx;

    return h0 * (1 - fz) + h1 * fz;
  }

  // Generate initial terrain chunks around origin
  generateInitialTerrain() {
    const meshes = [];
    const centerChunks = 2; // Generate 2x2 chunks around origin

    for (let z = -centerChunks; z <= centerChunks; z++) {
      for (let x = -centerChunks; x <= centerChunks; x++) {
        const chunk = this.generateChunk(x, z);
        meshes.push(chunk.mesh);
      }
    }

    return meshes;
  }
}
