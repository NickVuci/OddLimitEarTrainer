// The path: one way through the odd limits, a stage per ratio and one per full limit.
import { $, toast, sheetOpen, confirmTap, closeSheet } from './ui.js';
import { oddLimitRatios, ratio, ratioName } from './xen.js';
import { TONES } from './sound.js';
import { S, saveS, playbacks as pbOn, pickPlayback as pickMode } from './settings.js';

export function startPath({ sound, progress, sing, active }) {
const LAT={"5": {"vb": "-105 -92 210 184", "g": "<polygon points=\"100,0 50,-86.6025 -50,-86.6025 -100,0 -50,86.6025 50,86.6025\"/> <line x1=\"-100\" y1=\"0\" x2=\"100\" y2=\"0\"/> <line x1=\"-50\" y1=\"-86.6025\" x2=\"50\" y2=\"86.6025\"/> <line x1=\"50\" y1=\"-86.6025\" x2=\"-50\" y2=\"86.6025\"/>"}, "7": {"vb": "-106 -92.6 212 185.2", "g": "<line x1=\"0\" y1=\"0\" x2=\"100\" y2=\"-0\"/> <line x1=\"0\" y1=\"0\" x2=\"50\" y2=\"-86.6\"/> <line x1=\"0\" y1=\"0\" x2=\"-50\" y2=\"-86.6\"/> <line x1=\"0\" y1=\"0\" x2=\"-100\" y2=\"-0\"/> <line x1=\"0\" y1=\"0\" x2=\"-50\" y2=\"86.6\"/> <line x1=\"0\" y1=\"0\" x2=\"50\" y2=\"86.6\"/> <line x1=\"0\" y1=\"0\" x2=\"50\" y2=\"-28.87\"/> <line x1=\"0\" y1=\"0\" x2=\"0\" y2=\"-57.74\"/> <line x1=\"0\" y1=\"0\" x2=\"-50\" y2=\"-28.87\"/> <line x1=\"0\" y1=\"0\" x2=\"-50\" y2=\"28.87\"/> <line x1=\"0\" y1=\"0\" x2=\"-0\" y2=\"57.74\"/> <line x1=\"0\" y1=\"0\" x2=\"50\" y2=\"28.87\"/> <line x1=\"100\" y1=\"-0\" x2=\"50\" y2=\"-86.6\"/> <line x1=\"100\" y1=\"-0\" x2=\"50\" y2=\"86.6\"/> <line x1=\"100\" y1=\"-0\" x2=\"50\" y2=\"-28.87\"/> <line x1=\"100\" y1=\"-0\" x2=\"50\" y2=\"28.87\"/> <line x1=\"50\" y1=\"-86.6\" x2=\"-50\" y2=\"-86.6\"/> <line x1=\"50\" y1=\"-86.6\" x2=\"50\" y2=\"-28.87\"/> <line x1=\"50\" y1=\"-86.6\" x2=\"0\" y2=\"-57.74\"/> <line x1=\"-50\" y1=\"-86.6\" x2=\"-100\" y2=\"-0\"/> <line x1=\"-50\" y1=\"-86.6\" x2=\"0\" y2=\"-57.74\"/> <line x1=\"-50\" y1=\"-86.6\" x2=\"-50\" y2=\"-28.87\"/> <line x1=\"-100\" y1=\"-0\" x2=\"-50\" y2=\"86.6\"/> <line x1=\"-100\" y1=\"-0\" x2=\"-50\" y2=\"-28.87\"/> <line x1=\"-100\" y1=\"-0\" x2=\"-50\" y2=\"28.87\"/> <line x1=\"-50\" y1=\"86.6\" x2=\"50\" y2=\"86.6\"/> <line x1=\"-50\" y1=\"86.6\" x2=\"-50\" y2=\"28.87\"/> <line x1=\"-50\" y1=\"86.6\" x2=\"-0\" y2=\"57.74\"/> <line x1=\"50\" y1=\"86.6\" x2=\"-0\" y2=\"57.74\"/> <line x1=\"50\" y1=\"86.6\" x2=\"50\" y2=\"28.87\"/> <line x1=\"50\" y1=\"-28.87\" x2=\"-50\" y2=\"-28.87\"/> <line x1=\"50\" y1=\"-28.87\" x2=\"-0\" y2=\"57.74\"/> <line x1=\"0\" y1=\"-57.74\" x2=\"-50\" y2=\"28.87\"/> <line x1=\"0\" y1=\"-57.74\" x2=\"50\" y2=\"28.87\"/> <line x1=\"-50\" y1=\"-28.87\" x2=\"-0\" y2=\"57.74\"/> <line x1=\"-50\" y1=\"28.87\" x2=\"50\" y2=\"28.87\"/>"}, "9": {"vb": "-106 -106 212 212", "g": "<line x1=\"0\" y1=\"0\" x2=\"19.1\" y2=\"58.78\"/> <line x1=\"0\" y1=\"0\" x2=\"-61.8\" y2=\"-0\"/> <line x1=\"0\" y1=\"0\" x2=\"-19.1\" y2=\"-58.78\"/> <line x1=\"0\" y1=\"0\" x2=\"-50\" y2=\"36.33\"/> <line x1=\"0\" y1=\"0\" x2=\"50\" y2=\"-36.33\"/> <line x1=\"0\" y1=\"0\" x2=\"-50\" y2=\"-36.33\"/> <line x1=\"0\" y1=\"0\" x2=\"50\" y2=\"36.33\"/> <line x1=\"0\" y1=\"0\" x2=\"19.1\" y2=\"-58.78\"/> <line x1=\"0\" y1=\"0\" x2=\"61.8\" y2=\"0\"/> <line x1=\"0\" y1=\"0\" x2=\"-19.1\" y2=\"58.78\"/> <line x1=\"19.1\" y1=\"58.78\" x2=\"-30.9\" y2=\"95.11\"/> <line x1=\"19.1\" y1=\"58.78\" x2=\"80.9\" y2=\"58.78\"/> <line x1=\"-30.9\" y1=\"95.11\" x2=\"-80.9\" y2=\"58.78\"/> <line x1=\"-30.9\" y1=\"95.11\" x2=\"-50\" y2=\"36.33\"/> <line x1=\"-30.9\" y1=\"95.11\" x2=\"30.9\" y2=\"95.11\"/> <line x1=\"-80.9\" y1=\"58.78\" x2=\"-61.8\" y2=\"-0\"/> <line x1=\"-80.9\" y1=\"58.78\" x2=\"-100\" y2=\"-0\"/> <line x1=\"-80.9\" y1=\"58.78\" x2=\"-19.1\" y2=\"58.78\"/> <line x1=\"-61.8\" y1=\"-0\" x2=\"-80.9\" y2=\"-58.78\"/> <line x1=\"-19.1\" y1=\"-58.78\" x2=\"-80.9\" y2=\"-58.78\"/> <line x1=\"-19.1\" y1=\"-58.78\" x2=\"30.9\" y2=\"-95.11\"/> <line x1=\"-50\" y1=\"36.33\" x2=\"-100\" y2=\"-0\"/> <line x1=\"-100\" y1=\"-0\" x2=\"-80.9\" y2=\"-58.78\"/> <line x1=\"-100\" y1=\"-0\" x2=\"-50\" y2=\"-36.33\"/> <line x1=\"-80.9\" y1=\"-58.78\" x2=\"-30.9\" y2=\"-95.11\"/> <line x1=\"30.9\" y1=\"-95.11\" x2=\"50\" y2=\"-36.33\"/> <line x1=\"30.9\" y1=\"-95.11\" x2=\"-30.9\" y2=\"-95.11\"/> <line x1=\"30.9\" y1=\"-95.11\" x2=\"80.9\" y2=\"-58.78\"/> <line x1=\"50\" y1=\"-36.33\" x2=\"100\" y2=\"0\"/> <line x1=\"-50\" y1=\"-36.33\" x2=\"-30.9\" y2=\"-95.11\"/> <line x1=\"-30.9\" y1=\"-95.11\" x2=\"19.1\" y2=\"-58.78\"/> <line x1=\"80.9\" y1=\"-58.78\" x2=\"100\" y2=\"0\"/> <line x1=\"80.9\" y1=\"-58.78\" x2=\"19.1\" y2=\"-58.78\"/> <line x1=\"80.9\" y1=\"-58.78\" x2=\"61.8\" y2=\"0\"/> <line x1=\"100\" y1=\"0\" x2=\"50\" y2=\"36.33\"/> <line x1=\"100\" y1=\"0\" x2=\"80.9\" y2=\"58.78\"/> <line x1=\"50\" y1=\"36.33\" x2=\"30.9\" y2=\"95.11\"/> <line x1=\"61.8\" y1=\"0\" x2=\"80.9\" y2=\"58.78\"/> <line x1=\"80.9\" y1=\"58.78\" x2=\"30.9\" y2=\"95.11\"/> <line x1=\"30.9\" y1=\"95.11\" x2=\"-19.1\" y2=\"58.78\"/>"}, "11": {"vb": "-106 -106 212 212", "g": "<line x1=\"0\" y1=\"0\" x2=\"-50\" y2=\"-36.33\"/> <line x1=\"0\" y1=\"0\" x2=\"50\" y2=\"-36.33\"/> <line x1=\"0\" y1=\"0\" x2=\"50\" y2=\"36.33\"/> <line x1=\"0\" y1=\"0\" x2=\"19.1\" y2=\"-58.78\"/> <line x1=\"0\" y1=\"0\" x2=\"-19.1\" y2=\"58.78\"/> <line x1=\"0\" y1=\"0\" x2=\"61.8\" y2=\"0\"/> <line x1=\"0\" y1=\"0\" x2=\"-61.8\" y2=\"0\"/> <line x1=\"0\" y1=\"0\" x2=\"19.1\" y2=\"58.78\"/> <line x1=\"0\" y1=\"0\" x2=\"-50\" y2=\"36.33\"/> <line x1=\"0\" y1=\"0\" x2=\"-19.1\" y2=\"-58.78\"/> <line x1=\"-0\" y1=\"52.57\" x2=\"-50\" y2=\"16.25\"/> <line x1=\"-0\" y1=\"52.57\" x2=\"50\" y2=\"16.25\"/> <line x1=\"-50\" y1=\"16.25\" x2=\"-30.9\" y2=\"-42.53\"/> <line x1=\"-30.9\" y1=\"-42.53\" x2=\"30.9\" y2=\"-42.53\"/> <line x1=\"30.9\" y1=\"-42.53\" x2=\"50\" y2=\"16.25\"/> <line x1=\"0\" y1=\"-52.57\" x2=\"50\" y2=\"-16.25\"/> <line x1=\"0\" y1=\"-52.57\" x2=\"-50\" y2=\"-16.25\"/> <line x1=\"-50\" y1=\"-36.33\" x2=\"-30.9\" y2=\"-95.11\"/> <line x1=\"-50\" y1=\"-36.33\" x2=\"-100\" y2=\"-0\"/> <line x1=\"-30.9\" y1=\"-95.11\" x2=\"30.9\" y2=\"-95.11\"/> <line x1=\"-30.9\" y1=\"-95.11\" x2=\"19.1\" y2=\"-58.78\"/> <line x1=\"-30.9\" y1=\"-95.11\" x2=\"-80.9\" y2=\"-58.78\"/> <line x1=\"30.9\" y1=\"-95.11\" x2=\"50\" y2=\"-36.33\"/> <line x1=\"30.9\" y1=\"-95.11\" x2=\"80.9\" y2=\"-58.78\"/> <line x1=\"30.9\" y1=\"-95.11\" x2=\"-19.1\" y2=\"-58.78\"/> <line x1=\"50\" y1=\"-36.33\" x2=\"100\" y2=\"0\"/> <line x1=\"50\" y1=\"-16.25\" x2=\"30.9\" y2=\"42.53\"/> <line x1=\"50\" y1=\"36.33\" x2=\"100\" y2=\"0\"/> <line x1=\"50\" y1=\"36.33\" x2=\"30.9\" y2=\"95.11\"/> <line x1=\"19.1\" y1=\"-58.78\" x2=\"80.9\" y2=\"-58.78\"/> <line x1=\"80.9\" y1=\"-58.78\" x2=\"100\" y2=\"0\"/> <line x1=\"80.9\" y1=\"-58.78\" x2=\"61.8\" y2=\"0\"/> <line x1=\"100\" y1=\"0\" x2=\"80.9\" y2=\"58.78\"/> <line x1=\"30.9\" y1=\"42.53\" x2=\"-30.9\" y2=\"42.53\"/> <line x1=\"30.9\" y1=\"95.11\" x2=\"-19.1\" y2=\"58.78\"/> <line x1=\"30.9\" y1=\"95.11\" x2=\"80.9\" y2=\"58.78\"/> <line x1=\"30.9\" y1=\"95.11\" x2=\"-30.9\" y2=\"95.11\"/> <line x1=\"-19.1\" y1=\"58.78\" x2=\"-80.9\" y2=\"58.78\"/> <line x1=\"61.8\" y1=\"0\" x2=\"80.9\" y2=\"58.78\"/> <line x1=\"80.9\" y1=\"58.78\" x2=\"19.1\" y2=\"58.78\"/> <line x1=\"-30.9\" y1=\"42.53\" x2=\"-50\" y2=\"-16.25\"/> <line x1=\"-30.9\" y1=\"95.11\" x2=\"-80.9\" y2=\"58.78\"/> <line x1=\"-30.9\" y1=\"95.11\" x2=\"19.1\" y2=\"58.78\"/> <line x1=\"-30.9\" y1=\"95.11\" x2=\"-50\" y2=\"36.33\"/> <line x1=\"-80.9\" y1=\"58.78\" x2=\"-61.8\" y2=\"0\"/> <line x1=\"-80.9\" y1=\"58.78\" x2=\"-100\" y2=\"-0\"/> <line x1=\"-61.8\" y1=\"0\" x2=\"-80.9\" y2=\"-58.78\"/> <line x1=\"-50\" y1=\"36.33\" x2=\"-100\" y2=\"-0\"/> <line x1=\"-100\" y1=\"-0\" x2=\"-80.9\" y2=\"-58.78\"/> <line x1=\"-80.9\" y1=\"-58.78\" x2=\"-19.1\" y2=\"-58.78\"/>"}, "13": {"vb": "-106 -106 212 212", "g": "<line x1=\"0\" y1=\"0\" x2=\"-40.1\" y2=\"-19.31\"/> <line x1=\"0\" y1=\"0\" x2=\"40.1\" y2=\"-19.31\"/> <line x1=\"0\" y1=\"0\" x2=\"40.1\" y2=\"19.31\"/> <line x1=\"0\" y1=\"0\" x2=\"-9.9\" y2=\"-43.39\"/> <line x1=\"0\" y1=\"0\" x2=\"9.9\" y2=\"43.39\"/> <line x1=\"0\" y1=\"0\" x2=\"27.75\" y2=\"-34.79\"/> <line x1=\"0\" y1=\"0\" x2=\"-27.75\" y2=\"34.79\"/> <line x1=\"0\" y1=\"0\" x2=\"44.5\" y2=\"-0\"/> <line x1=\"0\" y1=\"0\" x2=\"-44.5\" y2=\"-0\"/> <line x1=\"0\" y1=\"0\" x2=\"27.75\" y2=\"34.79\"/> <line x1=\"0\" y1=\"0\" x2=\"-27.75\" y2=\"-34.79\"/> <line x1=\"0\" y1=\"0\" x2=\"-9.9\" y2=\"43.39\"/> <line x1=\"0\" y1=\"0\" x2=\"-40.1\" y2=\"19.31\"/> <line x1=\"0\" y1=\"0\" x2=\"9.9\" y2=\"-43.39\"/> <line x1=\"-40.1\" y1=\"-19.31\" x2=\"-50\" y2=\"-62.7\"/> <line x1=\"-40.1\" y1=\"-19.31\" x2=\"-80.19\" y2=\"0\"/> <line x1=\"-50\" y1=\"-62.7\" x2=\"-22.25\" y2=\"-97.49\"/> <line x1=\"-50\" y1=\"-62.7\" x2=\"-9.9\" y2=\"-43.39\"/> <line x1=\"-50\" y1=\"-62.7\" x2=\"-90.1\" y2=\"-43.39\"/> <line x1=\"-22.25\" y1=\"-97.49\" x2=\"22.25\" y2=\"-97.49\"/> <line x1=\"-22.25\" y1=\"-97.49\" x2=\"17.84\" y2=\"-78.18\"/> <line x1=\"-22.25\" y1=\"-97.49\" x2=\"-62.35\" y2=\"-78.18\"/> <line x1=\"22.25\" y1=\"-97.49\" x2=\"50\" y2=\"-62.7\"/> <line x1=\"22.25\" y1=\"-97.49\" x2=\"62.35\" y2=\"-78.18\"/> <line x1=\"22.25\" y1=\"-97.49\" x2=\"-17.84\" y2=\"-78.18\"/> <line x1=\"50\" y1=\"-62.7\" x2=\"40.1\" y2=\"-19.31\"/> <line x1=\"50\" y1=\"-62.7\" x2=\"90.1\" y2=\"-43.39\"/> <line x1=\"50\" y1=\"-62.7\" x2=\"9.9\" y2=\"-43.39\"/> <line x1=\"40.1\" y1=\"-19.31\" x2=\"80.19\" y2=\"-0\"/> <line x1=\"40.1\" y1=\"19.31\" x2=\"80.19\" y2=\"-0\"/> <line x1=\"40.1\" y1=\"19.31\" x2=\"50\" y2=\"62.7\"/> <line x1=\"-9.9\" y1=\"-43.39\" x2=\"17.84\" y2=\"-78.18\"/> <line x1=\"17.84\" y1=\"-78.18\" x2=\"62.35\" y2=\"-78.18\"/> <line x1=\"17.84\" y1=\"-78.18\" x2=\"27.75\" y2=\"-34.79\"/> <line x1=\"62.35\" y1=\"-78.18\" x2=\"90.1\" y2=\"-43.39\"/> <line x1=\"62.35\" y1=\"-78.18\" x2=\"72.25\" y2=\"-34.79\"/> <line x1=\"90.1\" y1=\"-43.39\" x2=\"80.19\" y2=\"-0\"/> <line x1=\"90.1\" y1=\"-43.39\" x2=\"100\" y2=\"0\"/> <line x1=\"80.19\" y1=\"-0\" x2=\"90.1\" y2=\"43.39\"/> <line x1=\"50\" y1=\"62.7\" x2=\"9.9\" y2=\"43.39\"/> <line x1=\"50\" y1=\"62.7\" x2=\"90.1\" y2=\"43.39\"/> <line x1=\"50\" y1=\"62.7\" x2=\"22.25\" y2=\"97.49\"/> <line x1=\"9.9\" y1=\"43.39\" x2=\"-17.84\" y2=\"78.18\"/> <line x1=\"27.75\" y1=\"-34.79\" x2=\"72.25\" y2=\"-34.79\"/> <line x1=\"72.25\" y1=\"-34.79\" x2=\"100\" y2=\"0\"/> <line x1=\"72.25\" y1=\"-34.79\" x2=\"44.5\" y2=\"-0\"/> <line x1=\"100\" y1=\"0\" x2=\"90.1\" y2=\"43.39\"/> <line x1=\"100\" y1=\"0\" x2=\"72.25\" y2=\"34.79\"/> <line x1=\"90.1\" y1=\"43.39\" x2=\"62.35\" y2=\"78.18\"/> <line x1=\"22.25\" y1=\"97.49\" x2=\"-17.84\" y2=\"78.18\"/> <line x1=\"22.25\" y1=\"97.49\" x2=\"62.35\" y2=\"78.18\"/> <line x1=\"22.25\" y1=\"97.49\" x2=\"-22.25\" y2=\"97.49\"/> <line x1=\"-17.84\" y1=\"78.18\" x2=\"-27.75\" y2=\"34.79\"/> <line x1=\"-17.84\" y1=\"78.18\" x2=\"-62.35\" y2=\"78.18\"/> <line x1=\"-27.75\" y1=\"34.79\" x2=\"-72.25\" y2=\"34.79\"/> <line x1=\"44.5\" y1=\"-0\" x2=\"72.25\" y2=\"34.79\"/> <line x1=\"72.25\" y1=\"34.79\" x2=\"62.35\" y2=\"78.18\"/> <line x1=\"72.25\" y1=\"34.79\" x2=\"27.75\" y2=\"34.79\"/> <line x1=\"62.35\" y1=\"78.18\" x2=\"17.84\" y2=\"78.18\"/> <line x1=\"-22.25\" y1=\"97.49\" x2=\"-62.35\" y2=\"78.18\"/> <line x1=\"-22.25\" y1=\"97.49\" x2=\"17.84\" y2=\"78.18\"/> <line x1=\"-22.25\" y1=\"97.49\" x2=\"-50\" y2=\"62.7\"/> <line x1=\"-62.35\" y1=\"78.18\" x2=\"-72.25\" y2=\"34.79\"/> <line x1=\"-62.35\" y1=\"78.18\" x2=\"-90.1\" y2=\"43.39\"/> <line x1=\"-72.25\" y1=\"34.79\" x2=\"-44.5\" y2=\"-0\"/> <line x1=\"-72.25\" y1=\"34.79\" x2=\"-100\" y2=\"-0\"/> <line x1=\"-44.5\" y1=\"-0\" x2=\"-72.25\" y2=\"-34.79\"/> <line x1=\"27.75\" y1=\"34.79\" x2=\"17.84\" y2=\"78.18\"/> <line x1=\"17.84\" y1=\"78.18\" x2=\"-9.9\" y2=\"43.39\"/> <line x1=\"-50\" y1=\"62.7\" x2=\"-90.1\" y2=\"43.39\"/> <line x1=\"-50\" y1=\"62.7\" x2=\"-9.9\" y2=\"43.39\"/> <line x1=\"-50\" y1=\"62.7\" x2=\"-40.1\" y2=\"19.31\"/> <line x1=\"-90.1\" y1=\"43.39\" x2=\"-100\" y2=\"-0\"/> <line x1=\"-90.1\" y1=\"43.39\" x2=\"-80.19\" y2=\"0\"/> <line x1=\"-100\" y1=\"-0\" x2=\"-72.25\" y2=\"-34.79\"/> <line x1=\"-100\" y1=\"-0\" x2=\"-90.1\" y2=\"-43.39\"/> <line x1=\"-72.25\" y1=\"-34.79\" x2=\"-27.75\" y2=\"-34.79\"/> <line x1=\"-72.25\" y1=\"-34.79\" x2=\"-62.35\" y2=\"-78.18\"/> <line x1=\"-27.75\" y1=\"-34.79\" x2=\"-17.84\" y2=\"-78.18\"/> <line x1=\"-40.1\" y1=\"19.31\" x2=\"-80.19\" y2=\"0\"/> <line x1=\"-80.19\" y1=\"0\" x2=\"-90.1\" y2=\"-43.39\"/> <line x1=\"-90.1\" y1=\"-43.39\" x2=\"-62.35\" y2=\"-78.18\"/> <line x1=\"-62.35\" y1=\"-78.18\" x2=\"-17.84\" y2=\"-78.18\"/> <line x1=\"-17.84\" y1=\"-78.18\" x2=\"9.9\" y2=\"-43.39\"/>"}, "15": {"vb": "-106 -106 212 212", "g": "<line x1=\"0\" y1=\"0\" x2=\"-40.1\" y2=\"-19.31\"/> <line x1=\"0\" y1=\"0\" x2=\"40.1\" y2=\"-19.31\"/> <line x1=\"0\" y1=\"0\" x2=\"40.1\" y2=\"19.31\"/> <line x1=\"0\" y1=\"0\" x2=\"-9.9\" y2=\"-43.39\"/> <line x1=\"0\" y1=\"0\" x2=\"9.9\" y2=\"43.39\"/> <line x1=\"0\" y1=\"0\" x2=\"27.75\" y2=\"-34.79\"/> <line x1=\"0\" y1=\"0\" x2=\"-27.75\" y2=\"34.79\"/> <line x1=\"0\" y1=\"0\" x2=\"44.5\" y2=\"0\"/> <line x1=\"0\" y1=\"0\" x2=\"-44.5\" y2=\"0\"/> <line x1=\"0\" y1=\"0\" x2=\"27.75\" y2=\"34.79\"/> <line x1=\"0\" y1=\"0\" x2=\"-27.75\" y2=\"-34.79\"/> <line x1=\"0\" y1=\"0\" x2=\"-9.9\" y2=\"43.39\"/> <line x1=\"0\" y1=\"0\" x2=\"-40.1\" y2=\"19.31\"/> <line x1=\"0\" y1=\"0\" x2=\"9.9\" y2=\"-43.39\"/> <line x1=\"-0\" y1=\"51.29\" x2=\"-40.1\" y2=\"31.98\"/> <line x1=\"-0\" y1=\"51.29\" x2=\"40.1\" y2=\"31.98\"/> <line x1=\"-40.1\" y1=\"31.98\" x2=\"-50\" y2=\"-11.41\"/> <line x1=\"-50\" y1=\"-11.41\" x2=\"-22.25\" y2=\"-46.21\"/> <line x1=\"-22.25\" y1=\"-46.21\" x2=\"22.25\" y2=\"-46.21\"/> <line x1=\"22.25\" y1=\"-46.21\" x2=\"50\" y2=\"-11.41\"/> <line x1=\"50\" y1=\"-11.41\" x2=\"40.1\" y2=\"31.98\"/> <line x1=\"0\" y1=\"-51.29\" x2=\"40.1\" y2=\"-31.98\"/> <line x1=\"0\" y1=\"-51.29\" x2=\"-40.1\" y2=\"-31.98\"/> <line x1=\"-40.1\" y1=\"-19.31\" x2=\"-50\" y2=\"-62.7\"/> <line x1=\"-40.1\" y1=\"-19.31\" x2=\"-80.19\" y2=\"0\"/> <line x1=\"-50\" y1=\"-62.7\" x2=\"-22.25\" y2=\"-97.49\"/> <line x1=\"-50\" y1=\"-62.7\" x2=\"-9.9\" y2=\"-43.39\"/> <line x1=\"-50\" y1=\"-62.7\" x2=\"-90.1\" y2=\"-43.39\"/> <line x1=\"-22.25\" y1=\"-97.49\" x2=\"22.25\" y2=\"-97.49\"/> <line x1=\"-22.25\" y1=\"-97.49\" x2=\"17.84\" y2=\"-78.18\"/> <line x1=\"-22.25\" y1=\"-97.49\" x2=\"-62.35\" y2=\"-78.18\"/> <line x1=\"22.25\" y1=\"-97.49\" x2=\"50\" y2=\"-62.7\"/> <line x1=\"22.25\" y1=\"-97.49\" x2=\"62.35\" y2=\"-78.18\"/> <line x1=\"22.25\" y1=\"-97.49\" x2=\"-17.84\" y2=\"-78.18\"/> <line x1=\"50\" y1=\"-62.7\" x2=\"40.1\" y2=\"-19.31\"/> <line x1=\"50\" y1=\"-62.7\" x2=\"90.1\" y2=\"-43.39\"/> <line x1=\"50\" y1=\"-62.7\" x2=\"9.9\" y2=\"-43.39\"/> <line x1=\"40.1\" y1=\"-19.31\" x2=\"80.19\" y2=\"-0\"/> <line x1=\"40.1\" y1=\"-31.98\" x2=\"50\" y2=\"11.41\"/> <line x1=\"40.1\" y1=\"19.31\" x2=\"80.19\" y2=\"-0\"/> <line x1=\"40.1\" y1=\"19.31\" x2=\"50\" y2=\"62.7\"/> <line x1=\"-9.9\" y1=\"-43.39\" x2=\"17.84\" y2=\"-78.18\"/> <line x1=\"17.84\" y1=\"-78.18\" x2=\"62.35\" y2=\"-78.18\"/> <line x1=\"17.84\" y1=\"-78.18\" x2=\"27.75\" y2=\"-34.79\"/> <line x1=\"62.35\" y1=\"-78.18\" x2=\"90.1\" y2=\"-43.39\"/> <line x1=\"62.35\" y1=\"-78.18\" x2=\"72.25\" y2=\"-34.79\"/> <line x1=\"90.1\" y1=\"-43.39\" x2=\"80.19\" y2=\"-0\"/> <line x1=\"90.1\" y1=\"-43.39\" x2=\"100\" y2=\"0\"/> <line x1=\"80.19\" y1=\"-0\" x2=\"90.1\" y2=\"43.39\"/> <line x1=\"50\" y1=\"11.41\" x2=\"22.25\" y2=\"46.21\"/> <line x1=\"50\" y1=\"62.7\" x2=\"9.9\" y2=\"43.39\"/> <line x1=\"50\" y1=\"62.7\" x2=\"90.1\" y2=\"43.39\"/> <line x1=\"50\" y1=\"62.7\" x2=\"22.25\" y2=\"97.49\"/> <line x1=\"9.9\" y1=\"43.39\" x2=\"-17.84\" y2=\"78.18\"/> <line x1=\"27.75\" y1=\"-34.79\" x2=\"72.25\" y2=\"-34.79\"/> <line x1=\"72.25\" y1=\"-34.79\" x2=\"100\" y2=\"0\"/> <line x1=\"72.25\" y1=\"-34.79\" x2=\"44.5\" y2=\"0\"/> <line x1=\"100\" y1=\"0\" x2=\"90.1\" y2=\"43.39\"/> <line x1=\"100\" y1=\"0\" x2=\"72.25\" y2=\"34.79\"/> <line x1=\"90.1\" y1=\"43.39\" x2=\"62.35\" y2=\"78.18\"/> <line x1=\"22.25\" y1=\"46.21\" x2=\"-22.25\" y2=\"46.21\"/> <line x1=\"22.25\" y1=\"97.49\" x2=\"-17.84\" y2=\"78.18\"/> <line x1=\"22.25\" y1=\"97.49\" x2=\"62.35\" y2=\"78.18\"/> <line x1=\"22.25\" y1=\"97.49\" x2=\"-22.25\" y2=\"97.49\"/> <line x1=\"-17.84\" y1=\"78.18\" x2=\"-27.75\" y2=\"34.79\"/> <line x1=\"-17.84\" y1=\"78.18\" x2=\"-62.35\" y2=\"78.18\"/> <line x1=\"-27.75\" y1=\"34.79\" x2=\"-72.25\" y2=\"34.79\"/> <line x1=\"44.5\" y1=\"0\" x2=\"72.25\" y2=\"34.79\"/> <line x1=\"72.25\" y1=\"34.79\" x2=\"62.35\" y2=\"78.18\"/> <line x1=\"72.25\" y1=\"34.79\" x2=\"27.75\" y2=\"34.79\"/> <line x1=\"62.35\" y1=\"78.18\" x2=\"17.84\" y2=\"78.18\"/> <line x1=\"-22.25\" y1=\"46.21\" x2=\"-50\" y2=\"11.41\"/> <line x1=\"-22.25\" y1=\"97.49\" x2=\"-62.35\" y2=\"78.18\"/> <line x1=\"-22.25\" y1=\"97.49\" x2=\"17.84\" y2=\"78.18\"/> <line x1=\"-22.25\" y1=\"97.49\" x2=\"-50\" y2=\"62.7\"/> <line x1=\"-62.35\" y1=\"78.18\" x2=\"-72.25\" y2=\"34.79\"/> <line x1=\"-62.35\" y1=\"78.18\" x2=\"-90.1\" y2=\"43.39\"/> <line x1=\"-72.25\" y1=\"34.79\" x2=\"-44.5\" y2=\"0\"/> <line x1=\"-72.25\" y1=\"34.79\" x2=\"-100\" y2=\"-0\"/> <line x1=\"-44.5\" y1=\"0\" x2=\"-72.25\" y2=\"-34.79\"/> <line x1=\"27.75\" y1=\"34.79\" x2=\"17.84\" y2=\"78.18\"/> <line x1=\"17.84\" y1=\"78.18\" x2=\"-9.9\" y2=\"43.39\"/> <line x1=\"-50\" y1=\"11.41\" x2=\"-40.1\" y2=\"-31.98\"/> <line x1=\"-50\" y1=\"62.7\" x2=\"-90.1\" y2=\"43.39\"/> <line x1=\"-50\" y1=\"62.7\" x2=\"-9.9\" y2=\"43.39\"/> <line x1=\"-50\" y1=\"62.7\" x2=\"-40.1\" y2=\"19.31\"/> <line x1=\"-90.1\" y1=\"43.39\" x2=\"-100\" y2=\"-0\"/> <line x1=\"-90.1\" y1=\"43.39\" x2=\"-80.19\" y2=\"0\"/> <line x1=\"-100\" y1=\"-0\" x2=\"-72.25\" y2=\"-34.79\"/> <line x1=\"-100\" y1=\"-0\" x2=\"-90.1\" y2=\"-43.39\"/> <line x1=\"-72.25\" y1=\"-34.79\" x2=\"-27.75\" y2=\"-34.79\"/> <line x1=\"-72.25\" y1=\"-34.79\" x2=\"-62.35\" y2=\"-78.18\"/> <line x1=\"-27.75\" y1=\"-34.79\" x2=\"-17.84\" y2=\"-78.18\"/> <line x1=\"-40.1\" y1=\"19.31\" x2=\"-80.19\" y2=\"0\"/> <line x1=\"-80.19\" y1=\"0\" x2=\"-90.1\" y2=\"-43.39\"/> <line x1=\"-90.1\" y1=\"-43.39\" x2=\"-62.35\" y2=\"-78.18\"/> <line x1=\"-62.35\" y1=\"-78.18\" x2=\"-17.84\" y2=\"-78.18\"/> <line x1=\"-17.84\" y1=\"-78.18\" x2=\"9.9\" y2=\"-43.39\"/>"}, "3": {"vb": "-105 -92 210 184", "g": "<line x1=\"-50\" y1=\"86.6025\" x2=\"50\" y2=\"-86.6025\"/>"}};
const LIMITS=[3,5,7,9,11,13,15];
const NEED_L=2, WIN=8;
// each new ratio: listen, then name it against its nearest known neighbour, its two nearest, then a mixed review of up to eight tiles
const PH=[{need:3},{need:5},{need:5,row:true},{need:NEED_L}]; // steps 1–2: every interval in the step must be named need times (step 2: a miss resets that interval)
const CHAR={
"3/2":"Open, stable and strong. When it locks, the sound seems to glow with no movement at all.",
"4/3":"The fifth turned upside down. Stable, but it leans a little, with a suspended feel.",
"5/4":"Warm, sweet and calm. Clearly lower and smoother than a piano's major third, which shimmers by comparison.",
"6/5":"Tender and gentle. A little wider than the piano's minor third, so it sounds brighter and more settled.",
"5/3":"Open and singing, like a major third with room to breathe.",
"8/5":"Soft and wistful: the major third turned upside down.",
"7/4":"The barbershop seventh. Far lower than a piano's minor seventh, smooth and bluesy, and it barely needs to resolve.",
"7/6":"A dark, narrow minor third, heavier and more mournful than 6/5.",
"7/5":"The smoothest tritone there is: sombre, and a little below the piano's.",
"10/7":"The inversion of 7/5: a little wider and brighter.",
"8/7":"A wide, soft step that almost sounds like a tiny third.",
"12/7":"A wide, bright sixth, the inversion of the 7/6 minor third.",
"9/8":"Two fifths stacked and folded into the octave: the standard step of a just scale.",
"10/9":"A slightly narrower step. It and 9/8 differ by the syntonic comma, 21.5¢.",
"9/5":"A bright, slightly tense seventh, clearly wider than 7/4.",
"16/9":"Two fourths stacked, very close to the piano's minor seventh.",
"9/7":"A wide, bright, tense third that sits well above 5/4.",
"14/9":"A narrow, dark sixth, the inversion of 9/7.",
"15/8":"A bright leading tone: a fifth plus a major third.",
"16/15":"The just half step, a little wider than the piano's.",
"11/8":"Right between a fourth and a tritone. Strange at first, then strikingly characterful.",
"16/11":"The inversion of 11/8: a fifth that has been gently squashed.",
"11/9":"Exactly between minor and major. Neither happy nor sad, and beautifully ambiguous.",
"18/11":"Between the minor and major sixths: the inversion of 11/9.",
"12/11":"A step between a half step and a whole step.",
"11/6":"Between the minor and major sevenths.",
"13/8":"A glassy, exotic sixth between minor and major.",
"16/13":"A neutral third, a little higher than 11/9."};
const PRIME_ADJ={3:"Pythagorean",5:"5-limit",7:"septimal",11:"undecimal",13:"tridecimal"};
const PRIME_CHAR={3:"Built only from fifths.",5:"Built from fifths and pure thirds.",7:"Smooth and dark, with the colour of the 7th harmonic.",11:"It sits in the cracks between familiar steps, with a neutral, ambiguous colour.",13:"Exotic and glassy: a quiet lock that rewards careful listening."};
const LIMIT_DESC={3:"The fourth and the fifth together. Each needs two right in a row; a miss resets it.",5:"Everything up to the 5-odd-limit, mixed. Each needs two right in a row; a miss resets it."};

const ALL=[...oddLimitRatios(15),{...ratio(2,1)}];
const map=new Map(ALL.map(i=>[i.key,i]));
const pc=p=>({1:"var(--ink-muted)",3:"var(--prime-3)",5:"var(--prime-5)",7:"var(--prime-7)",11:"var(--prime-11)",13:"var(--prime-13)"}[p]);
const ETS=["unison","m2","M2","m3","M3","P4","tritone","P5","m6","M6","m7","M7","octave"];
const etText=iv=>{const st=Math.round(iv.cents/100),dev=iv.cents-st*100;return Math.abs(dev)<0.05?`= 12-ET ${ETS[st]}`:`12-ET ${ETS[st]} ${dev>0?"+":"−"}${Math.abs(dev).toFixed(1)}¢`};
const nameOf=iv=>ratioName(iv.n,iv.d);
const cap=s=>s.charAt(0).toUpperCase()+s.slice(1);

// the path: each limit's new ratios (simplest first), then the full limit
const STAGES=[];
LIMITS.forEach(L=>{
  const nw=ALL.filter(i=>i.ol===L).sort((a,b)=>a.n*a.d-b.n*b.d||a.cents-b.cents);
  nw.forEach((iv,j)=>STAGES.push({type:"r",L,key:iv.key,j,of:nw.length}));
  STAGES.push({type:"l",L});
});
const limitPool=L=>ALL.filter(i=>i.ol<=L&&i.ol>1);
const coveredKeys=s=>STAGES.slice(0,s).filter(x=>x.type==="r").map(x=>x.key);
const knownAt=s=>["2/1",...coveredKeys(s)];

// progress
let P={done:0,cur:0,sp:{}};
try{const o=JSON.parse(localStorage.getItem("olet-path-v1")||"null");if(o&&typeof o.done==="number")P=Object.assign(P,o)}catch(e){}
P.done=Math.max(0,Math.min(STAGES.length,P.done|0));P.cur=Math.max(0,Math.min(P.done,STAGES.length-1,P.cur|0));if(!P.sp)P.sp={};
const save=()=>{try{localStorage.setItem("olet-path-v1",JSON.stringify(P))}catch(e){}};
const sp=s=>{let d=P.sp[s];
  if(STAGES[s].type==="r"&&(!d||d.ph==null))d=P.sp[s]={ph:0,n:0};
  if(d&&d.ph===4){d.ph=5;d.n=0;d.run={}}   // the bridge's later levels were removed
  else if(!d)d=P.sp[s]={run:{}};
  return d};
// a ratio stage's rivals, nearest first, from the ratios learned before it (the octave included)
const rivalsAt=s=>{const iv=map.get(STAGES[s].key);return knownAt(s).filter(k=>k!==iv.key).sort((a,b)=>Math.abs(map.get(a).cents-iv.cents)-Math.abs(map.get(b).cents-iv.cents))};
const phSize=(s,ph)=>{const k=rivalsAt(s).length;return ph===0?0:ph===1?Math.min(1,k):ph===2?Math.min(2,k):Math.min(REVIEW_N,k)};
// step 4 reviews the new ratio against at most REVIEW_N others: its nearest, then the ones mixed up most, then a random few to fill.
// The set is drawn once per pass and saved, so progress always counts the same tiles; the full-limit stages still test everything.
const REVIEW_N=7, REVIEW_NEAR=4;
function drawReview(s){
  const r=rivalsAt(s),near=r.slice(0,REVIEW_NEAR),rest=r.slice(REVIEW_NEAR),miss={};
  if(r.length<=REVIEW_N)return r;
  mixUps().forEach(([pk,n])=>pk.split("|").forEach(k=>{miss[k]=(miss[k]||0)+n}));
  const w=rest.map(k=>({k,m:miss[k]||0,x:Math.random()})).sort((a,b)=>b.m-a.m||a.x-b.x).map(o=>o.k);
  return [...near,...w.slice(0,REVIEW_N-near.length)];
}
function reviewOf(s){
  const d=sp(s),r=rivalsAt(s);
  if(!Array.isArray(d.set)||d.set.length!==phSize(s,3)||new Set(d.set).size!==d.set.length||!d.set.every(k=>r.includes(k))){d.set=drawReview(s);save()}
  return d.set;
}
// every ratio covered so far, for singing and for practising a mastered stage
const allKeys=s=>[STAGES[s].key,...rivalsAt(s)].sort((a,b)=>map.get(a).cents-map.get(b).cents);
const phKeys=(s,ph)=>{const key=STAGES[s].key;if(ph===3)return s<P.done?allKeys(s):[key,...reviewOf(s)].sort((a,b)=>map.get(a).cents-map.get(b).cents);return [key,...rivalsAt(s).slice(0,phSize(s,Math.max(1,ph)))].sort((a,b)=>map.get(a).cents-map.get(b).cents)};
const phaseOf=s=>s<P.done?3:sp(s).ph;
const runLeft=s=>{const d=sp(s);if(!d.run)d.run={};return phKeys(s,3).filter(k=>(d.run[k]||0)<NEED_L)};
// move to the next step, skipping a step whose answer set would be the same as the last one; true when the stage is done
const UNI=220;
// a ratio stage: listen (ph 0) → steps 2–4 on 220 Hz (v 0) → Cross-Presentation bridge (ph 4)
//   [the demo is step 1, ph 0] → Guided Transposition (ph 5) → steps 2–4 again with random roots (v 1)
function advance(s){const d=sp(s);delete d.set;   // each pass draws its own review
  if(d.ph===4){d.ph=5;d.n=0;d.run={};return false}           // bridge → Guided Transposition
  if(d.ph===5){d.ph=1;d.v=1;d.n=0;d.run={};return false}      // Guided Transposition → random roots
  let prev=phSize(s,d.ph);d.ph++;d.n=0;d.run={};
  while(d.ph<=3&&phSize(s,d.ph)===prev){prev=phSize(s,d.ph);d.ph++}
  if(d.ph>3&&!d.v){d.ph=5;return false}
  return d.ph>3}
const keysText=ks=>ks.map(k=>`<span class="m">${k}</span>`).join(ks.length===2?" and ":", ");
function stepText(s){const t=stepText0(s),ph=sp(s).ph;return ph===0?t:t+(sp(s).v?" The root now changes every round.":` Every round starts on the same root, ${UNI} Hz.`)}
function stepText0(s){const ph=sp(s).ph,r=rivalsAt(s),key=STAGES[s].key;
  if(ph===0)return `Hear <span class="m">${key}</span> on ${UNI} Hz three ways: rising, falling and together. Press <b>Play</b>.`;
  if(ph===5)return `Guided transposition: the reference stays on ${UNI} Hz, the question moves up or down a semitone or two.`;
  if(ph===4)return `The bridge: hear <span class="m">${key}</span> rising, falling and together, and recognise it in any of the three.`;
  if(ph===1)return `Now tell <span class="m">${key}</span> from ${keysText(r.slice(0,1))}. Name each one correctly ${PH[1].need} times.`;
  if(ph===2)return `Now against ${keysText(r.slice(0,2))}. Name each one correctly ${PH[2].need} times; a miss resets that one.`;
  return `Now <span class="m">${key}</span> mixed in with ${r.length>REVIEW_N?"its neighbours and the ratios you miss most":"every ratio you know"}. Name each one ${NEED_L} times in a row; a miss resets that ratio.`}
let lastHexRoot=0;
function hexRoot(){let r,t=0;do{r=130*Math.pow(2,Math.random()*1.35);t++}while(lastHexRoot&&Math.abs(1200*Math.log2(r/lastHexRoot))<150&&t<20);lastHexRoot=r;return r}

const PB_NAME={harm:"harmonic",mel:"ascending",down:"descending"};
// mix-ups: how often each pair has been confused (pick one when the other played); duels clear them
const mixUps=()=>progress.pairs().filter(([pk])=>pk.split("|").every(k=>map.has(k)));
const pairKey=(a,b)=>[a,b].sort((x,y)=>map.get(x).cents-map.get(y).cents).join("|");
let D=null, pendingPair=null;
const TIMB_LABEL=Object.fromEntries(Object.entries(TONES).map(([k,t])=>[k,t.name]));
const tbase=()=>TIMB_LABEL[S.timbre]?S.timbre:"bright";
let timbre=tbase(), curMode=null, lastVar=null;

// audio
let root=220;
const stopAll=()=>sound.stop();
function play(iv,mode){
  clearTimeout(hexFlip.t);document.querySelectorAll(".bighex.lit").forEach(h=>h.classList.remove("lit"));
  const hi=root*iv.ratio,tone=(hz,at,dur)=>({hz,at,dur});
  let d=1.85,notes;
  if(mode==="mel")notes=[tone(root,0,.85),tone(hi,.9,.95)];
  else if(mode==="root"){notes=[tone(root,0,1.6)];d=1.65}
  else if(mode==="down")notes=[tone(hi,0,.85),tone(root,.9,.95)];
  else notes=[tone(root,0,1.8),tone(hi,0,1.8)];
  sound.play(notes,{tone:timbre});
  const b=$("play");b.classList.add("playing");clearTimeout(play.tm);play.tm=setTimeout(()=>b.classList.remove("playing"),d*1000);
  return d;
}
const sfx=kind=>{if(S.sfx)sound.chime(kind)};
function rollVariant(){
  const tk=Object.keys(TIMB_LABEL);let m,t,tries=0;
  const many=pbOn().length>1;
  do{m=pickMode();
     t=S.vTone?tk[Math.floor(Math.random()*tk.length)]:tbase();tries++}
  while(lastVar&&(many||S.vTone)&&m===lastVar[0]&&t===lastVar[1]&&tries<20);
  lastVar=[m,t];curMode=m;timbre=t;
  root=roundRoot();
}
// the root for a test round: in the first pass of a step every round uses the universal root, in the second it varies
function roundRoot(){
  const s=P.cur;
  if(s<P.done)return S.vRoot?110*Math.pow(4,Math.random()):165*Math.pow(2,Math.random()*0.65);
  if(!sp(s).v)return UNI;
  return S.vRoot?110*Math.pow(4,Math.random()):hexRoot();
}
function variantNote(){
  const bits=[];
  if(pbOn().length>1)bits.push(PB_NAME[curMode]);
  if(S.vTone)bits.push(TIMB_LABEL[timbre].toLowerCase()+" tone");
  if(S.vRoot)bits.push("root "+Math.round(root)+" Hz");
  return bits.length?` <span class="vnote">${bits.join(", ")}</span>`:"";
}

// ui
const HEX=`<svg viewBox="0 0 42 48" preserveAspectRatio="none" aria-hidden="true"><polygon points="21,1 41,12.5 41,35.5 21,47 1,35.5 1,12.5"/></svg>`;
const latSVG=L=>`<svg viewBox="${LAT[L].vb}" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">${LAT[L].g}</g></svg>`;
let R=null, just=-1;

function renderPath(){
  $("path").innerHTML=STAGES.map((st,i)=>{
    const s=i===P.cur?"cur":i<P.done?"done":i===P.done?"open":"locked";
    const dis=i>P.done?"disabled":"";
    const j=i===just?" just":"";
    if(st.type==="r")return `<button class="node r ${s}${j}" data-s="${i}" ${dis} aria-label="${st.key}${s==="locked"?", locked":s==="done"?", mastered":""}">${HEX}<b>${st.key}</b></button>`;
    return `<button class="node l ${s}${j}" data-s="${i}" ${dis} aria-label="Full ${st.L}-odd-limit${s==="locked"?", locked":s==="done"?", mastered":""}"><span class="lat">${latSVG(st.L)}</span><small>${st.L}-limit</small></button>`;
  }).join("");
  just=-1;
  const n=Math.min(P.done,STAGES.length);
  $("pcount").textContent=`${n} / ${STAGES.length}`;
  requestAnimationFrame(layoutSlider);
  requestAnimationFrame(()=>{const el=$("path").querySelector(".cur");if(el){const p=$("path");p.scrollLeft=el.offsetLeft-p.clientWidth/2+el.offsetWidth/2}});
}
function renderStage(){
  if(D){const A=map.get(D.a),B=map.get(D.b),gap=Math.abs(A.cents-B.cents);
    $("shead").innerHTML=`<div class="duelvs"><button type="button" class="bighex" data-hear="${D.a}" aria-label="Hear ${D.a}">${HEX}<b>${D.a}</b></button><em>or</em><button type="button" class="bighex" data-hear="${D.b}" aria-label="Hear ${D.b}">${HEX}<b>${D.b}</b></button></div>
      <div class="sinfo"><span class="eyebrow">Mix-up duel</span><h2>${D.a} or ${D.b}</h2><p class="meta">${gap.toFixed(1)}¢ apart</p><button type="button" class="leave" id="leaveDuel">Leave duel</button></div>`;
    $("sprog").innerHTML=`<span class="label stepl">In a row</span><div class="mbar"><i style="width:${(Math.min(D.streak,D.need)/D.need*100).toFixed(1)}%"></i></div><b>${Math.min(D.streak,D.need)} / ${D.need}</b>`;
    return}
  const st=STAGES[P.cur], d=sp(P.cur), mastered=P.cur<P.done;
  if(st.type==="r"){
    const iv=map.get(st.key);
    $("shead").innerHTML=`<button type="button" class="bighex ${mastered?"done":""}" aria-label="Hear ${iv.key}" title="Hear ${iv.key}">${HEX}<b>${iv.key}</b></button>
      <div class="sinfo"><span class="eyebrow">${st.L}-odd-limit · ratio ${st.j+1} of ${st.of}</span><h2 class="${nameOf(iv).length>19?"long":""}">${cap(nameOf(iv))}</h2>
      <p class="meta">${iv.cents.toFixed(2)}¢ · ${etText(iv)}</p><p class="desc">${CHAR[iv.key]||(cap(PRIME_ADJ[iv.prime])+". "+PRIME_CHAR[iv.prime])}</p></div>`;
    if(mastered){$("sprog").innerHTML=`<span class="label">Mastered</span><div class="mbar"><i style="width:100%"></i></div><b>4 / 4</b>`}
    else if(d.ph===5){const c=tpOf(P.cur),h=(c.hist[c.lvl]||[]).slice(-cxWin()),acc=h.length?Math.round(h.filter(x=>x.ok).length/h.length*100):0;
      $("sprog").innerHTML=`<span class="label stepl" title="Guided Transposition, level ${c.lvl} of 4: ${TP_LV[c.lvl]}; roots within ±${c.range} semitone${c.range>1?"s":""}">Transposed · demo</span><div class="mbar"><i style="width:0%"></i></div><b>–</b>`}
    else if(d.ph===4){const c=cxOf(P.cur),h=(c.hist[c.lvl]||[]).slice(-cxWin()),acc=h.length?Math.round(h.filter(x=>x.ok).length/h.length*100):0;
      $("sprog").innerHTML=`<span class="label stepl" title="Cross-Presentation, level ${c.lvl} of 4: ${CX_LV[c.lvl]}">Bridge ${c.lvl}/4 · ${CX_LV[c.lvl]}</span><div class="mbar"><i style="width:${c.lvl===1?0:(Math.min(h.length,cxWin())/cxWin()*100).toFixed(1)}%"></i></div><b>${c.lvl===1?"–":acc+"%"}</b>`}
    else if(d.ph===3){const all=phKeys(P.cur,3),m=all.length-runLeft(P.cur).length;
      $("sprog").innerHTML=`<span class="label stepl" title="Step 4 of 4: mixed review, ${d.v?"roots vary":"one root"}">Step 4 · ${d.v?"roots vary":"one root"}</span><div class="mbar"><i style="width:${(m/all.length*100).toFixed(1)}%"></i></div><b>${m} / ${all.length}</b>`}
    else if(d.ph===0){
      $("sprog").innerHTML=`<span class="label stepl" title="Step 1 of 4: hear it rising, falling and together">Step 1 · three ways</span><div class="mbar"><i style="width:0%"></i></div><b>–</b>`}
    else{const ph=d.ph,need=PH[ph].need,ks=phKeys(P.cur,ph),run=d.run||{},got=ks.reduce((a,k)=>a+Math.min(run[k]||0,need),0),tot=ks.length*need;
      const what=ph===1?"vs nearest":"vs 2 nearest";
      $("sprog").innerHTML=`<span class="label stepl" title="Step ${ph+1} of 4: ${what}, ${d.v?"roots vary":"one root"}; each interval ${need} times">Step ${ph+1} · ${d.v?"roots vary":"one root"}</span><div class="mbar"><i style="width:${(got/tot*100).toFixed(1)}%"></i></div><b>${got} / ${tot}</b>`}
  }else{
    const pool=limitPool(st.L), m=pool.filter(i=>(d.run[i.key]||0)>=NEED_L).length, f=mastered?1:m/pool.length;
    $("shead").innerHTML=`<button type="button" class="biglat" aria-label="Hear the root" title="Hear the root">${latSVG(st.L)}<span class="gold" style="clip-path:inset(0 ${(100-f*100).toFixed(1)}% 0 0)">${latSVG(st.L)}</span></button>
      <div class="sinfo"><span class="eyebrow">Stage ${P.cur+1} of ${STAGES.length}</span><h2>The ${st.L}-odd-limit</h2>
      <p class="meta">${pool.length} ratios, mixed</p><p class="desc">${LIMIT_DESC[st.L]||`Every ratio up to the ${st.L}-odd-limit, mixed. Each needs two right in a row; a miss resets it.`}</p></div>`;
    $("sprog").innerHTML=`<span class="label">${mastered?"Mastered":d.v?"Roots vary":"One root"}</span><div class="mbar"><i style="width:${f*100}%"></i></div><b>${mastered?pool.length:m} / ${pool.length}</b>`;
  }
}
function setPlay(text,gold){$("playLabel").textContent=text;$("play").classList.toggle("next",!!gold)}
function idleTiles(){
  if(inCross()){renderCross();return}
  if(inTransp()){renderTransp();return}
  $("choices").classList.remove("cxmode");
  // before the first round: show the answer set, quietly
  const keys=candidates(null);
  renderTiles(keys,true);
}
function goTo(s,intro){
  setTimeout(()=>typeof renderDev==="function"&&renderDev(),0);
  if(typeof stopSeq==="function")stopSeq();Q=null;TQ=null;
  D=null;$("suggest").hidden=true;pendingPair=null;stopAll();P.cur=s;save();R=null;renderPath();renderStage();idleTiles();
  const st=STAGES[s];
  setPlay("Play",false);
  $("status").innerHTML=intro||(st.type==="r"
    ? (s<P.done?`Mastered. Practise it against every ratio you know, or tap the hexagon to hear it from new notes.`:stepText(s))
    : (s<P.done?`Mastered. Practise the whole limit as long as you like.`:`Every ratio you have learned up to the ${st.L}-odd-limit. Press <b>Play</b> to begin.`));
}

function candidates(target){
  if(D)return [D.a,D.b];
  const st=STAGES[P.cur];
  if(st.type==="r"){
    return phKeys(P.cur,phaseOf(P.cur));
  }
  const pool=limitPool(st.L), W=S.nch==="all"?pool.length:S.nch==="auto"?WIN:+S.nch;
  if(pool.length<=W)return pool.map(i=>i.key);
  const t=target?pool.findIndex(i=>i.key===target):Math.floor(pool.length/2);
  let start=t-Math.floor(Math.random()*W);start=Math.max(0,Math.min(pool.length-W,start));
  if(!target)start=Math.max(0,Math.min(pool.length-W,t-Math.floor(W/2)));
  return pool.slice(start,start+W).map(i=>i.key);
}
function pickTarget(){
  const st=STAGES[P.cur], last=R&&R.key;
  // the same interval twice in a row only when the root changes each round
  // and then at most 3 times in a row
  const noRepeat=(P.cur>=P.done&&!sp(P.cur).v)||(last&&lastRun>=3);
  if(st.type==="r"&&P.cur>=P.done&&(sp(P.cur).ph===1||sp(P.cur).ph===2)){
    const d=sp(P.cur),ph=d.ph,need=PH[ph].need,run=d.run||{};
    let ks=phKeys(P.cur,ph);if(noRepeat&&ks.length>1)ks=ks.filter(k=>k!==last);
    // random, weighted toward the intervals that still need answers
    const w=ks.map(k=>(run[k]||0)<need?3:1),sum=w.reduce((a,b)=>a+b,0);let x=Math.random()*sum;
    for(let i=0;i<ks.length;i++){x-=w[i];if(x<0)return ks[i]}
    return ks[ks.length-1];
  }
  if(st.type==="r"&&P.cur>=P.done&&sp(P.cur).ph===3){
    const all=phKeys(P.cur,3),rem=runLeft(P.cur),done=all.filter(k=>!rem.includes(k));
    let src=(rem.length&&(Math.random()<0.8||!done.length))?rem:done;
    if(noRepeat){let o=src.filter(k=>k!==last);if(!o.length)o=all.filter(k=>k!==last);if(o.length)src=o}
    return src[Math.floor(Math.random()*src.length)];
  }
  if(st.type==="r"){
    const c=candidates(null).filter(k=>k!==st.key);
    if(!c.length||(Math.random()<0.5&&!(last===st.key&&lastRun>=3)))return st.key;
    const o=c.filter(k=>k!==last);return (o.length?o:c)[Math.floor(Math.random()*(o.length?o:c).length)];
  }
  const d=sp(P.cur), pool=limitPool(st.L).map(i=>i.key);
  const rem=pool.filter(k=>(d.run[k]||0)<NEED_L), done=pool.filter(k=>!rem.includes(k));
  let src=(rem.length&&(Math.random()<0.8||!done.length))?rem:done;
  if(noRepeat){let o=src.filter(k=>k!==last);if(!o.length)o=pool.filter(k=>k!==last);if(o.length)src=o}
  return src[Math.floor(Math.random()*src.length)];
}
function renderTiles(keys,idle){
  $("choices").innerHTML=keys.map((k,i)=>{const iv=map.get(k);
    return `<button class="choice${idle?" idle":""}" data-k="${k}" style="--pc:${pc(iv.prime)};--i:${i}" ${idle?'tabindex="-1"':""}><span class="r">${k}</span><span class="c">${iv.cents.toFixed(1)}¢</span></button>`}).join("");
  layoutTiles();
}
// spread the tiles evenly over as few rows as fit: rows differ by at most one tile, and each tile is at least as wide as it is tall
function layoutTiles(){
  const el=$("choices");if(el.classList.contains("cxmode"))return;
  const tiles=[...el.querySelectorAll(".choice")];if(!tiles.length)return;
  const small=innerWidth<=640,min=small?64:72,gap=small?8:10,W=el.clientWidth||300;
  const per=Math.max(1,Math.floor((W+gap)/(min+gap))),rows=Math.ceil(tiles.length/per);
  const base=Math.floor(tiles.length/rows),extra=tiles.length%rows;let k=0;
  const frag=document.createDocumentFragment();
  for(let r=0;r<rows;r++){const row=document.createElement("div");row.className="trow";
    for(let c=0;c<base+(r<extra?1:0);c++)row.appendChild(tiles[k++]);frag.appendChild(row)}
  el.innerHTML="";el.appendChild(frag);
}
addEventListener("resize",()=>{clearTimeout(layoutTiles.t);layoutTiles.t=setTimeout(layoutTiles,80)});
let lastRun=0;
function duelPick(){
  if(!D.bag.length){D.bag=[D.a,D.a,D.b,D.b];for(let i=3;i>0;i--){const j=Math.floor(Math.random()*(i+1));[D.bag[i],D.bag[j]]=[D.bag[j],D.bag[i]]}}
  const last=R&&R.key;let i=D.bag.length-1;
  if(last&&lastRun>=3&&D.bag[i]===last){const j=D.bag.findIndex(k=>k!==last);if(j>=0)i=j;else{D.bag=[];return last===D.a?D.b:D.a}}
  return D.bag.splice(i,1)[0];
}
function newRound(){
  const key=D?duelPick():pickTarget();lastRun=(R&&R.key===key)?lastRun+1:1;
  rollVariant();if(D)root=S.vRoot?110*Math.pow(4,Math.random()):hexRoot();
  R={key,answered:false,keys:candidates(key),root,timbre};
  renderTiles(R.keys,false);
  play(map.get(key),curMode);
  setPlay("Replay",false);
  $("status").innerHTML=`Which interval is this? Tap a tile${R.keys.length<=9?`, or press <b>1</b>–<b>${R.keys.length}</b>`:""}.${variantNote()}`;
}
function answer(k,btn){
  if(!R)return;
  if(R.answered){root=R.root;timbre=R.timbre;play(map.get(k),curMode||pickMode());return}
  R.answered=true;
  const st=STAGES[P.cur], d=sp(P.cur), iv=map.get(R.key), ok=k===R.key;
  $("choices").querySelectorAll(".choice").forEach(b=>{b.classList.add("done");if(b.dataset.k===R.key)b.classList.add("right")});
  if(!ok){btn.classList.add("wrong","shake")}
  sfx(ok?"ok":"miss");
  progress.named(R.key,ok);
  if(D){D.streak=ok?D.streak+1:0;
    if(D.streak>=D.need){progress.clearPair(pairKey(D.a,D.b));R.duelWon=true;setTimeout(()=>sfx("level"),380);
      toast("Duel won",`${D.need} in a row on ${D.a} and ${D.b}. The pair is off your mix-up list.`);setPlay("Back to the path",true)}
    else setPlay("Next",true);
    renderStage();return}
  if(!ok&&k!==R.key){const pk=pairKey(R.key,k);const n=progress.mixUp(pk);
    if(n>=2)suggestPair(pk,n)}
  let won=false;
  let stepped=false;
  if(st.type==="r"){
    if(P.cur>=P.done&&d.ph>0){const ph=d.ph;
      if(ph===3){if(!d.run)d.run={};d.run[R.key]=ok?Math.min(NEED_L,(d.run[R.key]||0)+1):0;if(!runLeft(P.cur).length){if(advance(P.cur))won=true;else stepped=true}}
      else{if(!d.run)d.run={};const need=PH[ph].need;
        if(ok)d.run[R.key]=Math.min(need,(d.run[R.key]||0)+1);else if(PH[ph].row)d.run[R.key]=0;
        if(phKeys(P.cur,ph).every(k=>(d.run[k]||0)>=need)){if(advance(P.cur))won=true;else stepped=true}}}
  }else{
    d.run[R.key]=ok?Math.min(NEED_L,(d.run[R.key]||0)+1):0;
    const pool=limitPool(st.L);
    if(P.cur>=P.done&&pool.every(i=>(d.run[i.key]||0)>=NEED_L)){if(!d.v){d.v=1;d.run={};stepped=true}else won=true}
  }
  const desc=`<span class="m">${iv.key}</span> (${iv.cents.toFixed(1)}¢, ${nameOf(iv)})`;
  if(ok)$("status").innerHTML=`<span class="verdict ok">Correct.</span>${desc}. Tap tiles to compare.`;
  else{const w=map.get(k);$("status").innerHTML=`<span class="verdict no">Not quite.</span>It was ${desc}, ${Math.abs(w.cents-iv.cents).toFixed(1)}¢ from your <span class="m">${k}</span>.`}
  if(won){
    P.done=P.cur+1;just=P.cur;progress.cover(coveredKeys(P.done));delete P.sp[P.cur];setTimeout(()=>sfx("level"),380);
    const fin=P.done>=STAGES.length;
    if(st.type==="r")toast(`${st.key} mastered`,`${cap(nameOf(map.get(st.key)))}. ${P.done<STAGES.length?"The next stage is open.":""}`);
    else toast(`The ${st.L}-odd-limit, mastered`,fin?"Every odd limit up to 15. The whole path is yours.":"A new limit opens on the path.");
    $("status").innerHTML=`<span class="verdict ok">${st.type==="r"?"Mastered.":"Limit mastered."}</span>${fin?"You have walked the whole path. Pick any stage to practise it.":"Press <b>Next stage</b> to go on."}`;
    save();renderPath();renderStage();
    setPlay(fin?"Next":"Next stage",true);R.won=!fin;
  }else{save();renderStage();setPlay("Next",true);
    if(stepped){sfx("level");const dd=sp(P.cur);
      if(st.type==="l")toast(`One root cleared`,`Now the whole ${st.L}-odd-limit again, with the root changing every round.`);
      else if(dd.ph===5)toast(`One root cleared`,`Next: guided transposition for ${st.key}.`);
      else if(dd.v)toast(`Step ${dd.ph} cleared`,`Now step ${dd.ph+1}, with the root changing every round.`);
      else toast(`Step ${dd.ph}/4 cleared`,`${st.key}: on to step ${dd.ph+1}, starting on ${UNI} Hz.`);
      if(st.type==="r")$("status").innerHTML+=` <b>Cleared.</b> ${stepText(P.cur)}`;idleNext=true}}
}
$("play").addEventListener("click",()=>{
  if(D&&R&&R.duelWon){endDuel();return}
  if(inCross()){crossPlay();return}
  if(inTransp()){transpPlay();return}
  if(R&&R.won){goTo(Math.min(P.done,STAGES.length-1));return}
  if(R&&!R.answered){root=R.root;timbre=R.timbre;play(map.get(R.key),curMode||pickMode());return}
  const st=STAGES[P.cur];
  if(st.type==="r"&&phaseOf(P.cur)===0){hearHex();return}
  idleNext=false;newRound();
});
$("shead").addEventListener("click",e=>{
  if(e.target.closest("#leaveDuel")){endDuel();return}
  const hx=e.target.closest("[data-hear]");
  if(hx){timbre=tbase();if(!R||R.answered)root=hexRoot();const dd=play(map.get(hx.dataset.hear),(R&&R.answered===false)?curMode:pickMode());hexFlip(hx,dd);return}
  if(!e.target.closest(".bighex,.biglat"))return;
  const st=STAGES[P.cur];
  if(!R||R.answered){timbre=tbase()}
  if(st.type==="r")hearHex();else play(map.get("2/1"),"root");
});
let idleNext=false;
// the hexagon plays the stage's ratio from a new starting note each time; in the listening step each tap counts
function hearHex(){
  const s=P.cur,st=STAGES[s],iv=map.get(st.key);
  if(inCross()){stopSeq();root=UNI;timbre=tbase();const d0=play(iv,pickMode());hexFlip(document.querySelector(".bighex"),d0);return}
  // the listening step: on 220 Hz, rising, then falling, then together
  const listen=s>=P.done&&sp(s).ph===0&&!(R&&!R.answered), LORD=["mel","down","harm"], LNAME={mel:"rising",down:"falling",harm:"together"};
  const lm=listen?LORD[sp(s).n%3]:null;
  timbre=tbase();root=(listen||inCross()||inTransp())?UNI:hexRoot();
  const d=play(iv,lm||pickMode());hexFlip(document.querySelector(".bighex"),d);
  if(s<P.done||sp(s).ph!==0||R&&!R.answered){if(!R||R.answered)$("status").innerHTML=`<span class="m">${iv.key}</span> from ${Math.round(root)} Hz. Tap again for another starting note.`;return}
  const dd=sp(s);dd.n++;
  if(dd.n>=PH[0].need){advance(s);save();renderStage();idleTiles();setPlay("Play",true);
    $("status").innerHTML=`<span class="m">${iv.key}</span> ${LNAME[lm]}. ${stepText(s)} Press <b>Play</b>.`}
  else{save();renderStage();$("status").innerHTML=`<span class="m">${iv.key}</span> ${LNAME[lm]}. Tap the hexagon again to hear it ${LNAME[LORD[dd.n%3]]}.`}
}
// the stage hexagon turns the selected-stage colour for as long as the interval sounds
function hexFlip(h,d){
  if(!h)return;clearTimeout(hexFlip.t);h.classList.add("lit");
  hexFlip.t=setTimeout(()=>h.classList.remove("lit"),(d||1.85)*1000);
}
$("choices").addEventListener("click",e=>{const b=e.target.closest(".choice");if(!b||b.classList.contains("idle"))return;answer(b.dataset.k,b)});
// the ball follows the hexagon row: it is a scrollbar for the path; the line shows progress (gold up to the furthest mastered stage, a tick at each full limit)
function scrollMax(){const p=$("path");return Math.max(1,p.scrollWidth-p.clientWidth)}
function fracOf(el){const p=$("path");return Math.max(0,Math.min(1,(el.offsetLeft+el.offsetWidth/2-p.clientWidth/2)/scrollMax()))}
function syncBall(){$("pslide").value=Math.round($("path").scrollLeft/scrollMax()*1000)}
function layoutSlider(){
  const nodes=$("path").querySelectorAll(".node");if(!nodes.length)return;
  const last=Math.min(P.done,STAGES.length)-1;
  $("pfill").style.width=last<0?"0":`calc((100% - 18px) * ${P.done>=STAGES.length?1:fracOf(nodes[Math.min(P.done,STAGES.length-1)])})`;
  $("pticks").innerHTML=STAGES.map((st,i)=>st.type==="l"?`<i class="${i<P.done?"done":""}" style="left:${(fracOf(nodes[i])*100).toFixed(2)}%"></i>`:"").join("");
  syncBall();
}
$("pslide").addEventListener("input",e=>{const p=$("path");p.style.scrollBehavior="auto";p.scrollLeft=+e.target.value/1000*scrollMax();p.style.scrollBehavior=""});
$("path").addEventListener("scroll",syncBall,{passive:true});
addEventListener("resize",layoutSlider);
$("path").addEventListener("click",e=>{const b=e.target.closest(".node");if(!b||b.disabled)return;goTo(+b.dataset.s)});
document.addEventListener("keydown",e=>{
  if(e.metaKey||e.ctrlKey||e.altKey)return;
  if(!active()||sheetOpen())return;
  const tg=document.activeElement&&document.activeElement.tagName;
  if(tg==="SELECT"||tg==="INPUT")return;   // let the keyboard operate a focused control
  if(e.key===" "||e.key==="Enter"){if(tg==="BUTTON"&&e.key==="Enter")return;e.preventDefault();$("play").click();return}
  const n=+e.key;if(n>=1&&n<=9){const b=$("choices").querySelectorAll(".choice")[n-1];if(b&&!b.classList.contains("idle"))answer(b.dataset.k,b)}
});

// ---- Cross-Presentation bridge ----
// Same root (220 Hz), same tone, same loudness throughout; only the presentation changes.
// Level 1 demonstration · 2 same or different · 3 name the second against a labelled reference · 4 mixed, no reference.
// Progress is kept apart from the path, under its own key, per ratio stage.
const CX_LV={1:"demo",2:"same or not",3:"name it",4:"mixed"};
const PRES=["mel","down","harm"], PNAME={mel:"rising",down:"falling",harm:"together"};
const COMBOS=[];PRES.forEach(a=>PRES.forEach(b=>{if(a!==b)COMBOS.push(a+">"+b)}));
const cxPass=()=>[75,85,95].includes(S.cxPass)?S.cxPass:85;
const cxWin=()=>[10,20,30].includes(S.cxWin)?S.cxWin:20;
let CX={};try{CX=JSON.parse(localStorage.getItem("olet-path-cross")||"{}")||{}}catch(e){}
const saveCX=()=>{try{localStorage.setItem("olet-path-cross",JSON.stringify(CX))}catch(e){}};
const cxOf=s=>CX[s]||(CX[s]={lvl:1,tier:0,hist:{2:[],3:[],4:[]},combos:{},pairs:{}});
const inCross=()=>!D&&P.cur>=P.done&&STAGES[P.cur].type==="r"&&sp(P.cur).ph===0;   // step 1: the three-way demo
let Q=null, seqT=[];
function stopSeq(){seqT.forEach(clearTimeout);seqT=[];document.querySelectorAll(".cxcard.lit").forEach(c=>c.classList.remove("lit"))}
// play a list of [ratio key, presentation, card index] one after another, lighting each card while it sounds
function playSeq(items){
  stopSeq();let t=0;
  items.forEach(([k,m,ci,rt])=>{seqT.push(setTimeout(()=>{root=rt||UNI;timbre=tbase();const d=play(map.get(k),m);
    document.querySelectorAll(".cxcard").forEach((c,i)=>c.classList.toggle("lit",i===ci));
    seqT.push(setTimeout(()=>{const c=document.querySelectorAll(".cxcard")[ci];if(c)c.classList.remove("lit")},d*1000))},t*1000));
    t+=({harm:1.85,mel:1.85,down:1.85}[m]||1.85)+0.55});
}
// rivals for the bridge: the ratios already learned, filtered by how close they may be at the current difficulty
function cxRivals(s){const c=cxOf(s),x=map.get(STAGES[s].key),r=rivalsAt(s);
  const far=[150,50,0][c.tier]||0;let pool=r.filter(k=>Math.abs(map.get(k).cents-x.cents)>=far);
  if(!pool.length)pool=r.slice(0,1);return pool}
function wpick(list,w){const sum=w.reduce((a,b)=>a+b,0);let x=Math.random()*sum;for(let i=0;i<list.length;i++){x-=w[i];if(x<0)return list[i]}return list[list.length-1]}
function cxPickRival(s){const c=cxOf(s),x=STAGES[s].key,pool=cxRivals(s);
  return wpick(pool,pool.map(k=>{const st=c.pairs[pairKey(x,k)];return 1+2*(st?st.t-st.r:0)}))}
function cxPickCombo(s){const c=cxOf(s),h=(c.hist[c.lvl]||[]).slice(-cxWin());
  return wpick(COMBOS,COMBOS.map(k=>{const st=c.combos[k],seen=h.filter(e=>e.combo===k).length;return 1+2*(st?st.t-st.r:0)+Math.max(0,3-seen)}))}
function cxNewQ(){
  const s=P.cur,c=cxOf(s),x=STAGES[s].key;
  if(c.lvl===1){Q={lvl:1,items:[[x,"mel",0],[x,"down",1],[x,"harm",2]],answered:false};return}
  const r=cxPickRival(s);
  if(c.lvl===4){
    const pool=[x,...cxRivals(s)];let ch=[x,...pool.filter(k=>k!==x).sort((a,b)=>Math.abs(map.get(a).cents-map.get(x).cents)-Math.abs(map.get(b).cents-map.get(x).cents)).slice(0,c.tier>=1?3:2)];
    const h=(c.hist[4]||[]).slice(-cxWin()),cnt=p=>h.filter(e=>e.p===p).length;
    const pm=wpick(PRES,PRES.map(p=>1+Math.max(0,4-cnt(p))));
    const q=Math.random()<0.4?x:wpick(ch.filter(k=>k!==x),ch.filter(k=>k!==x).map(()=>1));
    Q={lvl:4,q,qm:pm,choices:ch.sort((a,b)=>map.get(a).cents-map.get(b).cents),answered:false,combo:null};return}
  const [rm,qm]=cxPickCombo(s).split(">");
  const a=Math.random()<0.7?x:r, b=a===x?r:x;
  const q=Math.random()<0.5?a:b;
  let choices=null;
  if(c.lvl===3){choices=[a,b];if(c.tier>=1){const more=cxRivals(s).filter(k=>k!==a&&k!==b);if(more.length)choices.push(more[0])}choices.sort((u,v)=>map.get(u).cents-map.get(v).cents)}
  Q={lvl:c.lvl,ref:a,rm,q,qm,choices,answered:false,combo:rm+">"+qm};
}
const fmtR=k=>`<span class="m">${k}</span> (${map.get(k).cents.toFixed(2)}¢)`;
function renderCross(){
  const s=P.cur,c=cxOf(s),x=STAGES[s].key,el=$("choices");el.classList.add("cxmode");c.lvl=1;
  if(c.lvl===1){
    el.innerHTML=`<div class="cxp"><div class="cxrow" style="--n:3">${PRES.map((m,i)=>`<button class="cxcard" data-ci="${i}"><span class="label">${PNAME[m]}</span><b>${x}</b><small>${map.get(x).cents.toFixed(2)}¢</small></button>`).join("")}</div>
      <p class="cxfb" id="cxfb">The same ratio three ways, on ${UNI} Hz. Press <b>Play</b> to hear all three in turn, or tap one.</p></div>`;
    return}
  if(!Q||Q.lvl!==c.lvl){el.innerHTML=`<div class="cxp"><p class="cxfb" id="cxfb">${c.lvl===2?`A labelled reference, then a hidden interval played another way. Same interval, or different?`:c.lvl===3?`A labelled reference, then a hidden interval played another way. Which ratio is the second one?`:`One hidden interval, played rising, falling or together. Which is it?`} Press <b>Play</b>.</p></div>`;return}
  const qlab=Q.answered?`<b>${Q.q}</b><small>${map.get(Q.q).cents.toFixed(2)}¢</small>`:`<b>?</b><small></small>`;
  const cards=Q.lvl===4?`<div class="cxrow" style="--n:1"><button class="cxcard q" data-ci="0"><span class="label">Question · ${PNAME[Q.qm]}</span>${qlab}</button></div>`
    :`<div class="cxrow"><button class="cxcard" data-ci="0"><span class="label">Reference · ${PNAME[Q.rm]}</span><b>${Q.ref}</b><small>${map.get(Q.ref).cents.toFixed(2)}¢</small></button><button class="cxcard q" data-ci="1"><span class="label">Question · ${PNAME[Q.qm]}</span>${qlab}</button></div>`;
  const ans=Q.lvl===2?`<div class="cxans"><button data-a="same">Same interval</button><button data-a="diff">Different</button></div>`
    :`<div class="cxans" style="--n:${Q.choices.length}">${Q.choices.map(k=>`<button class="m" data-a="${k}">${k}</button>`).join("")}</div>`;
  el.innerHTML=`<div class="cxp">${cards}${ans}<p class="cxfb" id="cxfb"></p></div>`;
  if(Q.answered)cxMark();
}
function cxItems(){return Q.lvl===4?[[Q.q,Q.qm,0]]:[[Q.ref,Q.rm,0],[Q.q,Q.qm,1]]}
function crossPlay(){
  const c=cxOf(P.cur);c.lvl=1;
  if(c.lvl===1){Q={lvl:1,items:[[STAGES[P.cur].key,"mel",0],[STAGES[P.cur].key,"down",1],[STAGES[P.cur].key,"harm",2]]};renderCross();playSeq(Q.items);
    const total=(1.85+0.55)*3*1000;clearTimeout(crossPlay.t);
    const s0=P.cur;crossPlay.t=setTimeout(()=>{if(!inCross()||P.cur!==s0)return;Q=null;stopSeq();
      advance(s0);save();renderStage();idleTiles();setPlay("Play",true);
      toast("Step 1 cleared",`${STAGES[s0].key}: now tell it from ${rivalsAt(s0)[0]}, on ${UNI} Hz.`)},total);
    return}
  if(Q&&Q.lvl===c.lvl&&!Q.answered){playSeq(cxItems());return}   // a repeat keeps its pitches and presentations
  if(c.done){finishCross();return}
  cxNewQ();renderCross();playSeq(cxItems());setPlay("Replay",false);
}
function cxMark(){
  document.querySelectorAll(".cxans button").forEach(b=>{b.disabled=true;const a=b.dataset.a;
    const right=Q.lvl===2?((a==="same")===(Q.ref===Q.q)):a===Q.q;
    if(right)b.classList.add("right");else if(a===Q.pick)b.classList.add("wrong");else b.classList.add("dim")});
}
function cxAnswer(a){
  if(!Q||Q.answered||Q.lvl===1)return;
  const s=P.cur,c=cxOf(s),x=STAGES[s].key;Q.answered=true;Q.pick=a;stopSeq();
  const ok=Q.lvl===2?((a==="same")===(Q.ref===Q.q)):a===Q.q;
  sfx(ok?"ok":"miss");
  // per presentation combination and per interval pair
  const bump=(o,k)=>{const e=o[k]||(o[k]={r:0,t:0});e.t++;if(ok)e.r++};
  if(Q.combo)bump(c.combos,Q.combo);
  const other=Q.lvl===4?(Q.q===x?(a===x?null:a):Q.q):(Q.ref===x?Q.q:Q.ref);
  if(other&&other!==x)bump(c.pairs,pairKey(x,other));
  if(!ok&&Q.lvl!==2&&a!==Q.q){const pk=pairKey(Q.q,a);progress.mixUp(pk);}
  const h=c.hist[c.lvl]||(c.hist[c.lvl]=[]);h.push({ok,combo:Q.combo,p:Q.qm});if(h.length>60)h.shift();
  // difficulty: closer rivals after a strong run, wider ones after a weak run
  const last=h.slice(-8),good=last.filter(e=>e.ok).length;let tierMsg="";
  if(last.length>=8&&good>=7&&c.tier<2){c.tier++;tierMsg=" Closer intervals now."}
  else if(last.length>=8&&good<=4&&c.tier>0){c.tier--;tierMsg=" Wider intervals for a while."}
  renderCross();
  const same=Q.ref===Q.q;
  const fb=Q.lvl===4?`It was ${fmtR(Q.q)}, ${PNAME[Q.qm]}.`
    :`Reference ${fmtR(Q.ref)} ${PNAME[Q.rm]}; question ${fmtR(Q.q)} ${PNAME[Q.qm]}: ${same?"the same interval":"different intervals"}.`;
  $("cxfb").innerHTML=`<span class="verdict ${ok?"ok":"no"}">${ok?"Correct.":"Not quite."}</span>${fb}${tierMsg}`;
  // advancement: pass mark over the last N, with every presentation covered
  const w=h.slice(-cxWin()),acc=w.filter(e=>e.ok).length/w.length;
  const minEach=Math.max(1,Math.floor(cxWin()/10));
  const covered=c.lvl===4?PRES.every(p=>w.filter(e=>e.p===p).length>=Math.max(2,Math.floor(cxWin()/6))):COMBOS.every(k=>w.filter(e=>e.combo===k).length>=minEach);
  if(w.length>=cxWin()&&acc*100>=cxPass()&&covered){
    if(c.lvl<4){c.lvl++;Q=null;toast(`Bridge level ${c.lvl-1} cleared`,`${Math.round(acc*100)}% over the last ${cxWin()}. Next: ${CX_LV[c.lvl]}.`);sfx("level")}
    else{c.done=true;toast("Bridge cleared",`${x} recognised rising, falling and together.`);sfx("level")}
  }
  saveCX();renderStage();setPlay(c.done?"Next step":"Next",true);
}
function finishCross(){
  const s=P.cur;delete CX[s].done;saveCX();Q=null;
  advance(s);save();
  toast("Next: guided transposition",`The reference stays on ${UNI} Hz; the question moves a semitone or two.`);
  renderStage();idleTiles();setPlay("Play",false);
}
$("choices").addEventListener("click",e=>{
  if(inTransp()){tpClick(e);return}
  if(!inCross())return;
  const card=e.target.closest(".cxcard");
  if(card){const ci=+card.dataset.ci;
    if(cxOf(P.cur).lvl===1){const m=PRES[ci];playSeq([[STAGES[P.cur].key,m,ci]]);return}
    if(Q&&Q.lvl!==1){const it=cxItems()[ci];if(it)playSeq([it])}return}
  const b=e.target.closest(".cxans button");if(b)cxAnswer(b.dataset.a);
});

// ---- Guided Transposition ----
// The labelled reference stays on the original root (220 Hz); the question's root moves by whole semitones,
// f_new = f_original × 2^(n/12), applied to both notes, so the ratio is exact. Roots hold for blocks of four questions.
// Level 1 demonstration · 2 same or different · 3 two confusable ratios · 4 a larger choice (the only level that counts as independent).
// Progress is kept apart from the path, per ratio stage.
const TP_LV={1:"demo",2:"same or not",3:"contrast",4:"independent"};
let TP={};try{TP=JSON.parse(localStorage.getItem("olet-path-transp")||"{}")||{}}catch(e){}
const saveTP=()=>{try{localStorage.setItem("olet-path-transp",JSON.stringify(TP))}catch(e){}};
const tpOf=s=>{let c=TP[s];if(!c||!c.hist)c=TP[s]=Object.assign({lvl:1,range:1,tier:0,block:null,lastN:0,ints:{},trans:{},pres:{},pairs:{}},c||{},{hist:{2:[],3:[],4:[]}});return c};
const inTransp=()=>!D&&P.cur>=P.done&&STAGES[P.cur].type==="r"&&sp(P.cur).ph===5;
const tHz=n=>UNI*Math.pow(2,n/12);
const nTxt=n=>(n>0?"+":"−")+Math.abs(n)+" semitone"+(Math.abs(n)>1?"s":"");
let TQ=null;
// the next question's transposition: blocks of four, changing between blocks, balancing up and down
function tpNextN(c){
  if(c.block&&c.block.left>0&&Math.abs(c.block.n)<=c.range){c.block.left--;return c.block.n}
  const opts=c.range>=2?[-2,-1,1,2]:[-1,1];
  const recent=(c.hist[c.lvl]||[]).slice(-12),up=recent.filter(e=>e.n>0).length,dn=recent.filter(e=>e.n<0).length;
  const prevN=c.block?c.block.n:c.lastN;
  const w=opts.map(n=>{if(n===prevN)return 0;let x=1;
    if(n>0&&up>dn)x*=.5;if(n<0&&dn>up)x*=.5;
    if(c.lvl===4&&Math.abs(n)===2){const h=(c.hist[4]||[]).slice(-cxWin());if(h.filter(e=>e.n===n).length<3)x*=3}
    return x});
  const n=wpick(opts,w.some(x=>x>0)?w:opts.map(()=>1));c.block={n,left:3};c.lastN=n;return n;
}
const tpWeak=(c,k)=>{const st=c.ints[k];return 1+2*(st?Math.max(0,st.t-st.r):0)};
function tpRivals(s){const c=tpOf(s),x=map.get(STAGES[s].key),r=rivalsAt(s);
  const far=[150,50,0][c.tier]||0;let pool=r.filter(k=>Math.abs(map.get(k).cents-x.cents)>=far);
  if(!pool.length)pool=r.slice(0,1);return pool}
function tpNewQ(){
  const s=P.cur,c=tpOf(s),x=STAGES[s].key,m=pickMode();
  if(c.lvl===1){const a=Math.random()<.5?1:-1;
    TQ={lvl:1,m,items:[[x,m,0,UNI],[x,m,1,tHz(a)],[x,m,2,tHz(-a)]],ns:[0,a,-a]};return}
  const n=tpNextN(c), pool=tpRivals(s);
  const r=wpick(pool,pool.map(k=>{const st=c.pairs[pairKey(x,k)];return 1+2*(st?Math.max(0,st.t-st.r):0)}));
  const last=TQ&&TQ.q,last2=TQ&&TQ.prevQ;
  let choices,q;
  if(c.lvl===4){choices=[x,...pool.filter(k=>k!==r).slice(0,2),r].filter((k,i,a)=>a.indexOf(k)===i).slice(0,4);
    q=wpick(choices,choices.map(k=>(k===last&&k===last2)?0:tpWeak(c,k)*(k===x?1.5:1)))}
  else{choices=[x,r];q=wpick(choices,choices.map(k=>(k===last&&k===last2)?0:tpWeak(c,k)))}
  TQ={lvl:c.lvl,ref:x,q,m,n,choices:choices.sort((a,b)=>map.get(a).cents-map.get(b).cents),answered:false,prevQ:last};
}
function tpItems(){return [[TQ.ref,TQ.m,0,UNI],[TQ.q,TQ.m,1,tHz(TQ.n)]]}
function renderTransp(){
  const s=P.cur,c=tpOf(s),x=STAGES[s].key,el=$("choices");el.classList.add("cxmode");c.lvl=1;
  if(c.lvl===1){const ns=TQ&&TQ.lvl===1?TQ.ns:[0,1,-1];
    el.innerHTML=`<div class="cxp"><div class="cxrow" style="--n:3">${ns.map((n,i)=>`<button class="cxcard" data-ci="${i}"><span class="label">${n?nTxt(n):`On ${UNI} Hz`}</span><b>${x}</b><small>${tHz(n).toFixed(1)} Hz</small></button>`).join("")}</div>
      <p class="cxfb" id="cxfb">The same ratio on ${UNI} Hz, then moved up and down. Press <b>Play</b> to hear all three, or tap one.</p></div>`;return}
  if(!TQ||TQ.lvl!==c.lvl){el.innerHTML=`<div class="cxp"><p class="cxfb" id="cxfb">${c.lvl===2?`A labelled reference on ${UNI} Hz, then a hidden interval on a moved root. Same interval, or different?`:c.lvl===3?`A labelled reference on ${UNI} Hz, then a hidden interval on a moved root. Which of the two is it?`:`A labelled reference on ${UNI} Hz, then a hidden interval on a moved root. Which is it?`} Press <b>Play</b>.</p></div>`;return}
  const qlab=TQ.answered?`<b>${TQ.q}</b><small>${map.get(TQ.q).cents.toFixed(2)}¢</small>`:`<b>?</b><small>${tHz(TQ.n).toFixed(1)} Hz</small>`;
  const ans=TQ.lvl===2?`<div class="cxans"><button data-a="same">Same interval</button><button data-a="diff">Different</button></div>`
    :`<div class="cxans" style="--n:${TQ.choices.length}">${TQ.choices.map(k=>`<button class="m" data-a="${k}">${k}</button>`).join("")}</div>`;
  el.innerHTML=`<div class="cxp"><div class="cxrow"><button class="cxcard" data-ci="0"><span class="label">Reference · ${UNI} Hz</span><b>${TQ.ref}</b><small>${map.get(TQ.ref).cents.toFixed(2)}¢</small></button><button class="cxcard q" data-ci="1"><span class="label">Question · ${TQ.n>0?"up":"down"} ${Math.abs(TQ.n)}</span>${qlab}</button></div>${ans}<p class="cxfb" id="cxfb"></p></div>`;
  if(TQ.answered)tpMark();
}
function transpPlay(){
  const c=tpOf(P.cur);c.lvl=1;
  if(c.lvl===1){tpNewQ();renderTransp();playSeq(TQ.items);
    const total=(1.85+0.55)*3*1000;clearTimeout(transpPlay.t);
    const s0=P.cur;transpPlay.t=setTimeout(()=>{if(!inTransp()||P.cur!==s0)return;finishTransp();setPlay("Play",true)},total);return}
  if(TQ&&TQ.lvl===c.lvl&&!TQ.answered){playSeq(tpItems());return}   // a replay keeps its roots, ratios and playback
  if(c.done){finishTransp();return}
  tpNewQ();saveTP();renderTransp();playSeq(tpItems());setPlay("Replay",false);
}
function tpMark(){
  document.querySelectorAll(".cxans button").forEach(b=>{b.disabled=true;const a=b.dataset.a;
    const right=TQ.lvl===2?((a==="same")===(TQ.ref===TQ.q)):a===TQ.q;
    if(right)b.classList.add("right");else if(a===TQ.pick)b.classList.add("wrong");else b.classList.add("dim")});
}
function tpAnswer(a){
  if(!TQ||TQ.answered||TQ.lvl===1)return;
  const s=P.cur,c=tpOf(s),x=STAGES[s].key;TQ.answered=true;TQ.pick=a;stopSeq();
  const ok=TQ.lvl===2?((a==="same")===(TQ.ref===TQ.q)):a===TQ.q;
  sfx(ok?"ok":"miss");
  const bump=(o,k)=>{const e=o[k]||(o[k]={r:0,t:0});e.t++;if(ok)e.r++};
  bump(c.ints,TQ.q);bump(c.trans,String(TQ.n));bump(c.pres,TQ.m);
  const other=TQ.q===x?(TQ.lvl===2?null:(a!==x?a:null)):TQ.q;if(other&&other!==x)bump(c.pairs,pairKey(x,other));
  if(!ok&&TQ.lvl!==2&&a!==TQ.q){const pk=pairKey(TQ.q,a);progress.mixUp(pk);}
  const h=c.hist[c.lvl]||(c.hist[c.lvl]=[]);h.push({ok,n:TQ.n,q:TQ.q,p:TQ.m});if(h.length>60)h.shift();
  // adapt: a wider range and closer rivals after a strong run; back off after repeated errors
  const l8=h.slice(-8),g8=l8.filter(e=>e.ok).length,l6=h.slice(-6),g6=l6.filter(e=>e.ok).length;let note="";
  if(l8.length>=8&&g8>=7){if(c.range<2){c.range=2;c.block=null;note=" Roots now move up to two semitones."}else if(c.tier<2){c.tier++;note=" Closer intervals now."}}
  else if(l6.length>=6&&g6<=3){if(c.tier>0){c.tier--;note=" Wider intervals for a while."}else if(c.range>1&&c.lvl<4){c.range=1;c.block=null;note=" Back to one semitone for a while."}}
  renderTransp();
  const q=map.get(TQ.q),ref=map.get(TQ.ref);
  let fb=`Reference ${fmtR(TQ.ref)}; question ${fmtR(TQ.q)} at ${nTxt(TQ.n)}`;
  if(TQ.lvl===2)fb+=`: ${TQ.ref===TQ.q?"the same interval":"different intervals"}.`;
  else fb+=ok?".":`; you chose ${a}, ${Math.abs(map.get(a).cents-q.cents).toFixed(2)}¢ away.`;
  $("cxfb").innerHTML=`<span class="verdict ${ok?"ok":"no"}">${ok?"Correct.":"Not quite."}</span>${fb}${note}`;
  // advancement: pass mark over the last N; levels 2–3 need both directions, level 4 needs ±2 tested and recognised
  const w=h.slice(-cxWin()),acc=w.filter(e=>e.ok).length/w.length;
  const both=w.filter(e=>e.n>0).length>=3&&w.filter(e=>e.n<0).length>=3;
  const at=n=>{const e=w.filter(v=>v.n===n);return e.length>=3&&e.filter(v=>v.ok).length/e.length>=0.67};
  const covered=c.lvl===4?(at(2)&&at(-2)):both;
  if(w.length>=cxWin()&&acc*100>=cxPass()&&covered){
    if(c.lvl<4){c.lvl++;TQ=null;toast(`Transposition level ${c.lvl-1} cleared`,`${Math.round(acc*100)}% over the last ${cxWin()}. Next: ${TP_LV[c.lvl]}.`);sfx("level")}
    else{c.done=true;toast("Transposition cleared",`${x} recognised up to two semitones above and below.`);sfx("level")}
  }
  saveTP();renderStage();setPlay(c.done?"Next step":"Next",true);
}
function finishTransp(){
  const s=P.cur;delete TP[s].done;saveTP();TQ=null;
  advance(s);save();
  toast("On to random roots",`Steps 2 to 4 again for ${STAGES[s].key}, with the root changing every round.`);
  renderStage();idleTiles();setPlay("Play",false);
}
function tpClick(e){
  const card=e.target.closest(".cxcard");
  if(card){const ci=+card.dataset.ci,c=tpOf(P.cur);
    if(c.lvl===1){const ns=TQ&&TQ.lvl===1?TQ.ns:[0,1,-1],m=TQ&&TQ.m||pickMode();playSeq([[STAGES[P.cur].key,m,ci,tHz(ns[ci])]]);return}
    if(TQ&&TQ.lvl!==1){const it=tpItems()[ci];if(it)playSeq([it])}return}
  const b=e.target.closest(".cxans button");if(b)tpAnswer(b.dataset.a);
}

// options
$("tone").innerHTML=Object.keys(TIMB_LABEL).map(k=>`<button data-v="${k}">${TIMB_LABEL[k]}</button>`).join("");
const markSeg=(el,val)=>el.querySelectorAll("button").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.v==String(val))));
const markFlags=el=>el.querySelectorAll("button").forEach(b=>b.setAttribute("aria-pressed",String(!!S[b.dataset.v])));
function markOpts(){$("devbar").hidden=!S.dev;$("unlockAll").textContent=S.dev?"Path unlocked · developer mode on":"Unlock the whole path";markSeg($("dneed"),S.duelNeed);$("mode").querySelectorAll("button").forEach(b=>b.setAttribute("aria-pressed",String(!!S.pb[b.dataset.v])));markSeg($("tone"),tbase());markSeg($("nch"),S.nch);markFlags($("vary"));markFlags($("fxset"));
  document.body.classList.toggle("calm",!S.motion)}
