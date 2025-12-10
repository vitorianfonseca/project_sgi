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
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  const toggleFullscreen = () => setIsFullscreen((prev) => !prev);

  useEffect(() => {
    if (!containerRef.current) return;

    const container = containerRef.current;
    const width = container.clientWidth;
    const height = container.clientHeight;

    // ===== MATERIAIS =====
    const TextureLoaderMarble = new THREE.TextureLoader();
    const marbleBaseColor = TextureLoaderMarble.load("/materials/Marble/Marble_White_006_basecolor.jpg");

    const marbleAO = TextureLoaderMarble.load("/materials/Marble/Marble_White_006_ambientOcclusion.jpg");    

    const marbleNormal = TextureLoaderMarble.load("/materials/Marble/Marble_White_006_normal.jpg");

    const marbleHeight = TextureLoaderMarble.load("/materials/Marble/Marble_White_006_height.jpg");

    const Marble = new THREE.MeshStandardMaterial({
      map: marbleBaseColor,
      aoMap: marbleAO,
      normalMap: marbleNormal,
      bumpMap: marbleHeight,
      side: THREE.DoubleSide,
    });
    

    // ===== CENA =====
    const scene = new THREE.Scene();
    scene.background = null;

    // ===== CÂMERA =====
    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 1000);
    camera.position.set(2.5, 1.2, 2.5);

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
    
    // SOMBRAS DE ALTA QUALIDADE
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.VSMShadowMap; // Sombras mais suaves
    
    container.appendChild(renderer.domElement);

    // ===== ILUMINAÇÃO =====
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.5);
    scene.add(ambientLight);

    // Luz principal - sombra principal difusa
    const mainLight = new THREE.DirectionalLight(0xffffff, 1.0);
    mainLight.position.set(4, 8, 4);
    mainLight.castShadow = true;
    mainLight.shadow.mapSize.width = 2048;
    mainLight.shadow.mapSize.height = 2048;
    mainLight.shadow.camera.near = 0.1;
    mainLight.shadow.camera.far = 30;
    mainLight.shadow.camera.left = -4;
    mainLight.shadow.camera.right = 4;
    mainLight.shadow.camera.top = 4;
    mainLight.shadow.camera.bottom = -4;
    mainLight.shadow.bias = -0.0001;
    mainLight.shadow.blurSamples = 25;
    mainLight.shadow.radius = 8; // Sombra bem suave
    scene.add(mainLight);

    // Luz secundária - para sombra de contacto mais definida
    const contactLight = new THREE.DirectionalLight(0xffffff, 0.3);
    contactLight.position.set(0, 3, 0); // Mais perto, diretamente acima
    contactLight.castShadow = true;
    contactLight.shadow.mapSize.width = 1024;
    contactLight.shadow.mapSize.height = 1024;
    contactLight.shadow.camera.near = 0.1;
    contactLight.shadow.camera.far = 10;
    contactLight.shadow.camera.left = -3;
    contactLight.shadow.camera.right = 3;
    contactLight.shadow.camera.top = 3;
    contactLight.shadow.camera.bottom = -3;
    contactLight.shadow.bias = -0.0001;
    contactLight.shadow.radius = 2; // Mais nítida perto do objeto
    scene.add(contactLight);

    // Luz de preenchimento (sem sombra)
    const fillLight = new THREE.DirectionalLight(0xffffff, 0.4);
    fillLight.position.set(-3, 5, -2);
    scene.add(fillLight);

    // ===== PLANO DE SOMBRAS =====
    const shadowPlaneGeometry = new THREE.PlaneGeometry(20, 20);
    const shadowPlaneMaterial = new THREE.ShadowMaterial({
      opacity: 0.25,
      color: 0x000000,
    });
    const shadowPlane = new THREE.Mesh(shadowPlaneGeometry, shadowPlaneMaterial);
    shadowPlane.rotation.x = -Math.PI / 2;
    shadowPlane.position.y = -0.5;
    shadowPlane.receiveShadow = true;
    scene.add(shadowPlane);

    // ===== SOMBRA DE CONTACTO EXTRA (blob shadow) =====
    // Simula ambient occlusion no chão
    const contactShadowGeometry = new THREE.PlaneGeometry(2.5, 2.5);
    const contactShadowTexture = createContactShadowTexture();
    const contactShadowMaterial = new THREE.MeshBasicMaterial({
      map: contactShadowTexture,
      transparent: true,
      opacity: 0.4,
      depthWrite: false,
      blending: THREE.MultiplyBlending,
    });
    const contactShadow = new THREE.Mesh(contactShadowGeometry, contactShadowMaterial);
    contactShadow.rotation.x = -Math.PI / 2;
    contactShadow.position.y = -0.49; // Ligeiramente acima do plano de sombras
    scene.add(contactShadow);

    // Função para criar textura de sombra de contacto
    function createContactShadowTexture(): THREE.Texture {
      const size = 256;
      const canvas = document.createElement('canvas');
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext('2d')!;
      
      // Gradiente radial para sombra suave
      const gradient = ctx.createRadialGradient(
        size / 2, size / 2, 0,
        size / 2, size / 2, size / 2
      );
      gradient.addColorStop(0, 'rgba(0, 0, 0, 0.6)');
      gradient.addColorStop(0.4, 'rgba(0, 0, 0, 0.3)');
      gradient.addColorStop(0.7, 'rgba(0, 0, 0, 0.1)');
      gradient.addColorStop(1, 'rgba(0, 0, 0, 0)');
      
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, size, size);
      
      const texture = new THREE.CanvasTexture(canvas);
      texture.needsUpdate = true;
      return texture;
    }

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

                  if (isGlass) {
                    const glassMat = new THREE.MeshPhysicalMaterial({
                      color: new THREE.Color(0xffffff),
                      metalness: 0,
                      roughness: 0.02,
                      transmission: 0.95,
                      thickness: 0.1,
                      ior: 1.5,
                      envMap: envMap,
                      envMapIntensity: 1.5,
                      transparent: true,
                      opacity: 1,
                      side: THREE.FrontSide,
                      depthWrite: true,
                    });

                    if (Array.isArray(mesh.material)) {
                      mesh.material[index] = glassMat;
                    } else {
                      mesh.material = glassMat;
                    }
                    
                    // Vidro com sombra mais subtil
                    mesh.castShadow = true;
                    mesh.receiveShadow = false;
                  } else if (isBase && selectedColor === 'branco') {
                    // Aplicar material Marble à base quando a cor é branco
                    if (Array.isArray(mesh.material)) {
                      mesh.material[index] = Marble;
                    } else {
                      mesh.material = Marble;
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

          // Posicionar planos de sombra
          shadowPlane.position.y = -0.5;
          contactShadow.position.y = -0.49;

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

    return () => {
      window.removeEventListener('resize', handleResize);
      controls.dispose();
      renderer.dispose();
      if (container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [modelPath, selectedColor]);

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