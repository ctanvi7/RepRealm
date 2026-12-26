import React,{useEffect,useRef,useState} from 'react';
import {tracker,seatedExtensionTracker} from './motion.mjs';
export default function Camera({activate,pause,seatedExtension=false}:any){
 const video=useRef<HTMLVideoElement>(null),overlay=useRef<HTMLCanvasElement>(null), callbacks=useRef({activate,pause});callbacks.current={activate,pause};
 const [paused,setPaused]=useState(false);
 const pauseTracking=()=>{setPaused(true);callbacks.current.pause()};
 const [status,set]=useState('Opening local tracker…');
 useEffect(()=>{if(paused)return;let closed=false,stream:MediaStream,pose:any,frame=0;const detect=seatedExtension ? seatedExtensionTracker() : tracker();
 async function start(){try{
 const {FilesetResolver,PoseLandmarker}=await import('@mediapipe/tasks-vision');
 const wasm=await FilesetResolver.forVisionTasks('https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.22-rc.20250304/wasm');
 if(closed)return;
 pose=await PoseLandmarker.createFromOptions(wasm,{baseOptions:{modelAssetPath:'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task'},runningMode:'VIDEO',numPoses:1});
 if(closed){pose.close();return}
 stream=await navigator.mediaDevices.getUserMedia({video:{width:640,height:480},audio:false});
 if(closed){stream.getTracks().forEach(t=>t.stop());return}
 const v=video.current!;v.srcObject=stream;await v.play();let previous=-1,lastTime=0;
 function loop(time:number){if(closed)return;if(lastTime && time-lastTime>1500){set('Video paused. Reposition when ready.');pauseTracking();return}if(v.readyState>=2 && previous!==v.currentTime && time-lastTime>65){lastTime=time;previous=v.currentTime;
 const points=pose.detectForVideo(v,time).landmarks[0], event=detect(points,time);
 const ctx=overlay.current?.getContext('2d');if(ctx){ctx.clearRect(0,0,320,240);ctx.strokeStyle='#efcf7f';ctx.lineWidth=3;for(const [a,b] of [[11,12],[12,14],[14,16],[11,13],[13,15],[11,23],[12,24],[23,24],[24,26],[26,28]]){if(points?.[a]?.visibility>.75 && points[b].visibility>.75){ctx.beginPath();ctx.moveTo(points[a].x*320,points[a].y*240);ctx.lineTo(points[b].x*320,points[b].y*240);ctx.stroke()}}}
 set(event);if(event==='unreliable'){pauseTracking();return}if(event==='activate')callbacks.current.activate();}
 frame=requestAnimationFrame(loop)} frame=requestAnimationFrame(loop);
 }catch{if(!closed){set('Camera unavailable. Select keyboard controls.');callbacks.current.pause()}stream?.getTracks().forEach(t=>t.stop())}}
 start();return()=>{closed=true;cancelAnimationFrame(frame);stream?.getTracks().forEach(t=>t.stop());pose?.close()};},[seatedExtension,paused]);
 return <article><strong>Local camera · {status}</strong>{paused&&<button onClick={()=>{set("Recalibrating…");setPaused(false)}}>Resume and recalibrate</button>}<p>{seatedExtension ? "Turn your right side toward the camera with your hip, knee and ankle visible. Rest your foot to calibrate. Extend comfortably and return to count once, or switch to manual confirmation." : "Seated or standing, keep your right hand still to calibrate. Move it sideways to select, then return to centre. Pause or switch at any time."}</p><div style={{position:'relative',maxWidth:320,aspectRatio:'4 / 3'}}><video ref={video} muted playsInline style={{width:'100%',height:'100%',objectFit:'fill'}}/><canvas ref={overlay} width="320" height="240" style={{position:'absolute',inset:0,width:'100%',height:'100%'}}/></div></article>
}