$("mode").addEventListener("click",e=>{const b=e.target.closest("button");if(!b)return;const k=b.dataset.v;
  if(S.pb[k]&&pbOn().length===1&&S.pb[k])return; // keep at least one playback on
  S.pb[k]=!S.pb[k];saveS();markOpts()});
$("tone").addEventListener("click",e=>{const b=e.target.closest("button");if(!b)return;S.timbre=b.dataset.v;saveS();markOpts();
  const r0=root;root=220;timbre=S.timbre;play(map.get("5/4"),"harm");root=r0;if(!S.vTone)timbre=S.timbre});
$("vary").addEventListener("click",e=>{const b=e.target.closest("button");if(!b)return;S[b.dataset.v]=!S[b.dataset.v];saveS();markOpts()});
$("fxset").addEventListener("click",e=>{const b=e.target.closest("button");if(!b)return;S[b.dataset.v]=!S[b.dataset.v];saveS();markOpts()});
$("nch").addEventListener("click",e=>{const b=e.target.closest("button");if(!b)return;S.nch=b.dataset.v;saveS();markOpts();
  if(R&&!R.answered){R.keys=candidates(R.key);renderTiles(R.keys,false)}else if(!R)idleTiles()});
$("unlockAll").addEventListener("click",e=>{const b=e.currentTarget;confirmTap(b,"Unlock the whole path","Tap again to unlock",()=>{
  P.done=STAGES.length;save();S.dev=true;saveS();markOpts();goTo(P.cur);requestAnimationFrame(layoutSlider);
  toast("The whole path is open","Developer mode is on: use the bar under the path to jump between sections.")})});
