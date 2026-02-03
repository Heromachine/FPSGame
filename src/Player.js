import * as THREE from 'three';

export class Player {
  constructor(config, planet) {
    this.config = config;
    this.planet = planet;

    // Camera setup
    this.camera = new THREE.PerspectiveCamera(
      config.camera.fov,
      window.innerWidth / window.innerHeight,
      config.camera.near,
      config.camera.far
    );

    // Position player on planet surface
    if (planet.useProcedural) {
      // For procedural terrain, start at spawn point and calculate height
      const spawnX = 0;
      const spawnZ = 0;
      const terrainHeight = planet.getTerrainHeight(spawnX, spawnZ);
      this.position = new THREE.Vector3(spawnX, terrainHeight + config.height, spawnZ);

      // For flat terrain, face east (positive X direction) - where sun rises
      // Standard FPS coordinate system: +X is east, +Z is south, +Y is up
      this.forward = new THREE.Vector3(1, 0, 0);   // East
      this.right = new THREE.Vector3(0, 0, -1);    // North (right when facing east)
      this.up = new THREE.Vector3(0, 1, 0);        // Up
      this.yaw = -Math.PI / 2; // -90 degrees to face east
    } else {
      // For spherical planet, place on equator (X axis) facing west (negative Z direction)
      const distance = config.startPosition.distance;
      this.position = new THREE.Vector3(distance, 0, 0);

      // On equator at X=distance, "up" is +X direction, "west" is -Z direction
      this.up = new THREE.Vector3(1, 0, 0);
      this.forward = new THREE.Vector3(0, 0, -1);
      this.right = new THREE.Vector3(0, 1, 0);
      this.yaw = 0; // Start with no rotation since forward is already west
    }

    this.velocity = new THREE.Vector3(0, 0, 0);
    this.verticalVelocity = 0; // Velocity in the up/down direction
    this.isGrounded = true; // Whether player is on the ground

    // Rotation
    this.pitch = 0;

    // Movement state
    this.moveForward = false;
    this.moveBackward = false;
    this.moveLeft = false;
    this.moveRight = false;
    this.isSprinting = false;
    this.isCrouching = false;

    // Sprint toggle state (gamepad only)
    this.isSprintToggled = false;
    this.l3WasPressed = false;

    // Dash state
    this.isDashing = false;
    this.dashDirection = null;
    this.dashTimeRemaining = 0;
    this.dashDuration = 0.2;
    this.dashSpeed = 25;

    // Stamina
    this.stamina = 100;
    this.maxStamina = 100;
    this.staminaRegenRate = 40;
    this.staminaRegenDelay = 0.5;
    this.staminaRegenTimer = 0;
    this.dashStaminaCost = 30;

    // Health
    this.health = 100;
    this.maxHealth = 100;

    // Analog movement (gamepad stick magnitude)
    this.stickMagnitude = 0;

    // Jump state
    this.jumpHoldTime = 0;
    this.isJumpHeld = false;
    this.lbWasPressed = false;
    this.farJumpThreshold = 1.5;
    this.farJumpForce = 20;
    this.farJumpForwardBoost = 15;
    this.crouchFromHold = false;  // True if crouch was triggered by holding jump

    // Gamepad state
    this.gamepad = null;
    this.gamepadIndex = -1;

    // Combat mode: 'melee' or 'firearm'
    this.combatMode = 'melee';

    // Lock-on targeting (melee mode only)
    this.lockedTarget = null;
    this.enemies = []; // Will be set by main.js
    this.lockOnRange = 50; // Max distance to lock on
    this.isLockOnPressed = false;
    this.ltWasPressed = false; // For gamepad left trigger

    this.setupControls();
    this.setupGamepad();
  }

  attachSun(sunMesh) {
    // Attach sun to camera so it's always visible
    this.camera.add(sunMesh);
    this.sun = sunMesh;
  }

