import * as THREE from 'three';
import { Planet } from './Planet.js';
import { Player } from './Player.js';
import { Menu } from './Menu.js';
import { LoadingScreen } from './LoadingScreen.js';
import { Enemy } from './Enemy.js';

class Game {
  constructor() {
    this.loadConfigs();
  }

  async loadConfigs() {
    try {
      const [planetConfig, playerConfig, environmentConfig, gameConfig, graphicsConfig, proceduralConfig] = await Promise.all([
        fetch('../config/planetConfig.json').then(r => r.json()),
        fetch('../config/playerConfig.json').then(r => r.json()),
        fetch('../config/environmentConfig.json').then(r => r.json()),
        fetch('../config/gameConfig.json').then(r => r.json()),
        fetch('../config/graphicsConfig.json').then(r => r.json()),
        fetch('../config/proceduralConfig.json').then(r => r.json())
      ]);

      this.planetConfig = planetConfig;
      this.playerConfig = playerConfig;
      this.environmentConfig = environmentConfig;
      this.gameConfig = gameConfig;
      this.graphicsConfig = graphicsConfig;
      this.proceduralConfig = proceduralConfig;

      this.showMenu();
    } catch (error) {
      console.error('Failed to load configs:', error);
    }
  }

  showMenu() {
    this.menu = new Menu(
      (menuSettings) => this.init(menuSettings),
      this.gameConfig,
      false,
      this.playerConfig,
      this.planetConfig,
      this.environmentConfig,
      this.graphicsConfig,
      this.proceduralConfig
    );
  }

  init(menuSettings) {
    // Apply menu settings to player config
    this.playerConfig.mouseSensitivity = menuSettings.mouseSensitivity;
    this.playerConfig.invertControllerVertical = menuSettings.invertControllerVertical;

    // Apply developer menu config changes if they exist
    if (menuSettings.playerConfig) {
      this.playerConfig = menuSettings.playerConfig;
    }
    if (menuSettings.planetConfig) {
      this.planetConfig = menuSettings.planetConfig;
    }
    if (menuSettings.environmentConfig) {
      this.environmentConfig = menuSettings.environmentConfig;
    }
    if (menuSettings.graphicsConfig) {
      this.graphicsConfig = menuSettings.graphicsConfig;
    }
    if (menuSettings.proceduralConfig) {
      this.proceduralConfig = menuSettings.proceduralConfig;
    }

    // Game state
    this.isPaused = false;
    this.pauseMenu = null;

    // Setup renderer
    this.renderer = new THREE.WebGLRenderer({ antialias: true });
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.setClearColor(0x000033);
    document.getElementById('game-container').appendChild(this.renderer.domElement);

    // Setup scene
    this.scene = new THREE.Scene();

    // Create separate scene for sun (rendered with different camera settings)
    this.sunScene = new THREE.Scene();

    // Day/night cycle state
    this.timeOfDay = this.environmentConfig.dayNightCycle.startTime; // 0 = midnight, 0.5 = noon, 1 = midnight

    // Add ambient lighting (will be updated by day/night cycle)
    this.ambientLight = new THREE.AmbientLight(0xffffff, 0.5);
    this.scene.add(this.ambientLight);

    // Add sun (directional light that rotates)
    const sunConfig = this.environmentConfig.sun;
    this.sunLight = new THREE.DirectionalLight(
      new THREE.Color(sunConfig.color.r, sunConfig.color.g, sunConfig.color.b),
      sunConfig.intensity
    );
    this.scene.add(this.sunLight);

    // Create visible sun as a skybox element (rendered at infinite distance)
    // Sun uses normal depth testing so terrain can occlude it
    const sunGeometry = new THREE.SphereGeometry(20, 32, 32);
    const sunMaterial = new THREE.MeshBasicMaterial({
      color: 0xffff00, // Bright yellow
      fog: false // Don't apply fog to the sun
    });
    this.sun = new THREE.Mesh(sunGeometry, sunMaterial);

    // Add sun to separate scene (skybox scene)
    this.sunScene.add(this.sun);

    console.log('Sun Initial Setup:', {
      type: 'skybox',
      radius: 20,
      separateScene: true
    });

    // Create planet
    // Show loading screen if using procedural generation
    if (this.proceduralConfig && this.proceduralConfig.enabled) {
      const loadingScreen = new LoadingScreen();
      loadingScreen.show('Generating Terrain...');

      // Use setTimeout to allow loading screen to render before heavy computation
      setTimeout(() => {
        this.planet = new Planet(this.renderer.getContext(), this.planetConfig, this.proceduralConfig);
        this.planet.addToScene(this.scene);

        // Create player
        this.player = new Player(this.playerConfig, this.planet);

        // Continue initialization
        this.continueInit();

        loadingScreen.hide();
      }, 100);
      return; // Exit early, will continue in setTimeout
    } else {
      this.planet = new Planet(this.renderer.getContext(), this.planetConfig, this.proceduralConfig);
      this.planet.addToScene(this.scene);

      // Create player
      this.player = new Player(this.playerConfig, this.planet);
    }

    this.continueInit();
  }

