// One entry per app: where its files come from and which web address it normally lives at.
// The app keeps that address inside the desktop app, so sign-ins and links behave the same.
import path from 'node:path'
export const SRC = path.resolve(process.env.TOOLBOX_SRC || '.src')
const v = h => `${h}.vercel.app`
const root = (repo, extra = []) => ({ repo, dir: '.', drop: extra })
export const APPS = [
  { key: 'meetingnotes', host: v('meeting-notes-eta-ecru'), repo: 'meeting-notes', dir: 'dist' },
  { key: 'careerarsenal', host: v('career-arsenal'), repo: 'career-arsenal', next: true, start: '/dashboard', signIn: true },
  { key: 'pmcopilot', host: v('pm-copilot-six'), ...root('pm-copilot') },
  { key: 'projectmanager', host: v('nikki-project-manager'), ...root('nikki-project-manager-cloudflare') },
  { key: 'makeitpretty', host: v('make-it-pretty'), repo: 'make-it-pretty', dir: 'frontend/dist', spa: true },
  { key: 'focusnook', host: 'focus-nook.nikkimasani.workers.dev', repo: 'focus-nook', dir: 'site' },
  { key: 'penecho', host: v('penecho-app'), repo: 'penecho-app', dir: 'public' },
  { key: 'ocode', host: v('ocode-web-xi'), repo: 'OCode-web', next: true },
  { key: 'agvisualizer', host: v('agvisualizer'), repo: 'AgVisualizer', dir: 'public' },
  { key: 'tradelab', host: v('tradehub-sooty'), ...root('nikkis-tradehub') },
  { key: 'statvault', host: v('sports-analytics-hub-eight'), ...root('sports-analytics-hub'), spa: true },
  { key: 'slaterun', host: v('sports-hub-topaz'), ...root('betiq-sports-hub') },
  { key: 'pmp', host: v('pmp-dashboard-one'), ...root('pmp-dashboard') },
  { key: 'vibecoach', host: v('vibe-coach-blond'), ...root('vibe-coach') },
  { key: 'workbench', host: v('workbench-sigma-ruddy'), ...root('workbench') },
  { key: 'picommand', host: v('pi-command-center'), ...root('pi-command-center') },
  { key: 'hobonichi', host: v('hobonichi-planner'), ...root('hobonichi-planner') },
  { key: 'drawyourfont', host: v('draw-your-font'), repo: 'draw-your-font', dir: 'site' },
  { key: 'craftclub', host: v('dabble-five'), ...root('dabble') },
  { key: 'booknook', host: v('reader-hub-rust'), ...root('reader-hub', ['audio']) },
  { key: 'bodycompass', host: 'body-compass-nikkimasanis-projects.vercel.app', repo: 'body-compass', next: true },
  { key: 'wtm', host: 'wtm-whats-the-move-cloudflare.pages.dev', ...root('wtm-whats-the-move-cloudflare') },
  { key: 'nikkiscloset', host: v('nikkiscloset'), repo: 'nikkiscloset', dir: 'public' },
  { key: 'downtowneats', host: v('downtown-eats-nine'), repo: 'nikkimasani-downtown-eats', dir: 'public' },
  { key: 'bayareaeats', host: v('bay-area-eats'), repo: 'nikkimasani-bay-area-eats', dir: 'public' },
  { key: 'pluggedin', host: v('plugged-in-six'), ...root('plugged-in') },
  { key: 'stovecard', host: v('stovecard'), repo: 'stovecard', dir: 'public' },
  { key: 'whichride', host: v('which-ride-ten'), ...root('which-ride') },
  { key: 'tapstudio', host: v('tap-studio-ashy'), ...root('Tap-studio', ['ios']) },
  { key: 'pocketbook', host: v('pocketbook-seven'), ...root('pocketbook') },
  { key: 'gameparlor', host: v('game-parlor-eta'), ...root('game-parlor') },
  { key: 'streamvault', host: v('stream-vault-delta'), repo: 'stream-vault', dir: 'dist' },
  { key: 'bloom', host: 'bloom.toolbox.invalid', toolbox: true, dir: 'bloom' },
]
