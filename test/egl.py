from OpenGL import EGL as E, GL as g
import ctypes as c, json, os
from PIL import Image
data=json.load(open('trace.json'))
w,h=data['w'],data['h']
disp=E.eglGetDisplay(E.EGL_DEFAULT_DISPLAY);assert E.eglInitialize(disp,None,None)
E.eglBindAPI(E.EGL_OPENGL_ES_API)
cfg=(E.EGLConfig*1)()
ats=[E.EGL_SURFACE_TYPE,E.EGL_PBUFFER_BIT,E.EGL_RENDERABLE_TYPE,E.EGL_OPENGL_ES2_BIT,E.EGL_RED_SIZE,8,E.EGL_GREEN_SIZE,8,E.EGL_BLUE_SIZE,8,E.EGL_ALPHA_SIZE,8,E.EGL_NONE]
num=E.EGLint();assert E.eglChooseConfig(disp,(E.EGLint*len(ats))(*ats),cfg,1,c.byref(num)) and num.value
ctx=E.eglCreateContext(disp,cfg[0],E.EGL_NO_CONTEXT,(E.EGLint*3)(E.EGL_CONTEXT_CLIENT_VERSION,2,E.EGL_NONE))
surface=E.eglCreatePbufferSurface(disp,cfg[0],(E.EGLint*5)(E.EGL_WIDTH,w,E.EGL_HEIGHT,h,E.EGL_NONE))
assert E.eglMakeCurrent(disp,surface,surface,ctx)
print(g.glGetString(g.GL_VERSION),g.glGetString(g.GL_RENDERER))
d={}
def lookup(arg):
 if isinstance(arg,str) and arg.startswith('GL_'):return getattr(g,arg)
 if isinstance(arg,str) and arg in d:return d[arg]
 return arg
for name,key,args in data['calls']:
 a=list(map(lookup,args))
 if name in ['createBuffer','createTexture','createFramebuffer']:
  result=getattr(g,'glGen'+name[6:]+'s')(1)
 else:
  if name=='bufferData':
   bank=open(a[1],'rb').read();a=[a[0],len(bank),bank,a[2]]
  if name=='vertexAttribPointer':a[-1]=c.c_void_p(a[-1])
  if name=='uniform4fv':a=[a[0],4,(c.c_float*16)(*a[1])]
  if name=='uniform3fv':a=[a[0],7,(c.c_float*21)(*a[1])]
  if name in ['bindFramebuffer','bindTexture'] and a[1]==None:a[1]=0
  result=getattr(g,'gl'+name[0].upper()+name[1:])(*a)
 if name=='compileShader':assert g.glGetShaderiv(a[0],g.GL_COMPILE_STATUS),g.glGetShaderInfoLog(a[0])
 if name=='linkProgram':assert g.glGetProgramiv(a[0],g.GL_LINK_STATUS),g.glGetProgramInfoLog(a[0])
 if key!=None:d[key]=result
g.glFinish()
pic=Image.frombytes('RGBA',(w,h),g.glReadPixels(0,0,w,h,g.GL_RGBA,g.GL_UNSIGNED_BYTE)).transpose(Image.Transpose.FLIP_TOP_BOTTOM)
Image.frombytes('RGBa',pic.size,pic.tobytes()).convert('RGBA').save('layer.png')
out=Image.new('RGB',(w,h),(4,12,27))
from PIL import ImageChops
png=ImageChops.add(pic.convert('RGB'),out);png.save('gles.png')
print('Verified',len(data['calls']),'GLES calls;',g.glGetError())
