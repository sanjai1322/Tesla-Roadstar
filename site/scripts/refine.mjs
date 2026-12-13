// Run from site/. Dimensions are in metres, with Y up and the nose pointing along -X.
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS, KHRDracoMeshCompression } from '@gltf-transform/extensions';
import draco from 'draco3dgltf';
import { BoxGeometry, CylinderGeometry, ExtrudeGeometry, Shape, TorusGeometry } from 'three';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { mkdir } from 'node:fs/promises';

const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({
  'draco3d.decoder': await draco.createDecoderModule(),
  'draco3d.encoder': await draco.createEncoderModule(),
});
const tau = Math.PI * 2;
const finishes = {
  graphite: [[.015,.018,.024,1],.56,.29],
  milled: [[.67,.71,.78,1],.8,.19],
  satin: [[.54,.58,.65,1],.42,.31],
  bronze: [[.53,.29,.12,1],.72,.24],
  shadow: [[.004,.005,.008,1],.08,.69],
};
function plate(points, depth, edge = .001) {
  const outline = new Shape();
  points.forEach(([x,y],i) => i ? outline.lineTo(x,y) : outline.moveTo(x,y));
  outline.closePath();
  return new ExtrudeGeometry(outline, {
    depth, bevelEnabled:true, bevelSize:edge, bevelThickness:edge, bevelSegments:3,
  });
}
function wheelFace() {
  const groups = {graphite:[], milled:[], bronze:[], satin:[], shadow:[]};
  function disc(material, radius, depth, z) {
    groups[material].push(new CylinderGeometry(radius,radius,depth,96).rotateX(Math.PI/2).translate(0,0,z));
  }
  function bead(material, radius, width, z) {
    groups[material].push(new TorusGeometry(radius,width,8,112).translate(0,0,z));
  }
  disc('graphite',.306,.008,-.163);
  bead('milled',.305,.002,-.168);
  bead('shadow',.311,.003,-.165);
  for (let i=0;i<5;i++) {
    const angle = i*tau/5;
    const add = (key, points, depth, z, bevel) =>
      groups[key].push(plate(points,depth,bevel).translate(0,0,z).rotateZ(angle));
    // Each satin panel follows the circular lip and narrows to a raised ridge.
    const arc = [];
    for (let j=0;j<=18;j++) {
      const a = .12 + (tau/5-.24)*j/18;
      arc.push([Math.sin(a)*.299, Math.cos(a)*.299]);
    }
    const tip = [.09*Math.sin(Math.PI/5), .09*Math.cos(Math.PI/5)];
    add('milled',[tip,...arc],.008,-.169,.0018);
    add('satin',[[.059,.081],...arc.slice(1,-1).map(([x,y])=>[x*.982,y*.982])],.003,-.172,.001);
    add('graphite',[[-.014,.03],[-.032,.296],[.032,.296],[.014,.03]],.015,-.177,.002);
    for (const sign of [-1,1]) {
      add('milled',[[.013,.062],[.029,.297],[.032,.297],[.016,.062]].map(([x,y])=>[sign*x,y]),.004,-.18,.0006);
      add('bronze',[[.009,.089],[.017,.228],[.01,.171]].map(([x,y])=>[sign*x,y]),.003,-.18,.0008);
    }
  }
  disc('graphite',.062,.016,-.171);
  disc('shadow',.045,.004,-.18);
  bead('milled',.0445,.0014,-.182);
  disc('graphite',.04,.003,-.183);
  groups.milled.push(plate([[-.024,.014],[-.006,.012],[0,-.025],[.006,.012],[.024,.014],[.02,.018],[.005,.019],[0,.015],[-.005,.019],[-.02,.018]],.002,.0005).translate(0,0,-.186));
  groups.milled.push(plate([[-.026,.019],[0,.022],[.026,.019],[.025,.022],[0,.025],[-.025,.022]],.001,.00035).translate(0,0,-.186));
  return groups;
}

