import React, { useRef, useEffect } from 'react';
import { VisualizerMode, VisualizerDimension } from '../types';

interface VisualizerCanvasProps {
  analyser: AnalyserNode | null;
  mode: VisualizerMode;
  dimension: VisualizerDimension;
  isPlaying: boolean;
}

export const VisualizerCanvas: React.FC<VisualizerCanvasProps> = ({ analyser, mode, dimension, isPlaying }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (!canvasRef.current) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationId: number;
    const bufferLength = analyser?.frequencyBinCount || 128;
    const dataArray = new Uint8Array(bufferLength);
    
    let rotationY = 0;
    let rotationX = 0;
    let time = 0;

    const project = (x: number, y: number, z: number, width: number, height: number) => {
      const fieldOfView = width * 0.8;
      const zOffset = dimension === '3D' ? 400 : 80; 
      const perspective = fieldOfView / (fieldOfView + z + zOffset);
      return {
        x: (x * perspective) + (width / 2),
        y: (y * perspective) + (height / 2),
        scale: perspective
      };
    };

    const drawCube = (x: number, y: number, z: number, size: number, color: string, width: number, height: number, rot: number) => {
      const half = size / 2;
      const vertices = [
        {x: -half, y: -half, z: -half}, {x: half, y: -half, z: -half},
        {x: half, y: half, z: -half}, {x: -half, y: half, z: -half},
        {x: -half, y: -half, z: half}, {x: half, y: -half, z: half},
        {x: half, y: half, z: half}, {x: -half, y: half, z: half}
      ];

      const edges = [
        [0,1], [1,2], [2,3], [3,0],
        [4,5], [5,6], [6,7], [7,4],
        [0,4], [1,5], [2,6], [3,7]
      ];

      const projected = vertices.map(v => {
        // Local cube rotation
        let rx = v.x * Math.cos(rot) - v.z * Math.sin(rot);
        let rz = v.x * Math.sin(rot) + v.z * Math.cos(rot);
        let ry = v.y * Math.cos(rot * 0.5) - rz * Math.sin(rot * 0.5);
        rz = v.y * Math.sin(rot * 0.5) + rz * Math.cos(rot * 0.5);

        // Apply global position offset
        let finalX = x + rx;
        let finalY = y + ry;
        let finalZ = z + rz;

        return project(finalX, finalY, finalZ, width, height);
      });

      ctx.strokeStyle = color;
      ctx.lineWidth = 1.5;
      edges.forEach(([a, b]) => {
        ctx.beginPath();
        ctx.moveTo(projected[a].x, projected[a].y);
        ctx.lineTo(projected[b].x, projected[b].y);
        ctx.stroke();
      });
    };

    const draw = () => {
      animationId = requestAnimationFrame(draw);
      time += 0.02;
      
      const width = canvas.width;
      const height = canvas.height;
      
      ctx.fillStyle = '#000';
      ctx.fillRect(0, 0, width, height);

      // CRT Scanlines
      ctx.fillStyle = 'rgba(128, 0, 255, 0.05)';
      for (let i = 0; i < height; i += 2) {
        ctx.fillRect(0, i, width, 1);
      }

      if (!analyser || !isPlaying) {
        ctx.strokeStyle = '#483D8B';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(0, height / 2);
        ctx.lineTo(width, height / 2);
        ctx.stroke();
        return;
      }

      analyser.getByteFrequencyData(dataArray);

      if (dimension === '2D') {
        if (mode === 'oscilloscope') {
          analyser.getByteTimeDomainData(dataArray);
          ctx.lineWidth = 2;
          ctx.strokeStyle = '#DDA0DD';
          ctx.beginPath();
          const sliceWidth = width / bufferLength;
          let x = 0;
          for (let i = 0; i < bufferLength; i++) {
            const v = dataArray[i] / 128.0;
            const y = (v * height) / 2;
            if (i === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
            x += sliceWidth;
          }
          ctx.stroke();
        } else if (mode === 'bars') {
          const barWidth = (width / bufferLength) * 2.5;
          let x = 0;
          for (let i = 0; i < bufferLength; i++) {
            const barHeight = (dataArray[i] / 255) * height;
            const gradient = ctx.createLinearGradient(0, height, 0, height - barHeight);
            gradient.addColorStop(0, '#4B0082');
            gradient.addColorStop(0.5, '#9370DB');
            gradient.addColorStop(1, '#E6E6FA');
            ctx.fillStyle = gradient;
            ctx.fillRect(x, height - barHeight, barWidth - 1, barHeight);
            x += barWidth;
          }
        } else if (mode === 'rainbow') {
          const barWidth = (width / bufferLength) * 2.5;
          let x = 0;
          for (let i = 0; i < bufferLength; i++) {
            const barHeight = (dataArray[i] / 255) * height;
            const hue = (i / bufferLength) * 360 + (time * 100);
            ctx.fillStyle = `hsl(${hue}, 80%, 60%)`;
            ctx.fillRect(x, height - barHeight, barWidth - 1, barHeight);
            x += barWidth;
          }
        } else if (mode === 'spectrograph') {
          const count = 32;
          const step = Math.floor(bufferLength / count);
          for (let i = 0; i < count; i++) {
            const val = dataArray[i * step];
            const h = (val / 255) * height;
            ctx.fillStyle = `hsl(${(i/count)*360}, 100%, 50%)`;
            ctx.shadowBlur = 10;
            ctx.shadowColor = ctx.fillStyle;
            ctx.fillRect(i * (width/count), height - h, (width/count) - 4, h);
            ctx.shadowBlur = 0;
          }
        } else if (mode === 'circles') {
           const centerX = width / 2;
           const centerY = height / 2;
           for (let i = 0; i < bufferLength; i += 4) {
             const val = dataArray[i];
             const radius = (val / 255) * (height / 1.5);
             ctx.strokeStyle = `hsla(${(i/bufferLength)*360}, 100%, 70%, 0.5)`;
             ctx.beginPath();
             ctx.arc(centerX, centerY, radius, 0, Math.PI * 2);
             ctx.stroke();
           }
        } else if (mode === 'matrix') {
          const fontSize = 32; // Enormous matrix
          ctx.font = `bold ${fontSize}px monospace`;
          const columns = Math.ceil(width / (fontSize * 0.8));
          for (let i = 0; i < columns; i++) {
            const idx = Math.floor((i / columns) * bufferLength);
            const val = dataArray[idx];
            const char = String.fromCharCode(0x30A0 + Math.random() * 96);
            // Colorful matrix
            const hue = (i / columns) * 360 + (time * 50);
            ctx.fillStyle = `hsla(${hue}, 100%, 60%, ${Math.max(0.1, val / 255)})`;
            const dropY = (time * 200 + i * 50) % (height + fontSize * 2);
            ctx.fillText(char, i * fontSize * 0.8, dropY);
            if (val > 150) {
                ctx.shadowBlur = 20;
                ctx.shadowColor = ctx.fillStyle;
                ctx.fillText(char, i * fontSize * 0.8, dropY);
                ctx.shadowBlur = 0;
            }
          }
        } else if (mode === 'dots') {
           for (let i = 0; i < bufferLength; i++) {
             const val = dataArray[i];
             const x = (i / bufferLength) * width;
             const y = height - (val / 255) * height;
             ctx.fillStyle = `hsl(${(i/bufferLength)*360}, 100%, 75%)`;
             ctx.beginPath();
             ctx.arc(x, y, 6, 0, Math.PI * 2);
             ctx.fill();
           }
        } else if (mode === 'fire') {
          const barWidth = width / bufferLength;
          for (let i = 0; i < bufferLength; i++) {
            const val = dataArray[i];
            const h = (val / 255) * height;
            const grad = ctx.createLinearGradient(0, height, 0, height - h);
            grad.addColorStop(0, '#4B0082');
            grad.addColorStop(0.6, '#FF00FF');
            grad.addColorStop(1, '#FFF');
            ctx.fillStyle = grad;
            ctx.fillRect(i * barWidth, height - h, barWidth, h);
          }
        }
      } else {
        rotationY += 0.015;
        rotationX += 0.007;

        if (mode === '3d-city') {
          const gridSize = 10;
          const spacing = 80;
          for (let r = 0; r < gridSize; r++) {
            for (let c = 0; c < gridSize; c++) {
              const idx = (r * gridSize + c) % bufferLength;
              const val = (dataArray[idx] / 255) * 300;
              const xR = (c - gridSize/2) * spacing;
              const zR = (r - gridSize/2) * spacing;
              const x = xR * Math.cos(rotationY) - zR * Math.sin(rotationY);
              const z = xR * Math.sin(rotationY) + zR * Math.cos(rotationY);
              const pB = project(x, 150, z, width, height);
              const pT = project(x, 150 - val, z, width, height);
              ctx.strokeStyle = `hsl(${(idx/bufferLength)*360 + time*50}, 80%, 60%)`;
              ctx.lineWidth = Math.max(2, pB.scale * 20);
              ctx.beginPath(); ctx.moveTo(pB.x, pB.y); ctx.lineTo(pT.x, pT.y); ctx.stroke();
            }
          }
        } else if (mode === '3d-cubes') {
           const count = 12;
           for (let i = 0; i < count; i++) {
             const idx = Math.floor((i / count) * bufferLength);
             const val = dataArray[idx];
             const xR = Math.sin(time * 0.7 + i) * 300;
             const yR = Math.cos(time * 0.4 + i) * 200;
             const zR = Math.cos(time * 0.7 + i) * 300;
             const x = xR * Math.cos(rotationY) - zR * Math.sin(rotationY);
             const z = xR * Math.sin(rotationY) + zR * Math.cos(rotationY);
             const size = (val/255) * 150 + 40;
             const hue = (i / count) * 360 + (time * 50);
             drawCube(x, yR, z, size, `hsl(${hue}, 100%, 70%)`, width, height, time + i);
           }
        } else if (mode === '3d-dna') {
           const points = 50;
           for (let i = 0; i < points; i++) {
             const idx = Math.floor((i / points) * bufferLength);
             const val = dataArray[idx] * 1.0;
             const y = (i - points/2) * 18;
             const angle = i * 0.4 + time * 3;
             const radius = 100 + val;
             const x1 = Math.cos(angle) * radius;
             const z1 = Math.sin(angle) * radius;
             const x2 = Math.cos(angle + Math.PI) * radius;
             const z2 = Math.sin(angle + Math.PI) * radius;
             const p1 = project(x1 * Math.cos(rotationY) - z1 * Math.sin(rotationY), y, x1 * Math.sin(rotationY) + z1 * Math.cos(rotationY), width, height);
             const p2 = project(x2 * Math.cos(rotationY) - z2 * Math.sin(rotationY), y, x2 * Math.sin(rotationY) + z2 * Math.cos(rotationY), width, height);
             const hue = (i / points) * 360 + (time * 50);
             ctx.strokeStyle = `hsl(${hue}, 100%, 70%)`;
             ctx.lineWidth = 3;
             ctx.beginPath(); ctx.moveTo(p1.x, p1.y); ctx.lineTo(p2.x, p2.y); ctx.stroke();
             ctx.fillStyle = '#FFF';
             ctx.fillRect(p1.x-4, p1.y-4, 8, 8);
             ctx.fillRect(p2.x-4, p2.y-4, 8, 8);
           }
        } else if (mode === '3d-terrain') {
           const size = 16;
           const step = 60;
           for (let i = -size; i <= size; i++) {
             ctx.beginPath();
             const hueRow = (Math.abs(i)/size) * 180 + time * 50;
             ctx.strokeStyle = `hsla(${hueRow}, 100%, 60%, 0.6)`;
             for (let j = -size; j <= size; j++) {
               const idx = (Math.abs(i + j)) % bufferLength;
               const val = (dataArray[idx] / 255) * 250;
               const zPos = j * step - ((time * 200) % step);
               const p = project(i * step, 150 - val, zPos, width, height);
               if (j === -size) ctx.moveTo(p.x, p.y); else ctx.lineTo(p.x, p.y);
             }
             ctx.stroke();
           }
        } else if (mode === '3d-tunnel') {
           const rings = 15;
           for (let i = 0; i < rings; i++) {
             const zPos = ((i / rings) * 1000 + time * 200) % 1000 - 500;
             const opacity = 1 - Math.abs(zPos / 500);
             ctx.strokeStyle = `hsla(${(i/rings)*360 + time*100}, 100%, 70%, ${opacity})`;
             ctx.beginPath();
             for (let a = 0; a <= 24; a++) {
               const ang = (a / 24) * Math.PI * 2;
               const val = (dataArray[a % bufferLength] / 255) * 80;
               const p = project(Math.cos(ang)*(250+val), Math.sin(ang)*(250+val), zPos, width, height);
               if (a === 0) ctx.moveTo(p.x, p.y); else ctx.lineTo(p.x, p.y);
             }
             ctx.stroke();
           }
        } else if (mode === '3d-grid') {
           const size = 18;
           const step = 60;
           for (let i = -size; i <= size; i++) {
             ctx.beginPath();
             ctx.strokeStyle = `hsla(${(Math.abs(i)/size)*360 + time*50}, 80%, 60%, 0.5)`;
             ctx.lineWidth = 1.5;
             for (let j = -size; j <= size; j++) {
               const idx = (Math.abs(i + j)) % bufferLength;
               const val = (dataArray[idx] / 255) * 220; // High power
               const p = project(i*step * Math.cos(rotationY) - j*step * Math.sin(rotationY), 150 - val, i*step * Math.sin(rotationY) + j*step * Math.cos(rotationY), width, height);
               if (j === -size) ctx.moveTo(p.x, p.y); else ctx.lineTo(p.x, p.y);
             }
             ctx.stroke();
           }
        } else if (mode === '3d-nebula') {
           const count = 200;
           for (let i = 0; i < count; i++) {
             const idx = i % bufferLength;
             const val = dataArray[idx];
             const ang = (i / count) * Math.PI * 2 + time * 0.5;
             const r = 300 + (val/255) * 200;
             const x = Math.cos(ang) * r;
             const z = Math.sin(ang) * r;
             const p = project(x * Math.cos(rotationY) - z * Math.sin(rotationY), Math.sin(time + i)*150, x * Math.sin(rotationY) + z * Math.cos(rotationY), width, height);
             ctx.fillStyle = `hsla(${(val/255)*360 + time*50}, 100%, 80%, ${p.scale * 1.5})`;
             const s = p.scale * 15;
             ctx.fillRect(p.x - s/2, p.y - s/2, s, s);
           }
        } else if (mode === '3d-vortex') {
           for (let i = 0; i < bufferLength; i++) {
             const val = dataArray[i];
             const angle = i * 0.2 + time * 7;
             const y = (i - bufferLength/2) * 5;
             const r = (val / 255) * 350 + 50;
             const p = project(Math.cos(angle)*r, y, Math.sin(angle)*r, width, height);
             ctx.fillStyle = `hsl(${(i/bufferLength)*360 + time*150}, 100%, 75%)`;
             const s = Math.max(2, 6 * p.scale);
             ctx.fillRect(p.x - s/2, p.y - s/2, s, s);
           }
        }
      }
    };

    draw();
    return () => cancelAnimationFrame(animationId);
  }, [analyser, mode, dimension, isPlaying]);

  return (
    <canvas 
      ref={canvasRef} 
      width={600} 
      height={400} 
      className="w-full h-full block cursor-crosshair rounded-sm"
    />
  );
};