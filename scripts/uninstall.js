#!/usr/bin/env node
'use strict';

/**
 * Cleanly uninstalls Antigravity Custom Theme across Windows, macOS, and Linux:
 * 1. Removes OS auto-start registration (Startup .lnk / LaunchAgent / systemd unit).
 * 2. Stops the running theme_daemon.js process and deletes daemon.pid / silent-start.vbs.
 * 3. Calls window.__ANTIGRAVITY_REMOVE_CUSTOM_THEME__() on open CDP targets.
 */

const fs = require('fs');
const http = require('http');
const os = require('os');
const path = require('path');
const { execFileSync, execSync } = require('child_process');

const ROOT_DIR = path.resolve(__dirname, '..');
const PID_FILE = path.join(ROOT_DIR, 'daemon.pid');
const VBS_FILE = path.join(ROOT_DIR, 'silent-start.vbs');

function resolvePortFile() {
    if (process.env.AGY_PORT_FILE) return process.env.AGY_PORT_FILE;
    const home = os.homedir();
    let candidates;
    if (process.platform === 'win32') {
        const appData = process.env.APPDATA || path.join(home, 'AppData', 'Roaming');
        candidates = [
            path.join(appData, 'antigravity', 'DevToolsActivePort'),
            path.join(appData, 'Antigravity', 'DevToolsActivePort'),
        ];
    } else if (process.platform === 'darwin') {
        const appSupport = path.join(home, 'Library', 'Application Support');
        candidates = [
            path.join(appSupport, 'antigravity', 'DevToolsActivePort'),
            path.join(appSupport, 'Antigravity', 'DevToolsActivePort'),
        ];
    } else {
        const xdg = process.env.XDG_CONFIG_HOME || path.join(home, '.config');
        candidates = [
            path.join(xdg, 'antigravity', 'DevToolsActivePort'),
            path.join(xdg, 'Antigravity', 'DevToolsActivePort'),
        ];
    }
    return candidates.find((p) => fs.existsSync(p)) || candidates[0];
}

function closeAgyBgWindowsIfWin32() {
    if (process.platform !== 'win32') return;
    const scriptPy = path.join(ROOT_DIR, 'scripts', 'activate_we_scene.py');
    if (!fs.existsSync(scriptPy)) return;
    for (const pyCmd of ['python', 'python3']) {
        try {
            execFileSync(pyCmd, [scriptPy, ROOT_DIR, 'close'], { timeout: 2500, windowsHide: true, stdio: 'ignore' });
            return;
        } catch (_) {}
    }
}

function isThemeDaemonPid(pid) {
    if (process.platform === 'win32') {
        try {
            const out = execFileSync(
                'powershell.exe',
                ['-NoProfile', '-WindowStyle', 'Hidden', '-Command', `(Get-CimInstance Win32_Process -Filter "ProcessId = ${pid}" -EA 0).CommandLine`],
                { encoding: 'utf8', timeout: 2500, windowsHide: true }
            );
            return out.includes('theme_daemon.js');
        } catch (_) {
            return false;
        }
    }
    try {
        const out = execFileSync('ps', ['-p', String(pid), '-o', 'args='], { encoding: 'utf8', timeout: 1500 });
        return out.includes('theme_daemon.js');
    } catch (_) {
        return false;
    }
}

function stopDaemon() {
    closeAgyBgWindowsIfWin32();
    if (!fs.existsSync(PID_FILE)) {
        console.log('[uninstall] No active daemon.pid found.');
        return;
    }
    const pid = parseInt(fs.readFileSync(PID_FILE, 'utf8').trim(), 10);
    if (pid && isThemeDaemonPid(pid)) {
        try {
            process.kill(pid, 'SIGTERM');
            console.log(`[uninstall] Stopped daemon PID ${pid}.`);
        } catch (_) {
            console.log(`[uninstall] Daemon PID ${pid} already exited.`);
        }
    } else if (pid) {
        console.log(`[uninstall] Skipping PID ${pid} (not theme_daemon.js).`);
    }
    try {
        fs.unlinkSync(PID_FILE);
    } catch (_) {}
}

