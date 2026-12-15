'use strict';
// Drawing tools in local scene coordinates. The wreck shares the exact geometry of 5-2.
function brushes(c) {
  c.lineCap = c.lineJoin = 'round';
  let seed = 846;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const draw = (p, f, s, w) => {
    if (f) {
      c.fillStyle = f;
      c.fill(p);
    }
    if (s) {
      c.strokeStyle = s;
      c.lineWidth = w;
      c.stroke(p);
    }
  };
  const path = (p, ...args) => draw(new Path2D(p), ...args);
  const line = (p, s, w) => path(p, null, s, w);
  const rect = (x, y, w, h, r, ...args) => {
    let p = new Path2D();
    p.roundRect(x, y, w, h, r);
    draw(p, ...args);
  };
  const oval = (x, y, a, b, ...args) => {
    let p = new Path2D();
    p.ellipse(x, y, a, b, 0, 0, 7);
    draw(p, ...args);
  };
  const dot = (x, y, r, ...args) => oval(x, y, r, r, ...args);
  const at = (x, y, a, z, fn) => {
    c.save();
    c.translate(x, y);
    c.rotate(a);
    c.scale(z, z);
    fn();
    c.restore();
  };
  const shade = (g, col) => {
    col.forEach((v, i) => g.addColorStop(i / (col.length - 1), v));
    return g;
  };
  const vert = (a, b, ...col) => shade(c.createLinearGradient(0, a, 0, b), col);
  const light = (x, y, r, hue) =>
    dot(x, y, r, shade(c.createRadialGradient(x, y, 0, x, y, r), [hue + 'b8', hue + '3d', hue + '00']));
  const glint = (x, y, s) =>
    at(x, y, 0, s, () => path('M0 -12 Q1 -1 8 0 Q1 1 0 12 Q-1 1 -8 0 Q-1 -1 0 -12', '#fffbe1'));
  const bubble = (x, y, r) => {
    dot(x, y, r, '#62fdf72b', '#adffffa6', 1.45);
    dot(x - r * 0.31, y - r * 0.36, r * 0.23, '#d7ffff');
  };
  const rope = (p) => {
    line(p, '#3b3042', 6);
    line(p, '#c48f58', 3.3);
    c.setLineDash([3, 5]);
    line(p, '#ffe0a2', 2);
    c.setLineDash([]);
  };
  function fish(x, y, s, tint) {
    at(x, y, 0, s, () => {
      path('M-13 0 Q-1 -13 14 0 Q0 13 -13 0 M-11 0 L-21 -7 Q-18 0 -21 7 Z', tint);
      dot(8, -1, 1.3, '#cef7edba');
    });
  }
  function frond(x, y, a, h, color) {
    at(x, y, a, h / 100, () => path('M0 0 Q-21 -32 -11 -62 Q-6 -81 -14 -106 Q6 -93 3 -60 Q0 -42 10 0Z', color));
  }
  function fan(x, y, h, color) {
    for (let i = -2; i <= 2; i++) frond(x, y, i * 0.34, h * (0.43 + 0.58 * rand()), color);
  }

  const text = (v, x, y, s, col = '#fff') => {
    c.font = '900 ' + s + 'px ui-rounded,system-ui,sans-serif';
    c.fillStyle = col;
    c.textAlign = 'center';
    c.fillText(v, x, y);
  };
  return {
    at,
    draw,
    dot,
    path,
    line,
    shade,
    rect,
    oval,
    vert,
    light,
    rope,
    glint,
    bubble,
    frond,
    fan,
    fish,
    rand,
    text,
  };
}
function ocean(c, t) {
  const { at, rect, oval, dot, light, vert, rand, fish, fan, bubble } = brushes(c);
  // Water, sunlight and distant reef
  rect(0, 0, 960, 560, 0, vert(0, 510, '#1ccbd4', '#087da3', '#125083', '#103664', '#101e4c'));
  light(323, -34, 423, '#9bffec');
  for (let i = 0; i < 15; i++)
    at(rand() * 1220, -8, 0.29 + rand() * 0.18, 1, () => {
      rect(0, 0, rand() * 86, 570, 0, vert(0, 530, '#c8fff92e', '#b9ffff00'));
    });
  for (let i = 0; i < 35; i++) oval(rand() * 960, rand() * 14, 8 + rand() * 74, rand() * 4, '#c8fff947');
  for (let i = 0; i < 135; i++) dot(rand() * 960, rand() * 454, 0.6 + rand() * 1.8, '#cefbea57');
  for (let i = 0; i < 2; i++) {
    const y = 347 + 58 * i;
    for (let j = 0; j < 20; j++) {
      let x = j * 59 - 65;
      oval(x, y + 100, 51 + rand() * 33, rand() * 142 + 92, i ? '#0c3260' : '#115183');
    }
  }
  for (let i = 0; i < 12; i++)
    fish(7 + rand() * 188 + Math.sin(t * 0.7 + i) * 16, 105 + rand() * 83, 0.47 + 0.5 * rand(), '#0e6387b0');
  for (let i = 0; i < 8; i++) fish(702 + rand() * 218, 68 + rand() * 80, 0.55 + rand() * 0.7, '#15587bbd');
  for (let i = 0; i < 18; i++) fan(rand() * 963, 497, 45 + rand() * 148, '#0b3259');
  for (let i = 0; i < 24; i++)
    bubble(rand() * 960, (45 + rand() * 383 - ((t * 31) % 490) + 490) % 490, 1.6 + rand() * 4.6);
}
function wreck(c, t) {
  const { at, rect, path, line, oval, dot, light, vert, shade, rope, rand, fan, frond, bubble } = brushes(c);
  // Ship silhouette, rigging and the two broken sails
  path(
    'M112 233 Q277 229 327 219 L713 224 L777 182 L856 156 Q862 310 801 402 L797 497 L270 513 Q131 394 112 233Z',
    vert(180, 502, '#405069', '#182c4e', '#142040'),
  );
  path('M93 185 L196 210 L213 201 L276 222 L338 218 L351 257 L123 270Z', '#774454', '#3d2842', 5);
  line('M93 182 Q220 219 322 216', '#da8551', 8);
  path('M696 237 L748 212 L751 187 L854 155 L824 259Z', '#684052', '#3b2740', 5);
  line('M702 232 L749 208 L751 185 L853 153', '#de9157', 7);
  rope('M103 191 Q376 206 480 52 Q643 215 851 153');
  line('M173 207 Q345 251 474 110 M826 203 Q597 238 478 53', '#4e4350', 3);
  path(
    'M461 234 L459 42 L466 57 L474 24 L480 49 L496 30 L500 239Z',
    shade(c.createLinearGradient(458, 0, 500, 0), ['#653946', '#c87d45', '#94503d', '#522c3d']),
    '#422c3d',
    4,
  );
  for (let j = 0; j < 3; j++) line('M461 ' + (62 + j * 5) + 'h35', '#f4bd6d', 4);
  at(485, 94, -0.07, 1, () => {
    path(
      'M-166 2 L-17 1 L-10 110 L-59 101 L-66 83 L-75 100 L-105 91 L-99 69 L-125 88 L-184 81 Q-193 47 -166 2Z',
      vert(0, 105, '#86b8b2', '#528492'),
      '#30657d',
      3,
    );
    line('M-135 4 Q-154 30 -149 73 M-83 2 Q-94 36 -82 75', '#468395', 2);
    path(
      'M12 2 L162 4 Q145 41 187 107 L133 94 L124 77 L112 96 L70 102 L47 85 L52 105 L13 113 Q-4 59 12 2Z',
      vert(0, 119, '#f5d399', '#deb37e', '#b77660'),
      '#764c4a',
      4,
    );
    line('M24 7 Q10 62 26 101 M152 6 Q143 42 167 91', '#ffe1a3', 3);
    path('M100 18 L133 36 L114 66 L98 47Z', '#a6695366');
    at(80, 51, 0, 1, () => {
      dot(0, -17, 6, null, '#9b4c43', 5);
      line('M0 -11 V24 M-10 -5 H10 M-23 6 Q0 41 23 6', '#9b4c43', 6);
      path('M-28 1 L-25 16 L-14 3Z M28 1 L25 16 L14 3Z', '#9b4c43');
    });
    line('M-195 -3 L183 -3', '#422c3d', 14);
    line('M-195 -6 L183 -6', '#b97543', 6);
    for (let i = -164; i <= 154; i += 40) line('M' + i + ' -9v14', '#e8b970', 5);
  });
  path(
    'M485 34 Q515 9 550 27 Q579 42 599 22 L581 48 L596 63 Q573 76 536 60 Q511 48 485 67Z',
    '#9b3546',
    '#773448',
    3,
  );
  path('M485 35 Q515 10 550 28 L548 62 Q514 46 485 65Z', '#f94d46');
  line('M508 49 V27 L524 46 V25', '#fff3bd', 5);
  // A dark hold behind the open swim route
  rect(158, 265, 639, 237, 8, vert(265, 478, '#11233c', '#1d3952', '#17455e', '#105476'));
  for (let i = 0; i < 9; i++) {
    let x = 199 + 71 * i;
    rect(x, 273, 10, 218, 3, '#11253e77');
  }
  for (let j = 0; j < 6; j++) rect(164, 279 + j * 32, 632, 3, 1, '#0f203533');
  for (const x of [251, 425, 600, 719]) {
    dot(x, 351, 26, '#11243a');
    dot(x, 351, 22, '#745259');
    dot(x, 351, 17, vert(334, 371, '#105b79', '#2b92a2'));
    line('M' + (x - 12) + ' 342l7 -5', '#80dde4', 3);
  }
  for (const x of [200, 511, 760]) {
    rect(x - 8, 276, 16, 207, 2, '#192a42');
    line('M' + x + ' 333 l-42 -54 M' + x + ' 333 l42 -54', '#192a42', 9);
  }
  c.save();
  c.globalAlpha = 0.85 + Math.sin(t * 4) * 0.1;
  for (const x of [205, 510, 756]) {
    light(x, 315, 84, '#ffa848');
    light(x, 318, 32, '#ffb439');
  }
  c.restore();
  for (const x of [205, 510, 756])
    at(x, 315, 0, 1, () => {
      line('M0 -36V-7', '#46313b', 4);
      rect(-10, -12, 20, 25, 5, vert(-11, 11, '#ff8219', '#ffffa8', '#ffa630'), '#602e29', 3);
      rect(-3, -8, 6, 16, 3, '#ffffbe');
      path('M-15 -11L-6 -19H6L15 -11Z M-11 10H11L8 16H-8Z', '#432b37');
      rect(-10, -13, 20, 3, 1, '#ffba51');
    });
  for (const x of [140, 780]) {
    let b = x === 140 ? 399 : 481;
    rect(
      x,
      272,
      40,
      b - 272,
      2,
      shade(c.createLinearGradient(x, 0, x + 40, 0), ['#7c3d3b', '#bd6945', '#945039', '#4b2b35']),
      '#392341',
      4,
    );
    for (let y = 301; y < b - 10; y += 65) {
      rect(x - 3, y, 46, 16, 3, '#324251', '#162838', 2);
      dot(x + 5, y + 7, 2.4, '#ce9e5e');
      dot(x + 34, y + 7, 2.4, '#ce9e5e');
    }
    line('M' + (x + 10) + ' 320v30 M' + (x + 28) + ' 336v23', '#814135', 2);
  }
  path('M140 399L140 386L149 397L157 383L162 399L174 395L179 405Z', '#472a39');
  for (let i = 0; i < 17; i++)
    at(140 + i * 40, 240, 0, 1, () => {
      if (G.lvl.grid[6][58 + i] !== 'B') return;
      const split = [4, 5, 6, 13].includes(i);
      rect(0, 0, 40, 40, 3, split ? '#e79a56' : vert(0, 40, '#d79153', '#ae5a37', '#86403b'), '#532639', 2.4);
      rect(2, 2, 36, 5, 1, split ? '#ffde87' : '#ffb568');
      rect(1, 32, 38, 6, 2, '#592e36a1');
      if (split) path('M11 1L25 13L16 22L30 39L9 23L17 14Z', '#67383a');
      else {
        line('M6 17q8 -6 15 -2t14 0M15 27q6 -5 16 -2', '#743a36', 1.8);
        dot(6, 9, 2, '#572e38');
        dot(33, 28, 2, '#572e38');
      }
    });
  for (let x of [141, 452, 782]) {
    rect(x, 232, 44, 54, 5, '#2c4151', '#1c283c', 3);
    rect(x + 2, 235, 40, 6, 2, '#658380');
    for (let i of [9, 35]) for (let y of [249, 275]) dot(x + i, y, 3, '#efb05d');
  }
  if (true) {
    for (let x of [159, 223, 686, 761, 804]) fan(x, 238, 49, '#117b76');
    for (let x of [167, 207, 236, 662, 678, 730, 769, 804]) {
      for (let i = 0; i < 6; i++) dot(x + rand() * 28, 239, rand() * 6 + 3, '#42c898');
      frond(x, 244, 3.1, rand() * 18 + 9, '#20a988');
    }
  }

  if (G.lvl.grid[6][63] === 'B')
    for (let i = 0; i < 6; i++)
      bubble(331 + Math.sin(i + t) * 7, 285 + ((i * 18 + 110 - ((t * 32) % 110)) % 110), 3 + (i % 3));
}
function reef(c) {
  const { at, line, fan, dot, oval, rand } = brushes(c);
  const coral = (x, y, z, cl) =>
    at(x, y, 0, z, () => {
      line(
        'M0 0Q-7 -26 1 -43 T4 -86 M-1 -28Q27 -37 25 -63 M0 -45Q-28 -49 -25 -74 M3 -64Q16 -67 17 -80 M-16 -54L-14 -65 M17 -40Q34 -42 37 -53',
        cl,
        9,
      );
      for (let [x, y] of [
        [4, -86],
        [25, -63],
        [-25, -74],
        [17, -80],
        [-14, -65],
        [37, -53],
      ])
        dot(x, y, 3.5, '#ffb686');
    });
  {
    for (let x of [30, 90, 178, 540, 601, 768, 853, 907, 959]) fan(x, 483, 65 + rand() * 50, '#138b7c');
    for (let x of [36, 139, 554, 751, 886, 945]) fan(x, 487, 40 + rand() * 46, '#32c494');
    coral(52, 482, 0.88, '#ec5a65');
    coral(575, 482, 0.55, '#ee6574');
    coral(894, 485, 0.94, '#ff7564');
    for (let x of [10, 33, 69, 137, 156, 520, 568, 589, 763, 852, 881, 921, 942])
      oval(x, 484, 11 + rand() * 18, 6 + rand() * 13, '#54527b');
    for (let x of [0, 78, 160, 804, 912, 977]) fan(x, 587, 94 + rand() * 51, '#102340');
    for (let x of [0, 70, 921, 960]) fan(x, 575, 90, '#0f4660');
  }
}
function diver(c, x, y, dir, t, outfit) {
  const { at, path, rect, dot, line, bubble } = brushes(c);
  c.save();
  c.translate(x, y);
  c.scale(dir, 1);
  at(0, 0, -0.25 + Math.sin(t * 7) * 0.12, 1, () => {
    path('M-17 0L-34 -11L-33 0L-22 5M-17 4L-35 7L-29 17L-15 9', '#ffb627', '#bf5226', 1.5);
    line('M-7 0L-22 -2M-8 4L-21 8', '#122563', 7);
    rect(-17, -9, 24, 20, 7, outfit.jacket, '#152452', 2);
    rect(-11, -9, 4, 20, 1, outfit.stripe);
    line('M-1 6L12 12L22 11', '#3062b6', 6);
    dot(23, 11, 3.3, '#ffce99');
    dot(9, -5, 12, '#ffc596', '#4a3041', 1.8);
    path('M-3 -5C-6 -23 15 -26 21 -10L28 -9Q30 -5 20 -6Z', outfit.helmet, '#98213d', 1.7);
    dot(9, -15, 2.5, '#fff');
    rect(-3, -5, 17, 3, 1, '#21395c');
    rect(9, -8, 16, 11, 4, '#80e7ff', '#0d2f47', 2.1);
    dot(18, -3, 3.1, '#fff');
    dot(19, -3, 2, '#143247');
    line('M12 -3l3 -3', '#efffff', 1.5);
    line('M12 4q2 3 6 0', '#81362c', 1.3);
  });

  for (let i = 0; i < 3; i++) bubble(-24 - i * 10, -6 - ((i * 11 + t * 24) % 35), 2 + i);
  c.restore();
}

