/* Fixed-baseline visual comparison for canvas readbacks. No DOM or network access.
 * Channel differences are in 0..255 units, with RGB premultiplied by alpha.
 * Snapshot storage is private; compare() never advances the baseline.
 */
(function (scope) {
  'use strict';
  const stored = new WeakMap();
  const TILE = 8;
  const LIMITS = Object.freeze({ mean: 1.5, fractionOver8: 0.002, tileMean: 3, alphaIoU: 0.995 });

  function validate(image, label) {
    const kind = image && Object.prototype.toString.call(image.data);
    if (!image || !Number.isSafeInteger(image.width) || !Number.isSafeInteger(image.height) ||
        image.width < 1 || image.height < 1 || image.width * image.height > 16777216 ||
        !['[object Uint8Array]', '[object Uint8ClampedArray]'].includes(kind) ||
        image.data.length !== image.width * image.height * 4) {
      throw new TypeError(label + ': expected an RGBA ImageData-like byte buffer, at most 16M pixels.');
    }
  }

  function hash(bytes) {
    let value = 2166136261;
    for (let i = 0; i < bytes.length; i++) value = Math.imul(value ^ bytes[i], 16777619);
    return value >>> 0;
  }

  function capture(image) {
    validate(image, 'capture');
    const data = new Uint8ClampedArray(image.data);
    // Return immutable metadata. The cloned pixels stay private, preventing baseline drift.
    const snapshot = Object.freeze({ width: image.width, height: image.height, hash: hash(data) });
    stored.set(snapshot, { width: image.width, height: image.height, data, hash: snapshot.hash });
    return snapshot;
  }

  function sameBytes(a, b) {
    for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return false;
    return true;
  }

  function regionBox(region, width, height) {
    if (!region || !['x', 'y', 'width', 'height'].every(key => Number.isFinite(region[key])) ||
        region.width <= 0 || region.height <= 0) throw new RangeError('Invalid comparison region.');
    const x = Math.max(0, Math.floor(region.x)), y = Math.max(0, Math.floor(region.y));
    const right = Math.min(width, Math.ceil(region.x + region.width));
    const bottom = Math.min(height, Math.ceil(region.y + region.height));
    if (right <= x || bottom <= y) throw new RangeError('Comparison region does not intersect the image.');
    return { x, y, width: right - x, height: bottom - y };
  }

  function metrics(before, after, box, exact) {
    const tilesWide = Math.ceil(box.width / TILE), tilesHigh = Math.ceil(box.height / TILE);
    const tileCount = new Uint32Array(tilesWide * tilesHigh);
    const tileRGB = new Float64Array(tileCount.length), tileAlpha = new Float64Array(tileCount.length);
    let visible = 0, changed = 0, over8 = 0, alphaOver8 = 0;
    let rgbSum = 0, alphaSum = 0, maxRGB = 0, maxAlpha = 0;
    let maskIntersection = 0, maskUnion = 0;
    for (let y = 0; y < box.height; y++) for (let x = 0; x < box.width; x++) {
      const index = ((y + box.y) * before.width + x + box.x) * 4;
      const aa = before.data[index + 3], ba = after.data[index + 3];
      const ma = aa >= 64, mb = ba >= 64;
      if (ma || mb) maskUnion++;
      if (ma && mb) maskIntersection++;
      // RGB under alpha=0 is invisible and can vary without changing the rendered canvas.
      if (aa === 0 && ba === 0) continue;
      visible++;
      const tile = Math.floor(y / TILE) * tilesWide + Math.floor(x / TILE);
      tileCount[tile]++;
      if (exact) continue;
      let difference = 0;
      for (let channel = 0; channel < 3; channel++) {
        difference = Math.max(difference,
          Math.abs(before.data[index + channel] * aa - after.data[index + channel] * ba) / 255);
      }
      const alphaDifference = Math.abs(aa - ba);
      rgbSum += difference; alphaSum += alphaDifference;
      maxRGB = Math.max(maxRGB, difference); maxAlpha = Math.max(maxAlpha, alphaDifference);
      if (difference > 0) changed++;
      if (difference > 8) over8++;
      if (alphaDifference > 8) alphaOver8++;
      tileRGB[tile] += difference; tileAlpha[tile] += alphaDifference;
    }
    let maxTileMean = 0, maxAlphaTileMean = 0;
    for (let i = 0; i < tileCount.length; i++) {
      if (!tileCount[i]) continue;
      maxTileMean = Math.max(maxTileMean, tileRGB[i] / tileCount[i]);
      maxAlphaTileMean = Math.max(maxAlphaTileMean, tileAlpha[i] / tileCount[i]);
    }
    const round = value => Math.round(value * 1e9) / 1e9;
    return { ...box, pixels: box.width * box.height, visiblePixels: visible,
      changedVisiblePixels: changed, meanMaxChannelDiff: round(visible ? rgbSum / visible : 0),
      maxChannelDiff: round(maxRGB), fractionOver8: round(visible ? over8 / visible : 0),
      maxTileMean: round(maxTileMean), alphaMeanDiff: round(visible ? alphaSum / visible : 0),
      alphaMaxDiff: maxAlpha, alphaFractionOver8: round(visible ? alphaOver8 / visible : 0),
      alphaMaxTileMean: round(maxAlphaTileMean),
      alphaIoU: round(maskUnion ? maskIntersection / maskUnion : 1),
      alphaMaskIntersection: maskIntersection, alphaMaskUnion: maskUnion,
      tileSize: TILE };
  }

  function rejection(stats) {
    if (stats.alphaIoU < LIMITS.alphaIoU || stats.alphaMeanDiff > LIMITS.mean ||
        stats.alphaFractionOver8 > LIMITS.fractionOver8 || stats.alphaMaxTileMean > LIMITS.tileMean) {
      return 'alpha_changed';
    }
    if (stats.maxTileMean > LIMITS.tileMean) return 'localized_visual_change';
    if (stats.meanMaxChannelDiff > LIMITS.mean || stats.fractionOver8 > LIMITS.fractionOver8) {
      return 'visible_pixels_changed';
    }
    return null;
  }

  function compare(snapshot, current, options = {}) {
    const baseline = snapshot && stored.get(snapshot);
    if (!baseline) throw new TypeError('snapshot must be the unchanged object returned by capture().');
    validate(current, 'current');
    if (!options || !['background', 'piece'].includes(options.role || 'background')) {
      throw new RangeError("role must be 'background' or 'piece'.");
    }
    if (baseline.width !== current.width || baseline.height !== current.height) {
      return { ok: false, exact: false, reason: 'dimensions_changed',
        whole: { beforeWidth: baseline.width, beforeHeight: baseline.height,
          currentWidth: current.width, currentHeight: current.height }, regions: [] };
    }
    const requested = options.regions === undefined ? [] : options.regions;
    if (!Array.isArray(requested)) throw new TypeError('regions must be an array.');
    const boxes = requested.map(region => regionBox(region, baseline.width, baseline.height));
    const exact = baseline.hash === hash(current.data) && sameBytes(baseline.data, current.data);
    const whole = metrics(baseline, current, { x: 0, y: 0, width: baseline.width, height: baseline.height }, exact);
    const regions = boxes.map(box => metrics(baseline, current, box, exact));
    const wholeReason = rejection(whole);
    const regionIndex = regions.findIndex(stats => rejection(stats) !== null);
    const reason = wholeReason || (regionIndex >= 0 ? 'region_' + regionIndex + '_' + rejection(regions[regionIndex]) :
      exact ? 'identical' : 'within_visual_tolerance');
    return { ok: !wholeReason && regionIndex < 0, exact, reason, whole, regions };
  }

  const api = Object.freeze({ capture, compare });
  scope.CaptchaSnapshot = api;
  if (typeof module !== 'undefined' && module.exports && typeof document === 'undefined') module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
