const backendURL = "https://proyecto-nasa-backend-f5am.onrender.com";

const nombreEl = document.getElementById("nombre");
const diametroEl = document.getElementById("diametro");
const velocidadEl = document.getElementById("velocidad");
const energiaEl = document.getElementById("energia");
const magnitudEl = document.getElementById("magnitud");
const craterEl = document.getElementById("crater");

const simulateBtn = document.getElementById("simulateBtn");
const asteroidSelect = document.getElementById("asteroidSelect");

let map = L.map("map").setView([0, 0], 2);
L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
  attribution: "© OpenStreetMap",
}).addTo(map);

let impactMarker;
let layers = { crater: null, onda: null, fuego: null, tsunami: null };

// 🚀 Cargar lista de asteroides
async function cargarAsteroides() {
  const res = await fetch(`${backendURL}/asteroides`);
  const data = await res.json();
  asteroidSelect.innerHTML = "";
  data.forEach(a => {
    const option = document.createElement("option");
    option.value = a.id;
    option.textContent = a.nombre;
    asteroidSelect.appendChild(option);
  });
}

// 🎛 Manejo de checkboxes
function toggleLayer(layerName, checked) {
  if (layers[layerName]) {
    if (checked) map.addLayer(layers[layerName]);
    else map.removeLayer(layers[layerName]);
  }
}
document.getElementById("chkCrater").addEventListener("change", e => toggleLayer("crater", e.target.checked));
document.getElementById("chkOnda").addEventListener("change", e => toggleLayer("onda", e.target.checked));
document.getElementById("chkFuego").addEventListener("change", e => toggleLayer("fuego", e.target.checked));
document.getElementById("chkTsunami").addEventListener("change", e => toggleLayer("tsunami", e.target.checked));

// 🎬 Animación de expansión
function animateCircle(lat, lon, maxRadius, color, opacity, steps = 30, duration = 1500) {
  let step = 0;
  const circle = L.circle([lat, lon], { radius: 0, color, fillOpacity: opacity }).addTo(map);
  const interval = setInterval(() => {
    step++;
    const radius = (maxRadius * step) / steps;
    circle.setRadius(radius);
    if (step >= steps) clearInterval(interval);
  }, duration / steps);
  return circle;
}

// 📊 Mostrar impacto
function mostrarImpactoEnMapa(data) {
  const { lat, lon, energia_megatones } = data;

  // Limpieza
  if (impactMarker) map.removeLayer(impactMarker);
  Object.values(layers).forEach(layer => { if (layer) map.removeLayer(layer); });

  impactMarker = L.marker([lat, lon]).addTo(map)
    .bindPopup("💥 Impacto en este punto")
    .openPopup();

  // Escalado por energía
  const escala = Math.min(1, energia_megatones / 1000); // hasta 1000 Mt
  const opacidad = 0.2 + escala * 0.5;

  // 🟠 Cráter
  layers.crater = animateCircle(lat, lon, data.diametro_crater_km * 500, "orange", opacidad);

  // 🔴 Onda expansiva
  layers.onda = animateCircle(lat, lon, data.radio_onda_km * 1000, "red", opacidad);

  // 🟡 Bola de fuego
  layers.fuego = animateCircle(lat, lon, data.radio_fuego_km * 1000, "yellow", opacidad * 0.7);

  // 🔵 Tsunami (si aplica)
  if (data.radio_tsunami_km > 0) {
    layers.tsunami = animateCircle(lat, lon, data.radio_tsunami_km * 1000, "blue", opacidad * 0.6);
  }

  map.setView([lat, lon], 3);
}



function mostrarResultados(data) {
  nombreEl.textContent = data.nombre;
  diametroEl.textContent = data.diametro_km.toFixed(3);
  velocidadEl.textContent = data.velocidad_kms.toFixed(2);
  energiaEl.textContent = data.energia_megatones.toFixed(2) + " Mt";
  magnitudEl.textContent = data.magnitud_sismica;
  craterEl.textContent = data.diametro_crater_km;
}


// 🚀 Botón simular
simulateBtn.addEventListener("click", async () => {
  const id = asteroidSelect.value;
  if (!id) return alert("Selecciona un asteroide.");

  const lat = Math.random() * 140 - 70;
  const lon = Math.random() * 360 - 180;

  const res = await fetch(`${backendURL}/impacto?asteroid_id=${id}&lat=${lat}&lon=${lon}`);
  const data = await res.json();

  if (data.error) return alert("Error: " + data.error);

  mostrarResultados(data);
  mostrarImpactoEnMapa(data);
});



window.onload = cargarAsteroides;
