/* Canvas alpha-outline matching. No DOM, network, input simulation, or dependencies.
 * targetX/Y refer to the UNPADDED alpha-bounds top-left in background bitmap pixels.
 * sourceX/Y use those same coordinates; scaleX/Y map piece pixels to background pixels.
 * direction 'any' and 'both' are aliases. A unique unchallenged candidate stays ambiguous.
 * Scores measure image similarity, not CAPTCHA acceptance or success probability.
 */
(function (scope) {
  'use strict';
  function validate(image, label) {
    if (!image || !Number.isSafeInteger(image.width) || !Number.isSafeInteger(image.height) ||
        image.width < 1 || image.height < 1 || image.width * image.height > 16777216 ||
        !image.data || image.data.length !== image.width * image.height * 4)
      throw new TypeError(label + ': expected a nonempty RGBA ImageData-like buffer (at most 16M pixels).');
  }
  function alphaBounds(image, threshold = 64) {
    validate(image, 'piece');
    if (!Number.isFinite(threshold) || threshold < 1 || threshold > 255)
      throw new RangeError('alpha threshold must be between 1 and 255.');
    let left = image.width, top = image.height, right = -1, bottom = -1, count = 0;
    for (let y = 0; y < image.height; y++) for (let x = 0; x < image.width; x++) {
      if (image.data[(y * image.width + x) * 4 + 3] < threshold) continue;
      left = Math.min(left, x); right = Math.max(right, x);
      top = Math.min(top, y); bottom = Math.max(bottom, y); count++;
    }
    return count ? { x: left, y: top, width: right - left + 1, height: bottom - top + 1,
      opaquePixels: count, fillRatio: count / ((right - left + 1) * (bottom - top + 1)) } : null;
  }
  function blur(input, width, height) {
    const tmp = new Float32Array(input.length), out = new Float32Array(input.length);
    for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
      const k = y * width + x;
      tmp[k] = (input[y * width + Math.max(0, x - 1)] + 2 * input[k] +
        input[y * width + Math.min(width - 1, x + 1)]) * 0.25;
    }
    for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
      const k = y * width + x;
      out[k] = (tmp[Math.max(0, y - 1) * width + x] + 2 * tmp[k] +
        tmp[Math.min(height - 1, y + 1) * width + x]) * 0.25;
    }
    return out;
  }
  function gradients(input, width, height) {
    const gx = new Float32Array(input.length), gy = new Float32Array(input.length);
    const magnitude = new Float32Array(input.length);
    for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
      const l = Math.max(0, x - 1), r = Math.min(width - 1, x + 1);
      const u = Math.max(0, y - 1) * width, d = Math.min(height - 1, y + 1) * width;
      const row = y * width, k = row + x;
      gx[k] = input[u + r] + 2 * input[row + r] + input[d + r] - input[u + l] - 2 * input[row + l] - input[d + l];
      gy[k] = input[d + l] + 2 * input[d + x] + input[d + r] - input[u + l] - 2 * input[u + x] - input[u + r];
      magnitude[k] = Math.hypot(gx[k], gy[k]);
    }
    return { gx, gy, magnitude };
  }
  function integral(values, width, height, squared) {
    const stride = width + 1, result = new Float64Array(stride * (height + 1));
    for (let y = 0; y < height; y++) {
      let sum = 0;
      for (let x = 0; x < width; x++) {
        const v = values[y * width + x]; sum += squared ? v * v : v;
        result[(y + 1) * stride + x + 1] = result[y * stride + x + 1] + sum;
      }
    }
    return result;
  }
  function regionSum(integralImage, stride, x, y, width, height) {
    return integralImage[(y + height) * stride + x + width] - integralImage[y * stride + x + width] -
      integralImage[(y + height) * stride + x] + integralImage[y * stride + x];
  }
  function solve(background, piece, options = {}) {
    validate(background, 'background'); validate(piece, 'piece');
    const opt = Object.assign({ scaleX: 1, scaleY: 1, sourceX: 0, sourceY: 0,
      verticalTolerance: 5, direction: 'right', minScore: 0.18, minMargin: 0.03 }, options);
    for (const key of ['scaleX', 'scaleY', 'sourceX', 'sourceY', 'verticalTolerance', 'minScore', 'minMargin'])
      if (!Number.isFinite(opt[key])) throw new TypeError(key + ' must be a finite number.');
    if (opt.scaleX <= 0 || opt.scaleY <= 0 || opt.verticalTolerance < 0 ||
        opt.minScore < 0 || opt.minScore > 1 || opt.minMargin < 0 || opt.minMargin > 1 ||
        !['right', 'left', 'both', 'any'].includes(opt.direction)) throw new RangeError('Invalid matcher options.');
    const bounds = alphaBounds(piece), width = bounds ? Math.max(1, Math.round(bounds.width * opt.scaleX)) : 0;
    const height = bounds ? Math.max(1, Math.round(bounds.height * opt.scaleY)) : 0;
    const result = { targetX: null, targetY: null, width, height, sourceX: opt.sourceX, sourceY: opt.sourceY,
      dx: null, dy: null, score: 0, margin: null, status: 'unsupported', alternatives: [], alphaBounds: bounds };
    if (!bounds || bounds.opaquePixels < 16 || bounds.width < 4 || bounds.height < 4) {
      result.reason = 'No sufficiently large opaque silhouette was found.'; return result;
    }
    if (bounds.fillRatio >= 0.985) {
      result.reason = 'The alpha mask is an opaque rectangle; it does not expose a useful puzzle outline.'; return result;
    }
    const W = background.width, H = background.height;
    let x0 = 0, x1 = W - width;
    if (opt.direction === 'right') x0 = Math.max(0, Math.ceil(opt.sourceX));
    if (opt.direction === 'left') x1 = Math.min(x1, Math.floor(opt.sourceX));
    const y0 = Math.max(0, Math.ceil(opt.sourceY - opt.verticalTolerance));
    const y1 = Math.min(H - height, Math.floor(opt.sourceY + opt.verticalTolerance));
    if (width > W || height > H || x0 > x1 || y0 > y1) {
      result.status = 'no-candidates'; result.reason = 'No placements fit the image and search constraints.'; return result;
    }
    // Zero-padding precedes mask differentiation, preserving contours touching its crop boundary.
    const pad = 3, tw = width + 2 * pad, th = height + 2 * pad;
    const mask = new Float32Array(tw * th);
    const alphaAt = (x, y) => piece.data[((bounds.y + Math.max(0, Math.min(bounds.height - 1, y))) * piece.width +
      bounds.x + Math.max(0, Math.min(bounds.width - 1, x))) * 4 + 3] >= 64 ? 1 : 0;
    for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
      const sx = (x + 0.5) * bounds.width / width - 0.5, sy = (y + 0.5) * bounds.height / height - 0.5;
      const ix = Math.floor(sx), iy = Math.floor(sy), fx = sx - ix, fy = sy - iy;
      mask[(y + pad) * tw + x + pad] = (1 - fy) * ((1 - fx) * alphaAt(ix, iy) + fx * alphaAt(ix + 1, iy)) +
        fy * ((1 - fx) * alphaAt(ix, iy + 1) + fx * alphaAt(ix + 1, iy + 1));
    }
    const template = gradients(blur(mask, tw, th), tw, th), gray = new Float32Array(W * H);
    for (let i = 0; i < gray.length; i++) gray[i] = (0.2126 * background.data[4 * i] +
      0.7152 * background.data[4 * i + 1] + 0.0722 * background.data[4 * i + 2]) / 255;
    const bg = gradients(blur(gray, W, H), W, H), bw = W + 2 * pad, bh = H + 2 * pad;
    const mag = new Float32Array(bw * bh), gx = new Float32Array(bw * bh), gy = new Float32Array(bw * bh);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const i = y * W + x, j = (y + pad) * bw + x + pad;
      mag[j] = bg.magnitude[i]; gx[j] = bg.gx[i]; gy[j] = bg.gy[i];
    }
    const sums = integral(mag, bw, bh, false), squares = integral(mag, bw, bh, true);
    const samples = [], n = tw * th;
    let maxMagnitude = 0, sumT = 0, sumT2 = 0;
    for (const v of template.magnitude) maxMagnitude = Math.max(maxMagnitude, v);
    for (let y = 0; y < th; y++) for (let x = 0; x < tw; x++) {
      const i = y * tw + x, value = template.magnitude[i];
      if (value < maxMagnitude * 0.06 || value === 0) continue;
      samples.push({ offset: y * bw + x, value, gx: template.gx[i], gy: template.gy[i] });
      sumT += value; sumT2 += value * value;
    }
    const varianceT = sumT2 - sumT * sumT / n;
    if (samples.length < 12 || varianceT <= 1e-12) {
      result.reason = 'The silhouette has insufficient edge variation.'; return result;
    }
    const candidates = [];
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const sumB = regionSum(sums, bw + 1, x, y, tw, th);
      const varianceB = regionSum(squares, bw + 1, x, y, tw, th) - sumB * sumB / n;
      if (varianceB <= 1e-12) continue;
      let dot = 0, aligned = 0; const origin = y * bw + x;
      for (const sample of samples) {
        const i = origin + sample.offset;
        dot += sample.value * mag[i];
        aligned += Math.abs(sample.gx * gx[i] + sample.gy * gy[i]);
      }
      const ncc = (dot - sumT * sumB / n) / Math.sqrt(varianceT * varianceB);
      const orientation = dot > 1e-12 ? Math.min(1, aligned / dot) : 0;
      const score = Math.max(0, Math.min(1, ncc)) * (0.5 + 0.5 * orientation);
      if (Number.isFinite(score)) candidates.push({ x, y, score });
    }
    if (!candidates.length) {
      result.status = 'no-candidates'; result.reason = 'The search area has no finite edge-contrast candidates.'; return result;
    }
    candidates.sort((a, b) => b.score - a.score || Math.abs(a.y - opt.sourceY) - Math.abs(b.y - opt.sourceY) || a.x - b.x);
    const best = candidates[0], peaks = [best], radius = Math.max(3, Math.round(Math.min(width, height) * 0.28));
    for (const candidate of candidates) {
      if (peaks.every(p => Math.hypot(p.x - candidate.x, p.y - candidate.y) >= radius)) peaks.push(candidate);
      if (peaks.length === 4) break;
    }
    result.targetX = best.x; result.targetY = best.y; result.dx = best.x - opt.sourceX; result.dy = best.y - opt.sourceY;
    result.score = best.score; result.margin = peaks[1] ? best.score - peaks[1].score : null;
    result.alternatives = peaks.slice(1).map(p => ({ targetX: p.x, targetY: p.y, score: p.score }));
    result.status = result.margin !== null && result.score >= opt.minScore && result.margin >= opt.minMargin ? 'ok' : 'ambiguous';
    if (result.status !== 'ok') result.reason = result.margin === null ? 'Insufficient separated alternatives to assess match uniqueness.' :
      result.score < opt.minScore ? 'Outline match is too weak.' : 'Competing outline matches are insufficiently separated.';
    return result;
  }
  const api = { solve, alphaBounds };
  scope.CaptchaMatchCore = api;
  if (typeof module !== 'undefined' && module.exports && typeof document === 'undefined') module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