  setupControls() {
    // Keyboard controls
    document.addEventListener('keydown', (e) => {
      switch(e.key.toLowerCase()) {
        case 'w': this.moveForward = true; break;
        case 's': this.moveBackward = true; break;
        case 'a': this.moveLeft = true; break;
        case 'd': this.moveRight = true; break;
        case 'c':
          e.preventDefault();
          this.isCrouching = true;
          break;
        case ' ':
          e.preventDefault();
          this.jump();
          break;
        case 'e':
          this.toggleCombatMode();
          break;
        case 'f':
          this.tryLockOn();
          break;
      }

      // Check for shift key
      if (e.key === 'Shift') {
        this.isSprinting = true;
      }
    });

    document.addEventListener('keyup', (e) => {
      switch(e.key.toLowerCase()) {
        case 'w': this.moveForward = false; break;
        case 's': this.moveBackward = false; break;
        case 'a': this.moveLeft = false; break;
        case 'd': this.moveRight = false; break;
        case 'c': this.isCrouching = false; break;
      }

      // Check for shift key
      if (e.key === 'Shift') {
        this.isSprinting = false;
      }
    });

    // Mouse controls
    document.addEventListener('mousemove', (e) => {
      // Disable mouse look when locked on to an enemy
      if (document.pointerLockElement && !this.lockedTarget) {
        // Rotate forward/right vectors by yaw change
        const yawDelta = -e.movementX * this.config.mouseSensitivity;
        if (Math.abs(yawDelta) > 0.0001) {
          const yawQuat = new THREE.Quaternion().setFromAxisAngle(this.up, yawDelta);
          this.forward.applyQuaternion(yawQuat);
          this.right.applyQuaternion(yawQuat);

          // Accumulate yaw for compass
          this.yaw += yawDelta;
        }

        // Update pitch
        this.pitch += e.movementY * this.config.mouseSensitivity;
        this.pitch = Math.max(-Math.PI / 2, Math.min(Math.PI / 2, this.pitch));
      }
    });

    // Prevent context menu on right click (right mouse is now kick)
    document.addEventListener('contextmenu', (e) => {
      if (document.pointerLockElement) {
        e.preventDefault();
      }
    });
  }

  setupGamepad() {
    // Gamepad connected event (optional, for logging)
    window.addEventListener('gamepadconnected', (e) => {
      console.log('Gamepad connected:', e.gamepad.id);
    });

    // Gamepad disconnected event (optional, for logging)
    window.addEventListener('gamepaddisconnected', () => {
      console.log('Gamepad disconnected');
    });
  }

  findGamepad() {
    // Poll for active gamepad
    const gamepads = navigator.getGamepads();
    for (let i = 0; i < gamepads.length; i++) {
      if (gamepads[i]) {
        this.gamepadIndex = i;
        return gamepads[i];
      }
    }
    this.gamepadIndex = -1;
    return null;
  }

  applyDeadzone(value, deadzone) {
    if (Math.abs(value) < deadzone) return 0;
    return (Math.abs(value) - deadzone) / (1 - deadzone) * Math.sign(value);
  }

  isJoystickCentered(leftStickX, leftStickY) {
    return Math.abs(leftStickX) < 0.1 && Math.abs(leftStickY) < 0.1;
  }

  canDash() {
    return this.stamina >= this.dashStaminaCost && !this.isDashing;
  }

  handleL3Press(leftStickX, leftStickY) {
    const movingForward = leftStickY < -0.1;
    const movingBackward = leftStickY > 0.1;
    const strafingLeft = leftStickX < -0.1;
    const strafingRight = leftStickX > 0.1;

    if (this.isDashing) return;

    // Pure forward movement: toggle sprint
    if (movingForward && !movingBackward && !strafingLeft && !strafingRight) {
      this.isSprintToggled = !this.isSprintToggled;
    }
    // Backward or strafe: trigger dash if we have stamina
    else if (this.canDash()) {
      let dashDir = new THREE.Vector3(0, 0, 0);

      if (movingBackward) {
        // Backward dash
        dashDir.sub(this.forward);
      } else if (strafingLeft) {
        // Left strafe dash
        dashDir.add(this.right);
      } else if (strafingRight) {
        // Right strafe dash
        dashDir.sub(this.right);
      }

      if (dashDir.length() > 0) {
        this.startDash(dashDir.normalize());
      }
    }
  }

