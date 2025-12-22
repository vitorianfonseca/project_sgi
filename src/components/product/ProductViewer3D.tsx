import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { EXRLoader } from 'three/examples/jsm/loaders/EXRLoader.js';
import { toast } from '@/hooks/use-toast';

// === HDRI Loading (sem cache entre navegações para garantir iluminação correcta) ===
THREE.Cache.enabled = true;

const loadEnvMap = (renderer: THREE.WebGLRenderer): Promise<THREE.Texture> => {
  return new Promise((resolve, reject) => {
    const loader = new EXRLoader();
    loader.load(
      '/hdri/room.exr',
      (texture) => {
        texture.mapping = THREE.EquirectangularReflectionMapping;

        const pmrem = new THREE.PMREMGenerator(renderer);
        pmrem.compileEquirectangularShader();

        const envRT = pmrem.fromEquirectangular(texture);
        pmrem.dispose();
        texture.dispose();

        resolve(envRT.texture);
      },
      undefined,
      (err) => reject(err)
    );
  });
};

// === Interface das props =====================================================
interface ProductViewer3DProps {
  modelPath?: string;
  productName?: string;

  // Preset de câmara (0..3) controlado pela UI (quadrados de vista)
  viewIndex?: number;

  baseMaterial?: string;
  armMaterial?: string;
  lightingEnv?: boolean;

  // Props legadas (para não quebrar chamadas antigas)
  selectedBaseMaterial?: string;
  selectedArmMaterial?: string;
  lightingEnabled?: boolean;
}

// === Configuração dos caminhos de texturas ===================================
const BASE_TEXTURES = {
  // Nota: os ficheiros no projeto usam "_2K-JPG_..." (com hífen), não "_2K_JPG".
  madeira: { basePath: '/materials/base/Wood 094 2K', fileBase: 'Wood094_2K-JPG' },
  // Mármore neste projeto tem nomes diferentes (com espaços). Vamos tratar à parte.
  marmore: { basePath: '/materials/base/Marble', fileBase: 'Marble' },
  plastico: { basePath: '/materials/base/Plastic 006 2K', fileBase: 'Plastic006_2K-JPG' },
} as const;

const ARM_TEXTURES = {
  aluminio: { basePath: '/materials/arm/Metal 006 2K', fileBase: 'Metal006_2K-JPG', metalness: 1 },
  ouro: { basePath: '/materials/arm/Metal 034 2K', fileBase: 'Metal034_2K-JPG', metalness: 1 },
  plastico: { basePath: '/materials/arm/Plastic 006 2K', fileBase: 'Plastic006_2K-JPG', metalness: 0 },
} as const;

type BaseKey = keyof typeof BASE_TEXTURES;
type ArmKey = keyof typeof ARM_TEXTURES;

// === Materiais realistas  =================================
// Requisito do utilizador: não usar cores sólidas; carregar mapas PBR reais.
// Aqui carregamos: Color (map), NormalGL (normalMap), Roughness (roughnessMap)
// e, quando existir no pack, AmbientOcclusion (aoMap).

const configureTextureCommon = (tex: THREE.Texture) => {
  // Quando aplicamos texturas num modelo glTF, normalmente precisamos de flipY = false.
  tex.flipY = false;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = 8;
  return tex;
};

const loadColorTexture = (loader: THREE.TextureLoader, url: string) => {
  const tex = loader.load(url);
  configureTextureCommon(tex);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
};

const loadDataTexture = (loader: THREE.TextureLoader, url: string) => {
  const tex = loader.load(url);
  configureTextureCommon(tex);
  tex.colorSpace = THREE.NoColorSpace;
  return tex;
};

const buildMaterialFromPack = (
  loader: THREE.TextureLoader,
  basePath: string,
  fileBase: string,
  options: {
    metalness: number;
    hasAO: boolean;
    side?: THREE.Side;
  }
) => {
  // Explicação:
  // - O mapa de roughness é crucial no metal (ouro/alumínio) para o brilho parecer real
  //   e não ficar com aparência "plástica".
  const map = loadColorTexture(loader, `${basePath}/${fileBase}_Color.jpg`);
  const normalMap = loadDataTexture(loader, `${basePath}/${fileBase}_NormalGL.jpg`);
  const roughnessMap = loadDataTexture(loader, `${basePath}/${fileBase}_Roughness.jpg`);

  // Nem todos os packs têm AmbientOcclusion. Se não existir no projeto, não inventamos.
  const aoMap = options.hasAO ? loadDataTexture(loader, `${basePath}/${fileBase}_AmbientOcclusion.jpg`) : undefined;

  // Importante: estes materiais DEVEM ser sólidos (sem transparência).
  // Isso evita ver peças internas do modelo através da base/metal/plástico.
  return new THREE.MeshStandardMaterial({
    map,
    normalMap,
    roughnessMap,
    aoMap,
    metalness: options.metalness,
    transparent: false,
    opacity: 1.0,
    // Para a base, usar DoubleSide evita "buracos" caso o modelo tenha normais invertidas.
    // Para metais, podemos manter FrontSide.
    side: options.side ?? THREE.FrontSide,
    depthWrite: true,
    depthTest: true,
  });
};

const buildMarbleMaterial = (loader: THREE.TextureLoader, basePath: string, options?: { side?: THREE.Side }) => {
  // Nota: o mármore neste projeto está com nomes "humanos" e não tem NormalMap.
  // Então carregamos o que existe: Basecolor + Roughness + AO.
  const map = loadColorTexture(loader, `${basePath}/Marble White Basecolor.jpg`);
  const roughnessMap = loadDataTexture(loader, `${basePath}/Marble White Roughness.jpg`);
  const aoMap = loadDataTexture(loader, `${basePath}/Marble White 006 Ambient Occlusion.jpg`);

  return new THREE.MeshStandardMaterial({
    map,
    roughnessMap,
    aoMap,
    metalness: 0,
    transparent: false,
    opacity: 1.0,
    side: options?.side ?? THREE.FrontSide,
    depthWrite: true,
    depthTest: true,
  });
};

