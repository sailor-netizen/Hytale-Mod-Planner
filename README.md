<div align="center">
  <img src="docs/images/logo.png" alt="Hytale Mod Planner Logo" width="128" height="128" />

  # Hytale Mod Planner

  **AI-Powered Development Suite for Hytale Modding**

  [![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
  [![Electron](https://img.shields.io/badge/Electron-v40.0.0-blue)](https://www.electronjs.org/)
  [![React](https://img.shields.io/badge/React-v18.2.0-61DAFB)](https://react.dev)

  ## [⬇️ Download Latest Version](https://github.com/sailor-netizen/Hytale-Mod-Planner/releases)
</div>

---

## 🚀 Overview

**Hytale Mod Planner** is a comprehensive desktop application designed to streamline the creation of Hytale mods. Integrated with Google's Antigravity AI, it helps creators plan, code, and generate assets for their mods with zero configuration.

## ✨ Key Features

- **🤖 Zero-Config AI Assistant**: Sign in with your Google account to access advanced AI models instantly. No API keys required.
- **📊 Insights Hub**: Analyze trends and get AI-generated suggestions for your next big mod.
- **📦 Asset Library**: Organize models, textures, and sounds in a centralized repository.
- **🎨 Template Gallery**: Browse and import community-standard templates for weapons, blocks, and entities.
- **🔐 Secure Authentication**: OAuth 2.0 Authorization Code flow ensures your credentials stay safe.

## 📸 Screenshots

### Dashboard
Your central command center for all modding projects.
![Dashboard](docs/images/dashboard.png)

### Insights Hub
AI-driven analytics to guide your development.
![Analytics](docs/images/analytics.png)

### Asset Library
Manage your mod assets with ease.
![Asset Library](docs/images/asset-library.png)

### Zero-Configuration Settings
Simply click "Sign in with Google" to connect the AI.
![Settings](docs/images/settings.png)

## 🛠️ Installation & Setup

### 📦 Portable Version (Windows)
For the easiest way to get started, download the standalone executable from the [Releases](https://github.com/sailor-netizen/Hytale-Mod-Planner/releases) page:
1. Download `Hytale Mod Planner 1.0.0.exe`.
2. Move it to any folder you like.
3. Double-click to run! No installation required.

### 💻 Developer Setup
#### Prerequisites
- **Node.js**: v18 or higher
- **npm**: v9 or higher

### Development Setup

1.  **Clone the repository**
    ```bash
    git clone https://github.com/sailor-netizen/Hytale-Mod-Planner.git
    cd Hytale-Mod-Planner
    ```

2.  **Install dependencies**
    ```bash
    npm install
    ```

3.  **Run the application**
    ```bash
    npm run electron
    ```

### Building for Production
To create a standalone executable for Windows:

```bash
npm run build:win
```
The executable will be located in `dist-electron/win-unpacked/Hytale Mod Planner.exe`.

## 🤝 Contributing
Contributions are welcome! Please feel free to submit a Pull Request.

## 📄 License
This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.
