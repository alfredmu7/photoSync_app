import { useState, useEffect, useCallback } from 'react';
import { db } from '../component/db';

export function useSyncData() {
  const [pendingCount, setPendingCount] = useState(0);

  // Función para contar cuántas fotos hay en la base de datos local
  const refreshCounter = useCallback(async () => {
    try {
      const count = await db.fotosPendientes.count();
      setPendingCount(count);
    } catch (err) {
      console.error("Error counting pending photos:", err);
    }
  }, []);

  // Cargar el contador al iniciar
  useEffect(() => {
    refreshCounter();
  }, [refreshCounter]);

  // IMPORTANTE: Los nombres aquí deben coincidir con App.jsx
  return { pendingCount, refreshCounter };
}