(function () {
  'use strict';

  var PARTICLE_COUNT = 300;
  var CONNECTION_DISTANCE = 8;
  var MOUSE_RADIUS = 12;
  var MOUSE_FORCE = 0.4;
  var PARALLAX_STRENGTH = 0.0004;
  var FLOAT_AMPLITUDE = 0.15;
  var FLOAT_SPEED = 0.0008;
  var DRIFT_SPEED = 0.00015;
  var ROTATION_SPEED = 0.00005;

  var themeColors = {
    dark: {
      particle: new THREE.Color(0x14b8a6),
      connection: new THREE.Color(0x14b8a6),
      connectionOpacity: 0.12,
      particleOpacity: 0.7
    },
    light: {
      particle: new THREE.Color(0x0d9488),
      connection: new THREE.Color(0x0d9488),
      connectionOpacity: 0.08,
      particleOpacity: 0.5
    }
  };

  function getTheme() {
    return document.documentElement.getAttribute('data-theme') || 'dark';
  }

  function getColors() {
    return themeColors[getTheme()] || themeColors.dark;
  }

  function supportsWebGL() {
    try {
      var canvas = document.createElement('canvas');
      return !!(
        window.WebGLRenderingContext &&
        (canvas.getContext('webgl') || canvas.getContext('experimental-webgl'))
      );
    } catch (e) {
      return false;
    }
  }

  function init() {
    var canvas = document.getElementById('hero-canvas');
    if (!canvas || !supportsWebGL()) return;

    var prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (prefersReducedMotion.matches) return;

    var renderer = new THREE.WebGLRenderer({
      canvas: canvas,
      alpha: true,
      antialias: true
    });
    renderer.setClearColor(0x000000, 0);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

    var scene = new THREE.Scene();
    var camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 100);
    camera.position.z = 50;

    function updateSize() {
      var w = window.innerWidth;
      var h = window.innerHeight;
      renderer.setSize(w, h);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    }
    updateSize();

    var positions = new Float32Array(PARTICLE_COUNT * 3);
    var basePositions = new Float32Array(PARTICLE_COUNT * 3);
    var sizes = new Float32Array(PARTICLE_COUNT);
    var spread = 60;

    for (var i = 0; i < PARTICLE_COUNT; i++) {
      var x = (Math.random() - 0.5) * spread;
      var y = (Math.random() - 0.5) * spread * 0.7;
      var z = (Math.random() - 0.5) * spread * 0.5;

      positions[i * 3] = x;
      positions[i * 3 + 1] = y;
      positions[i * 3 + 2] = z;
      basePositions[i * 3] = x;
      basePositions[i * 3 + 1] = y;
      basePositions[i * 3 + 2] = z;

      sizes[i] = Math.random() * 1.5 + 0.5;
    }

    var particleGeometry = new THREE.BufferGeometry();
    particleGeometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    particleGeometry.setAttribute('size', new THREE.BufferAttribute(sizes, 1));

    var currentColors = getColors();

    var particleMaterial = new THREE.PointsMaterial({
      color: currentColors.particle,
      size: 0.18,
      sizeAttenuation: true,
      transparent: true,
      opacity: currentColors.particleOpacity,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });

    var points = new THREE.Points(particleGeometry, particleMaterial);
    scene.add(points);

    var maxConnections = PARTICLE_COUNT * 12;
    var linePositions = new Float32Array(maxConnections * 3);
    var lineColors = new Float32Array(maxConnections * 3);

    var lineGeometry = new THREE.BufferGeometry();
    lineGeometry.setAttribute('position', new THREE.BufferAttribute(linePositions, 3));
    lineGeometry.setAttribute('color', new THREE.BufferAttribute(lineColors, 3));

    var lineMaterial = new THREE.LineBasicMaterial({
      vertexColors: true,
      transparent: true,
      opacity: currentColors.connectionOpacity,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });

    var lines = new THREE.LineSegments(lineGeometry, lineMaterial);
    scene.add(lines);

    var mouse = { x: 0, y: 0, nx: 0, ny: 0 };
    var targetParallax = { x: 0, y: 0 };
    var currentParallax = { x: 0, y: 0 };

    window.addEventListener('mousemove', function (e) {
      mouse.x = e.clientX;
      mouse.y = e.clientY;
      mouse.nx = (e.clientX / window.innerWidth) * 2 - 1;
      mouse.ny = -(e.clientY / window.innerHeight) * 2 + 1;
      targetParallax.x = mouse.nx * PARALLAX_STRENGTH * window.innerWidth;
      targetParallax.y = mouse.ny * PARALLAX_STRENGTH * window.innerHeight;
    });

    window.addEventListener('resize', updateSize);

    var visible = true;
    var animationId = null;

    function onVisibilityChange() {
      visible = !document.hidden;
      if (visible && !animationId) {
        lastTime = performance.now();
        animate();
      }
    }
    document.addEventListener('visibilitychange', onVisibilityChange);

    var themeObserver = new MutationObserver(function () {
      var c = getColors();
      particleMaterial.color.copy(c.particle);
      particleMaterial.opacity = c.particleOpacity;
      lineMaterial.opacity = c.connectionOpacity;
    });
    themeObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-theme']
    });

    prefersReducedMotion.addEventListener('change', function (e) {
      if (e.matches) {
        if (animationId) {
          cancelAnimationFrame(animationId);
          animationId = null;
        }
      }
    });

    function updateThemeColors() {
      var c = getColors();
      particleMaterial.color.copy(c.particle);
      particleMaterial.opacity = c.particleOpacity;
      lineMaterial.opacity = c.connectionOpacity;
    }

    var lastTime = performance.now();

    function animate() {
      if (!visible) {
        animationId = null;
        return;
      }
      animationId = requestAnimationFrame(animate);

      var now = performance.now();
      var delta = Math.min(now - lastTime, 50);
      lastTime = now;
      var timeFactor = delta * 0.001;

      var posAttr = particleGeometry.getAttribute('position');
      var posArr = posAttr.array;

      var mouseWorldX = mouse.nx * spread * 0.5;
      var mouseWorldY = mouse.ny * spread * 0.35;

      for (var i = 0; i < PARTICLE_COUNT; i++) {
        var i3 = i * 3;
        var bx = basePositions[i3];
        var by = basePositions[i3 + 1];
        var bz = basePositions[i3 + 2];

        var floatOffset = Math.sin(now * FLOAT_SPEED + i * 1.7) * FLOAT_AMPLITUDE;
        var floatOffsetY = Math.cos(now * FLOAT_SPEED * 0.7 + i * 2.3) * FLOAT_AMPLITUDE * 0.6;

        var targetX = bx + floatOffset;
        var targetY = by + floatOffsetY;
        var targetZ = bz + Math.sin(now * FLOAT_SPEED * 0.5 + i * 0.9) * FLOAT_AMPLITUDE * 0.3;

        var dx = posArr[i3] - mouseWorldX;
        var dy = posArr[i3 + 1] - mouseWorldY;
        var distSq = dx * dx + dy * dy;
        var rr = MOUSE_RADIUS * MOUSE_RADIUS;

        if (distSq < rr && distSq > 0.01) {
          var dist = Math.sqrt(distSq);
          var force = (1 - dist / MOUSE_RADIUS) * MOUSE_FORCE;
          posArr[i3] += (dx / dist) * force;
          posArr[i3 + 1] += (dy / dist) * force;
        }

        posArr[i3] += (targetX - posArr[i3]) * 0.02;
        posArr[i3 + 1] += (targetY - posArr[i3 + 1]) * 0.02;
        posArr[i3 + 2] += (targetZ - posArr[i3 + 2]) * 0.02;
      }
      posAttr.needsUpdate = true;

      currentParallax.x += (targetParallax.x - currentParallax.x) * 0.03;
      currentParallax.y += (targetParallax.y - currentParallax.y) * 0.03;

      var groupRotY = now * DRIFT_SPEED;
      var groupRotX = now * ROTATION_SPEED;

      points.rotation.y = groupRotY + currentParallax.x * 0.5;
      points.rotation.x = groupRotX + currentParallax.y * 0.3;

      lines.rotation.y = groupRotY + currentParallax.x * 0.5;
      lines.rotation.x = groupRotX + currentParallax.y * 0.3;

      var colors = getColors();
      var cR = colors.connection.r;
      var cG = colors.connection.g;
      var cB = colors.connection.b;

      var linePosAttr = lineGeometry.getAttribute('position');
      var lineColAttr = lineGeometry.getAttribute('color');
      var linePosArr = linePosAttr.array;
      var lineColArr = lineColAttr.array;
      var lineIndex = 0;

      var threshold = CONNECTION_DISTANCE * CONNECTION_DISTANCE;

      for (var i = 0; i < PARTICLE_COUNT; i++) {
        if (lineIndex >= maxConnections - 1) break;
        var ix = i * 3;
        var ax = posArr[ix];
        var ay = posArr[ix + 1];
        var az = posArr[ix + 2];

        for (var j = i + 1; j < PARTICLE_COUNT; j++) {
          if (lineIndex >= maxConnections - 1) break;
          var jx = j * 3;
          var ddx = ax - posArr[jx];
          var ddy = ay - posArr[jx + 1];
          var ddz = az - posArr[jx + 2];
          var dSq = ddx * ddx + ddy * ddy + ddz * ddz;

          if (dSq < threshold) {
            var alpha = 1 - Math.sqrt(dSq) / CONNECTION_DISTANCE;
            alpha *= alpha;

            var li = lineIndex * 3;

            linePosArr[li] = ax;
            linePosArr[li + 1] = ay;
            linePosArr[li + 2] = az;
            linePosArr[li + 3] = posArr[jx];
            linePosArr[li + 4] = posArr[jx + 1];
            linePosArr[li + 5] = posArr[jx + 2];

            lineColArr[li] = cR * alpha;
            lineColArr[li + 1] = cG * alpha;
            lineColArr[li + 2] = cB * alpha;
            lineColArr[li + 3] = cR * alpha;
            lineColArr[li + 4] = cG * alpha;
            lineColArr[li + 5] = cB * alpha;

            lineIndex++;
          }
        }
      }

      for (var k = lineIndex * 3; k < maxConnections * 3; k++) {
        linePosArr[k] = 0;
        lineColArr[k] = 0;
      }

      linePosAttr.needsUpdate = true;
      lineColAttr.needsUpdate = true;
      lineGeometry.setDrawRange(0, lineIndex * 2);

      renderer.render(scene, camera);
    }

    animate();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
