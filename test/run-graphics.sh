#!/bin/sh
set -eu
cd "$(dirname "$0")"
node replay.cjs 1180 790 .75 1 4
PYOPENGL_PLATFORM=egl EGL_PLATFORM=surfaceless python egl.py
