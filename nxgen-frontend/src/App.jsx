import React, { useState, useEffect } from 'react';
import { ResponsiveContainer, LineChart, Line, BarChart, Bar, AreaChart, Area, YAxis, XAxis, Tooltip } from 'recharts';

function App() {
  const [networkData, setNetworkData] = useState([]);
  const [socketStatus, setSocketStatus] = useState('Connexion...');
  const [currentTab, setCurrentTab] = useState('dashboard');

  useEffect(() => {
    const ws = new WebSocket('ws://localhost:8000/ws/crowd-data');

    ws.onopen = () => setSocketStatus('Connecté');
    ws.onmessage = (event) => {
      try { 
        setNetworkData(JSON.parse(event.data));
      } 
      catch (e) { console.error('Erreur parsing', e); }
    };
    ws.onclose = () => setSocketStatus('Déconnecté');
    ws.onerror = () => setSocketStatus('Erreur');

    return () => ws.close();
  }, []);

  const getStatusColor = (state) => {
    if (state === 'Vert') return 'bg-green-500';
    if (state === 'Orange') return 'bg-orange-500';
    if (state === 'Rouge') return 'bg-red-500';
    return 'bg-gray-500';
  };

  const knownZones = [
    { id: 'entree', top: '75%', left: '20%' },
    { id: 'securite', top: '65%', left: '42%' },
    { id: 'hall_c', top: '50%', left: '50%' },
    { id: 'portes', top: '25%', left: '40%' }
  ];

  const renderMap = () => (
    <section className="bg-gray-800 rounded-xl border border-gray-700 p-6 shadow-xl w-full h-full flex flex-col">
      <h3 className="text-lg font-semibold mb-4 text-gray-200">Topologie du Réseau Aérogare</h3>
      <div className="relative w-full bg-gray-900 rounded-xl overflow-hidden border border-gray-600 shadow-inner flex-1 flex items-center justify-center">
        <img 
          src="/airport_map.png" 
          alt="Carte de l'aéroport" 
          className="w-full h-auto opacity-60 mix-blend-luminosity block"
          onError={(e) => { e.target.style.display = 'none'; }}
        />
        
        {networkData.map(zone => {
          const known = knownZones.find(c => c.id === zone.id);
          if(!known) return null;
          const colorClass = getStatusColor(zone.state);

          return (
            <div 
              key={`map-zone-${zone.id}`}
              className={`absolute w-6 h-6 -ml-3 -mt-3 rounded-full ${colorClass} border-2 border-white shadow-[0_0_15px_rgba(0,0,0,0.8)] z-10 transition-colors duration-500`}
              style={{ top: known.top, left: known.left }}
            >
              <div className={`absolute inset-0 rounded-full ${colorClass} animate-ping opacity-75`}></div>
              <span className={`absolute top-8 left-1/2 -translate-x-1/2 bg-gray-900 px-3 py-1 rounded-md text-xs font-bold whitespace-nowrap border border-gray-600 text-gray-200 shadow-xl backdrop-blur-sm`}>
                {zone.name}
              </span>
            </div>
          );
        })}
      </div>
    </section>
  );

  const renderDashboard = () => (
    <section className="w-full space-y-6">
      {networkData.map(zone => {
        const isVert = zone.state === 'Vert';
        const isOrange = zone.state === 'Orange';
        
        const borderColor = isVert ? 'border-green-600' : isOrange ? 'border-orange-500' : 'border-red-600';
        const bgColor = isVert ? 'bg-green-900/10' : isOrange ? 'bg-orange-900/10' : 'bg-red-900/10';
        const badgeColor = isVert ? 'bg-green-900 text-green-300' : isOrange ? 'bg-orange-900 text-orange-300' : 'bg-red-900 text-red-300';
        const strokeColor = isVert ? '#4ADE80' : isOrange ? '#FB923C' : '#F87171';

        return (
          <div key={zone.id} className={`rounded-xl border ${borderColor} ${bgColor} overflow-hidden shadow-2xl transition-colors duration-500`}>
            <div className="p-6">
              <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-6 border-b border-gray-700/50 pb-4">
                <div>
                  <div className="flex items-center space-x-3">
                    <span className="relative flex h-3 w-3">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
                      <span className="relative inline-flex rounded-full h-3 w-3 bg-red-500"></span>
                    </span>
                    <h3 className="text-2xl font-bold tracking-tight">{zone.name}</h3>
                  </div>
                  <div className="flex flex-wrap gap-4 mt-2 text-sm">
                     <span className="text-gray-400">Foule: <strong className="text-white text-lg font-mono">{zone.people_count}</strong></span>
                     <span className="text-gray-400">Densité: <strong className="text-white text-lg font-mono">{zone.density}</strong> <span className="text-xs">p/m²</span></span>
                     <span className="text-gray-400">Attente: <strong className="text-white text-lg font-mono">{zone.wait_time}</strong> <span className="text-xs">min</span></span>
                  </div>
                </div>
                <span className={`mt-4 md:mt-0 px-4 py-2 text-sm font-bold rounded-full uppercase border shadow-inner ${borderColor} ${badgeColor}`}>
                  Statut : {zone.state}
                </span>
              </div>
              
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Graphique 1: Pression Réseau (BarChart) */}
                <div className="bg-gray-900/60 p-4 rounded-xl border border-gray-700/50 h-56 shadow-inner relative">
                  <div className="absolute top-4 left-4 z-10 pointer-events-none">
                     <p className="text-xs text-gray-400 uppercase font-semibold tracking-wider">Influence (Pression)</p>
                     <p className="text-[10px] text-gray-500">Flux entrant vs sortant</p>
                  </div>
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={zone.pressures} margin={{ top: 40, right: 10, left: -20, bottom: 0 }}>
                      <XAxis dataKey="name" stroke="#9ca3af" fontSize={11} tickLine={false} axisLine={false} />
                      <YAxis domain={[0, 'auto']} stroke="#4b5563" fontSize={10} tickLine={false} axisLine={false} />
                      <Tooltip cursor={{fill: '#374151'}} contentStyle={{backgroundColor: '#1f2937', border: '1px solid #374151', borderRadius: '8px'}} itemStyle={{color: strokeColor, fontWeight: 'bold'}} />
                      <Bar dataKey="value" fill={strokeColor} radius={[4, 4, 0, 0]} isAnimationActive={false} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>

                {/* Graphique 2: Micro-Tension (LineChart) */}
                <div className="bg-gray-900/60 p-4 rounded-xl border border-gray-700/50 h-56 shadow-inner relative">
                  <div className="absolute top-4 left-4 z-10 pointer-events-none">
                     <p className="text-xs text-gray-400 uppercase font-semibold tracking-wider">Micro-Évolution (2 min)</p>
                     <p className="text-[10px] text-gray-500">Densité sur 2 min</p>
                  </div>
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={zone.micro_history} margin={{ top: 40, right: 10, left: -20, bottom: 0 }}>
                      <XAxis dataKey="time" hide />
                      <YAxis domain={['auto', 'auto']} stroke="#4b5563" fontSize={10} tickLine={false} axisLine={false} />
                      <Tooltip contentStyle={{backgroundColor: '#1f2937', border: '1px solid #374151', borderRadius: '8px'}} itemStyle={{color: strokeColor, fontWeight: 'bold'}} labelStyle={{color: '#9ca3af', marginBottom: '4px'}} />
                      <Line type="monotone" name="Densité" dataKey="density" stroke={strokeColor} strokeWidth={3} dot={false} isAnimationActive={false} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
                
                {/* Graphique 3: Prédiction Macro (AreaChart) */}
                <div className="bg-gray-900/60 p-4 rounded-xl border border-gray-700/50 h-56 shadow-inner relative">
                  <div className="absolute top-4 left-4 z-10 pointer-events-none">
                     <p className="text-xs text-gray-400 uppercase font-semibold tracking-wider">Prédiction Macro (15 min)</p>
                     <p className="text-[10px] text-gray-500">Évolution fluide simulée</p>
                  </div>
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={zone.macro_prediction} margin={{ top: 40, right: 10, left: -20, bottom: 0 }}>
                      <defs>
                        <linearGradient id={`colorCount${zone.id}`} x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor={strokeColor} stopOpacity={0.4}/>
                          <stop offset="95%" stopColor={strokeColor} stopOpacity={0}/>
                        </linearGradient>
                      </defs>
                      <XAxis dataKey="time" stroke="#9ca3af" fontSize={10} tickLine={false} axisLine={false} />
                      <YAxis domain={['auto', 'auto']} stroke="#4b5563" fontSize={10} tickLine={false} axisLine={false} />
                      <Tooltip contentStyle={{backgroundColor: '#1f2937', border: '1px solid #374151', borderRadius: '8px'}} itemStyle={{color: strokeColor, fontWeight: 'bold'}} labelStyle={{color: '#9ca3af', marginBottom: '4px'}} />
                      <Area type="monotone" name="Foule" dataKey="count" stroke={strokeColor} fill={`url(#colorCount${zone.id})`} strokeWidth={3} isAnimationActive={false} />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
                
              </div>
            </div>
          </div>
        );
      })}
    </section>
  );

  const cameras = [
    { id: 'hall', name: 'Entrée Principale - YOLOv8 Live' },
    { id: 'security', name: 'Security Checkpoint - YOLOv8 Live' },
    { id: 'Terminal_C', name: 'Hall Central (Terminal C) - YOLOv8 Live' }
  ];

  const renderVideos = () => (
    <section className="w-full">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {cameras.map(cam => (
          <div key={cam.id} className="bg-gray-800 rounded-xl border border-gray-700 overflow-hidden shadow-xl flex flex-col">
            <div className="p-4 border-b border-gray-700 flex justify-between items-center bg-gray-900/50">
              <h3 className="font-semibold text-gray-200">{cam.name}</h3>
              <span className="relative flex h-3 w-3">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-3 w-3 bg-red-500"></span>
              </span>
            </div>
            <div className="relative w-full aspect-video bg-black flex items-center justify-center">
              <img 
                src={`http://localhost:8000/video-feed/${cam.id}`} 
                alt={`Flux ${cam.name}`}
                className="w-full h-full object-cover"
                onError={(e) => { e.target.style.display = 'none'; }}
              />
            </div>
          </div>
        ))}
      </div>
    </section>
  );

  return (
    <div className="min-h-screen bg-gray-900 text-white font-sans flex overflow-hidden">
      {/* Sidebar */}
      <aside className="w-64 bg-gray-800 border-r border-gray-700 flex-col hidden md:flex shrink-0 shadow-2xl z-30">
        <div className="p-6 border-b border-gray-700">
          <h1 className="text-2xl font-bold text-blue-400">NXGen-Airport</h1>
          <p className="text-xs text-gray-400 mt-1">Network Flow Analytics</p>
        </div>
        <nav className="flex-1 p-4 space-y-2">
          <button 
            onClick={() => setCurrentTab('map')}
            className={`w-full text-left px-4 py-3 rounded-lg font-semibold transition ${currentTab === 'map' ? 'bg-blue-900/40 text-blue-300 border border-blue-800/50' : 'text-gray-400 hover:bg-gray-700 hover:text-white border border-transparent'}`}
          >
            🗺️ Carte Topologique
          </button>
          <button 
            onClick={() => setCurrentTab('dashboard')}
            className={`w-full text-left px-4 py-3 rounded-lg font-semibold transition ${currentTab === 'dashboard' ? 'bg-blue-900/40 text-blue-300 border border-blue-800/50' : 'text-gray-400 hover:bg-gray-700 hover:text-white border border-transparent'}`}
          >
            📊 Analytics Réséau
          </button>
          <button 
            onClick={() => setCurrentTab('videos')}
            className={`w-full text-left px-4 py-3 rounded-lg font-semibold transition ${currentTab === 'videos' ? 'bg-blue-900/40 text-blue-300 border border-blue-800/50' : 'text-gray-400 hover:bg-gray-700 hover:text-white border border-transparent'}`}
          >
            🎥 Vision IA Live
          </button>
        </nav>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col h-screen overflow-y-auto bg-[#0f172a]">
        <header className="p-6 border-b border-gray-700 flex justify-between items-center bg-gray-800/80 backdrop-blur-md sticky top-0 z-20 shadow-md">
          <h2 className="text-xl font-semibold">
            {currentTab === 'map' && 'Topologie de l\'Aérogare'}
            {currentTab === 'dashboard' && 'Supervision des Transferts de Foule'}
            {currentTab === 'videos' && 'Flux Vidéos d\'Ancrage YOLO'}
          </h2>
          <div className="flex items-center space-x-3">
             <span className="text-sm text-gray-400">WebSocket :</span>
             <span className={`px-3 py-1 rounded-full text-xs font-semibold shadow-inner ${socketStatus === 'Connecté' ? 'bg-green-900 text-green-300 border border-green-700' : 'bg-red-900 text-red-300 border border-red-700'}`}>
               {socketStatus}
             </span>
          </div>
        </header>

        <div className="p-6 h-full flex flex-col items-center max-w-[1600px] mx-auto w-full">
          {currentTab === 'map' && renderMap()}
          {currentTab === 'dashboard' && renderDashboard()}
          {currentTab === 'videos' && renderVideos()}
        </div>
      </main>
    </div>
  );
}

export default App;