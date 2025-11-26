<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Continuous Physics Ball Dropper</title>
    <!-- Tailwind CSS for utility styling -->
    <script src="https://cdn.tailwindcss.com"></script>
    <script src="https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js"></script>
    <script src="https://cdnjs.cloudflare.com/ajax/libs/cannon.js/0.6.2/cannon.min.js"></script>
    <script src="https://cdnjs.cloudflare.com/ajax/libs/tone/14.8.49/Tone.min.js"></script>
    <style>
        /* CRITICAL: Ensure no scrolling and fit to viewport */
        html, body {
            margin: 0;
            padding: 0;
            overflow: hidden;
            width: 100%;
            height: 100%;
            font-family: 'Inter', sans-serif;
            background-color: #1f2937; /* Dark background */
        }
        canvas {
            display: block;
        }
    </style>
</head>
<body class="flex items-center justify-center">

    <div id="game-container" class="w-full h-full relative">
        <!-- Canvas will be appended here -->
    </div>

    <div id="overlay" class="absolute inset-0 bg-gray-900 bg-opacity-70 flex items-center justify-center z-10 p-4 transition-opacity duration-500">
        <button id="start-button" class="px-8 py-4 text-2xl font-bold text-white bg-indigo-600 rounded-xl shadow-lg hover:bg-indigo-500 transition-all transform hover:scale-105">
            Start & Enable Sound (Click Anywhere!)
        </button>
    </div>
    
    <script>
        // --- Global Variables ---
        let scene, camera, renderer, world;
        const timeStep = 1 / 60; // Cannon.js recommended time step
        let meshes = [];
        let bodies = [];

        // Tone.js Synths
        let dropSynth, collisionSynth;
        const BALL_RADIUS = 0.5;
        const BALL_MASS = 1;
        const BALL_COLOR = 0xffa500; // Orange color

        // --- Firebase Globals (Needed for boilerplate, but not used for local game state) ---
        const appId = typeof __app_id !== 'undefined' ? __app_id : 'default-app-id';
        const firebaseConfig = typeof __firebase_config !== 'undefined' ? JSON.parse(__firebase_config) : {};

        // --- SOUND SETUP (Tone.js) ---

        function setupSounds() {
            // Satisfying Drop Sound: A short, resonant sine wave
            dropSynth = new Tone.PolySynth(Tone.Synth, {
                oscillator: { type: 'sine' },
                envelope: {
                    attack: 0.005,
                    decay: 0.1,
                    sustain: 0.0,
                    release: 0.1
                }
            }).toDestination();

            // Satisfying Collision Sound: A simple membrane/percussive sound
            collisionSynth = new Tone.MembraneSynth({
                pitchDecay: 0.05,
                octaves: 2,
                envelope: {
                    attack: 0.001,
                    decay: 0.1,
                    sustain: 0.0
                }
            }).toDestination();
        }

        function playDropSound() {
            if (Tone.context.state === 'running') {
                dropSynth.triggerAttackRelease("C5", "8n");
            }
        }

        function playCollisionSound() {
            if (Tone.context.state === 'running') {
                collisionSynth.triggerAttackRelease("A2", "16n");
            }
        }

        // --- GAME INITIALIZATION (Three.js and Cannon.js) ---

        function init() {
            // 1. Scene setup
            scene = new THREE.Scene();
            scene.background = new THREE.Color(0x273444); // Slightly lighter dark blue

            // 2. Camera setup
            const aspectRatio = window.innerWidth / window.innerHeight;
            // Use OrthographicCamera for a simpler, fixed 2D-like perspective or PerspectiveCamera
            // Using PerspectiveCamera for a more immersive 3D feel
            camera = new THREE.PerspectiveCamera(75, aspectRatio, 0.1, 1000);
            camera.position.set(0, 5, 10);
            camera.lookAt(0, 0, 0);

            // 3. Renderer setup
            renderer = new THREE.WebGLRenderer({ antialias: true });
            renderer.setSize(window.innerWidth, window.innerHeight);
            renderer.setPixelRatio(window.devicePixelRatio);
            document.getElementById('game-container').appendChild(renderer.domElement);

            // 4. Lighting
            const ambientLight = new THREE.AmbientLight(0xffffff, 0.7);
            scene.add(ambientLight);
            const directionalLight = new THREE.DirectionalLight(0xffffff, 0.5);
            directionalLight.position.set(5, 10, 7.5);
            scene.add(directionalLight);

            // 5. Cannon.js World
            world = new CANNON.World();
            world.gravity.set(0, -9.82, 0); // Standard gravity
            world.broadphase = new CANNON.NaiveBroadphase();
            world.solver.iterations = 10;

            // 6. Create Ground Plane
            const groundShape = new CANNON.Plane();
            const groundBody = new CANNON.Body({ mass: 0, shape: groundShape });
            // Rotate the plane to face up (it's initially created facing positive Z)
            groundBody.quaternion.setFromAxisAngle(new CANNON.Vec3(1, 0, 0), -Math.PI / 2);
            world.addBody(groundBody);

            // Ground Mesh (Three.js) - purely visual
            const groundGeometry = new THREE.PlaneGeometry(30, 30);
            const groundMaterial = new THREE.MeshPhongMaterial({ color: 0x22c55e, side: THREE.DoubleSide }); // Green ground
            const groundMesh = new THREE.Mesh(groundGeometry, groundMaterial);
            groundMesh.rotation.x = -Math.PI / 2;
            groundMesh.position.y = -BALL_RADIUS; // Position slightly below where balls will land
            scene.add(groundMesh);

            // 7. Add resize listener for viewport responsiveness
            window.addEventListener('resize', onWindowResize, false);
            
            // 8. Add click listener for dropping balls
            renderer.domElement.addEventListener('click', dropBallFromClick, false);

            // Start animation loop
            animate();
        }

        // Handle viewport resize to prevent scrolling and maintain aspect ratio
        function onWindowResize() {
            camera.aspect = window.innerWidth / window.innerHeight;
            camera.updateProjectionMatrix();
            renderer.setSize(window.innerWidth, window.innerHeight);
        }

        // --- BALL DROPPING LOGIC ---

        function createBall(x, y, z) {
            // Cannon.js body
            const sphereShape = new CANNON.Sphere(BALL_RADIUS);
            const sphereBody = new CANNON.Body({ mass: BALL_MASS, shape: sphereShape });
            sphereBody.position.set(x, y, z);
            world.addBody(sphereBody);
            bodies.push(sphereBody);

            // Three.js mesh
            const sphereGeometry = new THREE.SphereGeometry(BALL_RADIUS, 32, 32);
            const sphereMaterial = new THREE.MeshPhongMaterial({ color: BALL_COLOR, shininess: 100, flatShading: false });
            const sphereMesh = new THREE.Mesh(sphereGeometry, sphereMaterial);
            sphereMesh.castShadow = true;
            sphereMesh.receiveShadow = true;
            scene.add(sphereMesh);
            meshes.push(sphereMesh);

            // Add collision listener to the ball
            sphereBody.addEventListener('collide', (e) => {
                // Only play sound if the impact velocity is significant
                const impactVelocity = e.contact.getImpactVelocityAlongNormal();
                if (Math.abs(impactVelocity) > 2) {
                    playCollisionSound();
                }
            });

            playDropSound();
        }
        
        // Convert screen coordinates to world coordinates for dropping the ball
        function dropBallFromClick(event) {
            // Start Tone.js AudioContext if it's suspended
            if (Tone.context.state !== 'running') {
                Tone.start();
                // If it was the first click, hide the overlay
                document.getElementById('overlay').style.opacity = '0';
                setTimeout(() => document.getElementById('overlay').style.display = 'none', 500);
            }

            // Normalize mouse coordinates to [-1, 1]
            const mouseX = (event.clientX / window.innerWidth) * 2 - 1;
            const mouseY = -(event.clientY / window.innerHeight) * 2 + 1;

            // Simple coordinate mapping (assuming fixed camera position)
            // This is a simplification. A more accurate method uses raycasting.
            
            // Set Z=0 in the world plane, which is where the camera is looking
            const vector = new THREE.Vector3(mouseX, mouseY, 0.5);
            vector.unproject(camera);

            // Define a ray from the camera through the mouse position
            const raycaster = new THREE.Raycaster();
            raycaster.setFromCamera({ x: mouseX, y: mouseY }, camera);

            // The dropping point will be 8 units above the center of the scene (Y=8)
            const dropY = 8; 
            
            // Calculate the X and Z world coordinates at Y=dropY
            // We find the point along the ray where Y=dropY
            const direction = raycaster.ray.direction;
            const origin = raycaster.ray.origin;

            // t = (dropY - origin.y) / direction.y
            const t = (dropY - origin.y) / direction.y;

            // Final drop position
            const dropX = origin.x + direction.x * t;
            const dropZ = origin.z + direction.z * t;
            
            // Drop the ball
            createBall(dropX, dropY, dropZ);
        }

        // --- ANIMATION LOOP ---

        function animate() {
            requestAnimationFrame(animate);

            // Update physics world
            world.step(timeStep);

            // Sync Three.js meshes with Cannon.js bodies
            for (let i = 0; i < bodies.length; i++) {
                meshes[i].position.copy(bodies[i].position);
                meshes[i].quaternion.copy(bodies[i].quaternion);
            }

            renderer.render(scene, camera);
        }

        // --- Startup ---
        
        // Use the start button to initialize and enable audio
        document.getElementById('start-button').addEventListener('click', () => {
            if (Tone.context.state !== 'running') {
                Tone.start();
            }
            document.getElementById('overlay').style.opacity = '0';
            setTimeout(() => document.getElementById('overlay').style.display = 'none', 500);
        });

        // Initialize on window load
        window.onload = function() {
            setupSounds();
            init();
        };

    </script>
</body>
</html>