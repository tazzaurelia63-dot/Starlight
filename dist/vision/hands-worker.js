'use strict';
// A classic worker permits MediaPipe's WASM loader to use importScripts.
// Transfer at most one frame at a time. Neither camera frames nor landmarks are persisted.
let tracker;
onmessage=async({data})=>{
 try{
  if(data.init){
   const [{HandLandmarker},model,runtime]=await Promise.all([import('./engine.js'),import('./model.js'),import('./runtime.js')]);
   const binary=await runtime.bytes();
   const wasmBinaryPath=URL.createObjectURL(new Blob([binary],{type:'application/wasm'}));
   try{
    const wasmLoaderPath=new URL('./wasm/vision_wasm_nosimd_internal.js',self.location.href).href;
    tracker=await HandLandmarker.createFromOptions({wasmBinaryPath,wasmLoaderPath},{
     baseOptions:{modelAssetBuffer:await model.bytes(),delegate:'CPU'},
     runningMode:'VIDEO',numHands:2,minHandDetectionConfidence:.57,minTrackingConfidence:.54,minHandPresenceConfidence:.54
    });
   }finally{URL.revokeObjectURL(wasmBinaryPath)}
   postMessage({ready:true});return
  }
  const found=tracker.detectForVideo(data.frame,data.time);
  postMessage({hands:found.landmarks})
 }catch(error){postMessage({error:String(error)})}
 finally{data.frame?.close()}
};