function removeAutoStart() {
    const pluginDir = path.join(os.homedir(), '.gemini', 'config', 'plugins', 'antigravity-custom-theme-plugin');
    if (fs.existsSync(pluginDir)) {
        try {
            fs.rmSync(pluginDir, { recursive: true, force: true });
            console.log(`[uninstall] Removed native Antigravity plugin sidecar: ${pluginDir}`);
        } catch (_) {}
    }

    if (process.platform === 'win32') {
        const appData = process.env.APPDATA || path.join(os.homedir(), 'AppData', 'Roaming');
        for (const name of ['AntigravityCustomTheme.lnk', 'CodexCustomTheme.lnk']) {
            const lnk = path.join(appData, 'Microsoft', 'Windows', 'Start Menu', 'Programs', 'Startup', name);
            if (fs.existsSync(lnk)) {
                fs.unlinkSync(lnk);
                console.log(`[uninstall] Removed Windows Startup shortcut: ${lnk}`);
            }
        }
        try {
            execSync('schtasks /Delete /TN AntigravityCodexCustomTheme /F', { stdio: 'ignore' });
            console.log('[uninstall] Removed Scheduled Task: AntigravityCodexCustomTheme');
        } catch (_) {}
        const targetsFile = path.join(ROOT_DIR, '.install-targets.json');
        if (fs.existsSync(targetsFile)) {
            fs.unlinkSync(targetsFile);
        }
        for (const vbs of [VBS_FILE, path.join(ROOT_DIR, 'launch-codex.vbs')]) {
            if (fs.existsSync(vbs)) {
                fs.unlinkSync(vbs);
                console.log(`[uninstall] Removed helper script: ${vbs}`);
            }
        }
        try {
            const psCleanCodex = `
$ErrorActionPreference = 'SilentlyContinue'
$wsh = New-Object -ComObject WScript.Shell
$desktop = [Environment]::GetFolderPath('Desktop')
foreach ($lnk in @("$env:APPDATA\\Microsoft\\Windows\\Start Menu\\Programs\\Codex.lnk", (Join-Path $desktop 'Codex.lnk'))) {
    if (Test-Path $lnk) {
        $sc = $wsh.CreateShortcut($lnk)
        if ($sc.Arguments -match 'launch-codex\\.vbs') {
            Remove-Item $lnk -Force
        }
    }
}
`;
            execFileSync('powershell.exe', ['-NoProfile', '-WindowStyle', 'Hidden', '-Command', psCleanCodex], { timeout: 3000, windowsHide: true });
        } catch (_) {}
        return;
    }

    if (process.platform === 'darwin') {
        const label = 'io.antigravity.custom-theme';
        const plist = path.join(os.homedir(), 'Library', 'LaunchAgents', `${label}.plist`);
        try {
            execSync(`launchctl bootout gui/$(id -u)/${label}`, { stdio: 'ignore' });
        } catch (_) {
            try {
                if (fs.existsSync(plist)) execSync(`launchctl unload "${plist}"`, { stdio: 'ignore' });
            } catch (_) {}
        }
        if (fs.existsSync(plist)) {
            fs.unlinkSync(plist);
            console.log(`[uninstall] Removed LaunchAgent plist: ${plist}`);
        }
        return;
    }

    const xdg = process.env.XDG_CONFIG_HOME || path.join(os.homedir(), '.config');
    const unitName = 'antigravity-custom-theme.service';
    const unitPath = path.join(xdg, 'systemd', 'user', unitName);
    try {
        execSync(`systemctl --user disable --now ${unitName}`, { stdio: 'ignore' });
    } catch (_) {}
    if (fs.existsSync(unitPath)) {
        fs.unlinkSync(unitPath);
        try {
            execSync('systemctl --user daemon-reload', { stdio: 'ignore' });
        } catch (_) {}
        console.log(`[uninstall] Removed systemd user unit: ${unitPath}`);
    }
}

