import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OBJLoader } from 'three/examples/jsm/loaders/OBJLoader.js';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

class Scene {
  constructor(model) {
    this.views = [
      { bottom: 0, height: 1 },
      { bottom: 0, height: 0 }
    ];

    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true
    });

    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.setPixelRatio(window.devicePixelRatio);

    document.body.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();

    for (let ii = 0; ii < this.views.length; ++ii) {
      let view = this.views[ii];
      let camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 1, 2000);
      camera.position.fromArray([0, 0, 180]);
      camera.layers.disableAll();
      camera.layers.enable(ii);
      view.camera = camera;
      camera.lookAt(new THREE.Vector3(0, 5, 0));
    }

    this.light = new THREE.DirectionalLight(0xffffff, 3);
    this.light.position.set(70, -20, 150);
    this.scene.add(this.light);

    this.softLight = new THREE.AmbientLight(0xffffff, 1.5);
    this.scene.add(this.softLight)

    this.onResize();
    window.addEventListener('resize', this.onResize, false);

    let edges = new THREE.EdgesGeometry(model.children[0].geometry);
    let line = new THREE.LineSegments(edges);
    line.material.depthTest = false;
    line.material.opacity = 0.5;
    line.material.transparent = true;
    line.position.x = 0.5;
    line.position.z = -1;
    line.position.y = 0.2;

    this.modelGroup = new THREE.Group();

    model.layers.set(0);
    line.layers.set(1);

    this.modelGroup.add(model);
    this.modelGroup.add(line);
    this.scene.add(this.modelGroup);
  }

  render = () => {
    for (let ii = 0; ii < this.views.length; ++ii) {
      let view = this.views[ii];
      let camera = view.camera;

      let bottom = Math.floor(this.h * view.bottom);
      let height = Math.floor(this.h * view.height);

      this.renderer.setViewport(0, 0, this.w, this.h);
      this.renderer.setScissor(0, bottom, this.w, height);
      this.renderer.setScissorTest(true);

      camera.aspect = this.w / this.h;
      this.renderer.render(this.scene, camera);
    }
  }

  onResize = () => {
    this.w = window.innerWidth;
    this.h = window.innerHeight;

    for (let ii = 0; ii < this.views.length; ++ii) {
      let view = this.views[ii];
      let camera = view.camera;
      camera.aspect = this.w / this.h;
      let camZ = (window.screen.width - (this.w * 1)) / 3;
      camera.position.z = camZ < 180 ? 180 : camZ;
      camera.updateProjectionMatrix();
    }

    this.renderer.setSize(this.w, this.h);
    this.render();
  }

  destroy = () => {
    window.removeEventListener('resize', this.onResize);
    if (this.renderer.domElement.parentNode) {
      this.renderer.domElement.parentNode.removeChild(this.renderer.domElement);
    }
    this.renderer.dispose();
  }
}

