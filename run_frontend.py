#!/usr/bin/env python3
"""
TrendWise AI - Frontend Launcher (Mobile & Desktop)
Zero-dependency, high-performance static server serving the responsive web frontend.
"""

import http.server
import socketserver
import os
import sys
import socket
import webbrowser
import json
import subprocess
import time
import urllib.error
import urllib.request
from pathlib import Path

DEFAULT_PORT = 8501
FRONTEND_DIR = Path(__file__).resolve().parent / "frontend"
BACKEND_DIR = Path(__file__).resolve().parent / "backend"
BACKEND_HEALTH_URL = "http://127.0.0.1:8000/health"


def backend_is_healthy():
    try:
        with urllib.request.urlopen(BACKEND_HEALTH_URL, timeout=1) as response:
            return response.status == 200 and json.load(response).get("status") == "ok"
    except (urllib.error.URLError, TimeoutError, OSError, ValueError):
        return False


def start_backend():
    if backend_is_healthy():
        print(f"  • Backend API      : http://127.0.0.1:8000 (already running)")
        return None

    print("  • Starting Backend API (loading ML libraries, please wait)...")
    virtualenv_python = (
        BACKEND_DIR / ".venv" / "Scripts" / "python.exe"
        if os.name == "nt"
        else BACKEND_DIR / ".venv" / "bin" / "python"
    )
    python_executable = str(virtualenv_python) if virtualenv_python.exists() else sys.executable
    process = subprocess.Popen(
        [
            python_executable,
            "-m",
            "uvicorn",
            "app.main:app",
            "--host",
            "0.0.0.0",
            "--port",
            "8000",
        ],
        cwd=str(BACKEND_DIR),
    )

    # Cold-importing pandas/scikit-learn/yfinance on Windows can take >30s.
    deadline = time.monotonic() + 90
    while time.monotonic() < deadline:
        if process.poll() is not None:
            raise RuntimeError(
                f"Backend exited with code {process.returncode}. "
                "Install backend requirements and check the startup output above."
            )
        try:
            if backend_is_healthy():
                print("  • Backend API      : http://127.0.0.1:8000")
                return process
        except (OSError, ValueError):
            pass
        time.sleep(0.5)

    stop_backend(process)
    raise RuntimeError(
        "Backend did not become healthy within 90 seconds. "
        "Check the startup output and backend dependencies."
    )


def stop_backend(process):
    if process is None or process.poll() is not None:
        return
    process.terminate()
    try:
        process.wait(timeout=5)
    except subprocess.TimeoutExpired:
        process.kill()
        process.wait()

def get_local_ip():
    """Find the local IP address for mobile network access."""
    s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
    try:
        # Does not actually establish a connection
        s.connect(('8.8.8.8', 80))
        ip = s.getsockname()[0]
    except Exception:
        ip = "127.0.0.1"
    finally:
        s.close()
    return ip

class CustomHandler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(FRONTEND_DIR), **kwargs)

    def end_headers(self):
        # Enable CORS and disable aggressive caching for dev testing
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Cache-Control", "no-cache, no-store, must-revalidate")
        super().end_headers()

def run_server(port=DEFAULT_PORT):
    local_ip = get_local_ip()
    server_address = ("", port)
    
    # Allow port reuse
    socketserver.TCPServer.allow_reuse_address = True
    
    try:
        with socketserver.TCPServer(server_address, CustomHandler) as httpd:
            print("=" * 65)
            print("  TrendWise AI - Intelligent Stock Trend Platform")
            print("=" * 65)
            print(f"  • Desktop Browser : http://localhost:{port}")
            print(f"  • Mobile Access   : http://{local_ip}:{port}")
            print(f"  • Serving Folder  : {FRONTEND_DIR}")
            print("=" * 65)
            print("  Press Ctrl+C to terminate the server anytime.")
            print("-" * 65)
            
            # Open desktop browser
            try:
                webbrowser.open(f"http://localhost:{port}")
            except Exception:
                pass
                
            httpd.serve_forever()
    except OSError as e:
        if "Address already in use" in str(e) or e.errno == 98 or e.errno == 10048:
            print(f"[!] Port {port} is in use. Trying port {port + 1}...")
            run_server(port + 1)
        else:
            raise e

if __name__ == "__main__":
    port = DEFAULT_PORT
    if len(sys.argv) > 1:
        try:
            port = int(sys.argv[1])
        except ValueError:
            pass
    backend_process = start_backend()
    try:
        run_server(port)
    finally:
        stop_backend(backend_process)