// Scenic layers are shared by the game, map and title.
const PALETTES = [
  ['#34c8ed', '#ffe893', '#4dacc1', '#31878a', '#165760'],
  ['#f56c68', '#ffdc91', '#ba5968', '#854266', '#432f53'],
  ['#10123f', '#7b48ba', '#693ca6', '#402379', '#231649'],
  ['#2787d5', '#affafa', '#669fdf', '#4c7fc0', '#284975'],
  ['#2bdacf', '#065694', '#15889e', '#126794', '#0b3352'],
  ['#112041', '#28628b', '#34628a', '#203d60', '#10223e'],
  ['#6570d0', '#ffcf98', '#a47bb0', '#735890', '#49396a'],
  ['#1a7489', '#95e9db', '#3f9ca8', '#266384', '#143a5e'],
  ['#191747', '#6359b1', '#443e8d', '#242c6d', '#151e46'],
  ['#1eb9ea', '#ffe699', '#369ab4', '#157284', '#113b64'],
  ['#529ce5', '#ffdc84', '#cf8665', '#965a58', '#52344a'],
  ['#0e8387', '#ffef91', '#5eaf84', '#258074', '#094557'],
  ['#f57c62', '#ffe597', '#c66b65', '#784762', '#412949'],
  ['#ed74ac', '#ffe6bc', '#cf689e', '#ad5690', '#582f76'],
  ['#655fe7', '#feb7db', '#adb4ff', '#7979ce', '#5352ae'],
];
const WORLDTOPS = [
  '#9ce941',
  '#f8ae6b',
  '#c4bfff',
  '#ffffff',
  '#ffe495',
  '#5af4fb',
  '#aee958',
  '#74ffe9',
  '#96ccec',
  '#ffa953',
  '#ffce46',
  '#78e548',
  '#ef5741',
  '#fff4d7',
  '#ffffff',
];
WORLDS.forEach(({ theme }, i) => {
  const [a, b, d, e, f] = PALETTES[i];
  THEMES[theme] ??= { sky: [a, b], dirt: e, dirtDark: f, top: WORLDTOPS[i], topDark: d, brick: d, brickLine: f };
});
function landscape(c, w, cam, t, n = 1) {
  const { at, rect, path, line, oval, dot, light, vert, rope, fan, frond, glint, text } = brushes(c);
  const [sky, horizon, far, mid, ink] = PALETTES[w],
    gold = '#ffbd56',
    cream = '#ffecac';
  const repeat = (step, f, fn, shift = 0) => {
    const offset = cam * f + shift;
    for (let i = Math.floor(offset / step) - 1; i <= (offset + VW) / step + 1; i++)
      fn(i * step - offset, i, hash(i * 0.83 + w + 2));
  };
  const cloud = (x, y, s, k) =>
    at(x, y, 0, s, () => {
      path('M-80 17C-107 15 -99 -20 -68 -10C-69 -52 -20 -63 -1 -43C26 -90 81 -44 64 -19C103 -22 107 13 80 17Z', k);
      oval(8, 19, 80, 4, '#ffffff2e');
    });
  if (w === 4) {
    ocean(c, t);
    if (n === 3) {
      rect(0, 0, 960, 560, 0, '#0509317d');
      repeat(160, 0.35, (x, i, h) => {
        light(x, 180 + h * 265, 55, '#00faee');
        dot(x, 180 + h * 265, 5, '#bafffc');
      });
    }
    repeat(960, 1, (x) => at(x, 0, 0, 1, () => reef(c)));
    if (n === 2 && cam > 1170 && cam < 3240)
      at(2180 - cam, 0, 0, 1, () => {
        wreck(c, t);
        reef(c);
      });
    return;
  }
  const interior = [5, 7].includes(w) || (w === 8 && n === 2);
  rect(0, 0, 960, VH, 0, vert(0, 455, sky, n === 2 && !interior ? mid : horizon));
  const night = [2, 8].includes(w) || n === 2;
  if (!interior) {
    if (night)
      for (let i = 0; i < 78; i++) {
        let x = (hash(i) * 960 - ((cam * 0.055) % 960) + 960) % 960,
          y = hash(i + 55) * 310;
        if (i % 11 === 0) glint(x, y, 0.42 + Math.sin(t * 2 + i) * 0.15);
        else dot(x, y, hash(i + 3) * 1.7, '#fffada99');
      }
    const sunX = 744 + Math.sin(cam * 0.0009) * 83;
    light(sunX, 121, 227, night ? '#98caff' : '#fff496');
    dot(sunX, 121, 48, night ? '#e7faff' : '#fff3b9');
    if (w === 2) {
      at(sunX, 123, -0.28, 1, () => {
        dot(0, 0, 65, vert(-65, 65, '#ffb84d', '#e14779', '#8a3487'));
        oval(0, 0, 109, 16, null, cream, 6);
        oval(0, 0, 123, 20, null, '#ffb497', 2);
      });
      repeat(405, 0.12, (x, i, h) => {
        dot(x, 150 + h * 99, 28 + h * 21, vert(100, 300, '#92ffff', '#286ab8', '#5036ac'));
        oval(x - 12, 142 + h * 99, 8, 6, '#33678977');
      });
    } else repeat(369, 0.095, (x, i, h) => cloud(x, 70 + h * 156, h * 0.63 + 0.51, '#fff8e657'), t * 9);
    hills(c, cam, 0.11, 338, 62, far, 0.008, 0.019);
    hills(c, cam, 0.22, 405, 36, mid, 0.011, 0.029);
  }
  if ([0, 3, 6, 9, 11, 12, 14].includes(w)) {
    repeat(625, 0.16, (x, i, h) => {
      at(x + 326, 391, 0, 0.82 + h * 0.28, () => {
        if (w === 6) {
          rect(-148, -120, 296, 135, 6, mid);
          for (const a of [-142, -66, 0, 72, 142])
            at(a, 0, 0, a % 142 ? 0.79 : 1, () => {
              rect(-29, -175, 58, 214, 3, mid, ink, 3);
              rect(-20, -175, 10, 205, 3, '#ffffff25');
              path('M-40 -174L0 -258L40 -174Z', ink);
              line('M0 -250V-291', '#713445', 3);
              path('M0 -291L38 -282L0 -271Z', '#e9494b');
              for (let y = -144; y < -39; y += 46) rect(-6, y, 12, 23, 6, cream);
            });
          return;
        }
        if (w === 14) {
          for (let j = 0; j < 5; j++)
            oval(
              0,
              80,
              265 - j * 12,
              279 - j * 12,
              null,
              ['#ff7388', '#ffbf69', '#fff689', '#69f2ca', '#99bfff'][j],
              13,
            );
          return;
        }
        const hot = w === 0;
        path('M-255 20L-108 -119L-38 -228H31L121 -102L256 47Z', hot ? '#78527a' : far);
        path('M-38 -228L-68 -113L-118 -43L12 -146L29 -85L31 -228Z', hot ? '#a66675' : '#ffffff41');
        path('M-38 -228L-83 -156L-40 -186L-21 -146L8 -184L77 -159L31 -228Z', hot ? '#ff7b37' : '#ecfff7');
        if (hot) {
          line('M-38 -228H30L15 -194L51 -130', '#ffcd48', 6);
          for (let j = 0; j < 5; j++) {
            let v = (t * 0.28 + j / 5) % 1;
            dot(Math.sin(v * 6) * 18, -235 - v * 102, 9 + v * 26, 'rgba(109,67,98,' + (0.65 - v * 0.65) + ')');
          }
          light(0, -232, 69, '#ff893c');
        }
      });
    });
  }
  if (w === 0 || w === 11) {
    repeat(840, 0.32, (x, i, h) =>
      at(x + 98, 173 + h * 81, 0, 0.95, () => {
        path('M-85 314V62L-43 50V0H96V275Z', mid);
        rect(-24, 10, 92, 289, 0, vert(10, 284, '#cdfbde', '#36c6d3'));
        for (let j = 0; j < 12; j++) rect(-17 + hash(j) * 74, (j * 71 + t * 147) % 276, 4, 36, 2, '#e1fff7bb');
        for (let j = 0; j < 9; j++) dot(-62 + j * 22, 5 + Math.sin(j) * 7, 18, '#3e995c');
      }),
    );
  }
  if ([0, 9, 11].includes(w)) {
    if (w === 9) {
      rect(0, 331, 960, 229, 0, vert(331, 510, '#46d8da', '#0c659b'));
      repeat(86, 0.42, (x, i, h) => oval(x, 336 + h * 124, 27, 2, '#dbfff895'), -t * 19);
      repeat(730, 0.25, (x) =>
        at(x + 350, 326 + Math.sin(t * 2) * 4, 0.04 * Math.sin(t), 1, () => {
          path('M-107 -43L-73 1H66L98 -43Z', '#783c41');
          line('M-100 -40H98 M0 -43V-179', '#462946', 7);
          path('M7 -164Q96 -128 82 -60L7 -72Z M-8 -154L-8 -59L-72 -68Z', '#ffde9e');
          line('M11 -143L47 -130M11 -115L66 -95', '#e5634d', 11);
        }),
      );
    }
    repeat(w === 11 ? 218 : 398, 0.57, (x, i, h) =>
      at(x + 39, 495, 0.22 * (h - 0.5), 0.54 + h * 0.41, () => {
        path('M-22 8Q20 -116 -14 -253L5 -267Q36 -144 12 4Z', '#824737', ink, 4);
        for (let j = 0; j < 7; j++) line('M1 ' + (-34 * j - 12) + 'l15 -4', '#ba7841', 5);
        for (let j = -3; j <= 3; j++)
          at(-4, -245, j * 0.76 + 0.04 * Math.sin(t + j), 1, () => {
            path('M0 0Q-51 -91 5 -155Q69 -82 0 0Z', j % 2 ? '#118772' : '#19645b', ink, 3);
            path('M0 0Q-42 -77 5 -155Z', j % 2 ? '#53bc5c' : '#24a576');
          });
        dot(-6, -240, 13, '#763831');
        dot(9, -230, 10, '#b06431');
      }),
    );
    if (w === 11)
      repeat(480, 0.57, (x, i, h) =>
        at(x + 36, 176 + h * 62, 0, 1, () => {
          rect(-59, -39, 118, 78, 4, '#b8613f', ink, 4);
          path('M-82 -39L0 -103L81 -39Z', '#ffd362', ink, 4);
          rect(-22, -17, 44, 55, 14, ink);
          light(0, 1, 67, '#ffbb36');
          rope('M-65 35Q-170 99 -284 0');
        }),
      );
  }
  if (w === 3)
    repeat(137, 0.54, (x, i, h) =>
      at(x, 479, 0, 0.44 + 0.76 * h, () => {
        rect(-7, -75, 14, 81, 3, ink);
        for (let j = 0; j < 3; j++)
          at(0, -40 - j * 51, 0, 1 - j * 0.16, () => {
            path('M-69 0L0 -101L69 0Z', mid);
            path('M-59 -15L0 -106L58 -15L17 -34L-7 -16L-25 -37Z', '#e6fbff');
          });
      }),
    );
  if ([1, 8, 10, 12].includes(w) && !interior) {
    for (let k = 0; k < 2; k++)
      repeat(k ? 137 : 88, k ? 0.41 : 0.22, (x, i, h) => {
        const y = 418 - h * 219 + k * 31;
        rect(x, y, 123, 368, 3, k ? ink : mid);
        rect(x + 5, y - 6, 99, 6, 1, far);
        rect(x + 24, y - 31, 5, 29, 1, mid);
        if (k)
          for (let j = 0; j < 9; j++)
            for (let m = 0; m < 5; m++)
              if (hash(i * 130 + j * 7 + m) > 0.53) rect(x + 11 + 21 * m, y + j * 25 + 15, 10, 14, 2, '#ffc980aa');
      });
    if (w === 10)
      repeat(571, 0.48, (x, i, h) =>
        at(x + 163, 86 + h * 67, 0, 1, () => {
          rect(-12, 0, 24, 370, 0, '#e58828', ink, 4);
          rect(-91, 0, 303, 20, 2, '#ffbd33', ink, 4);
          for (let j = 0; j < 9; j++) line('M-10 ' + j * 38 + 'l20 36', ink, 4);
          line('M-82 1L0 -60L202 1 M156 21V132', ink, 5);
          rect(122, 131, 69, 57, 3, '#c4723e', ink, 4);
          line('M124 132l64 54M124 186l64 -54', '#ffbc66', 6);
        }),
      );
    if (w === 12)
      repeat(
        180,
        0.61,
        (x) =>
          at(x, 344, 0, 1, () => {
            rect(0, 0, 174, 88, 10, '#9b3641', ink, 4);
            rect(0, 56, 174, 7, 0, cream);
            for (let j = 0; j < 4; j++) rect(9 + j * 41, 13, 31, 34, 5, '#ffa358', ink, 4);
          }),
        t * 82,
      );
  }
  if (interior) {
    repeat(243, 0.33, (x, i, h) =>
      at(x, 0, 0, 1, () => {
        rect(0, 0, 243, 560, 0, vert(0, 450, ink, mid, ink), ink, 5);
        rect(17, 58, 209, 264, 31, ink, far, 6);
        if (w === 8) {
          rect(42, 101, 158, 174, 2, '#9a654b', gold, 5);
          rect(50, 108, 142, 160, 1, '#243458');
          text(['👑', '💎', '🦕', '🏺'][Math.abs(i) % 4], 120, 218, 72);
          light(120, 126, 102, '#ffc68f');
        } else if (w === 7) {
          for (let j = 0; j < 3; j++)
            at(59 + j * 64, 296, 0, 1, () => {
              let dye = ['#38f0bc', '#ff78ab', '#43caff'][(j + Math.abs(i)) % 3];
              rect(-22, -210, 44, 215, 19, '#95dce744', '#77c5d3', 4);
              rect(-18, -110 - h * 72, 36, 110 + h * 72, 16, dye);
              light(0, -63, 57, dye);
              for (let k = 0; k < 6; k++) dot(9 * Math.sin(k + t), -8 - ((t * 32 + k * 36) % 104), 3, '#ffffffae');
            });
        } else {
          for (let j = 0; j < 3; j++)
            at(77 + (j % 2) * 92, 141 + j * 56, (j % 2 ? -1 : 1) * t * 0.55, 1, () => {
              for (let r = 0; r < 10; r++) at(0, 0, r * 0.628, 1, () => rect(-7, 34, 14, 17, 2, mid));
              dot(0, 0, 42, mid);
              dot(0, 0, 26, ink);
              dot(0, 0, 10, '#44e3de');
              light(0, 0, 42, '#26c8fa');
            });
        }
        rect(50, 33, 144, 6, 3, '#abfffb');
        rect(38, 360, 167, 12, 5, far);
      }),
    );
  }
  if (w === 13)
    repeat(185, 0.45, (x, i, h) =>
      at(x, 436, 0, 0.58 + 0.48 * h, () => {
        rect(-10, -189, 20, 234, 7, '#fff2c6', ink, 4);
        dot(0, -189, 67, '#fff0c1', mid, 6);
        at(0, -189, t * 0.14, 1, () => {
          for (let j = 0; j < 6; j++)
            at(0, 0, (j * Math.PI) / 3, 1, () =>
              path('M0 0 Q0 -42 10 -64L42 -49 Q7 -27 0 0', i % 2 ? '#ff6194' : '#63d6db'),
            );
        });
        oval(-22, -218, 16, 8, '#ffffffa6');
      }),
    );
  if (w === 14) repeat(256, 0.43, (x, i, h) => cloud(x, 253 + h * 190, 0.75 + h * 0.7, '#ffeaf9'), t * 15);
  if (![9, 14].includes(w) && !interior) hills(c, cam, 0.6, 469, 19, ink, 0.012, 0.024);
  if (!interior) rect(0, 220, 960, 259, 0, vert(220, 479, '#ffe1a400', '#ffefc22b'));
  if (n === 5) rect(0, 0, 960, 480, 0, vert(0, 480, '#33054c62', '#fd6f4011'));
  if ([0, 6, 9, 11].includes(w)) {
    repeat(102, 0.77, (x, i, h) => fan(x, 503, 45 + h * 71, ink));
    repeat(540, 0.55, (x, i, h) =>
      at(x + 30, 88 + h * 51, 0, 0.83, () => {
        rope('M-84 -61Q117 87 330 -70');
        for (let j = 0; j < 7; j++)
          at(
            8 + j * 36,
            -61 + 296 * ((92 + j * 36) / 414) - 305 * ((92 + j * 36) / 414) ** 2,
            0.1 * Math.sin(t + j),
            1,
            () => path('M0 0H25L12 31Z', ['#f75742', '#ffbd42', '#30d0b1'][j % 3]),
          );
      }),
    );
  }
  if (w === 3)
    for (let i = 0; i < 65; i++)
      dot(
        (hash(i) * 960 + Math.sin(t + i) * 23 - ((cam * 0.4) % 960) + 985) % 960,
        (i * 154 + t * 55) % 532,
        1 + (i % 3),
        '#ffffffba',
      );
}