export default function AirplaneAnimation() {
  const isLoaded = useRef(false);

  useEffect(() => {
    if (isLoaded.current) return;
    isLoaded.current = true;

    // Load DrawSVGPlugin dynamically from codepen to bypass license issue just for this demo
    const script = document.createElement('script');
    script.src = 'https://assets.codepen.io/16327/DrawSVGPlugin3.min.js';
    script.onload = () => {
      if (window.DrawSVGPlugin) {
        gsap.registerPlugin(window.DrawSVGPlugin);
      }
      initAnimation();
    };
    document.body.appendChild(script);

    let sceneInstance = null;

    function initAnimation() {
      gsap.set('#line-length', { drawSVG: "0%" })
      gsap.set('#line-wingspan', { drawSVG: "0%" })
      gsap.set('#circle-phalange', { drawSVG: "0%" })

      let object;

      function onModelLoaded() {
        object.traverse(function (child) {
          if (child.isMesh) {
            let mat = new THREE.MeshPhongMaterial({ color: 0x171511, specular: 0xD0CBC7, shininess: 5, flatShading: true });
            child.material = mat;
          }
        });

        setupAnimation(object);
      }

      let manager = new THREE.LoadingManager(onModelLoaded);
      manager.onProgress = (item, loaded, total) => console.log(item, loaded, total);

      let loader = new OBJLoader(manager);
      loader.load('https://assets.codepen.io/557388/1405+Plane_1.obj', function (obj) { object = obj; });
    }

    function setupAnimation(model) {
      sceneInstance = new Scene(model);
      let plane = sceneInstance.modelGroup;

      gsap.fromTo('canvas', { x: "50%", autoAlpha: 0 }, { duration: 1, x: "0%", autoAlpha: 1 });
      gsap.to('.loading', { autoAlpha: 0 })
      gsap.to('.scroll-cta', { opacity: 1 })
      gsap.set('svg', { autoAlpha: 1 })

      let tau = Math.PI * 2;

      gsap.set(plane.rotation, { y: tau * -.25 });
      gsap.set(plane.position, { x: 80, y: -32, z: -60 });

      sceneInstance.render();

      var sectionDuration = 1;
      gsap.fromTo(sceneInstance.views[1],
        { height: 1, bottom: 0 },
        {
          height: 0, bottom: 1,
          ease: 'none',
          scrollTrigger: {
            trigger: ".blueprint",
            scrub: true,
            start: "bottom bottom",
            end: "bottom top"
          }
        })

      gsap.fromTo(sceneInstance.views[1],
        { height: 0, bottom: 0 },
        {
          height: 1, bottom: 0,
          ease: 'none',
          scrollTrigger: {
            trigger: ".blueprint",
            scrub: true,
            start: "top bottom",
            end: "top top"
          }
        })

      gsap.to('.ground', {
        y: "30%",
        scrollTrigger: {
          trigger: ".ground-container",
          scrub: true,
          start: "top bottom",
          end: "bottom top"
        }
      })

      gsap.from('.clouds', {
        y: "25%",
        scrollTrigger: {
          trigger: ".ground-container",
          scrub: true,
          start: "top bottom",
          end: "bottom top"
        }
      })

      gsap.to('#line-length', {
        drawSVG: "100%",
        scrollTrigger: {
          trigger: ".length",
          scrub: true,
          start: "top bottom",
          end: "top top"
        }
      })

      gsap.to('#text-length', {
        opacity: 1,
        scrollTrigger: {
          trigger: ".length",
          scrub: true,
          start: "top bottom",
          end: "top top"
        }
      })

      gsap.to('#line-wingspan', {
        drawSVG: "100%",
        scrollTrigger: {
          trigger: ".wingspan",
          scrub: true,
          start: "top 25%",
          end: "bottom 50%"
        }
      })

      gsap.to('.text-wingspan', {
        opacity: 1,
        scrollTrigger: {
          trigger: ".wingspan",
          scrub: true,
          start: "top 25%",
          end: "bottom 50%"
        }
      })

      gsap.to('#circle-phalange', {
        drawSVG: "100%",
        scrollTrigger: {
          trigger: ".phalange",
          scrub: true,
          start: "top 50%",
          end: "bottom 100%"
        }
      })

      gsap.to('#line-length', {
        opacity: 0,
        drawSVG: "0%",
        scrollTrigger: {
          trigger: ".length",
          scrub: true,
          start: "top top",
          end: "bottom top"
        }
      })

      gsap.to('#text-length', {
        opacity: 0,
        scrollTrigger: {
          trigger: ".length",
          scrub: true,
          start: "top top",
          end: "bottom top"
        }
      })

      gsap.to('#line-wingspan', {
        opacity: 0,
        drawSVG: "0%",
        scrollTrigger: {
          trigger: ".wingspan",
          scrub: true,
          start: "top top",
          end: "bottom top"
        }
      })

      gsap.to('.text-wingspan', {
        opacity: 0,
        scrollTrigger: {
          trigger: ".wingspan",
          scrub: true,
          start: "top top",
          end: "bottom top"
        }
      })

      gsap.to('#circle-phalange', {
        opacity: 0,
        drawSVG: "0%",
        scrollTrigger: {
          trigger: ".phalange",
          scrub: true,
          start: "top top",
          end: "bottom top"
        }
      })

      let tl = gsap.timeline(
        {
          onUpdate: sceneInstance.render,
          scrollTrigger: {
            trigger: ".content",
            scrub: true,
            start: "top top",
            end: "bottom bottom"
          },
          defaults: { duration: sectionDuration, ease: 'power2.inOut' }
        });

      let delay = 0;

      tl.to('.scroll-cta', { duration: 0.25, opacity: 0 }, delay)
      tl.to(plane.position, { x: -20, ease: 'power1.in' }, delay)

      delay += sectionDuration;

      tl.to(plane.rotation, { x: tau * .25, y: 0, z: -tau * 0.05, ease: 'power1.inOut' }, delay)
      tl.to(plane.position, { x: -40, y: 0, z: -60, ease: 'power1.inOut' }, delay)

      delay += sectionDuration;

      tl.to(plane.rotation, { x: tau * .25, y: 0, z: tau * 0.05, ease: 'power3.inOut' }, delay)
      tl.to(plane.position, { x: 40, y: 0, z: -60, ease: 'power2.inOut' }, delay)

      delay += sectionDuration;

      tl.to(plane.rotation, { x: tau * .2, y: 0, z: -tau * 0.1, ease: 'power3.inOut' }, delay)
      tl.to(plane.position, { x: -40, y: 0, z: -30, ease: 'power2.inOut' }, delay)

      delay += sectionDuration;

      tl.to(plane.rotation, { x: 0, z: 0, y: tau * .25 }, delay)
      tl.to(plane.position, { x: 0, y: -10, z: 50 }, delay)

      delay += sectionDuration;
      delay += sectionDuration;

      tl.to(plane.rotation, { x: tau * 0.25, y: tau * .5, z: 0, ease: 'power4.inOut' }, delay)
      tl.to(plane.position, { z: 30, ease: 'power4.inOut' }, delay)

      delay += sectionDuration;

      tl.to(plane.rotation, { x: tau * 0.25, y: tau * .5, z: 0, ease: 'power4.inOut' }, delay)
      tl.to(plane.position, { z: 60, x: 30, ease: 'power4.inOut' }, delay)

      delay += sectionDuration;

      tl.to(plane.rotation, { x: tau * 0.35, y: tau * .75, z: tau * 0.6, ease: 'power4.inOut' }, delay)
      tl.to(plane.position, { z: 100, x: 20, y: 0, ease: 'power4.inOut' }, delay)

      delay += sectionDuration;

      tl.to(plane.rotation, { x: tau * 0.15, y: tau * .85, z: -tau * 0, ease: 'power1.in' }, delay)
      tl.to(plane.position, { z: -150, x: 0, y: 0, ease: 'power1.inOut' }, delay)

      delay += sectionDuration;

      tl.to(plane.rotation, {duration: sectionDuration, x: -tau * 0.05, y: tau, z: -tau * 0.1, ease: 'none'}, delay)
      tl.to(plane.position, {duration: sectionDuration, x: 0, y: 10, z: 320, ease: 'power1.in'}, delay)

      // let halfDuration = sectionDuration / 2;

      // // Swoop down first
      // tl.to(plane.rotation, { duration: halfDuration, x: 0, y: tau * 1, z: 0, ease: 'power1.inOut' }, delay)
      // tl.to(plane.position, { duration: halfDuration, x: 10, y: -15, z: 85, ease: 'power1.inOut' }, delay)

      // // Then soar up
      // tl.to(plane.rotation, { duration: halfDuration, x: -tau * 0.05, y: tau, z: -tau * 0.1, ease: 'power1.in' }, delay + halfDuration)
      // tl.to(plane.position, { duration: halfDuration, x: 40, y: 70, z: 320, ease: 'power1.in' }, delay + halfDuration)

      // tl.to(sceneInstance.light.position, { duration: sectionDuration, x: 0, y: 0, z: 0 }, delay)
    }

    return () => {
      if (sceneInstance) {
        sceneInstance.destroy();
      }
      ScrollTrigger.getAll().forEach(t => t.kill());
    };
  }, []);

  return (
    <div className="content relative z-10">
      <div className="loading fixed w-screen h-screen top-0 left-0 flex items-center justify-center text-[var(--font-size-medium)] z-50 bg-[#D0CBC7]">Loading</div>
      <div className="trigger absolute top-0 h-full"></div>

      <div className="section relative mx-auto z-10 w-[calc(100vw-var(--padding)*2)] h-[calc(100vh-var(--padding)*2)] p-[var(--padding)]">
        <h1 className="text-[var(--font-size-large)] font-bold mb-[2vmin] inline-block">Airplanes.</h1>
        <h3 className="text-[var(--font-size-medium)] font-normal m-0">The beginners guide.</h3>
        <p className="mt-4">You've probably forgotten what these are.</p>
        <div className="scroll-cta absolute bottom-[var(--padding)] text-[var(--font-size-medium)] opacity-0 flex items-center gap-2">
          Scroll
          <svg className="w-6 h-6 animate-bounce mt-2" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 14l-7 7m0 0l-7-7m7 7V3" />
          </svg>
        </div>
      </div>

      <div className="section right text-right relative mx-auto z-10 w-[calc(100vw-var(--padding)*2)] h-[calc(100vh-var(--padding)*2)] p-[var(--padding)]">
        <h2 className="text-[var(--font-size-large)] font-bold mb-[2vmin] inline-block">They're kinda like buses...</h2>
      </div>

      <div className="ground-container relative overflow-hidden">
        <div className="parallax ground absolute top-0 left-0 right-0 bottom-[-100px] bg-no-repeat bg-top bg-cover origin-top -z-10 bg-[url('https://assets.codepen.io/557388/background-reduced.jpg')]"></div>

        <div className="section right text-right relative mx-auto z-10 w-[calc(100vw-var(--padding)*2)] h-[calc(100vh-var(--padding)*2)] p-[var(--padding)]">
          <h2 className="text-[var(--font-size-large)] font-bold mb-[2vmin] inline-block">..except they leave the ground.</h2>
          <p className="mt-4">Saaay what!?.</p>
        </div>

        <div className="section relative mx-auto z-10 w-[calc(100vw-var(--padding)*2)] h-[calc(100vh-var(--padding)*2)] p-[var(--padding)]">
          <h2 className="text-[var(--font-size-large)] font-bold mb-[2vmin] inline-block">They fly through the sky.</h2>
          <p className="mt-4">For realsies!</p>
        </div>

        <div className="section right text-right relative mx-auto z-10 w-[calc(100vw-var(--padding)*2)] h-[calc(100vh-var(--padding)*2)] p-[var(--padding)]">
          <h2 className="text-[var(--font-size-large)] font-bold mb-[2vmin] inline-block">Defying all known physical laws.</h2>
          <p className="mt-4">It's actual magic!</p>
        </div>

        <div className="parallax clouds absolute top-0 left-0 right-0 bottom-[-100px] bg-no-repeat bg-top bg-cover origin-top z-[2] bg-[url('https://assets.codepen.io/557388/clouds.png')]"></div>
      </div>

      <div className="blueprint relative bg-[#131C2A]">
        <svg width="100%" height="100%" viewBox="0 0 100 100" className="fixed top-0 left-0 w-screen h-screen stroke-white pointer-events-none invisible">
          <line id="line-length" x1="10" y1="80" x2="90" y2="80" strokeWidth="0.5"></line>
          <text id="text-length" x="50" y="78" fill="white" fontSize="2.5" textAnchor="middle" stroke="none" opacity="0">39.5 meters</text>
          <path id="line-wingspan" d="M10 50 L40 35 M60 35 L90 50" strokeWidth="0.5"></path>
          <text className="text-wingspan" x="25" y="38" fill="white" fontSize="2" textAnchor="middle" stroke="none" opacity="0">17.9m</text>
          <text className="text-wingspan" x="75" y="38" fill="white" fontSize="2" textAnchor="middle" stroke="none" opacity="0">17.9m</text>
          <circle id="circle-phalange" cx="60" cy="60" r="15" fill="transparent" strokeWidth="0.5"></circle>
        </svg>

        <div className="section dark text-white bg-transparent relative mx-auto z-10 w-[calc(100vw-var(--padding)*2)] h-[calc(100vh-var(--padding)*2)] p-[var(--padding)]">
          <h2 className="text-[var(--font-size-large)] font-bold mb-[2vmin] inline-block">The facts and figures.</h2>
          <p className="mt-4">Lets get into the nitty gritty...</p>
        </div>

        <div className="section dark length text-white relative mx-auto z-10 w-[calc(100vw-var(--padding)*2)] h-[calc(100vh-var(--padding)*2)] p-[var(--padding)]">
          <h2 className="text-[var(--font-size-large)] font-bold mb-[2vmin] inline-block">Length.</h2>
          <p className="mt-4">Long.</p>
        </div>

        <div className="section dark wingspan text-white relative mx-auto z-10 w-[calc(100vw-var(--padding)*2)] h-[calc(100vh-var(--padding)*2)] p-[var(--padding)]">
          <h2 className="text-[var(--font-size-large)] font-bold mb-[2vmin] inline-block">Wing Span.</h2>
          <p className="mt-4">I dunno, longer than a cat probably.</p>
        </div>

        <div className="section dark phalange text-white relative mx-auto z-10 w-[calc(100vw-var(--padding)*2)] h-[calc(100vh-var(--padding)*2)] p-[var(--padding)]">
          <h2 className="text-[var(--font-size-large)] font-bold mb-[2vmin] inline-block">Left Phalange</h2>
          <p className="mt-4">Missing</p>
        </div>

        <div className="section dark text-white relative mx-auto z-10 w-[calc(100vw-var(--padding)*2)] h-[calc(100vh-var(--padding)*2)] p-[var(--padding)]">
          <h2 className="text-[var(--font-size-large)] font-bold mb-[2vmin] inline-block">Engines</h2>
          <p className="mt-4">Turbine funtime</p>
        </div>
      </div>

      <div className="sunset bg-[url('https://assets.codepen.io/557388/sunset-reduced.jpg')] bg-no-repeat bg-top bg-cover origin-top">
        <div className="section relative mx-auto z-10 w-[calc(100vw-var(--padding)*2)] h-[calc(100vh-var(--padding)*2)] p-[var(--padding)]"></div>
        <div className="section end relative mx-auto z-10 w-[calc(100vw-var(--padding)*2)] h-[calc(100vh-var(--padding)*2)] p-[var(--padding)]">
          <h2 className="mb-[50vh] text-[var(--font-size-large)] font-bold inline-block">Emirates Airlines.</h2>
          <ul className="credits absolute bottom-[var(--padding)]">
            <li className="mt-2 text-white">Plane model by <a href="https://poly.google.com/view/8ciDd9k8wha" target="_blank" rel="noreferrer" className="!text-black hover:underline">Google</a></li>
            <li className="mt-2 text-white">Animated using <a href="https://greensock.com/scrolltrigger/" target="_blank" rel="noreferrer" className="!text-black hover:underline">GSAP ScrollTrigger</a></li>
            <li className="mt-2 text-white">Created by <a href="https://www.linkedin.com/in/sahil-miyawala-268852252" target="_blank" rel="noreferrer" className="!text-black hover:underline">Sahil Miyawala</a></li>
          </ul>
        </div>
      </div>
    </div>
  );
}
