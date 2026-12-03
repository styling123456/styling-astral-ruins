import * as THREE from 'three';

export function atmosphere(scene) {
  scene.background = new THREE.Color(0xc8dfd9);
  scene.fog = new THREE.Fog(0xf2c6b2, 42, 179);
  const fill = new THREE.HemisphereLight(0xf2f3df, 0xc48b79, 1.38);
  const sun = new THREE.DirectionalLight(0xffedce, 2.12);
  sun.position.set(-53, 66, 37);
  sun.castShadow = true;
  Object.assign(sun.shadow.camera, { left: -65, right: 65, top: 61, bottom: -61, near: 0.4, far: 190 });
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.normalBias = 0.045;
  sun.shadow.bias = -0.00022;
  sun.shadow.radius = 2;
  scene.add(fill, sun);
  const moonDirection = new THREE.Vector3(0.115, 0.248, -0.962).normalize();
  const sky = new THREE.Mesh(
    new THREE.SphereGeometry(80, 48, 24),
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthTest: false,
      depthWrite: false,
      fog: false,
      uniforms: { time: { value: 0 }, moonDir: { value: moonDirection } },
      vertexShader: `
      varying vec3 viewRay;
      void main(){
        viewRay=position;
        vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*position,1.0);
        gl_Position=p.xyww;
      }`,
      fragmentShader: `
      uniform float time;
      uniform vec3 moonDir;
      varying vec3 viewRay;
      float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
      float noise(vec2 p){
        vec2 i=floor(p),f=fract(p); f=f*f*(3.0-2.0*f);
        return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);
      }
      float crater(vec2 p,vec2 c,float r){return 1.0-smoothstep(.76*r,r,length(p-c));}
      void main(){
        vec3 d=normalize(viewRay);
        float h=max(d.y,0.);
        vec3 horizon=vec3(.935,.772,.642),mid=vec3(.54,.76,.77),zenith=vec3(.23,.55,.66);
        vec3 col=mix(horizon,mid,smoothstep(-.055,.23,d.y));
        col=mix(col,zenith,smoothstep(.10,.88,d.y));
        float sun=exp(-7.*distance(d,normalize(vec3(-.73,.24,-.64))));
        col+=vec3(.18,.10,.025)*sun;
        vec3 u=normalize(cross(moonDir,vec3(0,1,0))),v=normalize(cross(u,moonDir));
        vec2 p=vec2(dot(d,u),dot(d,v))/.105;
        float radius=length(p);
        if(dot(d,moonDir)>.9){
          float disk=1.-smoothstep(.983,1.,radius);
          float fade=.90;
          float m=crater(p,vec2(-.29,.28),.27)*.65+crater(p,vec2(-.07,.48),.14)*.6
                +crater(p,vec2(.32,-.17),.23)*.65+crater(p,vec2(.45,-.33),.12)
                +crater(p,vec2(-.36,-.41),.11)+crater(p,vec2(.47,.44),.13)
                +crater(p,vec2(-.02,-.61),.075)+crater(p,vec2(-.63,.02),.08);
          float textureNoise=noise(p*9.3+1.2)*.65+noise(p*21.+4.4)*.35;
          vec3 ball=normalize(vec3(p,sqrt(max(0.,1.-dot(p,p)))));
          float face=smoothstep(-.30,.94,dot(ball,normalize(vec3(-.52,.43,.79))));
          m*=.49+.72*textureNoise;
          m+=.22*smoothstep(.45,.76,noise(p*4.1))*smoothstep(.08,.66,noise(p*8.+.4));
          vec3 lunar=mix(vec3(.76,.82,.75),vec3(.99,.94,.81),face);
          lunar-=m*vec3(.082,.071,.048);
          col=mix(col,lunar,disk*fade);
          col+=vec3(.015,.014,.009)*exp(-10.*abs(radius-1.));
        }
        if(d.y>.005){
          vec2 uv=d.xz/(d.y+.09);
          uv.x+=time*.006;
          vec2 f=uv*vec2(.72,2.2);
          float clouds=noise(f)*.54+noise(f*2.1)*.29+noise(f*4.1)*.17;
          float filaments=smoothstep(.58,.78,clouds)*smoothstep(.015,.09,d.y)*(1.-smoothstep(.48,.9,d.y));
          col=mix(col,vec3(.98,.92,.81),filaments*.61);
        }
        gl_FragColor=vec4(col,1.);
      }`,
    })
  );
  sky.name = 'Desert sky';
  sky.frustumCulled = false;
  sky.renderOrder = -999;
  scene.add(sky);

  const flock = new THREE.Group(),
    birds = [];
  const wing = new THREE.BufferGeometry();
  wing.setAttribute(
    'position',
    new THREE.Float32BufferAttribute([0, 0, 0, 0.64, 0.22, -0.11, 0.33, 0.01, 0.13], 3)
  );
  wing.computeVertexNormals();
  const feather = new THREE.MeshBasicMaterial({ color: 0x536965, side: THREE.DoubleSide });
  for (let i = 0; i < 9; i++) {
    const bird = new THREE.Group(),
      left = new THREE.Mesh(wing, feather),
      right = new THREE.Mesh(wing, feather);
    left.scale.x = -1;
    bird.add(left, right);
    flock.add(bird);
    birds.push({ bird, left, right });
  }
  scene.add(flock);
  return (dt, time) => {
    sky.material.uniforms.time.value = time;
    birds.forEach(({ bird, left, right }, i) => {
      const a = time * 0.076 + 0.115 * i;
      bird.position.set(
        6 + Math.cos(a) * 20 + (i % 3) * 1.25,
        17.8 + Math.sin(i * 1.7) * 2.1 + Math.sin(time * 0.65 + i) * 0.2,
        -22 + Math.sin(a) * 12 - ((i + 1) % 3) * 1.15
      );
      bird.rotation.y = Math.atan2(-Math.sin(a) * 20, Math.cos(a) * 12);
      const beat = 0.14 + 0.25 * Math.sin(time * 4.4 + i * 0.8);
      left.rotation.z = -beat;
      right.rotation.z = beat;
    });
  };
}
