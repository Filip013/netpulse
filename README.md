# ⚡ NetPulse

<p align="center">
  <img src="src-tauri/icons/128x128.png" alt="NetPulse Logo" width="90"/>
  <br>
  <b>A Lightweight, Sleek Linux Process Bandwidth & Application Data Usage Monitor</b>
  <br>
  <i>Vibe coded with 🤖 Google Antigravity AI</i>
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

NetPulse provides a clean, responsive desktop interface with auto-detected dark/light themes, multi-process grouping, customizable table columns, and detailed application telemetry.

> 🤖 **Disclosure**: NetPulse was vibe-coded using **Google Antigravity AI**.

---

## ✨ Features

- 📊 **Real-Time Process Bandwidth Tracking**: Live download and upload speed monitoring per process.
- 🛡️ **Dual Telemetry Engine (Bandwhich & Kernel `/proc`)**: Supports privileged packet-level tracing via `bandwhich` for 100% accurate per-process upload attribution without false-positive IPC noise.
- 🗂️ **Multi-Process Application Grouping**: Aggregates sub-processes (e.g. Chrome/Firefox instances) into clean parent rows with process counts.
- 📈 **SQLite Historical Data Analytics**: Logs network usage into local SQLite WAL database with Daily, Weekly, Current Month, and Custom Date Range filters.
- 🎨 **Adaptive Light & Dark Themes**: Auto-detects system theme with manual overrides.
- 📐 **Narrow Sidebar Layout**: Optimized default window dimensions (580px width) for docked side-by-side desktop monitoring.
- 🎛️ **Customizable & Persistent Table Columns**: Toggle and save preferences for PIDs, Sockets, Speed Rates, or Total Transferred bytes.

---

## ⚡ Privileged Telemetry Setup (Bandwhich)

NetPulse includes built-in support for **Bandwhich** to provide precise packet-level attribution. To grant `bandwhich` raw network sniffing capabilities without running the app as `root`:

```bash
sudo setcap cap_net_raw,cap_net_admin+eip $(which bandwhich)
```

Once granted, NetPulse automatically detects `bandwhich` on startup and displays `✓ Privileged` in the top header.

---

## 🚀 Installation

### Debian / Ubuntu / Zorin OS / Linux Mint (`.deb`)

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

```bash
# 1. Clone repository
git clone https://github.com/Filip013/netpulse.git
cd netpulse

# 2. Install dependencies
npm install

# 3. Build & Run Standalone Package
npm run tauri build
```

---

## 📄 License

Distributed under the MIT License. See `LICENSE` for more information.