  startDash(direction) {
    this.isDashing = true;
    this.dashDirection = direction.clone();
    this.dashTimeRemaining = this.dashDuration;
    this.stamina -= this.dashStaminaCost;
    this.staminaRegenTimer = this.staminaRegenDelay;
    this.isSprintToggled = false;
  }

  updateDash(deltaTime) {
    if (!this.isDashing) return false;

    this.dashTimeRemaining -= deltaTime;

    if (this.dashTimeRemaining <= 0) {
      this.isDashing = false;
      this.dashDirection = null;
      return false;
    }

    // Apply dash movement
    const dashMovement = this.dashDirection.clone()
      .multiplyScalar(this.dashSpeed * deltaTime);
    this.position.add(dashMovement);
    return true;
  }

  updateStamina(deltaTime) {
    if (this.staminaRegenTimer > 0) {
      this.staminaRegenTimer -= deltaTime;
    }

    // Regenerate stamina if not recently used
    if (this.staminaRegenTimer <= 0 && !this.isDashing) {
      this.stamina = Math.min(
        this.maxStamina,
        this.stamina + this.staminaRegenRate * deltaTime
      );
    }
  }

  updateGamepad() {
    // Always poll for gamepad to handle hot-plugging
    const gamepad = this.findGamepad();
    if (!gamepad) return;

    const deadzone = this.config.gamepadDeadzone;
    const sensitivity = this.config.gamepadSensitivity;

    // Left stick: Movement (axes 0 and 1)
    const leftStickX = this.applyDeadzone(gamepad.axes[0], deadzone);
    const leftStickY = this.applyDeadzone(gamepad.axes[1], deadzone);

    // Right stick: Look (axes 2 and 3)
    const rightStickX = this.applyDeadzone(gamepad.axes[2], deadzone);
    const rightStickY = this.applyDeadzone(gamepad.axes[3], deadzone);

    // Update look direction with right stick (disabled when locked on)
    if (!this.lockedTarget) {
      if (Math.abs(rightStickX) > 0.001) {
        const yawDelta = -rightStickX * sensitivity;
        const yawQuat = new THREE.Quaternion().setFromAxisAngle(this.up, yawDelta);
        this.forward.applyQuaternion(yawQuat);
        this.right.applyQuaternion(yawQuat);
        this.yaw += yawDelta;
      }

      if (Math.abs(rightStickY) > 0.001) {
        const invertMultiplier = this.config.invertControllerVertical ? -1 : 1;
        this.pitch += rightStickY * sensitivity * invertMultiplier;
        this.pitch = Math.max(-Math.PI / 2, Math.min(Math.PI / 2, this.pitch));
      }
    }

    // Update movement state from left stick
    this.moveForward = leftStickY < -0.1;
    this.moveBackward = leftStickY > 0.1;
    this.moveLeft = leftStickX < -0.1;
    this.moveRight = leftStickX > 0.1;

    // Store stick magnitude for analog speed control (0 to 1)
    this.stickMagnitude = Math.min(1, Math.sqrt(leftStickX * leftStickX + leftStickY * leftStickY));

    // Buttons (standard gamepad mapping)
    // Button 1: B (Xbox) / Circle (PlayStation) - Crouch (only if not crouch-from-hold)
    const bButtonCrouch = gamepad.buttons[1] && gamepad.buttons[1].pressed;
    if (!this.crouchFromHold) {
      this.isCrouching = bButtonCrouch;
    }

    // Button 4: Left Bumper (LB) - Jump / Crouch toggle
    const lbPressed = gamepad.buttons[4] && gamepad.buttons[4].pressed;

    if (lbPressed && !this.lbWasPressed) {
      // Button just pressed
      if (this.crouchFromHold) {
        // Already crouched from hold - stand up, don't jump
        this.crouchFromHold = false;
        this.isCrouching = false;
        this.isJumpHeld = false; // Don't track as jump hold
      } else {
        // Start tracking hold time
        this.isJumpHeld = true;
        this.jumpHoldTime = 0;
      }
    } else if (!lbPressed && this.lbWasPressed) {
      // Button just released
      if (this.isJumpHeld && !this.crouchFromHold) {
        // Only jump if we were tracking a hold and didn't crouch
        this.executeJump();
      }
      this.isJumpHeld = false;
      this.jumpHoldTime = 0;
    }
    this.lbWasPressed = lbPressed;

    // Button 10: Left stick click (L3) - Sprint toggle / Dash
    const l3Pressed = gamepad.buttons[10] && gamepad.buttons[10].pressed;

    // Edge detection: only trigger on button press, not hold
    if (l3Pressed && !this.l3WasPressed) {
      this.handleL3Press(leftStickX, leftStickY);
    }
    this.l3WasPressed = l3Pressed;

    // Check if sprint should end (joystick returned to center)
    if (this.isSprintToggled && this.isJoystickCentered(leftStickX, leftStickY)) {
      this.isSprintToggled = false;
    }

    // Update actual sprinting state (gamepad sprint toggle, only when moving forward)
    if (this.isSprintToggled && this.moveForward && !this.isDashing) {
      this.isSprinting = true;
    }

    // Left Trigger (LT) - Lock-on (melee mode)
    const ltValue = gamepad.buttons[6] ? gamepad.buttons[6].value : 0;
    const ltPressed = ltValue > 0.5;

    if (ltPressed && !this.ltWasPressed) {
      this.tryLockOn();
    }
    this.ltWasPressed = ltPressed;
  }

