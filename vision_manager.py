import os
import time
import threading
import requests
import cv2
from ultralytics import YOLO

INPUT_DIR = "input_streams"
API_URL_DATA = "http://localhost:8000/update-zone/hall_c" # Ciblage strict KISS
API_URL_FRAME = "http://localhost:8000/update-frame/"

SEND_INTERVAL_DATA = 2.0  
SEND_INTERVAL_FRAME = 0.15 

active_threads = {}
model = YOLO('data/yolov8n.pt')

def send_frame_to_api(api_url, frame_bytes):
    try:
        requests.post(api_url, data=frame_bytes, headers={'Content-Type': 'image/jpeg'}, timeout=1.0)
    except requests.exceptions.RequestException:
        pass

def process_video_stream(filename):
    video_path = os.path.join(INPUT_DIR, filename)
    stream_name = filename.replace('.mp4', '')
    api_frame_url = API_URL_FRAME + stream_name
    
    print(f"[{stream_name}] Démarrage du traitement...")
    
    cap = cv2.VideoCapture(video_path)
    if not cap.isOpened():
        print(f"[{stream_name}] Erreur d'ouverture vidéo.")
        active_threads.pop(filename, None)
        return

    last_data_time = 0
    last_frame_time = 0
    
    while filename in active_threads and active_threads[filename]['running']:
        ret, frame = cap.read()
        if not ret:
            cap.set(cv2.CAP_PROP_POS_FRAMES, 0)
            continue
            
        results = model(frame, classes=0, verbose=False)
        person_count = len(results[0].boxes)
        annotated_frame = results[0].plot()
        
        current_time = time.time()
        
        if current_time - last_data_time >= SEND_INTERVAL_DATA:
            last_data_time = current_time
            if stream_name == 'Terminal_C':
                try:
                    requests.post(API_URL_DATA, json={"people_count": person_count}, timeout=1.0)
                except requests.exceptions.RequestException:
                    pass
                
        if current_time - last_frame_time >= SEND_INTERVAL_FRAME:
            last_frame_time = current_time
            _, buffer = cv2.imencode('.jpg', annotated_frame, [cv2.IMWRITE_JPEG_QUALITY, 60])
            threading.Thread(target=send_frame_to_api, args=(api_frame_url, buffer.tobytes())).start()
                
        time.sleep(0.1) # OPTIMISATION CRITIQUE : CPU allégé

    cap.release()
    print(f"[{stream_name}] Arrêt du traitement.")

def main():
    print(f"Démarrage du Vision Manager (KISS Mode). Surveillance du dossier: {INPUT_DIR}")
    if not os.path.exists(INPUT_DIR):
        os.makedirs(INPUT_DIR)
        
    while True:
        try:
            current_files = set([f for f in os.listdir(INPUT_DIR) if f.endswith('.mp4')])
            
            for file in current_files:
                if file not in active_threads:
                    active_threads[file] = {'running': True}
                    t = threading.Thread(target=process_video_stream, args=(file,))
                    t.daemon = True
                    active_threads[file]['thread'] = t
                    t.start()
                    
            for filename in list(active_threads.keys()):
                if filename not in current_files:
                    active_threads[filename]['running'] = False
                    del active_threads[filename]
                    
            time.sleep(2)
            
        except KeyboardInterrupt:
            print("Arrêt du manager...")
            for filename in active_threads:
                active_threads[filename]['running'] = False
            break
        except Exception as e:
            print(f"Erreur Manager: {e}")
            time.sleep(2)

if __name__ == '__main__':
    main()