function costume(c, of, t) {
  const { rect, oval, path, line, dot } = brushes(c);
  switch (of.id) {
    case 'polizei':
      rect(-12, -54, 26, 10, 4, '#102859');
      rect(-6, -46, 24, 4, 2, '#0e1731');
      star5(c, 6, -50, 4, 2, 0, '#ffd44a');
      break;
    case 'ritter':
      path('M-12 -51Q-23 -71 -4 -66L3 -56Z', '#d73354');
      rect(-11, -54, 23, 9, 5, '#c7e0f6', '#526086', 2);
      line('M-7 -50v15', '#657293', 4);
      break;
    case 'roboter':
      rect(-13, -55, 27, 21, 5, '#536779', '#2c3457', 2);
      rect(-9, -50, 22, 10, 4, '#243352');
      dot(7, -45, 3, '#77f9fb');
      line('M-5 -54v-7', '#475879', 2);
      dot(-5, -63, 3, '#ff6866');
      break;
    case 'eis':
      rect(-11, -54, 26, 8, 4, '#f1ffff');
      dot(-2, -58, 6, '#ebffff');
      line('M-7 -29L-20 -24', '#f56b5c', 5);
      break;
    case 'lava':
      flame(c, -3, -50, 17, 19, t, 1);
      break;
    case 'forscher':
    case 'taucher':
      rect(0, -46, 17, 10, 4, '#81f1ff77', '#125977', 2);
      break;
    case 'gold':
      path('M-10 -47L-13 -60L-4 -54L1 -64L7 -54L14 -60L12 -47Z', '#ffd82e', '#c17618', 1);
      dot(1, -52, 3, '#ff6344');
      break;
  }
}
function vehicle(c, w, x, y, dir, t, driver) {
  const { at, rect, path, line, oval, dot, light, vert, text } = brushes(c);
  const dark = '#25213e',
    color = [
      '#88d34d',
      '#eb3236',
      '#eaeffc',
      '#f23756',
      '#fdac22',
      '#59dad1',
      '#60d969',
      '#8b59d3',
      '#308fff',
      '#cc7837',
      '#ffc02e',
      '#b17d45',
      '#ee4741',
      '#e69d4c',
      '#ee5e5e',
    ][w];
  at(x, y, 0, 1, () => {
    c.scale(dir, 1);
    const wheel = (x) => {
      dot(x, -9, 11, dark);
      dot(x, -9, 6, '#abb8dc');
      dot(x, -9, 3, '#53607c');
    };
    if (driver) {
      drawNoah(c, 0, -15, { outfit: Store.current().outfit, t, scale: 0.75, power: 'helmet', facing: 1 });
    }
    if ([0, 6].includes(w)) {
      path('M-26 -21L-56 -32L-25 -5Z', color, dark, 2);
      for (let i of [-17, 15]) rect(i, -18, 9, 18, 4, '#40824d', dark, 2);
      if (w === 6)
        at(-11, -17, 0.45 * Math.sin(t * 7), 1, () => path('M0 0L-35 -35L-30 -15L-41 -11Z', '#ffd555', dark, 2));
      oval(0, -16, 30, 13, color, dark, 2);
      oval(2, -11, 19, 6, '#e3ffad');
      line('M19 -17L29 -43', dark, 14);
      line('M19 -17L29 -43', color, 10);
      oval(35, -44, 16, 12, color, dark, 2);
      eye(c, 35, -48, 4);
      if (w === 6) path('M25 -55L22 -68L34 -55Z', '#ffad45');
    } else if (w === 14) {
      line('M-18 -14L-28 -86M18 -14L28 -86', dark, 3);
      oval(0, -111, 39, 43, color, dark, 3);
      oval(0, -111, 22, 43, '#ffd251');
      oval(0, -111, 9, 43, color);
      rect(-20, -24, 40, 23, 7, '#ad6136', dark, 3);
      line('M-22 -21H22', '#ffd65a', 5);
    } else if ([2, 4, 7].includes(w)) {
      dot(0, -29, 24, '#96edff4a', '#dafcff', 3);
      if (w === 4) {
        line('M-13 -47V-60H-2', dark, 6);
        oval(-40, -20, 4, 14, '#5bf6ff');
      } else flame(c, -36, -8, 22, 22, t, 3);
      oval(0, -14, 41, 14, color, dark, 3);
      for (let j of [-19, 0, 19]) dot(j, -14, 4, '#40c4e7', dark, 1.8);
      light(35, -14, 25, '#feff83');
    } else if ([3, 9, 11].includes(w)) {
      if (w === 9) {
        line('M-18 -21V-92', dark, 4);
        path('M-14 -88L-14 -57L21 -57Z', '#fff2c2', dark, 2);
        path('M-20 -90L-45 -81L-20 -73Z', '#e43544');
      }
      if (w === 3) line('M-37 -2H27Q43 -3 43 -16', dark, 5);
      path('M-39 -22H42L29 -6H-27Z', color, dark, 3);
      line('M-37 -22H41', '#ffc977', 5);
    } else {
      if (w === 10) {
        rect(-37, -18, 74, 18, 9, dark);
        line('M13 -27L36 -57L56 -24', dark, 11);
        line('M13 -27L36 -57L56 -24', color, 7);
        path('M47 -29H64L71 -10H52Z', color, dark, 3);
      }
      rect(-35, -29, 70, 21, 7, color, dark, 3);
      if (w === 1 || w === 8) {
        line('M-29 -19H30', '#fff', 4);
        rect(-19, -56, 36, 6, 2, dark);
        rect(-9, -64, 18, 8, 3, Math.floor(t * 5) % 2 ? '#218aff' : '#bdfbff');
        light(0, -60, 24, '#4697ff');
      }
      if (w === 5) {
        for (let j of [-1, 1]) rect(31 * j - 7, -41, 14, 24, 5, '#86b4c9', dark, 2);
      }
      if (w === 12) {
        rect(15, -49, 12, 24, 3, dark);
        rect(10, -53, 22, 8, 3, color, dark, 2);
        dot(20, -60 - ((t * 32) % 25), 6, '#fff9');
      }
      if (w === 13) for (let j = -2; j < 3; j++) dot(j * 13, -20, 4, '#824530');
      wheel(-20);
      wheel(20);
    }
  });
}
const originalCollect = drawCollectIcon;
drawCollectIcon = function (c, theme, x, y, s, t, empty) {
  const w = WORLDS.findIndex((v) => v.theme === theme);
  c.save();
  if (empty) {
    ellipse(c, x, y, 16 * s, 16 * s, '#11243980');
    c.strokeStyle = '#e2f5ff80';
    c.lineWidth = 1.6;
    c.stroke();
  }
  if (w < 9) originalCollect(c, theme, x, y, s, t, empty);
  else treasure(c, w, x, y, s, t, empty);
  c.restore();
};
const originalBoss = drawBoss;
drawBoss = function (c, e, t) {
  const w = worldIndex();
  if (w < 9) {
    originalBoss(c, e, t);
    return;
  }
  const { at, rect, dot, path, line, oval, vert, text, light } = brushes(c);
  at(e.x + e.w / 2, e.y + e.h, Math.sin(t * 5) * 0.045, 1, () => {
    if (e.state === 'dead') c.globalAlpha = clamp(1 - e.deadT / 1.6, 0, 1);
    c.scale(e.face, 1);
    const dark = '#30213e',
      col = e.flashT > 0 ? '#fff' : ['#ab4348', '#f89921', '#714443', '#d13653', '#efaa47', '#6964ba'][w - 9];
    for (let i of [-1, 1]) {
      dot(i * 29, -13, 15, dark);
      dot(i * 49, -49, 19, col, dark, 4);
      if (w === 11) dot(i * 42, -78, 16, '#a85e42', dark, 4);
    }
    rect(-50, -99, 100, 86, w === 10 || w === 12 ? 13 : 37, vert(-99, -12, col, dark), dark, 4);
    oval(4, -58, 40, 29, w === 14 ? '#baa4ee' : '#ffe6af', dark, 3);
    for (let i of [-1, 1]) eye(c, 5 + i * 17, -62, 9, 1, e.hp > 1);
    line('M-6 -44Q6 -35 18 -44', dark, 4);
    if (w === 9) {
      path('M-64 -82Q-50 -86 -37 -112Q0 -144 37 -112L63 -82Z', dark, '#fbc854', 4);
      star5(c, 0, -101, 14, 7, 0, '#ffca4e');
      dot(22, -62, 11, dark);
    }
    if (w === 10) {
      line('M0 -98V-127', dark, 7);
      dot(0, -127, 10, '#fb5146');
      rect(-55, -93, 110, 12, 4, '#ffe443');
    }
    if (w === 12) {
      rect(28, -133, 19, 45, 4, dark);
      rect(21, -138, 33, 10, 4, col, dark, 3);
      rect(-57, -29, 116, 14, 4, '#efb347', dark, 3);
    }
    if (w === 13) path('M-34 -90L-40 -126L-12 -107L0 -137L15 -107L41 -126L34 -90Z', '#ffdf46', dark, 3);
    if (w === 14) {
      for (let j = -1; j < 2; j++) dot(j * 28, -92, 26, '#aaa4f7');
      path('M7 -126L-10 -102H3L-2 -86L19 -109H7Z', '#ffed55');
    }
  });
};
const oldWalker = drawWalker,
  oldFlyer = drawFlyer,
  oldSpike = drawSpiky;
