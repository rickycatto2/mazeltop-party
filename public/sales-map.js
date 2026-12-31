// Mazel Top public sales map: loads aggregate city-level data and draws a fitted SVG map.
(() => {
  'use strict';

  const svg = document.getElementById('sales-map-svg');
  const wrap = document.getElementById('sales-map-wrap');
  const tooltip = document.getElementById('sales-map-tooltip');
  const status = document.getElementById('sales-map-status');
  if (!svg || !wrap) return;

  const NS = 'http://www.w3.org/2000/svg';
  const world = { x: 0, y: 0, w: 1000, h: 580 };
  const numberFormat = new Intl.NumberFormat('en-US');
  const minWidth = 360;
  let view = { ...world };
  let fittedView = { ...world };
  let ready = false;
  let drag = null;

  function clamp(value, minimum, maximum) {
    return Math.min(maximum, Math.max(minimum, value));
  }

  function round(value) {
    return Math.round(value * 10) / 10;
  }

  function svgEl(tag, attributes = {}) {
    const element = document.createElementNS(NS, tag);
    for (const [name, value] of Object.entries(attributes)) element.setAttribute(name, String(value));
    return element;
  }

  function projectLocation(lon, lat, projection) {
    const lambda = (Number(lon) * Math.PI) / 180;
    const phi = (Number(lat) * Math.PI) / 180;
    const phi2 = phi * phi;
    const phi4 = phi2 * phi2;
    const rawX =
      lambda *
      (0.8707 -
        0.131979 * phi2 +
        phi4 * (-0.013791 + phi4 * (0.003971 * phi2 - 0.001529 * phi4)));
    const rawY =
      phi *
      (1.007226 + phi2 * (0.015085 + phi4 * (-0.044475 + 0.028874 * phi2 - 0.005916 * phi4)));
    return [
      projection.translateX + projection.scale * rawX,
      projection.translateY - projection.scale * rawY
    ];
  }

  function fitViewForGroups(groups, projection) {
    const points = groups
      .map((group) => projectLocation(group.lon, group.lat, projection))
      .filter(([x, y]) => Number.isFinite(x) && Number.isFinite(y));
    if (points.length === 0) return { ...world };

    const xs = points.map(([x]) => x);
    const ys = points.map(([, y]) => y);
    const minX = Math.min(...xs);
    const maxX = Math.max(...xs);
    const minY = Math.min(...ys);
    const maxY = Math.max(...ys);
    const ratio = world.h / world.w;

    let width = Math.max(minWidth, maxX - minX + 150);
    let height = width * ratio;
    if (height < maxY - minY + 100) {
      height = Math.max(200, maxY - minY + 100);
      width = height / ratio;
    }
    if (width >= world.w) return { ...world };

    return {
      x: round(clamp((minX + maxX) / 2 - width / 2, 0, world.w - width)),
      y: round(clamp((minY + maxY) / 2 - height / 2, 0, world.h - height)),
      w: round(width),
      h: round(height)
    };
  }

  function applyView() {
    svg.setAttribute('viewBox', `${view.x} ${view.y} ${view.w} ${view.h}`);
  }

  function hideTooltip() {
    if (tooltip) tooltip.hidden = true;
  }

  function setTip(name, value) {
    const node = tooltip && tooltip.querySelector(`[data-sales-map-tip="${name}"]`);
    if (node) node.textContent = value;
  }

  function plural(count, one, many = `${one}s`) {
    return `${numberFormat.format(count)} ${count === 1 ? one : many}`;
  }

  function describeGroup(group) {
    if (group.etsyCount > 0 && group.offlineCount > 0) {
      return `${plural(group.etsyCount, 'Etsy order')} + ${plural(group.offlineCount, 'in-person sale')}`;
    }
    if (group.etsyCount > 0) return plural(group.etsyCount, 'Etsy order');
    return plural(group.offlineCount, 'in-person sale');
  }

  function showTooltip(marker, clientX, clientY) {
    if (!tooltip) return;
    const group = marker._salesGroup;
    if (!group) return;
    setTip('label', group.label);
    setTip(
      'detail',
      `${plural(group.totalCount, 'sale')} total · ${describeGroup(group)}`
    );
    setTip('note', group.approximate ? 'Approximate location.' : '');
    tooltip.hidden = false;

    const wrapRect = wrap.getBoundingClientRect();
    const tipWidth = tooltip.offsetWidth;
    const tipHeight = tooltip.offsetHeight;
    let left = clientX - wrapRect.left + 14;
    let top = clientY - wrapRect.top - tipHeight - 12;
    if (left + tipWidth > wrapRect.width - 8) left = clientX - wrapRect.left - tipWidth - 14;
    if (top < 8) top = clientY - wrapRect.top + 16;
    tooltip.style.left = `${clamp(left, 8, Math.max(8, wrapRect.width - tipWidth - 8))}px`;
    tooltip.style.top = `${clamp(top, 8, Math.max(8, wrapRect.height - tipHeight - 8))}px`;
  }

  function setView(next) {
    view = { ...next };
    hideTooltip();
    applyView();
  }

  function zoomAt(factor) {
    const nextWidth = clamp(view.w * factor, 130, world.w);
    const ratio = nextWidth / view.w;
    const nextHeight = nextWidth * (world.h / world.w);
    const centerX = view.x + view.w / 2;
    const centerY = view.y + view.h / 2;
    view = {
      x: clamp(centerX - (centerX - view.x) * ratio, 0, world.w - nextWidth),
      y: clamp(centerY - (centerY - view.y) * ratio, 0, world.h - nextHeight),
      w: nextWidth,
      h: nextHeight
    };
    hideTooltip();
    applyView();
  }

  const DREIDEL_SHAPE =
    'M -2.5 -13.5 Q -2.5 -15 0 -15 Q 2.5 -15 2.5 -13.5 L 2.5 -6.5 H 8.5 Q 9.5 -6.5 9.5 -5.4 L 9.5 2.4 Q 9.5 5.2 7.4 7.3 Q 3.8 11 0 14.4 Q -3.8 11 -7.4 7.3 Q -9.5 5.2 -9.5 2.4 L -9.5 -5.4 Q -9.5 -6.5 -8.5 -6.5 H -2.5 Z';
  const DREIDEL_TILES =
    'M -8.1 -5.2 H -4.9 V -1.5 H -8.1 Z M 4.9 -5.2 H 8.1 V -1.5 H 4.9 Z M -6.9 .4 H -3.8 V 3.3 H -5.4 Z M 3.8 .4 H 6.9 L 5.4 3.3 H 3.8 Z';
  const DREIDEL_LETTER = 'M -3.8 -2.6 H 3.7 V 4.9 Q 3.7 7.6 1 7.6 H -2.4';

  function dreidelScale(count) {
    return round(Math.min(1.18, 0.3 + Math.sqrt(Math.max(1, count)) * 0.135));
  }

  function drawMap(data) {
    const projection = data.world.projection;
    const groups = Array.isArray(data.groups) ? data.groups : [];
    fittedView = fitViewForGroups(groups, projection);
    view = { ...fittedView };

    svg.replaceChildren();
    const title = svgEl('title');
    title.textContent = 'Mazel Top sales destinations';
    svg.appendChild(title);
    const defs = svgEl('defs');
    const bothFill = svgEl('linearGradient', { id: 'dreidel-both-fill', x1: 0, y1: 0, x2: 0, y2: 1 });
    for (const [offset, color] of [
      [0, '#ffe93a'],
      [0.46, '#ffe93a'],
      [0.54, '#fffaf0'],
      [1, '#fffaf0']
    ]) {
      bothFill.appendChild(svgEl('stop', { offset, 'stop-color': color }));
    }
    defs.appendChild(bothFill);
    svg.appendChild(defs);
    svg.appendChild(svgEl('rect', { class: 'sales-map-ocean', x: 0, y: 0, width: 1000, height: 580 }));
    svg.appendChild(svgEl('path', { class: 'sales-map-sphere', d: data.world.sphere }));
    svg.appendChild(svgEl('path', { class: 'sales-map-graticule', d: data.world.graticule }));
    svg.appendChild(svgEl('path', { class: 'sales-map-land', d: data.world.countries }));

    const markerLayer = svgEl('g', { class: 'sales-map-clusters' });
    svg.appendChild(markerLayer);

    // Paint larger groups first, leaving the smaller dreidels easy to see and hover.
    const paintOrder = [...groups].sort(
      (left, right) =>
        right.totalCount - left.totalCount || String(left.label).localeCompare(String(right.label))
    );
    for (const group of paintOrder) {
      const [rawX, rawY] = projectLocation(group.lon, group.lat, projection);
      if (!Number.isFinite(rawX) || !Number.isFinite(rawY)) continue;
      const x = round(rawX);
      const y = round(rawY);
      const total = Number(group.totalCount) || 0;
      const etsy = Number(group.etsyCount) || 0;
      const offline = Number(group.offlineCount) || 0;
      const scale = dreidelScale(total);
      const kind = etsy > 0 && offline > 0 ? 'mixed' : etsy > 0 ? 'etsy' : 'offline';
      const marker = svgEl('g', { class: 'sales-map-cluster', transform: `translate(${x} ${y})` });
      marker.setAttribute('tabindex', '0');
      marker.setAttribute('role', 'img');
      const aria = `${group.label}: ${plural(total, 'sale')}, ${describeGroup(group)}${group.approximate ? '; approximate location' : ''}.`;
      marker.setAttribute('aria-label', aria);
      marker._salesGroup = group;

      const nativeTitle = svgEl('title');
      nativeTitle.textContent = aria;
      marker.appendChild(nativeTitle);

      const icon = svgEl('g', { class: `sales-map-dreidel ${kind}`, transform: `scale(${scale})` });
      icon.appendChild(svgEl('path', { class: 'dreidel-shape', d: DREIDEL_SHAPE }));
      icon.appendChild(svgEl('path', { class: 'dreidel-tiles', d: DREIDEL_TILES }));
      icon.appendChild(svgEl('path', { class: 'dreidel-letter', d: DREIDEL_LETTER }));
      marker.appendChild(icon);

      marker.addEventListener('pointerenter', (event) => {
        if (event.pointerType === 'mouse' || event.pointerType === 'pen') {
          showTooltip(marker, event.clientX, event.clientY);
        }
      });
      marker.addEventListener('pointermove', (event) => {
        if ((event.pointerType === 'mouse' || event.pointerType === 'pen') && tooltip && !tooltip.hidden) {
          showTooltip(marker, event.clientX, event.clientY);
        }
      });
      marker.addEventListener('pointerleave', (event) => {
        if (event.pointerType === 'mouse' || event.pointerType === 'pen') hideTooltip();
      });
      marker.addEventListener('mousedown', (event) => event.preventDefault());
      marker.addEventListener('click', (event) => {
        event.stopPropagation();
        showTooltip(marker, event.clientX, event.clientY);
      });
      marker.addEventListener('focus', () => {
        const rect = marker.getBoundingClientRect();
        showTooltip(marker, rect.left + rect.width / 2, rect.top);
      });
      marker.addEventListener('blur', hideTooltip);
      marker.addEventListener('keydown', (event) => {
        if (event.key === 'Escape') hideTooltip();
      });
      markerLayer.appendChild(marker);
    }

    svg.setAttribute('data-ready', 'true');
    applyView();

    for (const node of document.querySelectorAll('[data-sales-map-total]')) {
      node.textContent = numberFormat.format(Number(data.summary?.totalSales) || 0);
    }
    for (const node of document.querySelectorAll('[data-sales-map-places]')) {
      node.textContent = numberFormat.format(Number(data.summary?.destinationCount) || groups.length);
    }

    const listHost = document.querySelector('[data-sales-map-list]');
    const listDetails = document.getElementById('sales-map-list');
    if (listHost && listDetails) {
      listHost.replaceChildren();
      const listOrder = [...groups].sort(
        (left, right) =>
          right.totalCount - left.totalCount || String(left.label).localeCompare(String(right.label))
      );
      for (const group of listOrder) {
        const item = document.createElement('li');
        const name = document.createElement('span');
        name.className = 'place-name';
        name.textContent = group.label;
        const count = document.createElement('span');
        count.className = 'place-count';
        count.textContent = plural(group.totalCount, 'sale');
        item.append(name, count);
        listHost.appendChild(item);
      }
      const summary = listDetails.querySelector('summary');
      if (summary) summary.textContent = `See all ${plural(groups.length, 'place')}`;
      listDetails.hidden = false;
    }

    ready = true;
    if (status) status.hidden = true;
  }

  async function loadMap() {
    if (status) {
      status.hidden = false;
      status.classList.remove('is-error');
      status.textContent = 'Charting the places…';
    }
    try {
      const response = await fetch('sales-map.json', { cache: 'no-store' });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      drawMap(await response.json());
    } catch (error) {
      if (status) {
        status.classList.add('is-error');
        status.textContent = 'The map could not load right now. Refresh the page to try again.';
        status.hidden = false;
      }
    }
  }

  for (const button of document.querySelectorAll('[data-sales-map-action]')) {
    button.addEventListener('click', () => {
      if (!ready) return;
      const action = button.dataset.salesMapAction;
      if (action === 'in') zoomAt(0.72);
      else if (action === 'out') zoomAt(1 / 0.72);
      else if (action === 'fit') setView(fittedView);
      else if (action === 'world') setView(world);
    });
  }

  svg.addEventListener('pointerdown', (event) => {
    if (!ready || event.button !== 0 || event.target.closest('.sales-map-cluster')) return;
    drag = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      startView: { ...view }
    };
    try {
      svg.setPointerCapture(event.pointerId);
    } catch {
      // Pointer capture is optional; dragging still works without it.
    }
    wrap.classList.add('is-dragging');
    hideTooltip();
  });

  svg.addEventListener('pointermove', (event) => {
    if (!drag || drag.pointerId !== event.pointerId) return;
    const rect = svg.getBoundingClientRect();
    const deltaX = ((event.clientX - drag.startX) / rect.width) * drag.startView.w;
    const deltaY = ((event.clientY - drag.startY) / rect.height) * drag.startView.h;
    view.x = clamp(drag.startView.x - deltaX, 0, world.w - view.w);
    view.y = clamp(drag.startView.y - deltaY, 0, world.h - view.h);
    applyView();
  });

  function endDrag(event) {
    if (!drag) return;
    if (event && event.pointerId !== undefined && event.pointerId !== drag.pointerId) return;
    try {
      svg.releasePointerCapture(drag.pointerId);
    } catch {
      // Capture may already have been released by the browser.
    }
    drag = null;
    wrap.classList.remove('is-dragging');
  }

  svg.addEventListener('pointerup', endDrag);
  svg.addEventListener('pointercancel', endDrag);
  svg.addEventListener('lostpointercapture', endDrag);

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') hideTooltip();
  });

  loadMap();
})();