  toggleCombatMode() {
    this.combatMode = this.combatMode === 'melee' ? 'firearm' : 'melee';
    // Release lock-on when switching to firearm mode
    if (this.combatMode === 'firearm') {
      this.lockedTarget = null;
    }
  }

  setEnemies(enemies) {
    this.enemies = enemies;
  }

  tryLockOn() {
    // Only allow lock-on in melee mode
    if (this.combatMode !== 'melee') return;

    // If already locked on, release the lock
    if (this.lockedTarget) {
      this.lockedTarget = null;
      return;
    }

    // Get the current look direction (forward + pitch)
    const pitchQuaternion = new THREE.Quaternion().setFromAxisAngle(this.right, this.pitch);
    const lookDirection = this.forward.clone().applyQuaternion(pitchQuaternion).normalize();

    // Find enemy closest to center of reticle, with distance as tiebreaker
    let bestEnemy = null;
    let bestAngleToCenter = Infinity;
    let bestDistance = Infinity;

    for (const enemy of this.enemies) {
      const enemyPos = enemy.getPosition();
      const toEnemy = enemyPos.clone().sub(this.position);
      const distance = toEnemy.length();

      // Check if within range
      if (distance > this.lockOnRange) continue;

      // Calculate angle from look direction to enemy (how close to reticle center)
      const toEnemyNorm = toEnemy.clone().normalize();
      const dotProduct = toEnemyNorm.dot(lookDirection);

      // Only consider enemies in front (within ~90 degrees)
      if (dotProduct <= 0) continue;

      // Convert dot product to angle (smaller = closer to center)
      const angleToCenter = Math.acos(Math.min(1, dotProduct));

      // Prioritize by angle to center, then by distance as tiebreaker
      const isBetterAngle = angleToCenter < bestAngleToCenter - 0.05; // ~3 degree threshold
      const isSimilarAngle = Math.abs(angleToCenter - bestAngleToCenter) <= 0.05;
      const isCloser = distance < bestDistance;

      if (isBetterAngle || (isSimilarAngle && isCloser)) {
        bestAngleToCenter = angleToCenter;
        bestDistance = distance;
        bestEnemy = enemy;
      }
    }

    if (bestEnemy) {
      this.lockedTarget = bestEnemy;
    }
  }

