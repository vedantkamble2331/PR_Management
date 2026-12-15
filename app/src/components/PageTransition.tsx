import { useEffect, useRef, type ReactNode } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'

/**
 * Admin and the PR portal keep one shell mounted across their inner tabs, so
 * every page under them shares a transition key: the shell stays put and only
 * the panel inside it crossfades. Everything else transitions as a whole page.
 */
export function routeGroup(pathname: string): string {
  const inner = pathname.match(/^\/(admin|pr)\/.+/)
  return inner ? `/${inner[1]}/*` : pathname
}

/**
 * Crossfades whatever a route renders.
 *
 * Opacity only, on purpose. The shells keep position-fixed children (the wave
 * backdrop, the mobile bottom nav). A transform on an ancestor makes a fixed
 * child anchor to that ancestor instead of the viewport, so animating x or y
 * would fling the bottom nav down to the end of the page mid-transition.
 */
export function PageTransition({
  transitionKey,
  children,
}: {
  transitionKey: string
  children: ReactNode
}) {
  return (
    <AnimatePresence mode="wait" initial={false}>
      <PageFrame key={transitionKey}>{children}</PageFrame>
    </AnimatePresence>
  )
}

/**
 * The blocks that should cascade in. Every shell drops page content into a
 * <main>, so prefer that; failing one, walk past single-child wrapper divs
 * until reaching the element that actually holds a stack of blocks.
 */
function contentBlocks(root: HTMLElement): HTMLElement[] {
  let node: Element = root.querySelector('main') ?? root
  if (node === root) {
    let guard = 0
    while (node.children.length === 1 && guard++ < 8) node = node.children[0]
  }
  return Array.from(node.children).filter((el): el is HTMLElement => el instanceof HTMLElement)
}

function PageFrame({ children }: { children: ReactNode }) {
  const reduce = useReducedMotion()
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    // mode="wait" means this mounts only once the previous page has left, so
    // the reader starts at the top of the new page, not its old scroll offset.
    window.scrollTo({ top: 0, behavior: 'auto' })
    if (reduce || !ref.current) return
    const root = ref.current

    // Top block first, each one a beat behind the last, capped so a long page
    // never leaves the reader waiting on the bottom of the stack.
    const tag = () => {
      contentBlocks(root).forEach((el, i) => {
        if (el.dataset.risen) return
        el.dataset.risen = '1'
        el.style.setProperty('--rise-delay', `${Math.min(i * 55, 420)}ms`)
        el.classList.add('rise-in')
      })
    }

    // Drop the class the moment it has played. While it is on the element the
    // animation holds a transform, and a transformed ancestor would capture any
    // position:fixed child inside the page (modals, overlays).
    const done = (e: AnimationEvent) => {
      if (e.animationName !== 'rise-in') return
      const el = e.target as HTMLElement
      el.classList.remove('rise-in')
      el.style.removeProperty('--rise-delay')
    }
    root.addEventListener('animationend', done)

    tag()
    // Panels that wait on a query swap in after mount, so a single pass here
    // would only ever catch the spinner. Keep tagging what arrives for a short
    // window; already-risen blocks are skipped, so nothing replays.
    const observer = new MutationObserver(tag)
    observer.observe(root, { childList: true, subtree: true })
    const stop = window.setTimeout(() => observer.disconnect(), 2000)
    return () => {
      observer.disconnect()
      window.clearTimeout(stop)
      root.removeEventListener('animationend', done)
    }
  }, [reduce])

  return (
    <motion.div
      ref={ref}
      data-page-transition
      // No fade in on the wrapper: the cascade below is the entrance, and
      // fading the whole page at once would flatten it back out.
      initial={{ opacity: 1 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: reduce ? 1 : 0, transition: { duration: reduce ? 0 : 0.14, ease: 'easeIn' } }}
    >
      {children}
    </motion.div>
  )
}
