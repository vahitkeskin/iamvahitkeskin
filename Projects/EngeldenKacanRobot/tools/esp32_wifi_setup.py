#!/usr/bin/env python3
"""
ESP32 Wi-Fi köprüsüne USB üzerinden ağ bilgisi yazar ve durumu okur.

Kullanım:
  python3 tools/esp32_wifi_setup.py --status
  python3 tools/esp32_wifi_setup.py --ssid "Aginiz" --password "sifreniz"
  python3 tools/esp32_wifi_setup.py --port /dev/cu.usbserial-0001 --ssid "Aginiz" --password "sifreniz"
"""

import argparse
import glob
import os
import select
import sys
import termios
import time


def find_esp_port():
    for pattern in ("/dev/cu.usbserial-0001", "/dev/cu.SLAB_USBtoUART*", "/dev/cu.usbserial*", "/dev/cu.wchusbserial*"):
        matches = sorted(glob.glob(pattern))
        if matches:
            # Arduino CH340 genelde usbserial-1240; ESP32 CP2102 genelde 0001
            for path in matches:
                if path.endswith("0001") or "SLAB" in path:
                    return path
            if "0001" not in pattern:
                return matches[0]
    return "/dev/cu.usbserial-0001"


def open_port(path, baud=115200):
    fd = os.open(path, os.O_RDWR | os.O_NOCTTY | os.O_NONBLOCK)
    attrs = termios.tcgetattr(fd)
    attrs[0] = 0
    attrs[1] = 0
    attrs[2] = termios.CS8 | termios.CREAD | termios.CLOCAL
    attrs[3] = 0
    attrs[4] = termios.B115200
    attrs[5] = termios.B115200
    termios.tcsetattr(fd, termios.TCSANOW, attrs)
    return fd


def read_for(fd, seconds):
    deadline = time.time() + seconds
    buf = b""
    while time.time() < deadline:
        ready, _, _ = select.select([fd], [], [], 0.2)
        if fd in ready:
            try:
                chunk = os.read(fd, 4096)
            except BlockingIOError:
                continue
            if chunk:
                buf += chunk
                sys.stdout.write(chunk.decode("utf-8", errors="replace"))
                sys.stdout.flush()
    return buf.decode("utf-8", errors="replace")


def send_line(fd, line):
    os.write(fd, (line.strip() + "\n").encode("utf-8"))


def main():
    parser = argparse.ArgumentParser(description="ESP32 Wi-Fi USB kurulum aracı")
    parser.add_argument("--port", default=find_esp_port())
    parser.add_argument("--ssid")
    parser.add_argument("--password", default="")
    parser.add_argument("--status", action="store_true")
    parser.add_argument("--clear", action="store_true")
    args = parser.parse_args()

    if not args.status and not args.clear and not args.ssid:
        parser.error(" --status, --clear veya --ssid gerekli")

    print(f"ESP32 port: {args.port}")
    fd = open_port(args.port)
    try:
        time.sleep(1.8)  # USB açılışı ESP32'yi resetleyebilir
        read_for(fd, 1.2)
        if args.clear:
            send_line(fd, "WIFI:CLEAR")
            read_for(fd, 3)
        elif args.ssid:
            send_line(fd, f"WIFI:SET:{args.ssid}:{args.password}")
            read_for(fd, 18)
        send_line(fd, "WIFI:GET")
        output = read_for(fd, 2.5)
        if "wifi_status" not in output and args.status:
            return 1
        return 0
    finally:
        os.close(fd)


if __name__ == "__main__":
    sys.exit(main())