  updateLockOnCamera() {
    if (!this.lockedTarget) return;

    const targetPos = this.lockedTarget.getPosition();
    const toTarget = targetPos.clone().sub(this.position);
    const distance = toTarget.length();

    // Auto-unlock if enemy is too far
    if (distance > this.lockOnRange) {
      this.lockedTarget = null;
      return;
    }

    // Project to horizontal plane (relative to player's up)
    const toTargetHorizontal = toTarget.clone()
      .sub(this.up.clone().multiplyScalar(toTarget.dot(this.up)));

    const horizontalDist = toTargetHorizontal.length();
    if (horizontalDist < 0.001) return;

    toTargetHorizontal.normalize();

    // Smoothly rotate forward toward target
    const lerpSpeed = 0.1;
    this.forward.lerp(toTargetHorizontal, lerpSpeed).normalize();

    // Update right vector to stay perpendicular (up × forward gives right)
    this.right.crossVectors(this.up, this.forward).normalize();

    // Calculate pitch to look at target (use horizontal distance before normalization)
    const heightDiff = toTarget.dot(this.up);
    const targetPitch = -Math.atan2(heightDiff, horizontalDist);

    // Smoothly adjust pitch toward target
    this.pitch = this.pitch + (targetPitch - this.pitch) * lerpSpeed;
    this.pitch = Math.max(-Math.PI / 2, Math.min(Math.PI / 2, this.pitch));
  }

  jump() {
    // Normal jump (keyboard spacebar)
    if (this.isGrounded) {
      this.verticalVelocity = this.config.jumpForce;
      this.isGrounded = false;
    }
  }

  executeJump() {
    // Called when gamepad LB is released
    if (!this.isGrounded) return;

    // Check for far jump: sprinting forward + held for 1.5+ seconds
    if (this.isSprinting && this.moveForward && this.jumpHoldTime >= this.farJumpThreshold) {
      // Far jump: higher and with forward momentum
      this.verticalVelocity = this.farJumpForce;
      // Add forward boost
      const forwardBoost = this.forward.clone().multiplyScalar(this.farJumpForwardBoost);
      this.velocity.add(forwardBoost);
      this.isGrounded = false;
    } else {
      // Normal jump
      this.verticalVelocity = this.config.jumpForce;
      this.isGrounded = false;
    }
  }

