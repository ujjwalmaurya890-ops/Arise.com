/* Small, dependency-free outline icons for application-owned UI. */
(function () {
  "use strict";
  var paths = {
    headphones:
      '<path d="M3 14v-3a9 9 0 0 1 18 0v3"/><path d="M21 15v2a2 2 0 0 1-2 2h-1v-6h1a2 2 0 0 1 2 2ZM3 15v2a2 2 0 0 0 2 2h1v-6H5a2 2 0 0 0-2 2Z"/>',
    refresh:
      '<path d="M20 11a8 8 0 0 0-14.5-4.5L3 9"/><path d="M3 3v6h6"/><path d="M4 13a8 8 0 0 0 14.5 4.5L21 15"/><path d="M21 21v-6h-6"/>',
    target:
      '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
    focus:
      '<circle cx="12" cy="12" r="3"/><path d="M4 8V5a1 1 0 0 1 1-1h3m8 0h3a1 1 0 0 1 1 1v3M4 16v3a1 1 0 0 0 1 1h3m8 0h3a1 1 0 0 0 1-1v-3"/>',
    flame:
      '<path d="M12 22c4 0 7-2.7 7-6.4 0-2.7-1.4-4.8-3.5-6.6.1 2-1 3.1-1.8 3.4C13.8 8.6 12 5.3 9.7 3 10 6.2 8.5 8.5 7 10.5c-1.3 1.7-2 3.2-2 5.1C5 19.3 8 22 12 22Z"/>',
    chart: '<path d="M3 3v18h18"/><path d="M7 16v-4m4 4V8m4 8v-6m4 6V5"/>',
    water:
      '<path d="M12 3s-7 7.1-7 11a7 7 0 0 0 14 0c0-3.9-7-11-7-11Z"/><path d="M9 15a3 3 0 0 0 3 3"/>',
    settings:
      '<path d="M12.22 2h-.44a2 2 0 0 0-2 1.72l-.12.83a2 2 0 0 1-3 1.43l-.7-.4a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.7.41a2 2 0 0 1 0 3.46l-.7.41a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.7-.4a2 2 0 0 1 3 1.43l.12.83A2 2 0 0 0 11.78 22h.44a2 2 0 0 0 2-1.72l.12-.83a2 2 0 0 1 3-1.43l.7.4a2 2 0 0 0 2.73-.73l.22-.38a2 2 0 0 0-.73-2.73l-.7-.41a2 2 0 0 1 0-3.46l.7-.41a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.7.4a2 2 0 0 1-3-1.43l-.12-.83A2 2 0 0 0 12.22 2Z"/><circle cx="12" cy="12" r="3"/>',
    thermometer: '<path d="M14 14.8V5a2 2 0 0 0-4 0v9.8a4 4 0 1 0 4 0Z"/><path d="M12 10v7"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    play: '<path d="m8 5 11 7-11 7Z"/>',
    clipboard:
      '<rect x="5" y="5" width="14" height="16" rx="2"/><path d="M9 5V3h6v2M9 12h6m-6 4h6"/>',
    moon: '<path d="M20 14A8 8 0 0 1 10 4a8 8 0 1 0 10 10Z"/>',
    trendingDown: '<path d="m3 7 6 6 4-4 8 8"/><path d="M15 17h6v-6"/>',
    folders: '<path d="M3 7V5h6l2 2h8v2"/><path d="M5 10h16l-2 9H3Z"/>',
    scale: '<path d="M12 3v18m-5 0h10M4 7h16M6 7l-3 6h6L6 7Zm12 0-3 6h6l-3-6Z"/>',
    check: '<circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 5-6"/>',
    battery: '<rect x="3" y="7" width="17" height="10" rx="2"/><path d="M22 11v2M7 10v4m3-4v4"/>',
    radar:
      '<circle cx="12" cy="12" r="9"/><path d="M12 3v9l6.4 6.4"/><circle cx="12" cy="12" r="4"/>',
    trophy:
      '<path d="M8 21h8m-4-4v4M7 4h10v5a5 5 0 0 1-10 0V4Zm0 2H4v2a4 4 0 0 0 4 4m9-6h3v2a4 4 0 0 1-4 4"/>',
    medal: '<circle cx="12" cy="15" r="5"/><path d="m8 3 3 7m5-7-3 7M6 3h12"/>',
    people:
      '<circle cx="9" cy="8" r="3"/><path d="M3 20v-2a6 6 0 0 1 12 0v2M16 5a3 3 0 0 1 0 6m1 3a5 5 0 0 1 4 5v1"/>',
    pencil: '<path d="m4 20 4-.8L19 8a2.1 2.1 0 0 0-3-3L5 16l-1 4Zm10-13 3 3"/>',
    trash: '<path d="M4 7h16M10 4h4m-8 3 1 13h10l1-13M10 11v5m4-5v5"/>',
    book: '<path d="M4 5a2 2 0 0 1 2-2h14v16H6a2 2 0 0 0-2 2V5Zm0 14a2 2 0 0 1 2-2h14"/>',
    puzzle:
      '<path d="M9 3H4v6h3a2 2 0 1 1 0 4H4v7h6v-3a2 2 0 1 1 4 0v3h6v-6h-3a2 2 0 1 1 0-4h3V3h-6v3a2 2 0 1 1-4 0V3Z"/>',
    star: '<path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2L12 17.3 6.4 20.2 7.5 14 3 9.6l6.2-.9L12 3Z"/>',
    graduation: '<path d="m2 9 10-5 10 5-10 5L2 9Zm4 2v5c3 3 9 3 12 0v-5m4-2v6"/>',
    code: '<path d="m8 8-4 4 4 4m8-8 4 4-4 4m-3-12-2 16"/>',
    rocket:
      '<path d="M4 16c0-4 4-10 12-12l4 0v4c-2 8-8 12-12 12l-4-4Zm7-5h.01M4 16l-1 4 4-1m3-12-4-1-3 3 3 2m11 3 1 4-3 3-2-3"/><circle cx="14" cy="10" r="2"/>',
    bolt: '<path d="M13 2 4 14h7l-1 8 10-12h-7V2Z"/>',
    calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4m10-4v4M3 10h18"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42M2 12h2m16 0h2M4.93 19.07l1.42-1.42m11.3-11.3 1.42-1.42"/>',
    shield: '<path d="M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11Z"/><path d="m9 12 2 2 4-4"/>',
    leaf: '<path d="M20 4C10 4 5 7 5 14a5 5 0 0 0 5 5c7 0 10-5 10-15ZM4 21c2-4 5-7 10-10"/>',
    map: '<path d="m3 6 6-3 6 3 6-3v15l-6 3-6-3-6 3V6Zm6-3v15m6-12v15"/>',
    brain:
      '<path d="M12 5a3 3 0 0 0-5-2 3 3 0 0 0-2 4 4 4 0 0 0 0 7 3.5 3.5 0 0 0 3 6 3 3 0 0 0 4-2V5Zm0 0a3 3 0 0 1 5-2 3 3 0 0 1 2 4 4 4 0 0 1 0 7 3.5 3.5 0 0 1-3 6 3 3 0 0 1-4-2M8 8c1 0 2 1 2 2m6-2c-1 0-2 1-2 2M7 15c1-1 2-1 3 0m7 0c-1-1-2-1-3 0"/>',
    message: '<path d="M4 5h16v12H8l-4 4V5Z"/>',
    warning: '<path d="M12 3 2 20h20L12 3Zm0 6v5m0 3h.01"/>',
    snow: '<path d="M12 2v20M4 6l16 12M20 6 4 18M9 4l3 3 3-3M9 20l3-3 3 3"/>',
    cloud: '<path d="M7 18h11a4 4 0 0 0 .3-8A6 6 0 0 0 7 9a4.5 4.5 0 0 0 0 9Z"/>',
    folder: '<path d="M3 5h7l2 2h9v12H3V5Z"/>',
    download: '<path d="M12 3v12m-4-4 4 4 4-4M4 18v3h16v-3"/>',
    lock: '<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 1 1 8 0v3m-4 7v1"/>',
    tree: '<path d="m12 3-5 7h3l-5 6h5v4h4v-4h5l-5-6h3L12 3Z"/>',
    crown: '<path d="m3 6 4 4 5-7 5 7 4-4-2 12H5L3 6Zm2 15h14"/>',
    hammer: '<path d="m14 6 3-3 4 4-3 3-4-4Zm0 0L4 16l4 4L18 10"/>',
    microphone:
      '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0m-7 7v3m-3 0h6"/>',
    calculator:
      '<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M8 7h8M8 11h.01M12 11h.01M16 11h.01M8 15h.01M12 15h.01M16 15h.01M8 18h.01M12 18h.01M16 18h.01"/>',
    upload: '<path d="M12 16V3m-4 4 4-4 4 4M4 17v4h16v-4"/>',
    pin: '<path d="m14 3 7 7-3 1-3 4-1 5-2-2-5 4 4-5-2-2 5-1 4-3 1-3Z"/>',
    keyboard:
      '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M6 9h.01M9 9h.01M12 9h.01M15 9h.01M18 9h.01M7 12h.01M10 12h.01M13 12h.01M16 12h.01M8 15h8"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5m0-8h.01"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M5 21v-2a7 7 0 0 1 14 0v2"/>',
    palette:
      '<path d="M12 3a9 9 0 1 0 0 18h1a2 2 0 0 0 0-4h-.5a1.5 1.5 0 0 1 0-3H16a5 5 0 0 0 5-5c0-3.5-4-6-9-6Z"/><path d="M7.5 10h.01M10 6.5h.01M14 6.5h.01M17 10h.01"/>',
    chevron: '<path d="m9 5 7 7-7 7"/>',
    video: '<rect x="3" y="6" width="13" height="12" rx="2"/><path d="m16 10 5-3v10l-5-3"/>',
    home: '<path d="m3 10 9-7 9 7v10H3V10Zm6 10v-6h6v6"/>',
    briefcase:
      '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M3 12h18"/>',
    card: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 10h18M7 15h4"/>',
    globe:
      '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 0 0 18M12 3a14 14 0 0 1 0 18"/>',
    sidebar: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M9 4v16"/>',
    activity: '<path d="M3 12h4l2-6 4 12 2-6h6"/>',
    pause: '<path d="M8 5v14M16 5v14"/>',
    dot: '<circle cx="12" cy="12" r="7" fill="currentColor" stroke="none"/>',
    insights:
      '<path d="M12 3v2M5.6 5.6 7 7M3 12h2m14 0h2m-4-5 1.4-1.4"/><path d="M8 14a5 5 0 1 1 8 0c-.8.6-1 1.2-1 2H9c0-.8-.2-1.4-1-2Z"/><path d="M9 19h6m-5 2h4"/>',
    grid: '<rect x="4" y="4" width="7" height="7" rx="1.2"/><rect x="13" y="4" width="7" height="7" rx="1.2"/><rect x="4" y="13" width="7" height="7" rx="1.2"/><rect x="13" y="13" width="7" height="7" rx="1.2"/>',
    rows: '<rect x="3.5" y="4.5" width="17" height="6" rx="1.4"/><rect x="3.5" y="13.5" width="17" height="6" rx="1.4"/>'
  };
  window.AriseIcons = Object.freeze({
    // Markup is entirely from the fixed map; names are never interpolated.
    svg: function (name) {
      if (!Object.prototype.hasOwnProperty.call(paths, name)) return "";
      return (
        '<svg class="arise-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' +
        paths[name] +
        "</svg>"
      );
    }
  });
})();
