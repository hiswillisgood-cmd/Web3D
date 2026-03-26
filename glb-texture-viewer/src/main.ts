import { initViewer } from './viewer';
import { initUI } from './ui';
import './style.css';

const canvas = document.getElementById('viewer-canvas') as HTMLCanvasElement;
initViewer(canvas);
initUI();
