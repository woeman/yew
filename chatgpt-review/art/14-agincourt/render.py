"""Render the game's indexed meshes and pose rows as a streamed GLES 3 movie.

Pipe the capture script's binary stdout into python3 -B render.py FRAME_DIRECTORY.
The stream contains one JSON header and its mesh buffers, then a JSON record
and 256 by 96 RGBA32F pose map for each frame. The draw order is preserved.
"""
import ctypes as c
import json
from pathlib import Path
import sys
import time
from PIL import Image
from backend import g, ctx, I, B, P, fn

F, U, S, Byte = c.c_float, c.c_uint, c.c_char_p, c.c_ubyte
TEXTURE, FLOAT, UINT = 0x0DE1, 0x1406, 0x1405
RGB, RGBA, UBYTE = 0x1907, 0x1908, 0x1401


def gl(name, *types, ret=None):
    return fn(g, 'gl'+name, ret, *types)


def check(where):
    error = g.glGetError()
    if error:
        raise RuntimeError(f'GL error {hex(error)} at {where}')


def obj(kind):
    value = U()
    gl('Gen'+kind, I, P)(1, B(value))
    return value.value


def status(kind, handle, expected):
    ok = I()
    gl('Get'+kind+'iv', U, U, P)(handle, expected, B(ok))
    out = c.create_string_buffer(32768)
    gl('Get'+kind+'InfoLog', U, I, P, P)(handle, len(out), None, out)
    if out.value:
        print(kind, out.value.decode(), file=sys.stderr)
    if not ok.value:
        raise ValueError(kind+' compilation/link failure')


def prog(vert, frag):
    program = gl('CreateProgram', ret=U)()
    for tag, src in [(0x8B31, vert), (0x8B30, frag)]:
        shader = gl('CreateShader', U, ret=U)(tag)
        ptr = S(src.encode())
        gl('ShaderSource', U, I, P, P)(shader, 1, B(ptr), None)
        gl('CompileShader', U)(shader)
        status('Shader', shader, 0x8B81)
        gl('AttachShader', U, U)(program, shader)
        gl('DeleteShader', U)(shader)
    gl('LinkProgram', U)(program)
    status('Program', program, 0x8B82)
    gl('UseProgram', U)(program)
    check('program')
    return program


def textures(location):
    gl('PixelStorei', U, I)(0x0CF5, 1)
    for unit, (name, filename) in enumerate([('clouds','sky.jpg'), ('dirt','loam.jpg'), ('joints',None)]):
        gl('ActiveTexture', U)(0x84C0+unit)
        gl('BindTexture', U, U)(TEXTURE, obj('Textures'))
        gl('Uniform1i', I, I)(location(name), unit)
        wrap = 0x2901 if name == 'dirt' else 0x812F
        for tag, val in [(0x2801, 0x2703 if filename else 0x2600),
                         (0x2800, 0x2601 if filename else 0x2600), (0x2802, wrap), (0x2803, wrap)]:
            gl('TexParameteri', U, U, I)(TEXTURE, tag, val)
        attach = gl('TexImage2D', U, I, I, I, I, I, U, U, P)
        if filename:
            with Image.open(Path(__file__).with_name(filename)) as im:
                attach(TEXTURE, 0, 0x8051, *im.size, 0, RGB, UBYTE, im.convert('RGB').tobytes())
            gl('GenerateMipmap', U)(TEXTURE)
        else:
            attach(TEXTURE, 0, 0x8814, 256, 96, 0, RGBA, FLOAT, None)
        check(name)


def read_bytes(stream, count):
    data = stream.read(count)
    if len(data) != count:
        raise EOFError(f'Incomplete stream. Expected {count} bytes and received {len(data)}.')
    return data