$("resetprog").addEventListener("click",e=>{const b=e.currentTarget;confirmTap(b,"Restart the path","Tap again to restart",()=>{
  P={done:0,cur:0,sp:{}};save();CX={};saveCX();TP={};saveTP();S.dev=false;saveS();markOpts();closeSheet();goTo(0);b.textContent="Restart the path"})});
// mix-up duels
function suggestPair(pk,n){
  pendingPair=pk.split("|");
  $("suggestText").innerHTML=`You have mixed up <span class="m">${pendingPair[0]}</span> and <span class="m">${pendingPair[1]}</span> ${n===2?"twice":n+" times"}. Practise just those two?`;
  $("suggest").hidden=false;
}
function startDuel(a,b){
  const back=P.cur;goTo(back);
  [a,b]=pairKey(a,b).split("|");
  D={a,b,streak:0,need:S.duelNeed,bag:[]};R=null;
  renderStage();idleTiles();setPlay("Play",false);
}
function endDuel(){D=null;goTo(P.cur)}
$("suggestGo").addEventListener("click",()=>{if(pendingPair)startDuel(...pendingPair)});
$("suggestNo").addEventListener("click",()=>{pendingPair=null;$("suggest").hidden=true});
$("dneed").addEventListener("click",e=>{const b=e.target.closest("button");if(!b)return;S.duelNeed=+b.dataset.v;saveS();markOpts();if(D){D.need=S.duelNeed;renderStage()}});

