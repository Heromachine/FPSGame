import * as THREE from 'three';

export class Enemy {
  constructor(planet, startPosition, movementType = 'east-west') {
    this.planet = planet;
    this.movementType = movementType;

    // Create red sphere mesh
    const geometry = new THREE.SphereGeometry(1.5, 32, 32);
    const material = new THREE.MeshBasicMaterial({
      color: 0xff0000
    });
    this.mesh = new THREE.Mesh(geometry, material);

    // Position on planet surface
    this.position = startPosition.clone();
    this.updateMeshPosition();

    // Movement parameters
    this.moveSpeed = 3;
    this.moveRange = 15;
    this.moveDirection = 1;
    this.startPosition = startPosition.clone();
    this.movementProgress = 0;
  }

  updateMeshPosition() {
    if (this.planet.useProcedural) {
      // Flat terrain
      const terrainHeight = this.planet.getTerrainHeight(this.position.x, this.position.z);
      this.mesh.position.set(this.position.x, terrainHeight + 1.5, this.position.z);
    } else {
      // Spherical planet
      const surfaceNormal = this.planet.getSurfaceNormal(this.position);
      const radius = this.planet.config.radius;

      // Position slightly above surface
      this.mesh.position.copy(surfaceNormal.clone().multiplyScalar(radius + 1.5));
    }
  }

  update(deltaTime) {
    // Update movement progress
    this.movementProgress += this.moveSpeed * deltaTime * this.moveDirection;

    // Reverse direction at range limits
    if (Math.abs(this.movementProgress) > this.moveRange) {
      this.moveDirection *= -1;
      this.movementProgress = Math.sign(this.movementProgress) * this.moveRange;
    }

    if (this.planet.useProcedural) {
      // Flat terrain movement
      if (this.movementType === 'east-west') {
        // Move along X axis (east-west)
        this.position.x = this.startPosition.x + this.movementProgress;
        this.position.z = this.startPosition.z;
      } else if (this.movementType === 'north-south') {
        // Move along Z axis (north-south)
        this.position.x = this.startPosition.x;
        this.position.z = this.startPosition.z + this.movementProgress;
      }
    } else {
      // Spherical planet movement
      const radius = this.startPosition.length();

      if (this.movementType === 'east-west') {
        // Rotate around Y axis (longitude change)
        const angle = this.movementProgress / radius;
        const rotationMatrix = new THREE.Matrix4().makeRotationY(angle);
        this.position.copy(this.startPosition.clone().applyMatrix4(rotationMatrix));
      } else if (this.movementType === 'north-south') {
        // Rotate toward/away from poles (latitude change)
        // Get perpendicular axis for latitude rotation
        const up = new THREE.Vector3(0, 1, 0);
        const toStart = this.startPosition.clone().normalize();
        const rotationAxis = new THREE.Vector3().crossVectors(up, toStart).normalize();

        if (rotationAxis.length() > 0.001) {
          const angle = this.movementProgress / radius;
          const rotationMatrix = new THREE.Matrix4().makeRotationAxis(rotationAxis, angle);
          this.position.copy(this.startPosition.clone().applyMatrix4(rotationMatrix));
        }
      }
    }

    this.updateMeshPosition();
  }

  addToScene(scene) {
    scene.add(this.mesh);
  }

  removeFromScene(scene) {
    scene.remove(this.mesh);
  }

  getPosition() {
    return this.mesh.position.clone();
  }
}