def mesh(stream, spec):
    if spec['n'] % 56 or spec['m'] % 12:
        raise ValueError('A mesh must have 14 floats per vertex and 3 indices per face')
    vao = obj('VertexArrays')
    gl('BindVertexArray', U)(vao)
    for target, size in [(0x8892, spec['n']), (0x8893, spec['m'])]:
        gl('BindBuffer', U, U)(target, obj('Buffers'))
        gl('BufferData', U, c.c_ssize_t, P, U)(target, size, read_bytes(stream, size), 0x88E4)
    for j, (size, offset) in enumerate([(3,0), (3,12), (4,24), (4,40)]):
        gl('EnableVertexAttribArray', U)(j)
        gl('VertexAttribPointer', U, I, U, Byte, I, P)(j, size, FLOAT, 0, 56, P(offset))
    check('mesh')
    return vao, spec['m']//4


def display(stream, folder):
    doc = json.loads(stream.readline())
    w, h = doc['w'], doc['h']
    if not ctx(width=w, height=h):
        raise RuntimeError('Unable to initialize the GLES 3 render surface')
    program = prog(doc['vert'], doc['frag'])
    locations = {}
    def loc(key):
        if key not in locations:
            locations[key] = gl('GetUniformLocation', U, S, ret=I)(program, key.encode())
        return locations[key]
    textures(loc)
    batches = [mesh(stream, spec) for spec in doc['meshes']]
    if sys.argv[1]!="-": folder.mkdir(parents=True, exist_ok=True)
    gl('Viewport', I, I, I, I)(0, 0, w, h)
    gl('Enable', U)(0x0B71)
    gl('DepthFunc', U)(0x0203)
    gl('ClearDepthf', F)(1.)
    gl('Disable', U)(0x0B44)
    gl('ClearColor', F, F, F, F)(0., 0., 0., 1.)
    gl('BlendFunc', U, U)(0x0302, 0x0303)
    depth, clear = gl('DepthMask', Byte), gl('Clear', U)
    enable, disable = gl('Enable', U), gl('Disable', U)
    bind, draw = gl('BindVertexArray', U), gl('DrawElements', U, I, U, P)
    uniform = gl('Uniform4f', I, F, F, F, F)
    origin, style = loc('origin'), loc('style')
    setters = [None]+[gl('Uniform'+str(k)+'fv', I, I, P) for k in range(1,5)]
    joints = gl('TexSubImage2D', U, I, I, I, I, I, U, U, P)
    read = gl('ReadPixels', I, I, I, I, U, U, P)
    pixels = c.create_string_buffer(w*h*4)
    start = time.monotonic()
    for j, line in enumerate(stream):
        frame = json.loads(line)
        # The pose map remains bound on unit 2 throughout capture.
        joints(TEXTURE, 0, 0, 0, 256, 96, RGBA, FLOAT, read_bytes(stream, 256*96*16))
        for key, values in frame['uniforms'].items():
            size = len(values)
            setters[size](loc(key), 1, (F*size)(*values))
        depth(1)
        clear(0x4100)
        disable(0x0BE2)
        alpha = False
        for item in frame['draws']:
            vao, count = batches[item['id']]
            if bool(item.get('alpha')) != alpha:
                alpha = not alpha
                (enable if alpha else disable)(0x0BE2)
                depth(int(not alpha))
            uniform(origin, *item['origin'])
            uniform(style, *item['style'])
            bind(vao)
            draw(4, count, UINT, None)
        read(0, 0, w, h, RGBA, UBYTE, pixels)
        check(f"frame {frame['index']}")
        raster = Image.frombytes('RGBA', (w,h), pixels.raw, 'raw', 'RGBA', 0, -1)
        if sys.argv[1]=='-':
            sys.stdout.buffer.write(raster.tobytes())
            if j%36==0:print(j,round(time.monotonic()-start,2),file=sys.stderr,flush=True)
            continue
        dest = folder / f"{frame['index']:04d}.jpg"
        raster.convert('RGB').save(dest, quality=90, subsampling=2)
        if j % 24 == 0:
            print(dest, round(time.monotonic()-start, 2), flush=True)


if __name__ == '__main__':
    display(sys.stdin.buffer, Path(sys.argv[1]))