  continueInit() {
    // Adjust start time based on terrain type for proper daylight
    // Procedural terrain: 0.5 = noon (sun overhead)
    // Spherical planet: 0.0 = sun at +X where player spawns
    if (this.planet.useProcedural) {
      this.timeOfDay = 0.5; // Noon for procedural
    } else {
      this.timeOfDay = 0.0; // Sun at player position for spherical
    }

    // Set initial render distance
    this.updateRenderDistance();

    // Add debug cones at north and south poles
    this.createPoleMarkers();

    // Create test enemies
    this.createEnemies();

    // Create UI
    this.createUI();

    // Initialize combat mode UI (player starts in melee)
    this.updateCombatModeIcon();

    // Handle window resize
    window.addEventListener('resize', () => this.onWindowResize());

    // Setup pause controls
    this.setupPauseControls();

    // Start game loop
    this.lastTime = performance.now();
    this.animate();
  }

  createPoleMarkers() {
    // Only add pole markers for spherical planet
    if (this.planet.useProcedural) return;

    const radius = this.planetConfig.radius || 50;
    const coneHeight = 10;
    const coneRadius = 3;

    // Red cone at north pole (+Y)
    const northConeGeometry = new THREE.ConeGeometry(coneRadius, coneHeight, 16);
    const northConeMaterial = new THREE.MeshBasicMaterial({ color: 0xff0000 });
    const northCone = new THREE.Mesh(northConeGeometry, northConeMaterial);
    northCone.position.set(0, radius + coneHeight / 2, 0);
    // Cone points up by default, which is correct for north pole
    this.scene.add(northCone);

    // Blue cone at south pole (-Y)
    const southConeGeometry = new THREE.ConeGeometry(coneRadius, coneHeight, 16);
    const southConeMaterial = new THREE.MeshBasicMaterial({ color: 0x0000ff });
    const southCone = new THREE.Mesh(southConeGeometry, southConeMaterial);
    southCone.position.set(0, -(radius + coneHeight / 2), 0);
    // Rotate to point down
    southCone.rotation.x = Math.PI;
    this.scene.add(southCone);

    console.log('Pole markers added: Red=North (+Y), Blue=South (-Y)');
  }

  createEnemies() {
    this.enemies = [];

    if (this.planet.useProcedural) {
      // Flat terrain - place enemies near spawn (0, 0)
      // Enemy 1: moves east-west, positioned to the east of player
      const enemy1StartPos = new THREE.Vector3(15, 0, 0);
      const enemy1 = new Enemy(this.planet, enemy1StartPos, 'east-west');
      enemy1.addToScene(this.scene);
      this.enemies.push(enemy1);

      // Enemy 2: moves north-south, positioned to the north of player
      const enemy2StartPos = new THREE.Vector3(0, 0, -15);
      const enemy2 = new Enemy(this.planet, enemy2StartPos, 'north-south');
      enemy2.addToScene(this.scene);
      this.enemies.push(enemy2);
    } else {
      // Spherical planet - place enemies near player spawn on equator
      const radius = this.planetConfig.radius || 50;

      // Enemy 1: moves east-west, slightly offset on equator
      const enemy1StartPos = new THREE.Vector3(radius, 0, -10);
      enemy1StartPos.normalize().multiplyScalar(radius);
      const enemy1 = new Enemy(this.planet, enemy1StartPos, 'east-west');
      enemy1.addToScene(this.scene);
      this.enemies.push(enemy1);

      // Enemy 2: moves north-south, slightly offset on equator
      const enemy2StartPos = new THREE.Vector3(radius, 5, 0);
      enemy2StartPos.normalize().multiplyScalar(radius);
      const enemy2 = new Enemy(this.planet, enemy2StartPos, 'north-south');
      enemy2.addToScene(this.scene);
      this.enemies.push(enemy2);
    }

    // Give player reference to enemies for lock-on
    this.player.setEnemies(this.enemies);

    console.log('Test enemies created:', this.enemies.length);
  }

