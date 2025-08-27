// Three.js setup for 3D container
let scene, camera, renderer, model, mixer;
let mouse = { x: 0, y: 0 };
let targetRotation = { x: 0, y: 0 };
let currentRotation = { x: 0, y: 0 };

// Initialize Three.js scene
function initThreeJS() {
    const container = document.getElementById('three-container');
    
    // Scene setup
    scene = new THREE.Scene();
    //scene.background = new THREE.Color(0x222222); // Dark background to see objects better
    
    // Camera setup
    camera = new THREE.PerspectiveCamera(
        75,
        container.clientWidth / container.clientHeight,
        0.1,
        1000
    );
    camera.position.z = 5;
    
    // Renderer setup
    renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.setClearColor(0x000000, 0); // Transparent
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(renderer.domElement);
    
    // Lighting
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.6);
    scene.add(ambientLight);
    
    const directionalLight = new THREE.DirectionalLight(0xffffff, 0.8);
    directionalLight.position.set(50, 50, 50);
    directionalLight.castShadow = true;
    scene.add(directionalLight);
    
    // Try to load your logo GLB file, fallback to placeholder if it fails
    loadGLBModel('logo.glb');
    
    // Mouse move event listener
    container.addEventListener('mousemove', onMouseMove, false);
    container.addEventListener('mouseleave', onMouseLeave, false);
    
    // Handle window resize
    window.addEventListener('resize', onWindowResize, false);
    
    // Start animation loop
    animate();
}


// Create a placeholder 3D object (fallback)
function createPlaceholderObject() {
    const geometry = new THREE.BoxGeometry(2, 2, 2);
    const material = new THREE.MeshLambertMaterial({ 
        color: 0x4a90e2,
        transparent: true,
        opacity: 0.8
    });
    
    model = new THREE.Mesh(geometry, material);
    model.castShadow = true;
    model.receiveShadow = true;
    scene.add(model);
    console.log('Using placeholder cube - GLB file not loaded');
}

// Load GLB file with better error handling
function loadGLBModel(path) {
    // Check if GLTFLoader is available
    if (typeof THREE.GLTFLoader === 'undefined') {
        console.error('GLTFLoader not available - loading placeholder');
        createPlaceholderObject();
        return;
    }
    
    const loader = new THREE.GLTFLoader();
    console.log('Attempting to load GLB file:', path);
    
    loader.load(
        path,
        function (gltf) {
            console.log('GLB file loaded successfully!');
            
            // Remove placeholder object if it exists
            if (model) {
                scene.remove(model);
            }
            
            model = gltf.scene;
            
            // Get model bounding box for proper scaling
            const box = new THREE.Box3().setFromObject(model);
            const size = box.getSize(new THREE.Vector3()).length();
            const center = box.getCenter(new THREE.Vector3());
            
            console.log('Model size:', size);
            console.log('Model center:', center);
            
            // Scale model to fit in view (adjust multiplier as needed)
            const scale = 3 / size *2.0;
            model.scale.set(scale, scale, scale);
            
            // Center the model
            model.position.x = -center.x * scale;
            model.position.y = -center.y * scale;
            model.position.z = -center.z * scale;
            
            console.log('Applied scale:', scale);
            console.log('Final position:', model.position);
            
            // Debug model contents and fix materials
            let meshCount = 0;
            model.traverse(function (child) {
                if (child.isMesh) {
                    meshCount++;
                    child.castShadow = true;
                    child.receiveShadow = true;
                    
                    // Fix materials that might be invisible
                    if (child.material) {
                        // Ensure material is visible
                        child.material.transparent = false;
                        child.material.opacity = 1;
                        child.material.side = THREE.DoubleSide;
                        
                        // Add basic color if material has none
                        // if (!child.material.color || child.material.color.getHex() === 0x000000) {
                        //     child.material.color = new THREE.Color(0x4a90e2);
                        // }
                        
                        console.log('Fixed material for mesh:', child.name);
                    }
                }
            });
            console.log('Total meshes found:', meshCount);
            
            scene.add(model);
            console.log('Model added to scene successfully');
            
            // Setup animations if available
            if (gltf.animations && gltf.animations.length > 0) {
                mixer = new THREE.AnimationMixer(model);
                gltf.animations.forEach((clip) => {
                    mixer.clipAction(clip).play();
                });
                console.log('GLB animations loaded:', gltf.animations.length);
            }
        },
        function (progress) {
            console.log('Loading progress:', Math.round((progress.loaded / progress.total * 100)) + '%');
        },
        function (error) {
            console.error('Error loading GLB model:', error);
            console.log('Loading placeholder object instead');
            createPlaceholderObject();
        }
    );
}

// Mouse move handler for 3D object rotation
function onMouseMove(event) {
    const container = document.getElementById('three-container');
    const rect = container.getBoundingClientRect();
    
    mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    mouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
    
    // Calculate target rotation based on mouse position
    targetRotation.y = mouse.x * 0.3;
    targetRotation.x = mouse.y * 0.2;
}

// Mouse leave handler
function onMouseLeave() {
    targetRotation.x = 0;
    targetRotation.y = 0;
}

// Window resize handler
function onWindowResize() {
    const container = document.getElementById('three-container');
    camera.aspect = container.clientWidth / container.clientHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(container.clientWidth, container.clientHeight);
}

// Animation loop
function animate() {
    requestAnimationFrame(animate);
    
    if (model) {
        // Smooth rotation interpolation
        currentRotation.x += (targetRotation.x - currentRotation.x) * 0.05;
        currentRotation.y += (targetRotation.y - currentRotation.y) * 0.05;
        
        model.rotation.x = currentRotation.x;
        model.rotation.y = currentRotation.y;
        
        // Add a gentle continuous rotation
        model.rotation.y += 0.005;
    }
    
    // Update animations
    if (mixer) {
        mixer.update(0.016);
    }
    
    renderer.render(scene, camera);
}

// Initialize when DOM is loaded
document.addEventListener('DOMContentLoaded', initThreeJS);

// Smooth scrolling for navigation links
document.querySelectorAll('a[href^="#"]').forEach(anchor => {
    anchor.addEventListener('click', function (e) {
        e.preventDefault();
        const target = document.querySelector(this.getAttribute('href'));
        if (target) {
            target.scrollIntoView({
                behavior: 'smooth',
                block: 'start'
            });
        }
    });
});

// Expose loadGLBModel function globally for easy access
window.loadGLBModel = loadGLBModel;

// Example usage (uncomment when you have your GLB file):
// loadGLBModel('path/to/your/model.glb');
