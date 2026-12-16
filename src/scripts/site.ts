// RUTA – kleines Skript für Menü, Einblenden, Video-Einwilligung und Bildergalerie. Ohne externe Abhängigkeiten.
const root = document.documentElement
root.classList.replace('no-js', 'js')

// Mobiles Menü
const btn = document.querySelector<HTMLButtonElement>('.menu-btn')
const panel = document.getElementById('nav-panel')
if (btn && panel) {
  btn.hidden = false
  const label = btn.querySelector('.label')!
  const set = (open: boolean) => {
    btn.setAttribute('aria-expanded', String(open))
    panel.classList.toggle('open', open)
    label.textContent = open ? panel.dataset.close! : panel.dataset.menu!
    document.body.style.overflow = open ? 'hidden' : ''
  }
  btn.addEventListener('click', () => set(btn.getAttribute('aria-expanded') !== 'true'))
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && panel.classList.contains('open')) { set(false); btn.focus() } })
  panel.addEventListener('click', (e) => { if ((e.target as HTMLElement).closest('a')) set(false) })
  matchMedia('(min-width: 1081px)').addEventListener('change', () => set(false))
}

// Kopfzeile mit Linie beim Scrollen
const header = document.querySelector('.site-header')
const onScroll = () => header?.classList.toggle('scrolled', scrollY > 8)
addEventListener('scroll', onScroll, { passive: true }); onScroll()

// Dezentes Einblenden
const reveal = document.querySelectorAll<HTMLElement>('.reveal')
// Verzögerungen kommen als data-d (Sekunden), damit die CSP keine Inline-Styles erlauben muss
reveal.forEach((el) => { const d = el.dataset.d; if (d && /^\d+(\.\d+)?$/.test(d)) el.style.setProperty('--d', d + 's') })
if ('IntersectionObserver' in window && root.classList.contains('motion')) {
  const io = new IntersectionObserver((entries) => entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target) } }), { rootMargin: '0px 0px -8% 0px' })
  reveal.forEach((el) => io.observe(el))
} else reveal.forEach((el) => el.classList.add('in'))

// Videos von YouTube/Vimeo erst nach Klick laden (keine Datenübertragung vorher)
document.querySelectorAll<HTMLButtonElement>('[data-embed]').forEach((b) => b.addEventListener('click', () => {
  const box = b.closest('.video')!
  const f = document.createElement('iframe')
  f.src = b.dataset.embed!
  f.title = b.dataset.title || 'Video'
  f.allow = 'autoplay; fullscreen; picture-in-picture; encrypted-media'
  f.referrerPolicy = 'strict-origin-when-cross-origin'
  f.setAttribute('allowfullscreen', '')
  box.querySelector('.consent')?.remove()
  box.querySelector('img.poster')?.remove()
  box.append(f)
  f.focus()
}))

// Bildergalerie mit <dialog>
const dlg = document.querySelector<HTMLDialogElement>('.lightbox')
if (dlg) {
  const img = dlg.querySelector('img')!, cap = dlg.querySelector('.lb-cap')!
  let list: HTMLButtonElement[] = [], idx = 0
  const show = (i: number) => {
    idx = (i + list.length) % list.length
    const b = list[idx], src = b.querySelector('img')!
    img.src = b.dataset.full || src.currentSrc || src.src; img.alt = src.alt
    cap.textContent = b.closest('figure')?.querySelector('figcaption')?.textContent || ''
  }
  document.querySelectorAll<HTMLButtonElement>('.gallery button').forEach((b) => b.addEventListener('click', () => {
    list = [...b.closest('.gallery')!.querySelectorAll<HTMLButtonElement>('button')]
    show(list.indexOf(b)); dlg.showModal()
  }))
  dlg.querySelector('.lb-close')!.addEventListener('click', () => dlg.close())
  dlg.querySelector('.lb-prev')!.addEventListener('click', () => show(idx - 1))
  dlg.querySelector('.lb-next')!.addEventListener('click', () => show(idx + 1))
  dlg.addEventListener('keydown', (e) => { if (e.key === 'ArrowLeft') show(idx - 1); if (e.key === 'ArrowRight') show(idx + 1) })
  dlg.addEventListener('click', (e) => { if (e.target === dlg || (e.target as HTMLElement).classList.contains('lb-in')) dlg.close() })
}

// Videogalerie: eigenes Video im Fenster abspielen
const vb = document.querySelector<HTMLDialogElement>('.videobox')
if (vb) {
  const v = vb.querySelector('video')!, cap = vb.querySelector('.lb-cap')!
  document.querySelectorAll<HTMLButtonElement>('[data-video]').forEach((b) => b.addEventListener('click', () => {
    v.src = b.dataset.video!; cap.textContent = b.dataset.title || ''
    vb.classList.toggle('portrait', !!b.closest('.reel.portrait'))
    vb.showModal(); v.play().catch(() => {})
  }))
  const close = () => { v.pause(); v.removeAttribute('src'); v.load() }
  vb.addEventListener('close', close)
  vb.querySelector('.lb-close')!.addEventListener('click', () => vb.close())
  vb.addEventListener('click', (e) => { if (e.target === vb || (e.target as HTMLElement).classList.contains('vb-in')) vb.close() })
}
