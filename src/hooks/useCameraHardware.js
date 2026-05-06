import { useEffect } from 'react';

/**
 * Maneja la altura real de pantalla, el zoom de hardware y botones de volumen
 */
export function useCameraHardware(zoom, aplicarConfiguracionCamara, procesarCaptura) {
  useEffect(() => {
    // 1. Ajuste de altura real (evita que las barras del navegador tapen la UI)
    const updateRealVH = () => {
      let vh = window.innerHeight * 0.01;
      document.documentElement.style.setProperty('--vh', `${vh}px`);
    };

    // 2. Listener para botones físicos de volumen
    const handleKeyDown = (event) => {
      if (event.code === 'VolumeDown' || event.key === 'VolumeDown') {
        event.preventDefault();
        procesarCaptura('before'); // CAMBIADO: de 'antes' a 'before'
      } 
      else if (event.code === 'VolumeUp' || event.key === 'VolumeUp') {
        event.preventDefault();
        procesarCaptura('after');  // CAMBIADO: de 'despues' a 'after'
      }
    };

    // Ejecución inicial y registro de eventos
    updateRealVH();
    window.addEventListener('resize', updateRealVH);
    window.addEventListener('keydown', handleKeyDown);

    // Limpieza al desmontar
    return () => {
      window.removeEventListener('resize', updateRealVH);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [procesarCaptura]); // Se reinicia si la función de captura cambia

  // 3. Efecto para aplicar zoom de hardware cuando el estado cambie
  useEffect(() => {
    aplicarConfiguracionCamara(zoom);
  }, [zoom, aplicarConfiguracionCamara]);
}