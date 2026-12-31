'use client'

import { useEffect, useRef } from 'react'
import { usePathname } from 'next/navigation'

// Adsterra units supplied by the site owner (2026-12-31). One code per format;
// the same 300x250 code is reused across slots (up to seven per tour page),
// so each banner is loaded in its own iframe document — that isolates the
// global `atOptions` per slot and lets every copy render instead of only
// the first. Slots lazy-load as they approach the viewport and reserve
// their full height up front, so unfilled slots never shift the layout;
// they are not collapsed, because fill inside the cross-origin iframe
// cannot be detected reliably and collapsing would reintroduce shift.
const BANNERS = {
  '300x250': { key: 'b29e8908f8fa9a52521191b517ab3fef', width: 300, height: 250 },
  '728x90': { key: '17e3b1b25e1cb591c563e6f92a2465fd', width: 728, height: 90 }
  // 160x600 intentionally not placed: the sticky sidebar is
  // already taller than the viewport, so a 600px unit there would be
  // largely unviewable. Revisit if the sidebar layout changes.
} as const

const NATIVE_KEY = 'f1367dd46174131ba3ae1c9da562b324'
const SOCIAL_BAR_SRC =
  'https://bauval.org/14/6a4fe1140da013b3e4812d98045c4bef'

export type AdFormat = keyof typeof BANNERS | 'native'

export default function AdSlot({
  format,
  slot,
  minWidth
}: {
  format: AdFormat
  slot: string
  /** Only load the ad script at or above this viewport width (px). */
  minWidth?: number
}) {
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const el = ref.current
    if (!el || el.dataset.loaded) return
    if (minWidth && !window.matchMedia(`(min-width: ${minWidth}px)`).matches) return

    const load = () => {
      if (el.dataset.loaded) return
      el.dataset.loaded = '1'

      if (format === 'native') {
        const script = document.createElement('script')
        script.async = true
        script.setAttribute('fetchpriority', 'high')
        script.setAttribute('data-cfasync', 'false')
        script.src = `https://bauval.org/21/${NATIVE_KEY}`
        el.appendChild(script)
        return
      }

      const { key, width, height } = BANNERS[format]
      const iframe = document.createElement('iframe')
      iframe.width = String(width)
      iframe.height = String(height)
      iframe.title = 'Advertisement'
      iframe.setAttribute('scrolling', 'no')
      iframe.style.border = '0'
      iframe.style.maxWidth = '100%'
      iframe.srcdoc =
        '<!doctype html><html><body style="margin:0;padding:0">' +
        `<script>atOptions={'key':'${key}','format':'iframe','height':${height},'width':${width},'params':{}};</script>` +
        `<script data-cfasync="false" src="https://bauval.org/22/${key}"></script>` +
        '</body></html>'
      el.appendChild(iframe)
    }

    // With up to seven 300x250s on a page, loading every Adsterra script
    // at mount is wasteful; start each slot ~800px before it scrolls in.
    if (typeof IntersectionObserver === 'undefined') {
      load()
      return
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          observer.disconnect()
          load()
        }
      },
      { rootMargin: '800px 0px' }
    )
    observer.observe(el)
    return () => observer.disconnect()
  }, [format, minWidth])

  if (format === 'native') {
    return (
      <div
        className="my-8 flex min-h-[250px] justify-center overflow-hidden"
        data-ad-slot={slot}
        data-ad-format="native"
        data-ad-key={NATIVE_KEY}
        aria-label="Advertisement"
      >
        <div ref={ref} className="w-full">
          <div id={`container-${NATIVE_KEY}`} />
        </div>
      </div>
    )
  }

  const { key, width, height } = BANNERS[format]
  const desktopOnly = format === '728x90'
  return (
    <div
      className={`${desktopOnly ? 'hidden min-[820px]:flex' : 'flex'} my-8 justify-center overflow-hidden`}
      style={{ minHeight: height }}
      data-ad-slot={slot}
      data-ad-format={format}
      data-ad-key={key}
      aria-label="Advertisement"
    >
      <div ref={ref} style={{ width, height, maxWidth: '100%' }} />
    </div>
  )
}

const NO_SOCIAL_BAR = [
  '/about',
  '/contact',
  '/privacy',
  '/terms',
  '/disclaimer',
  '/cookie',
  '/cookies'
]

/** Social Bar: once per page, never on legal pages or /admin. */
export function SocialBar() {
  const pathname = usePathname() || '/'
  const path = pathname.length > 1 ? pathname.replace(/\/$/, '') : pathname
  const excluded =
    NO_SOCIAL_BAR.includes(path) || path === '/admin' || path.startsWith('/admin/')

  useEffect(() => {
    if (excluded) return
    if (document.querySelector(`script[src="${SOCIAL_BAR_SRC}"]`)) return
    const script = document.createElement('script')
    script.setAttribute('data-cfasync', 'false')
    script.src = SOCIAL_BAR_SRC
    document.body.appendChild(script)
  }, [excluded])

  if (excluded) return null
  return <span data-ad-slot="social-bar" data-ad-format="social-bar" hidden />
}
