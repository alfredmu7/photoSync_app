import { useState } from 'react';
import { db } from './component/db'; 
import { useSyncData } from './hooks/useSyncData';

// --- INTEGRACIÓN NATIVA ---
import { Filesystem, Directory } from '@capacitor/filesystem';
import { Toast } from '@capacitor/toast';
import { Camera, CameraResultType, CameraSource } from '@capacitor/camera';

import './style/App.css';

const API_URL = "https://bimanual-alisa-unsuperfluous.ngrok-free.dev/upload";
const FETCH_HEADERS = {
  'Content-Type': 'application/json',
  'ngrok-skip-browser-warning': 'true'
};

function App() {
  // --- UI STATES ---
  const [menuOpen, setMenuOpen] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [syncMessage, setSyncMessage] = useState("");
  const [lastCapture, setLastCapture] = useState({ id: '---', status: 'Ready' });

  // --- CONFIG STATES ---
  const [technician, setTechnician] = useState(() => localStorage.getItem("jci_technician") || "");
  const [deviceId, setDeviceId] = useState("");
  const [beforeCount, setBeforeCount] = useState(() => parseInt(localStorage.getItem("jci_before_count")) || 1);
  const [afterCount, setAfterCount] = useState(() => parseInt(localStorage.getItem("jci_after_count")) || 1);

  // --- CUSTOM HOOKS ---
  const { pendingCount, refreshCounter } = useSyncData();

  // --- NATIVE HELPERS ---
  const saveToNativeDevice = async (base64Data, fileName) => {
    try {
      await Filesystem.writeFile({
        path: `JCI_Reports/${fileName}`,
        data: base64Data, 
        directory: Directory.Documents,
        recursive: true 
      });
      await Toast.show({ text: `💾 Guardado en Celular: ${fileName}` });
    } catch (e) {
      console.error("Error al guardar archivo:", e);
    }
  };

  // --- LOGICA DE CÁMARA NATIVA ---
  const handleNativeCapture = async (type) => {
    if (!technician) { 
      await Toast.show({ text: "⚠️ Configure el Técnico primero" });
      setMenuOpen(true); 
      return; 
    }

    try {
      // Abre la cámara real del dispositivo
      const image = await Camera.getPhoto({
        quality: 60, 
        allowEditing: false,
        resultType: CameraResultType.Base64,
        source: CameraSource.Camera,
        saveToGallery: true // Mantenemos esto para que salga en el carrete
      });

      const imageSrc = `data:image/jpeg;base64,${image.base64String}`;
      
      let assignedLabel = "";
      if (type === 'before') {
        setBeforeCount(prev => {
          assignedLabel = `1.${prev}`;
          localStorage.setItem("jci_before_count", prev + 1);
          return prev + 1;
        });
      } else {
        setAfterCount(prev => {
          assignedLabel = `2.${prev}`;
          localStorage.setItem("jci_after_count", prev + 1);
          return prev + 1;
        });
      }

      const currentDeviceId = deviceId.trim();
      const suffix = currentDeviceId ? `_${currentDeviceId}` : "";
      const finalFullId = currentDeviceId ? `${assignedLabel}${suffix}` : assignedLabel;
      
      setLastCapture({ id: assignedLabel, status: "Enviando..." });

      // --- ELIMINADO: saveToNativeDevice(image.base64String, fileName); ---
      // Ya no llamamos a Filesystem porque saveToGallery ya hizo el trabajo en el carrete.

      // 1. Intentar subida al servidor
      try {
        const res = await fetch(API_URL, {
          method: 'POST',
          headers: FETCH_HEADERS,
          body: JSON.stringify({ 
            tecnico: technician, id: finalFullId, imagen: imageSrc, tipo: type 
          })
        });

        if (res.ok) {
          setLastCapture({ id: assignedLabel, status: "✅ ENVIADO" });
        } else {
          throw new Error();
        }
      } catch (err) {
        // 2. Respaldo en Base de Datos local (Dexie) si no hay red
        await db.fotosPendientes.add({ 
          tecnico: technician, idDispositivo: finalFullId, imagen: imageSrc, tipo: type, timestamp: new Date().toLocaleString() 
        });
        if (refreshCounter) refreshCounter();
        setLastCapture({ id: assignedLabel, status: "💾 LOCAL (Sin Red)" });
      }
      setDeviceId(""); 

    } catch (error) {
      console.log("Cámara cancelada");
    }
  };

  const syncAllPending = async () => {
    const photos = await db.fotosPendientes.toArray();
    if (photos.length === 0) { setSyncMessage("Nada pendiente"); return; }
    setIsSyncing(true);
    setSyncMessage("Sincronizando...");
    for (const photo of photos) {
      try {
        const res = await fetch(API_URL, {
          method: 'POST', headers: FETCH_HEADERS,
          body: JSON.stringify({ tecnico: photo.tecnico, id: photo.idDispositivo, imagen: photo.imagen, tipo: photo.tipo })
        });
        if (res.ok) await db.fotosPendientes.delete(photo.id);
      } catch (err) { console.error(err); }
    }
    if (refreshCounter) refreshCounter();
    setIsSyncing(false);
    setSyncMessage("✅ Sincronización completa");
    setTimeout(() => setSyncMessage(""), 3000);
  };

  return (
    <div className="app-minimal-container">
      <header className="app-header">
        <div className="tech-info">
          <span className="label">TÉCNICO:</span>
          <span className="value">{technician || "POR CONFIGURAR"}</span>
        </div>
        <button className="btn-settings" onClick={() => setMenuOpen(true)}>⚙️</button>
      </header>

      <main className="app-content">
        <div className="capture-status">
          <div className="status-item">
            <span className="s-label">Estado:</span>
            <span className="s-value">{lastCapture.status}</span>
          </div>
          <div className="status-item">
            <span className="s-label">Último ID:</span>
            <span className="s-value">{lastCapture.id}</span>
          </div>
          <div className="status-item">
            <span className="s-label">Pendientes:</span>
            <span className="s-value highlight">{pendingCount || 0}</span>
          </div>
        </div>

        <div className="action-buttons">
          <button className="btn-capture before" onClick={() => handleNativeCapture('before')}>
            📸 CAPTURAR ANTES
          </button>
          <button className="btn-capture after" onClick={() => handleNativeCapture('after')}>
            📸 CAPTURAR DESPUÉS
          </button>
        </div>
      </main>

      {menuOpen && (
        <div className="modal-overlay" onClick={() => setMenuOpen(false)}>
          <div className="modal-content" onClick={e => e.stopPropagation()}>
            <h3>Configuración</h3>
            <div className="form-group">
              <label>Nombre del Técnico</label>
              <input 
                autoFocus
                type="text"
                value={technician} 
                onChange={(e) => {
                  const v = e.target.value.toUpperCase();
                  setTechnician(v);
                  localStorage.setItem("jci_technician", v);
                }} 
              />
            </div>
            <div className="form-group">
              <label>ID de Equipo / Comentario</label>
              <input 
                type="text" 
                value={deviceId} 
                onChange={e => setDeviceId(e.target.value)} 
                placeholder="Ej: SENSOR-01" 
              />
            </div>
            
            <button className="btn-sync-action" onClick={syncAllPending} disabled={isSyncing}>
              {isSyncing ? "Enviando..." : `Sincronizar Pendientes (${pendingCount})`}
            </button>
            
            {syncMessage && <p className="msg-sync">{syncMessage}</p>}
            
            <button className="btn-close" onClick={() => setMenuOpen(false)}>CERRAR</button>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;