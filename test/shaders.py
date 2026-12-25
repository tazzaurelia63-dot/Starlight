import re, os, ctypes as c
from OpenGL import GL as g, EGL as E
w,h=480,270
disp=E.eglGetDisplay(E.EGL_DEFAULT_DISPLAY)
assert E.eglInitialize(disp,None,None) and E.eglBindAPI(E.EGL_OPENGL_ES_API)
cfg=(E.EGLConfig*1)()
ats=[E.EGL_SURFACE_TYPE,E.EGL_PBUFFER_BIT,E.EGL_RENDERABLE_TYPE,E.EGL_OPENGL_ES2_BIT,E.EGL_RED_SIZE,8,E.EGL_GREEN_SIZE,8,E.EGL_BLUE_SIZE,8,E.EGL_ALPHA_SIZE,8,E.EGL_NONE]
num=E.EGLint()
assert E.eglChooseConfig(disp,(E.EGLint*len(ats))(*ats),cfg,1,c.byref(num)) and num.value
ctx=E.eglCreateContext(disp,cfg[0],E.EGL_NO_CONTEXT,(E.EGLint*3)(E.EGL_CONTEXT_CLIENT_VERSION,2,E.EGL_NONE))
surface=E.eglCreatePbufferSurface(disp,cfg[0],(E.EGLint*5)(E.EGL_WIDTH,w,E.EGL_HEIGHT,h,E.EGL_NONE))
assert E.eglMakeCurrent(disp,surface,surface,ctx)
src=open('src/scene.js').read()
prog=g.glCreateProgram()
for name,typ in [('vert',g.GL_VERTEX_SHADER),('frag',g.GL_FRAGMENT_SHADER)]:
 body=re.search(r"const "+name+r"=.(.*?).;",src,re.S) if name=='vert' else None
 body=src.split('const '+name+'=')[1];body=body[1:].split(body[0])[0]
 shader=g.glCreateShader(typ);g.glShaderSource(shader,body);g.glCompileShader(shader)
 assert g.glGetShaderiv(shader,g.GL_COMPILE_STATUS),g.glGetShaderInfoLog(shader)
 g.glAttachShader(prog,shader)
g.glLinkProgram(prog)
assert g.glGetProgramiv(prog,g.GL_LINK_STATUS),g.glGetProgramInfoLog(prog)
print(g.glGetString(g.GL_RENDERER),'Aurora shader compilation and link passed',g.glGetError())
