import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { EXRLoader } from 'three/examples/jsm/loaders/EXRLoader.js';
import { RGBELoader } from 'three/examples/jsm/loaders/RGBELoader.js';
import { Box, RotateCw, ZoomIn, Maximize2 } from 'lucide-react';

interface ProductViewer3DProps {
  modelPath?: string;
  productName?: string;
  selectedColor?: 'preto' | 'branco' | 'madeira';
}

const ProductViewer3D = ({
  modelPath = '/models/RecordPlayer.glb',
  productName = 'Produto',
  selectedColor = 'preto',
}: ProductViewer3DProps) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const modelRef = useRef<THREE.Group | null>(null);
  const marbleMaterialRef = useRef<THREE.MeshStandardMaterial | null>(null);
  const baseMeshesRef = useRef<Array<{ mesh: THREE.Mesh; originalMaterial: THREE.Material | THREE.Material[]; index: number }>>([]);
  const clickableMeshesRef = useRef<THREE.Object3D[]>([]);
  const raycasterRef = useRef<THREE.Raycaster | null>(null);
  const lidRef = useRef<THREE.Object3D | null>(null);
  const lidBaseRotationXRef = useRef<number>(0);
  const lidOpenRef = useRef<boolean>(false);
  const isAnimatingRef = useRef<boolean>(false);
  
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  const toggleFullscreen = () => setIsFullscreen((prev) => !prev);

  // Carregar texturas Marble apenas uma vez
  useEffect(() => {
    if (!marbleMaterialRef.current) {
      const TextureLoaderMarble = new THREE.TextureLoader();
      const marbleBaseColor = TextureLoaderMarble.load("/materials/Marble/Marble_White_006_basecolor.jpg");
      const marbleAO = TextureLoaderMarble.load("/materials/Marble/Marble_White_006_ambientOcclusion.jpg");    
      const marbleNormal = TextureLoaderMarble.load("/materials/Marble/Marble_White_006_normal.jpg");
      const marbleHeight = TextureLoaderMarble.load("/materials/Marble/Marble_White_006_height.jpg");

      marbleMaterialRef.current = new THREE.MeshStandardMaterial({
        map: marbleBaseColor,
        aoMap: marbleAO,
        normalMap: marbleNormal,
        bumpMap: marbleHeight,
        side: THREE.DoubleSide,
      });
    }
  }, []);

  // Atualizar material quando a cor muda (sem refresh da cena)
  useEffect(() => {
    if (baseMeshesRef.current.length === 0 || !marbleMaterialRef.current) return;

    baseMeshesRef.current.forEach(({ mesh, originalMaterial, index }) => {
      if (selectedColor === 'branco') {
        if (Array.isArray(mesh.material)) {
          mesh.material[index] = marbleMaterialRef.current!;
        } else {
          mesh.material = marbleMaterialRef.current!;
        }
      } else {
        // Restaurar material original
        if (Array.isArray(mesh.material)) {
          mesh.material[index] = Array.isArray(originalMaterial) ? originalMaterial[index] : originalMaterial;
        } else {
          mesh.material = originalMaterial as THREE.Material;
        }
      }
    });
  }, [selectedColor]);

  useEffect(() => {
    if (!containerRef.current) return;

    const container = containerRef.current;
    const width = container.clientWidth;
    const height = container.clientHeight;

    // ===== CENA =====
    const scene = new THREE.Scene();
    scene.background = null;

    // ===== CÂMERA =====
    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 1000);
    camera.position.set(2.5, 1.2, 2.5);
    cameraRef.current = camera;

    // ===== RENDERIZADOR =====
    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.0;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    rendererRef.current = renderer;
    raycasterRef.current = new THREE.Raycaster();
    
    // SOMBRAS
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    
    container.appendChild(renderer.domElement);

    // ===== ILUMINAÇÃO =====
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.6);
    scene.add(ambientLight);

    // Luz principal com sombra
    const mainLight = new THREE.DirectionalLight(0xffffff, 1.0);
    mainLight.position.set(3, 6, 3);
    mainLight.castShadow = true;
    mainLight.shadow.mapSize.width = 2048;
    mainLight.shadow.mapSize.height = 2048;
    mainLight.shadow.camera.near = 0.5;
    mainLight.shadow.camera.far = 20;
    mainLight.shadow.camera.left = -3;
    mainLight.shadow.camera.right = 3;
    mainLight.shadow.camera.top = 3;
    mainLight.shadow.camera.bottom = -3;
    mainLight.shadow.bias = -0.0001;
    mainLight.shadow.normalBias = 0.02;
    scene.add(mainLight);

    // Luz de preenchimento
    const fillLight = new THREE.DirectionalLight(0xffffff, 0.4);
    fillLight.position.set(-3, 4, -2);
    scene.add(fillLight);

    // ===== PLANO DE SOMBRAS =====
    const shadowPlaneGeometry = new THREE.PlaneGeometry(15, 15);
    const shadowPlaneMaterial = new THREE.ShadowMaterial({
      opacity: 0.25,
    });
    const shadowPlane = new THREE.Mesh(shadowPlaneGeometry, shadowPlaneMaterial);
    shadowPlane.rotation.x = -Math.PI / 2;
    shadowPlane.position.y = -0.5;
    shadowPlane.receiveShadow = true;
    scene.add(shadowPlane);

    // ===== HDRI ENVIRONMENT =====
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    pmremGenerator.compileEquirectangularShader();

    let envMap: THREE.Texture | null = null;

    const loadModel = () => {
      const loader = new GLTFLoader();
      loader.load(
        modelPath,
        (gltf) => {
          gltf.scene.traverse((child) => {
            if ((child as THREE.Mesh).isMesh) {
              const mesh = child as THREE.Mesh;
              
              if (mesh.material) {
                const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
                
                materials.forEach((mat, index) => {
                  const matName = (mat.name || mesh.name || '').toLowerCase();
                  
                  const isGlass = 
                    matName.includes('glass') ||
                    matName.includes('vidro') ||
                    matName.includes('tampa') ||
                    matName.includes('lid') ||
                    matName.includes('cover') ||
                    matName.includes('acrylic') ||
                    matName.includes('transparent') ||
                    matName.includes('clear') ||
                    (mat instanceof THREE.MeshPhysicalMaterial && mat.transmission > 0);

                  const isBase = 
                    matName.includes('base') ||
                    matName.includes('plataforma') ||
                    matName.includes('platform') ||
                    matName.includes('wood') ||
                    matName.includes('madeira');

                  const isLid =
                    matName.includes('lid') ||
                    matName.includes('tampa') ||
                    matName.includes('cover');

                  if (isGlass) {
                    // Vidro com transmission mas SEM thickness (evita distorção)
                    const glassMat = new THREE.MeshPhysicalMaterial({
                      color: new THREE.Color(0xffffff),
                      metalness: 0,
                      roughness: 0.0,
                      // Transmission para transparência real
                      transmission: 0.95,
                      thickness: 0, // ZERO = sem refração/distorção
                      ior: 1.5,
                      // Reflexos fortes
                      envMap: envMap,
                      envMapIntensity: 1.5,
                      reflectivity: 0.5,
                      // Specular para brilho
                      specularIntensity: 1.0,
                      specularColor: new THREE.Color(0xffffff),
                      // Config
                      transparent: true,
                      side: THREE.FrontSide,
                      depthWrite: false,
                    });

                    if (Array.isArray(mesh.material)) {
                      mesh.material[index] = glassMat;
                    } else {
                      mesh.material = glassMat;
                    }
                    
                    mesh.castShadow = false;
                    mesh.receiveShadow = false;
                    if (isLid) {
                      lidRef.current = mesh;
                      lidBaseRotationXRef.current = mesh.rotation.x;
                    }
                  } else if (isBase) {
                    baseMeshesRef.current.push({
                      mesh,
                      originalMaterial: Array.isArray(mesh.material) ? [...mesh.material] : mesh.material,
                      index
                    });
                    
                    if (selectedColor === 'branco' && marbleMaterialRef.current) {
                      if (Array.isArray(mesh.material)) {
                        mesh.material[index] = marbleMaterialRef.current;
                      } else {
                        mesh.material = marbleMaterialRef.current;
                      }
                    } else if (mat instanceof THREE.MeshStandardMaterial || mat instanceof THREE.MeshPhysicalMaterial) {
                      mat.envMap = envMap;
                      mat.envMapIntensity = 1.0;
                      mat.needsUpdate = true;
                    }
                    
                    mesh.castShadow = true;
                    mesh.receiveShadow = true;
                  } else {
                    if (mat instanceof THREE.MeshStandardMaterial || mat instanceof THREE.MeshPhysicalMaterial) {
                      mat.envMap = envMap;
                      mat.envMapIntensity = 1.0;
                      mat.needsUpdate = true;
                    }
                    
                    mesh.castShadow = true;
                    mesh.receiveShadow = true;
                  }
                });
              }
              clickableMeshesRef.current.push(mesh);
            }
          });

          // Centralização e escala
          const box = new THREE.Box3().setFromObject(gltf.scene);
          const size = box.getSize(new THREE.Vector3());
          const center = box.getCenter(new THREE.Vector3());
          const maxDim = Math.max(size.x, size.y, size.z);
          const scale = 1.8 / maxDim;

          gltf.scene.scale.multiplyScalar(scale);
          gltf.scene.position.sub(center.multiplyScalar(scale));

          const boxAfter = new THREE.Box3().setFromObject(gltf.scene);
          gltf.scene.position.y -= boxAfter.min.y;
          gltf.scene.position.y -= 0.5;

          shadowPlane.position.y = -0.5;

          modelRef.current = gltf.scene;
          scene.add(gltf.scene);
          setIsLoading(false);
        },
        undefined,
        (error) => {
          console.error('Erro ao carregar modelo:', error);
          setIsLoading(false);
        }
      );
    };

    // Carregar HDRI
    const exrLoader = new EXRLoader();
    exrLoader.load(
      '/hdri/room.exr',
      (texture) => {
        texture.mapping = THREE.EquirectangularReflectionMapping;
        envMap = pmremGenerator.fromEquirectangular(texture).texture;
        scene.environment = envMap;
        texture.dispose();
        pmremGenerator.dispose();
        loadModel();
      },
      undefined,
      () => {
        const rgbeLoader = new RGBELoader();
        rgbeLoader.load(
          '/hdri/room.hdr',
          (texture) => {
            texture.mapping = THREE.EquirectangularReflectionMapping;
            envMap = pmremGenerator.fromEquirectangular(texture).texture;
            scene.environment = envMap;
            texture.dispose();
            pmremGenerator.dispose();
            loadModel();
          },
          undefined,
          () => {
            console.warn('Sem HDRI');
            loadModel();
          }
        );
      }
    );

    // ===== CONTROLOS =====
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enablePan = false;
    controls.enableZoom = true;
    controls.minDistance = 1;
    controls.maxDistance = 6;
    controls.enableDamping = true;
    controls.dampingFactor = 0.05;
    controls.update();

    // ===== ANIMAÇÃO =====
    const animate = () => {
      requestAnimationFrame(animate);
      controls.update();
      renderer.render(scene, camera);
    };
    animate();

    // ===== RAYCAST CLICK HANDLER =====
    const handlePointerDown = (event: PointerEvent) => {
      if (!rendererRef.current || !cameraRef.current || !raycasterRef.current) return;
      const rect = rendererRef.current.domElement.getBoundingClientRect();
      const mouse = new THREE.Vector2(
        ((event.clientX - rect.left) / rect.width) * 2 - 1,
        -(((event.clientY - rect.top) / rect.height) * 2 - 1)
      );

      raycasterRef.current.setFromCamera(mouse, cameraRef.current);
      const intersects = raycasterRef.current.intersectObjects(clickableMeshesRef.current, true);
      if (intersects.length > 0) {
        const hitObj = intersects[0].object;
        let current: THREE.Object3D | null = hitObj;
        let nameToLog = current?.name || '';
        while (current && !nameToLog) {
          current = current.parent ?? null;
          nameToLog = current?.name || '';
        }
        // eslint-disable-next-line no-console
        console.log('Objeto clicado:', nameToLog || hitObj.name || '(sem nome)');

        // Se for a tampa, alternar animação
        const isOnLid = (() => {
          if (!lidRef.current) return false;
          let node: THREE.Object3D | null = hitObj;
          while (node) {
            if (node === lidRef.current) return true;
            node = node.parent ?? null;
          }
          return false;
        })();
        if (isOnLid) {
          toggleLidAnimation();
        }
      }
    };

    const toggleLidAnimation = () => {
      if (!lidRef.current || isAnimatingRef.current) return;
      isAnimatingRef.current = true;
      const start = performance.now();
      const duration = 600;
      const from = lidRef.current.rotation.x;
      const target = lidOpenRef.current ? lidBaseRotationXRef.current : lidBaseRotationXRef.current + 0.9;

      const step = (now: number) => {
        const progress = Math.min((now - start) / duration, 1);
        const eased = progress < 0.5 ? 2 * progress * progress : -1 + (4 - 2 * progress) * progress;
        lidRef.current!.rotation.x = from + (target - from) * eased;
        if (progress < 1) {
          requestAnimationFrame(step);
        } else {
          lidRef.current!.rotation.x = target;
          lidOpenRef.current = !lidOpenRef.current;
          isAnimatingRef.current = false;
        }
      };
      requestAnimationFrame(step);
    };

    renderer.domElement.addEventListener('pointerdown', handlePointerDown);

    // ===== RESIZE =====
    const handleResize = () => {
      if (!containerRef.current) return;
      const newWidth = containerRef.current.clientWidth;
      const newHeight = containerRef.current.clientHeight;
      camera.aspect = newWidth / newHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(newWidth, newHeight);
    };

    window.addEventListener('resize', handleResize);

    sceneRef.current = scene;

    return () => {
      window.removeEventListener('resize', handleResize);
      renderer.domElement.removeEventListener('pointerdown', handlePointerDown);
      controls.dispose();
      renderer.dispose();
      if (container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement);
      }
      baseMeshesRef.current = [];
      modelRef.current = null;
      sceneRef.current = null;
    };
  }, [modelPath]);

  return (
    <div
      className={`
        relative bg-gradient-to-b from-secondary to-secondary/50 rounded-xl overflow-hidden
        ${isFullscreen ? 'fixed inset-4 z-50' : 'aspect-square'}
      `}
    >
      {isFullscreen && (
        <div className="fixed inset-0 bg-black/80 -z-10" onClick={toggleFullscreen} />
      )}

      <div ref={containerRef} className="w-full h-full" />

      {isLoading && (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-muted-foreground">
          <RotateCw className="w-8 h-8 animate-spin" />
          <span className="text-sm">A carregar modelo 3D...</span>
        </div>
      )}

      <div className="absolute top-0 left-0 right-0 p-4 bg-gradient-to-b from-black/30 to-transparent">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-white">
            <Box className="w-5 h-5" />
            <span className="font-medium text-sm">Visualização 3D</span>
          </div>
          <button
            onClick={toggleFullscreen}
            className="p-2 rounded-full bg-white/20 hover:bg-white/30 text-white transition-colors"
            title={isFullscreen ? 'Sair do ecrã inteiro' : 'Ecrã inteiro'}
          >
            <Maximize2 className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className="absolute bottom-0 left-0 right-0 p-4 bg-gradient-to-t from-black/30 to-transparent">
        <div className="flex items-center justify-center gap-6 text-white/80 text-xs">
          <span className="flex items-center gap-1">
            <RotateCw className="w-3 h-3" /> Arrastar para rodar
          </span>
          <span className="flex items-center gap-1">
            <ZoomIn className="w-3 h-3" /> Scroll para zoom
          </span>
        </div>
      </div>

      {isFullscreen && (
        <button
          onClick={toggleFullscreen}
          className="absolute top-4 right-4 px-4 py-2 rounded-full bg-white/20 hover:bg-white/30 text-white text-sm font-medium transition-colors"
        >
          Fechar
        </button>
      )}
    </div>
  );
};

export default ProductViewer3D;