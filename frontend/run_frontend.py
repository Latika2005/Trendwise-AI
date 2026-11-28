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
from pathlib import Path

DEFAULT_PORT = 8501
FRONTEND_DIR = Path(__file__).resolve().parent / "frontend"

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
            print("  🚀 TrendWise AI - Intelligent Stock Trend Platform")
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
    run_server(port)
