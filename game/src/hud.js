// The HUD: the top bar and the right-hand panel. Everything a run
// measures — time, steps, level, fireflies, oil, map explored — is drawn
// here, so every screenshot shows the run is timed and counted.

import { PALETTE, PANEL_X, PANEL_WIDTH, HUD_HEIGHT } from './config.js';
import { exploredShare } from './minimap.js';

export function formatTime(seconds) {
  const total = Math.floor(seconds);
  const mm = String(Math.floor(total / 60)).padStart(2, '0');
  const ss = String(total % 60).padStart(2, '0');
  return `${mm}:${ss}`;
}

export function drawTopBar(ctx, game) {
  const w = ctx.canvas.width;
  ctx.save();
  ctx.fillStyle = PALETTE.panel;
  ctx.fillRect(0, 0, w, HUD_HEIGHT);
  ctx.fillStyle = PALETTE.panelEdge;
  ctx.fillRect(0, HUD_HEIGHT - 2, w, 2);

  ctx.textBaseline = 'middle';
  ctx.fillStyle = PALETTE.gold;
  ctx.font = '700 24px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText('🏮 LANTERN LABYRINTH', 24, HUD_HEIGHT / 2 + 1);

  ctx.font = '600 17px system-ui, sans-serif';
  ctx.fillStyle = PALETTE.text;
  ctx.textAlign = 'right';
  const level = game.levelIndex + 1;
  const levelName = game.levelName;
  ctx.fillText(`LEVEL ${level} · ${levelName}`, w - 560, HUD_HEIGHT / 2 + 1);

  ctx.fillStyle = PALETTE.textDim;
  ctx.font = '500 15px system-ui, sans-serif';
  ctx.fillText(`TIME ${formatTime(game.runSeconds)}`, w - 300, HUD_HEIGHT / 2 + 1);
  ctx.fillText(`STEPS ${game.totalSteps}`, w - 180, HUD_HEIGHT / 2 + 1);
  ctx.fillStyle = PALETTE.firefly;
  ctx.fillText(`✦ ${game.totalFireflies}/${game.totalFirefliesMax}`, w - 24, HUD_HEIGHT / 2 + 1);
  ctx.restore();
}

export function drawSidePanel(ctx, game) {
  const x = PANEL_X;
  const w = PANEL_WIDTH;
  ctx.save();
  ctx.fillStyle = PALETTE.panel;
  ctx.fillRect(x, 72, w, 624);
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 1.5;
  ctx.strokeRect(x + 0.5, 72.5, w - 1, 623);

  ctx.textBaseline = 'alphabetic';
  ctx.textAlign = 'left';
  ctx.fillStyle = PALETTE.text;
  ctx.font = '700 17px system-ui, sans-serif';
  ctx.fillText('MAP — FILLS AS YOU EXPLORE', x + 24, 112);

  // Lantern oil gauge, under the minimap.
  const gaugeY = 408;
  ctx.fillStyle = PALETTE.text;
  ctx.font = '700 17px system-ui, sans-serif';
  ctx.fillText('LANTERN OIL', x + 24, gaugeY);
  const oilShare = Math.max(game.lantern.oil, 0) / game.lantern.maxOil;
  const barX = x + 24;
  const barW = w - 48;
  ctx.fillStyle = '#0d0a18';
  ctx.fillRect(barX, gaugeY + 10, barW, 20);
  ctx.fillStyle = oilShare > 0.35 ? PALETTE.lanternGlow : PALETTE.danger;
  ctx.fillRect(barX + 2, gaugeY + 12, Math.max((barW - 4) * oilShare, 0), 16);
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.strokeRect(barX + 0.5, gaugeY + 10.5, barW - 1, 19);
  ctx.fillStyle = PALETTE.textDim;
  ctx.font = '500 14px system-ui, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(`${Math.ceil(game.lantern.oil)}%`, barX + barW, gaugeY + 2);
  ctx.textAlign = 'left';

  // Run stats.
  const statsY = 478;
  ctx.fillStyle = PALETTE.text;
  ctx.font = '700 17px system-ui, sans-serif';
  ctx.fillText('THE RUN', x + 24, statsY);
  ctx.font = '500 15px system-ui, sans-serif';
  const share = Math.round(exploredShare(game.lantern, game.maze) * 100);
  const rows = [
    ['Time', formatTime(game.runSeconds)],
    ['Steps', String(game.totalSteps)],
    ['Fireflies', `${game.totalFireflies} / ${game.totalFirefliesMax}`],
    ['Keys held', String(game.player.keysHeld)],
    ['Map explored', `${share}%`],
    ['Par time', formatTime(game.levelPar)],
  ];
  rows.forEach(([label, value], i) => {
    const y = statsY + 28 + i * 22;
    ctx.fillStyle = PALETTE.textDim;
    ctx.fillText(label, x + 24, y);
    ctx.fillStyle = PALETTE.text;
    ctx.textAlign = 'right';
    ctx.fillText(value, x + w - 24, y);
    ctx.textAlign = 'left';
  });

  // The latest message, and the controls.
  ctx.fillStyle = PALETTE.textFaint;
  ctx.font = 'italic 500 14px system-ui, sans-serif';
  ctx.fillText(game.message, x + 24, 668, w - 48);

  ctx.restore();
}

export function drawCenterCard(ctx, title, lines, accent) {
  const w = ctx.canvas.width;
  const h = ctx.canvas.height;
  ctx.save();
  ctx.fillStyle = 'rgba(10, 7, 20, 0.82)';
  ctx.fillRect(0, 0, w, h);
  const cardW = 640;
  const cardH = 120 + lines.length * 34;
  const cx = (w - cardW) / 2;
  const cy = (h - cardH) / 2;
  ctx.fillStyle = PALETTE.panel;
  ctx.fillRect(cx, cy, cardW, cardH);
  ctx.strokeStyle = accent;
  ctx.lineWidth = 2;
  ctx.strokeRect(cx + 1, cy + 1, cardW - 2, cardH - 2);
  ctx.textAlign = 'center';
  ctx.fillStyle = accent;
  ctx.font = '700 34px Georgia, serif';
  ctx.fillText(title, w / 2, cy + 62);
  ctx.fillStyle = PALETTE.text;
  ctx.font = '500 18px system-ui, sans-serif';
  lines.forEach((line, i) => {
    ctx.fillText(line, w / 2, cy + 108 + i * 34);
  });
  ctx.restore();
}
