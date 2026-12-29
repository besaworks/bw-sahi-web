// Yükleme ekranının fitili. Oyun yüklenirken sayfa donduğu için ayrı iş
// parçacığında çizilir; eski tarayıcıda sayfanın içinde çalışır. Halatın
// çizimi lib/ui/splash_cover.dart ile aynıdır.
if (self.importScripts) {
  importScripts('fuse_path.js');
  self.onmessage = (event) => self.fuseMessage(event.data);
}

self.fuseDone = () => self.postMessage('done');

self.fuseMessage = (() => {
  let pen, limit = 0.2, burn = 0, ending = false, before = 0;
  const last = self.FUSE.length / 2 - 1;

  const chance = (i) => {
    const v = Math.sin(i * 127.1 + 11.7) * 43758.5453;
    return v - Math.floor(v);
  };
  const at = (along) => {
    const i = Math.min(Math.floor(along), last - 1), f = along - i, p = self.FUSE;
    return [p[i * 2] * (1 - f) + p[i * 2 + 2] * f, p[i * 2 + 1] * (1 - f) + p[i * 2 + 3] * f];
  };
  const stroke = (from, to, color, width, dx = 0, dy = 0) => {
    const line = (x, y) => pen.lineTo(x + dx, y + dy);
    pen.beginPath();
    line(...at(from));
    for (let i = Math.floor(from) + 1; i < to; i++) line(self.FUSE[i * 2], self.FUSE[i * 2 + 1]);
    line(...at(to));
    pen.strokeStyle = color;
    pen.lineWidth = width;
    pen.stroke();
  };
  const glow = ([x, y], radius, color, power) => {
    const shade = pen.createRadialGradient(x, y, 0, x, y, radius);
    shade.addColorStop(0, `rgba(${color},${power})`);
    shade.addColorStop(0.5, `rgba(${color},${power / 4})`);
    shade.addColorStop(1, `rgba(${color},0)`);
    pen.fillStyle = shade;
    pen.fillRect(x - radius, y - radius, radius * 2, radius * 2);
  };

  const rope = (tip) => {
    if (tip > 0) stroke(0, tip, 'rgba(0,0,0,.5)', 6);
    for (let k = 0; k < 14 && tip - k > 0; k++) {
      stroke(Math.max(0, tip - k - 1), tip - k, `rgba(255,71,8,${0.8 * (1 - k / 14) ** 3})`, 4);
    }
    if (tip >= last) return;
    stroke(tip, last, 'rgba(0,0,0,.35)', 7.5, 0, 4);
    stroke(tip, last, '#331C0D', 7.5);
    stroke(tip, last, '#CC9957', 5.5);
    stroke(tip, last, 'rgba(250,212,143,.7)', 1.6, -0.6, -1.2);
    pen.beginPath();
    // Örgü halata sabittir; uç yandıkça kaymaz.
    for (let k = Math.ceil((tip + 0.5) / 0.9); k * 0.9 < last - 0.5; k++) {
      const i = k * 0.9;
      const [x, y] = at(i), [ax, ay] = at(i - 0.5), [bx, by] = at(i + 0.5);
      const far = Math.hypot(bx - ax, by - ay) / 1.9, u = (bx - ax) / far, v = (by - ay) / far;
      pen.moveTo(x - u + v * 1.3, y - v - u * 1.3);
      pen.lineTo(x + u - v * 1.3, y + v + u * 1.3);
    }
    pen.strokeStyle = '#6B401C';
    pen.lineWidth = 1.1;
    pen.stroke();
  };
  const sparks = (tip, t) => {
    const flicker = 0.85 + 0.15 * Math.sin(t * 47) + 0.1 * Math.sin(t * 83);
    pen.globalCompositeOperation = 'lighter';
    glow(tip, 95, '255,107,20', 0.45 * flicker);
    glow(tip, 30, '255,191,77', 0.85 * flicker);
    glow(tip, 11, '255,255,217', Math.min(1, flicker));
    pen.lineWidth = 1.2;
    for (let i = 0; i < 26; i++) {
      const turns = t / 0.42 + i / 26, age = turns % 1, seed = i + Math.floor(turns) * 31;
      const angle = -Math.PI * (1.15 * chance(seed) - 0.075), speed = 30 + 170 * chance(seed + 0.5);
      const s = age * 0.42, vx = Math.cos(angle) * 0.8 * speed, vy = Math.sin(angle) * speed;
      const x = tip[0] + vx * s, y = tip[1] + vy * s + 190 * s * s;
      pen.beginPath();
      pen.moveTo(x, y);
      pen.lineTo(x - vx * 0.03, y - (vy + 380 * s) * 0.03);
      pen.strokeStyle = `rgba(255,200,80,${1 - age})`;
      pen.stroke();
    }
    pen.globalCompositeOperation = 'source-over';
  };

  const draw = (now) => {
    const dt = Math.min(0.1, (now - before) / 1000);
    before = now;
    // Yükleme hızlıysa hızlanır, yavaşsa sınıra yaklaştıkça yavaşlar.
    burn = ending ? Math.min(1, burn + 2 * dt) : burn + (limit - burn) * (1 - Math.exp(-0.8 * dt));
    pen.save();
    pen.setTransform(1, 0, 0, 1, 0, 0);
    pen.clearRect(0, 0, pen.canvas.width, pen.canvas.height);
    pen.restore();
    rope(burn * last);
    if (burn < 1) {
      sparks(at(burn * last), now / 1000);
      requestAnimationFrame(draw);
    } else {
      self.fuseDone();
    }
  };

  return (message) => {
    if (message.canvas) {
      const { canvas, zoom, left, top } = message;
      pen = canvas.getContext('2d');
      pen.setTransform(zoom, 0, 0, zoom, -left * zoom, -top * zoom);
      pen.lineCap = pen.lineJoin = 'round';
      requestAnimationFrame((now) => draw((before = now)));
    }
    limit = message.limit ?? limit;
    ending ||= message.ending ?? false;
  };
})();
