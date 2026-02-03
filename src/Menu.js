export class Menu {
  constructor(onStartGame, gameConfig, isPauseMenu = false, playerConfig = null, planetConfig = null, environmentConfig = null, graphicsConfig = null, proceduralConfig = null) {
    this.onStartGame = onStartGame;
    this.gameConfig = gameConfig;
    this.isPauseMenu = isPauseMenu;
    this.currentScreen = isPauseMenu ? 'main' : 'splash'; // Skip splash for pause menu
    this.settings = { ...gameConfig.settings };

    // Store config references for developer menu
    this.playerConfig = playerConfig ? JSON.parse(JSON.stringify(playerConfig)) : null;
    this.planetConfig = planetConfig ? JSON.parse(JSON.stringify(planetConfig)) : null;
    this.environmentConfig = environmentConfig ? JSON.parse(JSON.stringify(environmentConfig)) : null;
    this.graphicsConfig = graphicsConfig ? JSON.parse(JSON.stringify(graphicsConfig)) : null;
    this.proceduralConfig = proceduralConfig ? JSON.parse(JSON.stringify(proceduralConfig)) : null;

    // Menu navigation
    this.menuButtons = [];
    this.selectedButtonIndex = 0;
    this.navigationCooldown = 0;
    this.navigationDelay = 200; // ms between menu navigation inputs

    this.createMenuUI();
    this.setupMenuControls();
  }

  createMenuUI() {
    // Create menu container
    this.menuContainer = document.createElement('div');
    this.menuContainer.id = 'menu-container';
    this.menuContainer.style.cssText = `
      position: fixed;
      top: 0;
      left: 0;
      width: 100%;
      height: 100%;
      background: ${this.isPauseMenu ? 'rgba(0, 0, 0, 0.8)' : 'linear-gradient(135deg, #1a1a2e 0%, #16213e 100%)'};
      z-index: 1000;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      font-family: Arial, sans-serif;
    `;
    document.body.appendChild(this.menuContainer);

    if (this.isPauseMenu) {
      this.showMainMenu();
    } else {
      this.showSplashScreen();
    }
  }

  showSplashScreen() {
    this.currentScreen = 'splash';
    this.menuContainer.innerHTML = '';

    const splashContent = document.createElement('div');
    splashContent.style.cssText = `
      text-align: center;
      animation: fadeIn 1s ease-in;
      cursor: pointer;
    `;

    const title = document.createElement('h1');
    title.textContent = this.gameConfig.title;
    title.style.cssText = `
      font-size: 72px;
      color: #00d4ff;
      margin: 0 0 20px 0;
      text-shadow: 0 0 20px rgba(0, 212, 255, 0.5);
      font-weight: bold;
    `;

    const subtitle = document.createElement('p');
    subtitle.textContent = 'Press any Key, Button, or Click';
    subtitle.style.cssText = `
      font-size: 24px;
      color: #ffffff;
      animation: blink 1.5s ease-in-out infinite;
    `;

    // Add click handler to splash screen
    splashContent.addEventListener('click', () => {
      if (this.currentScreen === 'splash') {
        this.showMainMenu();
      }
    });

    splashContent.appendChild(title);
    splashContent.appendChild(subtitle);
    this.menuContainer.appendChild(splashContent);

    // Add CSS animations
    const style = document.createElement('style');
    style.textContent = `
      @keyframes fadeIn {
        from { opacity: 0; }
        to { opacity: 1; }
      }
      @keyframes blink {
        0%, 100% { opacity: 1; }
        50% { opacity: 0.3; }
      }
    `;
    document.head.appendChild(style);
  }

  showMainMenu() {
    this.currentScreen = 'main';
    this.menuContainer.innerHTML = '';
    this.menuButtons = [];
    this.selectedButtonIndex = 0;

    const mainContent = document.createElement('div');
    mainContent.style.cssText = `
      text-align: center;
    `;

    const title = document.createElement('h1');
    title.textContent = this.isPauseMenu ? 'PAUSED' : this.gameConfig.title;
    title.style.cssText = `
      font-size: 48px;
      color: #00d4ff;
      margin: 0 0 60px 0;
      text-shadow: 0 0 20px rgba(0, 212, 255, 0.5);
    `;

    const buttonContainer = document.createElement('div');
    buttonContainer.style.cssText = `
      display: flex;
      flex-direction: column;
      gap: 20px;
      align-items: center;
    `;

    const resumeButton = this.isPauseMenu
      ? this.createMenuButton('RESUME', () => this.startGame())
      : this.createMenuButton('START', () => this.startGame());
    const settingsButton = this.createMenuButton('SETTINGS', () => this.showSettingsMenu());
    const developerButton = this.createMenuButton('DEVELOPER MENU', () => this.showDeveloperMenu());

    buttonContainer.appendChild(resumeButton);
    buttonContainer.appendChild(settingsButton);
    buttonContainer.appendChild(developerButton);

    mainContent.appendChild(title);
    mainContent.appendChild(buttonContainer);
    this.menuContainer.appendChild(mainContent);

    this.updateButtonSelection();
  }

  showSettingsMenu() {
    this.currentScreen = 'settings';
    this.menuContainer.innerHTML = '';
    this.menuButtons = [];
    this.selectedButtonIndex = 0;

    const settingsContent = document.createElement('div');
    settingsContent.style.cssText = `
      text-align: center;
      width: 600px;
    `;

    const title = document.createElement('h1');
    title.textContent = 'SETTINGS';
    title.style.cssText = `
      font-size: 48px;
      color: #00d4ff;
      margin: 0 0 40px 0;
    `;

    const buttonContainer = document.createElement('div');
    buttonContainer.style.cssText = `
      display: flex;
      flex-direction: column;
      gap: 20px;
      align-items: center;
    `;

    const controlsButton = this.createMenuButton('CONTROLS', () => this.showControlsMenu());
    const soundButton = this.createMenuButton('SOUND', null, true);
    const displayButton = this.createMenuButton('DISPLAY', null, true);
    const backButton = this.createMenuButton('BACK', () => this.showMainMenu());

    buttonContainer.appendChild(controlsButton);
    buttonContainer.appendChild(soundButton);
    buttonContainer.appendChild(displayButton);
    buttonContainer.appendChild(backButton);

    settingsContent.appendChild(title);
    settingsContent.appendChild(buttonContainer);
    this.menuContainer.appendChild(settingsContent);

    this.updateButtonSelection();
  }

  showControlsMenu() {
    this.currentScreen = 'controls';
    this.menuContainer.innerHTML = '';
    this.menuButtons = [];
    this.selectedButtonIndex = 0;

    const controlsContent = document.createElement('div');
    controlsContent.style.cssText = `
      text-align: center;
      width: 700px;
    `;

    const title = document.createElement('h1');
    title.textContent = 'CONTROLS';
    title.style.cssText = `
      font-size: 48px;
      color: #00d4ff;
      margin: 0 0 40px 0;
    `;

    const optionsContainer = document.createElement('div');
    optionsContainer.style.cssText = `
      display: flex;
      flex-direction: column;
      gap: 30px;
      margin-bottom: 40px;
    `;

    // Mouse Sensitivity Slider - create as interactive button
    const sensitivityOption = this.createInteractiveSlider(
      'Mouse Sensitivity',
      this.settings.mouseSensitivity,
      0.0005,
      0.005,
      0.0001,
      (value) => {
        this.settings.mouseSensitivity = value;
      }
    );

    // Invert Controller Vertical Toggle - create as interactive button
    const invertOption = this.createInteractiveToggle(
      'Invert Controller Vertical',
      this.settings.invertControllerVertical,
      (value) => {
        this.settings.invertControllerVertical = value;
      }
    );

    optionsContainer.appendChild(sensitivityOption.element);
    optionsContainer.appendChild(invertOption.element);

    // Track these as interactive options
    this.menuButtons.push(sensitivityOption);
    this.menuButtons.push(invertOption);

    const backButton = this.createMenuButton('BACK', () => this.showSettingsMenu());

    controlsContent.appendChild(title);
    controlsContent.appendChild(optionsContainer);
    controlsContent.appendChild(backButton);
    this.menuContainer.appendChild(controlsContent);

    this.updateButtonSelection();
  }

  createMenuButton(text, onClick, disabled = false) {
    const button = document.createElement('button');
    button.textContent = text;
    button.style.cssText = `
      width: 300px;
      padding: 15px 30px;
      font-size: 24px;
      font-weight: bold;
      color: ${disabled ? '#666666' : '#ffffff'};
      background: ${disabled ? '#333333' : 'linear-gradient(135deg, #00d4ff 0%, #0099cc 100%)'};
      border: 3px solid ${disabled ? '#444444' : '#00d4ff'};
      border-radius: 10px;
      cursor: ${disabled ? 'not-allowed' : 'pointer'};
      transition: all 0.3s ease;
      text-shadow: ${disabled ? 'none' : '0 2px 4px rgba(0, 0, 0, 0.3)'};
      box-shadow: ${disabled ? 'none' : '0 4px 15px rgba(0, 212, 255, 0.3)'};
    `;

    if (!disabled) {
      button.addEventListener('mouseenter', () => {
        const index = this.menuButtons.indexOf(button);
        if (index !== -1) {
          this.selectedButtonIndex = index;
          this.updateButtonSelection();
        }
      });

      button.addEventListener('click', onClick);

      // Track button
      this.menuButtons.push({ element: button, onClick, disabled });
    } else {
      // Still track disabled buttons
      this.menuButtons.push({ element: button, onClick: null, disabled: true });
    }

    return button;
  }

  updateButtonSelection() {
    this.menuButtons.forEach((btn, index) => {
      const isSelected = index === this.selectedButtonIndex;
      if (!btn.disabled) {
        if (btn.type === 'slider' || btn.type === 'toggle') {
          btn.element.style.border = isSelected
            ? '2px solid #00d4ff'
            : '2px solid rgba(0, 212, 255, 0.3)';
          btn.element.style.boxShadow = isSelected
            ? '0 0 15px rgba(0, 212, 255, 0.5)'
            : 'none';
        } else {
          btn.element.style.transform = isSelected ? 'scale(1.05)' : 'scale(1)';
          btn.element.style.boxShadow = isSelected
            ? '0 6px 20px rgba(0, 212, 255, 0.5)'
            : '0 4px 15px rgba(0, 212, 255, 0.3)';
        }
      }
    });
  }

  selectButton() {
    const selected = this.menuButtons[this.selectedButtonIndex];
    if (selected && !selected.disabled && selected.onClick) {
      selected.onClick();
    }
  }

  adjustSelectedOption(direction) {
    const selected = this.menuButtons[this.selectedButtonIndex];
    if (!selected || selected.disabled) return;

    if (selected.type === 'slider' && selected.adjust) {
      selected.adjust(direction);
    } else if (selected.type === 'toggle' && selected.toggle) {
      selected.toggle();
    }
  }

  createInteractiveSlider(label, initialValue, min, max, step, onChange) {
    const container = document.createElement('div');
    container.style.cssText = `
      background: rgba(0, 212, 255, 0.1);
      padding: 20px;
      border-radius: 10px;
      border: 2px solid rgba(0, 212, 255, 0.3);
      transition: all 0.3s ease;
    `;

    const labelElement = document.createElement('div');
    labelElement.style.cssText = `
      color: #ffffff;
      font-size: 20px;
      margin-bottom: 15px;
      display: flex;
      justify-content: space-between;
      align-items: center;
    `;

    const labelText = document.createElement('span');
    labelText.textContent = label;

    const valueDisplay = document.createElement('span');
    valueDisplay.textContent = initialValue.toFixed(4);
    valueDisplay.style.cssText = `
      color: #00d4ff;
      font-weight: bold;
    `;

    labelElement.appendChild(labelText);
    labelElement.appendChild(valueDisplay);

    const progressBar = document.createElement('div');
    progressBar.style.cssText = `
      width: 100%;
      height: 8px;
      background: #333333;
      border-radius: 5px;
      position: relative;
    `;

    const progressFill = document.createElement('div');
    const percentage = ((initialValue - min) / (max - min)) * 100;
    progressFill.style.cssText = `
      width: ${percentage}%;
      height: 100%;
      background: #00d4ff;
      border-radius: 5px;
      transition: width 0.1s;
    `;

    progressBar.appendChild(progressFill);
    container.appendChild(labelElement);
    container.appendChild(progressBar);

    let currentValue = initialValue;

    const adjustValue = (direction) => {
      const largeStep = step * 5;
      currentValue += direction * largeStep;
      currentValue = Math.max(min, Math.min(max, currentValue));
      currentValue = Math.round(currentValue / step) * step;

      const percentage = ((currentValue - min) / (max - min)) * 100;
      progressFill.style.width = `${percentage}%`;
      valueDisplay.textContent = currentValue.toFixed(4);
      onChange(currentValue);
    };

    const setValueFromClick = (clientX) => {
      const rect = progressBar.getBoundingClientRect();
      const clickX = clientX - rect.left;
      const percentage = Math.max(0, Math.min(1, clickX / rect.width));
      currentValue = min + (max - min) * percentage;
      currentValue = Math.round(currentValue / step) * step;
      currentValue = Math.max(min, Math.min(max, currentValue));

      const displayPercentage = ((currentValue - min) / (max - min)) * 100;
      progressFill.style.width = `${displayPercentage}%`;
      valueDisplay.textContent = currentValue.toFixed(4);
      onChange(currentValue);
    };

    // Add click handler
    progressBar.addEventListener('click', (e) => {
      e.stopPropagation();
      setValueFromClick(e.clientX);
    });

    // Add drag handler
    let isDragging = false;
    progressBar.addEventListener('mousedown', (e) => {
      e.stopPropagation();
      isDragging = true;
      setValueFromClick(e.clientX);
    });

    document.addEventListener('mousemove', (e) => {
      if (isDragging) {
        setValueFromClick(e.clientX);
      }
    });

    document.addEventListener('mouseup', () => {
      isDragging = false;
    });

    // Make progress bar cursor pointer
    progressBar.style.cursor = 'pointer';

    return {
      element: container,
      type: 'slider',
      disabled: false,
      adjust: adjustValue,
      onClick: null
    };
  }

  createInteractiveToggle(label, initialValue, onChange) {
    const container = document.createElement('div');
    container.style.cssText = `
      background: rgba(0, 212, 255, 0.1);
      padding: 20px;
      border-radius: 10px;
      border: 2px solid rgba(0, 212, 255, 0.3);
      display: flex;
      justify-content: space-between;
      align-items: center;
      transition: all 0.3s ease;
      cursor: pointer;
    `;

    const labelElement = document.createElement('div');
    labelElement.textContent = label;
    labelElement.style.cssText = `
      color: #ffffff;
      font-size: 20px;
    `;

    const toggleContainer = document.createElement('div');
    toggleContainer.style.cssText = `
      width: 60px;
      height: 30px;
      background: ${initialValue ? '#00d4ff' : '#666666'};
      border-radius: 15px;
      position: relative;
      cursor: pointer;
      transition: background 0.3s ease;
    `;

    const toggleButton = document.createElement('div');
    toggleButton.style.cssText = `
      width: 26px;
      height: 26px;
      background: #ffffff;
      border-radius: 50%;
      position: absolute;
      top: 2px;
      left: ${initialValue ? '32px' : '2px'};
      transition: left 0.3s ease;
      box-shadow: 0 2px 5px rgba(0, 0, 0, 0.3);
    `;

    toggleContainer.appendChild(toggleButton);
    container.appendChild(labelElement);
    container.appendChild(toggleContainer);

    let isOn = initialValue;

    const toggleValue = () => {
      isOn = !isOn;
      toggleContainer.style.background = isOn ? '#00d4ff' : '#666666';
      toggleButton.style.left = isOn ? '32px' : '2px';
      onChange(isOn);
    };

    // Make both container and toggle clickable
    container.addEventListener('click', (e) => {
      e.stopPropagation();
      toggleValue();
    });

    return {
      element: container,
      type: 'toggle',
      disabled: false,
      toggle: toggleValue,
      onClick: null
    };
  }

  createSliderOption(label, initialValue, min, max, step, onChange) {
    const container = document.createElement('div');
    container.style.cssText = `
      background: rgba(0, 212, 255, 0.1);
      padding: 20px;
      border-radius: 10px;
      border: 2px solid rgba(0, 212, 255, 0.3);
    `;

    const labelElement = document.createElement('div');
    labelElement.style.cssText = `
      color: #ffffff;
      font-size: 20px;
      margin-bottom: 15px;
      display: flex;
      justify-content: space-between;
      align-items: center;
    `;

    const labelText = document.createElement('span');
    labelText.textContent = label;

    const valueDisplay = document.createElement('span');
    valueDisplay.textContent = initialValue.toFixed(4);
    valueDisplay.style.cssText = `
      color: #00d4ff;
      font-weight: bold;
    `;

    labelElement.appendChild(labelText);
    labelElement.appendChild(valueDisplay);

    const slider = document.createElement('input');
    slider.type = 'range';
    slider.min = min;
    slider.max = max;
    slider.step = step;
    slider.value = initialValue;
    slider.style.cssText = `
      width: 100%;
      height: 8px;
      border-radius: 5px;
      background: #333333;
      outline: none;
      -webkit-appearance: none;
    `;

    // Style the slider thumb
    const sliderStyle = document.createElement('style');
    sliderStyle.textContent = `
      input[type=range]::-webkit-slider-thumb {
        -webkit-appearance: none;
        appearance: none;
        width: 20px;
        height: 20px;
        border-radius: 50%;
        background: #00d4ff;
        cursor: pointer;
        box-shadow: 0 0 10px rgba(0, 212, 255, 0.5);
      }
      input[type=range]::-moz-range-thumb {
        width: 20px;
        height: 20px;
        border-radius: 50%;
        background: #00d4ff;
        cursor: pointer;
        border: none;
        box-shadow: 0 0 10px rgba(0, 212, 255, 0.5);
      }
    `;
    document.head.appendChild(sliderStyle);

    slider.addEventListener('input', (e) => {
      const value = parseFloat(e.target.value);
      valueDisplay.textContent = value.toFixed(4);
      onChange(value);
    });

    container.appendChild(labelElement);
    container.appendChild(slider);

    return container;
  }

  createToggleOption(label, initialValue, onChange) {
    const container = document.createElement('div');
    container.style.cssText = `
      background: rgba(0, 212, 255, 0.1);
      padding: 20px;
      border-radius: 10px;
      border: 2px solid rgba(0, 212, 255, 0.3);
      display: flex;
      justify-content: space-between;
      align-items: center;
    `;

    const labelElement = document.createElement('div');
    labelElement.textContent = label;
    labelElement.style.cssText = `
      color: #ffffff;
      font-size: 20px;
    `;

    const toggleContainer = document.createElement('div');
    toggleContainer.style.cssText = `
      width: 60px;
      height: 30px;
      background: ${initialValue ? '#00d4ff' : '#666666'};
      border-radius: 15px;
      position: relative;
      cursor: pointer;
      transition: background 0.3s ease;
    `;

    const toggleButton = document.createElement('div');
    toggleButton.style.cssText = `
      width: 26px;
      height: 26px;
      background: #ffffff;
      border-radius: 50%;
      position: absolute;
      top: 2px;
      left: ${initialValue ? '32px' : '2px'};
      transition: left 0.3s ease;
      box-shadow: 0 2px 5px rgba(0, 0, 0, 0.3);
    `;

    toggleContainer.appendChild(toggleButton);

    let isOn = initialValue;
    toggleContainer.addEventListener('click', () => {
      isOn = !isOn;
      toggleContainer.style.background = isOn ? '#00d4ff' : '#666666';
      toggleButton.style.left = isOn ? '32px' : '2px';
      onChange(isOn);
    });

    container.appendChild(labelElement);
    container.appendChild(toggleContainer);

    return container;
  }

  setupMenuControls() {
    // Listen for any key or gamepad button on splash screen
    this.keyPressHandler = () => {
      if (this.currentScreen === 'splash') {
        this.showMainMenu();
      }
    };

    // Track previous button states to detect button press (not hold)
    this.previousButtonStates = [];
    this.previousAxisStates = [];
    this.lastNavigationTime = 0;

    this.gamepadCheckInterval = setInterval(() => {
      const currentTime = Date.now();
      const gamepads = navigator.getGamepads();

      for (let i = 0; i < gamepads.length; i++) {
        const gamepad = gamepads[i];
        if (gamepad) {
          // Initialize previous states if not exists
          if (!this.previousButtonStates[i]) {
            this.previousButtonStates[i] = [];
            for (let j = 0; j < gamepad.buttons.length; j++) {
              this.previousButtonStates[i][j] = false;
            }
          }

          if (!this.previousAxisStates[i]) {
            this.previousAxisStates[i] = { vertical: 0, horizontal: 0 };
          }

          // Check for button presses
          for (let j = 0; j < gamepad.buttons.length; j++) {
            const pressed = gamepad.buttons[j].pressed;
            const wasPressed = this.previousButtonStates[i][j];

            // Detect button press (transition from not pressed to pressed)
            if (pressed && !wasPressed) {
              if (this.currentScreen === 'splash') {
                this.showMainMenu();
              } else {
                // A button (0) or Cross on PlayStation - Select
                if (j === 0) {
                  this.selectButton();
                }
                // B button (1) or Circle on PlayStation - Back
                if (j === 1 && this.currentScreen !== 'main') {
                  // Go back based on current screen
                  if (this.currentScreen === 'settings') {
                    this.showMainMenu();
                  } else if (this.currentScreen === 'controls') {
                    this.showSettingsMenu();
                  }
                }
              }
            }

            this.previousButtonStates[i][j] = pressed;
          }

          // D-pad or stick navigation with cooldown
          if (this.currentScreen !== 'splash' && currentTime - this.lastNavigationTime >= this.navigationDelay) {
            const upPressed = gamepad.buttons[12] && gamepad.buttons[12].pressed;
            const downPressed = gamepad.buttons[13] && gamepad.buttons[13].pressed;
            const leftPressed = gamepad.buttons[14] && gamepad.buttons[14].pressed;
            const rightPressed = gamepad.buttons[15] && gamepad.buttons[15].pressed;

            const leftStickY = gamepad.axes[1];
            const leftStickX = gamepad.axes[0];

            // Detect up/down navigation
            const wasUp = this.previousAxisStates[i].vertical < -0.5;
            const wasDown = this.previousAxisStates[i].vertical > 0.5;
            const wasLeft = this.previousAxisStates[i].horizontal < -0.5;
            const wasRight = this.previousAxisStates[i].horizontal > 0.5;

            const isUp = upPressed || leftStickY < -0.5;
            const isDown = downPressed || leftStickY > 0.5;
            const isLeft = leftPressed || leftStickX < -0.5;
            const isRight = rightPressed || leftStickX > 0.5;

            if (isUp && !wasUp) {
              this.navigateUp();
              this.lastNavigationTime = currentTime;
            } else if (isDown && !wasDown) {
              this.navigateDown();
              this.lastNavigationTime = currentTime;
            } else if (isLeft && !wasLeft) {
              this.adjustSelectedOption(-1);
              this.lastNavigationTime = currentTime;
            } else if (isRight && !wasRight) {
              this.adjustSelectedOption(1);
              this.lastNavigationTime = currentTime;
            }

            this.previousAxisStates[i].vertical = leftStickY;
            this.previousAxisStates[i].horizontal = leftStickX;
          }
        }
      }
    }, 50);

    document.addEventListener('keydown', this.keyPressHandler);
  }

  navigateUp() {
    if (this.menuButtons.length === 0) return;

    do {
      this.selectedButtonIndex--;
      if (this.selectedButtonIndex < 0) {
        this.selectedButtonIndex = this.menuButtons.length - 1;
      }
    } while (this.menuButtons[this.selectedButtonIndex].disabled);

    this.updateButtonSelection();
  }

  navigateDown() {
    if (this.menuButtons.length === 0) return;

    do {
      this.selectedButtonIndex++;
      if (this.selectedButtonIndex >= this.menuButtons.length) {
        this.selectedButtonIndex = 0;
      }
    } while (this.menuButtons[this.selectedButtonIndex].disabled);

    this.updateButtonSelection();
  }

  showDeveloperMenu() {
    this.currentScreen = 'developer';
    this.menuContainer.innerHTML = '';
    this.menuButtons = [];
    this.selectedButtonIndex = 0;

    const developerContent = document.createElement('div');
    developerContent.style.cssText = `
      text-align: center;
      width: 600px;
      max-height: 90vh;
      overflow-y: auto;
      padding: 20px;
    `;

    const title = document.createElement('h1');
    title.textContent = 'DEVELOPER MENU';
    title.style.cssText = `
      font-size: 48px;
      color: #00d4ff;
      margin: 0 0 40px 0;
    `;

    const buttonContainer = document.createElement('div');
    buttonContainer.style.cssText = `
      display: flex;
      flex-direction: column;
      gap: 20px;
      align-items: center;
    `;

    const playerButton = this.createMenuButton('PLAYER CONFIG', () => this.showPlayerConfigMenu());
    const planetButton = this.createMenuButton('PLANET CONFIG', () => this.showPlanetConfigMenu());
    const environmentButton = this.createMenuButton('ENVIRONMENT CONFIG', () => this.showEnvironmentConfigMenu());
    const graphicsButton = this.createMenuButton('GRAPHICS CONFIG', () => this.showGraphicsConfigMenu());
    const proceduralButton = this.createMenuButton('PROCEDURAL GENERATION', () => this.showProceduralConfigMenu());
    const gameButton = this.createMenuButton('GAME CONFIG', () => this.showGameConfigMenu());
    const backButton = this.createMenuButton('BACK', () => this.showMainMenu());

    buttonContainer.appendChild(playerButton);
    buttonContainer.appendChild(planetButton);
    buttonContainer.appendChild(environmentButton);
    buttonContainer.appendChild(graphicsButton);
    buttonContainer.appendChild(proceduralButton);
    buttonContainer.appendChild(gameButton);
    buttonContainer.appendChild(backButton);

    developerContent.appendChild(title);
    developerContent.appendChild(buttonContainer);
    this.menuContainer.appendChild(developerContent);

    this.updateButtonSelection();
  }

  showPlayerConfigMenu() {
    this.currentScreen = 'playerConfig';
    this.menuContainer.innerHTML = '';
    this.menuButtons = [];
    this.selectedButtonIndex = 0;

    const configContent = document.createElement('div');
    configContent.style.cssText = `
      text-align: center;
      width: 700px;
      max-height: 80vh;
      overflow-y: auto;
    `;

    const title = document.createElement('h1');
    title.textContent = 'PLAYER CONFIG';
    title.style.cssText = `
      font-size: 48px;
      color: #00d4ff;
      margin: 0 0 40px 0;
    `;

    const optionsContainer = document.createElement('div');
    optionsContainer.style.cssText = `
      display: flex;
      flex-direction: column;
      gap: 20px;
      margin-bottom: 40px;
    `;

    // Create sliders for numeric values
    const heightOption = this.createInteractiveSlider('Height', this.playerConfig.height, 0.5, 5, 0.1, (v) => this.playerConfig.height = v);
    const moveSpeedOption = this.createInteractiveSlider('Move Speed', this.playerConfig.moveSpeed, 1, 20, 0.5, (v) => this.playerConfig.moveSpeed = v);
    const sprintSpeedOption = this.createInteractiveSlider('Sprint Speed', this.playerConfig.sprintSpeed, 5, 30, 0.5, (v) => this.playerConfig.sprintSpeed = v);
    const crouchSpeedOption = this.createInteractiveSlider('Crouch Speed', this.playerConfig.crouchSpeed, 1, 10, 0.5, (v) => this.playerConfig.crouchSpeed = v);
    const crouchHeightOption = this.createInteractiveSlider('Crouch Height', this.playerConfig.crouchHeight, 0.3, 3, 0.1, (v) => this.playerConfig.crouchHeight = v);
    const mouseSensitivityOption = this.createInteractiveSlider('Mouse Sensitivity', this.playerConfig.mouseSensitivity, 0.0005, 0.01, 0.0001, (v) => this.playerConfig.mouseSensitivity = v);
    const gamepadSensitivityOption = this.createInteractiveSlider('Gamepad Sensitivity', this.playerConfig.gamepadSensitivity, 0.01, 0.2, 0.01, (v) => this.playerConfig.gamepadSensitivity = v);
    const gamepadDeadzoneOption = this.createInteractiveSlider('Gamepad Deadzone', this.playerConfig.gamepadDeadzone, 0.0, 0.5, 0.05, (v) => this.playerConfig.gamepadDeadzone = v);
    const jumpForceOption = this.createInteractiveSlider('Jump Force', this.playerConfig.jumpForce, 5, 30, 1, (v) => this.playerConfig.jumpForce = v);

    // Toggle for boolean
    const invertControllerOption = this.createInteractiveToggle('Invert Controller Vertical', this.playerConfig.invertControllerVertical, (v) => this.playerConfig.invertControllerVertical = v);

    optionsContainer.appendChild(heightOption.element);
    optionsContainer.appendChild(moveSpeedOption.element);
    optionsContainer.appendChild(sprintSpeedOption.element);
    optionsContainer.appendChild(crouchSpeedOption.element);
    optionsContainer.appendChild(crouchHeightOption.element);
    optionsContainer.appendChild(mouseSensitivityOption.element);
    optionsContainer.appendChild(gamepadSensitivityOption.element);
    optionsContainer.appendChild(gamepadDeadzoneOption.element);
    optionsContainer.appendChild(jumpForceOption.element);
    optionsContainer.appendChild(invertControllerOption.element);

    this.menuButtons.push(heightOption);
    this.menuButtons.push(moveSpeedOption);
    this.menuButtons.push(sprintSpeedOption);
    this.menuButtons.push(crouchSpeedOption);
    this.menuButtons.push(crouchHeightOption);
    this.menuButtons.push(mouseSensitivityOption);
    this.menuButtons.push(gamepadSensitivityOption);
    this.menuButtons.push(gamepadDeadzoneOption);
    this.menuButtons.push(jumpForceOption);
    this.menuButtons.push(invertControllerOption);

    const backButton = this.createMenuButton('BACK', () => this.showDeveloperMenu());

    configContent.appendChild(title);
    configContent.appendChild(optionsContainer);
    configContent.appendChild(backButton);
    this.menuContainer.appendChild(configContent);

    this.updateButtonSelection();
  }

  showPlanetConfigMenu() {
    this.currentScreen = 'planetConfig';
    this.menuContainer.innerHTML = '';
    this.menuButtons = [];
    this.selectedButtonIndex = 0;

    const configContent = document.createElement('div');
    configContent.style.cssText = `
      text-align: center;
      width: 700px;
      max-height: 80vh;
      overflow-y: auto;
    `;

    const title = document.createElement('h1');
    title.textContent = 'PLANET CONFIG';
    title.style.cssText = `
      font-size: 48px;
      color: #00d4ff;
      margin: 0 0 40px 0;
    `;

    const optionsContainer = document.createElement('div');
    optionsContainer.style.cssText = `
      display: flex;
      flex-direction: column;
      gap: 20px;
      margin-bottom: 40px;
    `;

    // Create sliders for numeric values
    const radiusOption = this.createInteractiveSlider('Radius', this.planetConfig.radius, 10, 200, 5, (v) => this.planetConfig.radius = v);
    const segmentsOption = this.createInteractiveSlider('Segments', this.planetConfig.segments, 16, 128, 8, (v) => this.planetConfig.segments = v);
    const gravityOption = this.createInteractiveSlider('Gravity', this.planetConfig.gravity, 5, 50, 1, (v) => this.planetConfig.gravity = v);

    // Toggle for wireframe
    const wireframeOption = this.createInteractiveToggle('Show Wireframe', this.planetConfig.showWireframe, (v) => this.planetConfig.showWireframe = v);

    optionsContainer.appendChild(radiusOption.element);
    optionsContainer.appendChild(segmentsOption.element);
    optionsContainer.appendChild(gravityOption.element);
    optionsContainer.appendChild(wireframeOption.element);

    this.menuButtons.push(radiusOption);
    this.menuButtons.push(segmentsOption);
    this.menuButtons.push(gravityOption);
    this.menuButtons.push(wireframeOption);

    const backButton = this.createMenuButton('BACK', () => this.showDeveloperMenu());

    configContent.appendChild(title);
    configContent.appendChild(optionsContainer);
    configContent.appendChild(backButton);
    this.menuContainer.appendChild(configContent);

    this.updateButtonSelection();
  }

  showEnvironmentConfigMenu() {
    this.currentScreen = 'environmentConfig';
    this.menuContainer.innerHTML = '';
    this.menuButtons = [];
    this.selectedButtonIndex = 0;

    const configContent = document.createElement('div');
    configContent.style.cssText = `
      text-align: center;
      width: 700px;
      max-height: 80vh;
      overflow-y: auto;
    `;

    const title = document.createElement('h1');
    title.textContent = 'ENVIRONMENT CONFIG';
    title.style.cssText = `
      font-size: 48px;
      color: #00d4ff;
      margin: 0 0 40px 0;
    `;

    const buttonContainer = document.createElement('div');
    buttonContainer.style.cssText = `
      display: flex;
      flex-direction: column;
      gap: 20px;
      align-items: center;
    `;

    const sunButton = this.createMenuButton('SUN', () => this.showSunConfigMenu());
    const dayNightButton = this.createMenuButton('DAY/NIGHT CYCLE', () => this.showDayNightCycleMenu());
    const ambientButton = this.createMenuButton('AMBIENT', () => this.showAmbientConfigMenu());
    const skyColorButton = this.createMenuButton('SKY COLOR', () => this.showSkyColorConfigMenu());
    const clockButton = this.createMenuButton('CLOCK', () => this.showClockConfigMenu());
    const backButton = this.createMenuButton('BACK', () => this.showDeveloperMenu());

    buttonContainer.appendChild(sunButton);
    buttonContainer.appendChild(dayNightButton);
    buttonContainer.appendChild(ambientButton);
    buttonContainer.appendChild(skyColorButton);
    buttonContainer.appendChild(clockButton);
    buttonContainer.appendChild(backButton);

    configContent.appendChild(title);
    configContent.appendChild(buttonContainer);
    this.menuContainer.appendChild(configContent);

    this.updateButtonSelection();
  }

  showSunConfigMenu() {
    this.currentScreen = 'sunConfig';
    this.menuContainer.innerHTML = '';
    this.menuButtons = [];
    this.selectedButtonIndex = 0;

    const configContent = document.createElement('div');
    configContent.style.cssText = `
      text-align: center;
      width: 700px;
      max-height: 80vh;
      overflow-y: auto;
    `;

    const title = document.createElement('h1');
    title.textContent = 'SUN CONFIG';
    title.style.cssText = `
      font-size: 48px;
      color: #00d4ff;
      margin: 0 0 40px 0;
    `;

    const optionsContainer = document.createElement('div');
    optionsContainer.style.cssText = `
      display: flex;
      flex-direction: column;
      gap: 20px;
      margin-bottom: 40px;
    `;

    // Sun color RGB sliders
    const colorROption = this.createInteractiveSlider('Color Red', this.environmentConfig.sun.color.r, 0, 1, 0.01, (v) => this.environmentConfig.sun.color.r = v);
    const colorGOption = this.createInteractiveSlider('Color Green', this.environmentConfig.sun.color.g, 0, 1, 0.01, (v) => this.environmentConfig.sun.color.g = v);
    const colorBOption = this.createInteractiveSlider('Color Blue', this.environmentConfig.sun.color.b, 0, 1, 0.01, (v) => this.environmentConfig.sun.color.b = v);
    const intensityOption = this.createInteractiveSlider('Intensity', this.environmentConfig.sun.intensity, 0, 3, 0.1, (v) => this.environmentConfig.sun.intensity = v);
    const distanceOption = this.createInteractiveSlider('Distance', this.environmentConfig.sun.distance, 50, 500, 10, (v) => this.environmentConfig.sun.distance = v);

    optionsContainer.appendChild(colorROption.element);
    optionsContainer.appendChild(colorGOption.element);
    optionsContainer.appendChild(colorBOption.element);
    optionsContainer.appendChild(intensityOption.element);
    optionsContainer.appendChild(distanceOption.element);

    this.menuButtons.push(colorROption);
    this.menuButtons.push(colorGOption);
    this.menuButtons.push(colorBOption);
    this.menuButtons.push(intensityOption);
    this.menuButtons.push(distanceOption);

    const backButton = this.createMenuButton('BACK', () => this.showEnvironmentConfigMenu());

    configContent.appendChild(title);
    configContent.appendChild(optionsContainer);
    configContent.appendChild(backButton);
    this.menuContainer.appendChild(configContent);

    this.updateButtonSelection();
  }

  showDayNightCycleMenu() {
    this.currentScreen = 'dayNightCycleConfig';
    this.menuContainer.innerHTML = '';
    this.menuButtons = [];
    this.selectedButtonIndex = 0;

    const configContent = document.createElement('div');
    configContent.style.cssText = `
      text-align: center;
      width: 700px;
      max-height: 80vh;
      overflow-y: auto;
    `;

    const title = document.createElement('h1');
    title.textContent = 'DAY/NIGHT CYCLE';
    title.style.cssText = `
      font-size: 48px;
      color: #00d4ff;
      margin: 0 0 40px 0;
    `;

    const optionsContainer = document.createElement('div');
    optionsContainer.style.cssText = `
      display: flex;
      flex-direction: column;
      gap: 20px;
      margin-bottom: 40px;
    `;

    const enabledOption = this.createInteractiveToggle('Enabled', this.environmentConfig.dayNightCycle.enabled, (v) => this.environmentConfig.dayNightCycle.enabled = v);
    const durationOption = this.createInteractiveSlider('Cycle Duration (seconds)', this.environmentConfig.dayNightCycle.cycleDuration, 10, 300, 5, (v) => this.environmentConfig.dayNightCycle.cycleDuration = v);
    const startTimeOption = this.createInteractiveSlider('Start Time (0-1)', this.environmentConfig.dayNightCycle.startTime, 0, 1, 0.05, (v) => this.environmentConfig.dayNightCycle.startTime = v);

    optionsContainer.appendChild(enabledOption.element);
    optionsContainer.appendChild(durationOption.element);
    optionsContainer.appendChild(startTimeOption.element);

    this.menuButtons.push(enabledOption);
    this.menuButtons.push(durationOption);
    this.menuButtons.push(startTimeOption);

    const backButton = this.createMenuButton('BACK', () => this.showEnvironmentConfigMenu());

    configContent.appendChild(title);
    configContent.appendChild(optionsContainer);
    configContent.appendChild(backButton);
    this.menuContainer.appendChild(configContent);

    this.updateButtonSelection();
  }

  showAmbientConfigMenu() {
    this.currentScreen = 'ambientConfig';
    this.menuContainer.innerHTML = '';
    this.menuButtons = [];
    this.selectedButtonIndex = 0;

    const configContent = document.createElement('div');
    configContent.style.cssText = `
      text-align: center;
      width: 700px;
      max-height: 80vh;
      overflow-y: auto;
    `;

    const title = document.createElement('h1');
    title.textContent = 'AMBIENT LIGHTING';
    title.style.cssText = `
      font-size: 48px;
      color: #00d4ff;
      margin: 0 0 40px 0;
    `;

    const optionsContainer = document.createElement('div');
    optionsContainer.style.cssText = `
      display: flex;
      flex-direction: column;
      gap: 20px;
      margin-bottom: 40px;
    `;

    // Day color RGB
    const dayROption = this.createInteractiveSlider('Day Color Red', this.environmentConfig.ambient.dayColor.r, 0, 1, 0.01, (v) => this.environmentConfig.ambient.dayColor.r = v);
    const dayGOption = this.createInteractiveSlider('Day Color Green', this.environmentConfig.ambient.dayColor.g, 0, 1, 0.01, (v) => this.environmentConfig.ambient.dayColor.g = v);
    const dayBOption = this.createInteractiveSlider('Day Color Blue', this.environmentConfig.ambient.dayColor.b, 0, 1, 0.01, (v) => this.environmentConfig.ambient.dayColor.b = v);

    // Night color RGB
    const nightROption = this.createInteractiveSlider('Night Color Red', this.environmentConfig.ambient.nightColor.r, 0, 1, 0.01, (v) => this.environmentConfig.ambient.nightColor.r = v);
    const nightGOption = this.createInteractiveSlider('Night Color Green', this.environmentConfig.ambient.nightColor.g, 0, 1, 0.01, (v) => this.environmentConfig.ambient.nightColor.g = v);
    const nightBOption = this.createInteractiveSlider('Night Color Blue', this.environmentConfig.ambient.nightColor.b, 0, 1, 0.01, (v) => this.environmentConfig.ambient.nightColor.b = v);

    // Intensities
    const dayIntensityOption = this.createInteractiveSlider('Day Intensity', this.environmentConfig.ambient.dayIntensity, 0, 2, 0.1, (v) => this.environmentConfig.ambient.dayIntensity = v);
    const nightIntensityOption = this.createInteractiveSlider('Night Intensity', this.environmentConfig.ambient.nightIntensity, 0, 1, 0.05, (v) => this.environmentConfig.ambient.nightIntensity = v);

    optionsContainer.appendChild(dayROption.element);
    optionsContainer.appendChild(dayGOption.element);
    optionsContainer.appendChild(dayBOption.element);
    optionsContainer.appendChild(nightROption.element);
    optionsContainer.appendChild(nightGOption.element);
    optionsContainer.appendChild(nightBOption.element);
    optionsContainer.appendChild(dayIntensityOption.element);
    optionsContainer.appendChild(nightIntensityOption.element);

    this.menuButtons.push(dayROption);
    this.menuButtons.push(dayGOption);
    this.menuButtons.push(dayBOption);
    this.menuButtons.push(nightROption);
    this.menuButtons.push(nightGOption);
    this.menuButtons.push(nightBOption);
    this.menuButtons.push(dayIntensityOption);
    this.menuButtons.push(nightIntensityOption);

    const backButton = this.createMenuButton('BACK', () => this.showEnvironmentConfigMenu());

    configContent.appendChild(title);
    configContent.appendChild(optionsContainer);
    configContent.appendChild(backButton);
    this.menuContainer.appendChild(configContent);

    this.updateButtonSelection();
  }

  showSkyColorConfigMenu() {
    this.currentScreen = 'skyColorConfig';
    this.menuContainer.innerHTML = '';
    this.menuButtons = [];
    this.selectedButtonIndex = 0;

    const configContent = document.createElement('div');
    configContent.style.cssText = `
      text-align: center;
      width: 700px;
      max-height: 80vh;
      overflow-y: auto;
    `;

    const title = document.createElement('h1');
    title.textContent = 'SKY COLOR';
    title.style.cssText = `
      font-size: 48px;
      color: #00d4ff;
      margin: 0 0 40px 0;
    `;

    const optionsContainer = document.createElement('div');
    optionsContainer.style.cssText = `
      display: flex;
      flex-direction: column;
      gap: 20px;
      margin-bottom: 40px;
    `;

    // Day sky color RGB
    const dayROption = this.createInteractiveSlider('Day Sky Red', this.environmentConfig.skyColor.day.r, 0, 1, 0.01, (v) => this.environmentConfig.skyColor.day.r = v);
    const dayGOption = this.createInteractiveSlider('Day Sky Green', this.environmentConfig.skyColor.day.g, 0, 1, 0.01, (v) => this.environmentConfig.skyColor.day.g = v);
    const dayBOption = this.createInteractiveSlider('Day Sky Blue', this.environmentConfig.skyColor.day.b, 0, 1, 0.01, (v) => this.environmentConfig.skyColor.day.b = v);

    // Night sky color RGB
    const nightROption = this.createInteractiveSlider('Night Sky Red', this.environmentConfig.skyColor.night.r, 0, 1, 0.01, (v) => this.environmentConfig.skyColor.night.r = v);
    const nightGOption = this.createInteractiveSlider('Night Sky Green', this.environmentConfig.skyColor.night.g, 0, 1, 0.01, (v) => this.environmentConfig.skyColor.night.g = v);
    const nightBOption = this.createInteractiveSlider('Night Sky Blue', this.environmentConfig.skyColor.night.b, 0, 1, 0.01, (v) => this.environmentConfig.skyColor.night.b = v);

    optionsContainer.appendChild(dayROption.element);
    optionsContainer.appendChild(dayGOption.element);
    optionsContainer.appendChild(dayBOption.element);
    optionsContainer.appendChild(nightROption.element);
    optionsContainer.appendChild(nightGOption.element);
    optionsContainer.appendChild(nightBOption.element);

    this.menuButtons.push(dayROption);
    this.menuButtons.push(dayGOption);
    this.menuButtons.push(dayBOption);
    this.menuButtons.push(nightROption);
    this.menuButtons.push(nightGOption);
    this.menuButtons.push(nightBOption);

    const backButton = this.createMenuButton('BACK', () => this.showEnvironmentConfigMenu());

    configContent.appendChild(title);
    configContent.appendChild(optionsContainer);
    configContent.appendChild(backButton);
    this.menuContainer.appendChild(configContent);

    this.updateButtonSelection();
  }

  showClockConfigMenu() {
    this.currentScreen = 'clockConfig';
    this.menuContainer.innerHTML = '';
    this.menuButtons = [];
    this.selectedButtonIndex = 0;

    const configContent = document.createElement('div');
    configContent.style.cssText = `
      text-align: center;
      width: 700px;
      max-height: 80vh;
      overflow-y: auto;
    `;

    const title = document.createElement('h1');
    title.textContent = 'CLOCK CONFIG';
    title.style.cssText = `
      font-size: 48px;
      color: #00d4ff;
      margin: 0 0 40px 0;
    `;

    const optionsContainer = document.createElement('div');
    optionsContainer.style.cssText = `
      display: flex;
      flex-direction: column;
      gap: 20px;
      margin-bottom: 40px;
    `;

    const showClockOption = this.createInteractiveToggle('Show Clock', this.environmentConfig.showClock, (v) => this.environmentConfig.showClock = v);

    optionsContainer.appendChild(showClockOption.element);
    this.menuButtons.push(showClockOption);

    const backButton = this.createMenuButton('BACK', () => this.showEnvironmentConfigMenu());

    configContent.appendChild(title);
    configContent.appendChild(optionsContainer);
    configContent.appendChild(backButton);
    this.menuContainer.appendChild(configContent);

    this.updateButtonSelection();
  }

  showGameConfigMenu() {
    this.currentScreen = 'gameConfig';
    this.menuContainer.innerHTML = '';
    this.menuButtons = [];
    this.selectedButtonIndex = 0;

    const configContent = document.createElement('div');
    configContent.style.cssText = `
      text-align: center;
      width: 700px;
      max-height: 80vh;
      overflow-y: auto;
    `;

    const title = document.createElement('h1');
    title.textContent = 'GAME CONFIG';
    title.style.cssText = `
      font-size: 48px;
      color: #00d4ff;
      margin: 0 0 40px 0;
    `;

    const optionsContainer = document.createElement('div');
    optionsContainer.style.cssText = `
      display: flex;
      flex-direction: column;
      gap: 20px;
      margin-bottom: 40px;
    `;

    // Game config only has title (string) and settings (nested object)
    const messageDiv = document.createElement('div');
    messageDiv.textContent = 'Game config only contains "title" (string) and "settings" (nested object). Per requirements, only top-level attributes are configurable. String editing not implemented in menu system.';
    messageDiv.style.cssText = `
      color: #ffffff;
      padding: 20px;
      background: rgba(0, 212, 255, 0.1);
      border-radius: 10px;
      margin-bottom: 20px;
    `;

    optionsContainer.appendChild(messageDiv);

    const backButton = this.createMenuButton('BACK', () => this.showDeveloperMenu());

    configContent.appendChild(title);
    configContent.appendChild(optionsContainer);
    configContent.appendChild(backButton);
    this.menuContainer.appendChild(configContent);

    this.updateButtonSelection();
  }

  showGraphicsConfigMenu() {
    this.currentScreen = 'graphicsConfig';
    this.menuContainer.innerHTML = '';
    this.menuButtons = [];
    this.selectedButtonIndex = 0;

    const configContent = document.createElement('div');
    configContent.style.cssText = `
      text-align: center;
      width: 700px;
      max-height: 80vh;
      overflow-y: auto;
    `;

    const title = document.createElement('h1');
    title.textContent = 'GRAPHICS CONFIG';
    title.style.cssText = `
      font-size: 48px;
      color: #00d4ff;
      margin: 0 0 40px 0;
    `;

    const optionsContainer = document.createElement('div');
    optionsContainer.style.cssText = `
      display: flex;
      flex-direction: column;
      gap: 20px;
      margin-bottom: 40px;
    `;

    if (!this.graphicsConfig) {
      const errorDiv = document.createElement('div');
      errorDiv.textContent = 'Graphics config not loaded';
      errorDiv.style.cssText = `
        color: #ff0000;
        padding: 20px;
      `;
      optionsContainer.appendChild(errorDiv);
    } else {
      // Render Distance slider
      const renderDistanceSlider = this.createInteractiveSlider(
        'Render Distance',
        this.graphicsConfig.renderDistance,
        100,
        2000,
        50,
        (value) => {
          this.graphicsConfig.renderDistance = value;
        }
      );
      optionsContainer.appendChild(renderDistanceSlider.element);
      this.menuButtons.push(renderDistanceSlider);

      // Use Horizon Culling toggle
      const horizonCullingToggle = this.createInteractiveToggle(
        'Use Horizon Culling',
        this.graphicsConfig.useHorizonCulling,
        (value) => {
          this.graphicsConfig.useHorizonCulling = value;
        }
      );
      optionsContainer.appendChild(horizonCullingToggle.element);
      this.menuButtons.push(horizonCullingToggle);

      // Horizon Culling Multiplier slider
      const cullingMultiplierSlider = this.createInteractiveSlider(
        'Horizon Culling Multiplier',
        this.graphicsConfig.horizonCullingMultiplier,
        0.5,
        2.0,
        0.1,
        (value) => {
          this.graphicsConfig.horizonCullingMultiplier = value;
        }
      );
      optionsContainer.appendChild(cullingMultiplierSlider.element);
      this.menuButtons.push(cullingMultiplierSlider);
    }

    const backButton = this.createMenuButton('BACK', () => this.showDeveloperMenu());

    configContent.appendChild(title);
    configContent.appendChild(optionsContainer);
    configContent.appendChild(backButton);
    this.menuContainer.appendChild(configContent);

    this.updateButtonSelection();
  }

  showProceduralConfigMenu() {
    this.currentScreen = 'proceduralConfig';
    this.menuContainer.innerHTML = '';
    this.menuButtons = [];
    this.selectedButtonIndex = 0;

    const configContent = document.createElement('div');
    configContent.style.cssText = `
      text-align: center;
      width: 600px;
      max-height: 90vh;
      overflow-y: auto;
      padding: 20px;
    `;

    const title = document.createElement('h1');
    title.textContent = 'PROCEDURAL GENERATION';
    title.style.cssText = `
      font-size: 48px;
      color: #00d4ff;
      margin: 0 0 40px 0;
    `;

    const optionsContainer = document.createElement('div');
    optionsContainer.style.cssText = `
      display: flex;
      flex-direction: column;
      gap: 15px;
      margin-bottom: 40px;
    `;

    // Enable procedural generation toggle
    const enabledToggle = this.createInteractiveToggle(
      'Enable Procedural Terrain',
      this.proceduralConfig.enabled,
      (value) => {
        this.proceduralConfig.enabled = value;
      }
    );
    optionsContainer.appendChild(enabledToggle.element);
    this.menuButtons.push(enabledToggle);

    // Seed input
    const seedContainer = document.createElement('div');
    seedContainer.style.cssText = `
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 15px 20px;
      background: rgba(255, 255, 255, 0.1);
      border-radius: 5px;
    `;

    const seedLabel = document.createElement('span');
    seedLabel.textContent = 'Seed';
    seedLabel.style.cssText = `
      color: white;
      font-size: 20px;
    `;

    const seedInput = document.createElement('input');
    seedInput.type = 'number';
    seedInput.value = this.proceduralConfig.seed;
    seedInput.style.cssText = `
      width: 150px;
      padding: 10px;
      font-size: 18px;
      background: rgba(0, 0, 0, 0.5);
      color: white;
      border: 2px solid rgba(255, 255, 255, 0.3);
      border-radius: 5px;
      text-align: center;
    `;
    seedInput.addEventListener('input', (e) => {
      this.proceduralConfig.seed = parseInt(e.target.value) || 0;
    });

    seedContainer.appendChild(seedLabel);
    seedContainer.appendChild(seedInput);
    optionsContainer.appendChild(seedContainer);

    // Terrain settings
    const heightScaleSlider = this.createInteractiveSlider(
      'Height Scale',
      this.proceduralConfig.terrain.heightScale,
      5,
      100,
      1,
      (value) => {
        this.proceduralConfig.terrain.heightScale = value;
      }
    );
    optionsContainer.appendChild(heightScaleSlider.element);
    this.menuButtons.push(heightScaleSlider);

    const octavesSlider = this.createInteractiveSlider(
      'Octaves',
      this.proceduralConfig.terrain.octaves,
      1,
      8,
      1,
      (value) => {
        this.proceduralConfig.terrain.octaves = value;
      }
    );
    optionsContainer.appendChild(octavesSlider.element);
    this.menuButtons.push(octavesSlider);

    const persistenceSlider = this.createInteractiveSlider(
      'Persistence',
      this.proceduralConfig.terrain.persistence,
      0.1,
      1.0,
      0.05,
      (value) => {
        this.proceduralConfig.terrain.persistence = value;
      }
    );
    optionsContainer.appendChild(persistenceSlider.element);
    this.menuButtons.push(persistenceSlider);

    const lacunaritySlider = this.createInteractiveSlider(
      'Lacunarity',
      this.proceduralConfig.terrain.lacunarity,
      1.0,
      4.0,
      0.1,
      (value) => {
        this.proceduralConfig.terrain.lacunarity = value;
      }
    );
    optionsContainer.appendChild(lacunaritySlider.element);
    this.menuButtons.push(lacunaritySlider);

    const noiseScaleSlider = this.createInteractiveSlider(
      'Noise Scale',
      this.proceduralConfig.terrain.noiseScale,
      0.001,
      0.1,
      0.001,
      (value) => {
        this.proceduralConfig.terrain.noiseScale = value;
      }
    );
    optionsContainer.appendChild(noiseScaleSlider.element);
    this.menuButtons.push(noiseScaleSlider);

    // Note about restart
    const noteDiv = document.createElement('div');
    noteDiv.style.cssText = `
      color: #ffaa00;
      font-size: 16px;
      margin-top: 20px;
      padding: 15px;
      background: rgba(255, 170, 0, 0.1);
      border-radius: 5px;
      border: 1px solid rgba(255, 170, 0, 0.3);
    `;
    noteDiv.textContent = 'Note: Changing these settings requires restarting the game.';
    optionsContainer.appendChild(noteDiv);

    const backButton = this.createMenuButton('BACK', () => this.showDeveloperMenu());

    configContent.appendChild(title);
    configContent.appendChild(optionsContainer);
    configContent.appendChild(backButton);
    this.menuContainer.appendChild(configContent);

    this.updateButtonSelection();
  }

  startGame() {
    // Apply settings and start/resume game
    // Pass back modified configs along with settings
    const result = {
      ...this.settings,
      playerConfig: this.playerConfig,
      planetConfig: this.planetConfig,
      environmentConfig: this.environmentConfig,
      graphicsConfig: this.graphicsConfig,
      proceduralConfig: this.proceduralConfig
    };
    this.onStartGame(result);

    // Request pointer lock when starting/resuming game
    document.body.requestPointerLock();

    // Clean up menu (only if not pause menu - pause menu cleanup handled by game)
    if (!this.isPauseMenu) {
      this.cleanup();
    }
  }

  cleanup() {
    // Clean up menu
    if (this.keyPressHandler) {
      document.removeEventListener('keydown', this.keyPressHandler);
    }
    if (this.gamepadCheckInterval) {
      clearInterval(this.gamepadCheckInterval);
    }
    if (this.menuContainer && this.menuContainer.parentNode) {
      this.menuContainer.remove();
    }
  }

  getSettings() {
    return this.settings;
  }
}
