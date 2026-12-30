/**
 * CicloMaceió — Mapa Interativo e Roteador Cicloviário de Maceió/AL
 */

(function () {
  "use strict";

  const data = window.MACEIO_NETWORK;
  const SPEED_KMH = 15; // Velocidade média urbana confortável de bicicleta

  const TYPE_META = {
    ciclovia: { label: "Ciclovia exclusiva", color: "#059669", weight: 5, opacity: 0.9, dashArray: null },
    ciclofaixa: { label: "Ciclofaixa", color: "#d97706", weight: 4.5, opacity: 0.88, dashArray: null },
    compartilhada: { label: "Via compartilhada", color: "#64748b", weight: 3, opacity: 0.72, dashArray: "6 7" }
  };

  const MODE_LABELS = {
    safe: "Rota mais segura",
    fast: "Rota mais rápida",
    scenic: "Rota Orla / Lazer"
  };

  // Estado da aplicação
  const state = {
    originId: null,
    destId: null,
    mode: "safe",
    pickTarget: null, // "origin" | "dest" | null
    osmLoaded: false,
    activeRoute: null,
    nav: {
      active: false,
      mode: null, // "sim" | "gps"
      paused: false,
      voice: true,
      thirdPerson: true,
      lastBearing: 0,
      currentStepIdx: -1,
      progressDist: 0,
      rafId: null,
      lastFrameTs: 0,
      watchId: null,
      marker: null
    }
  };

  // =========================================================================
  // Utilidades Geográficas (Haversine)
  // =========================================================================
  function haversineKm(lat1, lon1, lat2, lon2) {
    const R = 6371;
    const toRad = (deg) => (deg * Math.PI) / 180;
    const dLat = toRad(lat2 - lat1);
    const dLon = toRad(lon2 - lon1);
    const a =
      Math.sin(dLat / 2) ** 2 +
      Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
    return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  }

  function polylineDistanceKm(path) {
    let total = 0;
    for (let i = 1; i < path.length; i++) {
      total += haversineKm(path[i - 1][0], path[i - 1][1], path[i][0], path[i][1]);
    }
    return total;
  }

  function formatKm(km) {
    return `${km.toFixed(1).replace(".", ",")} km`;
  }

  function formatTime(km) {
    const minutes = Math.max(1, Math.round((km / SPEED_KMH) * 60));
    if (minutes < 60) return `${minutes} min`;
    const h = Math.floor(minutes / 60);
    const m = minutes % 60;
    return m === 0 ? `${h}h` : `${h}h ${m}min`;
  }

  // Pré-calcula distâncias e constrói lista de adjacência
  const adjacency = {};
  Object.keys(data.nodes).forEach((id) => (adjacency[id] = []));

  let totalBikeKm = 0;
  data.segments.forEach((seg) => {
    seg.distanceKm = polylineDistanceKm(seg.path);
    if (seg.type !== "compartilhada") {
      totalBikeKm += seg.distanceKm;
    }
    adjacency[seg.from].push({ to: seg.to, segment: seg, reverse: false });
    adjacency[seg.to].push({ to: seg.from, segment: seg, reverse: true });
  });

  // =========================================================================
  // Inicialização do Mapa Leaflet
  // =========================================================================
  const map = L.map("map", {
    center: data.center,
    zoom: data.zoom,
    zoomControl: false
  });

  L.control.zoom({ position: "topright" }).addTo(map);

  const lightGrayBase = L.layerGroup([
    L.tileLayer(
      "https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}",
      {
        attribution: "Tiles &copy; Esri &mdash; Esri, DeLorme, NAVTEQ",
        maxZoom: 16
      }
    ),
    L.tileLayer(
      "https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Reference/MapServer/tile/{z}/{y}/{x}",
      {
        maxZoom: 16,
        pane: "overlayPane"
      }
    )
  ]);

  const baseMaps = {
    "Mapa Equilibrado": L.tileLayer(
      "https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}",
      {
        attribution: "Tiles &copy; Esri &mdash; Source: Esri, TomTom, Garmin, FAO, NOAA, USGS",
        maxZoom: 19,
        className: "tile-streets-soft"
      }
    ),
    "Mapa Limpo (Cinza)": lightGrayBase,
    "Satélite": L.tileLayer(
      "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
      {
        attribution: "Tiles &copy; Esri &mdash; Earthstar Geographics",
        maxZoom: 19
      }
    ),
    "OpenStreetMap": L.tileLayer(
      "https://tile.openstreetmap.org/{z}/{x}/{y}.png",
      {
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
        maxZoom: 19
      }
    )
  };

  baseMaps["Mapa Equilibrado"].addTo(map);
  L.control.layers(baseMaps, null, { position: "topright", collapsed: true }).addTo(map);

  // Grupos de camadas
  const layers = {
    ciclovia: L.layerGroup().addTo(map),
    ciclofaixa: L.layerGroup().addTo(map),
    compartilhada: L.layerGroup().addTo(map),
    pois: L.layerGroup().addTo(map),
    reports: L.layerGroup().addTo(map),
    osmExtra: L.layerGroup().addTo(map),
    route: L.layerGroup().addTo(map),
    pins: L.layerGroup().addTo(map)
  };

  const segmentLines = [];
  const poiMarkers = {};

  function setRouteFocusMode(active) {
    segmentLines.forEach(({ line, type }) => {
      const meta = TYPE_META[type];
      line.setStyle({
        opacity: active ? 0.24 : meta.opacity,
        weight: active ? Math.max(2, meta.weight - 1.5) : meta.weight
      });
    });

    Object.entries(poiMarkers).forEach(([id, marker]) => {
      const el = marker.getElement();
      if (!el) return;
      const isEndpoint = id === state.originId || id === state.destId;
      el.classList.toggle("dimmed-poi", active && !isEndpoint);
    });
  }

  // Atualiza contador de km da malha no painel
  document.getElementById("networkKm").textContent = `${formatKm(totalBikeKm)} mapeados`;

  // Renderiza trechos da malha cicloviária
  function renderNetwork() {
    data.segments.forEach((seg) => {
      const meta = TYPE_META[seg.type];
      const line = L.polyline(seg.path, {
        color: meta.color,
        weight: meta.weight,
        opacity: meta.opacity,
        dashArray: meta.dashArray,
        lineCap: "round",
        lineJoin: "round"
      });

      const popupHtml = `
        <div class="popup-tag" style="background:${meta.color}">${meta.label}</div>
        <div class="popup-title">${seg.name}</div>
        <div>${seg.description}</div>
        <div style="margin-top:6px;color:#475569;font-size:0.74rem;">
          <b>Extensão:</b> ${formatKm(seg.distanceKm)} &bull;
          <b>Piso:</b> ${seg.surface} &bull;
          <b>Iluminação:</b> ${seg.lighting}
        </div>
      `;
      line.bindPopup(popupHtml);
      line.addTo(layers[seg.type]);
      segmentLines.push({ line, type: seg.type });
    });
  }

  // Renderiza marcadores dos pontos de interesse (POIs)
  function renderPois() {
    Object.entries(data.nodes).forEach(([id, node]) => {
      if (!node.poi) return;
      const icon = L.divIcon({
        className: "",
        html: `<div class="poi-marker" title="${node.name}"></div>`,
        iconSize: [9, 9],
        iconAnchor: [4.5, 4.5]
      });

      const marker = L.marker([node.lat, node.lng], { icon });
      const popupEl = document.createElement("div");
      popupEl.innerHTML = `
        <div class="popup-title">${node.name}</div>
        <div style="color:#64748b;font-size:0.74rem;">Bairro: ${node.bairro}</div>
        <div class="popup-actions">
          <button type="button" data-action="origin" data-id="${id}">Partir daqui</button>
          <button type="button" data-action="dest" data-id="${id}">Ir para cá</button>
        </div>
      `;

      popupEl.querySelectorAll("button").forEach((btn) => {
        btn.addEventListener("click", () => {
          const action = btn.dataset.action;
          if (action === "origin") setPoint("origin", id);
          if (action === "dest") setPoint("dest", id);
          marker.closePopup();
          if (state.originId && state.destId) {
            calculateAndRenderRoute();
          }
        });
      });

      marker.bindPopup(popupEl);
      marker.addTo(layers.pois);
      poiMarkers[id] = marker;
    });
  }

  renderNetwork();
  renderPois();

  // =========================================================================
  // Algoritmo de Roteamento (Dijkstra Ponderado)
  // =========================================================================
  function getEdgeCost(seg, mode) {
    const d = seg.distanceKm;
    const isScenic =
      seg.id.startsWith("orla-") ||
      seg.id.startsWith("lagoa-") ||
      seg.id.startsWith("vera-arruda");

    if (mode === "fast") {
      return d;
    }

    if (mode === "scenic") {
      if (isScenic) return d * 0.52;
      if (seg.type === "ciclovia") return d * 0.9;
      if (seg.type === "ciclofaixa") return d * 1.25;
      return d * 2.2;
    }

    // mode === "safe" (padrão)
    if (seg.type === "ciclovia") return d * 0.7;
    if (seg.type === "ciclofaixa") return d * 1.15;
    return d * 2.4;
  }

  function findShortestPath(startId, endId, mode) {
    if (startId === endId) return null;

    const dist = {};
    const prev = {};
    const visited = new Set();
    const queue = new Set(Object.keys(data.nodes));

    Object.keys(data.nodes).forEach((id) => {
      dist[id] = Infinity;
      prev[id] = null;
    });
    dist[startId] = 0;

    while (queue.size > 0) {
      let current = null;
      let minVal = Infinity;
      queue.forEach((nodeId) => {
        if (dist[nodeId] < minVal) {
          minVal = dist[nodeId];
          current = nodeId;
        }
      });

      if (current === null || current === endId) break;
      queue.delete(current);
      visited.add(current);

      adjacency[current].forEach((edge) => {
        if (visited.has(edge.to)) return;
        const alt = dist[current] + getEdgeCost(edge.segment, mode);
        if (alt < dist[edge.to]) {
          dist[edge.to] = alt;
          prev[edge.to] = { from: current, edge };
        }
      });
    }

    if (!prev[endId]) return null;

    const edges = [];
    let step = endId;
    while (prev[step]) {
      edges.unshift(prev[step].edge);
      step = prev[step].from;
    }
    return edges;
  }

  // Encontra o nó mais próximo de uma coordenada (lat, lng)
  function findNearestNode(lat, lng) {
    let bestId = null;
    let bestDist = Infinity;
    Object.entries(data.nodes).forEach(([id, node]) => {
      const d = haversineKm(lat, lng, node.lat, node.lng);
      if (d < bestDist) {
        bestDist = d;
        bestId = id;
      }
    });
    return { id: bestId, distanceKm: bestDist };
  }

  // =========================================================================
  // UI Helpers (Toast, Pins, Rota)
  // =========================================================================
  let toastTimer = null;
  function showToast(msg) {
    const toast = document.getElementById("toast");
    toast.textContent = msg;
    toast.classList.remove("hidden");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.add("hidden"), 3200);
  }

  const originInput = document.getElementById("originInput");
  const destInput = document.getElementById("destInput");

  function setPoint(target, nodeId) {
    const node = data.nodes[nodeId];
    if (!node) return;
    if (target === "origin") {
      state.originId = nodeId;
      originInput.value = node.name;
    } else {
      state.destId = nodeId;
      destInput.value = node.name;
    }
    renderPins();
  }

  function renderPins() {
    layers.pins.clearLayers();
    if (state.originId) {
      const o = data.nodes[state.originId];
      L.marker([o.lat, o.lng], {
        icon: L.divIcon({
          className: "",
          html: `<div class="pin-marker pin-origin" title="Partida: ${o.name}">A</div>`,
          iconSize: [24, 24],
          iconAnchor: [12, 12]
        }),
        zIndexOffset: 500
      })
        .bindTooltip(`Partida: ${o.name}`)
        .addTo(layers.pins);
    }

    if (state.destId) {
      const d = data.nodes[state.destId];
      L.marker([d.lat, d.lng], {
        icon: L.divIcon({
          className: "",
          html: `<div class="pin-marker pin-dest" title="Chegada: ${d.name}">B</div>`,
          iconSize: [24, 24],
          iconAnchor: [12, 12]
        }),
        zIndexOffset: 500
      })
        .bindTooltip(`Chegada: ${d.name}`)
        .addTo(layers.pins);
    }
  }

  function calculateAndRenderRoute() {
    if (!state.originId || !state.destId) {
      showToast("Selecione o ponto de partida e o ponto de chegada.");
      return;
    }
    if (state.originId === state.destId) {
      showToast("Os pontos de partida e chegada precisam ser diferentes.");
      return;
    }

    const edges = findShortestPath(state.originId, state.destId, state.mode);
    if (!edges || edges.length === 0) {
      showToast("Não foi possível encontrar uma rota entre esses pontos.");
      return;
    }

    stopNavigation();
    layers.route.clearLayers();

    // Constrói coordenadas completas da rota e intervalos por trecho
    let fullCoords = [];
    let totalKm = 0;
    const byType = { ciclovia: 0, ciclofaixa: 0, compartilhada: 0 };
    const stepRanges = [];

    edges.forEach((edge, idx) => {
      const seg = edge.segment;
      const startKm = totalKm;
      totalKm += seg.distanceKm;
      const endKm = totalKm;
      byType[seg.type] += seg.distanceKm;

      stepRanges.push({
        name: seg.name,
        type: seg.type,
        surface: seg.surface,
        lighting: seg.lighting,
        startKm,
        endKm,
        distanceKm: seg.distanceKm
      });

      const coords = edge.reverse ? [...seg.path].reverse() : seg.path;
      if (idx === 0) {
        fullCoords = fullCoords.concat(coords);
      } else {
        fullCoords = fullCoords.concat(coords.slice(1));
      }
    });

    const cumulativeKm = [0];
    for (let i = 1; i < fullCoords.length; i++) {
      cumulativeKm.push(
        cumulativeKm[i - 1] +
          haversineKm(fullCoords[i - 1][0], fullCoords[i - 1][1], fullCoords[i][0], fullCoords[i][1])
      );
    }

    state.activeRoute = {
      edges,
      fullCoords,
      cumulativeKm,
      totalKm: cumulativeKm[cumulativeKm.length - 1] || totalKm,
      stepRanges
    };

    // Contorno branco suave + linha principal azul oceano
    L.polyline(fullCoords, {
      color: "#ffffff",
      weight: 10,
      opacity: 0.9,
      lineCap: "round",
      lineJoin: "round"
    }).addTo(layers.route);

    const activeLine = L.polyline(fullCoords, {
      color: "#0284c7",
      weight: 6,
      opacity: 0.98,
      lineCap: "round",
      lineJoin: "round"
    }).addTo(layers.route);

    setRouteFocusMode(true);
    map.fitBounds(activeLine.getBounds(), { padding: [60, 60] });

    // Atualiza métricas no painel
    const pctCiclovia = Math.round((byType.ciclovia / totalKm) * 100);
    const pctCiclofaixa = Math.round((byType.ciclofaixa / totalKm) * 100);
    const pctCompartilhada = Math.max(0, 100 - pctCiclovia - pctCiclofaixa);
    const bikeInfraPct = pctCiclovia + pctCiclofaixa;

    document.getElementById("routeModeBadge").textContent = MODE_LABELS[state.mode];
    const safetyEl = document.getElementById("routeSafetyLabel");
    if (bikeInfraPct >= 85) {
      safetyEl.textContent = "Alta segurança";
      safetyEl.style.color = "#059669";
    } else if (bikeInfraPct >= 60) {
      safetyEl.textContent = "Segurança moderada";
      safetyEl.style.color = "#d97706";
    } else {
      safetyEl.textContent = "Atenção ao trânsito";
      safetyEl.style.color = "#dc2626";
    }

    document.getElementById("metricDistance").textContent = formatKm(totalKm);
    document.getElementById("metricTime").textContent = formatTime(totalKm);
    document.getElementById("metricBikePct").textContent = `${bikeInfraPct}%`;

    document.getElementById("compCiclovia").style.width = `${pctCiclovia}%`;
    document.getElementById("compCiclofaixa").style.width = `${pctCiclofaixa}%`;
    document.getElementById("compCompartilhada").style.width = `${pctCompartilhada}%`;

    document.getElementById("pctCiclovia").textContent = `${pctCiclovia}%`;
    document.getElementById("pctCiclofaixa").textContent = `${pctCiclofaixa}%`;
    document.getElementById("pctCompartilhada").textContent = `${pctCompartilhada}%`;

    // Renderiza lista passo a passo
    const stepsEl = document.getElementById("routeSteps");
    stepsEl.innerHTML = "";
    edges.forEach((edge) => {
      const seg = edge.segment;
      const meta = TYPE_META[seg.type];
      const li = document.createElement("li");
      li.className = "step-item";
      li.innerHTML = `
        <div class="step-main">
          <span class="step-dot" style="background:${meta.color}"></span>
          <div>
            <div class="step-name">${seg.name}</div>
            <div class="step-meta">${meta.label} &bull; ${seg.surface}</div>
          </div>
        </div>
        <span class="step-dist">${formatKm(seg.distanceKm)}</span>
      `;
      stepsEl.appendChild(li);
    });

    document.getElementById("routeResult").classList.remove("hidden");
    document.getElementById("presetsSection").classList.add("hidden");
  }

  // =========================================================================
  // Autocomplete de Locais de Maceió
  // =========================================================================
  function setupAutocomplete(inputEl, listEl, target) {
    function showMatches(query) {
      const q = query.trim().toLowerCase();
      const matches = Object.entries(data.nodes).filter(([, node]) => {
        if (!q) return node.poi;
        return (
          node.name.toLowerCase().includes(q) ||
          node.bairro.toLowerCase().includes(q)
        );
      });

      listEl.innerHTML = "";
      if (matches.length === 0) {
        listEl.classList.remove("open");
        return;
      }

      matches.slice(0, 8).forEach(([id, node]) => {
        const li = document.createElement("li");
        li.setAttribute("role", "option");
        li.innerHTML = `<strong>${node.name}</strong><span>${node.bairro}</span>`;
        li.addEventListener("mousedown", (e) => {
          e.preventDefault();
          setPoint(target, id);
          listEl.classList.remove("open");
        });
        listEl.appendChild(li);
      });
      listEl.classList.add("open");
    }

    inputEl.addEventListener("focus", () => showMatches(inputEl.value));
    inputEl.addEventListener("input", () => {
      if (target === "origin") state.originId = null;
      if (target === "dest") state.destId = null;
      showMatches(inputEl.value);
    });
    inputEl.addEventListener("blur", () => {
      setTimeout(() => listEl.classList.remove("open"), 150);
    });
  }

  setupAutocomplete(originInput, document.getElementById("originSuggestions"), "origin");
  setupAutocomplete(destInput, document.getElementById("destSuggestions"), "dest");

  // =========================================================================
  // Eventos de Botões e Interações
  // =========================================================================
  document.getElementById("calcRouteBtn").addEventListener("click", calculateAndRenderRoute);

  document.getElementById("swapBtn").addEventListener("click", () => {
    const tmpId = state.originId;
    state.originId = state.destId;
    state.destId = tmpId;

    originInput.value = state.originId ? data.nodes[state.originId].name : "";
    destInput.value = state.destId ? data.nodes[state.destId].name : "";
    renderPins();

    if (state.originId && state.destId) {
      calculateAndRenderRoute();
    }
  });

  document.getElementById("clearRouteBtn").addEventListener("click", () => {
    state.originId = null;
    state.destId = null;
    originInput.value = "";
    destInput.value = "";
    stopNavigation();
    state.activeRoute = null;
    layers.route.clearLayers();
    layers.pins.clearLayers();
    setRouteFocusMode(false);
    document.getElementById("routeResult").classList.add("hidden");
    document.getElementById("presetsSection").classList.remove("hidden");
    map.setView(data.center, data.zoom);
  });

  // Modos de rota
  document.querySelectorAll(".mode-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".mode-btn").forEach((b) => {
        b.classList.remove("active");
        b.setAttribute("aria-checked", "false");
      });
      btn.classList.add("active");
      btn.setAttribute("aria-checked", "true");
      state.mode = btn.dataset.mode;

      if (state.originId && state.destId) {
        calculateAndRenderRoute();
      }
    });
  });

  // Rotas populares (presets)
  document.querySelectorAll(".preset-card").forEach((card) => {
    card.addEventListener("click", () => {
      setPoint("origin", card.dataset.from);
      setPoint("dest", card.dataset.to);
      calculateAndRenderRoute();
    });
  });

  // Seleção direta no mapa
  const pickBanner = document.getElementById("pickBanner");
  const pickBannerText = document.getElementById("pickBannerText");
  const pickOriginBtn = document.getElementById("pickOriginBtn");
  const pickDestBtn = document.getElementById("pickDestBtn");

  const addReportBtn = document.getElementById("addReportBtn");

  function setPickMode(target) {
    state.pickTarget = target;
    pickOriginBtn.classList.toggle("active", target === "origin");
    pickDestBtn.classList.toggle("active", target === "dest");
    addReportBtn.classList.toggle("active", target === "report");

    if (target) {
      if (target === "origin") {
        pickBannerText.textContent = "Toque no mapa para escolher a partida.";
      } else if (target === "dest") {
        pickBannerText.textContent = "Toque no mapa para escolher a chegada.";
      } else {
        pickBannerText.textContent = "Toque no mapa onde deseja marcar o ponto.";
      }
      pickBanner.classList.remove("hidden");
      map.getContainer().style.cursor = "crosshair";
      // No mobile, recolhe o painel para facilitar tocar no mapa
      if (target === "report" && window.innerWidth <= 820) {
        sidebar.classList.add("collapsed");
        sidebarToggle.setAttribute("aria-expanded", "false");
        setTimeout(() => map.invalidateSize(), 220);
      }
    } else {
      pickBanner.classList.add("hidden");
      map.getContainer().style.cursor = "";
    }
  }

  pickOriginBtn.addEventListener("click", () =>
    setPickMode(state.pickTarget === "origin" ? null : "origin")
  );
  pickDestBtn.addEventListener("click", () =>
    setPickMode(state.pickTarget === "dest" ? null : "dest")
  );
  addReportBtn.addEventListener("click", () =>
    setPickMode(state.pickTarget === "report" ? null : "report")
  );
  document.getElementById("cancelPickBtn").addEventListener("click", () => setPickMode(null));

  map.on("click", (e) => {
    if (!state.pickTarget) return;

    if (state.pickTarget === "report") {
      setPickMode(null);
      openReportModal(e.latlng.lat, e.latlng.lng);
      return;
    }

    const nearest = findNearestNode(e.latlng.lat, e.latlng.lng);
    if (nearest.id) {
      setPoint(state.pickTarget, nearest.id);
      showToast(`Ponto mais próximo selecionado: ${data.nodes[nearest.id].name}`);
      const doneBoth = state.originId && state.destId;
      setPickMode(null);
      if (doneBoth) {
        calculateAndRenderRoute();
      }
    }
  });

  // Geolocalização do usuário
  document.getElementById("geolocateBtn").addEventListener("click", () => {
    if (!navigator.geolocation) {
      showToast("Geolocalização não disponível neste navegador.");
      return;
    }
    showToast("Buscando sua localização...");
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const { latitude, longitude } = pos.coords;
        const nearest = findNearestNode(latitude, longitude);
        if (nearest.id) {
          setPoint("origin", nearest.id);
          map.setView([data.nodes[nearest.id].lat, data.nodes[nearest.id].lng], 14);
          showToast(`Partida definida: ${data.nodes[nearest.id].name}`);
        }
      },
      () => {
        showToast("Não foi possível obter sua localização. Selecione no mapa ou busque um bairro.");
      },
      { timeout: 8000 }
    );
  });

  // Toggle de camadas
  function bindLayerToggle(checkboxId, layerKey) {
    document.getElementById(checkboxId).addEventListener("change", (e) => {
      if (e.target.checked) {
        map.addLayer(layers[layerKey]);
      } else {
        map.removeLayer(layers[layerKey]);
      }
    });
  }
  bindLayerToggle("layerCiclovia", "ciclovia");
  bindLayerToggle("layerCiclofaixa", "ciclofaixa");
  bindLayerToggle("layerCompartilhada", "compartilhada");
  bindLayerToggle("layerReports", "reports");

  // Toggle mobile sidebar
  const sidebar = document.getElementById("sidebar");
  const sidebarToggle = document.getElementById("sidebarToggle");
  sidebarToggle.addEventListener("click", () => {
    const collapsed = sidebar.classList.toggle("collapsed");
    sidebarToggle.setAttribute("aria-expanded", String(!collapsed));
    setTimeout(() => map.invalidateSize(), 250);
  });

  // Carregamento opcional de ciclovias extras via OpenStreetMap (Overpass API)
  const osmBtn = document.getElementById("osmSyncBtn");
  const osmLabel = document.getElementById("osmSyncLabel");

  osmBtn.addEventListener("click", async () => {
    if (state.osmLoaded) {
      showToast("Os dados extras do OpenStreetMap já estão carregados.");
      return;
    }
    osmBtn.disabled = true;
    osmLabel.textContent = "Consultando OpenStreetMap...";

    const query = `
      [out:json][timeout:18];
      (
        way["highway"="cycleway"](-9.73,-35.82,-9.52,-35.65);
        way["cycleway"~"lane|track|opposite_lane"](-9.73,-35.82,-9.52,-35.65);
      );
      out geom;
    `;

    try {
      const resp = await fetch("https://overpass-api.de/api/interpreter", {
        method: "POST",
        body: "data=" + encodeURIComponent(query)
      });
      if (!resp.ok) throw new Error("HTTP " + resp.status);
      const json = await resp.json();

      let count = 0;
      (json.elements || []).forEach((el) => {
        if (el.type === "way" && Array.isArray(el.geometry) && el.geometry.length >= 2) {
          const coords = el.geometry.map((pt) => [pt.lat, pt.lon]);
          const isCycleway = el.tags && el.tags.highway === "cycleway";
          L.polyline(coords, {
            color: isCycleway ? "#10b981" : "#f59e0b",
            weight: 2.5,
            opacity: 0.45
          })
            .bindPopup(
              `<div class="popup-title">${(el.tags && el.tags.name) || "Trecho OpenStreetMap"}</div>
               <div>Tipo: ${isCycleway ? "Ciclovia (OSM)" : "Ciclofaixa (OSM)"}</div>`
            )
            .addTo(layers.osmExtra);
          count++;
        }
      });

      state.osmLoaded = true;
      osmLabel.textContent = `${count} trechos OSM carregados`;
      showToast(`Pronto! ${count} trechos adicionais do OpenStreetMap exibidos.`);
    } catch (err) {
      osmBtn.disabled = false;
      osmLabel.textContent = "Tentar novamente (OpenStreetMap)";
      showToast("Não foi possível consultar o OpenStreetMap agora. A malha local continua ativa.");
    }
  });
  // =========================================================================
  // Sistema de Navegação (Simulação + GPS ao vivo + Voz em pt-BR)
  // =========================================================================
  const navHud = document.getElementById("navHud");
  const navModePill = document.getElementById("navModePill");
  const navStepDist = document.getElementById("navStepDist");
  const navInstruction = document.getElementById("navInstruction");
  const navSubInstruction = document.getElementById("navSubInstruction");
  const navProgressFill = document.getElementById("navProgressFill");
  const navRemainDist = document.getElementById("navRemainDist");
  const navRemainTime = document.getElementById("navRemainTime");
  const navVoiceBtn = document.getElementById("navVoiceBtn");
  const navPauseBtn = document.getElementById("navPauseBtn");
  const navArrowBox = document.getElementById("navArrowBox");

  function speakText(text) {
    if (!state.nav.voice || !("speechSynthesis" in window)) return;
    try {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(text);
      utter.lang = "pt-BR";
      utter.rate = 1.05;
      window.speechSynthesis.speak(utter);
    } catch (_) {
      // Silencia erro caso navegador bloqueie fala automática
    }
  }

  function formatMetersOrKm(km) {
    if (km < 1) return `${Math.max(0, Math.round(km * 1000))} m`;
    return formatKm(km);
  }

  function getPointAtDistance(route, distKm) {
    const { fullCoords, cumulativeKm, totalKm } = route;
    const clamped = Math.max(0, Math.min(distKm, totalKm));
    for (let i = 1; i < cumulativeKm.length; i++) {
      if (clamped <= cumulativeKm[i]) {
        const segStart = cumulativeKm[i - 1];
        const segEnd = cumulativeKm[i];
        const span = segEnd - segStart;
        const t = span > 0 ? (clamped - segStart) / span : 0;
        const lat = fullCoords[i - 1][0] + (fullCoords[i][0] - fullCoords[i - 1][0]) * t;
        const lng = fullCoords[i - 1][1] + (fullCoords[i][1] - fullCoords[i - 1][1]) * t;
        return [lat, lng];
      }
    }
    return fullCoords[fullCoords.length - 1];
  }

  function findClosestDistanceOnRoute(route, lat, lng) {
    const { fullCoords, cumulativeKm } = route;
    let bestDistToPoint = Infinity;
    let bestRouteKm = 0;

    for (let i = 0; i < fullCoords.length; i++) {
      const d = haversineKm(lat, lng, fullCoords[i][0], fullCoords[i][1]);
      if (d < bestDistToPoint) {
        bestDistToPoint = d;
        bestRouteKm = cumulativeKm[i];
      }
    }
    return bestRouteKm;
  }

  const mapContainer = document.querySelector(".map-container");
  const navCamBtn = document.getElementById("navCamBtn");

  function calculateBearing(lat1, lon1, lat2, lon2) {
    const toRad = (deg) => (deg * Math.PI) / 180;
    const toDeg = (rad) => (rad * 180) / Math.PI;
    const phi1 = toRad(lat1);
    const phi2 = toRad(lat2);
    const dLambda = toRad(lon2 - lon1);
    const y = Math.sin(dLambda) * Math.cos(phi2);
    const x =
      Math.cos(phi1) * Math.sin(phi2) -
      Math.sin(phi1) * Math.cos(phi2) * Math.cos(dLambda);
    return (toDeg(Math.atan2(y, x)) + 360) % 360;
  }

  function applyCameraMode() {
    const enable3d = state.nav.active && state.nav.thirdPerson;
    mapContainer.classList.toggle("nav-3d-mode", enable3d);
    navCamBtn.classList.toggle("active", state.nav.thirdPerson);
    navCamBtn.textContent = state.nav.thirdPerson ? "3ª Pessoa" : "2D";
  }

  function getBikeMarkerHtml(bearingDeg) {
    return `
      <div class="cyclist-marker" aria-label="Sua bicicleta">
        <div class="cyclist-heading-wrap" style="transform: rotate(${bearingDeg.toFixed(1)}deg)">
          <div class="cyclist-cone"></div>
          <div class="cyclist-pulse"></div>
        </div>
        <div class="cyclist-bike-badge">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <circle cx="5.5" cy="17.5" r="3.5" />
            <circle cx="18.5" cy="17.5" r="3.5" />
            <path d="M15 6a1 1 0 1 0 0-2 1 1 0 0 0 0 2zm-3 11.5V14l-3-3 4-3 2 3h2" />
          </svg>
        </div>
      </div>
    `;
  }

  function updateCyclistMarker(latlng, bearingDeg = state.nav.lastBearing) {
    state.nav.lastBearing = bearingDeg;
    if (!state.nav.marker) {
      state.nav.marker = L.marker(latlng, {
        icon: L.divIcon({
          className: "",
          html: getBikeMarkerHtml(bearingDeg),
          iconSize: [56, 56],
          iconAnchor: [28, 28]
        }),
        zIndexOffset: 900
      }).addTo(layers.pins);
    } else {
      state.nav.marker.setLatLng(latlng);
      const el = state.nav.marker.getElement();
      const wrap = el && el.querySelector(".cyclist-heading-wrap");
      if (wrap) {
        wrap.style.transform = `rotate(${bearingDeg.toFixed(1)}deg)`;
      }
    }
  }

  function highlightActiveStep(stepIdx) {
    const items = document.querySelectorAll("#routeSteps .step-item");
    items.forEach((el, i) => {
      el.classList.toggle("active-step", i === stepIdx);
    });
    if (items[stepIdx]) {
      items[stepIdx].scrollIntoView({ behavior: "smooth", block: "nearest" });
    }
  }

  function updateNavigationUI(progressKm, announceChange = true) {
    const route = state.activeRoute;
    if (!route) return;

    const clamped = Math.max(0, Math.min(progressKm, route.totalKm));
    const remainKm = Math.max(0, route.totalKm - clamped);
    const pct = route.totalKm > 0 ? Math.min(100, (clamped / route.totalKm) * 100) : 100;

    navProgressFill.style.width = `${pct.toFixed(1)}%`;
    navRemainDist.textContent = formatKm(remainKm);
    navRemainTime.textContent = remainKm < 0.05 ? "Chegando" : formatTime(remainKm);

    // Identifica trecho atual
    let stepIdx = route.stepRanges.length - 1;
    for (let i = 0; i < route.stepRanges.length; i++) {
      if (clamped <= route.stepRanges[i].endKm + 0.001) {
        stepIdx = i;
        break;
      }
    }

    const step = route.stepRanges[stepIdx];
    const meta = TYPE_META[step.type];
    const distLeftInStep = Math.max(0, step.endKm - clamped);

    navArrowBox.style.background = meta.color;
    navStepDist.textContent = formatMetersOrKm(distLeftInStep);
    navInstruction.textContent = `Siga por ${step.name}`;
    navSubInstruction.textContent = `${meta.label} • Piso: ${step.surface} • Iluminação: ${step.lighting}`;

    if (stepIdx !== state.nav.currentStepIdx) {
      state.nav.currentStepIdx = stepIdx;
      highlightActiveStep(stepIdx);
      if (announceChange) {
        speakText(
          stepIdx === 0
            ? `Iniciando navegação. Siga por ${step.name}.`
            : `Agora siga por ${step.name}.`
        );
      }
    }
  }

  function finishNavigation() {
    const destName = state.destId && data.nodes[state.destId] ? data.nodes[state.destId].name : "seu destino";
    navInstruction.textContent = `Você chegou em ${destName}!`;
    navSubInstruction.textContent = "Navegação concluída com sucesso.";
    navStepDist.textContent = "0 m";
    navProgressFill.style.width = "100%";
    navRemainDist.textContent = "0,0 km";
    navRemainTime.textContent = "Chegou";
    speakText(`Você chegou ao seu destino: ${destName}.`);
    showToast(`Você chegou em ${destName}!`);

    if (state.nav.rafId) {
      cancelAnimationFrame(state.nav.rafId);
      state.nav.rafId = null;
    }
    navPauseBtn.classList.add("hidden");
  }

  function stopNavigation() {
    state.nav.active = false;
    state.nav.paused = false;
    state.nav.mode = null;
    state.nav.currentStepIdx = -1;
    state.nav.progressDist = 0;

    if (state.nav.rafId) {
      cancelAnimationFrame(state.nav.rafId);
      state.nav.rafId = null;
    }
    if (state.nav.watchId !== null && navigator.geolocation) {
      navigator.geolocation.clearWatch(state.nav.watchId);
      state.nav.watchId = null;
    }
    if (state.nav.marker) {
      layers.pins.removeLayer(state.nav.marker);
      state.nav.marker = null;
    }
    if ("speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }

    applyCameraMode();
    navHud.classList.add("hidden");
    navPauseBtn.classList.remove("hidden");
    navPauseBtn.textContent = "Pausar";
    document.querySelectorAll("#routeSteps .step-item").forEach((el) => {
      el.classList.remove("active-step");
    });
  }

  function runSimulationFrame(ts) {
    if (!state.nav.active || state.nav.mode !== "sim" || state.nav.paused) return;
    if (!state.nav.lastFrameTs) state.nav.lastFrameTs = ts;
    const dtSec = Math.min(0.25, (ts - state.nav.lastFrameTs) / 1000);
    state.nav.lastFrameTs = ts;

    const route = state.activeRoute;
    // Simula a rota inteira em ~20 a 32 segundos dependendo da extensão
    const simSpeedKmPerSec = Math.max(0.18, route.totalKm / 26);
    state.nav.progressDist += simSpeedKmPerSec * dtSec;

    if (state.nav.progressDist >= route.totalKm) {
      state.nav.progressDist = route.totalKm;
      const endPt = getPointAtDistance(route, route.totalKm);
      updateCyclistMarker(endPt, state.nav.lastBearing);
      map.panTo(endPt, { animate: true });
      finishNavigation();
      return;
    }

    const pt = getPointAtDistance(route, state.nav.progressDist);
    const aheadPt = getPointAtDistance(route, Math.min(route.totalKm, state.nav.progressDist + 0.14));
    const bearing = calculateBearing(pt[0], pt[1], aheadPt[0], aheadPt[1]);

    updateCyclistMarker(pt, bearing);
    // Câmera de 3ª pessoa foca ligeiramente à frente da bicicleta
    const camTarget = state.nav.thirdPerson
      ? getPointAtDistance(route, Math.min(route.totalKm, state.nav.progressDist + 0.22))
      : pt;
    map.panTo(camTarget, { animate: false });
    updateNavigationUI(state.nav.progressDist, true);

    state.nav.rafId = requestAnimationFrame(runSimulationFrame);
  }

  function collapseSidebarForMobileNav() {
    if (window.innerWidth <= 820) {
      sidebar.classList.add("collapsed");
      sidebarToggle.setAttribute("aria-expanded", "false");
      setTimeout(() => map.invalidateSize(), 260);
    }
  }

  function startSimulationNavigation() {
    if (!state.activeRoute) {
      showToast("Trace uma rota primeiro para iniciar a navegação.");
      return;
    }
    stopNavigation();
    collapseSidebarForMobileNav();
    state.nav.active = true;
    state.nav.mode = "sim";
    state.nav.paused = false;
    state.nav.progressDist = 0;
    state.nav.lastFrameTs = 0;

    navModePill.textContent = "Simulação";
    navPauseBtn.classList.remove("hidden");
    navPauseBtn.textContent = "Pausar";
    navHud.classList.remove("hidden");
    applyCameraMode();

    const startPt = state.activeRoute.fullCoords[0];
    const nextPt = getPointAtDistance(state.activeRoute, Math.min(state.activeRoute.totalKm, 0.14));
    const startBearing = calculateBearing(startPt[0], startPt[1], nextPt[0], nextPt[1]);
    updateCyclistMarker(startPt, startBearing);
    map.setView(startPt, 16, { animate: true });
    updateNavigationUI(0, true);

    state.nav.rafId = requestAnimationFrame(runSimulationFrame);
  }

  function startGpsNavigation() {
    if (!state.activeRoute) {
      showToast("Trace uma rota primeiro para iniciar a navegação.");
      return;
    }
    if (!navigator.geolocation) {
      showToast("GPS não disponível neste dispositivo. Use o modo Simular navegação.");
      return;
    }

    stopNavigation();
    collapseSidebarForMobileNav();
    state.nav.active = true;
    state.nav.mode = "gps";
    navModePill.textContent = "GPS ao vivo";
    navPauseBtn.classList.add("hidden");
    navHud.classList.remove("hidden");
    applyCameraMode();

    const startPt = state.activeRoute.fullCoords[0];
    const nextPt = getPointAtDistance(state.activeRoute, Math.min(state.activeRoute.totalKm, 0.14));
    const startBearing = calculateBearing(startPt[0], startPt[1], nextPt[0], nextPt[1]);
    updateCyclistMarker(startPt, startBearing);
    map.setView(startPt, 16, { animate: true });
    updateNavigationUI(0, true);
    showToast("Aguardando sinal do GPS...");

    state.nav.watchId = navigator.geolocation.watchPosition(
      (pos) => {
        if (!state.nav.active || state.nav.mode !== "gps") return;
        const { latitude, longitude, heading } = pos.coords;
        const routeKm = findClosestDistanceOnRoute(state.activeRoute, latitude, longitude);
        const aheadPt = getPointAtDistance(state.activeRoute, Math.min(state.activeRoute.totalKm, routeKm + 0.14));
        const bearing =
          typeof heading === "number" && !Number.isNaN(heading)
            ? heading
            : calculateBearing(latitude, longitude, aheadPt[0], aheadPt[1]);

        updateCyclistMarker([latitude, longitude], bearing);
        map.panTo(state.nav.thirdPerson ? aheadPt : [latitude, longitude], { animate: true });

        state.nav.progressDist = routeKm;
        updateNavigationUI(routeKm, true);

        if (routeKm >= state.activeRoute.totalKm - 0.05) {
          finishNavigation();
        }
      },
      () => {
        showToast("Não foi possível acessar o GPS. Tente o modo Simular navegação.");
        stopNavigation();
      },
      { enableHighAccuracy: true, maximumAge: 3000, timeout: 10000 }
    );
  }

  document.getElementById("startSimNavBtn").addEventListener("click", startSimulationNavigation);
  document.getElementById("startGpsNavBtn").addEventListener("click", startGpsNavigation);
  document.getElementById("navStopBtn").addEventListener("click", () => {
    stopNavigation();
    if (state.activeRoute) {
      const bounds = L.latLngBounds(state.activeRoute.fullCoords);
      map.fitBounds(bounds, { padding: [60, 60] });
    }
  });

  navCamBtn.addEventListener("click", () => {
    state.nav.thirdPerson = !state.nav.thirdPerson;
    applyCameraMode();
  });

  navPauseBtn.addEventListener("click", () => {
    if (!state.nav.active || state.nav.mode !== "sim") return;
    state.nav.paused = !state.nav.paused;
    navPauseBtn.textContent = state.nav.paused ? "Retomar" : "Pausar";
    if (!state.nav.paused) {
      state.nav.lastFrameTs = 0;
      state.nav.rafId = requestAnimationFrame(runSimulationFrame);
    }
  });

  navVoiceBtn.addEventListener("click", () => {
    state.nav.voice = !state.nav.voice;
    navVoiceBtn.classList.toggle("active", state.nav.voice);
    navVoiceBtn.textContent = state.nav.voice ? "Voz" : "Mudo";
    if (!state.nav.voice && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
  });

  // =========================================================================
  // Marcação Colaborativa de Pontos (persistido em localStorage)
  // =========================================================================
  const REPORTS_STORAGE_KEY = "ciclomaceio_user_reports_v1";
  const REPORT_META = {
    com_ciclovia: { label: "Com ciclovia", color: "#059669", badge: "C" },
    sem_ciclovia: { label: "Sem ciclovia", color: "#e11d48", badge: "S" },
    interditado: { label: "Interditado / Obra", color: "#ea580c", badge: "!" },
    perigo: { label: "Perigo / Buraco", color: "#7c3aed", badge: "▲" },
    bicicletario: { label: "Bicicletário / Apoio", color: "#0284c7", badge: "P" }
  };

  const reportModal = document.getElementById("reportModal");
  const reportForm = document.getElementById("reportForm");
  const reportCoordsLabel = document.getElementById("reportCoordsLabel");
  const reportTitleInput = document.getElementById("reportTitleInput");
  const reportDescInput = document.getElementById("reportDescInput");
  const reportCountEl = document.getElementById("reportCount");

  let pendingReportCoords = null;
  let userReports = loadReports();

  function escapeHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function loadReports() {
    try {
      const raw = localStorage.getItem(REPORTS_STORAGE_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch (_) {
      return [];
    }
  }

  function saveReports() {
    try {
      localStorage.setItem(REPORTS_STORAGE_KEY, JSON.stringify(userReports));
    } catch (_) {
      showToast("Não foi possível salvar no armazenamento local.");
    }
  }

  function renderReports() {
    layers.reports.clearLayers();
    reportCountEl.textContent = String(userReports.length);

    userReports.forEach((rep) => {
      const meta = REPORT_META[rep.type] || REPORT_META.sem_ciclovia;
      const marker = L.marker([rep.lat, rep.lng], {
        icon: L.divIcon({
          className: "",
          html: `<div class="report-pin" style="background:${meta.color}" title="${meta.label}">${meta.badge}</div>`,
          iconSize: [24, 24],
          iconAnchor: [12, 12]
        }),
        zIndexOffset: 700
      });

      const popupEl = document.createElement("div");
      const titleText = rep.title ? escapeHtml(rep.title) : meta.label;
      const descHtml = rep.description
        ? `<div style="margin-top:4px;color:#334155;">${escapeHtml(rep.description)}</div>`
        : "";
      const dateStr = rep.createdAt
        ? new Date(rep.createdAt).toLocaleDateString("pt-BR")
        : "";

      popupEl.innerHTML = `
        <div class="popup-tag" style="background:${meta.color}">${meta.label}</div>
        <div class="popup-title">${titleText}</div>
        ${descHtml}
        <div style="margin-top:5px;font-size:0.7rem;color:#64748b;">
          Marcado em ${dateStr || "hoje"}
        </div>
        <button type="button" class="popup-delete-btn" data-id="${rep.id}">Remover marcação</button>
      `;

      popupEl.querySelector(".popup-delete-btn").addEventListener("click", () => {
        userReports = userReports.filter((item) => item.id !== rep.id);
        saveReports();
        renderReports();
        showToast("Marcação removida.");
      });

      marker.bindPopup(popupEl);
      marker.addTo(layers.reports);
    });
  }

  function openReportModal(lat, lng) {
    pendingReportCoords = { lat, lng };
    reportCoordsLabel.textContent = `Coordenadas: ${lat.toFixed(5)}, ${lng.toFixed(5)}`;
    reportTitleInput.value = "";
    reportDescInput.value = "";
    reportModal.classList.remove("hidden");
  }

  function closeReportModal() {
    pendingReportCoords = null;
    reportModal.classList.add("hidden");
  }

  document.getElementById("reportCloseBtn").addEventListener("click", closeReportModal);
  document.getElementById("reportCancelBtn").addEventListener("click", closeReportModal);
  document.getElementById("reportModalBackdrop").addEventListener("click", closeReportModal);

  reportForm.addEventListener("submit", (e) => {
    e.preventDefault();
    if (!pendingReportCoords) return;

    const checked = reportForm.querySelector('input[name="reportType"]:checked');
    const type = checked ? checked.value : "sem_ciclovia";

    userReports.push({
      id: "rep_" + Date.now() + "_" + Math.floor(Math.random() * 1000),
      type,
      lat: pendingReportCoords.lat,
      lng: pendingReportCoords.lng,
      title: reportTitleInput.value.trim(),
      description: reportDescInput.value.trim(),
      createdAt: new Date().toISOString()
    });

    saveReports();
    renderReports();
    closeReportModal();
    showToast(`Ponto marcado como "${REPORT_META[type].label}"!`);
  });

  renderReports();
})();