  update(deltaTime) {
    // Update gamepad input
    this.updateGamepad();

    // Track jump hold time for far jump or crouch
    if (this.isJumpHeld) {
      this.jumpHoldTime += deltaTime;

      // Check if threshold reached (1.5s+) and not already crouched
      if (!this.crouchFromHold && this.jumpHoldTime >= this.farJumpThreshold) {
        // Only trigger crouch if NOT sprinting forward (sprinting = far jump on release)
        if (!this.isSprinting || !this.moveForward) {
          this.isCrouching = true;
          this.crouchFromHold = true;
        }
      }
    }

    // Update stamina regeneration
    this.updateStamina(deltaTime);

    // Handle dash movement (skips regular movement if dashing)
    const isDashing = this.updateDash(deltaTime);

    // Get surface normal (up direction relative to planet)
    const oldUp = this.up.clone();
    this.up = this.planet.getSurfaceNormal(this.position);

    // Update local coordinate frame to align with new surface normal
    // This keeps the orientation consistent as we move around the sphere
    const rotationAxis = new THREE.Vector3().crossVectors(oldUp, this.up);
    if (rotationAxis.length() > 0.0001) {
      const rotationAngle = Math.acos(Math.max(-1, Math.min(1, oldUp.dot(this.up))));
      const quaternion = new THREE.Quaternion().setFromAxisAngle(
        rotationAxis.normalize(),
        rotationAngle
      );

      // Rotate forward and right vectors to align with new surface
      this.forward.applyQuaternion(quaternion);
      this.right.applyQuaternion(quaternion);
    }

    // If locked on to an enemy, fixate camera on them
    this.updateLockOnCamera();

    // Apply pitch rotation (around right vector) to get look direction
    const pitchQuaternion = new THREE.Quaternion().setFromAxisAngle(this.right, this.pitch);
    const lookDirection = this.forward.clone().applyQuaternion(pitchQuaternion);

    // Use forward and right for movement (already updated by mouse)
    const walkForward = this.forward.clone();
    const walkRight = this.right.clone();

    // Skip regular movement if dashing
    if (!isDashing) {
      // Determine base speed based on sprint/crouch state
      let baseSpeed = this.config.moveSpeed;
      if (this.isSprinting && !this.isCrouching) {
        baseSpeed = this.config.sprintSpeed;
      } else if (this.isCrouching) {
        baseSpeed = this.config.crouchSpeed;
      }

      // Apply analog stick magnitude for gamepad (keyboard uses full speed)
      let currentSpeed = baseSpeed;
      if (this.stickMagnitude > 0) {
        currentSpeed = baseSpeed * this.stickMagnitude;
      }

      // Calculate movement
      const moveDirection = new THREE.Vector3(0, 0, 0);

      if (this.moveForward) moveDirection.add(walkForward);
      if (this.moveBackward) moveDirection.sub(walkForward);
      if (this.moveLeft) moveDirection.add(walkRight);
      if (this.moveRight) moveDirection.sub(walkRight);

      if (moveDirection.length() > 0) {
        moveDirection.normalize();
        moveDirection.multiplyScalar(currentSpeed * deltaTime);
        this.position.add(moveDirection);
      }

      // Apply horizontal velocity (from far jump forward boost)
      if (this.velocity.length() > 0) {
        this.position.add(this.velocity.clone().multiplyScalar(deltaTime));
        // Decay velocity
        this.velocity.multiplyScalar(0.95);
        if (this.velocity.length() < 0.1) {
          this.velocity.set(0, 0, 0);
        }
      }
    }

    // Apply gravity and vertical velocity
    this.verticalVelocity -= this.planet.gravity * deltaTime;

    // Move player in up direction based on vertical velocity
    const verticalMovement = this.up.clone().multiplyScalar(this.verticalVelocity * deltaTime);
    this.position.add(verticalMovement);

    // Check if player is on or below ground
    const currentHeight = this.isCrouching ? this.config.crouchHeight : this.config.height;

    if (this.planet.useProcedural) {
      // Flat procedural terrain: check Y position against terrain height
      const terrainHeight = this.planet.getTerrainHeight(this.position.x, this.position.z);
      const targetY = terrainHeight + currentHeight;

      if (this.position.y <= targetY) {
        // Player hit the ground
        this.position.y = targetY;
        this.verticalVelocity = 0;
        this.isGrounded = true;
      } else {
        // Player is in the air
        this.isGrounded = false;
      }
    } else {
      // Spherical planet: check distance from center
      const distanceFromCenter = this.position.length();
      const targetDistance = this.planet.radius + currentHeight;

      if (distanceFromCenter <= targetDistance) {
        // Player hit the ground
        this.position.normalize().multiplyScalar(targetDistance);
        this.verticalVelocity = 0;
        this.isGrounded = true;
      } else {
        // Player is in the air
        this.isGrounded = false;
      }
    }

    // Update camera position and rotation
    this.camera.position.copy(this.position);

    // Set camera to look in the direction we calculated
    const lookAt = this.position.clone().add(lookDirection);
    this.camera.lookAt(lookAt);
    this.camera.up.copy(this.up);
  }

  getCamera() {
    return this.camera;
  }
}
