import asyncio
import json
import time
from datetime import datetime
from fastapi import FastAPI, WebSocket, WebSocketDisconnect, Request
from fastapi.responses import StreamingResponse
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

app = FastAPI(title="NXGen-Airport Backend API - KISS Model")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

airport_network = [
    {"id": "entree", "name": "Entrée Principale", "surface": 150.0},
    {"id": "securite", "name": "Security Checkpoint", "surface": 100.0},
    {"id": "hall_c", "name": "Hall Central", "surface": 300.0},
    {"id": "portes", "name": "Boarding Gates", "surface": 400.0}
]

# Source de vérité unique (Le flux YOLO)
hall_c_history = [] 

# État instantané du réseau
current_state = {
    "entree": {"count": 10},
    "securite": {"count": 15},
    "hall_c": {"count": 20},
    "portes": {"count": 25}
}

micro_history = {z["id"]: [] for z in airport_network}
frame_db = {}
active_streams = set()

class ZoneUpdate(BaseModel):
    people_count: int

def determine_state(density: float, wait_time: int) -> str:
    if density > 4.0 or wait_time > 15:
        return "Rouge"
    elif density < 2.0 and wait_time < 5:
        return "Vert"
    else:
        return "Orange"

def update_simulated_flows():
    """
    KISS : La foule se déplace dans le temps.
    Si le Hall C est mis à jour toutes les 2s par YOLO :
    - La sécurité c'est le Hall C d'il y a 1 min (30 itérations).
    - Les portes c'est le Hall C d'il y a 2 min (60 itérations).
    - L'entrée est une moyenne lissée.
    Totalement déterministe et incassable.
    """
    current_hall = hall_c_history[-1] if hall_c_history else 20
    current_state["hall_c"]["count"] = current_hall
    
    if len(hall_c_history) >= 30:
        current_state["securite"]["count"] = hall_c_history[-30]
    else:
        current_state["securite"]["count"] = hall_c_history[0] if hall_c_history else 15
        
    if len(hall_c_history) >= 60:
        current_state["portes"]["count"] = hall_c_history[-60]
    else:
        current_state["portes"]["count"] = hall_c_history[0] if hall_c_history else 25
        
    if len(hall_c_history) >= 5:
        avg_5 = sum(hall_c_history[-5:]) / 5
        current_state["entree"]["count"] = max(0, avg_5 * 0.8)
    else:
        current_state["entree"]["count"] = 10

def generate_predictions(history_list):
    """Prédiction Asymptotique Amortie"""
    if len(history_list) < 5:
        current = history_list[-1] if history_list else 20
        return [{"time": f"+{m}m", "count": int(current)} for m in range(1, 16)]
        
    recent = history_list[-10:] if len(history_list) >= 10 else history_list
    mid = len(recent) // 2
    avg_past = sum(recent[:mid]) / mid
    avg_recent = sum(recent[mid:]) / (len(recent) - mid)
    
    pente = avg_recent - avg_past
    
    preds = []
    current_val = float(recent[-1])
    for m in range(1, 16):
        # Amortissement fort : la courbe s'aplatit avec le temps
        damped_slope = pente * (0.8 ** m)
        current_val += damped_slope
        current_val = max(0, current_val)
        preds.append({"time": f"+{m}m", "count": int(current_val)})
        
    return preds

@app.post("/update-zone/hall_c")
async def update_zone(data: ZoneUpdate):
    """Source de vérité unique depuis YOLO."""
    hall_c_history.append(data.people_count)
    if len(hall_c_history) > 200: 
        hall_c_history.pop(0)
    return {"status": "success"}

@app.post("/update-frame/{stream_name}")
async def update_frame(stream_name: str, request: Request):
    """Reçoit la vidéo MJPEG de YOLO."""
    frame_bytes = await request.body()
    frame_db[stream_name] = frame_bytes
    active_streams.add(stream_name)
    return {"status": "ok"}

async def frame_generator(stream_name: str):
    while True:
        if stream_name in frame_db:
            yield (b'--frame\r\n'
                   b'Content-Type: image/jpeg\r\n\r\n' + frame_db[stream_name] + b'\r\n')
        await asyncio.sleep(0.1)

@app.get("/video-feed/{stream_name}")
async def video_feed(stream_name: str):
    return StreamingResponse(frame_generator(stream_name), media_type="multipart/x-mixed-replace; boundary=frame")

async def micro_history_loop():
    while True:
        now_str = datetime.now().strftime("%H:%M:%S")
        for z in airport_network:
            zid = z["id"]
            c = current_state[zid]["count"]
            d = round(c / z["surface"], 2)
            micro_history[zid].append({"time": now_str, "density": d, "count": int(c)})
            if len(micro_history[zid]) > 8: 
                micro_history[zid].pop(0)
        await asyncio.sleep(15)

@app.on_event("startup")
async def startup_event():
    now_str = datetime.now().strftime("%H:%M:%S")
    for z in airport_network:
        zid = z["id"]
        for _ in range(8):
            micro_history[zid].append({"time": now_str, "density": 0.0, "count": 0})
    asyncio.create_task(micro_history_loop())

@app.websocket("/ws/crowd-data")
async def websocket_endpoint(websocket: WebSocket):
    await websocket.accept()
    try:
        while True:
            update_simulated_flows()
            hall_preds = generate_predictions(hall_c_history)
            
            payload = []
            for z in airport_network:
                zid = z["id"]
                c = int(current_state[zid]["count"])
                d = round(c / z["surface"], 2)
                w = int(2 + 5 * d)
                state = determine_state(d, w)
                
                # Mock des pressions in/out cohérentes avec la valeur count
                fin = int(c * 0.15) + 5
                fout = int(c * 0.12) + 4
                
                # Applique la tendance du Hall C à toutes les zones avec mise à l'échelle
                scale = z["surface"] / 300.0
                zone_preds = [{"time": p["time"], "count": int(p["count"] * scale)} for p in hall_preds]
                
                payload.append({
                    "id": zid,
                    "name": z["name"],
                    "people_count": c,
                    "density": d,
                    "wait_time": w,
                    "state": state,
                    "micro_history": micro_history[zid],
                    "pressures": [{"name": "Entrant", "value": fin}, {"name": "Sortant", "value": fout}],
                    "macro_prediction": zone_preds
                })
            
            await websocket.send_text(json.dumps(payload))
            await asyncio.sleep(2)
            
    except WebSocketDisconnect:
        pass