const ARM_NAME_INCLUDES = ['Cylinder004', 'PickupBaseAttachment', 'TuningHandle', 'Thorn', 'Fastening'] as const;
const BASE_NAME_INCLUDES = ['Plinth', 'Chassis', 'Body', 'Board', 'Wood'] as const;

// Mapeamento final: mesh (ou parte do nome) -> nome exato do clip no GLB
const ANIMATION_MAP: Record<string, string> = {
  DustCover: 'LidOpen',
  Cylinder004: 'agulhaAbrir',
  PickupBaseAttachment: 'agulhaAbrir',
};

const ProductViewer3D = ({
  modelPath = '/models/RecordPlayer.glb',
  productName = 'Produto',
  viewIndex = 0,
  baseMaterial,
  armMaterial,
  lightingEnv,
  selectedBaseMaterial,
  selectedArmMaterial,
  lightingEnabled,
}: ProductViewer3DProps) => {
  const [isLoading, setIsLoading] = useState(true);

  // Queremos que o viewer só apareça quando:
  // - assets (modelo + texturas) terminaram
  // - HDRI/envMap terminou (ou falhou) para não haver “flash” sem iluminação
  const assetsLoadedRef = useRef(false);
  const envLoadedRef = useRef(false);
  const modelReadyRef = useRef(false);

  const updateLoadingState = () => {
    setIsLoading(!(assetsLoadedRef.current && envLoadedRef.current && modelReadyRef.current));
  };

  // Compatibilidade: aceitamos props novas e antigas.
  const finalBase = (baseMaterial ?? selectedBaseMaterial ?? 'madeira') as BaseKey;
  const finalArm = (armMaterial ?? selectedArmMaterial ?? 'plastico') as ArmKey;
  const finalLighting = lightingEnv ?? lightingEnabled ?? true;  // Default: iluminação LIGADA

  // Refs utilitárias para evitar re-criar loaders/recursos e para permitir toggle instantâneo.
  const loadingManagerRef = useRef<THREE.LoadingManager | null>(null);
  const lightingRef = useRef<boolean>(finalLighting);

  const containerRef = useRef<HTMLDivElement>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const envMapRef = useRef<THREE.Texture | null>(null);
  const modelRef = useRef<THREE.Object3D | null>(null);

  // Guardar enquadramento base para reutilizar nos presets
  const fitDistanceRef = useRef<number>(0);
  const fitTargetYRef = useRef<number>(0.2);

  // === Animações (Blender → glTF) ==========================================
  // Usamos o sistema nativo do Three.js: AnimationMixer.
  const mixerRef = useRef<THREE.AnimationMixer | null>(null);
  const clockRef = useRef(new THREE.Clock());
  const animationsRef = useRef<THREE.AnimationClip[]>([]);

  // Refs para sombras/luzes (para ligar/desligar com o toggle)
  const dirLightRef = useRef<THREE.DirectionalLight | null>(null);
  const shadowPlaneRef = useRef<THREE.Mesh | null>(null);

  const baseMeshesRef = useRef<THREE.Mesh[]>([]);
  const armMeshesRef = useRef<THREE.Mesh[]>([]);

  // Estado explícito da tampa (evita depender de action.time que fica inconsistente após stop())
  const lidIsOpenRef = useRef(false);
  // Debounce para evitar duplo clique na tampa
  const lidClickBlockedRef = useRef(false);

  // Importante: temos materiais com a mesma key em base e braço (ex.: "plastico"),
  // por isso separamos os caches para não sobrescrever.
  const baseMaterialCacheRef = useRef<Partial<Record<BaseKey, THREE.MeshStandardMaterial>>>({});
  const armMaterialCacheRef = useRef<Partial<Record<ArmKey, THREE.MeshStandardMaterial>>>({});
  const originalMaterialRef = useRef<Record<string, THREE.Material | THREE.Material[]>>({});
  const glassMaterialRef = useRef<THREE.MeshPhysicalMaterial | null>(null);

  // Função centralizada para aplicar iluminação (envMap + intensidade) a todos os materiais
  const applyLightingToAllMaterials = () => {
    const envMap = envMapRef.current;
    const scene = sceneRef.current;
    const model = modelRef.current;
    const lightingOn = lightingRef.current;

    // 1) Aplicar environment à cena
    if (scene) {
      scene.environment = lightingOn && envMap ? envMap : null;
    }

    // 2) Aplicar aos materiais em cache (base)
    Object.values(baseMaterialCacheRef.current).forEach((mat) => {
      if (!mat) return;
      if (envMap) mat.envMap = envMap;
      mat.envMapIntensity = lightingOn ? 1.0 : 0.0;
      mat.needsUpdate = true;
    });

    // 3) Aplicar aos materiais em cache (arm)
    Object.values(armMaterialCacheRef.current).forEach((mat) => {
      if (!mat) return;
      if (envMap) mat.envMap = envMap;
      mat.envMapIntensity = lightingOn ? 1.0 : 0.0;
      mat.needsUpdate = true;
    });

    // 4) Aplicar ao vidro
    if (glassMaterialRef.current) {
      if (envMap) glassMaterialRef.current.envMap = envMap;
      glassMaterialRef.current.envMapIntensity = lightingOn ? 0.3 : 0.0;
      glassMaterialRef.current.needsUpdate = true;
    }

    // 5) Aplicar a todos os materiais do modelo
    if (model && envMap) {
      model.traverse((child) => {
        if (!(child as THREE.Mesh).isMesh) return;
        const mesh = child as THREE.Mesh;
        const mat = mesh.material;
        if (!mat) return;

        const applyToMat = (m: THREE.Material) => {
          const anyMat = m as unknown as { envMap?: THREE.Texture; envMapIntensity?: number; needsUpdate?: boolean };
          anyMat.envMap = envMap;
          
          if (lightingOn) {
            if (mesh.name.startsWith('DustCover') || mesh.name.startsWith('Lid')) {
              anyMat.envMapIntensity = 0.3;
            } else if (mesh.name === 'VinylDisk') {
              anyMat.envMapIntensity = 0.5;
            } else {
              anyMat.envMapIntensity = 1.0;
            }
          } else {
            anyMat.envMapIntensity = 0.0;
          }
          
          m.needsUpdate = true;
        };

        if (Array.isArray(mat)) mat.forEach((m) => applyToMat(m));
        else applyToMat(mat);
      });
    }
  };

  const applyMaterials = (baseKey: BaseKey, armKey: ArmKey) => {
    const baseMat = baseMaterialCacheRef.current[baseKey];
    const armMat = armMaterialCacheRef.current[armKey];
    const envMap = envMapRef.current;
    const lightingOn = lightingRef.current;

    // Aplicar envMap aos materiais em cache (crucial para primeira navegação)
    if (baseMat) {
      if (envMap) baseMat.envMap = envMap;
      baseMat.envMapIntensity = lightingOn ? 1.0 : 0.0;
      baseMat.needsUpdate = true;
    }
    if (armMat) {
      if (envMap) armMat.envMap = envMap;
      armMat.envMapIntensity = lightingOn ? 1.0 : 0.0;
      armMat.needsUpdate = true;
    }

    baseMeshesRef.current.forEach((mesh) => {
      if (baseMat) mesh.material = baseMat;
    });

    armMeshesRef.current.forEach((mesh) => {
      if (armMat) mesh.material = armMat;
    });
  };

  // LoadingManager: garante que o spinner só desaparece quando (modelo + texturas + HDRI) terminarem.
  useEffect(() => {
    if (!loadingManagerRef.current) {
      loadingManagerRef.current = new THREE.LoadingManager();
    }
    const manager = loadingManagerRef.current;

    // Enquanto houver assets a carregar, mostramos spinner.
    assetsLoadedRef.current = false;
    envLoadedRef.current = false;
    updateLoadingState();

    manager.onLoad = () => {
      assetsLoadedRef.current = true;
      updateLoadingState();
    };

    manager.onError = () => {
      // Em caso de erro, removemos o spinner para não bloquear a UI.
      assetsLoadedRef.current = true;
      updateLoadingState();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // 1) Criar/cache de materiais (uma vez)
  useEffect(() => {
    const loader = new THREE.TextureLoader(loadingManagerRef.current ?? undefined);

    // Base: madeira, plástico e mármore
    if (!baseMaterialCacheRef.current.madeira) {
      const info = BASE_TEXTURES.madeira;
      baseMaterialCacheRef.current.madeira = buildMaterialFromPack(loader, info.basePath, info.fileBase, {
        metalness: 0,
        hasAO: false, // Wood 094 2K não tem *_AmbientOcclusion.jpg neste projeto
        side: THREE.DoubleSide,
      });
    }

    if (!baseMaterialCacheRef.current.plastico) {
      const info = BASE_TEXTURES.plastico;
      baseMaterialCacheRef.current.plastico = buildMaterialFromPack(loader, info.basePath, info.fileBase, {
        metalness: 0,
        hasAO: false, // não existe AO neste pack (pelo menos neste projeto)
        side: THREE.DoubleSide,
      });
    }

    if (!baseMaterialCacheRef.current.marmore) {
      baseMaterialCacheRef.current.marmore = buildMarbleMaterial(loader, BASE_TEXTURES.marmore.basePath, {
        side: THREE.DoubleSide,
      });
    }

    // Braço: alumínio e ouro (metais). Aqui o roughnessMap é essencial para o brilho realista.
    if (!armMaterialCacheRef.current.aluminio) {
      const info = ARM_TEXTURES.aluminio;
      armMaterialCacheRef.current.aluminio = buildMaterialFromPack(loader, info.basePath, info.fileBase, {
        metalness: 1.0,
        hasAO: false,
        side: THREE.FrontSide,
      });
    }

    if (!armMaterialCacheRef.current.ouro) {
      const info = ARM_TEXTURES.ouro;
      armMaterialCacheRef.current.ouro = buildMaterialFromPack(loader, info.basePath, info.fileBase, {
        metalness: 1.0,
        hasAO: false,
        side: THREE.FrontSide,
      });
    }

    // (Opcional) braço em plástico: mantemos para compatibilidade com o estado da UI.
    if (!armMaterialCacheRef.current.plastico) {
      const info = ARM_TEXTURES.plastico;
      armMaterialCacheRef.current.plastico = buildMaterialFromPack(loader, info.basePath, info.fileBase, {
        metalness: 0,
        hasAO: false,
        side: THREE.FrontSide,
      });
    }

    // Material de vidro para o DustCover (Vidro fumado / bronze)
    if (!glassMaterialRef.current) {
      const glassMat = new THREE.MeshPhysicalMaterial({
        name: 'SmokedAcrylic',
        color: 0xffffff, // Superfície base continua neutra
        // Mais transparente: deixa ver melhor o interior sem perder o tom bronze.
        transmission: 0.965,
        opacity: 1,
        transparent: true,
        metalness: 0,
        roughness: 0.03, // Mais liso = mais claro/legível
        // Reduzimos ainda mais ior/thickness para minimizar refração (efeito de “dupla visão”).
        ior: 1.03,
        thickness: 0.02,
        // Sem "dupla visão": renderizamos apenas a face externa.
        side: THREE.FrontSide,
        envMapIntensity: 0.35, // Menos reflexo para não “lavar” a transparência
        clearcoat: 1.0, // Verniz extra
        clearcoatRoughness: 0.0,
        // A MAGIA DO FUMADO (Bronze/Castanho):
        // Usamos um castanho dourado suave para simular o vidro fumado vintage
        attenuationColor: new THREE.Color('#cfb096'),
        attenuationDistance: 0.85, // Mais fumado, mas ainda legível
        // Para vidro, depthWrite=true costuma causar "buracos"/partes a faltar.
        depthWrite: false,
        depthTest: true,
      });

      glassMaterialRef.current = glassMat;
    }
  }, []);

  // 2) Setup da cena + carregar modelo + classificar meshes
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    // Reset do estado de loading sempre que reinicializamos o viewer.
    assetsLoadedRef.current = false;
    envLoadedRef.current = false;
    modelReadyRef.current = false;
    updateLoadingState();

    const scene = new THREE.Scene();
    // Importante para o gradiente do CSS aparecer: deixamos o background da cena transparente.
    scene.background = null;
    sceneRef.current = scene;

    const camera = new THREE.PerspectiveCamera(50, container.clientWidth / container.clientHeight, 0.1, 100);
    // Posição inicial (será ajustada após carregar o modelo com “fit to view”).
    camera.position.set(1.2, 0.9, 1.3);
    cameraRef.current = camera;

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    // === Shadows ============================================================
    // Ativar sombras no renderer.
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    // Garante que o canvas limpa com alpha 0 (sem fundo preto por trás)
    renderer.setClearColor(0x000000, 0);
    // Para o overlay (spinner) ficar por cima do canvas.
    renderer.domElement.style.position = 'absolute';
    renderer.domElement.style.inset = '0';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    container.appendChild(renderer.domElement);
    rendererRef.current = renderer;

    // Reiniciar relógio quando (re)montamos o viewer.
    clockRef.current = new THREE.Clock();

    // ===== CONTROLOS =====
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.05;

    // 1) Limites de zoom (evita entrar no modelo ou afastar demasiado)
    controls.minDistance = 1.5;
    controls.maxDistance = 5;

    // 2) Configuração de movimento
    controls.enablePan = true;
    controls.screenSpacePanning = true;

    // 3) Mapeamento do rato (desktop)
    controls.mouseButtons = {
      LEFT: THREE.MOUSE.ROTATE,
      MIDDLE: THREE.MOUSE.DOLLY,
      RIGHT: THREE.MOUSE.PAN,
    };

    // 4) Mapeamento de toque (mobile/tablet)
    controls.touches = {
      ONE: THREE.TOUCH.ROTATE,
      TWO: THREE.TOUCH.PAN,
    };

    // Target inicial (será ajustado para o centro do modelo após load).
    controls.target.set(0, 0.12, 0);
    controls.update();
    controlsRef.current = controls;

    // Luzes padrão SEMPRE presentes (independente do HDRI).
    // Assim, quando desligamos a "Iluminação/Ambiente", o modelo não fica escuro.
    const ambientLight = new THREE.AmbientLight('#ffffff', 0.65);
    scene.add(ambientLight);

    const dirLight = new THREE.DirectionalLight('#ffffff', 1.5);
    // Luz principal mais alta/angular para sombras mais bonitas.
    dirLight.position.set(5, 8, 5);
    // Esta luz cria sombras reais.
    dirLight.castShadow = true;
    // Aumentar a resolução do shadow map reduz o efeito “pixelizado/serrilhado”.
    dirLight.shadow.mapSize.set(4096, 4096);
    // Aumentar radius desfoca as bordas (efeito “softbox”).
    dirLight.shadow.radius = 10;
    dirLight.shadow.camera.near = 0.1;
    dirLight.shadow.camera.far = 20;
    // Bias/normalBias evitam artefactos (shadow acne / padrões estranhos) em superfícies curvas.
    dirLight.shadow.bias = -0.0001;
    // normalBias demasiado alto cria “gap” (shadow detaching). Mantemos baixo.
    dirLight.shadow.normalBias = 0.005;
    scene.add(dirLight);
    dirLightRef.current = dirLight;

    // Chão invisível que só recebe sombras (ShadowMaterial)
    const shadowPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(10, 10),
      new THREE.ShadowMaterial({ opacity: 0.35 })
    );
    shadowPlane.rotation.x = -Math.PI / 2;
    // Ligeiramente abaixo do “0” para evitar z-fighting e pés “enterrados”.
    shadowPlane.position.y = -0.001;
    shadowPlane.receiveShadow = true;
    scene.add(shadowPlane);
    shadowPlaneRef.current = shadowPlane;

    // HDRI: carregar SEMPRE fresco (sem cache) para garantir iluminação correcta após navegação SPA
    loadEnvMap(renderer)
      .then((texture) => {
        envMapRef.current = texture;

        // IMPORTANTE: Aplicar environment à cena IMEDIATAMENTE
        // Isto garante que quando o modelo carregar, a cena já tem o HDRI
        if (lightingRef.current) {
          scene.environment = texture;
        }
        
        // Aplicar aos materiais em cache que já existem
        Object.values(baseMaterialCacheRef.current).forEach((mat) => {
          if (!mat) return;
          mat.envMap = texture;
          mat.envMapIntensity = lightingRef.current ? 1.0 : 0.0;
          mat.needsUpdate = true;
        });
        Object.values(armMaterialCacheRef.current).forEach((mat) => {
          if (!mat) return;
          mat.envMap = texture;
          mat.envMapIntensity = lightingRef.current ? 1.0 : 0.0;
          mat.needsUpdate = true;
        });
        if (glassMaterialRef.current) {
          glassMaterialRef.current.envMap = texture;
          glassMaterialRef.current.envMapIntensity = lightingRef.current ? 0.3 : 0.0;
          glassMaterialRef.current.needsUpdate = true;
        }

        // Só carregar o modelo depois do HDRI estar pronto.
        startModelLoad();
      })
      .catch((err) => {
        console.error('Erro ao carregar HDRI', err);
        // Não bloquear o viewer para sempre se o HDRI falhar.
        envLoadedRef.current = true;
        updateLoadingState();

        // Mesmo se falhar, avançar para o modelo (luzes base continuam).
        startModelLoad();
      });

    const gltfLoader = new GLTFLoader(loadingManagerRef.current ?? undefined);
    let isDisposed = false;
    let modelLoadStarted = false;

    // Spindown do disco (paragem suave quando a agulha recolhe)
    let diskSpindownRaf = 0;
    let diskSpindownSeq = 0;

    type MixerFinishedEvent = { type: string; action?: THREE.AnimationAction };
    let mixerFinishedHandler: ((evt: MixerFinishedEvent) => void) | null = null;
    let mixerWithFinishedHandler: THREE.AnimationMixer | null = null;

    // Raycaster para cliques (para tocar animações associadas a peças específicas)
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();

    const stopDiskSpindown = () => {
      diskSpindownSeq += 1;
      if (diskSpindownRaf) cancelAnimationFrame(diskSpindownRaf);
      diskSpindownRaf = 0;
    };

    const startDisk = (mixer: THREE.AnimationMixer) => {
      stopDiskSpindown();

      const discoClip = (animationsRef.current ?? []).find((a) => a.name === 'disco');
      if (!discoClip) return;

      const discoAction = mixer.clipAction(discoClip);
      discoAction.enabled = true;
      discoAction.paused = false;
      discoAction.setLoop(THREE.LoopRepeat, Infinity);
      discoAction.clampWhenFinished = false;
      discoAction.timeScale = -1; // Sentido horário

      if (!discoAction.isRunning()) {
        discoAction.reset();
        discoAction.play();
      }
    };

    const smoothStopDisk = (mixer: THREE.AnimationMixer, durationMs = 2000) => {
      const discoClip = (animationsRef.current ?? []).find((a) => a.name === 'disco');
      if (!discoClip) return;

      const discoAction = mixer.clipAction(discoClip);
      if (!discoAction.isRunning()) return;

      stopDiskSpindown();
      const seq = (diskSpindownSeq += 1);
      const t0 = (typeof performance !== 'undefined' ? performance.now() : Date.now());
      const startScale = Math.min(-0.001, discoAction.timeScale || -1); // Negativo para sentido horário

      discoAction.paused = false;
      discoAction.enabled = true;

      const step = () => {
        if (seq !== diskSpindownSeq) return;
        const now = (typeof performance !== 'undefined' ? performance.now() : Date.now());
        const t = Math.min(1, (now - t0) / durationMs);
        const nextScale = startScale * (1 - t);
        discoAction.timeScale = Math.min(0, nextScale); // Negativo a tender para 0

        if (t >= 1 || Math.abs(discoAction.timeScale) <= 0.0001) {
          discoAction.timeScale = 0;
          discoAction.paused = true;
          diskSpindownRaf = 0;
          return;
        }

        diskSpindownRaf = requestAnimationFrame(step);
      };

      diskSpindownRaf = requestAnimationFrame(step);
    };

    // Clique → tocar animação (tampa/braço/disco) via mapa
    const handlePointerDown = (event: PointerEvent) => {
      // Só reagir a clique esquerdo em desktop (evita conflitos com PAN no botão direito).
      if (event.pointerType === 'mouse' && event.button !== 0) return;

      const cam = cameraRef.current;
      const mdl = modelRef.current;
      if (!cam || !mdl) return;

      const rect = renderer.domElement.getBoundingClientRect();
      const x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
      const y = -(((event.clientY - rect.top) / rect.height) * 2 - 1);
      pointer.set(x, y);
      raycaster.setFromCamera(pointer, cam);

      const hits = raycaster.intersectObject(mdl, true);
      if (!hits.length) return;

      const hitObj = hits[0].object;
      const objName = hitObj.name;
      console.log('Clicado em:', objName);

      // Resolver animação por keywords (mais robusto para partes do braço)
      const animName = (() => {
        // O disco não deve reagir a cliques: a rotação depende da agulha.
        if (objName === 'VinylDisk' || objName.includes('Vinyl')) return undefined;
        if (objName.includes('DustCover') || objName.includes('Lid')) return 'LidOpen';
        if (ARM_NAME_INCLUDES.some((token) => objName.includes(token))) return 'agulhaAbrir';

        const mapped =
          ANIMATION_MAP[objName] ??
          Object.keys(ANIMATION_MAP).find((key) => objName.includes(key) && ANIMATION_MAP[key]);
        return typeof mapped === 'string' ? mapped : undefined;
      })();
      if (!animName) return;

      const mixer = mixerRef.current;
      if (!mixer) return;

      const clip = (animationsRef.current ?? []).find((a) => a.name === animName);
      if (!clip) return;

      // Tampa: usar ref explícito para estado + debounce para evitar duplo trigger
      if (animName === 'LidOpen') {
        const lidAction = mixer.clipAction(clip);

        // Bloquear se animação a correr (mas só se timeScale != 0, porque 0 significa parado na pose)
        // ou se debounce ativo
        const isActuallyRunning = lidAction.isRunning() && lidAction.timeScale !== 0;
        if (isActuallyRunning || lidClickBlockedRef.current) return;

        // Ativar debounce (300ms)
        lidClickBlockedRef.current = true;
        setTimeout(() => { lidClickBlockedRef.current = false; }, 300);

        if (lidIsOpenRef.current) {
          // Fechar a tampa
          // Regra de segurança: não deixar fechar se a agulha estiver fora da base
          const armClip = (animationsRef.current ?? []).find((a) => a.name === 'agulhaAbrir');
          if (armClip) {
            const armAction = mixer.clipAction(armClip);
            if (armAction.time > 0.1) {
              toast({
                title: 'Não é possível fechar a tampa',
                description: 'Recolhe o braço/agulha antes de fechar a tampa.',
                variant: 'destructive',
              });
              lidClickBlockedRef.current = false;
              return;
            }
          }

          lidAction.enabled = true;
          lidAction.paused = false;
          lidAction.setLoop(THREE.LoopOnce, 1);
          lidAction.clampWhenFinished = true;
          lidAction.timeScale = -1;
          lidAction.time = clip.duration;
          lidAction.play();
          lidIsOpenRef.current = false;
        } else {
          // Abrir a tampa
          lidAction.enabled = true;
          lidAction.paused = false;
          lidAction.setLoop(THREE.LoopOnce, 1);
          lidAction.clampWhenFinished = true;
          lidAction.time = 0; // Começar do início (fechada) para ir para o fim (aberta)
          lidAction.timeScale = 1; // Tocar para frente
          lidAction.play();
          lidIsOpenRef.current = true;
        }

        return;
      }

      // Regra: a agulha só pode mexer com a tampa totalmente aberta.
      if (animName === 'agulhaAbrir') {
        const lidClip = (animationsRef.current ?? []).find((a) => a.name === 'LidOpen');
        if (lidClip) {
          const lidAction = mixer.clipAction(lidClip);
          const lidFullyOpen = lidIsOpenRef.current && !lidAction.isRunning();
          if (!lidFullyOpen) {
            toast({
              title: 'Abra a tampa primeiro',
              description: 'A agulha só pode mover-se com a tampa totalmente aberta.',
            });
            return;
          }
        }
      }

      const action = mixer.clipAction(clip);
      const isLoop = animName === 'disco';

      action.enabled = true;
      action.paused = false;
      action.setLoop(isLoop ? THREE.LoopRepeat : THREE.LoopOnce, isLoop ? Infinity : 1);
      action.clampWhenFinished = !isLoop;

      if (isLoop) {
        // Disco: Play / Pause
        if (action.isRunning()) {
          smoothStopDisk(mixer, 800);
        } else {
          action.reset();
          action.timeScale = 1;
          action.play();
        }
        return;
      }

      // Braço: Toggle (Abrir/Fechar)
      const epsilon = 5e-2;
      const atEnd = action.time >= clip.duration - epsilon;
      const shouldClose = (action.isRunning() && action.timeScale > 0) || atEnd;

      if (shouldClose) {
        // Fechar (tocar para trás)
        action.timeScale = -1;
        action.time = clip.duration;
        action.play();

        // Se for a agulha a recolher, parar o disco com spindown
        if (animName === 'agulhaAbrir') smoothStopDisk(mixer);
      } else {
        // Abrir (tocar para a frente)
        action.time = 0;  // Garantir que começa do início
        action.timeScale = 1;
        action.enabled = true;
        action.paused = false;
        action.play();

        // Nota: o disco só arranca quando a agulha terminar (evento 'finished')
      }
    };

    renderer.domElement.addEventListener('pointerdown', handlePointerDown);

    const startModelLoad = () => {
      if (isDisposed) return;
      if (modelLoadStarted) return;
      modelLoadStarted = true;

      gltfLoader.load(
        modelPath,
        (gltf) => {
          if (isDisposed) return;

        baseMeshesRef.current = [];
        armMeshesRef.current = [];

        const model = gltf.scene;
        modelRef.current = model;

        // === Mixer/Animações =================================================
        animationsRef.current = gltf.animations ?? [];
        const mixer = new THREE.AnimationMixer(model);
        mixerRef.current = mixer;

        // Estado inicial: tampa FECHADA, braço recolhido, disco parado.
        // A animação "LidOpen" assume: time=0 → tampa FECHADA, time=duration → tampa ABERTA.
        // Para forçar a pose fechada, definimos time=0.

        // Tampa FECHADA = time 0 (início da animação)
        const lidClip = animationsRef.current.find((a) => a.name === 'LidOpen');
        if (lidClip) {
          const lidAction = mixer.clipAction(lidClip);
          lidAction.setLoop(THREE.LoopOnce, 1);
          lidAction.clampWhenFinished = true;
          lidAction.enabled = true;
          lidAction.weight = 1;
          // Forçar a pose no frame inicial (tampa fechada)
          lidAction.time = 0;
          lidAction.timeScale = 0; // Parar no tempo atual
          lidAction.play(); // Necessário para a pose ser aplicada
          console.log('🔒 LidOpen init: time=', lidAction.time, 'duration=', lidClip.duration, '(CLOSED)');
        }
        
        // Braço recolhido = time 0
        const armClip = animationsRef.current.find((a) => a.name === 'agulhaAbrir');
        if (armClip) {
          const armAction = mixer.clipAction(armClip);
          armAction.setLoop(THREE.LoopOnce, 1);
          armAction.clampWhenFinished = true;
          armAction.enabled = true;
          armAction.weight = 1;
          armAction.time = 0;
          armAction.timeScale = 0;
          armAction.play();
        }

        const discoClip = animationsRef.current.find((a) => a.name === 'disco');
        if (discoClip) {
          const discoAction = mixer.clipAction(discoClip);
          discoAction.stop();
        }

        // Estado inicial: tampa fechada
        lidIsOpenRef.current = false;
        lidClickBlockedRef.current = false;

        // Forçar avaliação das poses no mixer
        mixer.update(0);
        console.log('✅ Model initialized with lid CLOSED');

        // Auto-start do disco: só começa quando a agulha termina (forward)
        const onMixerFinished = (evt: MixerFinishedEvent) => {
          const finishedAction = evt.action;
          if (!finishedAction) return;

          const clipName = finishedAction.getClip().name;
          if (clipName !== 'agulhaAbrir') return;

          // Forward: start. Backward: garantir paragem suave.
          if (finishedAction.timeScale > 0) startDisk(mixer);
          else smoothStopDisk(mixer);
        };

        mixer.addEventListener('finished', onMixerFinished);
        mixerFinishedHandler = onMixerFinished;
        mixerWithFinishedHandler = mixer;

        // === Centrar e ajustar zoom automaticamente =========================
        // Objetivo: o gira‑discos deve ficar centrado e com um zoom equilibrado
        // (nem demasiado perto nem demasiado longe), independentemente do scale
        // do ficheiro GLB.
        const fitModelToView = () => {
          const cam = cameraRef.current;
          const ctrls = controlsRef.current;
          if (!cam || !ctrls) return;

          // 1) Normalizar escala para um tamanho “confortável” no viewer
          // (fazemos isto primeiro e só depois assentamos no chão)
          const box0 = new THREE.Box3().setFromObject(model);
          const size0 = box0.getSize(new THREE.Vector3());
          const maxDim0 = Math.max(size0.x, size0.y, size0.z);

          // Queremos que o maior lado fique um pouco maior no ecrã (ligeiramente mais perto).
          const desiredMaxDim = 1.85;
          const scale = maxDim0 > 0 ? desiredMaxDim / maxDim0 : 1;
          model.scale.setScalar(scale);

          // 2) Centrar em X/Z e assentar o modelo no “chão” (Y=0)
          const box = new THREE.Box3().setFromObject(model);
          const center = box.getCenter(new THREE.Vector3());
          const minY = box.min.y;

          // Centramos X/Z pelo centro; em Y usamos o mínimo para não “enterrar” metade do modelo.
          model.position.x -= center.x;
          model.position.z -= center.z;
          model.position.y -= minY;

          // Ajusta o chão de sombras para ficar mesmo debaixo do modelo.
          if (shadowPlaneRef.current) {
            shadowPlaneRef.current.position.y = -0.001;
          }

          const size = box.getSize(new THREE.Vector3());
          const maxDim = Math.max(size.x, size.y, size.z);

          // 3) Ajustar câmara para enquadrar o modelo (fit to view)
          const sphere = new THREE.Sphere();
          new THREE.Box3().setFromObject(model).getBoundingSphere(sphere);
          const radius = sphere.radius;

          const fov = (cam.fov * Math.PI) / 180;
          const distance = (radius / Math.sin(fov / 2)) * 1.15; // margem para não cortar
          fitDistanceRef.current = distance;

          // Direção ligeiramente de cima/frente
          // Ligeiramente mais alto para recentrar o enquadramento
          const dir = new THREE.Vector3(1, 0.6, 1).normalize();
          cam.position.copy(dir.multiplyScalar(distance));
          cam.near = Math.max(0.01, distance / 100);
          cam.far = Math.max(50, distance * 10);
          cam.updateProjectionMatrix();

          // Target ajustado para centrar melhor o gira-discos no enquadramento
          const targetY = Math.max(0.1, size.y * 0.4);
          fitTargetYRef.current = targetY;
          ctrls.target.set(0, targetY, 0);
          ctrls.update();
        };

        model.traverse((child) => {
          if (!(child as THREE.Mesh).isMesh) return;

          const mesh = child as THREE.Mesh;
          const name = mesh.name;

          // Sombras: todas as meshes (exceto o vidro) lançam e recebem sombra.
          // Isto faz o braço fazer sombra no prato e os pés fazerem sombra no chão.
          const isCoverForShadows = name.startsWith('DustCover') || name.startsWith('Lid');
          if (!isCoverForShadows) {
            mesh.castShadow = true;
            mesh.receiveShadow = true;
          } else {
            mesh.castShadow = false;
            mesh.receiveShadow = false;
          }

          // Guardar material original (especialmente para o VinylDisk)
          if (!originalMaterialRef.current[name]) {
            originalMaterialRef.current[name] = mesh.material;
          }

          // VinylDisk: restaurar recorte circular (alphaTest) mantendo a textura/material original.
          // IMPORTANTE: este if vem ANTES da Base/Braço para evitar pintar o disco de madeira/mármore.
          if (name === 'VinylDisk') {
            const original = originalMaterialRef.current[name];
            if (original) mesh.material = original;

            const applyDiskFix = (mat: THREE.Material) => {
              const diskMat = mat as unknown as {
                transparent?: boolean;
                alphaTest?: number;
                side?: THREE.Side;
                map?: THREE.Texture | null;
                color?: THREE.Color;
                roughness?: number;
                metalness?: number;
                needsUpdate?: boolean;
              };

              // Recorte (obrigatório)
              diskMat.transparent = true;
              diskMat.alphaTest = 0.5;
              diskMat.side = THREE.DoubleSide;
              // Garantir que mantém a textura original (no-op, mas explicita a intenção)
              diskMat.map = diskMat.map ?? null;

              // Estética (sem estragar textura/alpha)
              // Cor branca = neutra, deixa a textura mostrar o preto do vinil + rótulo colorido.
              diskMat.color?.set(0xffffff);
              // Brilho/acabamento típico de vinil (acetinado, não “vidro”).
              if (typeof diskMat.roughness === 'number') diskMat.roughness = 0.4;
              if (typeof diskMat.metalness === 'number') diskMat.metalness = 0.0;

              mat.needsUpdate = true;
            };

            const diskMat = mesh.material;
            if (Array.isArray(diskMat)) diskMat.forEach((m) => applyDiskFix(m));
            else applyDiskFix(diskMat);

            return;
          }

          // Base: alguns exports vêm como "Base", outros como "Base.001", "Base_2", etc.
          // E às vezes a base tem outros nomes (Plinth/Chassis/Body...).
          // Para garantir que TODA a base recebe o material (e não dá para ver os pés),
          // apanhamos várias convenções.
          if (name === 'Base' || name.startsWith('Base') || BASE_NAME_INCLUDES.some((token) => name.includes(token))) {
            baseMeshesRef.current.push(mesh);
            return;
          }

          // Braço: nomes conhecidos (includes)
          if (ARM_NAME_INCLUDES.some((token) => name.includes(token))) {
            armMeshesRef.current.push(mesh);
            return;
          }

          // DustCover / Lid: vidro
          // Alguns exports podem vir como DustCover.001 / Lid.001, etc.
          const isCover = name === 'DustCover' || name.startsWith('DustCover') || name === 'Lid' || name.startsWith('Lid');
          if (isCover && glassMaterialRef.current) {
            mesh.material = glassMaterialRef.current;
            return;
          }
        });

        scene.add(model);
        fitModelToView();
        applyMaterials(finalBase, finalArm);
        
        // CRITICAL: Aplicar iluminação HDRI a todos os materiais
        const envMap = envMapRef.current;
        const lightingOn = lightingRef.current;
        
        console.log('🎨 Applying lighting - envMap exists:', !!envMap, 'lightingOn:', lightingOn);
        
        // Aplicar environment à cena
        scene.environment = lightingOn && envMap ? envMap : null;
        
        // Aplicar aos materiais em cache (base)
        Object.values(baseMaterialCacheRef.current).forEach((mat) => {
          if (!mat) return;
          if (envMap) mat.envMap = envMap;
          mat.envMapIntensity = lightingOn ? 1.0 : 0.0;
          mat.needsUpdate = true;
        });
        
        // Aplicar aos materiais em cache (arm)
        Object.values(armMaterialCacheRef.current).forEach((mat) => {
          if (!mat) return;
          if (envMap) mat.envMap = envMap;
          mat.envMapIntensity = lightingOn ? 1.0 : 0.0;
          mat.needsUpdate = true;
        });
        
        // Aplicar ao vidro
        if (glassMaterialRef.current) {
          if (envMap) glassMaterialRef.current.envMap = envMap;
          glassMaterialRef.current.envMapIntensity = lightingOn ? 0.3 : 0.0;
          glassMaterialRef.current.needsUpdate = true;
        }
        
        // Aplicar a todos os materiais do modelo
        if (envMap) {
          model.traverse((child) => {
            if (!(child as THREE.Mesh).isMesh) return;
            const mesh = child as THREE.Mesh;
            const mat = mesh.material;
            if (!mat) return;

            const applyEnv = (m: THREE.Material) => {
              const anyMat = m as unknown as { envMap?: THREE.Texture; envMapIntensity?: number; needsUpdate?: boolean };
              anyMat.envMap = envMap;
              
              if (lightingOn) {
                if (mesh.name.startsWith('DustCover') || mesh.name.startsWith('Lid')) {
                  anyMat.envMapIntensity = 0.3;
                } else if (mesh.name === 'VinylDisk') {
                  anyMat.envMapIntensity = 0.5;
                } else {
                  anyMat.envMapIntensity = 1.0;
                }
              } else {
                anyMat.envMapIntensity = 0.0;
              }
              
              m.needsUpdate = true;
            };

            if (Array.isArray(mat)) mat.forEach((m) => applyEnv(m));
            else applyEnv(mat);
          });
        }
        
        // Garantir um frame final de update do mixer para pose estar 100% aplicada
        mixer.update(0);
        
        // SÓ AGORA marcar como pronto (tampa fechada + iluminação aplicada + materiais configurados)
        envLoadedRef.current = true;
        modelReadyRef.current = true;
        updateLoadingState();
        console.log('✅ Model fully initialized: lid CLOSED, lighting APPLIED, ready to display');
        },
        undefined,
        (error) => console.error('Erro ao carregar modelo 3D', error)
      );
    };

    const handleResize = () => {
      if (!container || !cameraRef.current || !rendererRef.current) return;
      cameraRef.current.aspect = container.clientWidth / container.clientHeight;
      cameraRef.current.updateProjectionMatrix();
      rendererRef.current.setSize(container.clientWidth, container.clientHeight);
    };
    window.addEventListener('resize', handleResize);

    let rafId = 0;
    const animate = () => {
      rafId = requestAnimationFrame(animate);
      const delta = clockRef.current.getDelta();
      if (mixerRef.current) mixerRef.current.update(delta);
      controls.update();
      renderer.render(scene, camera);
    };
    animate();

    return () => {
      isDisposed = true;
      modelRef.current = null;
      animationsRef.current = [];
      window.removeEventListener('resize', handleResize);
      cancelAnimationFrame(rafId);

      stopDiskSpindown();

      if (mixerWithFinishedHandler && mixerFinishedHandler) {
        mixerWithFinishedHandler.removeEventListener('finished', mixerFinishedHandler);
      }

      mixerWithFinishedHandler = null;
      mixerFinishedHandler = null;

      mixerRef.current = null;

      renderer.domElement.removeEventListener('pointerdown', handlePointerDown);

      controls.dispose();
      renderer.dispose();

      if (renderer.domElement.parentElement === container) {
        container.removeChild(renderer.domElement);
      }

      scene.traverse((obj) => {
        if (!(obj as THREE.Mesh).isMesh) return;
        const mesh = obj as THREE.Mesh;
        mesh.geometry?.dispose();
      });
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [modelPath, productName]);

  // 3) Reaplicar materiais quando o utilizador muda seleções
  useEffect(() => {
    applyMaterials(finalBase, finalArm);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [finalBase, finalArm]);


  // 4) Toggle de iluminação (crucial): liga/desliga HDRI e mata reflexos via envMapIntensity.
  useEffect(() => {
    lightingRef.current = finalLighting;

    // Aplicar iluminação usando a função centralizada
    applyLightingToAllMaterials();

    // Liga/desliga luz direcional e sombras com o toggle
    if (dirLightRef.current) {
      dirLightRef.current.visible = finalLighting;
    }
    if (shadowPlaneRef.current) {
      shadowPlaneRef.current.visible = finalLighting;
    }
  }, [finalLighting]);

  // 5) Presets de vista (controlados pela página)
  useEffect(() => {
    const cam = cameraRef.current;
    const ctrls = controlsRef.current;
    if (!cam || !ctrls) return;

    const distance = fitDistanceRef.current || cam.position.length() || 3;
    const targetY = fitTargetYRef.current;

    // Presets: front, side1, side2, top
    const dirs = [
      new THREE.Vector3(0, 0.45, 1),   // front
      new THREE.Vector3(1, 0.4, 0),    // side 1 (right)
      new THREE.Vector3(-1, 0.4, 0),   // side 2 (left)
      new THREE.Vector3(0, 1.3, 0.1),  // top
    ];

    const dir = dirs[Math.max(0, Math.min(3, viewIndex))].normalize();
    cam.position.copy(dir.multiplyScalar(distance));
    ctrls.target.set(0, targetY, 0);
    ctrls.update();
  }, [viewIndex]);

  return (
    <div
      ref={containerRef}
      // Restaurar o visual original (gradiente branco/cinza) e esconder overflow do canvas.
      className="relative bg-gradient-to-b from-secondary to-secondary/50 rounded-xl overflow-hidden w-full h-full"
      aria-label={`Visualizador 3D de ${productName}`}
    >
      {isLoading && (
        <div className="absolute inset-0 z-10 grid place-items-center bg-secondary">
          <div className="h-10 w-10 animate-spin rounded-full border-2 border-foreground/20 border-t-foreground/70" />
        </div>
      )}
    </div>
  );
};

export default ProductViewer3D;
