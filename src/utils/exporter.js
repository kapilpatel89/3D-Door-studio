// Utilities for high-res snapshot export, JSON state saving and loading
import confetti from 'canvas-confetti';

export class Exporter {
  /**
   * Captures a high-resolution snapshot with luxury studio watermark banner
   */
  static exportSnapshot(sceneManager, doorConfig) {
    const dataUrl = sceneManager.captureSnapshot(2560, 1440);

    // Create an image and overlay a branded studio watermark & dimensions
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = 2560;
      canvas.height = 1440;
      const ctx = canvas.getContext('2d');

      // Draw 3D render
      ctx.drawImage(img, 0, 0);

      // Gradient overlay at bottom
      const grad = ctx.createLinearGradient(0, 1260, 0, 1440);
      grad.addColorStop(0, 'rgba(15, 17, 23, 0)');
      grad.addColorStop(1, 'rgba(15, 17, 23, 0.92)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 1200, 2560, 240);

      // Branding Title
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 36px "Inter", "Segoe UI", sans-serif';
      ctx.fillText('DOOR STUDIO 3D • ARCHITECTURAL SPECIFICATION', 60, 1370);

      // Specs subtitle
      ctx.fillStyle = '#94a3b8';
      ctx.font = '24px "Inter", "Segoe UI", sans-serif';
      const specText = `Size: ${doorConfig.width} × ${doorConfig.height} × ${doorConfig.thickness} mm | CNC Groove: ${doorConfig.grooveWidth}mm × ${doorConfig.grooveDepth}mm depth (${doorConfig.grooveColorPreset.name}) | Layout: ${doorConfig.preset.name}`;
      ctx.fillText(specText, 60, 1410);

      // Date Stamp
      ctx.textAlign = 'right';
      ctx.fillStyle = '#38bdf8';
      ctx.font = 'bold 22px "Inter", "Segoe UI", sans-serif';
      ctx.fillText('RENDERED WITH 3D DOOR STUDIO', 2500, 1370);
      ctx.fillStyle = '#64748b';
      ctx.font = '18px "Inter", "Segoe UI", sans-serif';
      ctx.fillText(new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' }), 2500, 1405);

      // Trigger download
      const finalUrl = canvas.toDataURL('image/png');
      const link = document.createElement('a');
      link.href = finalUrl;
      link.download = `Door_Design_${doorConfig.preset.id}_${doorConfig.width}x${doorConfig.height}mm.png`;
      link.click();

      // Trigger celebratory confetti
      confetti({
        particleCount: 60,
        spread: 70,
        origin: { y: 0.7 }
      });
    };
    img.src = dataUrl;
  }

  /**
   * Serializes current door setup to JSON
   */
  static saveDesignToJson(doorBuilder, doorConfig) {
    const panelsExport = [];
    doorBuilder.panelConfigs.forEach((cfg, id) => {
      panelsExport.push({
        panelId: id,
        laminateId: cfg.laminateDef ? cfg.laminateDef.id : 'warm-honey-teak',
        grainAngle: cfg.grainAngle,
        scale: cfg.scale,
        offsetX: cfg.offsetX,
        offsetY: cfg.offsetY,
        tintColor: cfg.tintColor
      });
    });

    const exportData = {
      version: '1.0',
      timestamp: new Date().toISOString(),
      door: {
        presetId: doorConfig.preset.id,
        width: doorConfig.width,
        height: doorConfig.height,
        thickness: doorConfig.thickness,
        grooveWidth: doorConfig.grooveWidth,
        grooveDepth: doorConfig.grooveDepth,
        grooveColorId: doorConfig.grooveColorPreset.id,
        hardwareTypeId: doorConfig.hardwareType.id,
        hardwareFinishId: doorConfig.hardwareFinish.id,
        frameVisible: doorConfig.frameVisible,
        customShapes: doorConfig.customShapes || null
      },
      panels: panelsExport
    };

    const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `Door_Config_${doorConfig.preset.id}.json`;
    link.click();
    URL.revokeObjectURL(url);
  }

  /**
   * Parses uploaded JSON design file
   */
  static async loadDesignFromJson(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        try {
          const data = JSON.parse(e.target.result);
          resolve(data);
        } catch (err) {
          reject(err);
        }
      };
      reader.onerror = (err) => reject(err);
      reader.readAsText(file);
    });
  }
}
