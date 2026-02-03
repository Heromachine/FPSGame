export class LoadingScreen {
  constructor() {
    this.container = null;
  }

  show(message = 'Loading...') {
    // Create loading screen if it doesn't exist
    if (!this.container) {
      this.container = document.createElement('div');
      this.container.id = 'loading-screen';
      this.container.style.cssText = `
        position: fixed;
        top: 0;
        left: 0;
        width: 100%;
        height: 100%;
        background: linear-gradient(135deg, #1a1a2e 0%, #16213e 100%);
        z-index: 10000;
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        font-family: Arial, sans-serif;
      `;

      const title = document.createElement('h1');
      title.style.cssText = `
        font-size: 48px;
        color: #00d4ff;
        margin-bottom: 20px;
        text-shadow: 0 0 20px rgba(0, 212, 255, 0.5);
      `;
      title.textContent = message;

      const spinner = document.createElement('div');
      spinner.style.cssText = `
        width: 60px;
        height: 60px;
        border: 6px solid rgba(0, 212, 255, 0.2);
        border-top-color: #00d4ff;
        border-radius: 50%;
        animation: spin 1s linear infinite;
      `;

      const style = document.createElement('style');
      style.textContent = `
        @keyframes spin {
          to { transform: rotate(360deg); }
        }
      `;

      document.head.appendChild(style);

      this.container.appendChild(title);
      this.container.appendChild(spinner);
      document.body.appendChild(this.container);
    }
  }

  updateMessage(message) {
    if (this.container) {
      const title = this.container.querySelector('h1');
      if (title) {
        title.textContent = message;
      }
    }
  }

  hide() {
    if (this.container && this.container.parentNode) {
      this.container.remove();
      this.container = null;
    }
  }
}