function creature(c, e, theme, t, kind, old) {
  const w = WORLDS.findIndex((a) => a.theme === theme);
  if (w < 9) return old(c, e, theme, t);
  const { at, rect, path, dot, oval } = brushes(c);
  at(e.x + e.w / 2, e.y + e.h, Math.sin(t * 8) * 0.1, 1, () => {
    if (e.squash) c.scale(1.1, 0.38);
    if (kind === 1) for (let i of [-1, 1]) oval(i * 16, -19 + Math.sin(t * 14) * 5, 10, 6, '#fff', '#684671', 1);
    if (kind === 2)
      for (let j = -1; j <= 1; j++) at(9 * j, -23, 0, 1, () => path('M-6 2L0 -14L6 2Z', '#ff564a', '#501e44', 2));
    rect(
      -16,
      -28,
      32,
      27,
      12,
      ['#fc6153', '#ffbd2c', '#a57142', '#c5c6fd', '#f48dcb', '#98c4ff'][w - 9],
      '#392443',
      2,
    );
    if (w === 10) rect(-17, -18, 34, 6, 2, '#2d3454');
    if (w === 11) for (let j of [-1, 1]) dot(j * 15, -22, 5, '#95522e');
    if (w === 9) rect(-17, -26, 34, 6, 2, '#433871');
    for (let i of [-1, 1]) eye(c, i * 6, -15, 4, Math.sign(e.vx || -1), true);
  });
}
drawWalker = (...a) => creature(...a, 0, oldWalker);
drawFlyer = (...a) => creature(...a, 1, oldFlyer);
drawSpiky = (...a) => creature(...a, 2, oldSpike);
const originalGoal = drawGoal;
drawGoal = function (c, e, theme, t, anim) {
  const w = worldIndex();
  if (w < 9 && !G.lvl.def.ride) return originalGoal(c, e, theme, t, anim);
  const { at, rect, light, line, text } = brushes(c);
  at(e.x + 72, 480, 0, 1, () => {
    rect(-9, -190, 18, 190, 6, '#ffbf57', '#693645', 3);
    rect(-7, -190, 92, 60, 8, '#ffe9b7', '#83464a', 3);
    text(ART_ICONS[w], 38, -145, 33);
    light(0, -205, 70, '#ffe258');
    star5(c, 0, -205, 26, 13, t, '#fff27e');
  });
};
const groundBase = drawGround;
drawGround = function (c, lvl, th, tx, ty, x, y) {
  const w = lvl.def.world;
  const { rect, oval, vert, line, dot } = brushes(c);
  const top = ty === 0 || lvl.grid[ty - 1][tx] !== 'G';
  if ((w === 9 || w === 11) && lvl.def.ride) {
    rect(x, y, 41, 41, 0, vert(480, 560, '#58eff3', '#187eaf', '#164580'));
    if (top) {
      oval(x + 20, y + 3, 23, 5 + Math.sin(G.t * 5 + tx) * 2, '#a5fff2');
      oval(x + 12, y + 16, 9, 2, '#b3edff');
    }
    return;
  }
  if (w === 12) {
    const start = lvl.grid[ty][tx - 1] !== 'G' || tx % 6 === 0;
    rect(x, y, 41, 41, 0, ty === 13 ? '#732e46' : '#d8523f');
    if (top) {
      rect(x, y, 41, 10, 1, '#eebd81');
      rect(x + 5, y + 14, 31, 24, 5, '#a2e3fa', '#442442', 3);
      rect(x + 6, y + 16, 26, 4, 1, '#fff2bb');
    }
    if (start) rect(x, y, 5, 40, 1, '#36182f');
    if (ty === 13 && tx % 3 === 0) {
      dot(x + 20, y + 17, 14, '#291e36');
      dot(x + 20, y + 17, 7, '#b7b6d2');
    }
    return;
  }
  if (w < 9 && w !== 4) groundBase(c, lvl, th, tx, ty, x, y);
  else {
    const base = w === 4 ? '#d29659' : w === 9 ? '#9b5039' : w === 14 ? '#c5c3ff' : th.dirt;
    rect(x, y, 41, 41, 0, base);
    if ([4, 11, 14].includes(w)) {
      for (let j = 0; j < 3; j++)
        oval(x + hash(tx * 2 + ty + j) * 34, y + 10 + hash(tx + ty * 5 + j) * 27, 3, 2, '#4223503b');
    } else {
      rect(x, y + 3, 40, 34, 3, '#ffffff0d', '#381b3c70', 2);
      line('M' + (x + 6) + ' ' + (y + 22) + 'h26', '#ecdab536', 3);
      dot(x + 6, y + 11, 2, '#39314c');
    }
  }
  if (!top) return;
  const shade = WORLDTOPS[w];
  rect(x, y, 41, 14, 0, vert(y, y + 14, shade, shade, '#35103944'));
  rect(x, y, 41, 3, 0, '#ffffcfb0');
  if ([0, 4, 6, 11, 13, 14].includes(w)) {
    for (let j = 0; j < 4; j++) dot(x + j * 10 + 5, y + 10, 5 + hash(tx + j) * 4, shade);
    if (w === 13) rect(x + 5, y + 3, 6, 19, 3, shade);
  }
  if (w === 10) for (let j = 0; j < 2; j++) line('M' + (x + 5 + 20 * j) + ' ' + (y + 11) + 'l8 -9', '#4f3443', 6);
};
const basePlat = drawPlat;
drawPlat = function (c, theme, x, y, width, t) {
  let w = WORLDS.findIndex((v) => v.theme === theme);
  if (![0, 9, 10, 11, 12, 13, 14].includes(w)) return basePlat(c, theme, x, y, width, t);
  const { rect, dot, vert } = brushes(c),
    top = WORLDTOPS[w];
  rect(x, y, width, 17, 5, vert(y, y + 16, top, top, PALETTES[w][3]), '#34253d', 2);
  rect(x + 2, y + 2, width - 4, 3, 1, '#ffffffaa');
  dot(x + 7, y + 10, 2, '#312047');
  dot(x + width - 7, y + 10, 2, '#312047');
};

