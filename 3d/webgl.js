// Share the theatre's row-major affine matrices and indexed meshes.
function createRenderer(canvas) {
  const gl = canvas.getContext('webgl2', { antialias: true, alpha: true })
  if (!gl) return null

  const program = gl.createProgram()
  function attach(type, source) {
    const shader = gl.createShader(type)
    gl.shaderSource(shader, source)
    gl.compileShader(shader)
    gl.attachShader(program, shader)
    gl.deleteShader(shader)
  }
  attach(gl.VERTEX_SHADER, `#version 300 es
    layout(location=0) in vec3 position;
    layout(location=1) in vec3 normal;
    uniform vec4 rows[3];
    out vec3 surfaceNormal;
    void main() {
      mat3 rotation = transpose(mat3(rows[0].xyz, rows[1].xyz, rows[2].xyz));
      vec3 p = rotation * position + vec3(rows[0].w, rows[1].w, rows[2].w);
      surfaceNormal = rotation * normal;
      gl_Position = vec4(4.16 * p.xy, -p.z, 11.0 - p.z);
    }`)
  attach(gl.FRAGMENT_SHADER, `#version 300 es
    precision highp float;
    in vec3 surfaceNormal;
    uniform vec4 material;
    out vec4 color;
    void main() {
      vec3 n = normalize(surfaceNormal);
      if (n.z < 0.0) n = -n;
      float key = max(0.0, dot(n, vec3(-.52, .66, .54)));
      float rim = max(0.0, dot(n, vec3(.8, .5, -.3)));
      float light = .56 + .57 * key + .07 * n.y + .3 * rim;
      float shine = pow(max(0.0, dot(n, vec3(-.29,.37,.882))), 26.0) * material.a * .9
                    + pow(max(0.0, 1.0 - n.z), 3.0) * .098;
      color = vec4(material.rgb * vec3(light, light, .9 * light + .11)
                   + shine + vec3(.02, 0., .02), 1.);
    }`)
  gl.linkProgram(program)
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    console.warn(gl.getProgramInfoLog(program))
    gl.deleteProgram(program)
    return null
  }
  gl.useProgram(program)
  gl.enable(gl.DEPTH_TEST)
  const rows = gl.getUniformLocation(program, 'rows[0]')
  const material = gl.getUniformLocation(program, 'material')
  const meshes = new Map()
  function upload(target, data) {
    const buffer = gl.createBuffer()
    gl.bindBuffer(target, buffer)
    gl.bufferData(target, data, gl.STATIC_DRAW)
    return buffer
  }
  return {
    reset() {
      for (const {vao, vertices, indices} of meshes.values()) {
        gl.deleteVertexArray(vao)
        gl.deleteBuffer(vertices)
        gl.deleteBuffer(indices)
      }
      meshes.clear()
    },
    clear() {
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT)
    },
    draw(mesh, transform) {
      if (!meshes.has(mesh)) {
        const vao = gl.createVertexArray()
        gl.bindVertexArray(vao)
        const vertices = upload(gl.ARRAY_BUFFER, mesh.v)
        const indices = upload(gl.ELEMENT_ARRAY_BUFFER, mesh.t)
        for (let i = 0; i < 2; i++) {
          gl.enableVertexAttribArray(i)
          gl.vertexAttribPointer(i, 3, gl.FLOAT, false, 24, i * 12)
        }
        meshes.set(mesh, {vao, vertices, indices})
      }
      gl.bindVertexArray(meshes.get(mesh).vao)
      gl.uniform4fv(rows, transform)
      gl.uniform4f(material, mesh.r / 255, mesh.g / 255, mesh.b / 255, mesh.gloss)
      gl.drawElements(gl.TRIANGLES, mesh.t.length, gl.UNSIGNED_INT, 0)
    }
  }
}
