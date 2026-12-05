import '../ui/tokens.css';
import './gm.css';
import { browserStorage } from '../platform/browser-storage';
import { ServerClient, serverSwitch } from '../platform/server-client';
import { GmDashboard } from './gm-page';

// GM dashboard entry (gm.html): uses the same server address and game account as the game in this browser.
const storage = browserStorage();
const api = serverSwitch(location.search, storage, import.meta.env.VITE_FATEWEAVE_API ?? '');
const root = document.getElementById('gm')!;
const dashboard = new GmDashboard(root, api ? new ServerClient(api, __CONTENT_VERSION__, storage) : undefined, __CONTENT_VERSION__);
void dashboard.load();
