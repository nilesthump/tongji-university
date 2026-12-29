// Optional distribution pass. The uncompressed sources are recreated by export-interiors.mjs.
import {NodeIO} from '@gltf-transform/core';
import {KHRDracoMeshCompression} from '@gltf-transform/extensions';
import {draco} from '@gltf-transform/functions';
import draco3d from 'draco3dgltf';
import {readFile,writeFile} from 'node:fs/promises';
const io=new NodeIO().registerExtensions([KHRDracoMeshCompression]).registerDependencies({
  'draco3d.encoder':await draco3d.createEncoderModule(),
  'draco3d.decoder':await draco3d.createDecoderModule()
});
for(const campus of ['siping','jiading']){
  const file=new URL('../models/'+campus+'-interior.glb',import.meta.url);
  const doc=await io.readBinary(await readFile(file));
  if(process.argv.includes('--decode')){
    for(const ext of doc.getRoot().listExtensionsUsed())if(ext.extensionName==='KHR_draco_mesh_compression')ext.dispose();
    const path=new URL('../models/'+campus+'-decoded.glb',import.meta.url);
    await writeFile(path,await io.writeBinary(doc));
    console.log(path.pathname);
    continue;
  }
  const records=d=>d.getRoot().listNodes().map(n=>[n.getName(),n.getExtras(),n.getMesh()?.listPrimitives().length]);
  const before=JSON.stringify(records(doc));
  await doc.transform(draco({quantizePosition:20,quantizeNormal:13,quantizeColor:13,quantizeTexcoord:19,quantizeGeneric:16}));
  const out=await io.writeBinary(doc);
  const check=await io.readBinary(out);
  if(JSON.stringify(records(check))!==before)throw Error('Changed interior metadata');
  await writeFile(file,out);
  console.log(campus,out.byteLength);
}
