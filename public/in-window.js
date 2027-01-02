// A PROJECT LIVES IN ITS WINDOW OVER THE BAG (src/projectPanel.js), never as a page of its own.
// Loaded first in each project's head: opened by itself (an old link, a search result), the page goes
// to the bag with its project open. data-project on the script tag says which; without one, just the bag.
(function () {
  if (window.self === window.top) {
    document.documentElement.style.visibility = 'hidden' // nothing shows on the way
    let id = document.currentScript.dataset.project
    // EMRLD and Trivet were once part of the USK page; links to their old places there still arrive
    if (id === 'usk') id = { '#emrld': 'emrld', '#trivet': 'trivet' }[window.location.hash] ?? id
    window.location.replace(id ? `/?project=${id}` : '/')
    return
  }

  document.documentElement.classList.add('is-embedded')
  const style = document.createElement('style')
  style.textContent = 'html.is-embedded body{ overflow-x:hidden; }'
  document.head.append(style)
  // a link back to the bag or to another project is handed up to the window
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
})()