function fetchJson(url) {
    return new Promise((resolve, reject) => {
        const req = http.get(url, { timeout: 2000 }, (res) => {
            let body = '';
            res.on('data', (c) => {
                body += c;
            });
            res.on('end', () => {
                try {
                    resolve(JSON.parse(body));
                } catch (err) {
                    reject(err);
                }
            });
        });
        req.on('timeout', () => req.destroy(new Error('HTTP timeout')));
        req.on('error', reject);
    });
}

function cleanupPage(wsUrl) {
    return new Promise((resolve) => {
        if (typeof globalThis.WebSocket !== 'function') {
            resolve();
            return;
        }
        const ws = new globalThis.WebSocket(wsUrl);
        const timer = setTimeout(() => {
            try {
                ws.close();
            } catch (_) {}
            resolve();
        }, 2500);

        ws.addEventListener('open', () => {
            ws.send(
                JSON.stringify({
                    id: 1,
                    method: 'Runtime.evaluate',
                    params: {
                        expression: 'window.__ANTIGRAVITY_REMOVE_CUSTOM_THEME__ && window.__ANTIGRAVITY_REMOVE_CUSTOM_THEME__();',
                    },
                })
            );
        });
        ws.addEventListener('message', (event) => {
            try {
                const msg = JSON.parse(String(event.data));
                if (msg.id === 1) {
                    clearTimeout(timer);
                    ws.close();
                    resolve();
                }
            } catch (_) {}
        });
        ws.addEventListener('error', () => {
            clearTimeout(timer);
            resolve();
        });
    });
}

async function clearOpenPages() {
    const portFile = resolvePortFile();
    const ports = [];
    if (fs.existsSync(portFile)) {
        const port = parseInt(fs.readFileSync(portFile, 'utf8').trim().split(/\r?\n/)[0], 10);
        if (Number.isFinite(port) && port > 0) ports.push(port);
    }
    if (process.platform === 'win32') {
        try {
            const out = execFileSync(
                'powershell.exe',
                ['-NoProfile', '-WindowStyle', 'Hidden', '-Command', "Get-NetTCPConnection -State Listen -LocalAddress 127.0.0.1 -EA 0 | Where-Object { (Get-Process -Id $_.OwningProcess -EA 0).ProcessName -match '^ChatGPT|chatgpt-desktop' } | Select-Object -First 1 -ExpandProperty LocalPort"],
                { encoding: 'utf8', timeout: 2500, windowsHide: true }
            ).trim();
            const cp = parseInt(out, 10);
            if (Number.isFinite(cp) && cp > 0 && !ports.includes(cp)) ports.push(cp);
        } catch (_) {}
    }
    if (!ports.length) {
        console.log('[uninstall] Antigravity/Codex is not running.');
        return;
    }

    for (const port of ports) {
        try {
            const targets = await fetchJson(`http://127.0.0.1:${port}/json`);
            const pages = (Array.isArray(targets) ? targets : []).filter((t) => {
                if (!t || t.type !== 'page' || !t.webSocketDebuggerUrl) return false;
                const url = String(t.url || '');
                if (url.startsWith('devtools://') || url.startsWith('chrome-extension://')) return false;
                return url.includes('127.0.0.1') || url.includes('workbench') || url.includes('launchpad') || url.startsWith('app://');
            });
            for (const p of pages) {
                await cleanupPage(p.webSocketDebuggerUrl);
                console.log(`[uninstall] Cleared theme from page ${p.id}.`);
            }
        } catch (err) {
            console.log(`[uninstall] CDP cleanup skipped on port ${port} (${err.message}).`);
        }
    }
}

async function main() {
    removeAutoStart();
    stopDaemon();
    await clearOpenPages();
    console.log('[uninstall] Done. Antigravity theme removed.');
}

main();
