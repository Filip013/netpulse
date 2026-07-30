# ⚡ NetPulse

<p align="center">
  <img src="src-tauri/icons/128x128.png" alt="NetPulse Logo" width="100"/>
  <br>
  <b>A Lightweight, Sleek Linux Process Bandwidth & Application Data Usage Monitor</b>
  <br>
  <i>Built with Tauri v2, Rust & React TypeScript</i>
</p>

<p align="center">
  <a href="#features">Features</a> •
  <a href="#installation">Installation</a> •
  <a href="#autostart-on-boot">Autostart</a> •
  <a href="#building-from-source">Building from Source</a> •
  <a href="#license">License</a>
</p>

---

## 🌟 Overview

**NetPulse** is a modern, native Linux GUI application designed to track real-time process bandwidth consumption, monitor per-app network speeds, and log historical data usage into a local SQLite database.

Unlike CLI tools like `nethogs` or `bandwhich`, NetPulse provides a clean, responsive desktop interface with auto-detected dark/light themes, multi-process grouping, customizable table columns, and detailed application telemetry.

---

## ✨ Features

- 📊 **Real-Time Process Bandwidth Tracking**: Live download and upload speed monitoring per process.
- 🗂️ **Multi-Process Application Grouping**: Aggregates sub-processes (e.g. Chrome/Firefox instances) into clean parent rows with expandable PID drawers.
- 📈 **SQLite Historical Data Logging**: Automatically logs network usage deltas into a local SQLite WAL database for daily, weekly, and all-time analytics.
- ⚙️ **Dual Telemetry Engines**: High-precision `bandwhich` socket tracing fallback to kernel `/proc` filesystem telemetry.
- 🎨 **Adaptive Light & Dark Themes**: Auto-detects system theme with manual mode overrides.
- 📐 **Compact Sidebar Layout**: Designed for docked, quarter-width window views alongside your work.
- 🎛️ **Customizable Table Columns**: Easily toggle PIDs, Sockets, Speed Rates, or Total Transferred bytes.

---

## 🚀 Installation

### Option 1: Debian / Ubuntu / Zorin OS / Linux Mint (`.deb`)

Download the latest `.deb` release package and install via terminal:

```bash
sudo dpkg -i NetPulse_0.1.0_amd64.deb
```

Once installed, launch **NetPulse** directly from your application launcher.

---

## 🔄 Autostart on Boot

To automatically start NetPulse when you log into your Linux desktop:

```bash
mkdir -p ~/.config/autostart
cat << 'EOF' > ~/.config/autostart/netpulse.desktop
[Desktop Entry]
Type=Application
Name=NetPulse
Comment=Linux Process Bandwidth & App Data Usage Monitor
Exec=netpulse
Icon=netpulse
Terminal=false
Categories=Utility;Network;
X-GNOME-Autostart-enabled=true
EOF
```

---

## 🛠️ Building from Source

### Prerequisites
- **Node.js**: v18+ & `npm`
- **Rust**: 1.75+ (`cargo`)
- **System Libraries**: `libwebkit2gtk-4.1-dev`, `build-essential`, `libssl-dev`, `libayatana-appindicator3-dev`

```bash
# 1. Clone repository
git clone https://github.com/Filip013/netpulse.git
cd netpulse

# 2. Install dependencies
npm install

# 3. Run in Development Mode
npm run tauri dev

# 4. Build Production Package
npm run tauri build
```

---

## 📄 License

Distributed under the MIT License. See `LICENSE` for more information.
