import * as THREE from 'three';
import { ProceduralTerrain } from './ProceduralTerrain.js';

export class Planet {
  constructor(gl, config, proceduralConfig = null) {
    this.config = config;
    this.radius = config.radius;
    this.gravity = config.gravity;
    this.proceduralConfig = proceduralConfig;

    // Determine terrain type
    this.useProcedural = proceduralConfig && proceduralConfig.enabled;

    if (this.useProcedural) {
      // Use procedural terrain
      this.proceduralTerrain = new ProceduralTerrain(proceduralConfig, this.radius);
      this.mesh = null; // Procedural terrain uses multiple meshes
      this.terrainMeshes = [];
    } else {
      // Use cube-sphere geometry
      const geometry = this.createCubeSphereGeometry(this.radius, config.segments);

      // Create material with green color from config
      const material = new THREE.MeshLambertMaterial({
        color: new THREE.Color(
          config.color.r,
          config.color.g,
          config.color.b
        ),
        side: THREE.FrontSide,
        flatShading: false
      });

      this.mesh = new THREE.Mesh(geometry, material);
      this.mesh.position.set(0, 0, 0);

      // Create wireframe
      this.wireframe = null;
      if (config.showWireframe !== undefined ? config.showWireframe : false) {
        this.createWireframe(geometry);
      }
    }

    // Create gold boxes
    this.goldBoxes = [];
    this.createGoldBoxes();
  }

  createCubeSphereGeometry(radius, segments) {
    // Use SphereGeometry which is optimized and seamless
    // widthSegments and heightSegments control tessellation
    const geometry = new THREE.SphereGeometry(
      radius,
      segments,  // widthSegments (around equator)
      segments   // heightSegments (pole to pole)
    );

    // Compute vertex normals for smooth shading
    geometry.computeVertexNormals();

    return geometry;
  }

  createWireframe(geometry) {
    const wireframeGeometry = new THREE.WireframeGeometry(geometry);
    const wireframeMaterial = new THREE.LineBasicMaterial({
      color: 0x000000,
      linewidth: 1
    });
    this.wireframe = new THREE.LineSegments(wireframeGeometry, wireframeMaterial);
    this.wireframe.position.set(0, 0, 0);
  }

  setWireframeVisible(visible) {
    if (this.useProcedural) {
      // For procedural terrain, create/toggle wireframes for each chunk
      if (visible && (!this.terrainWireframes || this.terrainWireframes.length === 0)) {
        // Create wireframes for all terrain chunks
        this.terrainWireframes = [];
        this.terrainMeshes.forEach(mesh => {
          const wireframeGeometry = new THREE.WireframeGeometry(mesh.geometry);
          const wireframeMaterial = new THREE.LineBasicMaterial({
            color: 0x000000,
            linewidth: 1
          });
          const wireframe = new THREE.LineSegments(wireframeGeometry, wireframeMaterial);
          wireframe.position.copy(mesh.position);

          if (mesh.parent) {
            mesh.parent.add(wireframe);
          }

          this.terrainWireframes.push(wireframe);
        });
      } else if (!visible && this.terrainWireframes) {
        // Remove all wireframes
        this.terrainWireframes.forEach(wireframe => {
          if (wireframe.parent) {
            wireframe.parent.remove(wireframe);
          }
        });
        this.terrainWireframes = [];
      }

      // Toggle visibility
      if (this.terrainWireframes) {
        this.terrainWireframes.forEach(wireframe => {
          wireframe.visible = visible;
        });
      }
    } else {
      // For spherical planet
      if (visible && !this.wireframe) {
        // Create wireframe if it doesn't exist
        this.createWireframe(this.mesh.geometry);
        if (this.mesh.parent) {
          this.mesh.parent.add(this.wireframe);
        }
      } else if (!visible && this.wireframe) {
        // Remove wireframe
        if (this.wireframe.parent) {
          this.wireframe.parent.remove(this.wireframe);
        }
      }

      if (this.wireframe) {
        this.wireframe.visible = visible;
      }
    }
  }

  createQuestionMarkTexture() {
    // Create canvas for question mark texture
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 256;
    const ctx = canvas.getContext('2d');

    // Yellow background
    ctx.fillStyle = '#FFFF00';
    ctx.fillRect(0, 0, 256, 256);

    // Draw question mark
    ctx.fillStyle = '#000000';
    ctx.font = 'bold 180px Arial';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('?', 128, 128);

    // Create texture from canvas
    const texture = new THREE.CanvasTexture(canvas);
    return texture;
  }

  createGoldBoxes() {
    const boxConfig = this.config.goldBoxes;
    const geometry = new THREE.BoxGeometry(boxConfig.size, boxConfig.size, boxConfig.size);

    // Create texture with question mark
    const texture = this.createQuestionMarkTexture();

    // Create material with texture and emissive properties - make it brighter
    const material = new THREE.MeshLambertMaterial({
      map: texture,
      color: new THREE.Color(
        boxConfig.color.r,
        boxConfig.color.g,
        boxConfig.color.b
      ),
      emissive: new THREE.Color(
        boxConfig.color.r,
        boxConfig.color.g,
        boxConfig.color.b
      ),
      emissiveIntensity: 0.8
    });

    for (let i = 0; i < boxConfig.count; i++) {
      const box = new THREE.Mesh(geometry, material);

      // Randomly distribute boxes on sphere surface
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);

      const x = this.radius * Math.sin(phi) * Math.cos(theta);
      const y = this.radius * Math.sin(phi) * Math.sin(theta);
      const z = this.radius * Math.cos(phi);

      box.position.set(x, y, z);

      // Orient box to face away from planet center
      box.lookAt(0, 0, 0);
      box.rotateY(Math.PI);

      // Offset box to sit on surface - ensure they're visible above the surface
      const offset = boxConfig.size / 2 + 0.5; // Add extra 0.5 units to lift them up more
      box.position.multiplyScalar((this.radius + offset) / this.radius);

      this.goldBoxes.push(box);
    }
  }

  addToScene(scene) {
    if (this.useProcedural) {
      // Generate and add procedural terrain chunks
      this.terrainMeshes = this.proceduralTerrain.generateInitialTerrain();
      this.terrainMeshes.forEach(mesh => scene.add(mesh));
    } else {
      // Add cube-sphere mesh
      if (this.mesh) {
        scene.add(this.mesh);
      }
      if (this.wireframe) {
        scene.add(this.wireframe);
      }
    }

    this.goldBoxes.forEach(box => scene.add(box));
  }

  getGravityDirection(position) {
    if (this.useProcedural) {
      // Flat terrain: gravity points down (negative Y)
      return new THREE.Vector3(0, -1, 0);
    } else {
      // Spherical: gravity points toward planet center
      const direction = new THREE.Vector3(0, 0, 0).sub(position);
      return direction.normalize();
    }
  }

  getSurfaceNormal(position) {
    if (this.useProcedural) {
      // Flat terrain: surface normal points up
      return new THREE.Vector3(0, 1, 0);
    } else {
      // Spherical: surface normal points away from planet center
      return position.clone().normalize();
    }
  }

  // Get terrain height at position for procedural terrain
  getTerrainHeight(x, z) {
    if (this.useProcedural && this.proceduralTerrain) {
      return this.proceduralTerrain.getHeightAt(x, z);
    }
    return 0;
  }
}
