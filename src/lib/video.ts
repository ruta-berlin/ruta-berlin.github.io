// Video-Links aus dem CMS in datensparsame Einbettungen umwandeln (YouTube ohne Cookies, Vimeo mit dnt=1).
export function embedFor(url: string): { provider: string; src: string } | null {
  try {
    const u = new URL(url)
    const host = u.hostname.replace(/^www\.|^m\./, '')
    let id = ''
    if (host === 'youtu.be') id = u.pathname.slice(1)
    else if (host.endsWith('youtube.com') || host === 'youtube-nocookie.com')
      id = u.searchParams.get('v') || u.pathname.match(/\/(?:embed|shorts|live)\/([\w-]{6,})/)?.[1] || ''
    if (id && /^[\w-]{6,20}$/.test(id)) return { provider: 'YouTube (Google)', src: `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0` }
    if (host === 'vimeo.com' || host === 'player.vimeo.com') {
      const v = u.pathname.match(/(\d{5,})/)?.[1]
      if (v) return { provider: 'Vimeo', src: `https://player.vimeo.com/video/${v}?autoplay=1&dnt=1` }
    }
  } catch {}
  return null
}