function lowerBody() {
  const graphite = [], milled = [], shadow = [];
  for (const side of [-1,1]) {
    // Full-depth rocker extension with a rolled lip at the rear arch.
    const rocker = plate([[-1.067,.151],[-1.032,.265],[.899,.258],[1.126,.288],[1.167,.154]],.112,.005);
    graphite.push(rocker.translate(0,0,side>0 ? .865 : -.977));
    const rib = plate([[-1.03,.159],[.90,.165],[1.13,.2],[1.126,.192],[.89,.157]],.004,.001);
    milled.push(rib.translate(0,0,side>0 ? 0.982 : -.986));
    for (let i=0;i<7;i++) {
      const fin = new BoxGeometry(.089,.012,.009).rotateZ(.32);
      shadow.push(fin.translate(.972+i*.013,.174+i*.012,side*.983));
    }
  }
  // Inner wheel tubs close the view through the arches without covering the tyres.
  for (const x of [-1.43,1.55]) {
    for (const sign of [-1,1]) {
      const arch = new CylinderGeometry(.407,.407,.28,80,1,true,-Math.PI/2-.46,Math.PI+.92);
      arch.rotateX(Math.PI/2).rotateZ(Math.PI).translate(x,.376,sign*.793);
      shadow.push(arch);
    }
  }
  const nose = [[-1.824,-.908],[-2.14,-.895],[-2.307,-.734],[-2.345,-.554],[-2.345,.554],[-2.307,.734],[-2.14,.895],[-1.824,.908],[-1.824,.60],[-2.232,.52],[-2.232,-.52],[-1.824,-.60]];
  shadow.push(plate(nose,.099,.006).rotateX(-Math.PI/2).translate(0,.16,0));
  const lip = [[-1.855,-.92],[-2.105,-.929],[-2.304,-.790],[-2.391,-.556],[-2.391,.556],[-2.304,.790],[-2.105,.929],[-1.855,.92],[-1.855,.76],[-2.235,.56],[-2.235,-.56],[-1.855,-.76]];
  graphite.push(plate(lip,.03,.006).rotateX(-Math.PI/2).translate(0,.133,0));
  milled.push(plate(lip,.004,.001).rotateX(-Math.PI/2).translate(-.004,.133,0));
  // Recessed intake blades beneath the smoked lamp lens.
  for(let i=0;i<5;i++) {
    const width = 1.12 + i*.033;
    shadow.push(new BoxGeometry(.014,.008,width).translate(-2.345,.241+.022*i,0));
  }
  return {graphite, milled, shadow};
}

function makeMesh(doc, name, groups, materials) {
  const mesh = doc.createMesh(name);
  const accessor = (array,type) => doc.createAccessor().setType(type).setArray(array).setBuffer(doc.getRoot().listBuffers()[0]);
  for (const [finish,parts] of Object.entries(groups)) {
    const raw = parts.map(p => (p.index ? p.toNonIndexed() : p).deleteAttribute('uv'));
    const geom = mergeVertices(mergeGeometries(raw),.00001);
    mesh.addPrimitive(doc.createPrimitive()
      .setAttribute('POSITION',accessor(geom.attributes.position.array,'VEC3'))
      .setAttribute('NORMAL',accessor(geom.attributes.normal.array,'VEC3'))
      .setIndices(accessor(geom.index.array,'SCALAR')).setMaterial(materials[finish]));
  }
  return mesh;
}

await mkdir('public/models/refined',{recursive:true});
for (const variant of ['studio','animated','rigged']) {
  const file = 'roadster_' + variant + '.glb';
  const doc = await io.read('public/models/'+file);
  const root = doc.getRoot(), nodes = root.listNodes(), scene = root.listScenes()[0];
  const materials = {};
  for (const [key,[color,metal,rough]] of Object.entries(finishes)) {
    materials[key] = doc.createMaterial('Aero • '+key).setDoubleSided(key === "shadow").setBaseColorFactor(color).setMetallicFactor(metal).setRoughnessFactor(rough);
  }
  for (const mat of root.listMaterials()) {
    if (mat.getName().includes('carbon composite')) mat.setBaseColorFactor([.008,.01,.015,1]).setMetallicFactor(.42).setRoughnessFactor(.32);
  }
  const wheel = makeMesh(doc,'Forged aero face',wheelFace(),materials);
  for (const id of ['FL','FR','RL','RR']) {
    const face = doc.createNode('Aero face '+id).setMesh(wheel);
    if (variant === 'studio') {
      const rear = id[0] === 'R', left = id[1] === 'L';
      face.setTranslation([rear ? 1.55 : -1.43, rear ? .3826 : .377, left ? .858 : -.858]);
      if (left) face.setRotation([0,1,0,0]);
      if (rear) face.setScale([1.015,1.015,1.07]);
      scene.addChild(face);
    } else {
      const anchor = nodes.find(n => n.getName().startsWith('WHEEL_'+id+' ') && !n.getMesh());
      anchor.addChild(face);
    }
  }
  const chassis = variant === 'studio' ? scene : nodes.find(n => n.getName().startsWith('RIG • sprung chassis') && !n.getMesh());
  chassis.addChild(doc.createNode('Lower aero package').setMesh(makeMesh(doc,'Splitter and sills',lowerBody(),materials)));
  doc.createExtension(KHRDracoMeshCompression).setRequired(true).setEncoderOptions({quantizationBits:{POSITION:16,NORMAL:12}});
  const output = 'public/models/refined/'+file;
  await io.write(output,doc);
  const check = (await io.read(output)).getRoot();
  if (check.listAnimations().length !== root.listAnimations().length || check.listCameras().length !== root.listCameras().length ||
    check.listNodes().filter(n=>n.getName().startsWith('Aero face ')).length !== 4) throw Error('Incomplete export: '+file);
  console.log(file,check.listMeshes().length,'meshes,',check.listAnimations().length,'animations,',check.listCameras().length,'cameras');
}
