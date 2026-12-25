import { useEffect } from 'react';
import html2canvas from 'html2canvas';
import './styles.css';
import markup from './legacy/markup.html?raw';
import appJs from './legacy/app.js?raw';
import dashJs from './legacy/dash.js?raw';
import extrasJs from './legacy/extras.js?raw';
import uiJs from './legacy/ui.js?raw';
import themesJs from './legacy/themes.js?raw';
import quickJs from './legacy/quickstart.js?raw';
import seedJs from './legacy/seed.js?raw';
import galleryJs from './legacy/gallery.js?raw';
import viewerJs from './legacy/viewer.js?raw';
import assetsJs from './legacy/assets.js?raw';
import imagesJs from './legacy/images.js?raw';
import gamesJs from './legacy/games.js?raw';
import modernJs from './legacy/modern.js?raw';
import newtourJs from './legacy/newtour.js?raw';
import { startSiteThemes } from './lib/siteThemes.js';
import matchMgrJs from './legacy/matchmgr.js?raw';
import './games.css';
import './modern.css';
import './shell.css';
import './polish.css';

let started = false;

// Runs a script as a classic script so its top-level names are shared, exactly as before.
function run(code) {
  const el = document.createElement('script');
  el.textContent = code;
  document.body.appendChild(el);
}

export const editorStarted = () => started;

export default function Editor() {
  useEffect(() => {
    if (started) return;
    started = true;
    window.html2canvas = html2canvas; // used by the PNG export
    run(assetsJs); // sample character images
    run(seedJs);   // adds the PMNC theme once
    run(themesJs); // custom HTML/CSS/JS themes (must load before the editor)
    run(imagesJs); // team logos from names (must load before the editor)
    run(appJs);   // poster editor, themes, tournaments
    run(gamesJs); // game presets + Free Fire / CODM / Valorant posters
    run(dashJs);  // dashboard view
    run(extrasJs); // undo/redo, templates, insights
    run(uiJs);     // theme, home cards, mobile nav, shortcuts
    run(quickJs);  // quick start: paste teams, theme strip, download
    run(modernJs); // collapsible editor sections, gallery filters
    run(galleryJs); // home: live theme previews
    run(viewerJs);  // popup viewer for every poster theme
    run(newtourJs); // new tournament flow: choose a game, then name it
    run(matchMgrJs); // match manager: statuses, single/bulk entry, results, backups
    startSiteThemes();
    if (document.body.dataset.view === 'home') document.getElementById('vHome')?.click();
  }, []);

  // display: contents keeps the layout identical to the original page
  return <div style={{ display: 'contents' }} dangerouslySetInnerHTML={{ __html: markup }} />;
}
