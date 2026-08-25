// Structure host WebGL renderer.
// Owns direct scene drawing primitives only; canonical semantics live elsewhere.
import { Mat4 } from './webgui/s3d.js';

function compile(gl, type, source) {
  const shader = gl.createShader(type);
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader) || 'scene shader compile failed');
  return shader;
}

function program(gl, vertex, fragment) {
  const value = gl.createProgram();
  gl.attachShader(value, compile(gl, gl.VERTEX_SHADER, vertex));
  gl.attachShader(value, compile(gl, gl.FRAGMENT_SHADER, fragment));
  gl.linkProgram(value);
  if (!gl.getProgramParameter(value, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(value) || 'scene program link failed');
  return value;
}

const COLOR_VERTEX = `#version 300 es
in vec3 p; uniform mat4 mvp; uniform vec3 color; out vec3 c;
void main(){ c=color; gl_Position=mvp*vec4(p,1.0); }`;
const COLOR_FRAGMENT = `#version 300 es
precision highp float; in vec3 c; out vec4 o;
void main(){ o=vec4(c,1.0); }`;
const TEXT_VERTEX = `#version 300 es
in vec3 p; in vec2 uvIn; uniform mat4 mvp; out vec2 uv;
void main(){ uv=uvIn; gl_Position=mvp*vec4(p,1.0); }`;
const TEXT_FRAGMENT = `#version 300 es
precision highp float; in vec2 uv; uniform sampler2D tex; uniform vec3 tint; out vec4 o;
void main(){ vec4 sampleColor=texture(tex,uv); o=vec4(tint,sampleColor.a); }`;

const CUBE_VERTICES = new Float32Array([-1,-1,-1, 1,-1,-1, 1,1,-1, -1,1,-1, -1,-1,1, 1,-1,1, 1,1,1, -1,1,1]);
const CUBE_FACES = new Uint16Array([0,2,1, 0,3,2, 4,5,6, 4,6,7, 0,4,7, 0,7,3, 1,2,6, 1,6,5, 0,1,5, 0,5,4, 3,7,6, 3,6,2]);
const CUBE_EDGES = new Uint16Array([0,1,1,2,2,3,3,0,4,5,5,6,6,7,7,4,0,4,1,5,2,6,3,7]);
const TEXT_QUAD = new Float32Array([
  -1,-1,0, 0,1,
   1,-1,0, 1,1,
  -1, 1,0, 0,0,
   1, 1,0, 1,0,
]);

class DirectSceneRenderer {
  constructor(canvas, viewProjection, cameraRight, cameraUp) {
    if (!(canvas instanceof HTMLCanvasElement)) throw new Error('DirectSceneRenderer requires a canvas');
    if (typeof viewProjection !== 'function') throw new Error('DirectSceneRenderer requires a viewProjection provider');
    if (typeof cameraRight !== 'function' || typeof cameraUp !== 'function') throw new Error('DirectSceneRenderer requires camera basis providers');
    this.canvas = canvas;
    this.gl = canvas.getContext('webgl2', { antialias: true });
    if (!this.gl) throw new Error('WebGL2 required');
    this.viewProjection = viewProjection;
    this.cameraRight = cameraRight;
    this.cameraUp = cameraUp;
    this.textCache = new Map();
    this.initColor();
    this.initText();
  }

  initColor() {
    const gl = this.gl;
    this.colorProgram = program(gl, COLOR_VERTEX, COLOR_FRAGMENT);
    this.colorLoc = {
      position: gl.getAttribLocation(this.colorProgram, 'p'),
      mvp: gl.getUniformLocation(this.colorProgram, 'mvp'),
      color: gl.getUniformLocation(this.colorProgram, 'color'),
    };
    this.vertexBuffer = gl.createBuffer();
    this.faceBuffer = gl.createBuffer();
    this.edgeBuffer = gl.createBuffer();
    this.lineBuffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, this.vertexBuffer);
    gl.bufferData(gl.ARRAY_BUFFER, CUBE_VERTICES, gl.STATIC_DRAW);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.faceBuffer);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, CUBE_FACES, gl.STATIC_DRAW);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.edgeBuffer);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, CUBE_EDGES, gl.STATIC_DRAW);
  }

  initText() {
    const gl = this.gl;
    this.textProgram = program(gl, TEXT_VERTEX, TEXT_FRAGMENT);
    this.textLoc = {
      position: gl.getAttribLocation(this.textProgram, 'p'),
      uv: gl.getAttribLocation(this.textProgram, 'uvIn'),
      mvp: gl.getUniformLocation(this.textProgram, 'mvp'),
      tex: gl.getUniformLocation(this.textProgram, 'tex'),
      tint: gl.getUniformLocation(this.textProgram, 'tint'),
    };
    this.textBuffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, this.textBuffer);
    gl.bufferData(gl.ARRAY_BUFFER, TEXT_QUAD, gl.STATIC_DRAW);
  }

  resize() {
    const density = devicePixelRatio || 1;
    const width = Math.max(1, Math.floor(this.canvas.clientWidth * density));
    const height = Math.max(1, Math.floor(this.canvas.clientHeight * density));
    if (this.canvas.width !== width || this.canvas.height !== height) {
      this.canvas.width = width;
      this.canvas.height = height;
    }
  }

  clear() {
    this.resize();
    const gl = this.gl;
    gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    gl.clearColor(.035, .045, .065, 1);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.DEPTH_TEST);
    gl.disable(gl.CULL_FACE);
  }

  bindCube() {
    const gl = this.gl;
    gl.useProgram(this.colorProgram);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.vertexBuffer);
    gl.enableVertexAttribArray(this.colorLoc.position);
    gl.vertexAttribPointer(this.colorLoc.position, 3, gl.FLOAT, false, 0, 0);
  }

  line(start, end, color) {
    const gl = this.gl;
    gl.useProgram(this.colorProgram);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.lineBuffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([...start, ...end]), gl.DYNAMIC_DRAW);
    gl.enableVertexAttribArray(this.colorLoc.position);
    gl.vertexAttribPointer(this.colorLoc.position, 3, gl.FLOAT, false, 0, 0);
    gl.uniformMatrix4fv(this.colorLoc.mvp, false, new Float32Array(this.viewProjection()));
    gl.uniform3fv(this.colorLoc.color, color);
    gl.drawArrays(gl.LINES, 0, 2);
    this.bindCube();
  }

  box(position, scale, color, outline = false) {
    const gl = this.gl;
    this.bindCube();
    gl.uniformMatrix4fv(this.colorLoc.mvp, false, new Float32Array(Mat4.multiply(this.viewProjection(), Mat4.model(position, scale))));
    gl.uniform3fv(this.colorLoc.color, color);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, outline ? this.edgeBuffer : this.faceBuffer);
    gl.drawElements(outline ? gl.LINES : gl.TRIANGLES, outline ? CUBE_EDGES.length : CUBE_FACES.length, gl.UNSIGNED_SHORT, 0);
  }

  textTexture(text) {
    const key = String(text);
    if (this.textCache.has(key)) return this.textCache.get(key);
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 128;
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.font = '700 54px system-ui,sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ffffff';
    const label = key.length > 36 ? `${key.slice(0, 33)}…` : key;
    ctx.fillText(label, canvas.width / 2, canvas.height / 2, canvas.width - 24);
    const gl = this.gl;
    const texture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, canvas);
    this.textCache.set(key, texture);
    return texture;
  }

  text(text, center, width, height, tint = [.93,.96,1]) {
    return this.drawText(text, center, width, height, tint, false);
  }

  billboardText(text, center, width, height, tint = [.93,.96,1]) {
    return this.drawText(text, center, width, height, tint, true);
  }

  drawText(text, center, width, height, tint, billboard) {
    const gl = this.gl;
    const texture = this.textTexture(text);
    gl.useProgram(this.textProgram);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.textBuffer);
    const stride = 5 * 4;
    gl.enableVertexAttribArray(this.textLoc.position);
    gl.vertexAttribPointer(this.textLoc.position, 3, gl.FLOAT, false, stride, 0);
    gl.enableVertexAttribArray(this.textLoc.uv);
    gl.vertexAttribPointer(this.textLoc.uv, 2, gl.FLOAT, false, stride, 3 * 4);
    let model = Mat4.model(center, [width / 2, height / 2, 1]);
    if (billboard) {
      const right = this.cameraRight();
      const up = this.cameraUp();
      model = [
        right[0] * width / 2, right[1] * width / 2, right[2] * width / 2, 0,
        up[0] * height / 2, up[1] * height / 2, up[2] * height / 2, 0,
        0, 0, 1, 0,
        center[0], center[1], center[2], 1,
      ];
    }
    gl.uniformMatrix4fv(this.textLoc.mvp, false, new Float32Array(Mat4.multiply(this.viewProjection(), model)));
    gl.uniform3fv(this.textLoc.tint, tint);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.uniform1i(this.textLoc.tex, 0);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    gl.disable(gl.BLEND);
    this.bindCube();
  }

  project(point) {
    return Mat4.project(point, this.viewProjection(), this.canvas.width, this.canvas.height);
  }

  screenBounds(center, halfWidth, halfHeight) {
    const density = devicePixelRatio || 1;
    const points = [];
    for (const x of [-halfWidth, halfWidth]) for (const y of [-halfHeight, halfHeight]) {
      const point = this.project([center[0] + x, center[1] + y, center[2]]);
      if (point) points.push(point);
    }
    if (!points.length) return null;
    return {
      minX: Math.min(...points.map(point => point[0])) / density,
      maxX: Math.max(...points.map(point => point[0])) / density,
      minY: Math.min(...points.map(point => point[1])) / density,
      maxY: Math.max(...points.map(point => point[1])) / density,
      depth: Math.min(...points.map(point => point[2])),
    };
  }
}

export { DirectSceneRenderer };
