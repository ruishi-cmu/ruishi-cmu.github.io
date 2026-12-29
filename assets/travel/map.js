// Orthographic world view and a Mercator close-up for each itinerary.
function createMap({ preview, select }) {
  const canvas = document.querySelector('#earth');
  const markers = document.querySelector('#markers');
  const ctx = canvas.getContext('2d');
  const globe = atlas.geoOrthographic().precision(.3);
  const flat = atlas.geoMercator();
  const grid = atlas.geoGraticule().step([15, 15])();
  const world = data => atlas.feature(data, data.objects.countries);
  const full = world(window.world50m);
  const coarse = world(window.world110m);
  // One trip can cover multiple shapes in either resolution of the atlas.
  const coverage = new Map();
  for (const trip of trips) {
    for (const id of [trip.id, ...(trip.include || [])]) coverage.set(id, trip);
  }
  const visited = full.features.filter(f => coverage.has(f.id));
  const map = document.querySelector('#map');
  const planet = createPlanet(map, () => { if (width && !country) draw(); });
  const level = document.querySelector('#zoom-level');
  const plus = document.querySelector('#zoom-in'), minus = document.querySelector('#zoom-out');
  let magnification = 1, cx, cy, ratio, available, settle;
  const clamp = (v, min, max) => Math.min(max, Math.max(min, v));
  const initial = [115, 22];
  const home = {key: 'home', name: 'Base Pittsburgh', point: [-79.9959, 40.4406], side: 'above'};
  const regions = trips.find(t => t.key === 'cn').regions;
  const names = document.getElementById('region-label');
  window.divisions = {};
  let offset = [0, 0], globeZoom = 1, baseScale, example = false;
  const loadRegions = key => {
    if (window.divisions[key]) return;
    const script = document.createElement('script');
    script.src = 'assets/travel/regions/admin-' + key + '.js';
    script.onload = () => { if (country?.key === key) draw(); };
    document.head.append(script);
  };
  const rad = Math.PI / 180;
  let center = initial, country, active, places, projection;
  let width, height, radius, drag, frame, relief;
  const zoom = document.querySelector('#zoom-route');
  zoom.onclick = () => {
    if (magnification !== 1 || offset.some(Boolean)) resetCountry();
    else {
      const line = places.filter(p => p !== home);
      const mid = line.reduce((a,p) => a.map((v,i)=>v+p.point[i]/line.length),[0,0]);
      focus({point: mid, span: 8});
    }
  };

  // Cache the height shading once. The vector map also works without this texture.
  const texture = new Image();
  texture.onload = () => {
    const temp = document.createElement('canvas');
    temp.width = texture.width;
    temp.height = texture.height;
    const source = temp.getContext('2d');
    source.drawImage(texture, 0, 0);
    try {
      relief = source.getImageData(0, 0, temp.width, temp.height).data;
    } catch { return; } // Local file previews may disallow reading canvas pixels.
    if (!drag && !frame) draw();
  };
  texture.src = 'assets/travel/relief.jpg';

  // Invert the projection at each pixel to sample Natural Earth shaded relief.
  // Skip this pass during motion, when a simpler coastline keeps dragging smooth.
  const hillshade = document.createElement('canvas');
  function shadeTerrain() {
    if (!relief) return;
    const scale = Math.min(1.7, canvas.width / width);
    const w = hillshade.width = Math.round(width * scale);
    const h = hillshade.height = Math.round(height * scale);
    const surface = hillshade.getContext('2d');
    const image = surface.createImageData(w, h);
    const pixels = image.data;
    const sin = Math.sin(center[1] * rad), cos = Math.cos(center[1] * rad);
    const tw = texture.width, th = texture.height;
    const left = country ? flat.invert([0, 0])[0] : 0;
    for (let y = 0; y < h; y++) {
      const ny = (cy * scale - y) / (radius * scale);
      const flatLat = country ? flat.invert([0, y / scale])[1] : 0;
      for (let x = 0; x < w; x++) {
        let lng, lat;
        if (country) {
          lng = left + x / scale / flat.scale() / rad;
          lat = flatLat;
        } else {
          const nx = (x - cx * scale) / (radius * scale);
          const dz = 1 - nx * nx - ny * ny;
          if (dz < 0) continue;
          const nz = Math.sqrt(dz);
          lat = Math.asin(ny * cos + nz * sin) / rad;
          lng = center[0] + Math.atan2(nx, nz * cos - ny * sin) / rad;
        }
        const u = ((lng + 540) % 360) / 360 * tw;
        const v = (90 - lat) / 180 * th;
        const index = (Math.floor(v) * tw + Math.floor(u)) * 4;
        let tone = relief[index] - 206;
        if (country) {
          // Interpolate the raster so mountain ranges stay smooth on close-ups.
          const a = u % 1, b = v % 1, next = index + tw * 4;
          const top = relief[index] * (1 - a) + relief[index + 4] * a;
          const bottom = relief[next] * (1 - a) + relief[next + 4] * a;
          tone = (top * (1 - b) + bottom * b - 206) * .75;
        }
        const i = (y * w + x) * 4;
        if (tone > 0) pixels[i] = pixels[i + 1] = pixels[i + 2] = 255;
        pixels[i + 3] = Math.min(95, Math.abs(tone) * (tone > 0 ? 1.7 : .95));
      }
    }
    surface.putImageData(image, 0, 0);
    ctx.drawImage(hillshade, 0, 0, width, height);
  }

  function draw(moving = false) {
    if (!width) return;
    projection = country ? flat : globe.rotate([-center[0], -center[1]]);
    const path = atlas.geoPath(projection, ctx);
    function paint(feature, fill, border, weight = .65) {
      ctx.beginPath();
      path(feature);
      if (fill) { ctx.fillStyle = fill; ctx.fill(); }
      if (border) { ctx.lineWidth = weight; ctx.strokeStyle = border; ctx.stroke(); }
    }
    ctx.clearRect(0, 0, width, height);
    ctx.save();
    const realistic = !country && planet?.(canvas, cx, cy, radius, center, ratio);
    if (!country) {
      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, Math.PI * 2);
      if (!realistic) {
        ctx.shadowColor = '#2577ec';
        ctx.shadowBlur = 42;
        ctx.fillStyle = '#0c254c';
        ctx.fill();
        ctx.shadowBlur = 0;
      }
      ctx.clip();
    } else {
      ctx.fillStyle = '#071a34';
      ctx.fillRect(0, 0, width, height);
    }
    const countries = moving ? coarse : full;
    paint(countries, realistic ? null : '#173756', country ? '#5986a680' : '#8fc4ea54', .65);
    paint(grid, null, country ? '#79b7df22' : '#9bdcff1c', .65);
    const divisions = country && window.divisions[country.key];
    if (divisions) {
      for (const area of divisions) {
        const group = country.regions?.find(r => r.name === area.properties.name);
        paint(area, group?.color || (country.upcoming ? '#846436' : '#12657a'),
          group?.color || (country.upcoming ? '#ffe498' : '#9ae5e0b0'), group ? 1.1 : .83);
      }
    } else {
      for (const feature of countries.features) {
        const trip = coverage.get(feature.id);
        if (!trip || (country && trip !== country)) continue;
        const group = regions.find(r => r.id === feature.id);
        paint(feature, group?.color || (trip.upcoming ? '#ffc34cbb' : '#0bdac17d'),
          group?.color || (trip.upcoming ? '#ffdf89' : '#66fff0'), .95);
      }
    }
    // A minimum-size dot keeps both small regions visible at globe scale.
    if (!country) {
      for (const region of regions.slice(0, 2)) {
        if (atlas.geoDistance(center, region.point) >= 1.54) continue;
        const [x, y] = globe(region.point);
        ctx.fillStyle = region.color;
        ctx.beginPath();
        ctx.arc(x, y, 2.6, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    if (!realistic && !moving && (!country || magnification < 3)) shadeTerrain();
    if (!country) {
      if (!realistic) {
        const shade = ctx.createRadialGradient(cx-radius*.18, cy-radius*.28, 0, cx, cy, radius);
        shade.addColorStop(0, '#507fc33d');
        shade.addColorStop(.86, '#02082080');
        shade.addColorStop(.97, '#1860b855');
        shade.addColorStop(1, '#7fdfff');
        ctx.fillStyle = shade;
        ctx.fillRect(0, 0, width, height);
      }
    } else if (example) {
      ctx.setLineDash([5, 5]);
      paint({type: 'LineString', coordinates: places.filter(p => p !== home).map(p => p.point)}, null, '#ffce92', 2);
    }
    ctx.restore();
    positionMarkers();
  }

  function positionMarkers() {
    const seen = [];
    const buttons = [...markers.children];
    buttons.sort((a, b) => Number(b.classList.contains('active')) - Number(a.classList.contains('active')));
    for (const button of buttons) {
      const item = places[button.dataset.index];
      const [x, y] = projection(item.point);
      button.hidden = (!country && atlas.geoDistance(center, item.point) > 1.48) ||
        x < 5 || x > available - 5 || y < 7 || y > height - 7;
      if (button.hidden) continue;
      button.style.left = x + 'px';
      button.style.top = y + 'px';
      const label = button.firstChild;
      button.classList.toggle('under', !country && y < 48);
      button.classList.toggle('offset', !country && (item.key === 'kr' || item.key === 'us'));
      label.style.translate = '';
      label.hidden = false;
      const half = label.offsetWidth / 2;
      const offset = country && item.side === 'right' ? half + 13 :
        country && item.side === 'left' ? -half - 13 : 0;
      const shift = clamp(x + offset, half + 2, width - half - 2) - x - offset;
      label.style.translate = shift + 'px 0';
      if (!country) {
        const ly = y + (button.classList.contains('offset') ? 30 : -30);
        label.hidden = item !== home && seen.some(([px, py, pw]) => Math.abs(x - px) < pw + half + 4 && Math.abs(ly - py) < 29);
        if (!label.hidden) seen.push([x, ly, half]);
      }
    }
  }

  function highlight(item) {
    active = item;
    for (const b of markers.children) {
      b.classList.toggle('active', places[b.dataset.index] === item);
    }
    positionMarkers();
  }

  function resize() {
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    ratio = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    ctx.scale(ratio, ratio);
    ctx.lineJoin = 'round';
    const sidebar = document.querySelector('.sidebar');
    const narrow = matchMedia('(max-width: 800px)').matches;
    available = narrow ? width : sidebar.getBoundingClientRect().left;
    const intro = document.querySelector('#intro');
    const left = country || narrow ? 0 : (width > 1120 ? intro.getBoundingClientRect().right : 60);
    cx = (available + left) / 2;
    const top = !country && !narrow && width <= 1120 ? 110 : 0;
    cy = (height + top) / 2 - (narrow || country ? 0 : 8);
    globe.translate([cx, cy]);
    baseScale = country ? Math.min(available * .94, height * 1.04) / (country.span * rad) :
      Math.min((available - left) * .475, (height - top) * .442);
    setZoom(magnification, false);
    draw();
  }

  function setZoom(value, paint = true, anchor = [cx, cy]) {
    const max = country ? (country.key === 'cn' ? 240 : 25) : 5;
    const next = clamp(value, .55, max);
    if (country) {
      const factor = next / magnification;
      offset = offset.map((v,i) => {
        const d = anchor[i] - [cx,cy][i];
        return clamp(d + (v - d) * factor, -baseScale*next*3, baseScale*next*3);
      });
      flat.translate([cx+offset[0],cy+offset[1]]).center(country.center)
        .scale(baseScale*next).clipExtent([[0,0],[width,height]]);
      zoom.hidden = !(country.key === 'jp' && example);
      zoom.textContent = next !== 1 || offset.some(Boolean) ? 'Show country' : 'Zoom to route';
    } else {
      globeZoom = next;
      radius = baseScale * next;
      globe.scale(radius);
    }
    magnification = next;
    level.value = Math.round(next * 100) + '%';
    plus.disabled = next >= max;
    minus.disabled = next <= .55;
    if (paint) {
      names.hidden = true;
      draw(true);
      clearTimeout(settle);
      settle = setTimeout(() => draw(), 120);
    }
  }

  function resetCountry() {
    offset = [0,0];
    setZoom(1);
  }

  function focus(item) {
    if (!country) return;
    offset = [0,0];
    setZoom(country.span / (item.span || 13), false);
    const point = flat(item.point);
    offset = [cx - point[0], cy - point[1]];
    setZoom(magnification);
  }

  function show(trip, sample = false) {
    cancelAnimationFrame(frame);
    frame = null;
    if (country && !trip && (atlas.geoDistance(center, country.point) > 1.45 ||
        Math.abs(globe(country.point)[1] - cy) > height * .45 ||
        Math.abs(globe(country.point)[0] - cx) > available * .45)) center = country.point;
    country = trip;
    example = sample;
    names.hidden = true;
    offset = [0,0];
    magnification = country ? 1 : globeZoom;
    places = country ? [...(sample ? country.example : country.regions || [])] : [...trips];
    if (!country || country.key === 'us') places.push(home);
    if (country) loadRegions(country.key);
    canvas.tabIndex = 0;
    canvas.className = '';
    canvas.setAttribute('aria-label', country ? trip.name + ' itinerary map' :
      'Drag or use arrow keys to rotate the globe. Use plus or minus to zoom. Choose a country on the globe or under All destinations.');
    markers.replaceChildren(...places.map((place, i) => {
      const button = document.createElement('button');
      button.className = 'marker ' + (place.side || '');
      if (place === home) button.classList.add('home');
      if (place.upcoming) button.classList.add('upcoming');
      if (place.color) {
        button.classList.add('is-region');
        button.style.setProperty('--color',place.color);
      }
      button.dataset.index = i;
      button.innerHTML = '<span>' + place.name + '</span>';
      button.setAttribute('aria-label', place.name);
      button.onpointerenter = event => {
        if (!drag && event.pointerType === 'mouse' && place !== home) preview(place);
      };
      button.onfocus = () => { if (place !== home) preview(place); };
      return button;
    }));
    resize();
  }

  function rotateTo(target) {
    cancelAnimationFrame(frame);
    const start = performance.now(), from = center;
    const delta = ((target[0] - from[0] + 540) % 360) - 180;
    function tick(now) {
      const t = Math.min(1, (now - start) / 640);
      const k = t * t * (3 - 2 * t);
      center = [from[0] + delta * k, from[1] + (target[1] - from[1]) * k];
      if (t === 1) center = target;
      draw(t < 1);
      frame = t < 1 ? requestAnimationFrame(tick) : null;
    }
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) tick(start + 650);
    else frame = requestAnimationFrame(tick);
  }

  function hit(event) {
    const box = canvas.getBoundingClientRect();
    const x = event.clientX - box.left, y = event.clientY - box.top;
    if (Math.hypot(x - cx, y - cy) > radius) return;
    const point = globe.invert([x, y]);
    const match = visited.find(f => atlas.geoContains(f, point));
    return match && coverage.get(match.id);
  }

  plus.onclick = () => setZoom(magnification * 1.25);
  minus.onclick = () => setZoom(magnification / 1.25);
  map.addEventListener('wheel', event => {
    event.preventDefault();
    const dy = event.deltaY * (event.deltaMode === 1 ? 16 : 1);
    const box = canvas.getBoundingClientRect();
    setZoom(magnification * Math.exp(-clamp(dy, -200, 200) * (event.ctrlKey ? .008 : .0016)), true,
      [event.clientX - box.left, event.clientY - box.top]);
  }, {passive: false});

  const pointers = new Map();
  let suppressClick = false;
  function distance() {
    const [a, b] = pointers.values();
    return Math.max(1, Math.hypot(b.clientX - a.clientX, b.clientY - a.clientY));
  }
  map.addEventListener('pointerdown', event => {
    if (event.button !== 0 || pointers.size >= 2) return;
    cancelAnimationFrame(frame);
    frame = null;
    pointers.set(event.pointerId, event);
    event.target.setPointerCapture(event.pointerId);
    if (pointers.size === 2) {
      drag = {distance: distance(), scale: magnification};
      suppressClick = true;
    } else {
      drag = {x: event.clientX, y: event.clientY, center, offset};
      suppressClick = false;
    }
  });
  map.addEventListener('pointermove', event => {
    if (!drag) {
      if (country) {
        if (event.pointerType === 'mouse') inspectArea(event);
        return;
      }
      if (event.target !== canvas || frame || event.pointerType !== 'mouse') return;
      const found = hit(event);
      canvas.classList.toggle('target', Boolean(found));
      if (found && found !== active) preview(found);
      return;
    }
    if (!pointers.has(event.pointerId)) return;
    pointers.set(event.pointerId, event);
    if (pointers.size === 2) {
      const [a,b] = pointers.values(), rect = canvas.getBoundingClientRect();
      setZoom(drag.scale * distance() / drag.distance,true,[(a.clientX+b.clientX)/2-rect.left,(a.clientY+b.clientY)/2-rect.top]);
      return;
    }
    const dx = event.clientX - drag.x, dy = event.clientY - drag.y;
    if (!suppressClick && Math.hypot(dx, dy) < 4) return;
    suppressClick = true;
    canvas.className = 'dragging';
    if (country) {
      offset = [drag.offset[0]+dx, drag.offset[1]+dy];
      setZoom(magnification);
      return;
    }
    center = [((drag.center[0] - dx * 75 / radius) % 360 + 540) % 360 - 180,
      clamp(drag.center[1] + dy * 75 / radius, -89, 89)];
    if (!frame) frame = requestAnimationFrame(() => { frame = null; draw(true); });
  });
  function endDrag(event) {
    if (!pointers.delete(event.pointerId)) return;
    if (pointers.size) {
      const [remaining] = pointers.values();
      drag = {x: remaining.clientX, y: remaining.clientY, center, offset};
      return;
    }
    drag = null;
    cancelAnimationFrame(frame);
    frame = null;
    canvas.className = '';
    if (suppressClick) draw();
  }
  map.addEventListener('pointerup', endDrag);
  map.addEventListener('pointercancel', endDrag);
  function inspectArea(event) {
    const box = canvas.getBoundingClientRect();
    const x = event.clientX-box.left, y = event.clientY-box.top;
    const point = flat.invert([x,y]);
    const hit = window.divisions[country.key]?.find(area => atlas.geoContains(area,point));
    names.hidden = !hit || event.target !== canvas;
    if (names.hidden) return;
    names.textContent = hit.properties.name;
    names.style.left = Math.min(width-names.offsetWidth-4,x+14)+'px';
    names.style.top = (y > 48 ? y-42 : y+13)+'px';
  }
  map.addEventListener('pointerleave', () => { names.hidden = true; });
  map.addEventListener('click', event => {
    if (suppressClick && event.detail) { suppressClick = false; return; }
    const marker = event.target.closest('.marker');
    const place = marker ? places[marker.dataset.index] : !country && hit(event);
    if (place === home) {
      if (country) focus(home);
      else location.hash = 'us';
    } else if (place) select(place);
    else if (country) inspectArea(event);
  });
  canvas.addEventListener('keydown', event => {
    if (['=', '+', '-', '0'].includes(event.key)) {
      event.preventDefault();
      setZoom(event.key === '0' ? 1 : magnification * (event.key === '-' ? .8 : 1.25));
      return;
    }
    const step = {ArrowLeft: [-20, 0], ArrowRight: [20, 0], ArrowUp: [0, 15], ArrowDown: [0, -15]}[event.key];
    if (!step || country) return;
    event.preventDefault();
    if (country) {
      offset = [offset[0]-step[0]*3,offset[1]+step[1]*3];
      setZoom(magnification);
      return;
    }
    rotateTo([((center[0] + step[0] + 540) % 360) - 180, Math.min(85, Math.max(-85, center[1] + step[1]))]);
  });
  document.querySelector('#reset-view').onclick = () => { if (country) resetCountry(); else { preview(trips[0]); setZoom(1, false); rotateTo(initial); } };
  new ResizeObserver(resize).observe(canvas);
  return { show, highlight, rotateTo, focus, resetCountry };
}
