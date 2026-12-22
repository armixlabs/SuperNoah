// Bauanleitung für js/three.min.js (nur nötig, um three.js zu aktualisieren):
// npm i three@0.188 esbuild && npx esbuild scripts/three-entry.js --bundle --format=iife --global-name=THREE --minify --outfile=js/three.min.js
export { Scene, PerspectiveCamera, WebGLRenderer, WebGLRenderTarget, DepthTexture, Group, Mesh, InstancedMesh, Points,
 BufferGeometry, BufferAttribute, Float32BufferAttribute, BoxGeometry, SphereGeometry, CylinderGeometry, ConeGeometry, TorusGeometry, PlaneGeometry, CapsuleGeometry, CircleGeometry, RingGeometry, IcosahedronGeometry, OctahedronGeometry, LatheGeometry, ExtrudeGeometry, Shape,
 MeshStandardMaterial, MeshBasicMaterial, ShaderMaterial, CanvasTexture, DirectionalLight, HemisphereLight, PointLight,
 Color, Vector2, Vector3, Matrix4, Quaternion, Euler, Object3D, Fog, PMREMGenerator, OrthographicCamera,
 PCFSoftShadowMap, PCFShadowMap, VSMShadowMap, NeutralToneMapping, ACESFilmicToneMapping, NoToneMapping, SRGBColorSpace, RepeatWrapping, LinearFilter, HalfFloatType, UnsignedIntType, AdditiveBlending, DoubleSide, BackSide, DynamicDrawUsage, REVISION } from 'three';
export { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
export { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
export { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
