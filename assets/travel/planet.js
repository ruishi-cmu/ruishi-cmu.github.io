// The shader and the interactive geographic overlay share the same orthographic projection.
function createPlanet(map, redraw) {
  const surface = document.createElement('canvas');
  surface.id = 'planet';
  surface.setAttribute('aria-hidden', 'true');
  const gl = surface.getContext('webgl', {alpha: true, antialias: false});
  if (!gl) return null; // The 2D renderer still provides a fully interactive map.
  const program = gl.createProgram();
  function shader(type, source) {
    const s = gl.createShader(type);
    gl.shaderSource(s, source);
    gl.compileShader(s);
    gl.attachShader(program, s);
  }
  shader(gl.VERTEX_SHADER, `
    attribute vec2 position;
    void main() { gl_Position = vec4(position, 0., 1.); }
  `);
  shader(gl.FRAGMENT_SHADER, `
    precision highp float;
    uniform vec2 origin, rotation;
    uniform float radius;
    uniform sampler2D day, night, clouds;
    void main() {
      vec2 p = (gl_FragCoord.xy - origin) / radius;
      float r = length(p);
      vec3 sun = normalize(vec3(-.68, .75, .22));
      float light = max(0., dot(p, sun.xy));
      if (r > 1.) {
        float d = (r - 1.);
        float glow = (.15*exp(-9.*d) + .43*exp(-56.*d) + .57*exp(-220.*d)) * (.44+.8*light);
        vec3 color = mix(vec3(.02,.30,1.),vec3(.40,.83,1.),exp(-110.*d));
        gl_FragColor = vec4(glow*color, min(1.,glow));
        return;
      }
      float z = sqrt(max(0., 1. - dot(p,p)));
      float s = sin(rotation.y), c = cos(rotation.y);
      float lat = asin(clamp(p.y*c + z*s,-1.,1.));
      float lon = atan(p.x, z*c - p.y*s) + rotation.x;
      vec2 uv = vec2(.5 + lon / 6.28318531, .5 - lat / 3.14159265);
      vec3 ground = texture2D(day, uv).rgb;
      float city = max(0., texture2D(night, uv).r - .075);
      float cloud = texture2D(clouds, uv).a;
      float lit = smoothstep(-.56,1.,dot(vec3(p,z),sun));
      float land = smoothstep(-.105,.06,ground.g-ground.b);
      float terrain = dot(ground,vec3(.36,.48,.16));
      vec3 ocean = vec3(.011,.054,.14) + ground * vec3(.05,.27,.52);
      vec3 continent = vec3(.049,.126,.20) + terrain * vec3(.29,.42,.51);
      vec3 color = mix(ocean,continent,land) * (.43 + lit * 1.14);
      color += vec3(.48,.71,.92) * cloud * (.24 + lit*.63);
      color += vec3(1.,.75,.38) * pow(city, .78) * (1.45 - lit*.87);
      float rim = 1.-z;
      color += vec3(.025,.27,.65) * pow(rim,2.4) * (.48 + 1.6*light);
      color += vec3(.54,.91,1.) * pow(rim,11.) * (.67 + light);
      gl_FragColor = vec4(color,1.);
    }
  `);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  gl.useProgram(program);
  const vertices = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, vertices);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1, 3,-1, -1,3]), gl.STATIC_DRAW);
  const position = gl.getAttribLocation(program, 'position');
  gl.enableVertexAttribArray(position);
  gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);
  const uniform = name => gl.getUniformLocation(program, name);
  const origin = uniform('origin'), rotation = uniform('rotation'), radius = uniform('radius');
  let ready = false;
  async function texture(name, file, unit) {
    const image = new Image();
    image.src = 'assets/travel/' + file;
    await image.decode();
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.uniform1i(uniform(name), unit);
  }
  map.prepend(surface);
  Promise.all([texture('day','earth.jpg',0), texture('night','lights.png',1), texture('clouds','clouds.png',2)])
    .then(() => { ready = true; redraw(); })
    .catch(() => surface.remove());
  surface.addEventListener('webglcontextlost', () => { ready = false; surface.remove(); redraw(); });
  return (canvas, x, y, r, center, ratio) => {
    if (!ready) return false;
    if (surface.width !== canvas.width || surface.height !== canvas.height) {
      surface.width = canvas.width;
      surface.height = canvas.height;
      gl.viewport(0, 0, surface.width, surface.height);
    }
    gl.uniform2f(origin, x * ratio, surface.height - y * ratio);
    gl.uniform2f(rotation, center[0]*Math.PI/180, center[1]*Math.PI/180);
    gl.uniform1f(radius, r * ratio);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    return true;
  };
}