function pudding(c, e, t) {
  const { at, path, oval, vert } = brushes(c);
  at(e.x + 17, e.y + 26, 0, 1, () => {
    c.scale(1 + e.squash * 0.9, 1 - e.squash * 2 + 0.05 * Math.sin(t * 6));
    path('M-19 0L-14 -21Q0 -32 14 -21L19 0Z', vert(-28, 0, '#ffb8c2', '#f52976'), '#a53268', 2);
    oval(0, -21, 14, 5, '#ffdfaa');
    oval(-6, -18, 4, 2, '#fff');
  });
}

function treasure(c, w, x, y, s, t, empty) {
  const { at, rect, path, line, oval, dot, glint } = brushes(c);
  const brown = '#713441',
    gold = '#ffd035';
  at(x, y, 0, s, () => {
    if (empty) c.globalAlpha = 0.38;
    if (w === 9) {
      rect(-16, -11, 32, 23, 5, '#aa5134', brown, 2);
      rect(-16, -13, 32, 13, 5, '#ed903e', brown, 2);
      for (const a of [-13, 9]) rect(a, -12, 4, 23, 1, gold);
      rect(-16, -2, 32, 4, 1, gold);
      rect(-4, -4, 8, 10, 2, '#fff484', brown, 1.3);
      dot(0, 0, 1.7, brown);
    } else if (w === 10) {
      path('M-13 6V-1A13 13 0 0 1 13 -1V6Z', gold, brown, 2);
      rect(-3, -16, 6, 16, 2, '#ffb022', brown, 1);
      rect(-16, 3, 32, 7, 3, '#ffad17', brown, 2);
      line('M-9 -2v3M9 -2v3', '#f5972a', 3);
    } else if (w === 11) {
      path('M10 -15Q16 10 -16 6Q-12 17 2 14Q20 11 14 -14Z', gold, brown, 2);
      line('M-8 9Q9 12 11 0', '#fff294', 2);
      line('M10 -14L14 -15', brown, 4);
    } else if (w === 12) {
      c.rotate(-0.25);
      rect(-16, -10, 32, 20, 3, '#ffe382', brown, 2);
      line('M7 -9V9', '#bd6443', 2);
      star5(c, -4, 0, 8, 4, 0, '#e94f32');
      dot(-16, 0, 3, brown);
      dot(16, 0, 3, brown);
    } else if (w === 13) {
      c.rotate(0.28);
      path('M-8 0L-17 -9V9Z M8 0L17 -9V9Z', '#ff637c', brown, 2);
      dot(0, 0, 11, '#ff69ad', brown, 2);
      line('M1 -8L-5 5M6 -3L1 8', '#ffedb9', 4);
    } else {
      star5(c, 0, 0, 18, 11, t * 0.5, '#ff9420');
      star5(c, 0, 0, 17, 11, t * 0.5 + Math.PI / 5, '#ffbf2c');
      dot(0, 0, 11, '#fff257');
      dot(-4, 0, 1.7, brown);
      dot(4, 0, 1.7, brown);
      line('M-2 4Q0 6 2 4', brown, 1.5);
    }
    if (!empty) glint(-7, -8, 0.45);
  });
}
function foreground(c, w, cam, t) {
  const { at, rect, path, oval, fan, line, vert, dot } = brushes(c);
  if ([0, 4, 9, 11].includes(w)) {
    let o = cam * 1.22;
    for (let i = Math.floor(o / 292); i <= (o + VW + 92) / 292; i++) {
      const x = i * 292 - o;
      fan(x, 593, 70 + hash(i) * 36, '#102542');
      fan(x + 38, 584, 58, '#134761');
    }
  }
  if ([3, 14].includes(w)) {
    for (let j = 0; j < 20; j++)
      oval(((j * 193 - ((cam * 1.15) % 1150) + 1150) % 1150) - 80, 558 + hash(j) * 18, 67, 22, '#f3ffffbb');
  }
  if (w === 12) {
    for (let i = 0; i < 32; i++) rect(i * 36 - (cam % 36), 538, 21, 22, 3, '#412743');
    rect(0, 534, 960, 7, 0, '#794452');
  }
  if (w === 13)
    for (let j = 0; j < 30; j++)
      at((j * 83 - (cam % 1000) + 1000) % 1000, 512 + hash(j) * 45, j * 7, 1, () =>
        rect(-5, -1, 12, 4, 2, ['#ffce4d', '#ffb9cf', '#93fff7'][j % 3]),
      );
}
