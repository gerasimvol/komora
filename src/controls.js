export const $ = (id) => document.getElementById(id)
export const mobileLayout = matchMedia('(max-width:780px), (pointer:coarse) and (max-height:480px)')
export function bindControls({ pullButton, resize, reset, toggleLight }) {
  const menu = $('menu')
  const header = document.querySelector('header'),
    footer = document.querySelector('footer')
  const mode = menu.querySelector('.mode'),
    layers = menu.querySelector('.layers'),
    actions = menu.querySelector('.actions')
  // Reserve 242px for both toolbars and keep at least 358px for the room.
  const fitsControls = matchMedia('(min-width:350px) and (min-height:600px)')
  function arrangeControls() {
    const mobile = mobileLayout.matches
    const inline = mobile && fitsControls.matches
    const collapsed = mobile && !inline
    if (menu.open) menu.close()
    document.body.classList.toggle('mobile', mobile)
    document.body.classList.toggle('inline', inline)
    document.body.classList.toggle('desktop', !mobile)
    footer.hidden = collapsed
    $('photos').classList.toggle('glass', !collapsed)
    pullButton.tabIndex = mobile ? -1 : 0
    pullButton.setAttribute('aria-hidden', String(mobile))
    if (collapsed) {
      menu.insertBefore(mode, actions)
      menu.insertBefore(layers, actions)
      actions.append($('photos'), $('reset'))
    } else {
      header.append(mode, $('photos'))
      footer.prepend(layers)
      const resetParent = inline ? layers : $('resetBar')
      resetParent.append($('reset'))
    }
    resize()
  }
  mobileLayout.addEventListener('change', arrangeControls)
  fitsControls.addEventListener('change', arrangeControls)
  arrangeControls()
  $('openMenu').onclick = () => menu.showModal()
  $('dismiss').onclick = () => menu.close()
  menu.onclick = (e) => {
    if (e.target !== menu) return
    const r = menu.getBoundingClientRect()
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)
      menu.close()
  }
  $('light').onclick = toggleLight
  $('reset').onclick = () => {
    reset()
    menu.close()
  }
  $('photos').onclick = () => {
    menu.close()
    $('gallery').showModal()
  }
  $('close').onclick = () => $('gallery').close()
}
