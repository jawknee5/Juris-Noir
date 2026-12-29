#!/usr/bin/env bash
set -e

cd "$(dirname "$0")"
REPO_DIR="$(pwd)"
export PATH="/opt/homebrew/bin:/usr/local/bin:$PATH"

echo "============================================================"
echo "  JURIS NOIR: PRO SE TRIAL SIMULATION — macOS Setup Wizard"
echo "============================================================"
echo ""

# 1. Check Node.js
if ! command -v node >/dev/null 2>&1 || ! command -v npm >/dev/null 2>&1; then
  echo "[!] Node.js / npm not found."
  if command -v brew >/dev/null 2>&1; then
    echo "Installing Node.js via Homebrew..."
    brew install node
  else
    echo "Please install Node.js LTS from https://nodejs.org/en/download and re-run this installer."
    read -n 1 -s -r -p "Press any key to exit..."
    exit 1
  fi
fi

echo "[1/3] Installing dependencies..."
npm install --legacy-peer-deps

echo ""
echo "[2/3] Building production bundle..."
./node_modules/.bin/vite build

# 3. Create Desktop Shortcut
DESKTOP_SHORTCUT="$HOME/Desktop/Juris Noir.command"
cat > "$DESKTOP_SHORTCUT" <<EOF
#!/usr/bin/env bash
export PATH="/opt/homebrew/bin:/usr/local/bin:\$PATH"
cd "$REPO_DIR"
echo "Starting Juris Noir on http://localhost:3000 ..."
(sleep 2 && open "http://localhost:3000") &
NODE_ENV=production ./node_modules/.bin/tsx server.ts
EOF
chmod +x "$DESKTOP_SHORTCUT"

echo ""
echo "[3/3] Desktop shortcut created at: $DESKTOP_SHORTCUT"
echo ""
echo "Setup complete! Double-click 'Juris Noir.command' on your Desktop anytime to play."
read -n 1 -s -r -p "Press any key to launch Juris Noir now..."
open "$DESKTOP_SHORTCUT"
