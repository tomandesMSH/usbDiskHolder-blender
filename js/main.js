import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { STLLoader } from "three/addons/loaders/STLLoader.js";

// 1. Vytvoření scény a kamery
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 1, 5000);
camera.position.set(150, 120, 200);

// 2. Inicializace rendereru
const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
renderer.setPixelRatio(window.devicePixelRatio);
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
document.getElementById("container3D").appendChild(renderer.domElement);

// 3. Aktivace OrbitControls (ovládání myší na kliknutí a tažení)
const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.05;
controls.autoRotate = true; // Model se pomalu otáčí, dokud na něj uživatel neklikne
controls.autoRotateSpeed = 1.0;
controls.addEventListener("start", () => (controls.autoRotate = false));

// 4. Podlaha s mřížkou (rozměry v milimetrech, 1 jednotka = 1 mm)
const grid = new THREE.GridHelper(300, 30, 0x555555, 0x333333);
scene.add(grid);

const ground = new THREE.Mesh(
  new THREE.PlaneGeometry(300, 300),
  new THREE.ShadowMaterial({ opacity: 0.35 })
);
ground.rotation.x = -Math.PI / 2;
ground.receiveShadow = true;
scene.add(ground);

// 5. Načtení 3D modelu (STL z tiskárny / Blenderu)
const loader = new STLLoader();
loader.load(
  "./USB_SD_Holder.stl", // Model umístěný vedle index.html
  function (geometry) {
    geometry.computeVertexNormals();

    const material = new THREE.MeshStandardMaterial({
      color: 0x2f8fff, // Barva filamentu
      roughness: 0.55,
      metalness: 0.05,
    });
    const holder = new THREE.Mesh(geometry, material);
    holder.castShadow = true;
    holder.receiveShadow = true;

    // STL má osu Z nahoru, three.js má osu Y nahoru → otočíme model
    holder.rotation.x = -Math.PI / 2;

    // Vycentrování modelu a položení na podlahu
    geometry.computeBoundingBox();
    const box = geometry.boundingBox;
    const center = new THREE.Vector3();
    box.getCenter(center);
    geometry.translate(-center.x, -center.y, -box.min.z);

    scene.add(holder);

    // Zobrazení rozměrů modelu
    const size = new THREE.Vector3();
    box.getSize(size);
    document.getElementById("dimensions").textContent =
      `Rozměry: ${size.x.toFixed(0)} × ${size.y.toFixed(0)} × ${size.z.toFixed(0)} mm`;

    // Kamera míří na střed modelu
    controls.target.set(0, size.z / 2, 0);
    controls.update();

    console.log("Model byl úspěšně načten!");
  },
  function (xhr) {
    if (xhr.total) console.log((xhr.loaded / xhr.total) * 100 + "% loaded");
  },
  function (error) {
    console.error("Chyba při načítání modelu:", error);
    document.getElementById("dimensions").textContent = "Model se nepodařilo načíst.";
  }
);

// 6. Osvětlení scény
// DirectionalLight funguje jako slunce (paralelní paprsky), pozice určuje směr, odkud svítí
const topLight = new THREE.DirectionalLight(0xffffff, 2.0);
topLight.position.set(100, 200, 100);
topLight.castShadow = true;
topLight.shadow.mapSize.set(2048, 2048);
topLight.shadow.camera.left = -150;
topLight.shadow.camera.right = 150;
topLight.shadow.camera.top = 150;
topLight.shadow.camera.bottom = -150;
scene.add(topLight);

// Slabší světlo zezadu, aby zadní strana modelu nebyla úplně černá
const backLight = new THREE.DirectionalLight(0xffffff, 0.6);
backLight.position.set(-100, 80, -150);
scene.add(backLight);

const ambientLight = new THREE.AmbientLight(0xffffff, 0.5);
scene.add(ambientLight);

// 7. Animační smyčka (vykreslování)
function animate() {
  requestAnimationFrame(animate);
  controls.update(); // Plynulý pohyb a automatické otáčení
  renderer.render(scene, camera);
}

// 8. Responzivita při změně velikosti okna prohlížeče
window.addEventListener("resize", function () {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

// Spuštění celé aplikace
animate();