// ---- developer section skipper ----
function devSections(s){
  const st=STAGES[s],out=[];
  if(st.type==="l"){out.push({id:"l0",label:"One root (220 Hz)"},{id:"l1",label:"Roots vary"},{id:"done",label:"Mastered"});return out}
  const phs=[1];let prev=phSize(s,1);for(let ph=2;ph<=3;ph++){const z=phSize(s,ph);if(z!==prev){phs.push(ph);prev=z}}
  const nm={1:"vs nearest",2:"vs 2 nearest",3:"mixed review"};
  out.push({id:"p0",label:"Step 1 · three ways (demo)"});
  phs.forEach(ph=>out.push({id:"s"+ph+"v0",label:`Step ${ph+1} · ${nm[ph]} · 220 Hz`}));
  out.push({id:"t1",label:"Transposition · demo"});
  phs.forEach(ph=>out.push({id:"s"+ph+"v1",label:`Step ${ph+1} · ${nm[ph]} · random roots`}));
  out.push({id:"done",label:"Mastered"});return out;
}
function devCurrent(s){
  if(s<P.done)return "done";const d=sp(s),st=STAGES[s];
  if(st.type==="l")return d.v?"l1":"l0";
  if(d.ph===0)return "p0";if(d.ph===5)return "t1";
  return "s"+d.ph+"v"+(d.v?1:0);
}
function renderDev(){
  if(!S.dev)return;const s=P.cur,cur=devCurrent(s),secs=devSections(s);
  $("devsec").innerHTML=secs.map(x=>`<option value="${x.id}"${x.id===cur?" selected":""}>${x.label}</option>`).join("");
  $("devskip").disabled=cur==="done";
}
function devApply(s,id){
  P.hiDone=Math.max(P.hiDone||0,P.done);
  if(id==="done"){delete P.sp[s];P.done=Math.max(s+1,P.hiDone);delete CX[s];delete TP[s];saveCX();saveTP();save();goTo(s);return}
  P.done=s;delete CX[s];delete TP[s];
  if(id[0]==="l")P.sp[s]={run:{},v:+id[1]};
  else if(id==="p0")P.sp[s]={ph:0,n:0};
  else if(id[0]==="s")P.sp[s]={ph:+id[1],n:0,v:+id[3],run:{}};
  else if(id[0]==="x"){P.sp[s]={ph:4,n:0,v:0,run:{}};cxOf(s).lvl=+id[1]}
  else if(id[0]==="t"){P.sp[s]={ph:5,n:0,v:0,run:{}};tpOf(s).lvl=+id[1]}
  saveCX();saveTP();save();goTo(s);
}
$("devsec").addEventListener("change",e=>devApply(P.cur,e.target.value));
$("devskip").addEventListener("click",()=>{const s=P.cur,secs=devSections(s),i=secs.findIndex(x=>x.id===devCurrent(s));
  const nx=secs[Math.min(i+1,secs.length-1)];devApply(s,nx.id);$("toasts").innerHTML="";toast("Section marked complete",nx.id==="done"?"Stage mastered.":`Now: ${nx.label}.`)});
$("singBtn").addEventListener("click",()=>{const st=STAGES[P.cur];
  const keys=(st.type==="r"?allKeys(P.cur):limitPool(st.L).map(i=>i.key)).filter(k=>k!=="2/1");
  sing({kind:"list",name:"stage",title:st.type==="r"?`Stage ${st.key}`:`The ${st.L}-odd-limit`,ids:keys,focus:st.type==="r"?st.key:null})});

renderDev();
markOpts();

goTo(P.cur);
return {
  /** Ratios mastered so far, for the other rooms. */
  covered:()=>coveredKeys(P.done),
  leave(){stopSeq();stopAll()},
  enter(){requestAnimationFrame(layoutSlider);layoutTiles()},
  test:{get round(){return R}},
};
}
