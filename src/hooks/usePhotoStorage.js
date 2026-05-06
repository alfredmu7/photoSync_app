/**
 * Hook para gestionar la descarga de archivos en el almacenamiento local del dispositivo
 */
// src/hooks/usePhotoStorage.js
export function usePhotoStorage() {
  const saveToDevice = (imageSrc, fileName) => {
    try {
      const link = document.createElement("a");
      link.href = imageSrc;
      link.download = fileName;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      console.log("File saved to device gallery:", fileName);
    } catch (err) {
      console.error("Error saving locally:", err);
    }
  };

  // IMPORTANTE: Retornar como objeto para que App.jsx pueda desestructurarlo
  return { saveToDevice };
}