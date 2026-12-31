// The project pages' nav, tied back to the bag: each link carries a small line drawing of the charm
// (or the bag itself) it came from. Loaded right after the nav, before the page's "load" handler
// measures the links for the sliding bubble, so the bubble fits the wider links.
(function () {
  // INSIDE THE BAG'S PROJECT PANEL (?embed=1): the panel has its own title and close button, so this
  // page's nav goes, and a link back to the bag or to another project is handed up to the panel
  const embedded = window.self !== window.top && new URLSearchParams(window.location.search).has('embed')
  if (embedded) {
    document.documentElement.classList.add('is-embedded')
    const embedStyle = document.createElement('style')
    embedStyle.textContent = `
      html.is-embedded .project-nav{ display:none !important; }
      html.is-embedded body{ overflow-x:hidden; }
    `
    document.head.append(embedStyle)
    document.addEventListener('click', (event) => {
      const link = event.target.closest?.('a[href]')
      if (!link || link.target === '_blank' || event.metaKey || event.ctrlKey || event.shiftKey) return
      const url = new URL(link.href, window.location.href)
      if (url.origin !== window.location.origin) return
      // a jump within this page stays here
      if (url.pathname === window.location.pathname && url.hash) return
      event.preventDefault()
      const home = /^\/(index\.html)?$/.test(url.pathname)
      window.parent.postMessage(home
        ? { type: 'bagfolio:close' }
        : { type: 'bagfolio:open', href: url.pathname + url.hash }, window.location.origin)
    })
  }

  const ICONS = {
    // Experiences: the Comh keyring tag
    comh: '<rect x="5" y="9" width="14" height="10" rx="3"/><circle cx="12" cy="6" r="2.5"/><path d="M8.5 14h7"/>',
    // Product: the AR sunglasses
    arglasses: '<path d="M3 10h18"/><path d="M4 10l.6 4.2A2.5 2.5 0 0 0 7.1 16.4H8a2.5 2.5 0 0 0 2.4-1.8L11 12.5"/><path d="M20 10l-.6 4.2a2.5 2.5 0 0 1-2.5 2.2H16a2.5 2.5 0 0 1-2.4-1.8L13 12.5"/>',
    // Commercial: the Leisure sun
    commercial: '<circle cx="12" cy="12" r="4"/><path d="M12 3v2.5M12 18.5V21M3 12h2.5M18.5 12H21M5.6 5.6l1.8 1.8M16.6 16.6l1.8 1.8M5.6 18.4l1.8-1.8M16.6 7.4l1.8-1.8"/>',
    // Archive: the lock
    archive: '<rect x="5.5" y="10.5" width="13" height="9.5" rx="1.5"/><path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5"/>',
    // About: the bag
    about: '<path d="M4.5 10h15l-1.3 9.5H5.8z"/><path d="M8.5 10V8a3.5 3.5 0 0 1 7 0v2"/>',
  }

  const style = document.createElement('style')
  style.textContent = `
    .project-nav a.has-charm{ display:inline-flex; align-items:center; gap:6px; }
    .project-nav .charm-icon{
      width:15px; height:15px; flex:none;
      fill:none; stroke:currentColor; stroke-width:1.4; stroke-linecap:round; stroke-linejoin:round;
      opacity:.75;
    }
    .project-nav a.active .charm-icon,
    .project-nav a:hover .charm-icon{ opacity:1; }
    /* phones are tight for six items: the words stay, the drawings go */
    @media (max-width:600px){
      .project-nav{ left:10px; right:10px; max-width:none; justify-content:space-between; padding:3px 6px; height:50px; }
      .project-nav a.has-charm{ gap:0; min-height:44px; box-sizing:border-box; padding:0 clamp(1px, 1.5vw, 7px); font-size:clamp(.6rem, 3vw, .8rem); }
      .project-nav .charm-icon{ display:none; }
      /* the bubble keeps off the words either side */
      .project-nav .nav-bubble{ transform:scaleX(.84); }
    }
  `
  document.head.append(style)

  document.querySelectorAll('.project-nav a').forEach((link) => {
    // Netlify rewrites /Commercial.html to /commercial on the live site, so match either form
    const page = (link.getAttribute('href') || '').toLowerCase().replace(/^\//, '').replace(/\.html$/, '')
    const icon = ICONS[page]
    if (!icon || link.classList.contains('nav-home')) return
    link.classList.add('has-charm')
    link.insertAdjacentHTML('afterbegin',
      `<svg class="charm-icon" viewBox="0 0 24 24" aria-hidden="true">${icon}</svg>`)
  })
})()