  setupPauseControls() {
    // ESC key to pause
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        this.togglePause();
      }
    });

    // Start button on gamepad to pause
    this.pauseCheckInterval = setInterval(() => {
      const gamepads = navigator.getGamepads();
      for (let i = 0; i < gamepads.length; i++) {
        const gamepad = gamepads[i];
        if (gamepad) {
          // Button 9 is Start button on most controllers
          if (gamepad.buttons[9] && gamepad.buttons[9].pressed) {
            if (!this.startButtonWasPressed) {
              this.togglePause();
              this.startButtonWasPressed = true;
            }
          } else {
            this.startButtonWasPressed = false;
          }
        }
      }
    }, 50);
  }

  togglePause() {
    if (this.isPaused) {
      this.resumeGame();
    } else {
      this.pauseGame();
    }
  }

  pauseGame() {
    this.isPaused = true;

    // Release pointer lock
    if (document.pointerLockElement) {
      document.exitPointerLock();
    }

    // Show pause menu
    this.pauseMenu = new Menu(
      (menuSettings) => {
        // Apply settings and resume
        this.playerConfig.mouseSensitivity = menuSettings.mouseSensitivity;
        this.playerConfig.invertControllerVertical = menuSettings.invertControllerVertical;

        // Apply developer menu config changes if they exist
        if (menuSettings.playerConfig) {
          // Apply player config changes dynamically
          Object.assign(this.playerConfig, menuSettings.playerConfig);
          Object.assign(this.player.config, menuSettings.playerConfig);
        }
        if (menuSettings.planetConfig) {
          // Planet changes require restart, just store them
          this.planetConfig = menuSettings.planetConfig;
          this.planet.gravity = menuSettings.planetConfig.gravity;

          // Apply wireframe toggle immediately
          if (menuSettings.planetConfig.showWireframe !== undefined) {
            this.planet.setWireframeVisible(menuSettings.planetConfig.showWireframe);
          }
        }
        if (menuSettings.environmentConfig) {
          // Environment changes can be applied
          this.environmentConfig = menuSettings.environmentConfig;

          // Apply clock visibility immediately
          if (this.clockElement && menuSettings.environmentConfig.showClock !== undefined) {
            this.clockElement.style.display = menuSettings.environmentConfig.showClock ? 'block' : 'none';
          }
        }
        if (menuSettings.graphicsConfig) {
          // Apply graphics config changes
          this.graphicsConfig = menuSettings.graphicsConfig;
          this.updateRenderDistance();
        }
        if (menuSettings.proceduralConfig) {
          // Procedural changes require restart
          this.proceduralConfig = menuSettings.proceduralConfig;
        }

        this.resumeGame();
      },
      this.gameConfig,
      true, // isPauseMenu flag
      this.playerConfig,
      this.planetConfig,
      this.environmentConfig,
      this.graphicsConfig,
      this.proceduralConfig
    );
  }

  resumeGame() {
    this.isPaused = false;

    // Clean up pause menu
    if (this.pauseMenu) {
      this.pauseMenu.cleanup();
      this.pauseMenu = null;
    }

    // Reset last time to prevent large delta
    this.lastTime = performance.now();
  }

  createUI() {
    // Create crosshair (white cross)
    const reticle = document.createElement('div');
    reticle.id = 'reticle';
    reticle.style.cssText = `
      position: absolute;
      top: 50%;
      left: 50%;
      transform: translate(-50%, -50%);
      width: 20px;
      height: 20px;
      pointer-events: none;
      z-index: 100;
    `;

    // Horizontal line
    const horizontalLine = document.createElement('div');
    horizontalLine.style.cssText = `
      position: absolute;
      top: 50%;
      left: 0;
      width: 100%;
      height: 2px;
      background-color: white;
      transform: translateY(-50%);
    `;
    reticle.appendChild(horizontalLine);

    // Vertical line
    const verticalLine = document.createElement('div');
    verticalLine.style.cssText = `
      position: absolute;
      top: 0;
      left: 50%;
      width: 2px;
      height: 100%;
      background-color: white;
      transform: translateX(-50%);
    `;
    reticle.appendChild(verticalLine);

    document.body.appendChild(reticle);

    // Create head angle indicator
    const angleIndicator = document.createElement('div');
    angleIndicator.id = 'angle-indicator';
    angleIndicator.style.cssText = `
      position: absolute;
      top: 80px;
      right: 20px;
      width: 60px;
      height: 120px;
      border: 3px solid white;
      border-radius: 10px;
      background: rgba(0, 0, 0, 0.5);
      pointer-events: none;
      z-index: 100;
    `;

    // Center line
    const centerLine = document.createElement('div');
    centerLine.style.cssText = `
      position: absolute;
      top: 50%;
      left: 0;
      width: 100%;
      height: 2px;
      background: rgba(255, 255, 255, 0.5);
      transform: translateY(-50%);
    `;
    angleIndicator.appendChild(centerLine);

    // Moving indicator bar
    const angleBar = document.createElement('div');
    angleBar.id = 'angle-bar';
    angleBar.style.cssText = `
      position: absolute;
      top: 50%;
      left: 10%;
      width: 80%;
      height: 4px;
      background: cyan;
      transform: translateY(-50%);
      transition: top 0.05s;
    `;
    angleIndicator.appendChild(angleBar);

    // Angle text
    const angleText = document.createElement('div');
    angleText.id = 'angle-text';
    angleText.style.cssText = `
      position: absolute;
      bottom: -25px;
      left: 50%;
      transform: translateX(-50%);
      color: white;
      font-size: 12px;
      font-weight: bold;
      font-family: Arial;
      text-align: center;
      white-space: nowrap;
    `;
    angleText.textContent = '0°';
    angleIndicator.appendChild(angleText);

    document.body.appendChild(angleIndicator);

    this.angleBar = angleBar;
    this.angleText = angleText;

    // Create clock
    const clock = document.createElement('div');
    clock.id = 'game-clock';
    clock.style.cssText = `
      position: absolute;
      top: 20px;
      right: 20px;
      color: white;
      font-size: 18px;
      font-weight: bold;
      font-family: Arial;
      background: rgba(0, 0, 0, 0.5);
      padding: 10px 15px;
      border-radius: 5px;
      border: 2px solid cyan;
      pointer-events: none;
      z-index: 100;
      display: ${this.environmentConfig.showClock ? 'block' : 'none'};
    `;
    // Initialize with game time based on startTime
    const totalSeconds = this.timeOfDay * 24 * 60 * 60;
    const hours = Math.floor(totalSeconds / 3600) % 24;
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = Math.floor(totalSeconds % 60);
    clock.textContent = `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
    document.body.appendChild(clock);

    this.clockElement = clock;

    // Create compass
    this.createCompass();

    // Create health and stamina bars
    this.createHealthStaminaUI();

    // Create lock-on indicator
    this.createLockOnIndicator();

    // Create melee move list
    this.createMeleeMoveList();
  }

  createMeleeMoveList() {
    const moveListContainer = document.createElement('div');
    moveListContainer.id = 'melee-move-list';
    moveListContainer.style.cssText = `
      position: absolute;
      bottom: 20px;
      left: 50%;
      transform: translateX(-50%);
      display: none;
      background: rgba(0, 0, 0, 0.7);
      border: 2px solid rgba(255, 255, 255, 0.3);
      border-radius: 8px;
      padding: 10px 20px;
      pointer-events: none;
      z-index: 100;
    `;

    // Title
    const title = document.createElement('div');
    title.style.cssText = `
      color: #ffcc00;
      font-size: 14px;
      font-weight: bold;
      font-family: Arial, sans-serif;
      text-align: center;
      margin-bottom: 8px;
      border-bottom: 1px solid rgba(255, 255, 255, 0.3);
      padding-bottom: 5px;
    `;
    title.textContent = 'MELEE ATTACKS';
    moveListContainer.appendChild(title);

    // Move list grid
    const moveGrid = document.createElement('div');
    moveGrid.style.cssText = `
      display: grid;
      grid-template-columns: repeat(4, auto);
      gap: 8px 20px;
      font-family: Arial, sans-serif;
      font-size: 12px;
    `;

    const moves = [
      { input: 'LMB', name: 'Punch' },
      { input: 'RMB', name: 'Kick' },
      { input: 'C + LMB', name: 'Uppercut' },
      { input: 'C + RMB', name: 'Low Sweep' },
      { input: 'LMB x3', name: 'Triple Strike' },
      { input: 'LMB, LMB, RMB', name: 'One-Two Kick' },
      { input: 'Q', name: 'Block' },
      { input: 'F', name: 'Lock On' }
    ];

    moves.forEach(move => {
      const inputEl = document.createElement('span');
      inputEl.style.cssText = `
        color: #00ffff;
        font-weight: bold;
        text-align: right;
      `;
      inputEl.textContent = move.input;
      moveGrid.appendChild(inputEl);

      const nameEl = document.createElement('span');
      nameEl.style.cssText = `
        color: white;
      `;
      nameEl.textContent = move.name;
      moveGrid.appendChild(nameEl);
    });

    moveListContainer.appendChild(moveGrid);
    document.body.appendChild(moveListContainer);
    this.meleeMoveList = moveListContainer;
  }

  createLockOnIndicator() {
    // Lock-on reticle (appears over locked target) - neon green
    const lockOnReticle = document.createElement('div');
    lockOnReticle.id = 'lock-on-reticle';
    lockOnReticle.style.cssText = `
      position: absolute;
      width: 60px;
      height: 60px;
      border: 3px solid #39ff14;
      border-radius: 50%;
      pointer-events: none;
      z-index: 100;
      display: none;
      box-shadow: 0 0 15px rgba(57, 255, 20, 0.7);
    `;

    // Inner crosshair - neon green
    const innerCross = document.createElement('div');
    innerCross.style.cssText = `
      position: absolute;
      top: 50%;
      left: 50%;
      transform: translate(-50%, -50%);
      width: 10px;
      height: 10px;
      border: 2px solid #39ff14;
      border-radius: 50%;
      box-shadow: 0 0 5px rgba(57, 255, 20, 0.7);
    `;
    lockOnReticle.appendChild(innerCross);

    document.body.appendChild(lockOnReticle);
    this.lockOnReticle = lockOnReticle;
  }

  createCompass() {
    // Container for compass at top center
    const compassContainer = document.createElement('div');
    compassContainer.id = 'compass-container';
    compassContainer.style.cssText = `
      position: absolute;
      top: 20px;
      left: 50%;
      transform: translateX(-50%);
      width: 600px;
      height: 40px;
      background: rgba(0, 0, 0, 0.5);
      border: 2px solid rgba(255, 255, 255, 0.3);
      border-radius: 5px;
      overflow: hidden;
      pointer-events: none;
      z-index: 100;
    `;

    // Inner track that slides
    const compassTrack = document.createElement('div');
    compassTrack.id = 'compass-track';
    compassTrack.style.cssText = `
      position: absolute;
      top: 0;
      left: 0;
      height: 100%;
      white-space: nowrap;
      font-family: Arial, sans-serif;
    `;

    // Create compass markers
    // We create 3 full rotations to allow seamless scrolling
    const markers = [
      { deg: 0, label: 'N', major: true },
      { deg: 45, label: 'NE', major: false },
      { deg: 90, label: 'E', major: true },
      { deg: 135, label: 'SE', major: false },
      { deg: 180, label: 'S', major: true },
      { deg: 225, label: 'SW', major: false },
      { deg: 270, label: 'W', major: true },
      { deg: 315, label: 'NW', major: false },
    ];

    // Pixels per degree - determines how "zoomed in" the compass is
    const pixelsPerDegree = 2;
    const totalWidth = 360 * pixelsPerDegree * 3; // Three full rotations

    compassTrack.style.width = `${totalWidth}px`;

    // Create markers for three full rotations (for seamless wrapping)
    for (let rotation = 0; rotation < 3; rotation++) {
      markers.forEach(marker => {
        const markerEl = document.createElement('div');
        const position = (rotation * 360 + marker.deg) * pixelsPerDegree;
        markerEl.style.cssText = `
          position: absolute;
          left: ${position}px;
          top: 50%;
          transform: translate(-50%, -50%);
          text-align: center;
          color: ${marker.major ? '#ffffff' : '#aaaaaa'};
          font-size: ${marker.major ? '14px' : '11px'};
          font-weight: ${marker.major ? 'bold' : 'normal'};
          text-shadow: 1px 1px 2px black;
        `;
        markerEl.textContent = marker.label;
        compassTrack.appendChild(markerEl);
      });

      // Add tick marks every 15 degrees
      for (let deg = 0; deg < 360; deg += 15) {
        const position = (rotation * 360 + deg) * pixelsPerDegree;
        const isMajor = deg % 90 === 0;
        const isMid = deg % 45 === 0 && !isMajor;

        const tick = document.createElement('div');
        tick.style.cssText = `
          position: absolute;
          left: ${position}px;
          bottom: 4px;
          transform: translateX(-50%);
          width: ${isMajor ? 2 : 1}px;
          height: ${isMajor ? 10 : (isMid ? 6 : 4)}px;
          background: rgba(255, 255, 255, ${isMajor ? 1 : 0.5});
        `;
        compassTrack.appendChild(tick);
      }
    }

    // Center indicator (arrow pointing down)
    const centerIndicator = document.createElement('div');
    centerIndicator.style.cssText = `
      position: absolute;
      top: 0;
      left: 50%;
      transform: translateX(-50%);
      width: 0;
      height: 0;
      border-left: 6px solid transparent;
      border-right: 6px solid transparent;
      border-top: 8px solid #ffcc00;
      z-index: 101;
    `;

    compassContainer.appendChild(compassTrack);
    compassContainer.appendChild(centerIndicator);
    document.body.appendChild(compassContainer);

    this.compassTrack = compassTrack;
    this.compassPixelsPerDegree = pixelsPerDegree;
    this.compassContainerWidth = 600;
  }

  updateCompass() {
    if (!this.compassTrack) return;

    let heading;

    if (this.planet.useProcedural) {
      // For procedural (flat) terrain, use simple world coordinates
      // North = -Z, East = +X, South = +Z, West = -X
      const forward = this.player.forward;
      heading = Math.atan2(forward.x, -forward.z) * (180 / Math.PI);
    } else {
      // For spherical planet, calculate heading relative to planet's north pole (+Y axis)
      //
      // On a sphere, "north" at any point is the direction along the surface toward the north pole.
      // This is found by: cross(up, cross(northPoleAxis, up)) which gives the tangent direction
      // pointing toward increasing latitude.

      const playerUp = this.player.up.clone().normalize();
      const playerForward = this.player.forward.clone().normalize();

      // World up axis (north pole direction)
      const worldUp = new THREE.Vector3(0, 1, 0);

      // East direction on sphere: perpendicular to both world up and player up
      // This points in the direction of increasing longitude (rotation around Y)
      let localEast = new THREE.Vector3().crossVectors(worldUp, playerUp);

      if (localEast.lengthSq() < 0.000001) {
        // At poles, east is undefined - use arbitrary
        heading = 0;
      } else {
        localEast.normalize();

        // North direction on sphere: perpendicular to both player up and east
        const localNorth = new THREE.Vector3().crossVectors(localEast, playerUp).normalize();

        // Project player forward onto tangent plane
        const forwardFlat = playerForward.clone()
          .sub(playerUp.clone().multiplyScalar(playerUp.dot(playerForward)));

        if (forwardFlat.lengthSq() < 0.000001) {
          heading = 0;
        } else {
          forwardFlat.normalize();

          // Calculate heading: how far clockwise from north is our forward?
          const forwardDotNorth = forwardFlat.dot(localNorth);
          const forwardDotEast = forwardFlat.dot(localEast);

          // atan2(east, north) gives angle from north, positive = clockwise (east)
          heading = Math.atan2(forwardDotEast, forwardDotNorth) * (180 / Math.PI);

          // Fix N/S inversion - add 180 degrees
          heading += 180;
        }
      }
    }

    // Normalize to 0-360
    if (heading < 0) heading += 360;
    if (heading >= 360) heading -= 360;

    // Calculate track position
    // We want the current heading to appear at the center of the compass
    // Track has 3 rotations worth of markers, we use the middle rotation
    const centerOffset = this.compassContainerWidth / 2;
    const middleRotationOffset = 360 * this.compassPixelsPerDegree; // Start of middle rotation

    // Position = where we want heading 0 to be, minus current heading offset
    let position = centerOffset + middleRotationOffset - (heading * this.compassPixelsPerDegree);

    // Keep position within valid range to prevent disappearing
    const oneRotation = 360 * this.compassPixelsPerDegree;
    while (position < -oneRotation) {
      position += oneRotation;
    }
    while (position > oneRotation) {
      position -= oneRotation;
    }

    this.compassTrack.style.left = `${position}px`;
  }

  createHealthStaminaUI() {
    // Container for both bars
    const barsContainer = document.createElement('div');
    barsContainer.id = 'player-stats';
    barsContainer.style.cssText = `
      position: absolute;
      bottom: 20px;
      right: 20px;
      display: flex;
      flex-direction: column;
      gap: 8px;
      pointer-events: none;
      z-index: 100;
    `;

    // Health bar container
    const healthBarOuter = document.createElement('div');
    healthBarOuter.id = 'health-bar-outer';
    healthBarOuter.style.cssText = `
      position: relative;
      width: 200px;
      height: 20px;
      background: rgba(0, 0, 0, 0.5);
      border: 2px solid #ff4444;
      border-radius: 4px;
      overflow: hidden;
    `;

    const healthBarInner = document.createElement('div');
    healthBarInner.id = 'health-bar-inner';
    healthBarInner.style.cssText = `
      width: 100%;
      height: 100%;
      background: linear-gradient(90deg, #ff4444, #ff6666);
      transition: width 0.2s ease;
    `;

    const healthLabel = document.createElement('div');
    healthLabel.id = 'health-label';
    healthLabel.style.cssText = `
      position: absolute;
      top: 0;
      left: 0;
      width: 100%;
      height: 100%;
      display: flex;
      align-items: center;
      justify-content: center;
      color: white;
      font-size: 12px;
      font-weight: bold;
      font-family: Arial;
      text-shadow: 1px 1px 2px black;
    `;
    healthLabel.textContent = '100';

    healthBarOuter.appendChild(healthBarInner);
    healthBarOuter.appendChild(healthLabel);

    // Stamina bar container
    const staminaBarOuter = document.createElement('div');
    staminaBarOuter.id = 'stamina-bar-outer';
    staminaBarOuter.style.cssText = `
      width: 200px;
      height: 14px;
      background: rgba(0, 0, 0, 0.5);
      border: 2px solid #44aaff;
      border-radius: 4px;
      overflow: hidden;
    `;

    const staminaBarInner = document.createElement('div');
    staminaBarInner.id = 'stamina-bar-inner';
    staminaBarInner.style.cssText = `
      width: 100%;
      height: 100%;
      background: linear-gradient(90deg, #44aaff, #66ccff);
      transition: width 0.1s ease;
    `;

    staminaBarOuter.appendChild(staminaBarInner);

    // Combat mode icon
    const combatModeIcon = document.createElement('div');
    combatModeIcon.id = 'combat-mode-icon';
    combatModeIcon.style.cssText = `
      width: 40px;
      height: 40px;
      background: rgba(0, 0, 0, 0.6);
      border: 2px solid #ffaa00;
      border-radius: 6px;
      display: flex;
      align-items: center;
      justify-content: center;
      color: #ffaa00;
      font-size: 20px;
      font-weight: bold;
      font-family: Arial, sans-serif;
      text-shadow: 1px 1px 2px black;
      margin-top: 4px;
      align-self: flex-end;
    `;
    combatModeIcon.textContent = 'M';

    barsContainer.appendChild(healthBarOuter);
    barsContainer.appendChild(staminaBarOuter);
    barsContainer.appendChild(combatModeIcon);
    document.body.appendChild(barsContainer);

    // Store references for updates
    this.healthBarInner = healthBarInner;
    this.healthLabel = healthLabel;
    this.staminaBarInner = staminaBarInner;
    this.combatModeIcon = combatModeIcon;
  }

  updateHealthBar() {
    const healthPercent = (this.player.health / this.player.maxHealth) * 100;
    this.healthBarInner.style.width = `${healthPercent}%`;
    this.healthLabel.textContent = Math.round(this.player.health);

    // Color change based on health
    if (healthPercent < 25) {
      this.healthBarInner.style.background = 'linear-gradient(90deg, #ff0000, #ff3333)';
    } else if (healthPercent < 50) {
      this.healthBarInner.style.background = 'linear-gradient(90deg, #ff6600, #ff9933)';
    } else {
      this.healthBarInner.style.background = 'linear-gradient(90deg, #ff4444, #ff6666)';
    }
  }

  updateStaminaBar() {
    const staminaPercent = (this.player.stamina / this.player.maxStamina) * 100;
    this.staminaBarInner.style.width = `${staminaPercent}%`;

    // Gray out when too low to dash
    if (this.player.stamina < this.player.dashStaminaCost) {
      this.staminaBarInner.style.background = 'linear-gradient(90deg, #666666, #888888)';
    } else {
      this.staminaBarInner.style.background = 'linear-gradient(90deg, #44aaff, #66ccff)';
    }
  }

  updateCombatModeIcon() {
    if (!this.combatModeIcon) return;

    if (this.player.combatMode === 'melee') {
      this.combatModeIcon.textContent = 'M';
      this.combatModeIcon.style.borderColor = '#ffaa00';
      this.combatModeIcon.style.color = '#ffaa00';
      // Show melee move list
      if (this.meleeMoveList) {
        this.meleeMoveList.style.display = 'block';
      }
    } else {
      this.combatModeIcon.textContent = 'F';
      this.combatModeIcon.style.borderColor = '#ff4444';
      this.combatModeIcon.style.color = '#ff4444';
      // Hide melee move list
      if (this.meleeMoveList) {
        this.meleeMoveList.style.display = 'none';
      }
    }
  }

  updateLockOnIndicator() {
    if (!this.lockOnReticle) return;

    const target = this.player.lockedTarget;

    if (!target) {
      this.lockOnReticle.style.display = 'none';
      return;
    }

    // Project target position to screen coordinates
    const targetPos = target.getPosition();
    const screenPos = targetPos.clone().project(this.player.camera);

    // Check if target is in front of camera
    if (screenPos.z > 1) {
      this.lockOnReticle.style.display = 'none';
      return;
    }

    // Convert to pixel coordinates
    const x = (screenPos.x * 0.5 + 0.5) * window.innerWidth;
    const y = (-screenPos.y * 0.5 + 0.5) * window.innerHeight;

    // Position reticle centered on target
    this.lockOnReticle.style.display = 'block';
    this.lockOnReticle.style.left = `${x - 30}px`;
    this.lockOnReticle.style.top = `${y - 30}px`;
  }

  updateAngleIndicator() {
    // Update head angle indicator
    const pitch = this.player.pitch;
    const pitchDegrees = (pitch * 180 / Math.PI).toFixed(1);

    // Map pitch (-90 to +90 degrees) to position (0% to 100%)
    // -90 (looking down) = 100% (bottom)
    // 0 (looking forward) = 50% (middle)
    // +90 (looking up) = 0% (top)
    const percentage = 50 - (pitch * 180 / Math.PI) * (50 / 90);

    this.angleBar.style.top = `${percentage}%`;
    this.angleText.textContent = `${pitchDegrees}°`;
  }

  updateDayNightCycle(deltaTime) {
    if (!this.environmentConfig.dayNightCycle.enabled) return;
    if (!this.planet) return; // Safety check

    // Update time of day
    const cycleSpeed = 1 / this.environmentConfig.dayNightCycle.cycleDuration;
    const previousTimeOfDay = this.timeOfDay;
    this.timeOfDay = (this.timeOfDay + cycleSpeed * deltaTime) % 1;

    // Log sun position every 3 game hours (0.125 of the day cycle)
    if (!this.lastLoggedHour) this.lastLoggedHour = 0;
    const currentHour = Math.floor(this.timeOfDay * 24);
    const previousHour = Math.floor(previousTimeOfDay * 24);

    // Log every 3 hours (0, 3, 6, 9, 12, 15, 18, 21)
    if (currentHour !== previousHour && currentHour % 3 === 0) {
      // Will log after position is calculated
      this.shouldLogSunPosition = true;
    }

    // Calculate sun position
    const angle = this.timeOfDay * Math.PI * 2;
    const distance = this.environmentConfig.sun.distance;

    // Calculate sun direction (unit vector from origin toward sun)
    let sunDirection;
    if (this.planet.useProcedural) {
      // For flat terrain: sun moves in an arc from east to west
      // timeOfDay: 0=midnight, 0.25=sunrise, 0.5=noon, 0.75=sunset
      // Offset by -PI/2 so that angle=0 corresponds to sunrise in the east
      const sunAngle = angle - Math.PI / 2;
      // X axis is east-west (east is +X), Y axis is up-down, Z axis is north-south
      sunDirection = new THREE.Vector3(
        Math.cos(sunAngle),  // East at sunrise, West at sunset
        Math.sin(sunAngle),  // Height: rises and sets properly
        0  // Sun moves in the X-Y plane
      ).normalize();
    } else {
      // For spherical planet: sun rotates around the sphere in X-Y plane
      sunDirection = new THREE.Vector3(
        Math.cos(angle),
        Math.sin(angle),
        0
      ).normalize();
    }

    // Update directional light - position it far away in the sun direction
    this.sunLight.position.copy(sunDirection.clone().multiplyScalar(distance));

    // Position sun in skybox scene - far away in view direction (skybox style)
    // Sun appears at "infinite" distance by being placed very far from camera
    const skyboxDistance = 500; // Distance for skybox rendering
    this.sun.position.copy(sunDirection.clone().multiplyScalar(skyboxDistance));

    // Log sun position every 3 hours if flagged
    if (this.shouldLogSunPosition) {
      this.shouldLogSunPosition = false;
      const hours = Math.floor(this.timeOfDay * 24);
      const gameTime = `${String(hours).padStart(2, '0')}:00`;

      console.log(`[${gameTime}] Sun Direction:`, {
        x: sunDirection.x.toFixed(3),
        y: sunDirection.y.toFixed(3),
        z: sunDirection.z.toFixed(3),
        angle: `${(angle * 180 / Math.PI).toFixed(1)}°`,
        timeOfDay: this.timeOfDay.toFixed(3),
        terrain: this.planet.useProcedural ? 'procedural' : 'spherical'
      });
    }

    // Calculate light intensity based on sun direction
    let dayAmount;

    if (this.planet.useProcedural) {
      // For flat terrain: use sun Y direction (height) to determine day/night
      // When sun is above horizon (Y > 0), it's day
      dayAmount = Math.max(0, sunDirection.y);
    } else {
      // For spherical planet: use dot product between player position and sun direction
      const playerPosition = this.player.position.clone().normalize();
      const dotProduct = playerPosition.dot(sunDirection);
      dayAmount = Math.max(0, dotProduct);
    }

    // Update ambient light
    const ambientConfig = this.environmentConfig.ambient;
    const dayColor = new THREE.Color(
      ambientConfig.dayColor.r,
      ambientConfig.dayColor.g,
      ambientConfig.dayColor.b
    );
    const nightColor = new THREE.Color(
      ambientConfig.nightColor.r,
      ambientConfig.nightColor.g,
      ambientConfig.nightColor.b
    );

    this.ambientLight.color.lerpColors(nightColor, dayColor, dayAmount);
    this.ambientLight.intensity = THREE.MathUtils.lerp(
      ambientConfig.nightIntensity,
      ambientConfig.dayIntensity,
      dayAmount
    );

    // Update sun light intensity
    this.sunLight.intensity = this.environmentConfig.sun.intensity * Math.max(0, dayAmount);

    // Update sky color
    const skyConfig = this.environmentConfig.skyColor;
    const daySkyColor = new THREE.Color(skyConfig.day.r, skyConfig.day.g, skyConfig.day.b);
    const nightSkyColor = new THREE.Color(skyConfig.night.r, skyConfig.night.g, skyConfig.night.b);
    const skyColor = new THREE.Color().lerpColors(nightSkyColor, daySkyColor, dayAmount);

    this.renderer.setClearColor(skyColor);
  }

  onWindowResize() {
    this.player.camera.aspect = window.innerWidth / window.innerHeight;
    this.player.camera.updateProjectionMatrix();
    this.renderer.setSize(window.innerWidth, window.innerHeight);
  }

  animate() {
    requestAnimationFrame(() => this.animate());

    // Only update game logic if not paused
    if (!this.isPaused) {
      const currentTime = performance.now();
      const deltaTime = (currentTime - this.lastTime) / 1000;
      this.lastTime = currentTime;

      // Update player
      this.player.update(deltaTime);

      // Update enemies
      if (this.enemies) {
        for (const enemy of this.enemies) {
          enemy.update(deltaTime);
        }
      }

      // Update day/night cycle
      this.updateDayNightCycle(deltaTime);

      // Update UI
      this.updateAngleIndicator();
      this.updateClock();
      this.updateCompass();
      this.updateHealthBar();
      this.updateStaminaBar();
      this.updateCombatModeIcon();
      this.updateLockOnIndicator();
    }

    // Render main scene with horizon culling
    this.renderer.render(this.scene, this.player.getCamera());

    // Render sun scene with extended far plane (no culling)
    // Save original camera far plane
    const originalFar = this.player.camera.far;

    // Temporarily extend far plane to include sun
    this.player.camera.far = 1000; // Large enough to include sun at 200 units
    this.player.camera.updateProjectionMatrix();

    // Render sun scene without clearing (additive render)
    this.renderer.autoClear = false;
    this.renderer.render(this.sunScene, this.player.getCamera());
    this.renderer.autoClear = true;

    // Restore original far plane
    this.player.camera.far = originalFar;
    this.player.camera.updateProjectionMatrix();
  }

  updateClock() {
    if (this.clockElement && this.environmentConfig.showClock) {
      // Convert timeOfDay (0-1) to 24-hour time
      // timeOfDay: 0 = midnight (00:00:00), 0.5 = noon (12:00:00), 1 = midnight (00:00:00)
      const totalSeconds = this.timeOfDay * 24 * 60 * 60;
      const hours = Math.floor(totalSeconds / 3600) % 24;
      const minutes = Math.floor((totalSeconds % 3600) / 60);
      const seconds = Math.floor(totalSeconds % 60);

      // Format as HH:MM:SS
      const formattedTime = `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
      this.clockElement.textContent = formattedTime;
    }
  }

  updateRenderDistance() {
    if (!this.player || !this.graphicsConfig) return;

    // Calculate horizon distance based on planet radius and player height above surface
    // Using the formula: distance = sqrt(2 * radius * height + height^2)
    // where height is the player's height above the surface, not from planet center
    const heightAboveSurface = this.playerConfig.height;
    const planetRadius = this.planetConfig.radius;
    const horizonDistance = Math.sqrt(2 * planetRadius * heightAboveSurface + heightAboveSurface * heightAboveSurface);

    // Apply multiplier and use either horizon distance or manual render distance
    let farPlane;
    if (this.graphicsConfig.useHorizonCulling) {
      farPlane = horizonDistance * this.graphicsConfig.horizonCullingMultiplier;
    } else {
      farPlane = this.graphicsConfig.renderDistance;
    }

    console.log('Graphics Config:', {
      useHorizonCulling: this.graphicsConfig.useHorizonCulling,
      horizonDistance: horizonDistance.toFixed(2),
      multiplier: this.graphicsConfig.horizonCullingMultiplier,
      calculatedFarPlane: farPlane.toFixed(2),
      finalFarPlane: farPlane.toFixed(2)
    });

    // Update camera far plane (no minimum - let horizon culling work as intended)
    this.player.camera.far = farPlane;
    this.player.camera.updateProjectionMatrix();
  }
}


// Start game when page loads
window.addEventListener('DOMContentLoaded', () => {
  new Game();
});
