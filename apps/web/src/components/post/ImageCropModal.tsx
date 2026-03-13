'use client';

import { useState, useRef, useEffect, useCallback } from 'react';
import { X, RotateCcw, Crop } from 'lucide-react';

interface CropRect { x: number; y: number; w: number; h: number }

interface Props {
  src: string;
  onCrop: (croppedFile: File) => void;
  onClose: () => void;
}

export function ImageCropModal({ src, onCrop, onClose }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);
  const [imgSize, setImgSize] = useState({ w: 0, h: 0 });
  const [crop, setCrop] = useState<CropRect>({ x: 0, y: 0, w: 0, h: 0 });
  const [dragging, setDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  const [dragType, setDragType] = useState<'new' | 'move'>('new');
  const [moveStart, setMoveStart] = useState<CropRect | null>(null);
  const [ready, setReady] = useState(false);
  const DISPLAY_MAX = 480;

  // Load image
  useEffect(() => {
    const img = new Image();
    img.onload = () => {
      imgRef.current = img;
      // Scale to fit display
      const scale = Math.min(DISPLAY_MAX / img.naturalWidth, DISPLAY_MAX / img.naturalHeight, 1);
      const w = Math.round(img.naturalWidth * scale);
      const h = Math.round(img.naturalHeight * scale);
      setImgSize({ w, h });
      // Default crop: full image
      setCrop({ x: 0, y: 0, w, h });
      setReady(true);
    };
    img.src = src;
  }, [src]);

  // Draw canvas
  useEffect(() => {
    if (!ready || !canvasRef.current || !imgRef.current) return;
    const ctx = canvasRef.current.getContext('2d')!;
    canvasRef.current.width = imgSize.w;
    canvasRef.current.height = imgSize.h;

    // Draw image
    ctx.drawImage(imgRef.current, 0, 0, imgSize.w, imgSize.h);

    // Dim outside crop
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.fillRect(0, 0, imgSize.w, imgSize.h);

    // Clear crop area
    ctx.clearRect(crop.x, crop.y, crop.w, crop.h);
    ctx.drawImage(imgRef.current, crop.x / imgSize.w * imgRef.current.naturalWidth,
      crop.y / imgSize.h * imgRef.current.naturalHeight,
      crop.w / imgSize.w * imgRef.current.naturalWidth,
      crop.h / imgSize.h * imgRef.current.naturalHeight,
      crop.x, crop.y, crop.w, crop.h);

    // Crop border
    ctx.strokeStyle = 'white';
    ctx.lineWidth = 2;
    ctx.strokeRect(crop.x, crop.y, crop.w, crop.h);

    // Rule of thirds lines
    ctx.strokeStyle = 'rgba(255,255,255,0.3)';
    ctx.lineWidth = 1;
    for (let i = 1; i < 3; i++) {
      ctx.beginPath();
      ctx.moveTo(crop.x + (crop.w / 3) * i, crop.y);
      ctx.lineTo(crop.x + (crop.w / 3) * i, crop.y + crop.h);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(crop.x, crop.y + (crop.h / 3) * i);
      ctx.lineTo(crop.x + crop.w, crop.y + (crop.h / 3) * i);
      ctx.stroke();
    }
  }, [ready, imgSize, crop]);

  const getPos = (e: React.MouseEvent) => {
    const rect = canvasRef.current!.getBoundingClientRect();
    return { x: e.clientX - rect.left, y: e.clientY - rect.top };
  };

  const inCrop = (pos: { x: number; y: number }) =>
    pos.x >= crop.x && pos.x <= crop.x + crop.w &&
    pos.y >= crop.y && pos.y <= crop.y + crop.h;

  const onMouseDown = (e: React.MouseEvent) => {
    const pos = getPos(e);
    if (inCrop(pos)) {
      setDragType('move');
      setMoveStart({ ...crop });
    } else {
      setDragType('new');
    }
    setDragStart(pos);
    setDragging(true);
  };

  const onMouseMove = (e: React.MouseEvent) => {
    if (!dragging) return;
    const pos = getPos(e);
    if (dragType === 'new') {
      const x = Math.min(dragStart.x, pos.x);
      const y = Math.min(dragStart.y, pos.y);
      const w = Math.abs(pos.x - dragStart.x);
      const h = Math.abs(pos.y - dragStart.y);
      setCrop({
        x: Math.max(0, x),
        y: Math.max(0, y),
        w: Math.min(w, imgSize.w - x),
        h: Math.min(h, imgSize.h - y),
      });
    } else if (dragType === 'move' && moveStart) {
      const dx = pos.x - dragStart.x;
      const dy = pos.y - dragStart.y;
      setCrop({
        ...moveStart,
        x: Math.max(0, Math.min(moveStart.x + dx, imgSize.w - moveStart.w)),
        y: Math.max(0, Math.min(moveStart.y + dy, imgSize.h - moveStart.h)),
      });
    }
  };

  const onMouseUp = () => setDragging(false);

  const resetCrop = () => setCrop({ x: 0, y: 0, w: imgSize.w, h: imgSize.h });

  const applyCrop = useCallback(() => {
    if (!imgRef.current) return;
    const out = document.createElement('canvas');
    const scaleX = imgRef.current.naturalWidth / imgSize.w;
    const scaleY = imgRef.current.naturalHeight / imgSize.h;
    out.width = Math.round(crop.w * scaleX);
    out.height = Math.round(crop.h * scaleY);
    const ctx = out.getContext('2d')!;
    ctx.drawImage(
      imgRef.current,
      crop.x * scaleX, crop.y * scaleY, crop.w * scaleX, crop.h * scaleY,
      0, 0, out.width, out.height,
    );
    out.toBlob((blob) => {
      if (blob) onCrop(new File([blob], 'cropped.jpg', { type: 'image/jpeg' }));
    }, 'image/jpeg', 0.92);
  }, [crop, imgSize, onCrop]);

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-black/70 backdrop-blur-sm"
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div className="bg-card rounded-2xl shadow-2xl overflow-hidden flex flex-col max-w-lg w-full mx-4">
        <div className="flex items-center justify-between px-4 py-3 border-b">
          <h3 className="font-semibold text-sm">Resmi Kırp</h3>
          <div className="flex items-center gap-2">
            <button
              onClick={resetCrop}
              className="p-1.5 rounded-full hover:bg-muted transition-colors text-muted-foreground"
              title="Sıfırla"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
            <button onClick={onClose} className="p-1.5 rounded-full hover:bg-muted transition-colors">
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="p-4 flex justify-center" ref={containerRef}>
          {!ready && (
            <div className="w-80 h-60 bg-muted rounded-xl animate-pulse flex items-center justify-center text-muted-foreground text-sm">
              Yükleniyor...
            </div>
          )}
          {ready && (
            <canvas
              ref={canvasRef}
              style={{ width: imgSize.w, height: imgSize.h, cursor: dragging ? 'crosshair' : 'crosshair', maxWidth: '100%' }}
              onMouseDown={onMouseDown}
              onMouseMove={onMouseMove}
              onMouseUp={onMouseUp}
              onMouseLeave={onMouseUp}
            />
          )}
        </div>

        <div className="px-4 pb-4 text-xs text-muted-foreground text-center mb-1">
          Kırpmak istediğin alanı seç veya sürükle
        </div>

        <div className="px-4 pb-4 flex gap-2">
          <button
            onClick={onClose}
            className="flex-1 py-2 rounded-xl border text-sm hover:bg-muted transition-colors"
          >
            İptal
          </button>
          <button
            onClick={applyCrop}
            disabled={crop.w < 10 || crop.h < 10}
            className="flex-1 py-2 rounded-xl bg-primary text-white text-sm font-semibold disabled:opacity-40 flex items-center justify-center gap-1.5 hover:opacity-90 transition-opacity"
          >
            <Crop className="w-4 h-4" />
            Kırp
          </button>
        </div>
      </div>
    </div>
  );
}
