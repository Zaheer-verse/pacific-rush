const assert = require("node:assert/strict");
global.window = global;
global.THREE = require("./vendor/three.js");
require("./vehicles.js");
for (const [type, ai] of [["sport",false],["gt",false],["sport",true],["sedan",true],["suv",true]]) {
    const car = createCar(0xff5314, type, ai);
    let count = 0, tris = 0;
    const box = new THREE.Box3();
    car.updateMatrixWorld();
    car.traverse(o => {
        if (!o.isMesh) return;
        count++;
        const g = o.geometry;
        const p = g.getAttribute("position");
        assert(p && p.array.every(Number.isFinite));
        if (!o.material.transparent) {
            g.computeBoundingBox();
            box.union(g.boundingBox.clone().applyMatrix4(o.matrixWorld));
        }
        tris += (g.index ? g.index.count : p.count) / 3;
    });
    const {x,y,z} = box.getSize(new THREE.Vector3());
    assert(x >= 1.85 && x < 2.5 && y > 1.12 && y < 2 && z > 4 && z < 5);
    assert(Math.abs(box.min.y) < 0.025);
    assert(!ai || count <= 7);
    car.userData.update(1/60, 32, .3, true, true, -.2, .7);
    car.userData.update(.1, -4, -.1, false, false, 0, 0);
    car.updateMatrixWorld();
    car.traverse(o => assert(o.matrixWorld.elements.every(Number.isFinite)));
    console.log(type, ai ? 'traffic' : 'driver', count, 'meshes', tris, 'triangles');
}
